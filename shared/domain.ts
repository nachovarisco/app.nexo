export const vehicleTypes = {
  truck: 'Chasis', tractor: 'Tractor', trailer: 'Semirremolque',
  drawbar: 'Acoplado', other: 'Otro'
}
export type Kind = 'driver' | 'vehicle'
export type UnitType = keyof typeof vehicleTypes
export type Driver = {
  id:string; first_name:string; last_name:string; dni:string|null; phone:string|null; status:string
  cuil?:string; email?:string; address?:string; emergency?:string; birth_date?:string; hired_on?:string; notes?:string
}
export type Vehicle = {
  id:string; status?:string; type:UnitType; plate:string|null; internal_number:string|null; brand:string|null; model:string|null
  year?:string; bodywork?:string; chassis?:string; engine?:string; axles?:string; capacity?:string; holder?:string; notes?:string
}
export type PersonOrUnit = Driver | Vehicle
export type CompanyOwner={id:string;company_name:string}
export type DocumentOwner=PersonOrUnit|CompanyOwner
export type DocumentKind=Kind|'company'
export type Category={id:string;name:string}
export const tourNames=['welcome','drivers','fleet','documents','services','addDriver','addVehicle','addDocument','renew','company','filters','card','correct','remove'] as const
export type TourName=typeof tourNames[number]
export type Progress={tour:TourName;step:number;state:'paused'|'done'|'skipped'}
export function categoryName(value:unknown){
  const name=field(value,60)?.replace(/\s+/g,' ')
  if(!name)throw Error('Escribí un nombre para la categoría.')
  return name
}
export function progressFields(b:Fields):Progress{
  const {tour,step,state}=b
  if(!tourNames.includes(tour as TourName)||typeof step!=='number'||!Number.isInteger(step)||step<0||step>100||
    (state!=='paused'&&state!=='done'&&state!=='skipped')) throw Error('Revisá el paso del recorrido.')
  return {tour:tour as TourName,step,state}
}
export type Team = {slot?:number; driver_id:string; vehicle_id:string; trailer_id:string|null; started_at:string|null; ended_at:string|null}
export type Attachment = {id:string; name:string; mime:string; size:number}
export type RecordDoc = {
  id:string; owner_type:DocumentKind; owner_id:string; category_id?:string|null; name:string; document_type:string; document_number:string|null
  issue_date:string|null; expiry_date:string|null; no_expiry:boolean|number; notes:string|null
  files:Attachment[]; previous_id:string|null; created_at:string; action?:string
}
export type Service = {
  id:string; vehicle_id:string; service_date:string; approx_km:number|null
  work_done:string|null; work_pending:string|null; created_at:string; revision:number
}
export type Workspace = {company?:CompanyOwner;categories?:Category[];progress?:Progress[];needsMigration?:boolean; services?:Service[]; drivers:Driver[]; vehicles:Vehicle[]; assignments:Team[]; documents:RecordDoc[]}
export type Fields = Record<string,unknown>
export const maxFile = 10 * 1024 * 1024
export const maxTotal = 30 * 1024 * 1024
export const formats:Record<string,RegExp> = {
  'image/jpeg':/\.jpe?g$/i, 'image/png':/\.png$/i, 'image/webp':/\.webp$/i, 'application/pdf':/\.pdf$/i
}

