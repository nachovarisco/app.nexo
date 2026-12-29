import { useEffect,useMemo,useState } from 'react'
import { Dialog, Empty, Input, SaveForm, message, useSpace } from './controls'
import {CategoryManager} from './DocumentCategories'
import {documentIndex,emptyFilters,matchesStatus,ownerKey,searchDocuments,statuses,type Filters} from './utils/documentSearch'
import { documentOwners,todayAR,attachedTo,day,documentFields,expiry,kindOf,label,normalize,type Attachment,
  type PersonOrUnit,type DocumentOwner,type RecordDoc } from '../shared/domain'
import { versionChain } from './utils/office'
import { bundle, safeName, saveFile, validateFiles } from './attachments'

const suggested={company:[],driver:['DNI','Licencia','ART'],vehicle:['RTO','Seguro','Cédula']}
const categories={company:['ART','Cláusula de no repetición','Póliza de seguro','Habilitación','Otro'],
  driver:[...suggested.driver,'Cláusula de no repetición','Certificado','Habilitación','Cliente','Otro'],
  vehicle:[...suggested.vehicle,'Póliza de seguro','Cobertura','Comprobante','Habilitación','Titularidad','Cliente','Otro']}
type Draft={owner:DocumentOwner;doc?:RecordDoc;renew?:boolean;category?:string}
const statusClass=(status:string)=>'tag '+(status==='Vencido'?'danger':statuses.indexOf(status)<5?'warn':'good')
function DocumentEditor({draft,close}:{draft:Draft;close:()=>void}){
  const {data,save,refresh}=useSpace()
  const [category,setCategory]=useState(draft.doc?.category_id??''),[managing,manage]=useState(false)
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
      await save('documents',{...values,category_id:category||null,owner_type:kind,owner_id:owner.id,owner_label:label(owner),previous_id:doc?.id||null,
        action:renew?'renew':doc?'edit':'create',keep:keep.map(f=>f.id),retained:keep},uploads)
      await refresh();close()
    }}>
      <div className="pair">
        <label>Tipo de documento<select value={type} onChange={e=>{if(name===type)rename('');choose(e.target.value)}}>
          {[...new Set([...categories[kind],type])].map(t=><option key={t}>{t==='Licencia'?'Licencia de conducir':t}</option>)}
        </select></label>
        <label>Nombre<input maxLength={120} placeholder={type} required={type==='Otro'} value={name} onChange={e=>rename(e.target.value)}/></label>
        <label>Categoría<select value={category} onChange={e=>setCategory(e.target.value)}>
          <option value="">Sin categoría</option>{data.categories?.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}
        </select></label>
        <button type="button" className="text-button" onClick={()=>manage(true)}>Crear o editar categorías</button>
        <Input label="Número" name="document_number" value={doc?.document_number??(type==='DNI'&&'first_name' in owner?owner.dni:'')}/>
        <Input label="Emisión" name="issue_date" type="date" value={renew?'':doc?.issue_date}/>
        <label>Vencimiento<input type="date" name="expiry_date" disabled={none} defaultValue={renew?'':doc?.expiry_date||''}/></label>
        <label className="check"><input checked={none} type="checkbox" onChange={e=>toggle(e.target.checked)}/>Sin vencimiento</label>
      </div>
      <label>Observaciones<textarea name="notes" maxLength={1500} defaultValue={doc?.notes||''} placeholder="Cobertura o detalles"/></label>
      <label>Fotos o PDF · podés elegir varios<input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>{select(e.target.files);e.target.value=''}}/></label>
      <label className="camera">Tomar foto<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>{select(e.target.files);e.target.value=''}}/></label>
      <small>Frente y dorso en la misma ficha. PDF, JPG, PNG o WEBP. Hasta 10 MB por archivo y 30 MB por versión. Si no adjuntás nada, quedará marcado como «Sin archivo».</small>
      {renew&&!!doc?.files.length&&!uploads.length&&<label className="check"><input type="checkbox" name="confirmEmpty"/>El nuevo archivo queda pendiente</label>}
      {keep.map(f=><div key={f.id} className="line">{f.name}<button type="button" className="text-button" onClick={()=>retain(keep.filter(k=>k!==f))}>Quitar</button></div>)}
      {uploads.map((f,i)=><div key={i} className="line">{keep.length+i+1}. {f.name}<button type="button" className="text-button" onClick={()=>add(uploads.filter((_,j)=>j!==i))}>Quitar</button></div>)}
      {error&&<p role="alert">{error}</p>}
    </SaveForm>
    {managing&&<CategoryManager choose={setCategory} close={()=>manage(false)}/>}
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
      const owner=documentOwners(data).find(o=>attachedTo(d,o))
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
function RemoveDocument({doc,close}:{doc:RecordDoc;close:()=>void}){
  const {data,save,refresh}=useSpace()
  const [all,setAll]=useState(false)
  const owner=documentOwners(data).find(o=>attachedTo(doc,o))
  const next=data.documents.find(d=>d.previous_id===doc.id)
  const versions=versionChain(doc,data.documents)
  return <Dialog title="Eliminar documento" close={close}>
    <SaveForm text={all?'Eliminar todas las versiones':'Eliminar'} submit={async()=>{
      await save('documents/remove',{id:doc.id,next_id:next?.id??null,all})
      await refresh()
      close()
    }}>
      <div><b>{doc.name} · {owner?label(owner):Reflect.get(doc,'owner_label')}</b>
        <p>{expiry(doc)} {day(doc.expiry_date)} · Carga del {day(doc.created_at)}</p>
        {next?<p>Se quitará solo esta versión del historial. La versión actual se conserva.</p>:
          versions.length>1&&<>
            <label className="check"><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/>Eliminar las {versions.length} versiones del documento</label>
            {!all&&<p>Volverá a figurar la versión anterior y se usará su vencimiento.</p>}
          </>}
        <small>Se quitará de la aplicación. Los originales quedan en almacenamiento privado para auditoría.</small>
      </div>
      <button type="button" className="secondary-button" onClick={close}>Cancelar</button>
    </SaveForm>
  </Dialog>
}
function OwnerPicker({owners,close,choose}:{owners:DocumentOwner[];close:()=>void;choose:(o:DocumentOwner)=>void}){
  const [query,search]=useState('')
  const found=owners.filter(o=>normalize(label(o)).includes(normalize(query)))
  return <Dialog title="¿De quién es el documento?" close={close}>
    <input aria-label="Buscar titular" type="search" placeholder="Empresa, chofer o patente" value={query} onChange={e=>search(e.target.value)}/>
    {!found.length&&<Empty>No hay titulares con ese nombre o patente.</Empty>}
    {found.map(o=><button key={ownerKey(o)} className="setup-item" onClick={()=>choose(o)}>{label(o)}</button>)}
  </Dialog>
}
export function Documents({owner,members,initialStatus='',expanded=false}:{owner?:PersonOrUnit;members?:PersonOrUnit[];initialStatus?:string;expanded?:boolean}){
  const {data,admin,open}=useSpace()
  const all=members||documentOwners(data)
  const [f,setFilters]=useState<Filters>({...emptyFilters,owner:owner?ownerKey(owner):'',state:initialStatus})
  const [managing,manage]=useState(false)
  const [removing,remove]=useState<RecordDoc>()
  const [draft,edit]=useState<Draft>(),[picker,pick]=useState(false),[preview,view]=useState<Attachment>()
  const [selection,select]=useState<string[]>([]),[sharing,share]=useState(false)
  const candidates=all.filter(o=>!f.scope||kindOf(o)===f.scope).sort((a,b)=>label(a).localeCompare(label(b),'es-AR'))
  const selected=f.scope==='company'?data.company:candidates.find(o=>ownerKey(o)===f.owner)
  const owners=selected?[selected]:candidates
  const today=todayAR()
  const index=useMemo(()=>documentIndex(data,members,today),[data,members,today])
  const found=searchDocuments(index,f)
  const shown=found.filter(({doc,state})=>matchesStatus(state,doc.files.length,f.state))
  const chosen=shown.map(row=>row.doc).filter(d=>selection.includes(d.id))
  const types=[...new Set([...Object.values(categories).flat(),...index.map(row=>row.doc.document_type)])].sort()
  const existing=useMemo(()=>new Set(index.map(({key,doc})=>key+'/'+normalize(doc.document_type))),[index])
  const query=normalize(f.query)
  const advanced=!!(f.type||f.category||f.from||f.to)
  const filtering=advanced||!!(f.query||f.state||f.scope||!members&&f.owner)
  function change(patch:Partial<Filters>){setFilters({...f,...patch});reset()}
  const missing=advanced||f.state?[]:owners.filter(o=>!('first_name' in o)||o.status!=='inactive').flatMap(o=>suggested[kindOf(o)]
    .filter(category=>!existing.has(ownerKey(o)+'/'+normalize(category))&&normalize(label(o)+' '+category).includes(query))
    .map(category=>({owner:o,category})))
  function reset(){select([]);share(false)}
  return <section className="documents">
    <div className="line"><h2>Documentación {owner?'de la ficha':''}</h2>
      {admin&&<div className="actions">
        <button className="text-button" onClick={()=>manage(true)}>Categorías</button>
        {!!owners.length&&<button className="primary-button" onClick={()=>selected?edit({owner:selected}):pick(true)}>+ Agregar documento</button>}
      </div>}
    </div>
    {members&&members.length>1&&<div className="actions team-filters">
      <button className={f.owner?'secondary-button':'primary-button'} onClick={()=>change({owner:''})}>Equipo completo</button>
      {members.map(o=><button key={o.id} className={f.owner===ownerKey(o)?'primary-button':'secondary-button'} onClick={()=>change({owner:ownerKey(o)})}>{label(o)}</button>)}
    </div>}
    <div className="doc-search">
      <label>Buscar<input type="search" placeholder="Documento, titular o archivo" aria-label="Buscar documento" value={f.query} onChange={e=>change({query:e.target.value})}/></label>
      {!members&&<>
        <label>Corresponde a<select value={f.scope} onChange={e=>change({scope:e.target.value,owner:''})}>
          <option value="">Todos</option><option value="company">Empresa · {data.company?.company_name}</option>
          <option value="driver">Choferes</option><option value="vehicle">Vehículos</option>
        </select></label>
        {f.scope!=='company'&&<label>{f.scope==='driver'?'Chofer':f.scope==='vehicle'?'Vehículo':'Titular'}
          <select value={f.owner} onChange={e=>change({owner:e.target.value})}>
            <option value="">Todos</option>
            {candidates.map(o=><option key={ownerKey(o)} value={ownerKey(o)}>{label(o)}</option>)}
          </select></label>}
      </>}
      <label>Vigencia<select value={f.state} aria-label="Filtrar por vigencia" onChange={e=>change({state:e.target.value})}>
        <option value="">Todas</option>{[...statuses,'Próximos','Alertas','Sin archivo'].map(s=><option key={s} value={s}>{s==='Próximos'?'Vence en 30 días o menos':s}</option>)}
      </select></label>
    </div>
    <details className="doc-more">
      <summary>Tipo, categoría y fecha de vencimiento{advanced?' · Filtros activos':''}</summary>
      <div className="doc-search">
        <label>Tipo de documento<select value={f.type} onChange={e=>change({type:e.target.value})}>
          <option value="">Todos</option>{types.map(t=><option key={t} value={t}>{t==='Licencia'?'Licencia de conducir':t}</option>)}
        </select></label>
        <label>Categoría<select value={f.category} onChange={e=>change({category:e.target.value})}>
          <option value="">Todas</option><option value="none">Sin categoría</option>
          {data.categories?.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        <label>Vence desde<input type="date" value={f.from} onChange={e=>change({from:e.target.value})}/></label>
        <label>Vence hasta<input type="date" value={f.to} onChange={e=>change({to:e.target.value})}/></label>
      </div>
    </details>
    {f.from&&f.to&&f.from>f.to&&<p role="alert">La fecha «hasta» debe ser igual o posterior a «desde».</p>}
    <div className="line doc-counts">
      <div className="actions">{[['Vencido','Vencidos','danger'],['Próximos','Vencen en 30 días','warn'],['Vigente','Vigentes','good']].map(([state,title,tone])=>
        <button key={state} data-guide={state==='Vencido'?'expired':undefined} className={'tag '+tone} aria-pressed={f.state===state}
          onClick={()=>change({state:f.state===state?'':state})}>{title} · {found.filter(r=>matchesStatus(r.state,0,state)).length}</button>)}</div>
      <span role="status">{shown.length} {shown.length===1?'documento':'documentos'}</span>
      {filtering&&<button data-guide="clear-docs" className="text-button" onClick={()=>change({...emptyFilters,owner:members?f.owner:''})}>Limpiar filtros</button>}
    </div>
    {!!missing.length&&<details className="missing">
      <summary>Sin registrar en la lista sugerida · {missing.length}</summary>
      <small>Referencia de control interno. Revisá qué corresponde a cada ficha.</small>
      {missing.map(m=><div key={m.owner.id+m.category} className="line">
        {label(m.owner)} · {m.category}{admin&&<button className="text-button" onClick={()=>edit(m)}>Cargar</button>}</div>)}
    </details>}
    {!chosen.length&&shown.some(r=>r.doc.files.length>0)&&<p><small>Marcá los documentos para compartirlos o descargarlos juntos en un ZIP.</small></p>}
    {!!chosen.length&&<div className="selection line">
      <b>{chosen.length} seleccionados</b><button className="text-button" onClick={reset}>Limpiar</button>
      <button className="primary-button" onClick={()=>share(true)}>Compartir o descargar</button>
    </div>}
    {!shown.length&&<Empty>{!all.length?'Registrá un chofer o una unidad para agregar sus documentos.':filtering?'No hay documentos que coincidan con esos filtros.':'No hay documentos cargados para esta selección.'}</Empty>}
    {shown.map(({doc:d,entity,category,state})=>{
      const chain=versionChain(d,data.documents)
      return <article key={d.id} className="panel document">
        <div className="doc-head">
          <input type="checkbox" aria-label={'Seleccionar '+d.name} disabled={!d.files.length} checked={selection.includes(d.id)}
            onChange={e=>select(e.target.checked?[...selection,d.id]:selection.filter(id=>id!==d.id))}/>
          <div><b>{d.name}</b>{d.name!==d.document_type&&<small> · {d.document_type}</small>}
            {category&&<small className="category-tag">{category}</small>}
            {entity?'company_name' in entity?<p>{label(entity)}</p>:<button className="text-button" onClick={()=>open(entity)}>{label(entity)}</button>:<p>{Reflect.get(d,'owner_label')} · Sin vincular</p>}</div>
          <div><span className={statusClass(state)}>{state}</span>{d.expiry_date&&!d.no_expiry&&<small> {day(d.expiry_date)}</small>}</div>
          <div className="doc-actions">
            {d.files.length?<button className="secondary-button" onClick={()=>view(d.files[0])}>Ver {d.files.length>1?'primera página':'archivo'}</button>:<small>Sin archivo</small>}
            {admin&&<button className="text-button remove" onClick={()=>remove(d)}>Eliminar documento</button>}
          </div>
        </div>
        <details open={expanded||d.files.length>1||undefined}><summary data-guide="doc-details">Detalles y archivos ({d.files.length}) · {chain.length===1?'1 versión':chain.length+' versiones'}{entity&&admin?' · Editar o renovar':''}</summary>
          <Versions doc={d} view={view}/>
          {entity&&admin&&<div className="actions">
            <button className="secondary-button" onClick={()=>edit({doc:d,owner:entity})}>Editar</button>
            <button className="primary-button" onClick={()=>edit({doc:d,owner:entity,renew:true})}>Renovar</button>
          </div>}
          {chain.length>1&&<details><summary>Versiones anteriores</summary>{chain.slice(1).map(v=><section key={v.id}><b>{v.name}</b><Versions doc={v} view={view}/>{admin&&<button className="text-button remove" onClick={()=>remove(v)}>Eliminar esta versión</button>}</section>)}</details>}
        </details>
      </article>
    })}
    {removing&&<RemoveDocument doc={removing} close={()=>{remove(undefined);reset()}}/>}
    {managing&&<CategoryManager close={()=>manage(false)}/>}
    {picker&&<OwnerPicker owners={owners} close={()=>pick(false)} choose={o=>{pick(false);edit({owner:o})}}/>}
    {draft&&<DocumentEditor draft={draft} close={()=>{edit(undefined);reset()}}/>}
    {preview&&<Preview attachment={preview} close={()=>view(undefined)}/>}
    {sharing&&<ShareFiles docs={chosen} close={()=>share(false)}/>}
  </section>
}
