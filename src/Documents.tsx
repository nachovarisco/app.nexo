import { useEffect,useState } from 'react'
import { Dialog, Empty, Input, SaveForm, message, useSpace } from './controls'
import { attachedTo,currentDocs,day,documentFields,expiry,kindOf,label,normalize,type Attachment,
  type PersonOrUnit,type RecordDoc } from '../shared/domain'
import { versionChain } from './utils/office'
import { bundle, safeName, saveFile, validateFiles } from './attachments'

const suggested={driver:['DNI','Licencia','ART'],vehicle:['RTO','Seguro','Cédula']}
const categories={driver:[...suggested.driver,'Certificado','Habilitación','Cliente','Otro'],
  vehicle:[...suggested.vehicle,'Cobertura','Comprobante','Habilitación','Titularidad','Cliente','Otro']}
const statuses=['Vencido','Vence hoy','Próximo a vencer','Revisar fecha','Fecha pendiente','Vigente','Sin vencimiento']
type Draft={owner:PersonOrUnit;doc?:RecordDoc;renew?:boolean;category?:string}
const statusClass=(status:string)=>'tag '+(status==='Vencido'?'danger':statuses.indexOf(status)<5?'warn':'good')
function DocumentEditor({draft,close}:{draft:Draft;close:()=>void}){
  const {save,refresh}=useSpace()
  const {owner,doc,renew}=draft
  const kind=kindOf(owner)
  const [type,choose]=useState(doc?.document_type||draft.category||categories[kind][0])
  const [name,rename]=useState(doc?.name||draft.category||'')
  const [none,toggle]=useState(!renew&&!!doc?.no_expiry)
  const [keep,retain]=useState<Attachment[]>(!renew&&doc?doc.files:[])
  const [uploads,add]=useState<File[]>([])
  const [error,warn]=useState('')
  function select(files:FileList|null){
    if(!files) return
    const next=[...uploads,...Array.from(files)]
    if(next.length+keep.length>12) return warn('Se admiten hasta 12 archivos por versión.')
    add(next);warn('')
  }
  return <Dialog close={close} title={renew?'Renovar documento':doc?'Editar documento':'Agregar documento'}>
    <p><b>{label(owner)}</b></p>
    {doc&&<p>La versión anterior y sus archivos quedan en el historial. {renew?'Adjuntá los nuevos originales.':'Quitá los adjuntos que quieras reemplazar.'}</p>}
    <SaveForm text={renew?'Guardar renovación':'Guardar documento'} submit={async form=>{
      const values=documentFields({...Object.fromEntries(form),name:name.trim()||type,document_type:type,no_expiry:none})
      if(renew && doc?.files.length && !uploads.length && !form.has('confirmEmpty'))
        throw Error('Adjuntá el nuevo original o indicá que queda pendiente.')
      await validateFiles(uploads,keep)
      await save('documents',{...values,owner_type:kind,owner_id:owner.id,owner_label:label(owner),previous_id:doc?.id||null,
        action:renew?'renew':doc?'edit':'create',keep:keep.map(f=>f.id),retained:keep},uploads)
      await refresh();close()
    }}>
      <div className="pair">
        <label>Tipo<select value={type} onChange={e=>choose(e.target.value)}>
          {[...new Set([...categories[kind],type])].map(t=><option key={t}>{t}</option>)}
        </select></label>
        <label>Nombre<input maxLength={120} placeholder={type} required={type==='Otro'} value={name} onChange={e=>rename(e.target.value)}/></label>
        <Input label="Número" name="document_number" value={doc?.document_number??(type==='DNI'&&'first_name' in owner?owner.dni:'')}/>
        <Input label="Emisión" name="issue_date" type="date" value={renew?'':doc?.issue_date}/>
        <label>Vencimiento<input type="date" name="expiry_date" disabled={none} defaultValue={renew?'':doc?.expiry_date||''}/></label>
        <label className="check"><input checked={none} type="checkbox" onChange={e=>toggle(e.target.checked)}/>Sin vencimiento</label>
      </div>
      <label>Observaciones<textarea name="notes" maxLength={1500} defaultValue={doc?.notes||''} placeholder="Categorías, cobertura o detalles"/></label>
      <label>Fotos o PDF · podés elegir varios<input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>{select(e.target.files);e.target.value=''}}/></label>
      <label className="camera">Tomar foto<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>{select(e.target.files);e.target.value=''}}/></label>
      <small>Frente y dorso en la misma ficha. PDF, JPG, PNG o WEBP. Hasta 10 MB por archivo y 30 MB por versión. Si no adjuntás nada, quedará marcado como «Sin archivo».</small>
      {renew&&!!doc?.files.length&&!uploads.length&&<label className="check"><input type="checkbox" name="confirmEmpty"/>El nuevo archivo queda pendiente</label>}
      {keep.map(f=><div key={f.id} className="line">{f.name}<button type="button" className="text-button" onClick={()=>retain(keep.filter(k=>k!==f))}>Quitar</button></div>)}
      {uploads.map((f,i)=><div key={i} className="line">{keep.length+i+1}. {f.name}<button type="button" className="text-button" onClick={()=>add(uploads.filter((_,j)=>j!==i))}>Quitar</button></div>)}
      {error&&<p role="alert">{error}</p>}
    </SaveForm>
  </Dialog>
}
function Preview({attachment,close}:{attachment:Attachment;close:()=>void}){
  const {file}=useSpace()
  const [preview,set]=useState<{url:string;blob:File}>(),[error,warn]=useState(''),[zoom,scale]=useState(100)
  useEffect(()=>{
    let active=true,url=''
    file(attachment).then(blob=>{
      if(!active)return
      url=URL.createObjectURL(blob);set({blob,url})
    }).catch(e=>warn(message(e)))
    return ()=>{active=false;if(url)URL.revokeObjectURL(url)}
  },[file,attachment])
  return <Dialog title={attachment.name} close={close} wide>
    {error?<p role="alert">{error}</p>:!preview?<p>Abriendo original…</p>:<>
      <div className="actions">
        <button className="primary-button" onClick={()=>saveFile(preview.blob,safeName(preview.blob,0))}>Descargar original</button>
        {attachment.mime.startsWith('image/')&&<label>Zoom <input type="range" min="50" max="300" step="10" value={zoom} onChange={e=>scale(Number(e.target.value))}/> {zoom}%</label>}
      </div>
      <div className="viewer">{attachment.mime==='application/pdf'?
        <iframe src={preview.url} title="Vista del PDF"/>:
        <img alt={attachment.name} src={preview.url} style={{width:zoom+'%'}}/>}</div>
      {attachment.mime==='application/pdf'&&<small>Si tu navegador no muestra el PDF, descargá el original para abrirlo.</small>}
    </>}
  </Dialog>
}
function ShareFiles({docs,close}:{docs:RecordDoc[];close:()=>void}){
  const {file,data}=useSpace()
  const [files,set]=useState<File[]>(),[error,warn]=useState(''),[busy,wait]=useState(false)
  const expired=docs.some(d=>expiry(d)==='Vencido')
  async function prepare(){
    wait(true)
    try{
      const next:File[]=[]
      const all=docs.flatMap(d=>d.files)
      if(all.reduce((n,f)=>n+f.size,0)>100*1024*1024) throw Error('Elegí menos de 100 MB por envío.')
      for(const f of all)next.push(await file(f))
      set(next);warn('')
    }catch(e){warn(message(e))}finally{wait(false)}
  }
  return <Dialog title="Revisar documentación" close={close}>
    {expired&&<p className="inline-error">Hay documentos vencidos en esta selección. Revisá su vigencia antes de enviarlos.</p>}
    {docs.map(d=>{
      const owner=[...data.drivers,...data.vehicles].find(o=>attachedTo(d,o))
      return <p key={d.id}><b>{d.name} · {expiry(d)}</b><br/>{owner?label(owner):'Ficha sin vincular'}<br/>{d.files.map(f=>f.name).join(', ')}</p>
    })}
    <p>Los originales pueden incluir datos personales. Verificá el destinatario antes de compartirlos.</p>
    {!files?<button className="primary-button" disabled={busy} onClick={prepare}>{busy?'Preparando…':'Preparar originales'}</button>:
      <div className="actions">
        <button className="primary-button" onClick={async()=>{
          try{saveFile(await bundle(files),'documentacion.zip')}catch(e){warn(message(e))}
        }}>Descargar ZIP</button>
        {navigator.canShare?.({files})&&<button className="secondary-button" onClick={()=>navigator.share({files}).catch(()=>warn('No se compartieron los archivos.'))}>Compartir archivos</button>}
      </div>}
    {error&&<p role="alert">{error}</p>}
  </Dialog>
}
function Versions({doc,view}:{doc:RecordDoc;view:(f:Attachment)=>void}){
  return <section className="version">
    <small>{doc.action==='renew'?'Renovación':doc.action==='edit'?'Corrección':'Registro'} · {doc.created_at?new Date(doc.created_at).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'}):'Sin fecha de carga'}</small>
    <p>{doc.document_type} · N.º {doc.document_number||'—'} · Emisión {day(doc.issue_date)} · {doc.no_expiry?'Sin vencimiento':'Vencimiento '+day(doc.expiry_date)}</p>
    {doc.notes&&<p>{doc.notes}</p>}
    {doc.files.map((f,i)=><button key={f.id} className="text-button" onClick={()=>view(f)}>Ver página {i+1} · {f.name}</button>)}
  </section>
}
export function Documents({owner,members}:{owner?:PersonOrUnit;members?:PersonOrUnit[]}){
  const {data,admin,open}=useSpace()
  const all=members||[...data.drivers,...data.vehicles]
  const [scope,setScope]=useState(owner?.id||''),[q,search]=useState(''),[status,filter]=useState('')
  const [draft,edit]=useState<Draft>(),[picker,pick]=useState(false),[preview,view]=useState<Attachment>()
  const [selection,select]=useState<string[]>([]),[sharing,share]=useState(false)
  const selected=all.find(o=>o.id===scope) || (scope?owner:undefined)
  const owners=selected?[selected]:all
  const docs=currentDocs(data.documents)
  const labelFor=(d:RecordDoc)=>all.find(o=>attachedTo(d,o))
  const query=normalize(q)
  const found=docs.filter(d=>{
    const o=labelFor(d)
    if((members||scope)&&(!o||!owners.includes(o))) return false
    const text=[o?label(o):Reflect.get(d,'owner_label'),d.name,d.document_type,d.document_number].join(' ')
    return normalize(text).includes(query)
  })
  const shown=found.filter(d=>!status || (status==='Sin archivo'?!d.files.length:expiry(d)===status))
    .sort((a,b)=>statuses.indexOf(expiry(a))-statuses.indexOf(expiry(b))||(a.expiry_date||'').localeCompare(b.expiry_date||''))
  const chosen=shown.filter(d=>selection.includes(d.id))
  const missing=owners.filter(o=>!('first_name' in o)||o.status!=='inactive').flatMap(o=>suggested[kindOf(o)]
    .filter(category=>!docs.some(d=>attachedTo(d,o)&&normalize(d.document_type)===normalize(category))&&normalize(label(o)+' '+category).includes(query))
    .map(category=>({owner:o,category})))
  function reset(){select([]);share(false)}
  return <section className="documents">
    <div className="line"><div><h2>Documentación {owner?'de la ficha':''}</h2><p>{shown.length} registros · {found.filter(d=>expiry(d)==='Vencido').length} vencidos · {found.filter(d=>['Vence hoy','Próximo a vencer'].includes(expiry(d))).length} a 30 días</p></div>
      {admin&&all.length>0&&<button className="primary-button" onClick={()=>selected?edit({owner:selected}):pick(true)}>+ Agregar documento</button>}
    </div>
    {members&&members.length>1&&<div className="actions">
      <button className={scope?'secondary-button':'primary-button'} onClick={()=>{setScope('');reset()}}>Equipo completo</button>
      {members.map(o=><button key={o.id} className={scope===o.id?'primary-button':'secondary-button'} onClick={()=>{setScope(o.id);reset()}}>{label(o)}</button>)}
    </div>}
    <div className="tools">
      <input type="search" placeholder="Buscar documento o titular" aria-label="Buscar documento" value={q} onChange={e=>{search(e.target.value);reset()}}/>
      {!members&&<select aria-label="Filtrar por ficha" value={scope} onChange={e=>{setScope(e.target.value);reset()}}>
        <option value="">Todas las fichas</option>
        {all.map(o=><option key={o.id} value={o.id}>{label(o)}</option>)}
      </select>}
      <select value={status} aria-label="Filtrar por vigencia" onChange={e=>{filter(e.target.value);reset()}}>
        <option value="">Todas las vigencias</option>{[...statuses,'Sin archivo'].map(s=><option key={s}>{s}</option>)}
      </select>
    </div>
    {!!missing.length&&<details className="missing">
      <summary>Sin registrar en la lista sugerida · {missing.length}</summary>
      <small>Referencia de control interno. Revisá qué corresponde a cada ficha.</small>
      {missing.map(m=><div key={m.owner.id+m.category} className="line">
        {label(m.owner)} · {m.category}{admin&&<button className="text-button" onClick={()=>edit(m)}>Cargar</button>}</div>)}
    </details>}
    {!chosen.length&&shown.some(d=>d.files.length>0)&&<p><small>Marcá los documentos para compartirlos o descargarlos juntos en un ZIP.</small></p>}
    {!!chosen.length&&<div className="selection line">
      <b>{chosen.length} seleccionados</b><button className="text-button" onClick={reset}>Limpiar</button>
      <button className="primary-button" onClick={()=>share(true)}>Compartir o descargar</button>
    </div>}
    {!shown.length&&<Empty>{!all.length?'Registrá un chofer o una unidad para agregar sus documentos.':q||status?'No hay documentos que coincidan con esos filtros.':'No hay documentos cargados para esta selección.'}</Empty>}
    {shown.map(d=>{
      const entity=labelFor(d),state=expiry(d),chain=versionChain(d,data.documents)
      return <article key={d.id} className="panel document">
        <div className="doc-head">
          <input type="checkbox" aria-label={'Seleccionar '+d.name} disabled={!d.files.length} checked={selection.includes(d.id)}
            onChange={e=>select(e.target.checked?[...selection,d.id]:selection.filter(id=>id!==d.id))}/>
          <div><b>{d.name}</b>{d.name!==d.document_type&&<small> · {d.document_type}</small>}
            {entity?<button className="text-button" onClick={()=>open(entity)}>{label(entity)}</button>:<p>{Reflect.get(d,'owner_label')} · Sin vincular</p>}</div>
          <div><span className={statusClass(state)}>{state}</span>{d.expiry_date&&!d.no_expiry&&<small> {day(d.expiry_date)}</small>}</div>
          {d.files.length?<button className="secondary-button" onClick={()=>view(d.files[0])}>Ver {d.files.length>1?'primera página':'archivo'}</button>:<small>Sin archivo</small>}
        </div>
        <details open={d.files.length>1||undefined}><summary>Detalles y archivos ({d.files.length}) · {chain.length===1?'1 versión':chain.length+' versiones'}{entity&&admin?' · Editar o renovar':''}</summary>
          <Versions doc={d} view={view}/>
          {entity&&admin&&<div className="actions">
            <button className="secondary-button" onClick={()=>edit({doc:d,owner:entity})}>Editar</button>
            <button className="primary-button" onClick={()=>edit({doc:d,owner:entity,renew:true})}>Renovar</button>
          </div>}
          {chain.length>1&&<details><summary>Versiones anteriores</summary>{chain.slice(1).map(v=><section key={v.id}><b>{v.name}</b><Versions doc={v} view={view}/></section>)}</details>}
        </details>
      </article>
    })}
    {picker&&<Dialog title="Elegí la ficha" close={()=>pick(false)}>{all.map(o=>
      <button key={o.id} className="setup-item" onClick={()=>{pick(false);edit({owner:o})}}>{label(o)}</button>)}</Dialog>}
    {draft&&<DocumentEditor draft={draft} close={()=>{edit(undefined);reset()}}/>}
    {preview&&<Preview attachment={preview} close={()=>view(undefined)}/>}
    {sharing&&<ShareFiles docs={chosen} close={()=>share(false)}/>}
  </section>
}
