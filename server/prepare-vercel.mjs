// Solo la salida pública revisada. No vincular la carpeta de trabajo (contiene SQLite).
import {mkdtempSync,mkdirSync,readFileSync,copyFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const stage=mkdtempSync(join(tmpdir(),'nexo-static-'))
const site=join(stage,'gestion-nexo-personal')
mkdirSync(join(site,'assets'),{recursive:true})
const index=readFileSync('dist/index.html','utf8')
const assets=[...index.matchAll(/(?:src|href)="\/(assets\/[\w-]+\.(?:js|css))"/g)].map(m=>m[1])
if(!assets.some(a=>a.endsWith('.js'))||!assets.some(a=>a.endsWith('.css')))throw Error('Faltan recursos de la web.')
for(const name of ['index.html','manifest.webmanifest','sw.js',...assets]){
  copyFileSync(join('dist',name),join(site,name))
}
const headers=readFileSync('dist/_headers','utf8').trim().split(/\r?\n/).slice(1).map(line=>{
  const parts=line.trim().match(/^([\w-]+): (.+)$/)
  if(!parts)throw Error('Cabecera inválida.')
  return {key:parts[1],value:parts[2]}
})
if(!headers.some(h=>h.key==='Content-Security-Policy'))throw Error('Falta la política de contenido.')
const config={
  framework:null,buildCommand:null,installCommand:null,
  rewrites:[{source:'/oficina',destination:'/index.html'}],
  headers:[{source:'/(.*)',headers}]
}
writeFileSync(join(site,'vercel.json'),JSON.stringify(config,null,2))
console.log(site)
