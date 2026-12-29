import { useState } from 'react'
import { FleetSlides } from './FleetSlides'
import { ShareCard } from './ShareCard'
import {extraFields,pack,unpack} from './utils/card'
import { Dialog, Empty, Input, SaveForm, useSpace, message } from './controls'
import { Services } from './Services'
import { Documents } from './Documents'
import { ImportExcel } from './ImportExcel'
import {byPlate,directoryGroups,driverName} from './utils/directory'
import { driverFields,vehicleFields } from './utils/importRows'
import { activeTeams, attachedTo, currentDocs, day, kindOf, label, ownerFields, teamMembers, vehicleTypes,
  type Driver,type Kind,type PersonOrUnit,type Vehicle,type Team,type UnitType } from '../shared/domain'

function details(o:PersonOrUnit){
  return Object.entries('first_name' in o?driverFields:vehicleFields).map(([key,title])=>{
    const raw=Reflect.get(o,key)
    const v=key==='address'||key==='holder'?unpack(key,raw).filter(Boolean).join(' · '):raw
    return {key,title,value:['birth_date','hired_on'].includes(key)&&v?day(v):v}
  })
}
function brief(o:PersonOrUnit){
  return ('first_name' in o?[o.dni&&'DNI '+o.dni,o.phone]:[o.brand,o.model,o.year,o.bodywork]).filter(Boolean).join(' · ')
}
function EditOwner({owner,kind,close,initialType}:{owner?:PersonOrUnit;kind:Kind;close:()=>void;initialType?:UnitType}){
  const {save,refresh}=useSpace()
  const driver=kind==='driver'
  const fields=Object.entries(driver?driverFields:vehicleFields)
  const group=driver?'address':'holder'
  const parts=unpack(group,owner&&Reflect.get(owner,group))
  const input=([k,title]:string[])=>k===group?extraFields[group].map((caption,i)=>
    <Input key={k+i} name={k+i} label={caption} value={parts[i]} type={!driver&&i===3?'email':!driver&&i===2?'tel':'text'}/>
  ):<Input key={k} name={k} label={title} value={owner&&Reflect.get(owner,k)}
    type={['birth_date','hired_on'].includes(k)?'date':k==='email'?'email':k==='phone'?'tel':'text'} required={k==='first_name'||k==='last_name'}/>
  return <Dialog title={owner?'Editar ficha':driver?'Nuevo chofer':'Nueva unidad'} close={close}>
    <SaveForm submit={async form=>{
      form.set(group,pack(group,extraFields[group].map((_,i)=>String(form.get(group+i)||''))))
      const values=ownerFields(kind,{...Object.fromEntries(form),status:driver?owner?.status:undefined})
      await save(driver?'drivers':'vehicles',{...values,id:owner?.id})
      await refresh();close()
    }}>
      {!driver&&<><label>Tipo de unidad<select name="type" defaultValue={(owner as Vehicle)?.type||initialType||'truck'}>
        {Object.entries(vehicleTypes).map(([k,v])=><option value={k} key={k}>{v}</option>)}
      </select></label><small>Completá la patente o el número interno para poder identificarla.</small></>}
      <div className="pair">{fields.slice(0,driver?4:6).map(input)}</div>
      <details open={!!owner}><summary>{driver?'Datos personales y contacto':'Información técnica y titular'}</summary>
        <div className="pair">{fields.slice(driver?4:6).map(input)}</div>
        <label>Observaciones<textarea name="notes" maxLength={1500} defaultValue={owner?.notes||''}/></label>
      </details>
    </SaveForm>
  </Dialog>
}
function DirectoryRow({item:o,count,byName}:{item:PersonOrUnit;count:number;byName:boolean}){
  const {open,data}=useSpace()
  const person='first_name' in o
  const assigned=activeTeams(data,o).map(t=>teamMembers(data,t).filter(m=>m!==o)
    .map(m=>'first_name' in m?driverName(m):m.plate||m.internal_number).filter(Boolean).join(' · ')).filter(Boolean)
  const identity=person?driverName(o,byName):o.plate||'Int. '+o.internal_number
  const sub=person?(o.dni?'DNI '+o.dni:'Sin DNI'):(o.plate&&o.internal_number?'Int. '+o.internal_number:'')
  const info=person?o.phone:[o.brand,o.model].filter(Boolean).join(' ')
  return <li>
    <button data-guide={person?"driver-row":"unit-row"} className="directory-line directory-item" onClick={()=>open(o)}>
      <span className="directory-id"><strong>{identity}</strong>{sub&&<small>{sub}</small>}</span>
      <span className="directory-info">{info||(person?'Sin teléfono':'Marca y modelo pendientes')}
        {!person&&(o.year||o.bodywork)&&<small>{[o.year,o.bodywork].filter(Boolean).join(' · ')}</small>}
      </span>
      <span className="directory-assignment">
        {assigned.length?assigned.map((s,i)=><span className="assigned-line" key={i}>{s}</span>):(!person||o.status!=='inactive'?'Sin asignación':'')}
        {person&&o.status==='inactive'&&<small>Archivado</small>}
      </span>
      <span className="directory-docs">{count} {count===1?'doc.':'docs.'}</span>
      <svg className="directory-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
  </li>
}