export function checkFile(file:Attachment, bytes:Uint8Array) {
  const format = file.mime
  if (!bytes.length || bytes.length>maxFile || !Object.hasOwn(formats,format) || !formats[format].test(file.name))
    throw Error('Usá PDF, JPG, PNG o WEBP de hasta 10 MB por archivo.')
  const head = String.fromCharCode(...bytes.subarray(0,32))
  const valid = format==='image/jpeg' ? head.startsWith('\xff\xd8\xff') && bytes.at(-2)===255 && bytes.at(-1)===217
    : format==='image/png' ? head.startsWith('\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR') && String.fromCharCode(...bytes.slice(-8,-4))==='IEND'
    : format==='image/webp' ? /^RIFF[\s\S]{4}WEBPVP8[ LX]/.test(head) && bytes.length>20
    : /^%PDF-\d\.\d/.test(head) && String.fromCharCode(...bytes.slice(-1024)).includes('%%EOF')
  if(!valid) throw Error('El contenido no coincide con el formato o el archivo está incompleto.')
}
export function field(input:unknown, max=120) {
  if(input==null || input==='') return null
  if(typeof input!=='string' || input.trim().length>max || input.includes('\0')) throw Error('Revisá los campos y su longitud.')
  return input.trim() || null
}
function date(input:unknown) {
  const value=field(input)
  if(!value) return null
  if(!/^[1-9]\d{3}-\d\d-\d\d$/.test(value) || !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0,10)!==value) throw Error('Fecha inválida. Revisá el día, mes y año.')
  return value
}
export function serviceFields(b:Fields) {
  const vehicle_id=field(b.vehicle_id),service_date=date(b.service_date)
  if(!vehicle_id) throw Error('Elegí la unidad.')
  if(!service_date || service_date>todayAR()) throw Error('Ingresá la fecha del service, hasta hoy inclusive.')
  const km=typeof b.approx_km==='number'?String(b.approx_km):field(b.approx_km)
  if(km && !/^\d{1,9}$/.test(km)) throw Error('Ingresá los km en números enteros, sin puntos ni comas.')
  const work_done=field(b.work_done,1500),work_pending=field(b.work_pending,1500)
  if(!work_done && !work_pending) throw Error('Anotá qué se hizo o qué quedó pendiente.')
  return {vehicle_id,service_date,approx_km:km?Number(km):null,work_done,work_pending}
}
export function documentFields(b:Fields) {
  const name=field(b.name), document_type=field(b.document_type)
  if(!name || !document_type) throw Error('Completá el nombre y el tipo del documento.')
  const no_expiry=b.no_expiry===true || b.no_expiry===1
  const issue_date=date(b.issue_date), expiry_date=no_expiry?null:date(b.expiry_date)
  if(issue_date && expiry_date && expiry_date<issue_date) throw Error('El vencimiento no puede ser anterior a la emisión.')
  return {name,document_type,document_number:field(b.document_number),issue_date,expiry_date,no_expiry,notes:field(b.notes,1500)}
}
export function ownerFields(kind:Kind,b:Fields) {
  const notes=field(b.notes,1500)
  if(kind==='driver') {
    const first_name=field(b.first_name), last_name=field(b.last_name)
    if(!first_name || !last_name) throw Error('Completá nombre y apellido.')
    const dni=field(b.dni)?.replace(/[.\s]/g,'') || null
    const cuil=field(b.cuil)?.replace(/[-\s]/g,'') || null
    if(dni && !/^\d{1,10}$/.test(dni)) throw Error('Revisá el DNI.')
    if(cuil && !/^\d{11}$/.test(cuil)) throw Error('El CUIL debe tener 11 dígitos.')
    const email=field(b.email)
    if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Revisá el correo.')
    const birth_date=date(b.birth_date),hired_on=date(b.hired_on)
    if(birth_date && hired_on && hired_on<birth_date) throw Error('Revisá la fecha de ingreso.')
    return {first_name,last_name,dni,phone:field(b.phone),status:b.status==='inactive'?'inactive':'available',
      cuil,email,address:field(b.address,250),emergency:field(b.emergency),birth_date,hired_on,notes}
  }
  const plate=field(b.plate)?.replace(/[\s-]/g,'').toUpperCase() || null
  const internal_number=field(b.internal_number)?.toUpperCase() || null
  const type=field(b.type), year=field(b.year), axles=field(b.axles)
  if(!plate && !internal_number) throw Error('Ingresá una patente o un número interno.')
  if(!type || !Object.hasOwn(vehicleTypes,type)) throw Error('Elegí un tipo de unidad.')
  if(year && !/^(19|20)\d\d$/.test(year)) throw Error('Ingresá el año de cuatro cifras.')
  if(axles && !/^[1-9]\d?$/.test(axles)) throw Error('Revisá la cantidad de ejes.')
  return {...(b.status==='available'||b.status==='pending'?{status:'available'}:{}),plate,internal_number,type,brand:field(b.brand),model:field(b.model),year,axles,notes,
    bodywork:field(b.bodywork),chassis:field(b.chassis),engine:field(b.engine),capacity:field(b.capacity),holder:field(b.holder)}
}
export function kindOf(o:PersonOrUnit):Kind
export function kindOf(o:DocumentOwner):DocumentKind
export function kindOf(o:DocumentOwner):DocumentKind {return 'company_name' in o?'company':'first_name' in o?'driver':'vehicle'}
export function documentOwners(data:Workspace):DocumentOwner[]{
  return [...(data.company?[data.company]:[]),...data.drivers,...data.vehicles]
}
export function label(o:DocumentOwner) {
  if('company_name' in o)return 'Empresa · '+o.company_name
  return 'first_name' in o ? o.first_name+' '+o.last_name :
    [vehicleTypes[o.type],o.plate,o.internal_number && 'Int. '+o.internal_number].filter(Boolean).join(' · ')
}
export function currentDocs(docs:RecordDoc[]) {
  const replaced=new Set(docs.map(d=>d.previous_id))
  return docs.filter(d=>!replaced.has(d.id))
}
export function todayAR() {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date())
}
export function expiry(d:RecordDoc, today=todayAR()) {
  if(d.no_expiry) return 'Sin vencimiento'
  if(!d.expiry_date) return 'Fecha pendiente'
  try { date(d.expiry_date) } catch { return 'Revisar fecha' }
  const days=(Date.parse(d.expiry_date)-Date.parse(today))/86400000
  return days<0?'Vencido':days===0?'Vence hoy':days<=30?'Próximo a vencer':'Vigente'
}
export const day=(date?:string|null)=>date?.slice(0,10).split('-').reverse().join('/') || '—'
export const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s.-]/g,'')
export function attachedTo(doc:RecordDoc,o:DocumentOwner){
  return doc.owner_type===kindOf(o) && doc.owner_id===o.id
}
export function activeTeams(data:Workspace,o:PersonOrUnit){
  return data.assignments.filter(t=>!t.ended_at && ('first_name' in o?t.driver_id===o.id:t.vehicle_id===o.id||t.trailer_id===o.id))
    .sort((a,b)=>(a.slot??1)-(b.slot??1))
}
export function teamFor(data:Workspace,o:PersonOrUnit){
  return data.assignments.find(t=>!t.ended_at && ('first_name' in o?t.driver_id===o.id:t.vehicle_id===o.id||t.trailer_id===o.id))
}
export function teamMembers(data:Workspace,t:Team){
  return [data.drivers.find(d=>d.id===t.driver_id),data.vehicles.find(v=>v.id===t.vehicle_id),
    data.vehicles.find(v=>v.id===t.trailer_id)].filter((o):o is PersonOrUnit=>!!o)
}
