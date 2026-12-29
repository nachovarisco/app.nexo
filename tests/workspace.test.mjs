import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,unlinkSync,readdirSync,rmdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {randomInt,randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {migrate} from '../server/schema.ts'
import {currentDocs,expiry,attachedTo,teamMembers,checkFile} from '../shared/domain.ts'
import {bundle} from '../src/attachments.ts'
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aHfoAAAAASUVORK5CYII='
const file={name:'prueba.png',mime:'image/png',data:png}
const pdf={name:'reverso.pdf',mime:'application/pdf',data:Buffer.from('%PDF-1.7\n%%EOF').toString('base64')}

test('vigencias en días de calendario, sin duplicar renovaciones',()=>{
  for(const [date,state] of [['2026-12-16','Vencido'],['2026-12-17','Vence hoy'],['2027-01-16','Próximo a vencer'],['2027-01-17','Vigente'],['2027-02-30','Revisar fecha'],[null,'Fecha pendiente']])
    assert.equal(expiry({expiry_date:date},'2026-12-17'),state)
  assert.equal(expiry({no_expiry:1}),'Sin vencimiento')
  assert.deepEqual(currentDocs([{id:'1'},{id:'2',previous_id:'1'},{id:'3',previous_id:'2'}]).map(d=>d.id),['3'])
})
test('tamaño de archivos y paquete ZIP',async()=>{
  assert.throws(()=>checkFile(file,new Uint8Array(10*1024*1024+1)))
  const files=[file,pdf].map(f=>new File([Buffer.from(f.data,'base64')],f.name,{type:f.mime}))
  const bytes=Buffer.from(await (await bundle(files)).arrayBuffer())
  assert.equal(bytes.readUInt32LE(0),0x04034b50)
  assert.equal(bytes.readUInt16LE(bytes.length-12),2)
  assert.ok(bytes.includes(Buffer.from(png,'base64')))
})
test('migración conserva las asignaciones existentes y permite múltiples equipos',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    db.exec(`
      CREATE TABLE truck_assignments (company_id TEXT,driver_id TEXT,vehicle_id TEXT,started_at TEXT,ended_at TEXT);
      CREATE UNIQUE INDEX current_driver ON truck_assignments(company_id,driver_id) WHERE ended_at IS NULL;
      INSERT INTO truck_assignments VALUES('C','D','V1','2026-01-01',NULL);
    `)
    migrate(db)
    assert.equal(db.prepare('SELECT slot FROM truck_assignments').get().slot,1)
    const insert=db.prepare("INSERT INTO truck_assignments(company_id,driver_id,vehicle_id,slot) VALUES('C','D',?,?)")
    insert.run('V2',2)
    migrate(db)
    insert.run('V3',3)
    assert.throws(()=>insert.run('V4',0),/CHECK/)
    assert.throws(()=>insert.run('V3',2),/UNIQUE/)
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM truck_assignments WHERE ended_at IS NULL").get().n,3)
  }finally{db.close()}
})

