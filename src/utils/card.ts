import {label,vehicleTypes,type PersonOrUnit,type Vehicle} from '../../shared/domain.ts'

// Se conservan las columnas de oficina y SQLite. El primer valor puede ser texto simple de fichas anteriores.
export const extraFields={
  address:['Domicilio','Localidad','Provincia'],
  holder:['Titular','CUIT del titular','Teléfono del titular','Correo del titular']
}
export type ExtraKey=keyof typeof extraFields
export function unpack(key:ExtraKey,value?:string|null){
  const parts=value?.split(' | ')||[]
  return parts.length===extraFields[key].length?parts:[value||'']
}
export function pack(key:ExtraKey,values:string[]){
  const [main,...rest]=values.map(s=>s.trim())
  if(!rest.some(Boolean))return main
  if(!main)throw Error('Completá también el campo '+extraFields[key][0]+'.')
  if(values.some(v=>v.includes('|')))throw Error('Quitá las barras verticales de los datos de contacto.')
  if(key==='holder'&&rest[0]&&!/^\d{11}$/.test(rest[0].replace(/[ -]/g,'')))throw Error('Revisá el CUIT del titular.')
  const joined=[main,...rest].join(' | ')
  if(joined.length>(key==='holder'?120:250))throw Error('Acortá los datos de '+extraFields[key][0]+'.')
  return joined
}
type Field={name:string;value:string;private?:boolean}
export type Block={title:string;rows:Field[]}
const formatId=(s?:string)=>s?.replace(/^(\d{2})(\d{8})(\d)$/,'$1-$2-$3')
const formatPlate=(s:string)=>s.replace(/^([A-Z]{2,3})(\d{3})([A-Z]{2})?$/,(_,a,b,c)=>[a,b,c].filter(Boolean).join(' '))
export function cardData(members:PersonOrUnit[]):Block[]{
  const result:Block[]=[]
  function section(title:string,rows:[string,string|null|undefined,boolean?][]){
    const fields=rows.flatMap(([name,value,sensitive])=>value?.trim()?[{name,value:value.trim(),private:sensitive}]:[])
    if(fields.length)result.push({title,rows:fields})
  }
  for(const d of members)if('first_name' in d){
    const [address,city,province]=unpack('address',d.address)
    section('Conductor',[['Nombre y apellido',label(d)],['CUIT / CUIL',formatId(d.cuil),true],['DNI',d.dni,true],
      ['Teléfono',d.phone],['Domicilio',address,true],['Provincia',province,true],['Localidad',city,true]])
  }
  const units=members.filter((m):m is Vehicle=>'type' in m)
  for(const v of units){
    section(vehicleTypes[v.type],[['Patente',v.plate?formatPlate(v.plate):''],['Interno',v.internal_number,!!v.plate],
      ['Marca',v.brand],['Modelo',v.model],['Año',v.year,true],['Carrocería',v.bodywork,true]])
    if(v.holder){
      const [name,cuit,phone,email]=unpack('holder',v.holder)
      section(units.length>1?'Titular · '+vehicleTypes[v.type].toLowerCase():'Titular',
        [['Nombre',name],['CUIT',formatId(cuit)],['Teléfono',phone],['Correo',email]])
    }
  }
  return result
}
export function selectedBlocks(blocks:Block[],hidden:Set<string>,destination:string){
  const visible=blocks.map((b,i)=>({...b,rows:b.rows.filter(f=>!hidden.has(i+f.name))})).filter(b=>b.rows.length)
  if(destination.trim()&&visible.length)visible.push({title:'Destino',rows:[{name:'Destino',value:destination.trim()}]})
  return visible
}
export function cardText(blocks:Block[]){
  return blocks.map(b=>b.title==='Destino'?'Destino · '+b.rows[0].value:[b.title,...b.rows.map(f=>f.name+' · '+f.value)].join('\n')).join('\n\n')
}
