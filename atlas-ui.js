
import {earthOrbits} from './earth-orbits.js?v=f925380c7d6a'
import {conflictLayer} from './theatre-ui.js?v=fcb3e7cbbafa'
import {publisher} from './publisher.js?v=436bcfa3940c'
import {sidebar} from './home.js?v=9c22978daa21'
import {api,connectNavigation} from './navigation.js?v=41d0a914a1c7'

const el=id=>document.getElementById(id)
const top=document.createElement('div')
top.className='library-tools'
top.append(el('wsearch'))
el('wikiLayout').prepend(top)
el('wikiQ').setAttribute('placeholder','Поиск по вики')
el('wikiQ').setAttribute('aria-label','Поиск по вики')
const hero=(title,desc,kind='')=>`<div class="library-hero ${kind}"><h1>${title}</h1><p>${desc}</p></div>`
const tile=(href,title,description,kind)=>`<a href="#${href}" class="library-card ${kind}"><b>${title} <span>↗</span></b><small>${description}</small></a>`
el('wikiGuide').innerHTML=hero('Вики','Справочник по миру Beyond Earth и правилам игры.')+
 `<div class="library-grid">
 ${tile('wiki/lore','Лор мира','История, государства и объединения','past')}
 ${tile('wiki/mech/intro','Механики','От первого поста до решения ГМа','rules')}
 ${tile('wiki/events','События','Новости и итоги кварталов','chronicles')}
 </div>`
el('loreHome').insertAdjacentHTML('afterbegin',hero('Лор мира','Государства, народы и события после Великого Потопа.','past'))
el('wikiEvents').insertAdjacentHTML('afterbegin',hero('События','Новости мира и итоги кварталов от лица ГМа.','chronicles'))
el('wikiMech').insertAdjacentHTML('afterbegin',`<nav class="rule-tabs" aria-label="Механики">${window.KGMechanics.pages.map(({id,title})=>`<a href="#wiki/mech/${id}">${title}</a>`).join('')}</nav>`)
function viewArtwork(event){
 const item=event.target.closest('.gal-item')
 if(!item||event.type==='keydown'&&!['Enter',' '].includes(event.key))return
 event.preventDefault()
 item.querySelector('img').click()
}
el('galGrid').addEventListener('keydown',viewArtwork)
el('galGrid').addEventListener('click',event=>{
 if(!event.target.matches('img'))viewArtwork(event)
})
const [state,people]=await Promise.all([api('/session'),fetch('/KhatumGames/countries.json').then(r=>r.json())])
conflictLayer(state,api)
earthOrbits()
const closeMenu=connectNavigation({people,state,notify:msg=>window.KG.toast(msg)})
const rail=el('rail')
rail.innerHTML=sidebar(state,people,'')
// Expose the local editor beside the material the GM is looking at.
const editable=state.role==='gm'&&!state.readOnly&&state.canPublish
const remoteEditor=state.role==='gm'&&state.readOnly&&typeof state.editorLink==='function'
if(editable||remoteEditor){
 el('legend')?.querySelector('.legend-head')?.insertAdjacentHTML('afterend','<div id="atlasTools"></div>')
 el('mapFrame').insertAdjacentHTML('beforeend','<div id="paintDock"></div>')
}
let editorReady
if(editable){

 el('atlasTools')?.insertAdjacentHTML('beforeend','<button type="button" class="atlas-edit" id="editMapObjects">✎ Редактировать карту</button><button type="button" class="atlas-edit" id="editPlaces">Города и надписи</button>')
 el('stateCardBody')?.insertAdjacentHTML('beforebegin','<button type="button" class="atlas-edit" id="editSelectedCountry">✎ Править страну</button>')
 top.insertAdjacentHTML('beforeend','<button type="button" class="atlas-edit" id="editWikiPage" aria-pressed="false">✎ Править страницу</button>')
}
publisher({state,api,notify:msg=>window.KG.toast(msg)})
for(const a of rail.querySelectorAll('a[href^="#"]'))a.setAttribute('href','/KhatumGames/'+a.hash)
function refresh(){
 const [tab,sub,part]=window.KG.route.parts
 if(tab==='map'&&remoteEditor&&el('atlasTools')){
  el('atlasTools').innerHTML=state.editorLink({hash:location.hash,edit:'map',label:'Редактировать карту ↗'})||''
  const country=window.KG.route.parts[3]
  const hash='#map/earth/flat'+(/^\d+$/.test(country)?'/'+country:'')
  el('paintDock').innerHTML=state.editorLink({hash,edit:'paint',label:'Кисть и карандаш ↗'})
  if(sub==='earth')el('atlasTools').insertAdjacentHTML('beforeend',state.editorLink({hash,edit:'objects',label:'Города и надписи ↗'}))
 }
 const key=tab==='wiki'?`#wiki/${sub}`:'#'+tab
 for(const a of document.querySelectorAll('#rail .rail-links a,.library-tabs a,.rule-tabs a')){
  const here=a.closest('.rule-tabs')?a.hash===key+'/'+part:
   a.classList.contains('rail-label')?key==='#wiki/guide':
   a.hash==='#news'?key==='#wiki/events':a.hash===key||a.hash.startsWith(key+'/')
  a.classList.toggle('here',here)
  if(here)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 el('wikiCrumbs').hidden=!(sub==='lore'&&part)
 document.title=({map:'Карта мира',gallery:'Галерея',about:'О проекте',wiki:({lore:'Лор мира',mech:'Механики',events:'События'})[sub]||'Вики'}[tab]||'Мир 2200')+' · Beyond Earth'
 closeMenu(false)
}
window.addEventListener('routechange',refresh)
refresh()
const initialView=window.KG.route.tab==='map' ? window.KGMap.firstView() : window.KGSite.ready
Promise.allSettled([initialView,editorReady]).then(()=>dispatchEvent(new Event('world-ready')))
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