export function Directory({kind,hidden=false,initialCategory=""}:{kind:Kind;hidden?:boolean;initialCategory?:string}){
  const {data,admin}=useSpace()
  const [q,search]=useState(''),[type,filter]=useState(''),[adding,add]=useState(false)
  const [category,choose]=useState(initialCategory),[alternate,sort]=useState(false)
  if(hidden)return null
  const driver=kind==='driver'
  const total=driver?data.drivers.length:data.vehicles.length
  const groups=directoryGroups(data,kind,q,type,alternate)
  const listing=driver||!!(category||q||type)
  const visible=groups.filter(g=>listing&&(!category||category==='all'||g.key===category)&&g.items.length)
  const count=visible.reduce((sum,g)=>sum+g.items.length,0)
  const counts=new Map<string,number>()
  for(const doc of currentDocs(data.documents)){
    if(doc.owner_type===kind)counts.set(doc.owner_id,(counts.get(doc.owner_id)??0)+1)
  }
  function clear(){search('');filter('');choose('')}
  return <section className="directory" aria-label={driver?'Listado de choferes':'Listado de flota'}>
    {!driver&&<FleetSlides groups={groups} category={category} choose={choose}/>}
    <div className="tools">
      <input type="search" aria-label="Buscar ficha" placeholder={driver?'Apellido, nombre, DNI o teléfono':'Patente, interno, marca o modelo'} value={q} onChange={e=>search(e.target.value)}/>
      <select aria-label="Filtrar fichas" value={type} onChange={e=>filter(e.target.value)}>
        <option value="">{driver?'Todos los estados':'Todos los estados y datos'}</option>
        {driver&&<><option value="available">Activos</option><option value="inactive">Archivados</option></>}
        <option value="free">Sin asignación</option>
        {!driver&&<><option value="missingModel">Sin modelo</option><option value="missingYear">Sin año</option></>}
      </select>
      {admin&&<ImportExcel kind={kind}/>}
      {admin&&<button className="primary-button" onClick={()=>add(true)}>{driver?'+ Nuevo chofer':'+ Nueva unidad'}</button>}
    </div>
    {listing&&<><div className="line directory-controls">
      <div className="actions"><span role="status">{count} de {total} {driver?'choferes':'unidades'}</span>
        {(type||q||category)&&<button className="text-button" onClick={clear}>Limpiar filtros</button>}</div>
      <select aria-label="Ordenar listado" value={alternate?'second':'first'} onChange={e=>sort(e.target.value==='second')}>
        <option value="first">{driver?'Apellido':'Patente'} A–Z</option>
        <option value="second">{driver?'Nombre':'Marca'} A–Z</option>
      </select>
    </div>
    {!count&&<Empty>{!total?driver?'Todavía no hay choferes. Registrá uno para armar su equipo.':'Registrá cada chasis, tractor, semirremolque o acoplado por separado.':
      q||type?'No hay coincidencias con esos filtros.':'Todavía no hay unidades de este tipo.'}</Empty>}
    {visible.map(g=><section key={g.key} className="directory-group" aria-label={g.title}>
      {!driver&&<h2>{g.title} <span>{g.items.length}</span></h2>}
      <div className="directory-line directory-head" aria-hidden="true">
        <span>{driver?(alternate?'Nombre y apellido':'Apellido y nombre'):'Patente'}</span>
        <span>{driver?'Teléfono':'Marca y modelo'}</span>
        <span>{driver?'Equipo':'Asignación'}</span><span>Documentos</span>
      </div>
      <ul aria-label={g.title}>{g.items.map(o=>
        <DirectoryRow key={o.id} item={o} count={counts.get(o.id)??0} byName={alternate}/>
      )}</ul>
    </section>)}
    </>}
    {adding&&<EditOwner kind={kind} initialType={Object.hasOwn(vehicleTypes,category)?category as UnitType:undefined} close={()=>add(false)}/>}
  </section>
}

