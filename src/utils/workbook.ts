import {crc32} from '../attachments.ts'

export type Row={number:number;cells:string[]}
export type Sheet={name:string;rows:Row[];date1904?:boolean}
const maxColumns=128,maxRows=2500,maxCells=100000
export const invalidCell='\0'
const invalid='No se pudo leer el libro. Guardalo como Excel .xlsx sin contraseña o CSV.'
const large='La planilla supera el límite. Usá hasta 2.500 filas, 128 columnas y 100.000 celdas por hoja.'
function checkRow(rows:Row[],number:number,cells:string[]){
  if(cells.length>maxColumns)throw Error(large)
  if(!cells.some(Boolean))return
  if(rows.length>=maxRows+1)throw Error(large)
  rows.push({number,cells})
}

export function readCSV(text:string):Sheet{
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  const first=text.split('\n',1)[0]
  const sep=/^sep=([,;\t])$/i.exec(first)
  const counts=(s:string)=>first.split(s).length
  const delimiter=sep?.[1]??[';',',','\t'].sort((a,b)=>counts(b)-counts(a))[0]
  if(sep)text=text.slice(first.length+1)
  const rows:Row[]=[]
  let quoted=false,cells:string[]=[],value='',line=1,start=1,total=0
  if(text.includes('\0'))throw Error(invalid)
  for(let i=0;i<=text.length;i++){
    const c=text[i]??'\n'
    if(c==='\n')line++
    if(c==='"'&&quoted&&text[i+1]==='"'){value+='"';i++;continue}
    if(c==='"'&&(quoted||!value)){quoted=!quoted;continue}
    if(!quoted&&(c===delimiter||c==='\n')){
      cells.push(value.trim());value=''
      if(cells.length>maxColumns||++total>maxCells)throw Error(large)
      if(c==='\n'){checkRow(rows,start,cells);cells=[];start=line}
    }else value+=c
  }
  if(quoted)throw Error('Hay comillas sin cerrar en el CSV.')
  return {name:'CSV',rows}
}

