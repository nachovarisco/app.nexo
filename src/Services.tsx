import {useState} from 'react'
import {Dialog,Empty,SaveForm,useSpace} from './controls'
import {day,label,serviceFields,todayAR,type Vehicle,type Service} from '../shared/domain'
import {byPlate} from './utils/directory'

function ServiceForm({vehicle,record,close}:{vehicle?:Vehicle;record?:Service;close:()=>void}){
  const {data,save,refresh}=useSpace()
  const today=todayAR()
  return <Dialog title={record?'Editar service':'Registrar service'} close={close}>
    <SaveForm text="Guardar service" submit={async form=>{
      const values=serviceFields({...Object.fromEntries(form),vehicle_id:vehicle?.id??form.get('vehicle_id')})
      await save('services',{...values,id:record?.id,revision:record?.revision})
      await refresh()
      close()
    }}>
      {vehicle?<b>{label(vehicle)}</b>:<label>Unidad *
        <select name="vehicle_id" required defaultValue=""><option value="">Elegí la unidad</option>
          {[...data.vehicles].sort(byPlate).map(v=><option key={v.id} value={v.id}>{label(v)}</option>)}
        </select></label>}
      <div className="pair">
        <label>Fecha del service *<input type="date" name="service_date" required max={today} defaultValue={record?.service_date??today}/></label>
        <label>Km aproximados · opcional<input name="approx_km" inputMode="numeric" maxLength={9} placeholder="Sin puntos ni comas" defaultValue={record?.approx_km??''}/></label>
      </div>
      <small>Completá al menos uno de los dos campos. Podés anotar una tarea por línea.</small>
      <label>¿Qué se hizo?<textarea name="work_done" maxLength={1500} defaultValue={record?.work_done??''} placeholder="Ej. Cambio de aceite y filtros"/></label>
      <label>¿Qué quedó pendiente?<textarea name="work_pending" maxLength={1500} defaultValue={record?.work_pending??''} placeholder="Ej. Revisar frenos traseros"/></label>
    </SaveForm>
  </Dialog>
}

export function Services({vehicle,initialPending=false}:{vehicle?:Vehicle;initialPending?:boolean}){
  const {data,admin,open}=useSpace()
  const [filter,setFilter]=useState(''),[pending,setPending]=useState(initialPending)
  const [draft,setDraft]=useState<Service|null>()
  const unit=vehicle??data.vehicles.find(v=>v.id===filter)
  const records=(data.services??[]).filter(r=>(!unit||r.vehicle_id===unit.id)&&(!pending||r.work_pending))
    .sort((a,b)=>b.service_date.localeCompare(a.service_date)||b.created_at.localeCompare(a.created_at))
  return <section className="services">
    <div className="line">
      <h2>Historial de services</h2>
      {admin&&!!data.vehicles.length&&<button className="primary-button" onClick={()=>setDraft(null)}>+ Registrar service</button>}
    </div>
    {!data.vehicles.length?<Empty>Primero registrá una unidad en Flota.</Empty>:<>
      <div className="tools">
        {!vehicle&&<select aria-label="Filtrar services por unidad" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="">Todas las unidades</option>
          {[...data.vehicles].sort(byPlate).map(v=><option key={v.id} value={v.id}>{label(v)}</option>)}
        </select>}
        <label data-guide="pending-work" className="check"><input type="checkbox" checked={pending} onChange={e=>setPending(e.target.checked)}/>Solo con trabajos pendientes</label>
      </div>
      {!records.length&&<Empty>{pending?'No hay trabajos pendientes registrados.':'Todavía no hay services registrados para esta selección.'}</Empty>}
      {records.map(r=>{
        const owner=data.vehicles.find(v=>v.id===r.vehicle_id)
        return <article key={r.id} className="panel service">
          <div className="line">
            <div className="actions">
              <strong>{day(r.service_date)}</strong>
              {!vehicle&&owner&&<button data-guide="service-link" className="text-button" onClick={()=>open(owner)}>{label(owner)}</button>}
              <small>{r.approx_km==null?'Sin kilometraje':r.approx_km.toLocaleString('es-AR')+' km aprox.'}</small>
            </div>
            {admin&&owner&&<button className="text-button" onClick={()=>setDraft(r)}>Editar service</button>}
          </div>
          {r.work_done&&<p><b>Realizado</b>{r.work_done}</p>}
          {r.work_pending&&<p><b>Pendiente</b>{r.work_pending}</p>}
        </article>
      })}
    </>}
    {draft!==undefined&&<ServiceForm vehicle={draft?data.vehicles.find(v=>v.id===draft.vehicle_id):unit} record={draft??undefined} close={()=>setDraft(undefined)}/>}
  </section>
}