test('actualización de la base de dos equipos con registros activos e historial',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    migrate(db)
    db.exec(`INSERT INTO companies(id,name,created_at) VALUES('C','TEST','2025-01-01');
      INSERT INTO drivers(id,company_id,first_name,last_name,created_at,status) VALUES('D','C','TEST','TEST','2025-01-01','pending');
      INSERT INTO vehicles(id,company_id,plate,created_at) VALUES ('U','C','U','2025-01-01'),('V','C','V','2025-01-01'),('W','C','W','2025-01-01');
      ALTER TABLE truck_assignments RENAME TO temp_assignments;
      CREATE TABLE truck_assignments(company_id TEXT,driver_id TEXT,vehicle_id TEXT,started_at TEXT,ended_at TEXT,
        trailer_id TEXT,created_by TEXT,slot INTEGER NOT NULL DEFAULT 1 CHECK(slot IN (1,2)));
      INSERT INTO truck_assignments VALUES('C','D','W','2025-01-01','2025-01-02',NULL,'A',1),
        ('C','D','U','2025-01-02',NULL,NULL,'A',1),('C','D','V','2025-01-02',NULL,NULL,'A',2);
      DROP TABLE temp_assignments;`)
    migrate(db)
    const insert=db.prepare("INSERT INTO truck_assignments(company_id,driver_id,vehicle_id,slot,started_at) VALUES('C','D',?,?,'2025-01-03')")
    insert.run('W',3)
    assert.throws(()=>insert.run('V',4),/UNIQUE/)
    assert.equal(db.prepare("SELECT count(*) AS n FROM truck_assignments WHERE ended_at IS NOT NULL AND created_by='A'").get().n,1)
    assert.equal(db.prepare("SELECT status FROM drivers").get().status,'available')
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  }finally{db.close()}
})
test('API local, equipos completos, permisos, versiones y persistencia',async()=>{
  const cwd=mkdtempSync(join(tmpdir(),'nexo-qa-')),home=join(cwd,'home'),port=randomInt(12000,35000)
  const base='http://127.0.0.1:'+port+'/api/'
  let child,cookie=''
  async function start(){
    child=spawn(process.execPath,[resolve('server/index.ts')],{cwd,env:{...process.env,NEXO_HOME:home,API_PORT:String(port),NEXO_COMPANY:''},windowsHide:true,stdio:['ignore','pipe','inherit']})
    await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('No inició la API de prueba')})])
  }
  async function stop(){
    if(child?.exitCode===null && child.signalCode===null){const end=once(child,'exit');child.kill();await end}
  }
  async function call(route,body,expected=body?201:200,auth=cookie){
    const r=await fetch(base+route,{method:body?'POST':'GET',headers:{cookie:auth,'content-type':'application/json'},body:body?JSON.stringify(body):undefined})
    assert.equal(r.status,expected,route+' → '+r.status)
    if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
    if(route.startsWith('files/') && expected===200) return Buffer.from(await r.arrayBuffer()).toString('base64')
    return r.json()
  }
  const login=()=>call('login',{key:readFileSync(join(home,'acceso.txt'),'utf8')},200)
  try{
    await start()
    await call('workspace',null,401)
    await call('login',{key:'wrong'},401)
    await login()
    await call('companies',{name:'TEST'})
    await call('companies',{name:'TEST2'},409)
    const progress={tour:'documents',step:1,state:'paused'}
    await call('progress',progress,401,'')
    await call('progress',{...progress,tour:'unknown'},400)
    await call('progress',{...progress,step:-1},400)
    await call('progress',progress)
    await call('progress',{...progress,step:2,user_id:'other'})
    await call('categories',{name:' '},400)
    await call('categories',{name:'Pólizas'},401,'')
    const cat=await call('categories',{name:'Pólizas'})
    await call('categories',{name:'pólizas'},409)
    await call('categories',{id:cat.id,previous:'Antigua',name:'Seguros'},409)
    await call('categories',{id:cat.id,previous:'Pólizas',name:'Seguros'})
    for(const [route,fields] of [['drivers',{first_name:'TEST',last_name:'P'}],['vehicles',{plate:'P',type:'truck'}]]){
      const {id}=await call(route,{...fields,status:'pending'})
      const status=async()=>(await call('workspace'))[route].find(row=>row.id===id).status
      assert.equal(await status(),'available')
      await call(route,{id,...fields,status:'available'})
      assert.equal(await status(),'available')
    }
    const driver=async name=>(await call('drivers',{first_name:'TEST',last_name:name})).id
    const unit=async type=>(await call('vehicles',{plate:type,type,brand:'TEST',model:'Modelo',year:'2024'})).id
    const a=await driver('A'),b=await driver('B')
    const tractor=await unit('tractor'),semi=await unit('trailer'),truck=await unit('truck'),drawbar=await unit('drawbar')
    await call('drivers',{id:a,first_name:'TEST',last_name:'A',phone:'0001',excelFill:['phone']})
    await call('drivers',{id:a,first_name:'TEST',last_name:'A',phone:'0002',excelFill:['phone']},409)
    assert.equal((await call('workspace')).drivers.find(d=>d.id===a).phone,'0001')
    const team={driver_id:a,vehicle_id:tractor,trailer_id:semi}
    await call('assignments',{...team,trailer_id:drawbar},400)
    await call('assignments',{...team,vehicle_id:null},400)
    await call('assignments',team)
    await call('assignments',{...team,driver_id:b},409)
    await call('vehicles',{id:semi,plate:'TEST',type:'drawbar'},409)
    await call('drivers',{id:a,first_name:'TEST',last_name:'A',status:'inactive'},409)
    const data=await call('workspace')
    assert.equal(teamMembers(data,data.assignments[0]).length,3)
    assert.equal(data.vehicles.find(v=>v.id===semi).model,'Modelo')
    const expected=data.assignments[0].started_at
    const second={driver_id:a,vehicle_id:truck,trailer_id:drawbar,slot:2}
    await call('assignments',{...second,slot:0},400)
    await call('assignments',{...team,slot:2},409)
    await call('assignments',second)
    const concurrent=(await call('workspace')).assignments.filter(t=>!t.ended_at)
    assert.equal(concurrent.length,2)
    assert.equal(concurrent.find(t=>t.slot===1).started_at,expected)
    const secondStart=concurrent.find(t=>t.slot===2).started_at
    await call('assignments',{...second,driver_id:b},409)
    await call('assignments',{...second,expected:secondStart,vehicle_id:tractor,trailer_id:semi},409)
    await call('assignments',{...second,expected:secondStart,trailer_id:null})
    const changed=(await call('workspace')).assignments.find(t=>!t.ended_at&&t.slot===2)
    const clear={driver_id:a,slot:2,vehicle_id:null,trailer_id:null}
    await call('assignments',{...clear,expected:secondStart},409)
    await call('assignments',{...clear,expected:changed.started_at})
    const remaining=(await call('workspace')).assignments.filter(t=>!t.ended_at)
    assert.equal(remaining.length,1);assert.equal(remaining[0].vehicle_id,tractor)
    await call('assignments',{...team,vehicle_id:truck,trailer_id:drawbar},409)
    await call('assignments',{driver_id:a,vehicle_id:truck,trailer_id:drawbar,expected})
    await call('assignments',{...team,driver_id:b})
    await call('vehicles',{id:tractor,type:'tractor',plate:'TEST',brand:'TEST',model:'Nuevo',year:'2025'})
    const doc={owner_type:'driver',owner_id:a,name:'TEST',document_type:'DNI'}
    await call('documents',{...doc,expiry_date:'2026-02-31'},400)
    await call('documents',{...doc,issue_date:'2026-02-02',expiry_date:'2026-02-01'},400)
    await call('documents',{...doc,owner_id:semi},404)
    await call('documents',{...doc,uploads:[file,{...pdf,data:Buffer.from('texto').toString('base64')}]},400)
    assert.equal(readdirSync(join(home,'documentos')).length,0)
    const {id}=await call('documents',{...doc,uploads:[file,pdf]})
    const old=(await call('workspace')).documents[0]
    assert.equal(old.files.length,2)
    const key=old.files[0].id
    await call('files/'+key,null,401,'')
    assert.equal(await call('files/'+key),png)
    await call('documents',{...doc,previous_id:id,owner_id:b},404)
    await call('documents',{...doc,keep:[key]},400)
    const edit=await call('documents',{...doc,previous_id:id,keep:[key],notes:'Test'})
    await call('documents',{...doc,previous_id:id},409)
    await call('documents',{...doc,previous_id:edit.id,action:'renew',no_expiry:true,uploads:[pdf]})
    await call('documents',{...doc,owner_type:'vehicle',owner_id:semi,document_type:'RTO'})
    await call('logout',{},200)
    await call('workspace',null,401)
    await stop()
    // Representación original de una ficha de una sola página.
    const db=new DatabaseSync(join(cwd,'.data','gestion-nexo.sqlite'))
    const legacy=randomUUID(),company=db.prepare('select id from companies').get().id
    mkdirSync(join(cwd,'.data','private-documents'))
    writeFileSync(join(cwd,'.data','private-documents',legacy),Buffer.from(png,'base64'))
    db.prepare("insert into documents(id,company_id,owner_type,owner_id,name,document_type,file_name,file_mime,file_size,storage_path,created_at) values(?,?,'vehicle',?,'TEST','RTO','test.png','image/png',68,?,?)")
      .run(legacy,company,tractor,'.data/private-documents/'+legacy,new Date().toISOString())
    const other=randomUUID()
    db.prepare("insert into companies(id,name,created_at) values(?,'TEST',?)").run(other,new Date().toISOString())
    db.prepare("insert into drivers(id,company_id,first_name,last_name,created_at) values('other',?,'TEST','TEST',?)").run(other,new Date().toISOString())
    db.close()
    await start();await login()
    const after=await call('workspace')
    assert.equal(after.drivers.length,3)
    assert.ok(!after.drivers.some(d=>d.id==='other'))
    assert.equal(after.assignments.filter(t=>!t.ended_at).length,2)
    assert.equal(after.assignments.filter(t=>t.ended_at).length,3)
    assert.equal(after.vehicles.find(v=>v.id===tractor).model,'Nuevo')
    assert.equal(after.documents.length,5)
    const current=currentDocs(after.documents)
    assert.equal(current.length,3)
    assert.equal(current.filter(d=>attachedTo(d,after.drivers.find(d=>d.id===a))).length,1)
    assert.equal(current.find(d=>d.owner_id===a).no_expiry,1)
    assert.equal(await call('files/'+legacy),png)
    assert.equal(await call('files/'+key),png)
    await call('documents',{...doc,owner_id:'other'},404)
    const third={driver_id:a,slot:3,vehicle_id:(await call('vehicles',{plate:'TEST3',type:'truck'})).id,trailer_id:null}
    await call('assignments',third)
    const fourth={...third,slot:4,vehicle_id:(await call('vehicles',{plate:'TEST4',type:'truck'})).id}
    await call('assignments',fourth)
    await call('assignments',{...second,vehicle_id:(await call('vehicles',{plate:'TEST2',type:'truck'})).id,trailer_id:null})
    const active=(await call('workspace')).assignments.filter(t=>!t.ended_at&&t.driver_id===a)
    assert.equal(active.length,4)
    const thirdEnd={...third,vehicle_id:null,prior:third.vehicle_id,expected:active.find(t=>t.slot===3).started_at}
    await call('assignments',{...thirdEnd,prior:tractor},409)
    await call('assignments',thirdEnd)
    await call('assignments',thirdEnd,409)
    const service={vehicle_id:tractor,service_date:'2025-02-10',approx_km:'123456',work_done:' Aceite ',work_pending:'Frenos'}
    await call('services',service,401,'')
    for(const patch of [{service_date:'2025-02-29'},{service_date:'2999-01-01'},{approx_km:-1},{approx_km:'1.2'},{approx_km:'1e2'},
      {work_done:' ',work_pending:null},{work_done:'a'.repeat(1501)}]) await call('services',{...service,...patch},400)
    await call('services',{...service,vehicle_id:'other'},404)
    const {id:sid}=await call('services',service)
    const corrected={...service,id:sid,revision:1,work_pending:null,work_done:'Aceite y frenos'}
    await call('services',{...corrected,vehicle_id:semi},409)
    await call('services',corrected)
    await call('services',corrected,409)
    await call('services',{...service,vehicle_id:semi,approx_km:'',work_done:null})
    const latest=current.find(d=>d.owner_id===a)
    const remove='documents/remove'
    await call(remove,{id:legacy},401,'')
    await call(remove,{id:legacy})
    await call('files/'+legacy,null,404)
    await call(remove,{id:legacy},404)
    await call(remove,{id:edit.id},409)
    await call(remove,{id:edit.id,next_id:latest.id,all:true},409)
    await call(remove,{id:edit.id,next_id:latest.id})
    const linked=(await call('workspace')).documents.find(d=>d.id===latest.id)
    assert.equal(linked.previous_id,id)
    await call(remove,{id:latest.id})
    await call('files/'+latest.files[0].id,null,404)
    assert.equal(await call('files/'+key),png)
    const replacement=await call('documents',{...doc,previous_id:id,keep:[key]})
    await call(remove,{id:replacement.id,all:true})
    await call('documents',{...doc,previous_id:id},404)
    await call('files/'+key,null,404)
    await stop()
    const external=new DatabaseSync(join(cwd,'.data','gestion-nexo.sqlite'))
    external.prepare("INSERT INTO vehicles(id,company_id,type,plate,created_at) VALUES ('other',?,'truck','OTHER','2026-01-01')").run(other)
    external.prepare("INSERT INTO documents(id,company_id,owner_type,owner_id,name,document_type,created_at) VALUES ('other',?,'vehicle','other','TEST','TEST','2026-01-01')").run(other)
    external.close()
    await start();await login()
    await call(remove,{id:'other'},404)
    const {company:owner,categories,progress:steps}=await call('workspace')
    assert.equal(owner.id,company)
    assert.deepEqual(steps,[{...progress,step:2}])
    assert.deepEqual(categories,[{id:cat.id,name:'Seguros'}])
    const art={owner_type:'company',owner_id:company,category_id:cat.id,name:'ART',document_type:'ART'}
    await call('documents',{...art,owner_id:other},404)
    await call('documents',{...art,category_id:other},404)
    const created=await call('documents',art)
    await call('documents',{...doc,previous_id:created.id},404)
    const renewed=await call('documents',{...art,previous_id:created.id,action:'renew'})
    const saved=(await call('workspace')).documents.find(d=>d.id===renewed.id)
    assert.equal(saved.category_id,cat.id)
    assert.ok(attachedTo(saved,owner))
    await call(remove,{id:renewed.id,all:true})
    await call('services',{...service,vehicle_id:'other'},404)
    const persisted=await call('workspace')
    assert.equal(persisted.documents.length,1)
    assert.equal(persisted.services.length,2)
    assert.equal(persisted.services.find(s=>s.id===sid).revision,2)
    assert.equal(persisted.services.find(s=>s.id===sid).approx_km,123456)
    assert.equal(persisted.services.find(s=>s.vehicle_id===semi).approx_km,null)
    assert.deepEqual(persisted.assignments.filter(t=>t.driver_id===a&&!t.ended_at).map(t=>t.slot).sort(),[1,2,4])
  } finally {
    await stop()
    for(const dir of ['.data/private-documents','home/documentos','.data','home','']){
      const path=join(cwd,dir)
      if(!existsSync(path))continue
      for(const name of readdirSync(path))unlinkSync(join(path,name))
      rmdirSync(path)
    }
  }
})
