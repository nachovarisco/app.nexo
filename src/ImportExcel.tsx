import {useMemo,useState} from 'react'
import {Dialog,message,useSpace} from './controls'
import {saveFile} from './attachments'
import {columns,detect,mappingError,planRows,type Mapping,type Planned} from './utils/importRows'
import {readWorkbook,type Sheet,invalidCell} from './utils/workbook'
import {essentialKeys,template} from './utils/templates'
import {vehicleTypes,type Kind,type UnitType,type Workspace} from '../shared/domain'
import './importExcel.css'

const labels={new:'Nueva',fill:'Completar',same:'Omitida',review:'Revisar'}
function ready(row:Planned){return row.state==='new'||row.state==='fill'}
export function ImportExcel({kind}:{kind:Kind}){
  const [show,set]=useState(false)
  return <>
    <button className="secondary-button" onClick={()=>set(true)}>Importar Excel</button>
    {show&&<Upload kind={kind} close={()=>set(false)}/>}
  </>
}
function Upload({kind,close}:{kind:Kind;close:()=>void}){
  const {data,load,save,refresh,admin}=useSpace()
  const [fileName,setFileName]=useState(''),[sheets,setSheets]=useState<Sheet[]>([]),[index,setIndex]=useState(0)
  const [header,setHeader]=useState(0),[mapping,setMapping]=useState<Mapping>({})
  const [defaultType,setDefault]=useState(''),[busy,setBusy]=useState(false)
  const [error,setError]=useState(''),[notice,setNotice]=useState('')
  const [done,finish]=useState(false),[page,setPage]=useState(0),[filter,setFilter]=useState('')
  const [toggles,toggle]=useState<Set<number>>(new Set())
  const sheet=sheets[index],driver=kind==='driver'
  const owners=(space:Workspace)=>driver?space.drivers:space.vehicles
  const fields=columns(kind)
  const rows=useMemo(()=>sheet?planRows(kind,sheet,header,mapping,driver?data.drivers:data.vehicles,defaultType):[],
    [sheet,kind,header,mapping,driver,data,defaultType])
  const issue=sheet?mappingError(kind,mapping):''
  const selected=rows.filter(r=>ready(r)&&toggles.has(r.row)===Boolean(r.manual))
  const chosen=new Set(selected.map(r=>r.row))
  const visible=rows.filter(r=>!filter||r.state===filter)
  const size=30,offset=page*size
  const reset=()=>{setError('');setNotice('');toggle(new Set());setFilter('');setPage(0)}
  function choose(s:Sheet,i:number){
    const guess=detect(kind,s)
    setHeader(guess.header);setMapping(guess.mapping);setIndex(i);setDefault('');reset()
  }
  async function openFile(file:File){
    setBusy(true);setSheets([]);reset();setNotice('Leyendo la planilla en este dispositivo…')
    try{
      const book=(await readWorkbook(file)).filter(s=>s.rows.length)
      if(!book.length)throw Error('La planilla está vacía.')
      const scores=book.map(s=>detect(kind,s).score)
      const i=scores.indexOf(Math.max(...scores))
      setFileName(file.name);setSheets(book);choose(book[i],i)
    }catch(e){setError(message(e));setNotice('')}
    finally{setBusy(false)}
  }
  async function download(complete:boolean){
    try{
      const name=(driver?'Choferes':'Flota')+(complete?'-completa':'-simple')+'.xlsx'
      saveFile(await template(kind,complete),name)
    }catch(e){setError(message(e))}
  }
  function assign(key:string,index:number){
    const next={...mapping}
    if(index===-1)delete next[key]
    else{
      if(key==='full'||key==='reverse'){
        delete next.first_name;delete next.last_name;delete next.full;delete next.reverse
      }else if(key==='first_name'||key==='last_name'){delete next.full;delete next.reverse}
      next[key]=index
    }
    setMapping(next);reset()
  }
  async function confirm(){
    if(!admin||busy||issue||!selected.length)return
    setBusy(true);setError('');setNotice('Volviendo a comprobar las fichas…')
    let count=0,row=0
    try{
      const current=await load()
      const fresh=planRows(kind,sheet,header,mapping,owners(current),defaultType)
      if(current.needsMigration||JSON.stringify(fresh)!==JSON.stringify(rows))
        throw Error('Las fichas cambiaron. Revisá la vista previa actualizada antes de guardar.')
      for(const r of selected){
        row=r.row
        setNotice('Guardando '+(count+1)+' de '+selected.length+' · Fila '+row)
        await save(driver?'drivers':'vehicles',{...r.values,id:r.id,excelFill:Object.keys(r.changes)})
        count++
      }
      const created=selected.filter(r=>!r.id).length
      setNotice('Importación completa · Altas '+created+' · Fichas completadas '+(count-created)+' · Sin importar '+(rows.length-count))
      finish(true)
    }catch(e){
      setError((row?'Fila '+row+' · ':'')+message(e))
      setNotice('Fichas guardadas en este intento · '+count+'. Podés volver a revisar y reintentar.')
    }finally{
      await refresh();setBusy(false);setPage(0);setFilter('')
    }
  }
  return <Dialog wide title={driver?'Importar choferes':'Importar flota'} close={()=>{if(!busy)close()}}>
    <div className="excel">
      {done?<><p className="notice" role="status">{notice}</p>
        <p>Las fichas ya están disponibles. Se conservan los documentos y las asignaciones existentes.</p>
        <button className="primary-button" onClick={close}>Volver al listado</button></>:<>
      {!sheet&&<section className="excel-start">
        <h3>1. Completá una fila por {driver?'chofer':'unidad'}</h3>
        <p>Usá estos títulos en la primera fila o descargá la plantilla lista para completar.</p>
        <div className="excel-example">{essentialKeys[kind].map(key=><b key={key}>{fields[key]}</b>)}</div>
        <p>{driver?'DNI de 7 u 8 dígitos, sin puntos.':'Elegí Chasis, Tractor, Semirremolque, Acoplado u Otro en la lista de Excel.'}</p>
        <div className="actions">
          <button className="primary-button" disabled={busy} onClick={()=>download(false)}>Descargar plantilla simple .xlsx</button>
          <button className="text-button" disabled={busy} onClick={()=>download(true)}>Plantilla con todos los campos</button>
        </div>
      </section>}
      <fieldset disabled={busy}>
        <div className="excel-grid">
          <label>{sheet?'Cambiar archivo · '+fileName:'2. Subí tu planilla para revisarla'}<input type="file" accept=".xlsx,.csv" onChange={e=>{
            const file=e.target.files?.[0]
            if(file)void openFile(file)
            e.target.value=''
          }}/></label>
        </div>
        {!sheet&&<small>Excel .xlsx o CSV · Hasta 5 MB y 2.500 filas visibles. Revisá los datos antes de guardar.</small>}
        {sheet&&<>
          <details key={index+'-'+header} open={issue||!rows.length?true:undefined} className="excel-map">
            <summary>{sheet.name} · {Object.keys(mapping).length} columnas detectadas · Ajustar importación</summary>
            <div className="excel-grid">
            {sheets.length>1&&<label>Hoja<select value={index} onChange={e=>choose(sheets[+e.target.value],+e.target.value)}>
              {sheets.map((s,i)=><option key={i} value={i}>{s.name}</option>)}</select></label>}
            <label>Fila de títulos<select value={header} onChange={e=>{
              const h=+e.target.value;setHeader(h);setMapping(detect(kind,{rows:[sheet.rows[h]],name:sheet.name}).mapping);reset()
            }}>{sheet.rows.slice(0,30).map((r,i)=><option key={i} value={i}>{r.number} · {r.cells.filter(Boolean).join(' / ').slice(0,45)}</option>)}</select></label>
            </div>
            <p>Elegí qué columna corresponde a cada campo. Las demás se ignoran.</p>
            <div className="excel-grid">{Object.entries(fields).map(([k,title])=><label key={k}>{title}
              <select value={mapping[k]??-1} onChange={e=>assign(k,+e.target.value)}>
                <option value={-1}>Sin vincular</option>
                {Array.from(sheet.rows[header].cells,(v,i)=><option key={i} value={i}>{i+1} · {v&&v!==invalidCell?v:'Sin título'}</option>)}
              </select></label>)}</div>
          </details>
          {!driver&&(defaultType||rows.some(r=>r.reason.startsWith('Falta el tipo')))&&<label className="excel-type">Tipo para unidades nuevas sin tipo en la planilla
            <select value={defaultType} onChange={e=>{setDefault(e.target.value);reset()}}>
              <option value="">Dejar en revisión</option>
              {Object.entries(vehicleTypes).map(([k,title])=><option key={k} value={k}>{title}</option>)}
            </select></label>}
          {issue?<p role="alert">{issue}</p>:!rows.length?<p>No encontramos filas de datos. Revisá la hoja y la fila de títulos.</p>:<>
            <div className="excel-filters">{Object.entries({all:'Todas',...labels}).map(([state,title])=>
              <button key={state} aria-pressed={(filter||'all')===state} onClick={()=>{setPage(0);setFilter(state==='all'?'':state)}}>
                {title} · {state==='all'?rows.length:rows.filter(r=>r.state===state).length}
              </button>)}</div>
            <div className="line"><small>Solo se completan campos vacíos. Las diferencias quedan para revisar.</small>
              <button className="text-button" onClick={()=>toggle(selected.length?new Set(rows.filter(r=>ready(r)&&!r.manual).map(r=>r.row)):new Set())}>
                {selected.length?'Desmarcar todas':'Restablecer selección'}</button></div>
            <div className="excel-rows">{visible.slice(offset,offset+size).map(r=>
              <div key={r.row} className="excel-row">
                <label className="check">
                  <input type="checkbox" disabled={!ready(r)} checked={chosen.has(r.row)} onChange={()=>{
                    const copy=new Set(toggles);if(copy.has(r.row))copy.delete(r.row);else copy.add(r.row);toggle(copy)
                  }}/>
                  <span><small>Fila {r.row}</small><br/>{r.title}</span>
                </label>
                <span className={'tag '+(r.state==='review'?'warn':r.state==='new'?'good':'')}>{labels[r.state]}</span>
                <div>{ready(r)&&Object.entries(r.changes).map(([k,v])=>
                  <span key={k}><b>{fields[k]}</b> {k==='type'?vehicleTypes[v as UnitType]:v} </span>)}
                  {r.reason&&<small>{r.reason}</small>}</div>
              </div>)}</div>
            {visible.length>size&&<div className="line"><button className="text-button" disabled={!page} onClick={()=>setPage(page-1)}>Anterior</button>
              <small>Página {page+1} de {Math.ceil(visible.length/size)}</small>
              <button className="text-button" disabled={offset+size>=visible.length} onClick={()=>setPage(page+1)}>Siguiente</button></div>}
          </>}
        </>}
      </fieldset>
      {error&&<p role="alert" className="inline-error">{error}</p>}
      {notice&&<p role="status" className="notice">{notice}</p>}
      {!!rows.length&&<div className="line excel-confirm">
        <div><b>{selected.length} de {rows.length} filas seleccionadas</b><br/><small>Incluye todas las páginas y filtros.</small></div>
        <button className="primary-button" disabled={!selected.length||busy||!admin} onClick={confirm}>{busy?'Guardando…':'Confirmar importación · '+selected.length}</button>
      </div>}
      </>}
    </div>
  </Dialog>
}
