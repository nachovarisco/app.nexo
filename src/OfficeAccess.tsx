import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './utils/supabase'
import { App } from './App'
import logo from './nexo-logo.png?inline'
import { OfficeContext } from './utils/office'

type Membership = {company_id:string; role: string; companies: {name: string} | null}

export function OfficeAccess() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [access, setAccess] = useState<{userId:string; rows:Membership[]} | null>(null)
  const memberships=access?.userId===user?.id ? access?.rows??null : null
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    const {data} = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setReady(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let current = true
    setAccess(null)
    if (user && supabase) {
      supabase.from('memberships').select('company_id, role, companies(name)').eq('user_id', user.id)
        .returns<Membership[]>().then(({data, error}) => {
          if (!current) return
          if (error) setError('No se pudo consultar el acceso a la empresa.')
          else setAccess({userId:user.id,rows:data})
        })
    }
    return () => { current = false }
  }, [user?.id])

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    const values = new FormData(event.currentTarget)
    setBusy(true); setError('')
    try {
      const {error} = await supabase.auth.signInWithPassword({
        email: String(values.get('email')).trim(), password: String(values.get('password')),
      })
      if (error) setError('No se pudo iniciar sesión. Revisá el correo y la contraseña.')
    } catch { setError('No se pudo conectar con Supabase.') }
    finally { setBusy(false) }
  }

  const [chosen,setChosen] = useState('')
  const member = memberships?.find(m=>m.company_id===chosen) ?? memberships?.[0]
  if (user && member && memberships) return <>
    {memberships.length>1 && <label>Empresa <select value={member.company_id} onChange={e=>setChosen(e.target.value)}>{memberships.map(m=><option key={m.company_id} value={m.company_id}>{m.companies?.name}</option>)}</select></label>}
    <OfficeContext.Provider value={{company:member.company_id,name:member.companies?.name || 'Empresa',userId:user.id,displayName:user.user_metadata?.display_name || user.email?.split('@')[0] || 'Usuario',role:member.role,logout:async()=>{const result=await supabase!.auth.signOut({scope:'local'});if(result.error)setError('No se pudo cerrar la sesión.')}}}>
      <App key={user.id + member.company_id}/>
    </OfficeContext.Provider>{error && <p role="alert">{error}</p>}</>
  return <section className="panel access">
    <img className="login-mark" src={logo} alt="Transporte Nexo · Soluciones logísticas"/>
    <span className="panel-kicker">GESTIÓN NEXO · OFICINA</span>
    <h1>{user?'Acceso a la empresa':'Iniciar sesión'}</h1>
    {!supabase ? <p>Falta configurar Supabase.</p> : !ready ? <p>Consultando sesión…</p> : user ? <>
      <p>Hola, {user.user_metadata?.display_name || user.email?.split('@')[0] || 'usuario'}.</p>
      {memberships === null ? !error && <p>Consultando empresa…</p> : memberships.length === 0
        ? <p>Tu cuenta todavía no tiene una empresa asociada.</p>
        : memberships.map((m,i) => <p key={i}>{m.companies?.name} · {m.role === 'admin' ? 'Administrador' : m.role}</p>)}
      <button className="secondary-button" onClick={async () => {
        const result = await supabase!.auth.signOut({scope:'local'})
        setError(result.error ? 'No se pudo cerrar la sesión.' : '')
      }}>Cerrar sesión</button>
    </> : <form className="fields" onSubmit={login}>
      <p>Ingresá con tu cuenta autorizada para consultar la flota y su documentación.</p>
      <label>Correo electrónico<input name="email" type="email" autoComplete="username" required /></label>
      <label>Contraseña de Nexo<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="primary-button" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </section>
}
