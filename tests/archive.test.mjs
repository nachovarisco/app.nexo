import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {importArchive} from '../src/utils/archive.ts'

test('oficina · permiso, reanudación, versión previa, adjunto compartido y ficha sin documentos',async()=>{
  const company=randomUUID(),owner_id=randomUUID(),id=randomUUID()
  const file=new File([Uint8Array.of(255,216,255,15,255,217)],'test.jpg',{type:'image/jpeg'})
  const f={id:randomUUID(),size:file.size,name:file.name,mime:file.type}
  const doc={id,owner_type:'driver',owner_id,document_type:'DNI',name:'TEST',files:[f],no_expiry:false}
  const other={...doc,id:randomUUID(),previous_id:id}
  const source={drivers:[{id:owner_id,status:'pending',first_name:'TEST',last_name:'TEST'}],
    vehicles:[{id:randomUUID(),plate:'TEST',type:'truck'}],documents:[other,doc],assignments:[]}
  const remote={drivers:[],vehicles:[],documents:[],assignments:[]}
  const storage=new Map()
  let fail=true
  const target={company,role:'admin',load:async()=>structuredClone(remote),
    async createOwner(table,row){remote[table.slice(6)].push(row)},
    async saveFile(f,b){if(!storage.has(f.id))storage.set(f.id,b)},
    async readFile(f){return storage.get(f.id)},
    async createDocument({retained,...d},id){
      if(fail)throw Error('interrupción')
      remote.documents.push({...d,id,files:retained})
    }}
  const run=(changes={})=>importArchive(company,source,async()=>file,{...target,...changes},()=>{})
  await assert.rejects(run({role:'viewer'}),/administrador/)
  await assert.rejects(run({company:randomUUID()}),/empresa/)
  assert.equal(remote.drivers.length,0)
  await assert.rejects(run(),/interrupción/)
  assert.equal(storage.size,1)
  fail=false
  assert.deepEqual(await run(),{owners:2,files:1,documents:2,added:2})
  assert.equal((await run()).added,0)
  remote.documents[1].previous_id=null
  await assert.rejects(run(),/versión distinta/)
  assert.equal((await run({linkLegacy:async(id,previous)=>{
    assert.equal(previous,doc.id)
    remote.documents.find(d=>d.id===id).previous_id=previous
  }})).added,0)
  assert.equal(remote.drivers.length,1)
  assert.equal(remote.vehicles.length,1)
  assert.equal(remote.documents[0].id,id)
  assert.equal(storage.size,1)
  await assert.rejects(run({readFile:async()=>new Blob([new Uint8Array(file.size)])}),/difiere/)
  remote.documents[0].owner_id=randomUUID()
  await assert.rejects(run(),/versión distinta/)
})
