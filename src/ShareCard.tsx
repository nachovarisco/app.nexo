import {useEffect,useMemo,useState} from 'react'
import {Dialog,message} from './controls'
import {saveFile} from './attachments'
import {cardData,cardText,selectedBlocks,type Block} from './utils/card'
import {renderCard} from './utils/cardImage'
import type {PersonOrUnit} from '../shared/domain'

type Preview={key:string;file:File;url:string}
function usePreview(blocks:Block[]){
  const key=JSON.stringify(blocks)
  const [image,setImage]=useState<Preview>()
  const [error,report]=useState('')
  useEffect(()=>{
    let live=true
    report('')
    if(!blocks.length){setImage(undefined);return}
    // Agrupar pulsaciones rápidas sin desmontar la vista previa.
    const timer=window.setTimeout(()=>renderCard(blocks).then(blob=>{
      if(!live)return
      const url=URL.createObjectURL(blob)
      setImage({key,url,file:new File([blob],'Ficha-Nexo.png',{type:'image/png'})})
    }).catch(e=>{if(live)report(message(e))}),80)
    return ()=>{live=false;window.clearTimeout(timer)}
  },[key])
  useEffect(()=>()=>{if(image)URL.revokeObjectURL(image.url)},[image])
  return {preview:image,image:image?.key===key?image:undefined,error,pending:!!blocks.length&&image?.key!==key&&!error}
}

export function ShareCard({members,close}:{members:PersonOrUnit[];close:()=>void}){
  const blocks=useMemo(()=>cardData(members),[members])
  const [hidden,setHidden]=useState(()=>new Set(blocks.flatMap((b,i)=>b.rows.filter(f=>f.private).map(f=>i+f.name))))
  const [destination,setDestination]=useState(''),[notice,show]=useState('')
  const visible=selectedBlocks(blocks,hidden,destination)
  const {image,preview,error,pending}=usePreview(visible)
  const text=cardText(visible)
  const [supportsFiles]=useState(()=>typeof navigator!=='undefined'&&!!navigator.canShare?.({files:[new File([''],'Ficha-Nexo.png',{type:'image/png'})]}))
  async function copy(){
    if(!image)return
    try{
      await navigator.clipboard.write([new ClipboardItem({'image/png':image.file})])
      show('Imagen copiada. Podés pegarla en el chat.')
    }catch{show('El navegador bloqueó la copia. Descargá el PNG para adjuntarlo.')}
  }
  return <Dialog wide title="Tarjeta del equipo" close={close}>
    <div className="card-studio">
      <div className="card-sheet" aria-busy={pending}>
        {preview&&!error&&text?<img alt={image?text:"Actualizando imagen"} src={preview.url}/>:<p>{error||(pending?'Actualizando imagen…':'Elegí al menos un dato para la tarjeta.')}</p>}
      </div>
      <section className="card-tools">
        <p>Revisá la imagen antes de enviarla. Solo incluye los datos seleccionados.</p>
        <label>Destino opcional<input maxLength={120} value={destination} placeholder="Localidad o lugar de entrega" onChange={e=>{setDestination(e.target.value);show('')}}/></label>
        <small>El destino se usa solo en esta tarjeta.</small>
        <div className="card-buttons">
          <button className="primary-button" disabled={!image} onClick={copy}>Copiar imagen</button>
          <button className="secondary-button" disabled={!image} onClick={()=>image&&saveFile(image.file,image.file.name)}>Descargar PNG</button>
          {supportsFiles&&<button className="secondary-button" disabled={!image} onClick={async()=>{
            if(!image)return
            try{await navigator.share({files:[image.file]})}
            catch(e){if(!(e instanceof Error&&e.name==='AbortError'))show('No se pudo compartir. Descargá la imagen.')}
          }}>Compartir imagen</button>}
          <button className="text-button" disabled={!text} onClick={async()=>{
            try{await navigator.clipboard.writeText(text);show('Texto copiado.')}catch{show('Seleccioná el texto debajo de los campos.')}
          }}>Copiar texto</button>
        </div>
        <div role="status">{notice}</div>
        <h3>Datos de la tarjeta</h3>
        {blocks.map((b,i)=><details key={i} open={i===0}>
          <summary>{b.title} · {b.rows.filter(f=>!hidden.has(i+f.name)).length} de {b.rows.length}</summary>
          {b.rows.map(f=><label className="check" key={f.name}>
            <input type="checkbox" checked={!hidden.has(i+f.name)} onChange={e=>{
              const next=new Set(hidden)
              if(e.target.checked)next.delete(i+f.name)
              else next.add(i+f.name)
              setHidden(next);show('')
            }}/>{f.name}</label>)}
        </details>)}
        <details><summary>Ver texto para copiar</summary><textarea aria-label="Datos de la tarjeta" readOnly rows={8} value={text}/>
          {typeof navigator!=='undefined'&&navigator.share&&<button className="text-button" disabled={!text} onClick={()=>navigator.share({text}).catch(()=>show('No se compartió el texto.'))}>Compartir texto</button>}</details>
      </section>
    </div>
  </Dialog>
}
