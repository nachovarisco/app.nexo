import {checkFile,formats,maxFile,maxTotal,type Attachment} from '../shared/domain.ts'

export async function validateFiles(newFiles:File[],kept:Attachment[]){
  if(newFiles.length+kept.length>12) throw Error('Máximo 12 adjuntos por versión.')
  if([...newFiles,...kept].reduce((n,f)=>n+f.size,0)>maxTotal) throw Error('Máximo 30 MB por versión.')
  for(const file of newFiles){
    if(file.size>maxFile) throw Error('Máximo 10 MB por archivo.')
    checkFile({id:'',name:file.name,mime:file.type,size:file.size},new Uint8Array(await file.arrayBuffer()))
  }
}
export function saveFile(blob:Blob,name:string){
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export function safeName(file:File,index:number){
  const ext=({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/pdf':'pdf'} as Record<string,string>)[file.type]
  if(!Object.hasOwn(formats,file.type)) throw Error('Formato sin identificar.')
  return String(index+1).padStart(2,'0')+'-'+file.name.replace(/\.[^.]*$/,'').replace(/[^\p{L}\d _-]/gu,'_').slice(0,80)+'.'+ext
}
// ZIP sin compresión para conservar cada original, sin dependencias adicionales.
const crcTable=Array.from({length:256},(_,i)=>{
  let value=i
  for(let j=0;j<8;j++) value=(value&1)?0xedb88320^(value>>>1):value>>>1
  return value
})
export function crc32(bytes:Uint8Array){
  let crc=-1
  for(const b of bytes) crc=(crc>>>8)^crcTable[(crc^b)&255]
  return (~crc)>>>0
}
function header(length:number,signature:number){
  const view=new DataView(new ArrayBuffer(length))
  view.setUint32(0,signature,true)
  return view
}
export function bundle(files:File[]){
  return zipEntries(files.map((file,i)=>({name:safeName(file,i),file})))
}
export async function zipEntries(files:{name:string;file:Blob}[]){
  const content:BlobPart[]=[],index:BlobPart[]=[]
  let offset=0,indexSize=0
  for(const {file,name:path} of files){
    if(!/^[\p{L}\d _./\[\]-]+$/u.test(path)||path.startsWith('/')||path.split('/').includes('..'))throw Error('Nombre de archivo inválido.')
    const name=new TextEncoder().encode(path)
    const crc=crc32(new Uint8Array(await file.arrayBuffer()))
    const local=header(30,0x04034b50), central=header(46,0x02014b50)
    local.setUint16(4,20,true);local.setUint16(6,0x800,true);local.setUint16(12,33,true)
    local.setUint32(14,crc,true);local.setUint32(18,file.size,true);local.setUint32(22,file.size,true)
    local.setUint16(26,name.length,true)
    central.setUint16(4,20,true)
    new Uint8Array(central.buffer).set(new Uint8Array(local.buffer,4),6)
    central.setUint32(42,offset,true)
    content.push(local.buffer,name,file);index.push(central.buffer,name)
    offset+=30+name.length+file.size;indexSize+=46+name.length
  }
  const end=header(22,0x06054b50)
  end.setUint16(8,files.length,true);end.setUint16(10,files.length,true)
  end.setUint32(12,indexSize,true);end.setUint32(16,offset,true)
  return new Blob([...content,...index,end.buffer],{type:'application/zip'})
}
