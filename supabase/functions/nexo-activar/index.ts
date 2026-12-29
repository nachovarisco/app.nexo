// Función pública de activación. La autorización es un código efímero por perfil.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Cache-Control':'no-store',
}
async function backend(path:string, body:unknown, method='POST') {
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const response=await fetch(Deno.env.get('SUPABASE_URL')!+path,{
    method, headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify(body),redirect:'error'
  })
  if(!response.ok) throw Error('Acceso no disponible')
  const raw=await response.text()
  return raw ? JSON.parse(raw) : null
}
Deno.serve(async (req:Request)=>{
  if(req.method==='OPTIONS')return new Response(null,{headers})
  const fail=()=>Response.json({ok:false},{headers,status:400})
  try{
    if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')||
        Number(req.headers.get('content-length'))>2048)return fail()
    const {person,code,password}=await req.json()
    if(typeof person!=='string'||!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(person)||
       typeof code!=='string'||!/^[a-f0-9]{32}$/.test(code)||typeof password!=='string'||
       password.trim().length<12||new TextEncoder().encode(password).length>72)return fail()
    const account=await backend('/rest/v1/rpc/nexo_consume',{person,code})
    const email=person+'@perfiles.invalid'
    const record=account
      ? await backend('/auth/v1/admin/users/'+account,{email,password,email_confirm:true},'PUT')
      : await backend('/auth/v1/admin/users',{email,password,email_confirm:true})
    if(!record?.id||record.email!==email)return fail()
    await backend('/rest/v1/rpc/nexo_bind',{person,account:record.id})
    return Response.json({ok:true},{headers})
  }catch{return fail()}
})
