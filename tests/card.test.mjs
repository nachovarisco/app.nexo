import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pack,unpack,cardData,selectedBlocks,cardText} from '../src/utils/card.ts'

test('contactos compuestos y texto simple anterior conservan sus campos',()=>{
  const address=['Calle','Localidad','Provincia']
  const holder=['Titular','','','ejemplo@example.org']
  assert.deepEqual(unpack('address',pack('address',address)),address)
  assert.deepEqual(unpack('holder',pack('holder',holder)),holder)
  assert.equal(pack('holder',['Nombre','','','']),'Nombre')
  assert.deepEqual(unpack('address','Calle antigua'),['Calle antigua'])
  assert.throws(()=>pack('holder',['Nombre','12','','']))
  assert.throws(()=>pack('address',['','Lugar','']))
})

test('tarjeta del equipo con datos opcionales, sin documentos ni datos de otras unidades',()=>{
  const d={first_name:'Nombre',last_name:'Prueba',dni:'00000001',cuil:'00000000001',address:'Calle | Ciudad | Provincia',notes:'nunca',emergency:'nunca'}
  const v={plate:'ABC123',type:'tractor',brand:'Marca',model:'Modelo',holder:'Empresa | 00-00000000-0 | 000 | prueba@example.org',engine:'nunca'}
  const semi={plate:'AB123CD',type:'trailer'}
  const data=cardData([d,v,semi])
  assert.deepEqual(data.map(b=>b.title),['Conductor','Tractor','Titular · tractor','Semirremolque'])
  const hidden=new Set(data.flatMap((b,i)=>b.rows.filter(r=>r.private).map(r=>i+r.name)))
  const basic=cardText(selectedBlocks(data,hidden,'  '))
  assert.doesNotMatch(basic,/DNI|Calle|Ciudad|Provincia|nunca|Destino|00000001/)
  assert.match(basic,/ABC 123/);assert.match(basic,/AB 123 CD/)
  assert.match(basic,/prueba@example.org/)
  const full=cardText(selectedBlocks(data,new Set(),'Terminal'))
  assert.match(full,/Localidad · Ciudad/);assert.match(full,/Destino · Terminal/)
  assert.doesNotMatch(full,/nunca/)
  assert.equal(cardText(selectedBlocks([],hidden,'Terminal')),'')
  assert.doesNotMatch(cardText(cardData([d,v])),/Semirremolque|Acoplado|AB 123 CD/)
})
