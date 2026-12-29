import {attachedTo, documentOwners, documentFields, kindOf, label, ownerFields, type Attachment, type Fields, type RecordDoc, type Workspace} from '../../shared/domain.ts'
import {validateFiles} from '../attachments.ts'

type ArchiveTarget={
  company:string
  role:string
  load:()=>Promise<Workspace>
  createOwner:(table:'fleet_drivers'|'fleet_vehicles',body:Fields)=>Promise<void>
  saveFile:(attachment:Attachment,file:File)=>Promise<void>
  readFile:(attachment:Attachment)=>Promise<File>
  createCategory?:(name:string)=>Promise<string>
  createDocument:(fields:Fields,id:string)=>Promise<void>
  linkLegacy?:(id:string,previous:string)=>Promise<void>
}

export async function sameContent(a:Blob,b:Blob){
  if(a.size!==b.size)return false
  async function hash(f:Blob){return new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))}
  const [left,right]=await Promise.all([hash(a),hash(b)])
  return left.every((n,i)=>n===right[i])
}
function ordered(docs:RecordDoc[]){
  const sorted:RecordDoc[]=[],ids=new Set<string>()
  while(sorted.length<docs.length){
    const previous=sorted.length
    for(const d of docs){
      if(ids.has(d.id))continue
      if(d.previous_id&&!ids.has(d.previous_id))continue
      sorted.push(d)
      ids.add(d.id)
    }
    if(sorted.length===previous)throw Error('Historial local incompleto o repetido.')
  }
  return sorted
}

export async function importArchive(company:string,source:Workspace,read:(f:Attachment)=>Promise<File>,
  target:ArchiveTarget,progress:(text:string)=>void){
  if(!company||target.company!==company||target.role!=='admin')throw Error('Se necesita acceso de administrador en la misma empresa.')
  const remote=await target.load()
  if(remote.needsMigration)throw Error('Completá primero la configuración de la oficina.')
  const owners=[...source.drivers,...source.vehicles]
  const holders=documentOwners(source)
  const docs=ordered(source.documents)
  const categories=new Map<string,string>()
  for(const cat of source.categories??[]){
    const existing=remote.categories?.find(c=>c.name.toLowerCase()===cat.name.toLowerCase())
    if(existing)categories.set(cat.id,existing.id)
  }
  const checked=new Map<string,Attachment>()
  const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
  function matches(d:RecordDoc,other:RecordDoc){
    return d.owner_id===other.owner_id&&d.owner_type===other.owner_type&&
      (d.previous_id||null)===(other.previous_id||null)&&
      JSON.stringify(documentFields({...d}))===JSON.stringify(documentFields({...other}))&&
      d.files.length===other.files.length&&d.files.every((f,i)=>other.files[i].size===f.size&&other.files[i].mime===f.mime)
  }
  for(const d of docs){
    if(!holders.some(o=>attachedTo(d,o))||d.files.some(f=>!uuid.test(f.id)))throw Error('Revisá los vínculos del archivo local.')
    const existing=remote.documents.find(v=>v.id===d.id)
    const canLink=existing&&target.linkLegacy&&d.previous_id&&!existing.previous_id&&matches(d,{...existing,previous_id:d.previous_id})
    if(existing&&!canLink&&!matches(d,existing))throw Error('Ya hay una versión distinta con el mismo identificador. No se reemplazó.')
  }
  for(const o of owners){
    const driver='first_name' in o
    const values=ownerFields(kindOf(o),{...o})
    const other=(driver?remote.drivers:remote.vehicles).find(v=>v.id===o.id)
    if(other&&JSON.stringify(ownerFields(kindOf(other),{...other}))!==JSON.stringify(values))
      throw Error('Hay una ficha modificada en oficina. Revisá las diferencias antes de continuar.')
    if(!other)await target.createOwner(driver?'fleet_drivers':'fleet_vehicles',{...values,id:o.id,company_id:company})
  }
  let count=0
  for(const d of docs){
    const owner=holders.find(o=>attachedTo(d,o))!
    const existing=remote.documents.find(v=>v.id===d.id)
    const retained:Attachment[]=[]
    for(const [i,f] of d.files.entries()){
      const dest=existing?.files[i]||checked.get(f.id)||f
      if(checked.get(f.id)?.id!==dest.id){
        const file=await read(f)
        await validateFiles([file],[])
        if(file.size!==f.size||file.type!==f.mime)throw Error('El archivo local no coincide con su ficha.')
        if(!existing)await target.saveFile(f,file)
        if(!await sameContent(file,await target.readFile(dest)))throw Error('El original de oficina difiere del local.')
        checked.set(f.id,dest)
      }
      retained.push({...f,id:dest.id})
    }
    await validateFiles([],retained)
    if(!existing){
      if(d.category_id&&!categories.has(d.category_id)){
        const cat=source.categories?.find(c=>c.id===d.category_id)
        if(!cat||!target.createCategory)throw Error('Revisá la categoría del documento.')
        categories.set(cat.id,await target.createCategory(cat.name))
      }
      await target.createDocument({...documentFields({...d}),category_id:d.category_id?categories.get(d.category_id):null,owner_id:d.owner_id,owner_type:d.owner_type,
        owner_label:label(owner),previous_id:d.previous_id,action:d.action||'create',created_at:d.created_at,retained},d.id)
      count++
    }else if(d.previous_id&&!existing.previous_id&&target.linkLegacy){
      await target.linkLegacy(d.id,d.previous_id)
    }
    progress('Verificados '+checked.size+' archivos. Versiones nuevas · '+count)
  }
  const result=await target.load()
  if(owners.some(o=>!('first_name' in o?result.drivers:result.vehicles).some(v=>v.id===o.id))||
    docs.some(d=>!result.documents.some(v=>d.id===v.id&&matches(d,v))))
    throw Error('No se pudo verificar la carga completa. Volvé a intentar para reanudar.')
  return {owners:owners.length,documents:docs.length,files:checked.size,added:count}
}
