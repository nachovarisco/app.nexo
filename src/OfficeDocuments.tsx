import {useState} from 'react'
import {access,local,officeDocument} from './utils/office'
import {importArchive} from './utils/archive'
import {useSpace,SaveForm} from './controls'
import {supabase} from './utils/supabase'

export function ImportArchive(){
  const {office,admin,refresh,load,file,save}=useSpace()
  const [result,set]=useState('')
  if(!office || office.role!=='admin' || !admin || !['localhost','127.0.0.1'].includes(location.hostname)) return null
  const o=office
  async function copy(){
    set('Comprobando la empresa…')
    const session=await (await local('session')).json()
    if(session.company?.id!==o.company)throw Error('Abrí primero la sesión local de esta misma empresa.')
    const pc=access(null)
    try{
      const summary=await importArchive(session.company.id,await pc.load(),pc.file,{
        ...o,load,readFile:file,createCategory:name=>save('categories',{name}),
        async linkLegacy(id,previous){
          const {error}=await supabase!.rpc('nexo_link_legacy',{company:o.company,document_id:id,prior_id:previous})
          if(error)throw Error('No se pudo recuperar el historial de un documento previo.')
        },
        async createOwner(table,values){
          const {error}=await supabase!.from(table).insert(values)
          if(error)throw Error('No se pudo vincular la ficha. Revisá el DNI, la patente o el interno.')
        },
        async saveFile(f,original){
          // La misma ruta permite reanudar. Antes de asociar el adjunto se verifica su contenido.
          const {error}=await supabase!.storage.from('nexo-documentos').upload(o.company+'/'+f.id,original,
            {contentType:f.mime,upsert:false})
          if(error&&error.status!==409&&String(error.statusCode)!=='409'&&
            !('code' in error&&['Duplicate','ResourceAlreadyExists','KeyAlreadyExists'].includes(String(error.code))))
            throw Error('No se pudo subir el archivo privado.')
        },
        async createDocument(fields,id){await officeDocument(o,fields,[],id)}
      },set)
      set('Verificación completa · '+summary.owners+' fichas · '+summary.documents+' versiones · '+summary.files+' archivos · '+summary.added+' versiones nuevas.')
    }catch(error){
      set('Carga detenida. Podés reanudar sin borrar originales.')
      throw error
    }finally{await refresh()}
  }
  return <details><summary>Importar documentos de esta PC</summary>
    <p>Se copiarán las fichas, sus documentos y los archivos privados. Se verificará cada archivo. Se conservan los registros existentes y las asignaciones quedan en esta PC.</p>
    <SaveForm submit={copy} text="Copiar a oficina"><label className="check"><input required type="checkbox"/>Confirmo el envío de las fichas y archivos a {o.name}</label></SaveForm>
    <p role="status">{result}</p>
  </details>
}