function Assign({driver,team,slot,close}:{driver:Driver;team?:Team;slot:number;close:(saved?:boolean)=>void}){
  const {data,save,refresh}=useSpace()
  const [motor,setMotor]=useState(team?.vehicle_id||''),[towed,setTowed]=useState(team?.trailer_id||'')
  const type=data.vehicles.find(v=>v.id===motor)?.type
  const [query,search]=useState('')
  const plate=query.toUpperCase().replace(/[\s-]/g,'')
  const motors=data.vehicles.filter(v=>['truck','tractor'].includes(v.type))
  const matched=motors.filter(v=>[v.plate,v.internal_number].some(s=>s?.includes(plate)))
  const busyUnit=(v:Vehicle)=>activeTeams(data,v).some(t=>t!==team)
  const options=(units:Vehicle[])=>units.sort(byPlate).map(v=>{
    const busy=busyUnit(v)
    return <option key={v.id} value={v.id} disabled={busy}>{label(v)} · {brief(v)}{busy?' (asignado)':''}</option>
  })
  return <Dialog title={team?'Cambiar equipo '+slot:'Asignar camión'} close={()=>close()}>
    <p>{label(driver)}</p>
    <SaveForm text="Guardar equipo" submit={async()=>{
      await save('assignments',{driver_id:driver.id,slot,prior:team?.vehicle_id??null,vehicle_id:motor||null,trailer_id:towed||null,expected:team?.started_at||null})
      await refresh();close(true)
    }}>
      <label>Buscar patente del camión<input type="search" value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} placeholder="Filtrar unidades motrices"/></label>
      {plate&&matched.length===0&&<small>Sin coincidencias. Revisá la patente.</small>}
      {plate&&matched.length===1&&matched[0].id!==motor&&<button className="secondary-button" type="button"
        disabled={busyUnit(matched[0])}
        onClick={()=>{setMotor(matched[0].id);setTowed('');search('')}}>Elegir {label(matched[0])}</button>}
      <label>Chasis o tractor<select required value={motor} onChange={e=>{setMotor(e.target.value);setTowed('')}}>
        <option value="">Elegir unidad motriz</option>{options(motors.filter(v=>v.id===motor||matched.includes(v)))}
      </select></label>
      {motor&&<label>{type==='truck'?'Acoplado':'Semirremolque'} · opcional<select value={towed} onChange={e=>setTowed(e.target.value)}>
        <option value="">Sin segunda unidad</option>{options(data.vehicles.filter(v=>v.type===(type==='truck'?'drawbar':'trailer')))}
      </select></label>}
      <small>Las unidades de otros equipos están bloqueadas. Los cambios afectan solo al equipo {slot} y se guardan en el historial.</small>
    </SaveForm>
  </Dialog>
}
function Info({owner,selected}:{owner:PersonOrUnit;selected:boolean}){
  const {open,data}=useSpace()
  const info=details(owner)
  const visible=info.filter((f,i)=>i<('first_name' in owner?4:6)||f.value)
  return <article className="panel info">
    <span className="panel-kicker">{'first_name' in owner?owner.status==='inactive'?'CHOFER ARCHIVADO':'CHOFER':vehicleTypes[owner.type].toUpperCase()}</span>
    <h2>{'first_name' in owner?label(owner):owner.plate||owner.internal_number}</h2>
    <dl>{visible.map(f=><div key={f.key}><dt>{f.title}</dt><dd>{f.value||'—'}</dd></div>)}</dl>
    {owner.notes&&<p>{owner.notes}</p>}
    <div className="line"><small>{currentDocs(data.documents).filter(d=>attachedTo(d,owner)).length} documentos</small>
      {!selected&&<button data-guide="profile-link" className="text-button" onClick={()=>open(owner)}>Abrir ficha →</button>}</div>
  </article>
}
function ShareData({members,close}:{members:PersonOrUnit[];close:()=>void}){
  const rows=members.map(o=>({title:'first_name' in o?'Chofer':vehicleTypes[o.type],fields:details(o).filter(f=>f.value)}))
  const [excluded,set]=useState(rows.flatMap((r,i)=>r.fields.filter(f=>['address','emergency','birth_date','hired_on','cuil','email','engine','chassis','holder'].includes(f.key)).map(f=>i+f.key)))
  const [notice,show]=useState('')
  const text=rows.map((r,i)=>{
    const items=r.fields.filter(f=>!excluded.includes(i+f.key)).map(f=>f.title+' · '+f.value)
    return items.length?[r.title,...items].join('\n'):''
  }).filter(Boolean).join('\n\n')
  return <Dialog title="Compartir datos" close={close}>
    {rows.map((r,i)=><details key={i}><summary>{r.title} · elegir campos</summary>
      {r.fields.map(f=><label className="check" key={f.key}><input type="checkbox" checked={!excluded.includes(i+f.key)}
        onChange={e=>set(e.target.checked?excluded.filter(k=>k!==i+f.key):[...excluded,i+f.key])}/>{f.title}</label>)}</details>)}
    <textarea className="share-preview" readOnly value={text} aria-label="Vista previa"/>
    <div className="actions"><button disabled={!text} className="primary-button" onClick={async()=>{
      try{await navigator.clipboard.writeText(text);show('Datos copiados.')}catch{show('Seleccioná el texto para copiarlo.')}
    }}>Copiar datos</button>
      {'share' in navigator&&<button disabled={!text} className="secondary-button" onClick={()=>navigator.share({text}).catch(()=>show('No se compartió.'))}>Compartir</button>}</div>
    <p role="status">{notice}</p>
  </Dialog>
}

