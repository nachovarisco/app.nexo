import { createContext } from 'react'
import {sameContent} from './archive'
import { supabase } from './supabase'
import { formats, type Attachment, type Fields, type RecordDoc, type Workspace } from '../../shared/domain'

export type Office = {company:string; name:string; displayName:string; role:string; userId:string; logout:()=>void}
export const OfficeContext = createContext<Office | null>(null)
export type Route = 'drivers'|'vehicles'|'assignments'|'documents'
export type Access = {office:Office|null; load:()=>Promise<Workspace>; save:(route:Route,fields:Fields,files?:File[])=>Promise<string>; file:(f:Attachment)=>Promise<File>}

export async function local(path:string,body?:unknown){
  const response=await fetch('/api/'+path,{cache:'no-store',...(body?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }:{})})
  if(!response.ok){
    if(response.status===401 && path!=='login') window.dispatchEvent(new Event('nexo-lock'))
    const error=await response.json().catch(()=>null)
    throw Error(error?.error || 'Revisá que esté funcionando la API local.')
  }
  return response
}
function encode(file:File){
  return new Promise<string>((ok,fail)=>{
    const reader=new FileReader()
    reader.onload=()=>ok(String(reader.result).split(',')[1])
    reader.onerror=()=>fail(Error('No se pudo leer el archivo.'))
    reader.readAsDataURL(file)
  })
}
const bucket='nexo-documentos'
const tables={drivers:'fleet_drivers',vehicles:'fleet_vehicles',assignments:'fleet_assignments',documents:'document_archive'}
function cloudError(e:{code?:string;message?:string}) {
  if(e.code==='23505') return Error('Ya existe ese registro, versión o asignación. Actualizá la lista.')
  if(e.code==='P0001') return Error(e.message || 'Revisá los datos de la ficha.')
  if(e.code==='42501') return Error('Tu cuenta no tiene permisos para esta operación.')
  return Error('No se pudo acceder a la oficina. Revisá la conexión y las migraciones de Supabase.')
}
async function rows(company:string,table:string){
  const list=[]
  for(let offset=0;;offset+=500){
    const query=supabase!.from(table).select('*').eq('company_id',company)
    const sorted=table==='fleet_assignments'?query.order('driver_id').order('vehicle_id'):query.order('id')
    const {data,error}=await sorted.range(offset,offset+499)
    if(error) {
      if(table==='fleet_assignment_history' && ['PGRST205','42P01'].includes(error.code)) return null
      throw cloudError(error)
    }
    list.push(...data)
    if(data.length<500) return list
  }
}
async function loadOffice(company:string):Promise<Workspace>{
  const [drivers,vehicles,active,archive,history]=await Promise.all(
    [...Object.values(tables),'fleet_assignment_history'].map(table=>rows(company,table)))
  if(!drivers||!vehicles||!active||!archive) throw Error('No se pudieron leer las fichas.')
  return {needsMigration:history===null,drivers,vehicles,assignments:[...active,...(history||[])],documents:archive.map(row=>{
    const d=row.details
    return {...d,id:row.id,owner_id:row.owner_id,owner_type:row.owner_type,owner_label:row.owner_label,
      name:row.name,previous_id:row.previous_id,created_at:d.created_at||row.created_at,
      files:d.files??(row.has_file?[{id:row.id,name:d.file_name,mime:d.file_mime,size:d.file_size}]:[])}
  })}
}
export async function officeDocument(o:Office,fields:Fields,files:File[],id=crypto.randomUUID() as string){
  const storage=supabase!.storage.from(bucket)
  const attachments:Attachment[]=[]
  const kept=(fields.retained||[]) as Attachment[]
  for(const file of files){
    const key=crypto.randomUUID(),path=o.company+'/'+key
    const result=await storage.upload(path,file,{contentType:file.type,upsert:false})
    if(result.error) throw Error('No se pudo guardar el adjunto privado.')
    const check=await storage.download(path)
    if(!check.data || !await sameContent(file,check.data)) throw Error('Falló la verificación del original.')
    attachments.push({id:key,name:file.name,mime:file.type,size:file.size})
  }
  const {retained,keep,owner_label,...values}=fields
  const all=[...kept,...attachments]
  const {error}=await supabase!.from('document_archive').insert({
    company_id:o.company,id,owner_type:fields.owner_type,owner_id:fields.owner_id,owner_label,
    name:fields.name,previous_id:fields.previous_id||null,has_file:!!all.length,
    details:{...values,files:all}
  })
  if(error) throw cloudError(error)
  return id
}
export function access(office:Office|null):Access{
  return {office,
    async load(){return office?loadOffice(office.company):(await local('workspace')).json()},
    async file(f){
      if(!Object.hasOwn(formats,f.mime)) throw Error('Formato de archivo no admitido.')
      let blob:Blob
      if(office){
        const {data,error}=await supabase!.storage.from(bucket).download(office.company+'/'+f.id)
        if(error || !data) throw Error('No se pudo acceder al archivo privado.')
        blob=data
      } else blob=await (await local('files/'+f.id)).blob()
      return new File([blob],f.name,{type:f.mime})
    },
    async save(route,fields,files=[]){
      if(!office){
        const uploads=await Promise.all(files.map(async file=>({name:file.name,mime:file.type,data:await encode(file)})))
        return (await (await local(route,{...fields,uploads})).json()).id
      }
      if(office.role!=='admin') throw Error('Solo un administrador puede modificar las fichas.')
      if(route==='documents') return officeDocument(office,fields,files)
      const {id,excelFill,...values}=fields
      if(route==='assignments'){
        const {error}=await supabase!.rpc('nexo_assign_slot',{company:office.company,driver:fields.driver_id,
          motor:fields.vehicle_id,towed:fields.trailer_id,expected:fields.expected,team_slot:fields.slot,prior:fields.prior})
        if(error) throw cloudError(error)
        return String(fields.driver_id)
      }
      const table=supabase!.from(tables[route])
      if(id&&Array.isArray(excelFill)){
        // Enviar únicamente los campos vacíos. Si ya se completaron, se detiene la fila.
        const patch=Object.fromEntries(Object.entries(values).filter(([key])=>excelFill.includes(key)))
        let update=table.update(patch).eq('company_id',office.company).eq('id',id)
        for(const key of Object.keys(patch))update=update.is(key,null)
        const {data,error}=await update.select('id').maybeSingle()
        if(error)throw cloudError(error)
        if(!data)throw Error('La ficha cambió. Volvé a revisar el archivo.')
        return data.id
      }
      const query=id?table.update(values).eq('company_id',office.company).eq('id',id):
        table.insert({...values,company_id:office.company})
      const {data,error}=await query.select('id').single()
      if(error) throw cloudError(error)
      return data.id
    }
  }
}
export function versionChain(d:RecordDoc,docs:RecordDoc[]){
  const chain=[d]
  while(d.previous_id){
    const prev=docs.find(v=>v.id===d.previous_id && v.owner_id===d.owner_id && v.owner_type===d.owner_type)
    if(!prev || chain.includes(prev)) break
    chain.push(prev);d=prev
  }
  return chain
}
