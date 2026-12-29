import {esc} from './shared.js'

// Only link to the editor. Credentials, decryption keys and card contents stay in this tab.
export function editorLink({hash=globalThis.location?.hash||'#home',edit,label='Редактировать на ПК ↗',unit}={}){
 const route=hash.slice(1).split('/')[0]
 const atlas=['map','wiki','gallery','about'].includes(route)
 if(!/^#(?:home|gm|card|forces|wall|news|hotspots|states|economy|map|wiki|gallery|about)(?:\/[^?#\s]*)?$/.test(hash))return ''
 const target=new URL('http://127.0.0.1:4317/')
 if(atlas)target.pathname='atlas.html'
 target.hash=hash
 target.searchParams.set('edit',edit||(route==='map'?'map':atlas||route==='home'?'page':'panel'))
 if(unit!=null&&String(unit).length<=120)target.searchParams.set('unit',String(unit))
 if(route==='map'&&!['paint','objects'].includes(edit)){
  const search=new URLSearchParams(globalThis.location?.search)
  for(const key of ['satellite','fleet','conflict']){
   const value=search.get(key)
   if(value&&/^[\w-]{1,80}$/.test(value))target.searchParams.set(key,value)
  }
 }
 return `<a class="gm-edit-link" href="${esc(target.href)}" target="_blank" rel="noopener noreferrer" title="Открыть в редакторе ГМа на этом компьютере">${esc(label)}</a>`
}
