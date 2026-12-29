import {createPortal} from 'react-dom'
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {type Progress,type TourName,type Workspace} from '../shared/domain'
import {Directory,Profile} from './Fleet'
import {Documents} from './Documents'
import {Services} from './Services'
import {Dialog,StateContext,message,useSpace} from './controls'
import './tour.css'
import {ExercisePanel,guides,topics,type TopicName} from './Guides'

const demo:Workspace={
  company:{id:'demo',company_name:'Empresa de práctica'},
  drivers:[{id:'driver',first_name:'Chofer',last_name:'Ejemplo',status:'available',dni:null,phone:null}],
  vehicles:['DEMO 1','DEMO 2'].map((plate,i)=>({id:'unit'+i,type:'tractor',plate,internal_number:null,brand:null,model:null})),
  assignments:[1,2].map(slot=>({slot,driver_id:'driver',vehicle_id:'unit'+(slot-1),trailer_id:null,started_at:null,ended_at:null})),
  documents:['ART','Cláusula de no repetición'].map((name,i)=>({id:'doc'+i,owner_type:'company',owner_id:'demo',name,
    document_type:name,no_expiry:!!i,expiry_date:i?null:'2001-01-01',issue_date:null,document_number:null,
    notes:'Solo para practicar',files:[],previous_id:null,created_at:'2000-01-01'})),
  services:[{id:'s',vehicle_id:'unit0',service_date:'2025-01-01',work_pending:'Revisar frenos',work_done:'Cambio de aceite',
    created_at:'2025-01-01',approx_km:null,revision:1}]
}
const ignore=()=>{}
const blocked=async():Promise<never>=>{throw Error('Esta acción no está disponible en la práctica.')}
const practice={data:demo,office:null,admin:false,load:async()=>demo,open:ignore,refresh:async()=>{},save:blocked,file:blocked}
const titles:Record<string,string>={...Object.fromEntries(topics.map(t=>[t,guides[t].title])),welcome:'Primeros pasos',drivers:'Choferes y equipos',fleet:'Buscar un camión',documents:'Revisar vencimientos',services:'Consultar services'}
type Step=[target:string,prompt:string,page:string]
const drivers:Step[]=[
  ['Choferes','Acá vas a encontrar a cada chofer y sus equipos. Tocá Choferes en el resumen.','Resumen'],
  ['driver-row','Abrí la ficha de Ejemplo, Chofer.','Choferes'],
  ['team-2','Un chofer puede tener varios camiones. Elegí el segundo equipo para ver cuál le corresponde.','Choferes'],
  ['profile-link','En DEMO 2, tocá Abrir ficha para consultar el tractor.','Choferes'],
  ['back','Ya estás en la ficha del tractor. Volvé a Flota.','Flota']
]
const fleet:Step[]=[
  ['Flota','En Flota podés encontrar una unidad por patente o tipo. Entrá desde el resumen.','Resumen'],
  ['tractor','Elegí Tractores para ver las unidades.','Flota'],
  ['unit-row','Abrí el tractor DEMO 1.','Flota'],
  ['pending-work','En el historial, marcá Solo con trabajos pendientes.','Flota']
]
const documents:Step[]=[
  ['Documentación','Documentación reúne los archivos de la empresa, las personas y la flota. Abrila para buscar una ART.','Resumen'],
  ['expired','Tocá Vencidos. Vas a ver solo los que ya vencieron, sin borrar nada.','Documentación'],
  ['doc-details','Desplegá los detalles de la ART de la empresa.','Documentación'],
  ['clear-docs','Volvé a ver todos los documentos con Limpiar filtros.','Documentación']
]
const services:Step[]=[
  ['Mantenimiento','Para saber qué se hizo en el taller y qué falta, abrí Mantenimiento.','Resumen'],
  ['pending-work','Marcá Solo con trabajos pendientes.','Mantenimiento'],
  ['service-link','Tocá el tractor para consultar su ficha.','Mantenimiento'],
  ['back','Volvé al listado de Flota desde la ficha.','Flota']
]
const exercises=Object.fromEntries(topics.map(t=>[t,guides[t].steps.map(([,text])=>['practice',text,guides[t].section])])) as Record<TopicName,Step[]>
export const tours:Record<TourName,Step[]>={...exercises,welcome:[...drivers,...fleet,...documents,...services],drivers,fleet,documents,services}
type Run={tour:TourName;step:number}
type Props={summary:ReactNode;run:Run;move:(step:number)=>void;stop:(state:Progress['state'])=>void}
function Lesson({target,page,summary,previous}:{target:string;page:string;summary:ReactNode;previous?:string}){
  if(page==='Resumen')return summary
  if(target==='driver-row')return <Directory kind="driver"/>
  if(target==='tractor'||target==='unit-row')return <Directory kind="vehicle" initialCategory={target==='unit-row'?'tractor':''}/>
  if(page==='Documentación')return <Documents initialStatus={target==='expired'?'':'Vencido'} expanded={target==='clear-docs'}/>
  if(page==='Mantenimiento')return <Services initialPending={target==='service-link'}/>
  if(page==='Choferes')return <Profile owner={demo.drivers[0]} back={ignore} initialTeam={target==='profile-link'?2:1}/>
  return <Profile owner={demo.vehicles[previous==='profile-link'?1:0]} back={ignore}/>
}
function TourDialog({summary,run,move,stop}:Props){
  const dialog=useRef<HTMLDialogElement>(null),stage=useRef<HTMLDivElement>(null),ring=useRef<HTMLDivElement>(null)
  const steps=tours[run.tour],index=run.step
  const [target,prompt,page]=steps[index]
  const [unavailable,fail]=useState(false)
  useLayoutEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  useLayoutEffect(()=>{
    const root=stage.current!,highlight=ring.current!
    const hit=root.querySelector<HTMLElement>('[data-guide="'+target+'"]')
    fail(!hit)
    if(!hit)return
    // Sólo se puede interactuar con el control explicado y la barra de ayuda.
    for(let node=hit;node!==root;node=node.parentElement!){
      for(const other of node.parentElement!.children)if(other!==node&&other instanceof HTMLElement)other.inert=true
    }
    const locate=()=>{
      const a=root.getBoundingClientRect(),b=hit.getBoundingClientRect()
      Object.assign(highlight.style,{top:b.top-a.top-4+'px',left:b.left-a.left-4+'px',width:b.width+8+'px',height:b.height+8+'px'})
    }
    const focus=hit.querySelector<HTMLElement>('input,select,button')??hit
    focus.setAttribute('aria-describedby','guide-instruction')
    focus.focus({preventScroll:true})
    const a=root.getBoundingClientRect(),b=hit.getBoundingClientRect()
    if(b.top<a.top+16||b.bottom>a.bottom-16)root.scrollTop+=b.top-a.top-(a.height-b.height)/2
    if(b.left<a.left||b.right>a.right)hit.scrollIntoView({block:'nearest',inline:'nearest'})
    locate()
    const observer=new ResizeObserver(locate)
    observer.observe(root);observer.observe(hit)
    root.addEventListener('scroll',locate,true)
    return ()=>{observer.disconnect();root.removeEventListener('scroll',locate,true)}
  },[index,target])
  return <dialog ref={dialog} className="tour" aria-label="Práctica guiada" onCancel={e=>{e.preventDefault();stop('paused')}}>
    <div className="tour-head">
      <div className="line"><b>{titles[run.tour]} · {index+1} de {steps.length}</b><span>Datos de práctica</span></div>
      <progress max={steps.length} value={index+1} aria-label="Progreso"/>
      <h2 id="guide-instruction" aria-live="polite">{unavailable?'No se pudo mostrar este paso. Podés volver o pausar.':prompt}</h2>
      <div className="actions">
        <button className="secondary-button" disabled={!index} onClick={()=>move(index-1)}>Atrás</button>
        <button className="primary-button" onClick={()=>index+1===steps.length?stop('done'):move(index+1)}>{index+1===steps.length?'Finalizar':'Siguiente'}</button>
        <button className="secondary-button" onClick={()=>stop('paused')}>Pausar</button>
        <button className="text-button" onClick={()=>move(0)}>Reiniciar</button>
        <button className="text-button" onClick={()=>stop('skipped')}>Omitir</button>
      </div>
    </div>
    <div className="tour-frame">
      <div key={index} className="tour-stage" ref={stage} onClick={event=>{
        if(target==='practice')return
        const el=event.target as HTMLElement
        if(!el.closest('[data-guide="'+target+'"]')||el.tagName==='LABEL')return
        if(index+1===steps.length)stop('done')
        else move(index+1)
      }}>
        <h2>{page}</h2>
        <StateContext.Provider value={practice}>{target==='practice'?<ExercisePanel name={run.tour as TopicName} index={index}/>:<Lesson target={target} summary={summary} previous={steps[index-1]?.[0]} page={page}/>}</StateContext.Provider>
      </div>
      <div className="tour-ring" ref={ring} aria-hidden="true"/>
    </div>
  </dialog>
}

