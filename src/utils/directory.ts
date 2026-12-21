import {label,normalize,teamFor,type Driver,type Vehicle,type Kind,type PersonOrUnit,type UnitType,type Workspace} from '../../shared/domain.ts'

export const categories:Record<UnitType,string>={
  trailer:'Semis',tractor:'Tractores',truck:'Chasis',drawbar:'Acoplados',other:'Otros'
}
export const groupKeys=Object.keys(categories) as UnitType[]
const {compare}=new Intl.Collator('es-AR',{sensitivity:'base',numeric:true})
export function driverName(d:Driver,byName=false){
  return byName?label(d):d.last_name+', '+d.first_name
}
export function byPlate(a:Vehicle,b:Vehicle){
  return compare(a.plate||a.internal_number||'',b.plate||b.internal_number||'')||
    compare(a.internal_number||'',b.internal_number||'')
}
function byBrand(a:Vehicle,b:Vehicle){
  if(Boolean(a.brand)!==Boolean(b.brand))return a.brand?-1:1
  return compare(a.brand||'',b.brand||'')||compare(a.model||'',b.model||'')||byPlate(a,b)
}
function criteria(o:PersonOrUnit,space:Workspace,filter:string){
  if(!filter)return true
  if(filter==='free')return !teamFor(space,o)
  if(filter==='missingModel')return 'type' in o&&!o.model?.trim()
  if(filter==='missingYear')return 'type' in o&&!o.year?.trim()
  return o.status===filter
}
const searchable=(s:string)=>normalize(s).replace(/[,/()]/g,'')
type Group={key:UnitType|'drivers';title:string;items:PersonOrUnit[]}
export function directoryGroups(space:Workspace,kind:Kind,query:string,filter:string,alternate=false):Group[]{
  const q=searchable(query)
  if(kind==='driver'){
    const items=space.drivers.filter(d=>criteria(d,space,filter)&&
      [label(d),driverName(d),d.dni,d.phone].some(v=>searchable(v||'').includes(q)))
    const first=alternate?'first_name':'last_name',second=alternate?'last_name':'first_name'
    items.sort((a,b)=>compare(a[first],b[first])||compare(a[second],b[second])||compare(a.dni||'',b.dni||''))
    return [{key:'drivers',title:'Choferes',items}]
  }
  const groups=groupKeys.map(key=>({key,title:categories[key],items:[] as Vehicle[]}))
  for(const v of space.vehicles){
    const group=groups.find(g=>g.key===v.type)??groups[groups.length-1]
    const text=[label(v),group.title,v.type==='truck'?'camión rígido':'',v.brand,v.model,v.year,v.bodywork].join(' ')
    if(criteria(v,space,filter)&&searchable(text).includes(q))group.items.push(v)
  }
  for(const group of groups)group.items.sort(alternate?byBrand:byPlate)
  return groups
}
