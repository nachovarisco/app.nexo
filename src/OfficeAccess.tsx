import {useCallback,useEffect,useMemo,useRef,useState,type FormEvent} from 'react'
import {supabase} from './utils/supabase'
import {App} from './App'
import logo from './nexo-logo.png?inline'
import {OfficeContext,type Person} from './utils/office'
import {Avatar,Password} from './Account'

type Choice=Pick<Person,'id'|'first_name'|'last_name'|'avatar'|'handle'>
type Membership={company_id:string;name:string;role:string;profile:Person|null;shared:boolean;choices:Choice[]|null}

export function OfficeAccess(){
  const [user,setUser]=useState<string>(),[ready,setReady]=useState(false)
  const [access,setRows]=useState<{uid:string;rows:Membership[]}>(),[chosen,setChosen]=useState('')
  const [error,setError]=useState(''),[recovery,setRecovery]=useState(false),[busy,wait]=useState(false)
  const generation=useRef(0)
  useEffect(()=>{
    const auth=supabase?.auth.onAuthStateChange((event,session)=>{
      if(event==='PASSWORD_RECOVERY')setRecovery(true)
      if(!session){generation.current++;setRows(undefined);setRecovery(false);setChosen('');setError('')}
      setUser(session?.user.id);setReady(true)
    })
    return ()=>auth?.data.subscription.unsubscribe()
  },[])
  const sync=useCallback(async()=>{
    if(!user)return
    const version=++generation.current
    const {data,error}=await supabase!.rpc('nexo_workspaces')
    if(version!==generation.current)return
    if(error){setError('No pudimos actualizar tu acceso. Revisá la conexión.');return}
    const next={uid:user,rows:data as Membership[]}
    setRows(old=>JSON.stringify(old)===JSON.stringify(next)?old:next)
    setError('')
  },[user])
  useEffect(()=>{
    if(!user)return
    void sync()
    const timer=setInterval(sync,60000)
    window.addEventListener('focus',sync)
    return ()=>{generation.current++;clearInterval(timer);window.removeEventListener('focus',sync)}
  },[sync,user])
  const memberships=access?.uid===user?access?.rows:undefined
  const member=memberships?.find(m=>m.company_id===chosen)??memberships?.[0]
  const logout=useCallback(async()=>{
    const result=await supabase!.auth.signOut({scope:'local'})
    if(result.error)setError('No se pudo cerrar la sesión.')
  },[])
  const choose=useCallback(async(person:string|null)=>{
    if(!member?.shared)return
    wait(true)
    try{
      const {error}=await supabase!.rpc('nexo_choose',{org:member.company_id,person})
      if(error)throw error
      await sync()
    }catch{setError('No pudimos cambiar de perfil. Revisá la conexión y volvé a intentarlo.')}
    finally{wait(false)}
  },[member,sync])
  const office=useMemo(()=>member?.profile&&user?{company:member.company_id,name:member.name||'Empresa',
    userId:user,displayName:member.profile.first_name,role:member.role,profile:member.profile,shared:member.shared,choose,sync,logout}:null,[member,user,sync,logout,choose])
  const companies=memberships&&memberships.length>1&&<label>Empresa<select value={member?.company_id} onChange={e=>setChosen(e.target.value)}>
    {memberships.map(m=><option key={m.company_id} value={m.company_id}>{m.name}</option>)}</select></label>
  if(office&&!recovery)return <>
    {companies}
    {error&&<p role="alert">{error}</p>}
    <OfficeContext.Provider value={office}><App key={office.userId+office.company+office.profile.id}/></OfficeContext.Provider>
  </>
  return <section className="panel access">
    <img className="login-mark" src={logo} alt="Transporte Nexo · Soluciones logísticas"/>
    <span className="panel-kicker">GESTIÓN NEXO · OFICINA</span>
    {!supabase?<p>Falta configurar Supabase.</p>:!ready?<p>Consultando sesión…</p>:user?<>{companies}{recovery?
      <Password done={()=>setRecovery(false)}/>:member?.shared?
        <Picker people={member.choices||[]} busy={busy} choose={choose}/>:
        <p>{memberships?'Este acceso no está habilitado. Consultá al administrador.':'Consultando empresa…'}</p>}
      <button className="secondary-button" disabled={busy} onClick={logout}>Cerrar sesión</button></>:<Login/>}
    {error&&<p role="alert">{error} <button onClick={sync}>Reintentar</button></p>}
  </section>
}

export function Picker({people,busy,choose}:{people:Choice[];busy:boolean;choose:(id:string)=>void}){
  return <><h1>¿Quién sos?</h1><p>{people.length?'Tocá tu nombre para entrar.':'No hay perfiles habilitados. Consultá al administrador.'}</p>
    <div className="team-picker">
      {people.map(p=><button key={p.id} type="button" disabled={busy} onClick={()=>choose(p.id)}>
        <Avatar p={p}/><strong>{p.first_name} {p.last_name}</strong><span aria-hidden>›</span>
      </button>)}
    </div>
    {busy&&<p role="status">Abriendo tu resumen…</p>}</>
}

export function Login(){
  const [personal,toggle]=useState(false),[reset,recover]=useState(false),[busy,wait]=useState(false),[error,say]=useState('')
  async function login(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(busy)return
    const form=new FormData(event.currentTarget)
    const mail=String(form.get('email')).trim(),password=String(form.get('password'))
    wait(true);say('')
    try{
      if(personal&&reset){
        const {error}=await supabase!.auth.resetPasswordForEmail(mail,{redirectTo:location.origin+'/oficina'})
        say(error?'No se pudo solicitar la recuperación. Intentá más tarde.':'Si la cuenta está habilitada para recibir correos, revisá tu bandeja.')
        return
      }
      let email=mail
      if(!personal){
        const {data,error}=await supabase!.rpc('nexo_login_options',{mail})
        if(error)return say('No pudimos conectar con la oficina. Intentá de nuevo.')
        if(data?.length!==1||data[0].alias!=='oficina')return say('Revisá el correo institucional. Si usás tu correo personal, elegí Acceso privado.')
        email=data[0].identifier+'@perfiles.invalid'
      }
      const {error}=await supabase!.auth.signInWithPassword({email,password})
      if(error)say(personal?'Revisá tu correo personal y contraseña.':'Revisá el correo y la contraseña de la oficina. El administrador configura la clave común desde su acceso privado.')
    }catch{say('Revisá tu conexión y volvé a intentarlo.')}
    finally{wait(false)}
  }
  return <><h1>{personal?'Acceso privado':'Ingresar a la oficina'}</h1>
    <form className="fields" onSubmit={login} key={String(personal)}>
      <label>{personal?'Correo personal':'Correo institucional'}<input name="email" type="email" autoComplete="username" required/></label>
      {!reset&&<label>{personal?'Contraseña personal':'Contraseña de la oficina'}<input name="password" type="password" required autoComplete="current-password"/></label>}
      {error&&<p role="alert">{error}</p>}
      <button className="primary-button" disabled={busy}>{busy?'Un momento…':reset?'Solicitar correo':'Ingresar'}</button>
      {personal&&<button type="button" className="text-button" disabled={busy} onClick={()=>{recover(!reset);say('')}}>{reset?'Volver al ingreso':'Olvidé mi contraseña'}</button>}
      <button type="button" className="secondary-button" disabled={busy} onClick={()=>{toggle(!personal);recover(false);say('')}}>{personal?'Usar correo institucional':'Acceso privado'}</button>
    </form></>
}
