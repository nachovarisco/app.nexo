import './fleetSlides.css'
import {useRef} from 'react'
import {categories,directoryGroups} from './utils/directory'
import type {UnitType} from '../shared/domain'

const types=['tractor','trailer','truck','drawbar'] as const
function UnitArt({type}:{type:UnitType}){
  const cab=type==='tractor'||type==='truck'
  const long=type!=='tractor'
  const box=type==='truck'?63:type==='drawbar'?28:10
  const wheels=type==='tractor'?[48,95,116]:type==='truck'?[30,114,135]:type==='trailer'?[99,120,141]:[47,120,141]
  return <svg aria-hidden="true" viewBox="0 0 170 78" className="unit-art" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
    <path d="M5 70h159" opacity=".22"/>
    {long&&<g transform={'translate('+box+' 0)'}>
      <rect y="10" width={156-box} height="40" rx="3" fill="currentColor" fillOpacity=".09"/>
      {Array.from({length:Math.floor((148-box)/12)},(_,i)=><path key={i} d={'M'+(10+i*12)+' 17v26'} opacity=".24"/>)}
      <path d={'M3 55h'+(150-box)}/><path stroke="#cf523e" strokeWidth="4" d={'M'+(144-box)+' 46h7'}/>
    </g>}
    {type==='drawbar'&&<path d="M4 61h8l21-7M4 59v4"/>}
    {type==='trailer'&&<path d="M34 55v10m-5 0h10M18 51v5"/>}
    {cab&&<g transform={type==='tractor'?'translate(18 0)':undefined}>
      <path d="M11 57V38l12-21h30q5 0 5 5v35z" fill="currentColor" fillOpacity=".13"/>
      <path d="M17 37l9-15h13v15Z" fill="currentColor"/>
      <path d="M44 22h8v15h-8zM43 42h5m-34 8h7" />
      <path d="M11 58h97M7 53v5h9" />
      <path stroke="#cf523e" strokeWidth="4" d="M14 44h12"/>
      {!long&&<path d="M60 53h12l5-8h25v8h5m-39-7h-5V33"/>}
    </g>}
    {wheels.map(x=><g key={x}><circle cx={x} cy="61" r="9" fill="currentColor"/><circle cx={x} cy="61" r="3" stroke="white"/></g>)}
  </svg>
}
export function FleetSlides({groups,category,choose}:{groups:ReturnType<typeof directoryGroups>;category:string;choose:(v:string)=>void}){
  const track=useRef<HTMLDivElement>(null)
  const count=(key:string)=>groups.find(g=>g.key===key)?.items.length||0
  const current=types.findIndex(k=>k===category)
  function open(index:number){
    const next=(index+types.length)%types.length
    choose(types[next])
    track.current?.children[next].scrollIntoView({block:'nearest',inline:'nearest'})
  }
  return <div className="fleet-browser">
    <div className="line">
      <h2>Unidades por tipo</h2>
      <div className="slide-controls">
        <button aria-label="Categoría anterior" onClick={()=>open(current<0?3:current-1)}>‹</button>
        <button aria-label="Categoría siguiente" onClick={()=>open(current+1)}>›</button>
      </div>
    </div>
    <div className="fleet-slides" ref={track} role="group" aria-label="Tipo de unidad">
      {types.map((type,i)=><button key={type} data-guide={type} className="fleet-slide" aria-pressed={category===type}
        onClick={()=>open(i)}>
        <span>{categories[type]} <b>{count(type)}</b></span>
        <UnitArt type={type}/>
        <small>{category===type?'Lista abierta':'Ver listado'} <span aria-hidden="true">→</span></small>
      </button>)}
    </div>
    <div className="actions">
      <button className="text-button" onClick={()=>choose(category?'':'all')}>{category?'Cerrar listado':'Ver todas las unidades'}</button>
      {(count('other')>0||category==='other')&&<button className="text-button" onClick={()=>choose('other')}>Otros ({count('other')})</button>}
    </div>
  </div>
}
