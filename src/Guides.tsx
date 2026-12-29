import {useState} from 'react'
import type {TourName} from '../shared/domain'

type Exercise=[label:string,explain:string,options?:string[]]
type Topic={title:string;section:string;why:string;steps:Exercise[]}
export const guides={
  addDriver:{title:'Cargar un chofer',section:'Choferes',why:'La ficha reúne datos, equipos y documentos de una persona. Creala una sola vez, cuando se suma al equipo.',steps:[
    ['Buscar ficha','En Choferes, buscá primero por apellido o DNI. Si aparece, abrí esa ficha. Revisá también los inactivos.'],
    ['+ Nuevo chofer','Si no hay coincidencias, tocá + Nuevo chofer arriba del listado.'],
    ['Apellido','Completá nombre y apellido como figuran en el DNI. Para practicar, escribí Ejemplo. Los demás datos se pueden agregar después.',['Ejemplo']],
    ['Guardar','Revisá los datos y guardá. Abrí la ficha para asignar un camión o cargar la licencia.']]},
  addVehicle:{title:'Registrar un vehículo',section:'Flota',why:'La ficha de la unidad reúne sus documentos y services. Usala al incorporar una unidad.',steps:[
    ['Ver todas las unidades','Entrá a Flota y buscá la patente entre todas las unidades para evitar duplicarla.'],
    ['+ Nueva unidad','Si todavía no figura, elegí + Nueva unidad junto al listado.'],
    ['Tipo de unidad','Elegí el tipo que indica el título. Practicá seleccionando Tractor.',['Tractor','Semi','Chasis','Acoplado']],
    ['Patente','Copiá la patente del título. Probá con DEMO1. En Información técnica y titular podés completar el resto.',['DEMO1']],
    ['Guardar','Controlá patente y tipo. Guardá y buscá la ficha para vincularla al chofer.']]},
  addDocument:{title:'Agregar documentación',section:'Documentación',why:'Guardá un comprobante en la ficha de su titular para encontrarlo y recibir avisos. Si ya existe, revisá si corresponde renovarlo.',steps:[
    ['+ Agregar documento','En Documentación, tocá + Agregar documento. También podés hacerlo desde la ficha correspondiente.'],
    ['Ejemplo, Chofer','Buscá al titular y comprobá el nombre o la patente antes de elegirlo. Probá con el chofer de ejemplo.'],
    ['Tipo de documento','Elegí qué vas a guardar. Para practicar seleccioná DNI.',['DNI','Licencia de conducir','Otro']],
    ['Vencimiento','Copiá la fecha del original. Usá Sin vencimiento solo si corresponde. Probá una fecha de ejemplo.',['31/12/2030']],
    ['Adjuntar original','Elegí un PDF o una foto legible. Sumá frente y dorso si corresponde. En esta práctica no se abre ningún archivo real.'],
    ['Guardar documento','Revisá el titular, la fecha y los adjuntos. Al guardar, buscá Detalles y archivos para verificarlo.']]},
  renew:{title:'Actualizar una licencia',section:'Documentación',why:'Cuando llega una licencia nueva, renová la anterior para conservar su historial y actualizar los avisos.',steps:[
    ['Licencia de conducir','Buscá al chofer en Documentación. Revisá la licencia actual en Detalles y archivos.'],
    ['Renovar','Tocá Renovar en la licencia que vas a reemplazar. Así quedan vinculadas las dos versiones.'],
    ['Vencimiento','Revisá el número y copiá emisión y vencimiento del nuevo carnet. Practicá con la fecha indicada.',['15/06/2030']],
    ['Adjuntar original','Adjuntá las caras del nuevo carnet. Si todavía no las tenés, indicá que el archivo queda pendiente.'],
    ['Guardar renovación','Guardá y revisá el vencimiento actualizado. En Versiones anteriores queda la licencia vieja.']]},
  company:{title:'Cargar ART o cláusula de no repetición',section:'Documentación',why:'Usá la ficha de empresa para coberturas generales. Así evitás repetir un mismo archivo en cada chofer.',steps:[
    ['+ Agregar documento','En Documentación, iniciá una carga. Si vas a reemplazar la misma cobertura, buscala y elegí Renovar.'],
    ['Empresa','Elegí Empresa como titular cuando la cobertura es general. Si es individual, buscá al chofer indicado.'],
    ['Tipo de documento','Seleccioná la clase de constancia que recibiste. Para practicar elegí Cláusula de no repetición.',['Cláusula de no repetición','ART','Póliza de seguro']],
    ['Nombre','Indicá el cliente o destino en el nombre para distinguir cláusulas. Practicá con Cliente de ejemplo.',['Cliente de ejemplo']],
    ['Guardar documento','Verificá la vigencia, adjuntá el original y guardá. Filtrá por Empresa para volver a encontrarlo.']]},
  filters:{title:'Buscar con filtros',section:'Documentación',why:'Los filtros reducen la lista sin modificar documentos. Usalos para localizar un vencimiento o revisar un titular.',steps:[
    ['Vencidos','En Documentación, elegí Vencidos para ver solo los documentos que ya vencieron.'],
    ['Tipo, categoría y fecha de vencimiento','Desplegá más filtros para acotar la búsqueda. Podés combinar un tipo y un rango de fechas.'],
    ['Tipo','Elegí ART para revisar solo esas constancias. Si faltan resultados, verificá qué filtros siguen activos.',['ART','DNI','Licencia']],
    ['Limpiar filtros','Tocá Limpiar filtros para recuperar la lista completa.']]},
  card:{title:'Compartir una tarjeta',section:'Choferes',why:'La tarjeta resume un equipo para enviarlo sin adjuntar los documentos originales. Compartí solo lo necesario.',steps:[
    ['Equipo 2','Abrí la ficha del chofer. Si tiene varios equipos, elegí el del viaje. Practicá con el segundo.'],
    ['Ver tarjeta','Elegí Ver tarjeta y revisá la vista previa antes de compartir.'],
    ['Datos de la tarjeta','Marcá únicamente los datos autorizados. Probá seleccionando Patente.',['Patente','Nombre','Destino']],
    ['Descargar PNG','Revisá la imagen y el destinatario. Usá Compartir imagen si aparece o descargá el PNG para adjuntarlo. La práctica no envía nada.']]},
  correct:{title:'Corregir una ficha o documento',section:'Flota',why:'Usá la edición para corregir errores de carga cuando el original sigue siendo el mismo.',steps:[
    ['Editar ficha','Buscá el chofer o la unidad, abrí la ficha y tocá Editar ficha. Corregí el dato y guardá.'],
    ['Editar','Si el error está en un documento, buscalo en Documentación y tocá Editar en ese registro.'],
    ['Vencimiento','Compará el dato con el original. Practicá corrigiendo la fecha con la que ves debajo.',['17/08/2030']],
    ['Guardar documento','Guardá y abrí Detalles y archivos para verificar la corrección. Un nuevo original con otra vigencia se carga con Renovar.']]},
  remove:{title:'Archivar o recuperar un registro',section:'Documentación',why:'Si alguien deja la empresa, usá Archivar chofer en su ficha y Reactivar chofer si vuelve. Para retirar un documento equivocado seguí estos pasos.',steps:[
    ['Eliminar documento','Desde Documentación ubicá al titular y verificá el original antes de tocar Eliminar documento.'],
    ['Eliminar','Leé el aviso. Si quitás solo la última versión, vuelve la anterior cuando existe. Confirmá solo si corresponde.'],
    ['Papelera','En la oficina, el administrador principal puede abrir Configuración y luego Papelera.'],
    ['Recuperar','Verificá el titular y la fecha. Recuperá primero la versión más antigua. Si ya hay otra vigente, revisá el historial.']]}
} satisfies Partial<Record<TourName,Topic>>
export type TopicName=keyof typeof guides
export const topics=Object.keys(guides) as TopicName[]
export function ExercisePanel({name,index}:{name:TopicName;index:number}){
  const topic:Topic=guides[name]
  const [label,,opts]=topic.steps[index]
  const [value,set]=useState('')
  const done=opts?value.toLowerCase().trim()===opts[0].toLowerCase():!!value
  return <section className="panel exercise" data-guide="practice">
    {opts?<label>{label}{opts.length>1?<select value={value} onChange={e=>set(e.target.value)}>
      <option value="">Elegí una opción</option>{[...opts].sort().map(v=><option key={v}>{v}</option>)}</select>:
      <input autoComplete="off" value={value} onChange={e=>set(e.target.value)} placeholder={opts[0]}/>}</label>:
      <button className="primary-button" onClick={()=>set('ok')}>{label}</button>}
    <p role="status">{done?'¡Bien! Cuando quieras, avanzá con el botón de arriba.':opts?'Probá con «'+opts[0]+'».':'Tocá el botón para practicar.'}</p>
  </section>
}