// Solo las partes XML de datos. Se limitan el directorio, el tamaño real descomprimido y las celdas.
export function zipReader(buffer:ArrayBuffer){
  const view=new DataView(buffer),u16=(i:number)=>view.getUint16(i,true),u32=(i:number)=>view.getUint32(i,true)
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let end=view.byteLength-22
  while(end>=Math.max(0,view.byteLength-65557)&&u32(end)!==0x06054b50)end--
  if(end<0||u32(end)!==0x06054b50||end+22+u16(end+20)!==view.byteLength||u16(end+10)>1500)throw Error(invalid)
  const parts=new Map<string,number>()
  let pos=u32(end+16),remaining=24*1024*1024
  for(let i=0;i<u16(end+10);i++){
    if(pos+46>end||u32(pos)!==0x02014b50||u16(pos+8)&1)throw Error(invalid)
    const length=u16(pos+28)
    const name=decoder.decode(new Uint8Array(buffer,pos+46,length))
    if(parts.has(name)||/vbaProject\.bin$/i.test(name))throw Error(invalid)
    parts.set(name,pos)
    pos+=46+length+u16(pos+30)+u16(pos+32)
  }
  return async(path:string,optional=false)=>{
    const p=parts.get(path)
    if(p===undefined&&optional)return ''
    if(p===undefined)throw Error(invalid)
    const local=u32(p+42),method=u16(p+10),size=u32(p+24),length=u32(p+20)
    if(size>remaining||size>12*1024*1024)throw Error(large)
    remaining-=size
    if(u32(local)!==0x04034b50||![0,8].includes(method))throw Error(invalid)
    const start=local+30+u16(local+26)+u16(local+28)
    if(start+length>u32(end+16))throw Error(invalid)
    const input=new Uint8Array(buffer,start,length)
    let output:Uint8Array=input
    if(method===8){
      if(typeof DecompressionStream==='undefined')throw Error('Actualizá el navegador o guardá el archivo como CSV.')
      const stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
      output=new Uint8Array(size)
      let used=0
      while(true){
        const chunk=await stream.read()
        if(chunk.done)break
        if(used+chunk.value.length>size){await stream.cancel();throw Error(invalid)}
        output.set(chunk.value,used);used+=chunk.value.length
      }
      if(used!==size)throw Error(invalid)
    }
    if(output.length!==size||crc32(output)!==u32(p+16))throw Error(invalid)
    return decoder.decode(output)
  }
}
function xml(text:string){
  if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text))throw Error(invalid)
  const doc=new DOMParser().parseFromString(text,'application/xml')
  if(doc.querySelector('parsererror'))throw Error(invalid)
  return doc
}
const tags=(node:Document|Element,name:string)=>Array.from(node.getElementsByTagNameNS('*',name))
const rich=(node:Element)=>tags(node,'t').map(el=>el.textContent).join('').trim()
function rowsOf(doc:Document,strings:string[]){
  const rows:Row[]=[]
  let total=0
  for(const [i,row] of tags(doc,'row').entries()){
    const cells:string[]=[]
    if(['1','true'].includes(row.getAttribute('hidden')||''))continue
    const number=Number(row.getAttribute('r')||i+1)
    if(!Number.isSafeInteger(number)||number<1||number<=(rows.at(-1)?.number??0))throw Error(invalid)
    for(const c of tags(row,'c')){
      const ref=c.getAttribute('r')?.match(/^([A-Z]+)\d+$/)?.[1]
      const j=ref?[...ref].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0)-1:cells.length
      if(j>=maxColumns||++total>maxCells)throw Error(large)
      const t=c.getAttribute('t'),value=tags(c,'v')[0]?.textContent?.trim()||''
      if(cells[j]!==undefined)throw Error(invalid)
      const integer=(!t||t==='n')&&value&&Number.isSafeInteger(Number(value))
      const text=integer?String(Number(value)):value
      cells[j]=tags(c,'f').length||t==='e'?invalidCell:t==='inlineStr'?rich(c):
        t==='s'?(value&&strings[Number(value)])??invalidCell:text
    }
    checkRow(rows,number,cells)
  }
  return rows
}
export async function readWorkbook(file:File):Promise<Sheet[]>{
  if(!file.size||file.size>5*1024*1024)throw Error('Elegí una planilla de hasta 5 MB con datos.')
  if(!/\.(xlsx|csv)$/i.test(file.name))throw Error('Usá .xlsx o .csv. Si es .xls, abrilo en Excel y elegí Guardar como .xlsx.')
  const bytes=await file.arrayBuffer()
  if(/\.csv$/i.test(file.name)){
    const text=new TextDecoder().decode(bytes)
    return [readCSV(text.includes('\uFFFD')?new TextDecoder('windows-1252').decode(bytes):text)]
  }
  try{
    const read=zipReader(bytes)
    const book=xml(await read('xl/workbook.xml'))
    const date1904=['1','true'].includes(tags(book,'workbookPr')[0]?.getAttribute('date1904')||'')
    const rels=tags(xml(await read('xl/_rels/workbook.xml.rels')),'Relationship')
    const shared=await read('xl/sharedStrings.xml',true)
    const strings=shared?tags(xml(shared),'si').map(rich):[]
    const sheets:Sheet[]=[]
    for(const sheet of tags(book,'sheet')){
      if(['hidden','veryHidden'].includes(sheet.getAttribute('state')||''))continue
      const id=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value
      const rel=rels.find(r=>r.getAttribute('Id')===id&&r.getAttribute('Type')?.endsWith('/worksheet'))
      if(!rel||rel.getAttribute('TargetMode')==='External')continue
      const target=rel.getAttribute('Target')||''
      const path=target.startsWith('/')?target.slice(1):'xl/'+target
      if(!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path))throw Error(invalid)
      const rows=rowsOf(xml(await read(path)),strings)
      if(rows.length)sheets.push({name:sheet.getAttribute('name')||'Hoja',rows,date1904})
    }
    if(!sheets.length)throw Error('No hay hojas visibles con datos.')
    return sheets
  }catch(e){throw Error(e instanceof Error&&!(e instanceof TypeError||e instanceof RangeError||e instanceof DOMException)?e.message:invalid)}
}
