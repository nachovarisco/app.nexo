import {useEffect,useState} from 'react'
import {Dialog,SaveForm,useSpace} from './controls'
import type {Office,Person} from './utils/office'
import {supabase} from './utils/supabase'
import './account.css'

const db=supabase!
const roles:Record<string,string>={admin:'Administrador principal',operator:'Administrador operativo',viewer:'Consulta'}
const colors:Record<string,string>={verde:'#206347',azul:'#245482',rojo:'#96381c',gris:'#49515a'}
export function Avatar({p}:{p:Pick<Person,'first_name'|'last_name'|'avatar'>}){
  return <span className="user-avatar" aria-hidden style={{background:colors[p.avatar]}}>{(p.first_name[0]+(p.last_name[0]||'')).toUpperCase()}</span>
}
export function validPassword(data:FormData){
  const password=String(data.get('password'))
  if(password!==data.get('repeat'))throw Error('La contraseña y la repetición deben coincidir.')
  if(password.trim().length<12||new TextEncoder().encode(password).length>72)throw Error('La contraseña debe tener al menos 12 caracteres y hasta 72 bytes.')
  return password
}
export function Password({done}:{done:()=>void}){
  return <SaveForm text="Cambiar contraseña" submit={async data=>{
    const password=validPassword(data)
    if(!confirm('¿Guardar la nueva contraseña de tu cuenta?'))return
    const {error}=await db.auth.updateUser({password})
    if(error)throw Error('No pudimos cambiar la contraseña. Volvé a ingresar y probá otra distinta.')
    done()
  }}>
    <label>Nueva contraseña · mínimo 12 caracteres<input type="password" name="password" autoComplete="new-password" required/></label>
    <label>Repetí la contraseña<input type="password" name="repeat" autoComplete="new-password" required/></label>
  </SaveForm>
}
export function ProfileSetup({office,close}:{office:Office;close:()=>void}){
  const p=office.profile
  const [color,select]=useState(p.avatar)
  return <Dialog title={p.last_name?'Editar mi perfil':'¡Hola, '+p.first_name+'!'} close={close}>
    <p>Estos datos identifican tu trabajo. Podés volver a cambiarlos desde Configuración.</p>
    <SaveForm text="Guardar mi perfil" submit={async f=>{
      const {error}=await db.rpc('nexo_profile',{org:office.company,first:f.get('first'),last:f.get('last'),color,large:f.has('large'),reminders:f.has('reminders')})
      if(error)throw Error('Revisá el nombre y el apellido y volvé a intentarlo.')
      await office.sync();close()
    }}>
      <label>Nombre<input name="first" defaultValue={p.first_name} maxLength={50} required/></label>
      <label>Apellido<input name="last" defaultValue={p.last_name} maxLength={60} required/></label>
      <div className="actions"><Avatar p={{...p,avatar:color}}/><label>Color del avatar<select value={color} onChange={e=>select(e.target.value)}>{Object.keys(colors).map(k=><option key={k}>{k}</option>)}</select></label></div>
      <label className="user-option"><input type="checkbox" name="large" defaultChecked={p.large_text}/>Letra más grande</label>
      <label className="user-option"><input type="checkbox" name="reminders" defaultChecked={p.notices}/>Avisos al abrir el resumen</label>
    </SaveForm>
  </Dialog>
}
type Log={selected_profile?:string;id:number;actor_name:string;occurred_at:string;action:string;summary:string;area:string;before_values:Record<string,unknown>;after_values:Record<string,unknown>}
type Bin={id:string;name:string;owner_label:string;deleted_at:string}
const names:Record<string,string>={fleet_drivers:'Choferes',fleet_assignments:'Asignaciones',fleet_vehicles:'Flota',document_categories:'Categorías',document_archive:'Documentos',fleet_services:'Mantenimiento',office_people:'Usuarios',plate:'Patente',internal_number:'Interno',brand:'Marca',model:'Modelo',year:'Año',type:'Tipo',bodywork:'Carrocería',status:'Estado',name:'Nombre',assigned_role:'Permiso',enabled:'Habilitado',service_date:'Fecha',approx_km:'Km aprox.',slot:'Equipo',notices:'Avisos',large_text:'Letra grande',avatar:'Avatar',has_file:'Adjunto'}
function values(row:Log['before_values']){
  return Object.entries(row||{}).map(([key,v])=>(names[key]||key)+' · '+(v==null?'—':typeof v==='boolean'?v?'Sí':'No':roles[String(v)]||String(v))).join(', ')||'—'
}
function stamp(s:string){return new Date(s).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'})}
export function Account({office:o}:{office:Office}){
  const [page,show]=useState('Mi perfil'),[edit,open]=useState(''),[notice,say]=useState('')
  const admin=o.role==='admin'&&!o.shared,p=o.profile
  return <section className="account">
    <div className="actions">{['Mi perfil','Actividad',...(admin?['Usuarios','Papelera']:[])].map(k=>
      <button key={k} className={page===k?'primary-button':'secondary-button'} aria-pressed={page===k} onClick={()=>{show(k);say('')}}>{k}</button>)}</div>
    {notice&&<p role="status">{notice}</p>}
    {!admin&&['Usuarios','Papelera'].includes(page)?<p>Esta sección requiere administración principal.</p>:page==='Mi perfil'?<>
      <div className="actions"><Avatar p={p}/><strong>{p.first_name} {p.last_name}</strong> · {roles[o.role]}</div>
      <p>{p.private_login?'Acceso privado':'Perfil elegido · '+p.handle}</p>
      <div className="actions"><button className="secondary-button" onClick={()=>open('profile')}>Editar mi perfil</button>
        {o.shared?<button className="secondary-button" onClick={()=>o.choose(null)}>Cambiar de perfil</button>:<button className="secondary-button" onClick={()=>open('password')}>Cambiar contraseña</button>}</div>
      {edit==='profile'&&<ProfileSetup office={o} close={()=>open('')}/>}
      {edit==='password'&&<Dialog title="Cambiar contraseña" close={()=>open('')}><Password done={()=>{open('');say('Contraseña actualizada.')}}/></Dialog>}
    </>:<Records key={page} page={page} o={o}/>}
  </section>
}
function TeamPassword({active,done}:{active:boolean;done:()=>void}){
  const {office}=useSpace()
  return <SaveForm text={active?'Cambiar contraseña de la oficina':'Crear contraseña de la oficina'} submit={async f=>{
    const password=validPassword(f)
    if(active&&!confirm('¿Cambiar la contraseña común? Todo el equipo tendrá que volver a entrar con la nueva clave.'))return
    const {data,error}=await db.rpc('nexo_team_key',{org:office!.company})
    if(error||!data?.person||!data.code)throw Error('Ingresá desde la cuenta privada de administración para cambiar esta contraseña.')
    const result=await db.functions.invoke('nexo-activar',{body:{person:data.person,code:data.code,password}})
    if(result.error||!result.data?.ok)throw Error('No pudimos guardar la contraseña común. Reintentá desde tu acceso privado antes de usarla.')
    done()
  }}>
    <p>Usen una sola contraseña para entrar y después elijan su nombre. Elegí una clave distinta de la del correo y de tu cuenta privada.</p>
    <label>Contraseña común · mínimo 12 caracteres<input name="password" type="password" autoComplete="new-password" required/></label>
    <label>Repetí la contraseña común<input name="repeat" type="password" autoComplete="new-password" required/></label>
  </SaveForm>
}
function Records({page,o}:{page:string;o:Office}){
  const {refresh}=useSpace()
  const [people,setPeople]=useState<Person[]>([]),[bin,setBin]=useState<Bin[]>([]),[logs,setLogs]=useState<Log[]>([])
  const [offset,setOffset]=useState(0),[version,reload]=useState(0),[error,warn]=useState(''),[busy,wait]=useState(true)
  const [password,change]=useState(false),[saved,mark]=useState(false),[own,mine]=useState(false),[add,create]=useState(false)
  const org=o.company
  useEffect(()=>{
    let active=true
    async function read(){
      wait(true);warn('')
      if(page==='Usuarios'){
        const r=await db.from('office_people').select('*').eq('company_id',org).eq('private_login',false).order('handle')
        if(!active)return
        if(r.error)throw Error()
        setPeople(r.data)
      }else if(page==='Papelera'){
        const r=await db.rpc('nexo_bin',{org})
        if(!active)return
        if(r.error)throw Error()
        setBin(r.data)
      }else{
        const q=db.from('office_activity').select('*').eq('company_id',org)
        if(own)q.eq('actor',o.userId)
        const r=await q.order('id',{ascending:false}).range(offset,offset+20)
        if(!active)return
        if(r.error)throw Error()
        setLogs(r.data)
      }
      wait(false)
    }
    void read().catch(()=>{if(active){warn('No se pudo consultar la lista.');wait(false)}})
    return ()=>{active=false}
  },[org,page,offset,version,own,o.userId])
  async function act(command:string,person:string,permission?:string,login?:string){
    if(busy)return
    if(command!=='new'&&!confirm(({role:'¿Cambiar el permiso a '+roles[permission!]+'?',disable:'¿Ocultar este perfil? Si la persona deja la empresa, cambiá también la contraseña común.',enable:'¿Mostrar este perfil en el ingreso?',restore:'¿Recuperar este documento en su ficha?'} as Record<string,string>)[command]))return
    wait(true);warn('')
    try{
      const {error}=command==='restore'?await db.rpc('nexo_restore',{org,item:person}):
        await db.rpc('nexo_team_edit',{org,command,person:person||null,permission:permission||null,login:login||null})
      if(error)throw Error(command==='restore'?'No se pudo recuperar. Revisá si hay otra versión vigente o una anterior en papelera.':'No se guardó el cambio. Revisá que el usuario sea único y tengas permiso.')
      if(command==='restore')await refresh()
      create(false);reload(v=>v+1)
    }catch(e){wait(false);if(command==='new')throw e;warn(e instanceof Error?e.message:'Revisá la conexión.')}
  }
  const team=people.find(p=>p.shared_login)
  const options=Object.entries(roles).filter(([k])=>k!=='admin').map(([key,label])=><option key={key} value={key}>{label}</option>)
  return <>
    {error&&<p role="alert">{error} <button className="secondary-button" onClick={()=>reload(v=>v+1)}>Reintentar</button></p>}
    {busy?<p role="status">Un momento…</p>:page==='Usuarios'?<>
      {team&&<>
        <h3>Acceso de la oficina</h3>
        <p>Todos entran con la misma contraseña. Elegir un nombre personaliza la pantalla y registra el perfil declarado en la actividad.</p>
        <div className="actions">
          <button className="primary-button" onClick={()=>{mark(false);change(true)}}>{team.user_id?'Cambiar contraseña de la oficina':'Crear contraseña de la oficina'}</button>
          <label>Permiso común<select value={team.assigned_role} onChange={e=>act('role',team.id,e.target.value)}>{options}</select></label>
        </div>
        {saved&&<p role="status">Contraseña guardada. Ya pueden entrar con el correo institucional y elegir su nombre.</p>}
        {password&&<Dialog title="Contraseña de la oficina" close={()=>change(false)}>
          <TeamPassword active={!!team.user_id} done={()=>{change(false);mark(true);reload(v=>v+1)}}/></Dialog>}
      </>}
      <h3>Perfiles del equipo</h3>
      <p>Ocultar un perfil conserva su historial. Si alguien deja de trabajar en la empresa, cambiá también la contraseña común.</p>
      <button className="secondary-button" onClick={()=>create(true)}>Agregar perfil</button>
      {people.filter(p=>!p.shared_login).map(p=><article className="line" key={p.id}>
        <b>{p.first_name} {p.last_name} · {p.handle}</b>
        <button className="text-button" onClick={()=>act(p.enabled?'disable':'enable',p.id)}>{p.enabled?'Ocultar perfil':'Mostrar perfil'}</button>
      </article>)}
    </>:page==='Papelera'?<>
      {!bin.length&&<p>No hay documentos para recuperar.</p>}
      {bin.map(b=><article key={b.id}><b>{b.name} · {b.owner_label}</b><p>{stamp(b.deleted_at)}</p>
        <button className="secondary-button" onClick={()=>act('restore',b.id)}>Recuperar</button></article>)}
    </>:<>
      {o.role==='admin'&&<label className="user-option"><input type="checkbox" checked={own} onChange={()=>{mine(!own);setOffset(0)}}/>Solo mis acciones</label>}
      {!logs.length&&<p>No hay actividad registrada todavía.</p>}
      {logs.slice(0,20).map(l=><article key={l.id}><small>{stamp(l.occurred_at)} · {l.selected_profile?'Perfil elegido · ':''}{l.actor_name}</small>
        <div><strong>{l.action}</strong> · {names[l.area]||l.area} · {l.summary}</div>
        {(l.before_values||l.after_values)&&<details><summary>Ver cambios</summary><p>Antes · {values(l.before_values)}</p><p>Después · {values(l.after_values)}</p></details>}
      </article>)}
      <div className="actions"><button className="secondary-button" disabled={!offset} onClick={()=>setOffset(offset-20)}>Anterior</button>
        <button className="secondary-button" disabled={logs.length<=20} onClick={()=>setOffset(offset+20)}>Siguiente</button></div>
    </>}
    {add&&<Dialog title="Agregar perfil" close={()=>create(false)}><SaveForm submit={f=>act('new','',undefined,String(f.get('login')))}>
      <label>Usuario · sin espacios<input name="login" required pattern="[a-zA-Z0-9_.\-]{2,40}"/></label>
    </SaveForm></Dialog>}

  </>
}
