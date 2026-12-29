import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {migrate} from '../server/schema.ts'
import {documentIndex,emptyFilters,matchesStatus,searchDocuments} from '../src/utils/documentSearch.ts'

test('alcance, titular, categoría, tipo, fecha y vigencia combinados sin mezclar versiones',()=>{
  const base={owner_type:'company',owner_id:'C',category_id:'X',document_type:'ART',name:'ART',expiry_date:'2026-01-05',files:[]}
  const data={company:{id:'C',company_name:'QA'},categories:[{id:'X',name:'Pólizas'}],drivers:[{id:'D',first_name:'QA',last_name:'TEST'}],vehicles:[],
    documents:[{...base,id:'1'},{...base,id:'2',previous_id:'1'},{...base,id:'3',owner_type:'driver',owner_id:'D'},
      {...base,id:'4',category_id:null,expiry_date:null,no_expiry:true},{...base,id:'5',expiry_date:'2025-01-05'}]}
  const index=documentIndex(data,undefined,'2026-01-01')
  const ids=filters=>searchDocuments(index,{...emptyFilters,...filters}).map(row=>row.doc.id)
  assert.deepEqual(ids({scope:'company',type:'ART',category:'X',query:'polizas',from:'2026-01-05',to:'2026-01-05'}),['2'])
  assert.deepEqual(ids({scope:'vehicle'}),[])
  assert.deepEqual(ids({owner:'driver/D'}),['3'])
  assert.deepEqual(ids({category:'none'}),['4'])
  assert.deepEqual(ids({to:'2025-12-30'}),['5'])
  assert.equal(documentIndex(data,data.drivers).length,1)
  assert.ok(matchesStatus('Vence hoy',1,'Próximos'))
  assert.ok(matchesStatus('Vencido',1,'Alertas'))
  assert.ok(!matchesStatus('Sin vencimiento',1,'Próximos'))
})
test('la migración de documentos previos conserva identificadores, adjuntos, bajas y vínculos',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    db.exec(`CREATE TABLE documents(id TEXT PRIMARY KEY,company_id TEXT NOT NULL,owner_type TEXT CHECK(owner_type IN ('driver','vehicle')),
      owner_id TEXT,previous_id TEXT,files TEXT,deleted_at TEXT);
      INSERT INTO documents VALUES('old','C','driver','D',NULL,'[]',NULL),('new','C','driver','D','old','[{}]',NULL),
        ('removed','C','vehicle','V',NULL,'[]','2026-01-01');`)
    const before=db.prepare('SELECT * FROM documents order by id').all()
    migrate(db);migrate(db)
    assert.deepEqual(db.prepare('SELECT id,company_id,owner_type,owner_id,previous_id,files,deleted_at FROM documents order by id').all(),before)
    db.exec("insert into documents(id,company_id,owner_type,owner_id) values('A','C','company','C')")
    assert.throws(()=>db.exec("insert into documents(id,company_id,owner_type,owner_id) values('B','C','other','C')"))
    assert.throws(()=>db.exec("insert into documents(id,company_id,owner_type,owner_id,previous_id) values('B','C','driver','D','old')"))
  }finally{db.close()}
})
