import {currentDocs,day,documentOwners,expiry,kindOf,label,normalize,todayAR,type DocumentOwner,type Workspace} from '../../shared/domain.ts'

export const statuses=['Vencido','Vence hoy','Próximo a vencer','Revisar fecha','Fecha pendiente','Vigente','Sin vencimiento']
export const emptyFilters={query:'',scope:'',owner:'',type:'',category:'',from:'',to:'',state:''}
export type Filters=typeof emptyFilters
export const ownerKey=(o:DocumentOwner)=>kindOf(o)+'/'+o.id
export function documentIndex(data:Workspace,members?:DocumentOwner[],today=todayAR()){
  const owners=new Map((members??documentOwners(data)).map(o=>[ownerKey(o),o]))
  const categories=new Map(data.categories?.map(c=>[c.id,c.name]))
  return currentDocs(data.documents).flatMap(doc=>{
    const key=doc.owner_type+'/'+doc.owner_id,entity=owners.get(key)
    if(members&&!entity)return []
    const category=doc.category_id?categories.get(doc.category_id):undefined
    const state=expiry(doc,today)
    const search=normalize([entity?label(entity):Reflect.get(doc,'owner_label'),doc.name,doc.document_type,doc.document_number,
      category,day(doc.expiry_date),...doc.files.map(f=>f.name)].join(' '))
    return [{doc,key,entity,category,state,search}]
  }).sort((a,b)=>statuses.indexOf(a.state)-statuses.indexOf(b.state)||
    (a.doc.expiry_date||'').localeCompare(b.doc.expiry_date||''))
}
export function searchDocuments(index:ReturnType<typeof documentIndex>,f:Filters){
  const query=normalize(f.query)
  return index.filter(({doc,key,search})=>{
    if(f.scope&&doc.owner_type!==f.scope||f.owner&&key!==f.owner)return false
    if(f.type&&doc.document_type!==f.type||f.category&&(doc.category_id||'none')!==f.category)return false
    if(f.from||f.to){
      const date=doc.expiry_date
      if(doc.no_expiry||!date||f.from&&date<f.from||f.to&&date>f.to)return false
    }
    return !query||search.includes(query)
  })
}
export function matchesStatus(state:string,files:number,filter:string){
  if(filter==='Sin archivo')return !files
  if(filter==='Próximos')return ['Vence hoy','Próximo a vencer'].includes(state)
  if(filter==='Alertas')return statuses.slice(0,4).includes(state)
  return !filter||filter===state
}
