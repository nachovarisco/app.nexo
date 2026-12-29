import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import {randomUUID} from 'node:crypto'

test('Configuración, sesiones, escritura y ayuda por rol',async()=>{
  const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',configFile:false,oxc:{jsx:{runtime:'automatic'}},optimizeDeps:{noDiscovery:true}})
  try{
    const {Account,validPassword}=await vite.ssrLoadModule('/src/Account.tsx')
    const {Login,Picker}=await vite.ssrLoadModule('/src/OfficeAccess.tsx')
    const login=render(h(Login))
    assert.match(login,/Correo institucional/)
    assert.match(login,/Contraseña de la oficina/)
    assert.equal((login.match(/type="password"/g)||[]).length,1)
    assert.doesNotMatch(login,/Elegí tu usuario|Código de acceso|Activar o recuperar/)
    const profiles=['Uno','Dos','Tres'].map((first_name,id)=>({id,first_name,last_name:'Ejemplo',avatar:'verde'}))
    const picker=render(h(Picker,{people:profiles,busy:false}))
    assert.equal((picker.match(/<button/g)||[]).length,3)
    assert.doesNotMatch(picker,/password|<input|código/i)
    assert.match(picker,/Uno Ejemplo/)
    const asTeam=render(h(Account,{office:{profile:profiles[0],role:'operator',shared:true}}))
    assert.match(asTeam,/Cambiar de perfil/)
    assert.doesNotMatch(asTeam,/Cambiar contraseña|Usuarios|Papelera/)
    const {access}=await vite.ssrLoadModule('/src/utils/office.ts')
    const {HelpMenu,tours}=await vite.ssrLoadModule('/src/Tour.tsx')
    const {ExercisePanel,topics}=await vite.ssrLoadModule('/src/Guides.tsx')
    const {tourNames}=await vite.ssrLoadModule('/shared/domain.ts')
    for(const role of ['viewer','operator','admin']){
      const office={profile:{first_name:'Demo',last_name:'Test',avatar:'azul'},role}
      const html=render(h(Account,{office}))
      assert.match(html,/Editar mi perfil/)
      assert.match(html,/Cambiar contraseña/)
      assert.equal(html.includes('Papelera'),role==='admin')
      assert.equal(html.includes('Usuarios'),role==='admin')
      if(role==='viewer')await assert.rejects(access(office).save('documents',{}),/administrador/)
    }
    assert.deepEqual(Object.keys(tours).sort(),[...tourNames].sort())
    const html=render(h(HelpMenu,{section:'Documentación',saved:[{state:'paused',tour:'renew',step:2}]}))
    assert.match(html,/Retomar · paso 3/)
    assert.ok(html.indexOf('Actualizar una licencia')<html.indexOf('Cargar un chofer'))
    for(const name of topics){
      assert.ok(tours[name].length>=3)
      for(const index of tours[name].keys()){
        const markup=render(h(ExercisePanel,{name,index}))
        assert.match(markup,/data-guide="practice"/)
        assert.doesNotMatch(markup,/type="file"|href=|action=/)
      }
    }
    const form=new FormData()
    form.set('password',randomUUID())
    assert.throws(()=>validPassword(form))
    form.set('repeat',form.get('password'))
    assert.equal(validPassword(form),form.get('password'))
  }finally{await vite.close()}
})

test('Activar y recuperar solo después de consumir el código en el servidor',async()=>{
  const src=stripTypeScriptTypes(readFileSync('supabase/functions/nexo-activar/index.ts','utf8'))
  let handler,linked=null
  const person=randomUUID(), account=randomUUID(), secret=randomUUID(), code=randomUUID().replaceAll('-','')
  const calls=[]
  runInNewContext(src,{TextEncoder,Response,Deno:{env:{get:()=>''},serve:f=>handler=f},
    fetch:async(path,{body})=>{
      const input=JSON.parse(body)
      calls.push(path)
      if(path.endsWith('nexo_consume'))return input.code===code?Response.json(linked):new Response(null,{status:403})
      if(path.endsWith('nexo_bind'))return new Response(null,{status:204})
      assert.equal(input.password,secret)
      return Response.json({id:account,email:person+'@perfiles.invalid'})
    }})
  const send=body=>handler(new Request('https://example.invalid',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}))
  assert.equal((await send({})).status,400)
  assert.equal(calls.length,0)
  assert.equal((await send({person,password:secret,code:'a'.repeat(32)})).status,400)
  assert.equal(calls.length,1)
  for(const id of [null,account]){
    linked=id
    const response=await send({person,password:secret,code})
    assert.deepEqual(await response.json(),{ok:true})
    assert.equal(calls.at(-2),'/auth/v1/admin/users'+(id?'/'+id:''))
    assert.equal(calls.at(-1),'/rest/v1/rpc/nexo_bind')
  }
})
