import {ownerFields,vehicleTypes,normalize,type Kind,type PersonOrUnit,type UnitType,type Fields} from '../../shared/domain.ts'
import {invalidCell,type Sheet} from './workbook.ts'

export const driverFields={first_name:'Nombre',last_name:'Apellido',dni:'DNI',phone:'Teléfono',cuil:'CUIL',email:'Correo',birth_date:'Nacimiento',hired_on:'Ingreso',address:'Domicilio',emergency:'Contacto de emergencia'}
export const vehicleFields={plate:'Patente',internal_number:'N.º interno',brand:'Marca',model:'Modelo',year:'Año',bodywork:'Carrocería',chassis:'Chasis',engine:'Motor',axles:'Ejes',capacity:'Capacidad',holder:'Titular'}
export function columns(kind:Kind):Record<string,string>{
  return kind==='driver'?{...driverFields,notes:'Observaciones',full:'Nombre y apellido',reverse:'Apellido y nombre'}:
    {plate:'Patente',type:'Tipo de unidad',...Object.fromEntries(Object.entries(vehicleFields).slice(1)),notes:'Observaciones'}
}
const aliases:Record<string,string[]>={
  dni:['nro dni','n dni','documento','numero de documento','nro documento','n documento','doc','nro de dni'],
  first_name:['nombres'],last_name:['apellidos'],phone:['celular','tel','movil','cel','telefono celular','whatsapp'],
  full:['nombre completo','chofer','conductor','nombre apellido','nombres y apellidos'],reverse:['apellido nombre','apellido y nombres','apellidos y nombres'],
  email:['mail','correo electronico','email'],cuil:['cuit','cuit cuil','cuil cuit','nro cuil'],
  birth_date:['fecha de nacimiento','fecha nacimiento','fec nac','f nac','nacimiento fecha'],
  hired_on:['fecha de ingreso','fecha ingreso','fecha de alta'],address:['direccion'],
  emergency:['emergencia','telefono de emergencia'],notes:['notas','obs','observacion','comentarios'],
  plate:['dominio','matricula','patente camion','patente tractor','patente vehiculo','nro patente'],
  type:['tipo','tipo unidad','tipo de vehiculo','tipo vehiculo','clase'],
  internal_number:['interno','nro interno','n de interno','numero interno','int','n interno'],
  year:['ano modelo','ano de fabricacion','modelo ano','ano fabricacion'],
  chassis:['nro chasis','n chasis','vin','numero de chasis'],engine:['n motor','nro motor','numero de motor'],
  axles:['cantidad de ejes','cant ejes'],holder:['propietario','razon social'],capacity:['capacidad de carga']
}
const plain=(s:string)=>normalize(s).replace(/[^a-z0-9]/g,'')
export type Mapping=Record<string,number>
export function detect(kind:Kind,sheet:Sheet){
  const fields=Object.entries(columns(kind)).map(([k,v])=>({key:k,names:[v,...aliases[k]||[]].map(plain)}))
  let header=0,mapping:Mapping={},best=-1
  sheet.rows.slice(0,30).forEach((row,index)=>{
    const found:Mapping={}
    row.cells.forEach((name,i)=>{
      if(!name)return
      const title=plain(name)
      const key=fields.find(field=>field.names.includes(title))?.key
      if(key&&found[key]===undefined)found[key]=i
    })
    const score=Object.keys(found).length+((kind==='driver'?'dni':'plate') in found?20:0)
    if(score>best){best=score;header=index;mapping=found}
  })
  return {header,mapping,score:best}
}
export function excelDate(value:string,date1904=false){
  const m=value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
  if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')
  if(/^\d{1,5}(\.\d+)?$/.test(value)){
    const n=Math.floor(Number(value))
    if(!date1904&&(!n||n===60))throw Error('Revisá la fecha de Excel.')
    const base=date1904?Date.UTC(1904,0,1):Date.UTC(1899,11,n<60?31:30)
    return new Date(base+n*86400000).toISOString().slice(0,10)
  }
  return value.replace(/T00:00:00(?:\.0+)?Z?$/,'')
}
const kinds:Record<string,UnitType>={
  camion:'truck',camionrigido:'truck',rigido:'truck',chasis:'truck',truck:'truck',camionchasis:'truck',
  camiontractor:'tractor',tractor:'tractor',tractocamion:'tractor',tractora:'tractor',
  semi:'trailer',semirremolque:'trailer',semiremolque:'trailer',trailer:'trailer',
  acoplado:'drawbar',acop:'drawbar',drawbar:'drawbar',other:'other',otro:'other'
}
type State='new'|'fill'|'same'|'review'
export type Planned={row:number;title:string;state:State;reason:string;changes:Record<string,string>;id?:string;values?:Fields;manual?:boolean}
export function mappingError(kind:Kind,map:Mapping){
  const indexes=Object.values(map)
  if(new Set(indexes).size!==indexes.length)return 'Elegí una columna distinta para cada campo.'
  if(kind==='driver'&&('full' in map||'reverse' in map)&&('first_name' in map||'last_name' in map||('full' in map&&'reverse' in map)))
    return 'Usá nombre y apellido separados o una sola columna de nombre completo.'
  if(!(kind==='driver'?'dni' in map:'plate' in map))return 'Seleccioná la columna de '+(kind==='driver'?'DNI.':'patente.')
  return ''
}
const canonical=(s:string)=>s.trim().toUpperCase().replace(/[\s-]/g,'')
const digits=(s:string)=>s.replace(/[.\s-]/g,'')
export function planRows(kind:Kind,sheet:Sheet,header:number,map:Mapping,owners:PersonOrUnit[],defaultType=''):Planned[]{
  if(mappingError(kind,map))return []
  const driver=kind==='driver',key=driver?'dni':'plate',titles=columns(kind)
  const identity=(v:string)=>driver?digits(v).replace(/^0+(?=\d)/,''):canonical(v)
  const index=new Map<string,PersonOrUnit[]>(),secondary=new Map<string,string>()
  for(const owner of owners){
    const id=identity(Reflect.get(owner,key)||'')
    if(id)index.set(id,[...index.get(id)??[],owner])
    const other='first_name' in owner?digits(owner.cuil||''):canonical(owner.internal_number||'')
    if(other)secondary.set(other,owner.id)
  }
  const seen=new Map<string,{line:Planned;signature:string}>(),unique=new Map<string,Planned>()
  const result:Planned[]=[]
  for(const row of sheet.rows.slice(header+1)){
    const raw:Record<string,string>={}
    for(const [k,col] of Object.entries(map)){
      const v=row.cells[col]?.trim()
      if(v&&Object.hasOwn(titles,k))raw[k]=v
    }
    if(!Object.keys(raw).length)continue
    const line:Planned={row:row.number,title:raw[key]||'Sin identificador',state:'review',reason:'',changes:{}}
    result.push(line)
    try{
      if(Object.values(raw).includes(invalidCell)||Object.values(raw).some(v=>v.startsWith('='))){
        line.title='Revisar celdas'
        throw Error('Hay fórmulas o errores. Pegá los valores en Excel y volvé a intentar.')
      }
      const id=identity(raw[key]||'')
      if(driver){
        if(!/^\d{7,8}$/.test(id)||!/^\d{1,2}([. -]?\d{3}){2}$/.test(raw.dni))throw Error('Se requiere un DNI de 7 u 8 dígitos.')
        raw.dni=id
        if(raw.cuil){
          raw.cuil=digits(raw.cuil)
          if(!/^\d{11}$/.test(raw.cuil)||raw.cuil.slice(2,10)!==id.padStart(8,'0'))throw Error('Revisá el CUIL y su coincidencia con el DNI.')
        }
        for(const k of ['birth_date','hired_on'])if(raw[k])raw[k]=excelDate(raw[k],sheet.date1904)
        const full=raw.full||raw.reverse
        if(full){
          const comma=full.includes(','),parts=full.split(comma?/\s*,\s*/:/\s+/)
          if(parts.length<2||comma&&parts.length!==2)throw Error('Revisá el nombre completo.')
          const reverse=Boolean(raw.reverse)||comma
          raw[reverse?'last_name':'first_name']=parts.shift()!
          raw[reverse?'first_name':'last_name']=parts.join(' ')
          delete raw.full;delete raw.reverse
          line.manual=!comma
        }
      }else{
        if(!/^(?:[A-Z]{3}\d{3}|[A-Z]{2}\d{3}[A-Z]{2})$/.test(id))throw Error('Usá una patente argentina como ABC123 o AB123CD.')
        raw.plate=id
        if(raw.internal_number)raw.internal_number=raw.internal_number.toUpperCase()
        if(raw.type){
          const type=kinds[plain(raw.type)]
          if(!type||!Object.hasOwn(vehicleTypes,type))throw Error('Tipo desconocido. Usá camión, tractor, semi, acoplado u otro.')
          raw.type=type
        }
      }
      const matches=index.get(id)??[]
      if(matches.length>1)throw Error('Hay varias fichas con este identificador.')
      const old=matches[0]
      if(!driver&&!old&&!raw.type){
        if(!defaultType)throw Error('Falta el tipo de unidad. Elegí una columna o el tipo para las altas.')
        raw.type=defaultType
      }
      const extra=driver?raw.cuil:canonical(raw.internal_number||'')
      if(extra&&secondary.has(extra)&&secondary.get(extra)!==old?.id)throw Error(driver?'El CUIL figura en otra ficha.':'El interno figura en otra unidad.')
      const values=ownerFields(kind,{...old,...raw,status:old?.status||'available'})
      line.title=driver?[Reflect.get(values,'first_name'),Reflect.get(values,'last_name')].join(' ')+' · '+id:
        id+' · '+vehicleTypes[Reflect.get(values,'type') as UnitType]
      const conflicts:string[]=[]
      for(const k of Object.keys(raw)){
        const next=Reflect.get(values,k),before=old&&Reflect.get(old,k)
        if(!before)line.changes[k]=next
        else if(k!==key&&normalize(before)!==normalize(next))conflicts.push(k)
      }
      const signature=JSON.stringify(raw)
      const prior=seen.get(id)
      if(prior){
        if(signature===prior.signature){
          line.state='same';line.reason='Repetida de la fila '+prior.line.row+'.';continue
        }
        prior.line.state='review';prior.line.reason='Hay datos diferentes para el mismo identificador en la fila '+row.number+'.'
        throw Error('Mismo identificador con datos distintos en la fila '+prior.line.row+'.')
      }
      seen.set(id,{line,signature})
      if(extra){
        const other=unique.get(extra)
        if(other){
          other.state='review';other.reason='Se repite el CUIL o interno en la fila '+row.number+'.'
          throw Error('Se repite el CUIL o interno de la fila '+other.row+'.')
        }
        unique.set(extra,line)
      }
      if(conflicts.length)throw Error('Difiere de la ficha en '+conflicts.map(k=>titles[k]).join(', ')+'. Revisá antes de editar.')
      line.values=values;line.id=old?.id
      line.state=!old?'new':Object.keys(line.changes).length?'fill':'same'
      line.reason=line.state==='same'?'Ya está registrada sin cambios.':line.manual?'Confirmá la separación del nombre y el apellido.':''
    }catch(e){
      line.reason=e instanceof Error?e.message:'Datos inválidos.'
    }
  }
  return result
}
