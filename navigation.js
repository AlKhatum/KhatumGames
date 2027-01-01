import {derive,decrypt} from './vault.js'
import {editorLink} from './editor-links.js?v=1b37f7fb4dd1'
import {pageEditor} from './home.js?v=1b784108eeb1'
const files=new Map([['/state','state'],['/session','session'],['/content','content'],['/theatre','theatre']])
const slot='KhatumGames:reader:v1', lifetime=30*60*1000
let reader=null,expiryTimer,reason=''
const identifier=id=>/^(gm|[1-9][0-9]{0,3})$/.test(id)
async function load(id){
 if(!identifier(id))throw Error('Выберите государство.')
 const res=await fetch('./cards/'+id+'.bin',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})
 if(!res.ok)throw Error('Не удалось загрузить карточку. Обновите страницу через минуту.')
 return new Uint8Array(await res.arrayBuffer())
}
function end(){
 reader=null
 try{sessionStorage.removeItem(slot)}catch{}
 clearTimeout(expiryTimer)
}
function leave(){
 end()
 document.body.replaceChildren()
 history.replaceState(null,'','./#home')
 location.reload()
}
function schedule(expires){
 clearTimeout(expiryTimer)
 expiryTimer=setTimeout(leave,Math.max(0,expires-Date.now()))
}
async function recover(){
 try{
  const saved=JSON.parse(sessionStorage.getItem(slot)||'null')
  if(!saved)return
  const {id,key,expires}=saved
  if(!identifier(id)||!Array.isArray(key)||key.length!==32||!Number.isFinite(expires)||expires<=Date.now()){end();return}
  reader=await decrypt(id,new Uint8Array(key),await load(id))
  schedule(expires)
 }catch{end();reason='Откройте карточку заново. Данные могли обновиться.'}
}
const ready=recover()
async function publicData(path){
 if(!files.has(path))throw Error('Нет такого раздела.')
 const res=await fetch('./public/'+files.get(path)+'.json',{cache:'no-cache'})
 if(!res.ok)throw Error('Не удалось загрузить данные сайта')
 return res.json()
}
export async function api(path,body){
 if(body!==undefined)throw Error('На GitHub Pages доступен только просмотр.')
 if(path==='/state'||path==='/session'){
  // The guest snapshot is independent of the encrypted reader packet.
  const [state]=await Promise.all([publicData(path),ready])
  if(!reader)return state
  const gm=reader.id==='gm'
  if(gm)state.editorLink=editorLink
  state.role=gm?'gm':'player'
  state.country=gm?null:reader.id
  if(path==='/state')Object.assign(state,{cards:reader.cards,forceUpdates:reader.forceUpdates})
  return state
 }
 await ready
 if(path.startsWith('/card-files/')){
  const id=path.slice('/card-files/'.length)
  if(!/^\d+$/.test(id)||!reader?.cards?.[id]||(reader.id!=='gm'&&reader.id!==id))throw Error('Доступно только владельцу и ГМу.')
  const record=reader.cardFiles?.[id]||{owner:id,items:[]}
  if(record.owner!==id)throw Error('Не удалось открыть приложение.')
  return record
 }
 if(path.startsWith('/forces/')){
  const id=path.slice(8)
  if(!/^\d+$/.test(id)||!reader?.forces[id])throw Error('Доступно только владельцу и ГМу.')
  return reader.forces[id]
 }
 if(path==='/theatre'&&reader)return reader.theatre
 return publicData(path)
}
export function connectNavigation({people,state,notify}){
 const el=id=>document.getElementById(id)
 if(state.editorLink&&location.pathname.endsWith('/KhatumGames/atlas.html'))window.addEventListener('routechange',()=>{
  const here=el('currentEdit')
  if(here)here.innerHTML=pageEditor(state)
 })
 const modal=el('welcome'), country=el('plCountry'), message=el('authMessage')
 const roster=[...new Map(people.map(c=>[c.id,c])).values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'))
 country.replaceChildren(...roster.map(c=>new Option(c.name,c.id)))
 let role='player',attempt=0
 function clear(){attempt++;el('gmPass').value='';el('plPass').value='';message.textContent='';for(const btn of modal.querySelectorAll('[type="submit"]'))btn.disabled=false}
 function preview(){
  const target=roster.find(c=>c.id===country.value)
  el('viewCountry').href='/KhatumGames/atlas.html#wiki/lore/states/'+encodeURIComponent(target?.article||'')
  el('viewCountry').hidden=!target?.article
 }
 country.onchange=()=>{clear();preview()}
 modal.addEventListener('input',()=>{message.textContent=''})
 modal.addEventListener('close',clear)
 function select(kind){
  clear()
  role=kind==='gm'?'gm':'player'
  el('playerLogin').hidden=role==='gm'
  el('gmLogin').hidden=role!=='gm'
  for(const button of modal.querySelectorAll('[data-role]'))button.setAttribute('aria-pressed',String(button.dataset.role===role))
  preview()
  if(!modal.open)modal.showModal()
  el(role==='player'?'plCountry':'gmPass').focus()
 }
 modal.addEventListener('submit',async e=>{
  e.preventDefault()
  const gm=e.target.id==='gmLogin'
  if(gm!==(role==='gm'))return
  const id=gm?'gm':country.value,input=el(gm?'gmPass':'plPass'),ticket=++attempt
  const btn=e.target.querySelector('button[type="submit"]')
  const password=input.value
  input.value=''
  btn.disabled=true;message.textContent='Открываем карточку…'
  try{
   if(!window.isSecureContext||!crypto.subtle||typeof DecompressionStream==='undefined')throw Error('Нужен современный браузер с HTTPS.')
   const bytes=await load(id)
   const key=await derive(password,bytes.slice(0,16))
   try{await decrypt(id,key,bytes)}catch{throw Error(gm?'Неверный пароль ГМа.':'Проверьте выбранное государство и его пароль.')}
   if(ticket!==attempt||!modal.open)return
   try{sessionStorage.setItem(slot,JSON.stringify({id,key:[...key],expires:Date.now()+lifetime}))}catch{throw Error('Разрешите хранение данных вкладки, чтобы открыть карточку.')}
   key.fill(0)
   const hash=gm?'#card/8':'#card'
   if(gm&&location.hash.startsWith('#map'))location.reload()
   else if(location.pathname.endsWith('atlas.html'))location.replace('./'+hash)
   else {history.replaceState(null,'',hash);location.reload()}
  }catch(err){
   if(ticket===attempt){message.textContent=err.message;btn.disabled=false;input.focus()}
  }
 })
 document.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button)return
  if(button.dataset.login||button.dataset.role)select(button.dataset.login||button.dataset.role)
  if(['guest','dialogClose'].includes(button.id))modal.close()
  if(button.id==='leave')leave()
 })
 const login=/^#login\/(player|gm)(?:\/(\d+))?$/.exec(location.hash)
 if(login&&state.role==='guest'){
  history.replaceState(null,'','#home')
  if(roster.some(c=>c.id===login[2]))country.value=login[2]
  select(login[1])
 }else if(reason&&notify)notify(reason)
 const toggle=el('menuToggle'),shade=el('shade')
 function menu(show){
  document.body.classList.toggle('show-menu',show)
  toggle.setAttribute('aria-expanded',String(show))
  shade.hidden=!show
 }
 toggle.onclick=()=>menu(shade.hidden)
 shade.onclick=()=>menu(false)
 el('rail').addEventListener('click',()=>menu(false))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
 return menu
}
