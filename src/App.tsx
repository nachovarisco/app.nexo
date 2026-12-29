import { useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { OfficeContext, access, local, type Access } from './utils/office'
import { Input, SaveForm, StateContext, message, useSpace } from './controls'
import { Directory, Profile } from './Fleet'
import {Account,ProfileSetup,Avatar} from './Account'
import {Help} from './Tour'
import { Services } from './Services'
import { Documents } from './Documents'
import { ImportArchive } from './OfficeDocuments'
import { currentDocs, expiry, kindOf, label, todayAR, type Workspace, type PersonOrUnit } from '../shared/domain'
import './workspace.css'
import logo from './nexo-logo.png?inline'
import './brand.css'
type IconName = 'grid' | 'users' | 'truck' | 'route' | 'file' | 'wrench' | 'fuel' | 'chart' | 'settings' | 'bell' | 'plus' | 'arrow' | 'search' | 'menu'

const iconPaths: Record<IconName, string[]> = {
  grid: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  truck: ['M3 6h11v11H3z', 'M14 10h4l3 3v4h-7z', 'M5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M17.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  route: ['M4 19c4-5 5-10 9-14', 'M15 5h4v4', 'M5 5h.01', 'M19 19h.01'],
  file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h6'],
  wrench: ['M14.7 6.3a4 4 0 0 0-5.4-5.4l3 3-3.1 3.1-3-3a4 4 0 0 0 5.4 5.4l8 8a2 2 0 1 0 2.8-2.8z'],
  fuel: ['M3 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18', 'M3 10h12', 'M18 7l3 3v8a2 2 0 0 1-4 0V9', 'M7 6h4'],
  chart: ['M4 19V5', 'M4 19h16', 'M8 16v-5', 'M12 16V8', 'M16 16v-8'],
  settings: ['M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.5 1.5-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.04 1.56V20h-2.1v-.4a1.7 1.7 0 0 0-1.04-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.5-1.5.06-.06A1.7 1.7 0 0 0 9.2 15a1.7 1.7 0 0 0-1.56-1.04H7.2v-2.1h.44A1.7 1.7 0 0 0 9.2 10.8a1.7 1.7 0 0 0-.34-1.88L8.8 8.86l1.5-1.5.06.06a1.7 1.7 0 0 0 1.88.34 1.7 1.7 0 0 0 1.04-1.56V5.8h2.1v.4a1.7 1.7 0 0 0 1.04 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.5 1.5-.06.06a1.7 1.7 0 0 0-.34 1.88 1.7 1.7 0 0 0 1.56 1.04h.44v2.1h-.44A1.7 1.7 0 0 0 19.4 15z'],
  bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9', 'M10 21h4'],
  plus: ['M12 5v14', 'M5 12h14'],
  arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.35-4.35'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
}

const navItems: { label: string; icon: IconName }[] = [
  { label: 'Resumen', icon: 'grid' },
  { label: 'Choferes', icon: 'users' },
  { label: 'Flota', icon: 'truck' },
  { label: 'Viajes', icon: 'route' },
  { label: 'Documentación', icon: 'file' },
  { label: 'Mantenimiento', icon: 'wrench' },
  { label: 'Combustible', icon: 'fuel' },
  { label: 'Reportes', icon: 'chart' },
]

function Icon({name}:{name:IconName}){
  return <span className="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {iconPaths[name].map(path=><path d={path} key={path}/>)}</svg></span>
}
const transfer=import.meta.env.VITE_NEXO_TRANSFER==='1'
const keyPath=transfer?String.raw`%LOCALAPPDATA%\GestionNexoTrabajo\acceso.txt`:String.raw`%LOCALAPPDATA%\GestionNexo\acceso.txt`
export function App(){
  const office=useContext(OfficeContext)
  const api=useMemo(()=>access(office),[office])
  const [session,setSession]=useState<{company:{name:string}|null}|null>(null)
  const [error,setError]=useState('')
  const [locked,lock]=useState(false)
  const [copied,copy]=useState(false)
  async function check(){
    try{setSession(await (await local('session')).json());lock(false);setError('')}
    catch(e){setError(message(e))}
  }
  useEffect(()=>{
    if(office) return
    function reset(){setSession(null);lock(true);setError('')}
    window.addEventListener('nexo-lock',reset)
    void check()
    return ()=>window.removeEventListener('nexo-lock',reset)
  },[office])
  if(!office && !session?.company) return <main className="panel access">
    <img className="login-mark" src={logo} alt="Transporte Nexo"/><span className="panel-kicker">GESTIÓN NEXO · ESTA PC</span>
    {locked?<><h1>Acceso local</h1><p>Seleccioná la llave de esta computadora. En la ventana de archivos podés pegar esta ruta en «Nombre de archivo».</p>
      <code>{keyPath}</code>
      <button className="text-button" onClick={async()=>{
        try{await navigator.clipboard.writeText(keyPath);copy(true)}
        catch{setError('Seleccioná y copiá la ruta manualmente.')}
      }}>{copied?'Ruta copiada':'Copiar ruta del archivo'}</button>
      {error&&error!=='Abrí la sesión local para continuar.'&&<p role="alert">{error}</p>}
      <SaveForm text="Ingresar" submit={async values=>{
        const file=values.get('key') as File
        if(!file.size||file.size>100) throw Error('Elegí acceso.txt.')
        await local('login',{key:await file.text()});await check()
      }}><label>Llave de acceso<input required type="file" name="key" accept=".txt"/></label></SaveForm>
      <p>Guardá esta llave en privado. Quien la tenga podrá acceder en esta PC.</p></>:
      session?<><h1>Configurá tu empresa</h1><SaveForm text="Crear empresa" submit={async values=>{
        await local('companies',Object.fromEntries(values));await check()
      }}><Input label="Empresa" name="name" required/><Input label="Localidad" name="locality"/></SaveForm></>:
      error?<><p role="alert">{error}</p><button onClick={check} className="secondary-button">Reintentar</button></>:<p>Consultando acceso…</p>}
    {!transfer&&<a href="/oficina">Ir al acceso de oficina</a>}
  </main>
  return <Shell api={api} company={office?.name||session!.company!.name} logout={office?.logout||asyncLocalLogout}/>
  async function asyncLocalLogout(){
    try {await local('logout',{});window.location.reload()}catch{window.alert('No se pudo cerrar la sesión. Revisá la conexión.')}
  }
}
export function Shell({api,company,logout}:{api:Access;company:string;logout:()=>void}){
  const [helpMount,mount]=useState<HTMLSpanElement|null>(null)
  const [docState,setDocState]=useState({filter:'',key:0})
  const [active,setActive]=useState('Resumen'),[menu,setMenu]=useState(false)
  const [data,setData]=useState<Workspace>(),[error,setError]=useState('')
  const [selected,setSelected]=useState<PersonOrUnit>()
  const [date,setDate]=useState(todayAR)
  useEffect(()=>{
    if(!api.office)return
    function onFocus(){
      if(!document.hidden&&!document.querySelector('dialog[open]'))void refresh()
    }
    window.addEventListener('focus',onFocus)
    return ()=>window.removeEventListener('focus',onFocus)
  },[api])
  const [intro,dismiss]=useState(true)
  const scroll=useRef(0)
  const lastList=useRef('')
  const user=api.office?.profile
  const admin=!api.office || (['admin','operator'].includes(api.office.role) && !data?.needsMigration)
  const refresh=useCallback(async()=>{
    try{setData(await api.load());setError('')}catch(e){
      if(api.office)setData(undefined)
      setError(message(e))
    }
  },[api])
  useEffect(()=>{void refresh()},[refresh])
  useEffect(()=>{
    const timer=setInterval(()=>setDate(todayAR()),60000)
    return ()=>clearInterval(timer)
  },[])
  const docs=currentDocs(data?.documents||[])
  const alerts=docs.filter(d=>['Vencido','Vence hoy','Próximo a vencer','Revisar fecha'].includes(expiry(d,date)))
  const owner=selected&&data&&[...data.drivers,...data.vehicles].find(o=>o.id===selected.id && kindOf(o)===kindOf(selected))
  function navigate(page:string,entity?:PersonOrUnit){
    if(page==='Vencimientos'||page==='Documentación'){
      setDocState(old=>({filter:page==='Vencimientos'?'Alertas':'',key:old.key+1}))
      page='Documentación'
    }
    setMenu(false);setSelected(entity);setActive(page);window.scrollTo(0,0)
  }
  const open=(o:PersonOrUnit)=>{
    if(!owner){scroll.current=window.scrollY;lastList.current=active}
    navigate('first_name' in o?'Choferes':'Flota',o)
  }
  function back(){
    setSelected(undefined)
    requestAnimationFrame(()=>window.scrollTo(0,lastList.current===active?scroll.current:0))
  }
  return <div className={'app-shell'+(user?.large_text?' large-type':'')}>
    <aside className={'sidebar '+(menu?'sidebar-open':'')}>
      <div className="brand"><img src={logo} alt="Transporte Nexo · Soluciones logísticas"/></div>
      <div className="workspace-switcher">{user?<Avatar p={user}/>:<div className="company-avatar">{company[0]}</div>}<div className="company-copy"><strong>{user?.first_name||company}</strong><span>{api.office?'Oficina · '+(admin?'Administración':'Solo lectura'):'Archivos de esta PC'}</span></div></div>
      <nav className="main-nav" aria-label="Principal">
        {navItems.map(item=><button key={item.label} disabled={['Viajes','Combustible','Reportes'].includes(item.label)}
          className={'nav-item '+(active===item.label?'nav-item-active':'')} onClick={()=>navigate(item.label)}>
          <Icon name={item.icon}/>{item.label}
          {item.label==='Documentación'&&data&&<span className="nav-badge" title="Documentos actuales">{docs.length}</span>}
        </button>)}
      </nav>
      <button className="nav-item" onClick={()=>navigate('Configuración')}><Icon name="settings"/>Configuración</button>
      {api.office?.shared&&<button className="nav-item" onClick={()=>{setMenu(false);void api.office?.choose(null)}}><Icon name="users"/>Cambiar de perfil</button>}
      <button className="nav-item" onClick={logout}>Cerrar sesión</button>
    </aside>
    {menu&&<button className="sidebar-overlay" aria-label="Cerrar menú" onClick={()=>setMenu(false)}/>}
    <main className="main-content">
      <header className="topbar">
        <button className="mobile-menu" aria-expanded={menu} aria-label="Menú" onClick={()=>setMenu(true)}><Icon name="menu"/></button>
        <div className="breadcrumb"><span>{company}</span><b>/</b><strong>{active}</strong></div>
        <div className="actions"><span ref={mount}/><button className="text-button" onClick={refresh}>Actualizar</button>
          <button className="text-button" onClick={()=>navigate('Vencimientos')} aria-label={'Ver vencimientos · '+alerts.length}><Icon name="bell"/>{data&&alerts.length}</button></div>
      </header>
      <div className="page-container">
        {data?.needsMigration&&<p className="inline-error">Oficina en modo lectura. Falta aplicar la última migración de la oficina en Supabase.</p>}
        {error&&<p className="inline-error" role="alert">{error} <button onClick={refresh} className="secondary-button">Reintentar</button></p>}
        {!data?!error&&<p>Cargando fichas…</p>:<StateContext.Provider value={{...api,data,admin,open,refresh}}>
          {api.office&&!api.office.shared&&!user?.last_name&&intro&&<ProfileSetup office={api.office} close={()=>dismiss(false)}/>}
          <Help section={active} home={!owner&&active==='Resumen'} mount={helpMount} summary={<Summary navigate={()=>{}}/>}/>
          {owner?<Profile key={owner.id} owner={owner} back={back}/>:<>
            <div className="page-heading"><div><p className="eyebrow">{api.office?'OFICINA':'ESTA PC'} · {admin?'ADMINISTRACIÓN':'SOLO LECTURA'}</p>
              <h1>{active==='Resumen'?user?greeting([user.first_name,user.last_name].filter(Boolean).join(' ')):'Resumen de operación':active}</h1></div></div>
            {active==='Resumen'?<Summary navigate={navigate}/>:
              active==='Documentación'?<Documents key={docState.key} initialStatus={docState.filter}/>:
              active==='Mantenimiento'?<Services/>:
              active==='Configuración'?<section className="panel"><h2>{company}</h2>
                <p>{api.office?'Sesión de oficina · '+api.office.displayName:'Los documentos se guardan en esta computadora. La oficina tiene un archivo independiente.'}</p>
                {!api.office?(!transfer&&<a href="/oficina">Ingresar a oficina</a>):<><Account office={api.office}/><ImportArchive/></>}</section>:null}
          </>}
          {(active==='Choferes'||active==='Flota')&&
            <Directory key={active} kind={active==='Choferes'?'driver':'vehicle'} hidden={!!owner}/>}
        </StateContext.Provider>}
      </div>
    </main>
  </div>
}
function greeting(name:string){
  const hour=Number(new Intl.DateTimeFormat('es-AR',{timeZone:'America/Argentina/Buenos_Aires',hour:'2-digit',hourCycle:'h23'}).format(new Date()))
  return '¡'+(hour<12?'Buen día':hour<20?'Buenas tardes':'Buenas noches')+', '+name+'!'
}
function Summary({navigate}:{navigate:(page:string)=>void}){
  const {data,open,office}=useSpace()
  const docs=currentDocs(data.documents)
  const today=todayAR()
  const urgent=docs.filter(d=>['Vencido','Vence hoy','Próximo a vencer','Revisar fecha'].includes(expiry(d,today)))
    .sort((a,b)=>(a.expiry_date||'').localeCompare(b.expiry_date||''))
  const pending=data.services?.filter(s=>s.work_pending).length||0
  return <>
    {office?.profile.notices&&<div className="welcome line">
      <div><b>{urgent.length?'Documentos para revisar · '+urgent.length:'Sin vencimientos pendientes'}</b>
        <p>{pending?'Services con trabajos pendientes · '+pending:'No hay trabajos de mantenimiento pendientes registrados.'}</p></div>
      {!!urgent.length&&<button className="secondary-button" onClick={()=>navigate('Vencimientos')}>Revisar vencimientos</button>}
    </div>}
    <section className="metric-grid">
      {['Choferes','Flota','Documentación','Vencimientos'].map((title,i)=>
        <button className="metric-card" data-guide={title} key={title} onClick={()=>navigate(title)}>
          <div className={'metric-icon '+['navy','blue','green','orange'][i]}><Icon name={(['users','truck','file','bell'] as IconName[])[i]}/></div>
          <div className="metric-content"><span>{title}</span>
            <strong>{[data.drivers.length,data.vehicles.length,docs.length,urgent.length][i]}</strong>
            <small>{['Fichas','Unidades','Últimas versiones','Vencidos o a 30 días'][i]}</small></div>
        </button>)}
    </section>
    <div className="actions summary-actions"><button data-guide="Mantenimiento" className="secondary-button" onClick={()=>navigate('Mantenimiento')}>Mantenimiento</button></div>
    <section className="panel"><div className="line"><h2>Documentos para revisar</h2><button className="text-button" onClick={()=>navigate('Documentación')}>Ver todos <Icon name="arrow"/></button></div>
      {!urgent.length&&<p>{docs.length?'No hay vencimientos registrados en los próximos 30 días ni documentos vencidos.':'Todavía no hay documentación. En Documentación podés consultar los archivos de la empresa, los choferes y las unidades.'}</p>}
      {urgent.slice(0,8).map(d=>{
        const owner=d.owner_type==='company'?undefined:(d.owner_type==='driver'?data.drivers:data.vehicles).find(o=>o.id===d.owner_id)
        return <button key={d.id} className="setup-item" onClick={()=>owner?open(owner):navigate('Vencimientos')}>
          <div className="setup-copy"><strong>{d.name}</strong><small>{owner?label(owner):d.owner_type==='company'&&data.company?label(data.company):'Ficha sin vincular'}</small></div>
          <span className={'tag '+(expiry(d,today)==='Vencido'?'danger':'warn')}>{expiry(d,today)}</span><Icon name="arrow"/></button>
      })}
    </section>
  </>
}