export function Help({summary,home,mount,section}:{section:string;summary:ReactNode;home:boolean;mount:HTMLElement|null}){
  const {data,save}=useSpace()
  const [saved,setSaved]=useState(data.progress??[])
  const touched=useRef(false)
  const [run,start]=useState<Run>(),[help,show]=useState(false),[notice,say]=useState(''),[error,warn]=useState('')
  const queue=useRef(Promise.resolve())
  const [retry,setRetry]=useState<Progress>()
  useEffect(()=>{if(!touched.current)setSaved(data.progress??[])},[data.progress])
  const get=(tour:TourName)=>saved.find(p=>p.tour===tour)
  function store(value:Progress){
    touched.current=true
    setSaved(list=>[...list.filter(p=>p.tour!==value.tour),value])
    queue.current=queue.current.then(async()=>{
      try{await save('progress',value);warn('');setRetry(undefined)}
      catch(e){warn('No se guardó el recorrido. '+message(e));setRetry(value)}
    })
  }
  function go(tour:TourName,step=0){
    const next={tour,step:tours[tour][step]?step:0}
    start(next);show(false);say('');store({...next,state:'paused'})
  }
  function finish(state:Progress['state']){
    if(!run)return
    store({...run,state});start(undefined)
    say(state==='done'?'¡Recorrido completo! Ya podés usar la aplicación.':state==='paused'?'Práctica pausada. Retomala desde Ayuda.':'Podés practicar cuando quieras desde Ayuda.')
  }
  const welcome=get('welcome')
  return <>
    {mount&&createPortal(<button className="text-button help-launch" onClick={()=>show(true)}>Ayuda</button>,mount)}
    {home&&!run&&welcome?.state==='paused'&&!help&&<section className="welcome line"><b>Seguimos donde quedaste · paso {welcome.step+1}</b><button className="secondary-button" onClick={()=>go('welcome',welcome.step)}>Retomar recorrido</button></section>}
    {home&&!run&&!welcome&&!help&&<section className="welcome line">
      <div><b>Conocé Nexo paso a paso</b><p>Practicá con datos de ejemplo sin cambiar los tuyos.</p></div>
      <div className="actions">
        <button className="primary-button" onClick={()=>go('welcome')}>Empezar recorrido</button>
        <button className="text-button" onClick={()=>store({tour:'welcome',step:0,state:'skipped'})}>Omitir</button>
      </div>
    </section>}
    {help&&<HelpMenu section={section} saved={saved} go={go} close={()=>show(false)}/>}
    {run&&<TourDialog summary={summary} run={run} move={i=>go(run.tour,i)} stop={finish}/>}
    {(notice||error)&&!run&&<div className="notice line" role={error?'alert':'status'}>{error||notice}
      {retry?<button className="text-button" onClick={()=>store(retry)}>Reintentar</button>:<button className="text-button" onClick={()=>say('')}>Cerrar</button>}
    </div>}
  </>
}
const basics:Record<string,[string,string]>={
  welcome:['Resumen','Empezá por acá para aprender a buscar una ficha, revisar documentos y encontrar tareas pendientes.'],
  drivers:['Choferes','Consultá qué camiones tiene una persona antes de preparar su tarjeta. Usá Asignar otro camión para agregar equipos y Quitar asignación para desvincularlos.'],
  fleet:['Flota','Encontrá una unidad para revisar los trabajos que todavía necesita.'],
  documents:['Documentación','Para organizar las renovaciones, tocá Vencimientos en el resumen. Incluye los vencidos, las fechas a revisar y los próximos 30 días. En Documentación podés separar los vencidos.'],
  services:['Mantenimiento','Antes de llamar al taller revisá lo pendiente. Con Registrar service podés anotar la fecha, kilómetros aproximados, trabajos hechos y pendientes.']
}
export function HelpMenu({saved,go,close,section}:{section:string;saved:Progress[];go:(tour:TourName,step?:number)=>void;close:()=>void}){
  const [search,find]=useState('')
  const group=(key:TourName)=>basics[key]?.[0]||guides[key as TopicName].section
  const list=(Object.keys(tours) as TourName[]).filter(t=>
    (titles[t]+' '+group(t)+' '+tours[t].map(s=>s[1]).join(' ')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(search.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')))
    .sort((a,b)=>Number(group(b)===section)-Number(group(a)===section))
  return <Dialog title="Ayuda y recorridos" close={close} wide>
    <p>Primero vas a ver la ayuda de {section}. Abrí un tema para leer los pasos o practicá sin tocar los datos reales.</p>
    {section==='Configuración'&&<p>En Mi perfil cambiás tu nombre, apellido, avatar y avisos. Para pasarle el equipo a un compañero, elegí Cambiar de perfil. El administrador privado gestiona la contraseña común en Usuarios.</p>}
    <label>Buscar ayuda<input type="search" value={search} onChange={e=>find(e.target.value)} placeholder="Por ejemplo, licencia"/></label>
    {!list.length&&<p>Probá con otra palabra, como chofer o ART.</p>}
    {list.map(tour=>{
      const current=saved.find(p=>p.tour===tour&&p.state==='paused')
      const guide=guides[tour as TopicName]
      return <details className="guide-row" key={tour}>
        <summary><strong>{titles[tour]}</strong> · {tours[tour].length} pasos</summary>
        <p>{guide?.why||basics[tour][1]}</p>
        <button className="secondary-button" onClick={()=>go(tour,current?.step)}>{current?'Retomar · paso '+(current.step+1):'Iniciar recorrido guiado'}</button>
        <ol>{tours[tour].map(([target,prompt,page],i)=><li key={i}><b>{page} {target==='practice'?'› '+guide.steps[i][0]:''}</b><br/>{prompt}</li>)}</ol>
      </details>
    })}
  </Dialog>
}
