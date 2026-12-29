import {useState} from 'react'
import {categoryName,type Category} from '../shared/domain'
import {Dialog,SaveForm,useSpace} from './controls'

export function CategoryManager({close,choose}:{close:()=>void;choose?:(id:string)=>void}){
  const {data,save,refresh}=useSpace()
  const [revision,reset]=useState(0)
  const [editing,edit]=useState<Category>()
  return <Dialog title="Categorías de documentos" close={close}>
    <SaveForm key={editing?.id??revision} text={editing?'Guardar nombre':'Crear categoría'} submit={async form=>{
      const id=await save('categories',{name:categoryName(form.get('name')),id:editing?.id,previous:editing?.name})
      await refresh()
      if(choose&&!editing){choose(id);close()}
      else {edit(undefined);reset(x=>x+1)}
    }}>
      <label>{editing?'Editar categoría':'Nueva categoría'}
        <input required name="name" defaultValue={editing?.name} placeholder="Ej. Seguros" maxLength={60}/>
      </label>
      {editing&&<div className="line"><small>El nombre cambiará en todos los documentos que usan esta categoría.</small>
        <button type="button" className="text-button" onClick={()=>edit(undefined)}>Cancelar edición</button></div>}
    </SaveForm>
    <div className="category-list">
      {data.categories?.map(c=><div className="line" key={c.id}><b>{c.name}</b>
        <button className="text-button" onClick={()=>edit(c)}>Editar nombre</button>
      </div>)}
    </div>
  </Dialog>
}
