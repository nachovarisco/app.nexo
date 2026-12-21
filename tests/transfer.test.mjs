import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {seal,restore} from '../server/transfer.ts'
import {migrate} from '../server/schema.ts'

test('traslado cifrado, integridad y protección de la copia de trabajo',()=>{
  const parent=resolve(tmpdir())
  const dir=mkdtempSync(join(parent,'test-nexo-'))
  const source=join(dir,'source.sqlite'),dest=join(dir,'work')
  const secret=randomBytes(32).toString('hex')
  try{
    const db=new DatabaseSync(source)
    const id=randomUUID()
    try{
      migrate(db)
      db.exec("INSERT INTO companies(id,name,created_at) VALUES ('1','TEST','2026-01-01')")
      db.prepare("INSERT INTO documents(id,company_id,owner_type,owner_id,name,document_type,file_name,file_size,created_at) VALUES (?,'1','driver','2','TEST','TEST','test.png',4,'2026-01-01')").run(id)
    }finally{db.close()}
    const items=[['.data/gestion-nexo.sqlite',readFileSync(source,'base64')]]
    assert.throws(()=>restore(dest,seal(items,secret),secret))
    assert.throws(()=>restore(dest,seal([...items,['../outside','']],secret),secret))
    assert.ok(!existsSync(join(dir,'outside')))
    const bytes=seal([...items,['documentos/'+id,Buffer.from('test').toString('base64')]],secret)
    assert.throws(()=>restore(dest,bytes,randomBytes(32).toString('hex')))
    const corrupted=Buffer.from(bytes)
    corrupted[30]^=1
    assert.throws(()=>restore(dest,corrupted,secret))
    assert.ok(!existsSync(dest))
    restore(dest,bytes,secret)
    assert.equal(readFileSync(join(dest,'documentos',id),'utf8'),'test')
    assert.ok(readFileSync(join(dest,'acceso.txt'),'utf8')!==secret)
    writeFileSync(join(dest,'cambios'),'nuevos')
    assert.throws(()=>restore(dest,bytes,secret))
    assert.equal(readFileSync(join(dest,'cambios'),'utf8'),'nuevos')
  }finally{
    if(dirname(dir)===parent&&basename(dir).startsWith('test-nexo-'))rmSync(dir,{recursive:true,force:true})
  }
})
