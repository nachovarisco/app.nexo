import {createContext,useContext,useState,useEffect,useRef,type ReactNode,type FormEvent} from 'react'
import type {Access} from './utils/office'
import type {Workspace,PersonOrUnit} from '../shared/domain'

type State=Access & {data:Workspace; admin:boolean; refresh:()=>Promise<void>; open:(o:PersonOrUnit)=>void}
export const StateContext=createContext<State|null>(null)
export const useSpace=()=>useContext(StateContext)!
export const message=(error:unknown)=>error instanceof Error?error.message:'No se pudo completar la operación.'
export function Dialog({title,children,close,wide=false}:{title:string;children:ReactNode;close:()=>void;wide?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    return ()=>el.close()
  },[])
  const dirty=useRef(false)
  function dismiss(){
    if(ref.current?.querySelector('form[aria-busy="true"]'))return
    if(!dirty.current||window.confirm('Tenés cambios sin guardar. ¿Cerrar y descartarlos?'))close()
  }
  useEffect(()=>{
    function protect(e:BeforeUnloadEvent){
      if(dirty.current){e.preventDefault();e.returnValue=true}
    }
    window.addEventListener('beforeunload',protect)
    return ()=>window.removeEventListener('beforeunload',protect)
  },[])
  return <dialog onChangeCapture={e=>{if((e.target as HTMLElement).closest('form'))dirty.current=true}} ref={ref} aria-label={title} className={wide?'wide':''} onCancel={e=>{e.preventDefault();dismiss()}}>
    <header className="line"><h2>{title}</h2><button className="secondary-button" onClick={dismiss} aria-label="Cerrar">×</button></header>
    {children}
  </dialog>
}
export function SaveForm({children,submit,text='Guardar'}:{children:ReactNode;submit:(data:FormData)=>Promise<void>;text?:string}){
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  async function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy) return
    setBusy(true);setError('')
    try{await submit(new FormData(e.currentTarget))}
    catch(e){setError(message(e))}
    finally{setBusy(false)}
  }
  return <form className="fields" aria-busy={busy} onSubmit={send}>{children}
    {error&&<p className="inline-error" role="alert">{error}</p>}
    <button type="submit" className="primary-button" disabled={busy}>{busy?'Guardando…':text}</button>
  </form>
}
export function Input({name,label,value,type='text',required=false}:{name:string;label:string;value?:unknown;type?:string;required?:boolean}){
  return <label>{label}{required?' *':''}<input name={name} type={type} defaultValue={String(value??'')} required={required} maxLength={120}/></label>
}
export function Empty({children}:{children:ReactNode}){
  return <p className="notice">{children}</p>
}
