import {test} from 'node:test'
import assert from 'node:assert/strict'
import {directoryGroups} from '../src/utils/directory.ts'

const ids=group=>group.items.map(item=>item.id)
test('choferes por apellido y nombre con orden español, búsqueda y filtros',()=>{
  const drivers=[
    {id:1,last_name:'Ñandú',first_name:'Ada',status:'inactive'},
    {id:2,last_name:'Nube',first_name:'Bea',status:'pending'},
    {id:3,last_name:'Árbol',first_name:'Zeta',dni:'00000001'},
    {id:4,last_name:'Arbol',first_name:'Cero'}
  ]
  const data={drivers,assignments:[{driver_id:3},{driver_id:4,ended_at:'2026-01-01'}]}
  const result=(q='',filter='',alternate=false)=>ids(directoryGroups(data,'driver',q,filter,alternate)[0])
  assert.deepEqual(result(),[4,3,2,1])
  assert.deepEqual(result('','',true),[1,2,4,3])
  assert.deepEqual(result('arbol, zeta'),[3])
  assert.deepEqual(result('zeta árbol'),[3])
  assert.deepEqual(result('00.000.001'),[3])
  assert.deepEqual(result('','pending'),[2])
  assert.deepEqual(result('','inactive'),[1])
  assert.deepEqual(result('','free'),[4,2,1])
  assert.deepEqual(drivers.map(d=>d.id),[1,2,3,4])
})

test('flota por tipo y patente o marca, con internos, filtros y otros',()=>{
  const vehicles=[
    {id:1,type:'tractor',plate:'TEST10',brand:'Álamo',model:'Estrella',year:'2020'},
    {id:2,type:'other',plate:'OTRO'},
    {id:3,type:'drawbar',plate:'ACOPLADO'},
    {id:4,type:'truck',plate:'CHASIS'},
    {id:5,type:'tractor',plate:'TEST2',brand:'Zeta',model:null,status:'pending'},
    {id:6,type:'trailer',plate:'SEMI'},
    {id:7,type:'tractor',plate:null,internal_number:'ZZ3'}
  ]
  const data={vehicles,assignments:[{vehicle_id:1,trailer_id:6}]}
  const groups=(q='',filter='',alternate=false)=>directoryGroups(data,'vehicle',q,filter,alternate)
  const result=(...args)=>groups(...args).flatMap(ids)
  assert.deepEqual(groups().map(g=>g.title),['Semis','Tractores','Chasis','Acoplados','Otros'])
  assert.deepEqual(groups().map(ids),[[6],[5,1,7],[4],[3],[2]])
  assert.deepEqual(result('','',true),[6,1,5,7,4,3,2])
  assert.deepEqual(result('test 10'),[1])
  assert.deepEqual(result('camion rigido'),[4])
  assert.deepEqual(result('zz-3'),[7])
  assert.deepEqual(result('tractor','missingModel'),[5,7])
  assert.deepEqual(result('tractor','missingYear'),[5,7])
  assert.deepEqual(result('','pending'),[5])
  assert.deepEqual(result('','free'),[5,7,4,3,2])
  assert.deepEqual(result('sin coincidencias'),[])
  assert.deepEqual(vehicles.map(v=>v.id),[1,2,3,4,5,6,7])
})
