import { createClient } from '@supabase/supabase-js'

const localOnly = import.meta.env.VITE_NEXO_TRANSFER === '1'
const url = localOnly ? '' : import.meta.env.VITE_SUPABASE_URL
const key = localOnly ? '' : import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const supabase = url && key ? createClient(url, key, {
  auth: {storage:typeof window==='undefined'?undefined:window.sessionStorage,detectSessionInUrl:typeof window!=='undefined' && /[#&]type=recovery(?:&|$)/.test(window.location.hash)}
}) : null

export async function verifyCloudConnection() {
  if (!supabase) throw new Error('Falta configurar la conexión a Supabase.')
  const response = await fetch(new URL('/auth/v1/settings', url), {
    headers: { apikey: key },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok || !(await response.json()).external) throw new Error('No se pudo verificar el servicio de acceso.')
}
