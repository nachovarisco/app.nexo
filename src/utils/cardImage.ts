import logo from '../nexo-logo.png?inline'
import type {Block} from './card'

let promise:Promise<HTMLImageElement>|undefined
function loadLogo(){
  return promise??=new Promise<HTMLImageElement>((resolve,reject)=>{
    const img=new Image()
    img.onload=()=>resolve(img)
    img.onerror=()=>{promise=undefined;reject(Error('No se pudo cargar el logo.'))}
    img.src=logo
  })
}
export async function renderCard(blocks:Block[]){
  const img=await loadLogo()
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('Este navegador no admite la vista previa.')
  const forest='#203e32',red='#cb503f',ink='#1f3129'
  const setFont=(size:number,bold=false)=>{ctx.font=(bold?'700 ':'400 ')+size+'px "Segoe UI", Arial, sans-serif'}
  const wrap=(s:string,width:number)=>{
    const lines:string[]=[]
    let line=''
    for(const word of s.split(/\s+/)){
      if(line&&ctx.measureText(line+' '+word).width>width){lines.push(line);line=''}
      if(line)line+=' '
      for(const ch of word){
        if(ctx.measureText(line+ch).width>width){lines.push(line);line=''}
        line+=ch
      }
    }
    return [...lines,line]
  }
  const sections=blocks.map(block=>{
    const dest=block.title==='Destino'
    const rows=block.rows.map(row=>{
      const size=dest?29:row.name==='Patente'?28:23
      setFont(size,true)
      const lines=wrap(row.value,dest?620:397)
      return {...row,size,lines,height:lines.length*(size+7)+16}
    })
    return {title:block.title,dest,rows,height:rows.reduce((n,r)=>n+r.height,78)}
  })
  const height=158+sections.reduce((n,b)=>n+b.height+14,0)
  const scale=Math.min(2,8000/height)
  canvas.width=Math.round(720*scale);canvas.height=Math.round(height*scale)
  ctx.scale(scale,scale)
  const rect=(x:number,y:number,w:number,h:number,color:string,r=0)=>{
    ctx.fillStyle=color
    if(!r){ctx.fillRect(x,y,w,h);return}
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
  }
  function text(s:string,x:number,y:number,size:number,color:string,bold=false){
    setFont(size,bold);ctx!.fillStyle=color;ctx!.textBaseline='middle';ctx!.fillText(s,x,y)
  }
  rect(0,0,721,height+1,'#eef2ea')
  rect(0,0,720,127,'white')
  rect(0,0,720,9,forest);rect(302,0,116,9,red)
  ctx.drawImage(img,193,25,334,334*img.height/img.width)
  let top=147
  for(const b of sections){
    rect(24,top,672,b.height,b.dest?forest:'#ffffff',18)
    rect(48,top+20,6,24,b.dest?'#ff9986':red,3)
    text(b.title.toLocaleUpperCase('es-AR'),68,top+33,20,b.dest?'#d7e7d0':'#496a44',true)
    let y=top+59
    for(const row of b.rows){
      if(!b.dest){
        rect(48,y,624,1,'#e2e9df')
        text(row.name,48,y+row.height/2,21,'#53665c')
      }
      row.lines.forEach((line,i)=>text(line,b.dest?48:272,y+8+(row.size+7)*(i+.5),row.size,b.dest?'#fff':row.name==='Patente'?forest:ink,true))
      y+=row.height
    }
    top+=b.height+14
  }
  return new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('No se pudo generar la imagen.')),'image/png'))
}