export function Profile({owner,back,initialTeam=1}:{owner:PersonOrUnit;back:()=>void;initialTeam?:number}){
  const {data,admin,save,refresh}=useSpace()
  const [dialog,set]=useState(''),[error,setError]=useState('')
  const close=()=>{set('');setError('')}
  const [selected,select]=useState(initialTeam)
  const teams=activeTeams(data,owner)
  const team=teams.find(t=>(t.slot??1)===selected)??teams[0]
  const slot=team?.slot??1
  const members=team?teamMembers(data,team):[owner]
  const freeSlot=teams.reduce((next,t)=>(t.slot??1)===next?next+1:next,1)
  const editingSlot=dialog==='add'?freeSlot:slot
  const driver=members.find((m):m is Driver=>'first_name' in m)
  const history=data.assignments.filter(t=>'first_name' in owner?t.driver_id===owner.id:t.vehicle_id===owner.id||t.trailer_id===owner.id)
    .sort((a,b)=>(b.started_at||'').localeCompare(a.started_at||''))
  const person='first_name' in owner
  async function archive(){
    if(!person) return
    try {
      await save('drivers',{...ownerFields('driver',{...owner,status:owner.status==='inactive'?'available':'inactive'}),id:owner.id})
      await refresh();setError('');close()
    }catch(e){setError(message(e))}
  }
  return <>
    <button data-guide="back" className="text-button" onClick={back}>← Volver a {person?'Choferes':'Flota'}</button>
    <div className="page-heading">
      <div><h1>{label(owner)}</h1><p>{brief(owner)}</p></div>
      <div className="actions">
        <button className="primary-button card-open" onClick={()=>set('card')}>Ver tarjeta</button>
        <button className="text-button" onClick={()=>set('share')}>Compartir datos</button>
        {admin&&<button className="secondary-button" onClick={()=>set('edit')}>Editar ficha</button>}
        {admin&&person&&owner.status!=='inactive'&&
          <button className="primary-button" onClick={()=>set('add')}>{team?'+ Asignar otro camión':'+ Asignar camión'}</button>}
      </div>
    </div>
    {person&&teams.length>1&&<section className="assigned-teams">
      <h2>Camiones asignados</h2>
      <p>Elegí un equipo para ver su tarjeta y sus documentos.</p>
      <div role="group" aria-label="Equipo para tarjeta y documentos">
        {teams.map(t=><button data-guide={'team-'+t.slot} key={t.slot??1} aria-pressed={team===t} onClick={()=>select(t.slot??1)}>
          <strong>Equipo {t.slot??1}{team===t?' · Seleccionado':''}</strong>
          {teamMembers(data,t).filter((v):v is Vehicle=>'type' in v).map(v=>
            <span key={v.id}><b>{label(v)}</b> {[v.brand,v.model].filter(Boolean).join(' ')}</span>)}
        </button>)}
      </div>
    </section>}
    {team&&driver&&admin&&<div className="line assignment-tools">
      <b>{members.map(label).join(' / ')}</b>
      <div className="actions">
        {driver.status!=='inactive'&&<button className="secondary-button" onClick={()=>set('team')}>Cambiar equipo</button>}
        <button className="text-button remove" onClick={()=>set('remove')}>Quitar asignación</button>
      </div>
    </div>}
    <div className="team">{members.map(o=><Info key={o.id} owner={o} selected={o===owner}/>)}</div>
    {!team&&!person&&<p>Sin asignar. Para vincular esta unidad, abrí la ficha del chofer en Choferes.</p>}
    {history.length>0&&<details><summary>Historial de asignaciones · {history.length}</summary>{history.map((t,i)=>
      <p key={i}><b>{timestamp(t.started_at)} — {t.ended_at?timestamp(t.ended_at):'Actual'}</b><br/>{teamMembers(data,t).map(label).join(' / ')}</p>)}</details>}
    {!person&&<Services vehicle={owner}/>}
    <Documents key={slot+':'+team?.vehicle_id+':'+team?.trailer_id} owner={owner} members={members}/>
    {person&&admin&&<button className="text-button" onClick={()=>set("archive")}>{owner.status==='inactive'?'Reactivar chofer':'Archivar chofer'}</button>}
    {dialog==='archive'&&person&&<Dialog title={owner.status==='inactive'?'Reactivar chofer':'Archivar chofer'} close={close}>
      <p><b>{label(owner)}</b> · {owner.status==='inactive'?'Volverá a figurar entre los activos.':'Se mantendrán su ficha, documentos e historial. Podés reactivarlo después.'}</p>
      {error&&<p role="alert">{error}</p>}<div className="actions"><button className="secondary-button" onClick={close}>Cancelar</button><button className="primary-button" onClick={archive}>{owner.status==='inactive'?'Reactivar':'Archivar'}</button></div>
    </Dialog>}
    {dialog==='edit'&&<EditOwner owner={owner} kind={kindOf(owner)} close={close}/>}
    {(dialog==='team'||dialog==='add')&&driver&&<Assign driver={driver} slot={editingSlot} team={dialog==='team'?team:undefined}
      close={saved=>{if(saved)select(editingSlot);close()}}/>}
    {dialog==='remove'&&team&&driver&&<Dialog title="Quitar asignación" close={close}>
      <SaveForm text="Quitar asignación" submit={async()=>{
        await save('assignments',{driver_id:driver.id,slot,prior:team.vehicle_id,expected:team.started_at??null,vehicle_id:null,trailer_id:null})
        await refresh();select(1);close()
      }}>
        <div><b>{members.map(label).join(' / ')}</b>
          <p>Se libera este equipo. Se conservan el historial, los documentos y las demás asignaciones.</p></div>
        <button className="secondary-button" type="button" onClick={close}>Cancelar</button>
      </SaveForm>
    </Dialog>}
    {dialog==='card'&&<ShareCard members={members} close={close}/>}
    {dialog==='share'&&<ShareData members={members} close={close}/>}
  </>
}
function timestamp(value:string|null){
  return value?new Date(value).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',dateStyle:'short',timeStyle:'short'}):'Inicio sin registrar'
}
