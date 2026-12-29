import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readCSV,readWorkbook,zipReader,invalidCell} from '../src/utils/workbook.ts'
import {template} from '../src/utils/templates.ts'
import {detect,excelDate,planRows,mappingError} from '../src/utils/importRows.ts'

function plan(kind,text,owners=[],type=''){
  const sheet=readCSV(text)
  const {header,mapping}=detect(kind,sheet)
  return planRows(kind,sheet,header,mapping,owners,type)
}
test('planillas de choferes · detección, fechas, nombres y reimportación',()=>{
  const text='Listado;;;\r\nD.N.I.;Apellido y Nombre;Celular;Fecha de ingreso;Notas\n99.999.999;"PRUEBA, TEST";0012;23/11/2024;"a;b"\n99999999;"PRUEBA, TEST";0012;23/11/2024;"a;b"'
  const rows=plan('driver',text)
  assert.deepEqual(rows.map(r=>r.state),['new','same'])
  const person=rows[0].values
  assert.equal(person.dni,'99999999')
  assert.equal(person.first_name,'TEST')
  assert.equal(person.last_name,'PRUEBA')
  assert.equal(person.notes,'a;b')
  assert.equal(person.hired_on,'2024-11-23')
  assert.equal(person.status,'available')
  assert.equal(rows[0].row,3)
  assert.deepEqual(plan('driver',text,[{...person,id:'X'}]).map(r=>r.state),['same','same'])
  assert.ok(plan('driver','DNI,Chofer\n99999999,TEST PRUEBA')[0].manual)
  assert.equal(excelDate('45292'),'2024-01-01')
  assert.equal(excelDate('0',true),'1904-01-01')
  assert.throws(()=>excelDate('60'))
})
test('chofer · completa solo vacíos, bloquea diferencias y evita DNI repetido',()=>{
  const old={id:'C',dni:'99999999',first_name:'TEST',last_name:'A',status:'inactive',email:'test@example.invalid'}
  const [fill]=plan('driver','Documento;Teléfono\n99.999.999;0012',[old])
  assert.equal(fill.state,'fill')
  assert.equal(fill.id,'C')
  assert.deepEqual(fill.changes,{phone:'0012'})
  assert.equal(fill.values.status,'inactive')
  assert.equal(fill.values.email,old.email)
  assert.equal(plan('driver','DNI;Mail\n99999999;otro@example.invalid',[old])[0].state,'review')
  const rows=plan('driver','DNI;Nombre;Apellido\n99999999;TEST;A\n99.999.999;TEST;B\n123;TEST;B\n99999998;TEST;=1+1')
  assert.ok(rows.every(r=>r.state==='review'))
  assert.ok(mappingError('driver',{dni:1,phone:1}))
  assert.ok(mappingError('driver',{}))
})
test('flota · tipo, modelo, patente, interno, completos y conflictos',()=>{
  const old={id:'U',type:'tractor',plate:'ZZ999ZZ',brand:'TEST',internal_number:'10',status:'available'}
  const text='Dominio;Tipo;Modelo;Año;Interno\nzz 999-zz;Tractor;T;2024;10\nZZZ999;semi;S;2000;11\nZZZ998;camión rígido;R;2020;12\nZZZ997;acoplado;A;2001;13\nZZZ996;tractor;B;2021;10\nZZZ995;tractor;C;205;22'
  const rows=plan('vehicle',text,[old])
  assert.deepEqual(rows.map(r=>r.state),['fill','new','new','new','review','review'])
  assert.deepEqual(rows.slice(0,4).map(r=>r.values.type),['tractor','trailer','truck','drawbar'])
  assert.deepEqual(rows[0].changes,{model:'T',year:'2024'})
  assert.equal(rows[0].values.brand,'TEST')
  assert.equal(plan('vehicle','Dominio,Marca\nZZZ999,TEST')[0].state,'review')
  assert.equal(plan('vehicle','Dominio,Marca\nZZZ999,TEST',[],'truck')[0].values.type,'truck')
  assert.ok(plan('vehicle','Patente;Tipo;Interno\nZZZ999;tractor;22\nZZZ998;semi;22').every(r=>r.state==='review'))
  const sheet={name:'E',rows:[{number:1,cells:['Patente','Tipo']},{number:2,cells:['ZZZ999',invalidCell]}]}
  assert.equal(planRows('vehicle',sheet,0,{plate:0,type:1},[])[0].state,'review')
})
test('plantillas y manejo de archivos corruptos, ajenos o vacíos',async()=>{
  for(const kind of ['vehicle','driver']){
    const bytes=await (await template(kind)).arrayBuffer()
    const read=zipReader(bytes)
    assert.match(await read('xl/workbook.xml'),/Choferes|Flota/)
    assert.match(await read('xl/worksheets/sheet1.xml'),kind==='driver'?/DNI/:/Tipo de unidad/)
    const xml=await read('xl/worksheets/sheet1.xml')
    const headers=Array.from(xml.matchAll(/<t>(.*?)<\/t>/g),m=>m[1])
    assert.deepEqual(headers,kind==='driver'?['DNI','Nombre','Apellido']:['Patente','Tipo de unidad'])
    const data=kind==='driver'?'99999999;TEST;TEST':'ZZZ999;Tractor'
    assert.equal(plan(kind,headers.join(';')+'\n'+data)[0].values.status,'available')
    const full=zipReader(await (await template(kind,true)).arrayBuffer())
    assert.match(await full('xl/worksheets/sheet1.xml'),/Observaciones/)
    const b=new Uint8Array(bytes)
    b[100]^=1
    await assert.rejects(zipReader(bytes)('[Content_Types].xml'))
  }
  await assert.rejects(readWorkbook(new File(['error'],'test.xls')),/Guardar como/)
  await assert.rejects(readWorkbook(new File(['error'],'test.xlsx')))
  await assert.rejects(readWorkbook(new File([],'test.csv')))
  assert.throws(()=>readCSV('A;B\n"sin cerrar'))
  assert.throws(()=>readCSV('fila\n'.repeat(2502)))
})
