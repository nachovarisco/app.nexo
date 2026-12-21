import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const origin=new URL(process.env.VITE_SUPABASE_URL).origin
const key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY
if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(origin)||!key?.startsWith('sb_publishable_'))
  throw Error('Revisá la URL y la clave pública de Supabase.')
const files=readdirSync('dist',{recursive:true,withFileTypes:true})
let connected=false
for(const file of files){
  const path=join(file.parentPath,file.name).replaceAll('\\','/')
  if(file.isDirectory()&&path==='dist/assets')continue
  if(!file.isFile()||!/^dist\/(index\.html|manifest\.webmanifest|sw\.js|assets\/[\w-]+\.(css|js))$/.test(path))
    throw Error('Hay archivos inesperados en la salida web.')
  const text=readFileSync(path,'utf8')
  if(/sb_secret_[a-z0-9_-]+|-----BEGIN [^-\n]*PRIVATE KEY|SUPABASE_SERVICE_ROLE_KEY|data:image\/jpeg;base64,/i.test(text))
    throw Error('Salida no apta para publicación.')
  if(text.includes(origin)&&text.includes(key))connected=true
}
if(!connected)throw Error('Falta configurar la oficina en la compilación.')
const policy=[
  "default-src 'self'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'self'",
  "script-src 'self'", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob:", "frame-src blob:",
  "object-src 'none'", "connect-src 'self' "+origin
].join('; ')
writeFileSync('dist/_headers',[
  '/*','  X-Content-Type-Options: nosniff','  X-Frame-Options: DENY',
  '  Referrer-Policy: no-referrer','  X-Robots-Tag: noindex, nofollow',
  '  Cache-Control: no-store','  Content-Security-Policy: '+policy,''
].join('\n'))
writeFileSync('dist/_redirects','/oficina /index.html 200\n')
console.log('Paquete de oficina generado en dist.')
