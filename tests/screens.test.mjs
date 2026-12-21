import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

test('ficha individual, equipo, archivos por titular y acceso de lectura',async()=>{
  const vite=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',configFile:false,oxc:{jsx:{runtime:'automatic'}},optimizeDeps:{noDiscovery:true}})
  try{
    const {StateContext}=await vite.ssrLoadModule('/src/controls.tsx')
    const {Profile,Directory}=await vite.ssrLoadModule('/src/Fleet.tsx')
    const {Documents}=await vite.ssrLoadModule('/src/Documents.tsx')
    const driver={id:'A',first_name:'TEST',last_name:'A',status:'available'}
    const tractor={id:'B',type:'tractor',plate:'TEST1',model:'Modelo Motriz'}
    const semi={id:'C',type:'trailer',plate:'TEST2',model:'Modelo Semi'}
    const data={drivers:[driver],vehicles:[tractor,semi],assignments:[{driver_id:'A',vehicle_id:'B',trailer_id:'C'}],
      documents:[driver,tractor,semi].map(o=>({id:o.id+'1',owner_type:o===driver?'driver':'vehicle',owner_id:o.id,document_type:'Otro',name:'Ficha-'+o.id,files:[]}))}
    const render=(element,admin=true)=>renderToStaticMarkup(h(StateContext.Provider,{value:{data,admin}},element))
    const fleet=render(h(Directory,{kind:'vehicle'}))
    const drivers=render(h(Directory,{kind:'driver'}))
    assert.match(drivers,/<ul aria-label="Choferes">/)
    assert.match(drivers,/Apellido A–Z/)
    assert.match(drivers,/A, TEST/)
    assert.match(drivers,/TEST1 · TEST2/)
    assert.equal((fleet.match(/class="fleet-slide"/g)||[]).length,4)
    assert.doesNotMatch(fleet,/class="directory-item"/)
    assert.match(fleet,/Ver todas las unidades/)
    assert.ok(fleet.indexOf('Tractores')<fleet.indexOf('Semis'))
    assert.match(fleet,/Acoplados/);assert.match(fleet,/Chasis/)
    assert.equal(render(h(Directory,{kind:'vehicle',hidden:true})),'')
    driver.status='pending'
    assert.match(render(h(Profile,{owner:driver})),/pendiente de confirmar/)
    driver.status='available'
    assert.match(fleet,/Pendientes de confirmar/)
    assert.match(fleet,/Importar Excel/)
    assert.match(render(h(Directory,{kind:'driver'})),/Importar Excel/)
    assert.doesNotMatch(render(h(Directory,{kind:'vehicle'}),false),/Importar Excel/)
    assert.match(fleet,/Sin modelo/);assert.match(fleet,/Sin año/)
    assert.match(render(h(Profile,{owner:driver})),/Reiniciá el servidor/)
    data.assignments[0].slot=1
    const html=render(h(Profile,{owner:driver}))
    assert.match(html,/Equipo completo/)
    assert.match(html,/Ver tarjeta/)
    const {ShareCard}=await vite.ssrLoadModule('/src/ShareCard.tsx')
    const preview=render(h(ShareCard,{members:[driver,tractor,semi],close:()=>{}}))
    assert.match(preview,/Descargar PNG/)
    assert.match(preview,/Copiar imagen/)
    assert.match(preview,/Modelo Semi/)
    assert.doesNotMatch(preview,/Ficha-[ABC]/)
    assert.match(html,/Modelo Motriz/);assert.match(html,/Modelo Semi/)
    assert.match(html,/Ficha-A/);assert.doesNotMatch(html,/Ficha-[BC]/)
    assert.match(html,/Cambiar equipo/);assert.match(html,/Renovar/)
    const unit=render(h(Profile,{owner:semi}),false)
    assert.match(unit,/Ficha-C/);assert.doesNotMatch(unit,/Ficha-[AB]|Renovar|Editar ficha|Cambiar equipo|Agregar documento/)
    assert.match(html,/Asignar segundo camión/)
    data.vehicles.push({id:'D',plate:'TEST3',type:'truck',model:'Modelo Dos'},{id:'E',plate:'TEST4',type:'drawbar'})
    data.assignments.push({slot:2,driver_id:'A',vehicle_id:'D',trailer_id:'E'})
    const two=render(h(Profile,{owner:driver}))
    assert.match(two,/Equipo 1 · Seleccionado/);assert.match(two,/Equipo 2/)
    assert.match(two,/TEST3/);assert.match(two,/TEST4/)
    assert.doesNotMatch(two,/Asignar segundo camión/)
    assert.doesNotMatch(render(h(Profile,{owner:driver}),false),/Cambiar equipo|Asignar segundo/)
    const list=render(h(Directory,{kind:'driver'}))
    assert.match(list,/TEST1 · TEST2/);assert.match(list,/TEST3 · TEST4/)
    const detail=render(h(Profile,{owner:data.vehicles[2]}))
    assert.doesNotMatch(detail,/TEST1|TEST2|Modelo Motriz/)
    const archive=render(h(Documents))
    for(const id of ['A','B','C']) assert.ok(archive.includes('Ficha-'+id))
  }finally{await vite.close()}
})
