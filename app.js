import {forcesScreen} from './forces-ui.js?v=f1056f233a5e'
import {catalogue,dossier,bindDossier,previewEdit,showCardFiles} from './dossier.js?v=93b5199ab89c'
import {publisher,bindPublishing} from './publisher.js?v=61aac343048b'
import {api,connectNavigation} from './navigation.js?v=65faee1ab0bd'
import {makeWall} from './wall.js?v=f7dd1b7511ab'
import {quarter,foodPlan,fourQuarters} from './food.js'
import {fundingPlan} from './finance.js'
import {defaults,esc} from './shared.js'
import {admin,mediaInfo,saveAdmin,spotRow,sidebar,home,news,spots,clock} from './home.js?v=1b784108eeb1'
const el=id=>document.getElementById(id)
const root=el('root')
const [people,state,directory]=await Promise.all([
 fetch('/KhatumGames/countries.json').then(r=>r.json()),
 api('/state'),
 fetch('/KhatumGames/directory.json').then(r=>r.json())
])
const n=x=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:2})
const get=id=>people.find(c=>c.id===id)
const flag=id=>`<img class="flag" alt="" src="${get(id).flag}">`
const head=(title,label,note)=>`<div class="page-head"><small class="kicker">${label}</small><h1>${title}</h1><p class="subtitle">${note}</p></div>`
const selectCountry=(id,selected)=>`<select id="${id}">${people.filter(c=>state.role==='gm'||c.id===state.country).map(c=>`<option value="${c.id}" ${selected===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>`
let timer
function notify(msg){
 el('toast').textContent=msg
 el('toast').hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>el('toast').hidden=true,4400)
}
const line=(label,val,cls='')=>`<div class="line"><span>${label}</span><b class="${cls}">${val}</b></div>`
const top=items=>`<div class="totals">${items.map(([t,v])=>`<div><small>${t}</small><b>${v}</b></div>`).join('')}</div>`
let current,choice='food'
const amounts={
 food:'Закрыть нехватку еды',farm:'Агрокомплекс · 480 ПО',plot:'Малое хозяйство · 120 ПО',store:'Зернохранилище · 180 ПО',
 cover:'Закрыть нехватку услуг',district:'Финансовый район · 600 ПО',branch:'Отделение · 120 ПО',none:'Без строительства'
}
function plan(c,key){
 if(key==='none')return {text:'Только текст. Затрат ПО и изменений мощности нет.',blocked:false}
 const money=['cover','district','branch'].includes(key)
 c={...c,baseFood:c.baseFood+(c.queued?.food??0),baseServices:c.baseServices+(c.queued?.services??0)}
 const r=money?fundingPlan({...c,order:key}):foodPlan(c,key)
 const automatic=['food','cover'].includes(key)
 const deficit=money?r.shortage:r.gap
 if(!r.spent){
  const sufficient=automatic&&!deficit
  return {text:sufficient?'Потребность уже закрыта. Затраты 0 ПО.':'Недостаточно ПО для этой стройки. Запас сохранится.',blocked:!sufficient}
 }
 const count=(pairs)=>pairs.filter(([,v])=>v).map(([k,v])=>k+' +'+n(v)).join(' · ')
 const additions=money?`${count([['Финансовые районы',r.addDistricts],['Отделения',r.addBranches]])}. Выпуск услуг +${r.next-r.output}`:
 r.stores?`Хранилище +1. Вместимость +${r.addedStorage}`:
 `${count([['Агрокомплексы',r.farms],['Малые хозяйства',r.plots]])}. Выпуск еды +${r.added}`
 const remains=automatic&&r.remaining?' Останется закрыть '+n(r.remaining)+'.':''
 return {text:`Расход ${n(r.spent)} ПО. Останется ${n(r.left)} ПО. ${additions} со следующего квартала.${remains}`,blocked:false}
}
function field(key,title,max=1000000,step=.01,min=0){
 return `<label>${title}<input type="number" name="${key}" min="${min}" max="${max}" step="${step}" required value="${current[key]}"></label>`
}
const fields=arr=>`<div class="fields">${arr.map(a=>field(...a)).join('')}</div>`
function comparison(c){
 const turns=fourQuarters(c.pop),delta=x=>x?'−'+x:'0'
 return `<details class="panel test-year"><summary id="shortfall">Проверить четыре квартала · ${get(c.id).name}</summary>
 <p>Условный пример при уровне жизни 75 с одним пустым хранилищем. Поставки по договорам составляют 100%, 100%, 120% и 50% базовой нормы. Других источников нет. План выше не меняется.</p>
 <div class="scroll"><table><thead><tr><th>Ход</th><th>Спрос</th><th>Получено</th><th>Запас в конце</th><th>Уровень жизни</th><th>Стабильность</th></tr></thead>
 <tbody>${turns.map((a,i)=>`<tr><td>${['I · Предупреждение','II · Повторный дефицит','III · Пополнение запасов','IV · Срыв поставок'][i]}</td><td>${n(a.need)}</td><td>${n(a.consumed)}</td><td>${n(a.stored)}</td><td>${delta(a.lifeHit)}</td><td>${delta(a.stabilityHit)}</td></tr>`).join('')}</tbody></table></div>
 <p>В первом квартале базовой еды хватает. Второй квартал подряд без качественной еды снижает уровень жизни на 1. В третьем серия прерывается. В четвёртом хранилище автоматически выдаёт весь остаток после порчи. В таблице показано только прямое влияние еды.</p></details>`
}
function calculator(){
 if(current.version!==state.cards[current.id].version)current=defaults(state.cards[current.id])
 return head('Расчёт квартала','Экономика · без списания ресурсов','Взяты показатели страны и число хранилищ. При подборе строек учитывается очередь. Складской запас и договоры задайте для прогноза. Измените их, чтобы проверить расчёт перед изменением карточки.')+
 `<div class="columns even"><form class="panel" id="calc">
 <h2>План государства</h2><label>Государство${selectCountry('nation',current.id)}</label>
 ${fields([['life','Уровень жизни',100],['civil','Гражданские ПО',1000000,1]])}
 <label>Строительство за 0 АВ<select id="order">${Object.entries(amounts).map(([v,t])=>`<option value="${v}" ${choice===v?'selected':''}>${t}</option>`).join('')}</select></label>
 <div id="construction" class="hintblock"></div>
 <h3>Снабжение</h3>${fields([['harvest','Урожай, %',200],['limit','Лимит закупок, деньги']])}
 <details><summary>Вручную · дополнительные мощности и склады</summary>
 ${fields([['farms','Агрокомплексы',50000,1],['plots','Малые хозяйства',50000,1],['stores','Зернохранилища',50000,1],['grain','Запас еды'],['districts','Финансовые районы',50000,1],['branches','Отделения',50000,1]])}
 <small>Дополнительные объекты меняют только прогноз. Одобренные объекты начнут работать при смене квартала. Зернохранилище даёт 15 мест. В начале хода теряется 5% запаса.</small></details>
 <details><summary>Вручную · договоры, казна и дефицит</summary>
 ${fields([['contracts','Еда по договорам'],['market','Еда в продаже'],['price','Цена единицы',10000,.01,.01],['treasury','Казна'],['gmLimit','Лимит ГМа, деньги'],['shadow','Помощь тени, оценка'],['streak','Ходов нехватки качества подряд',10000,1]])}
 <small>При нулевом лимите игрока новых закупок нет. Действующие поставки уже оплачены. Помощь тени здесь задаётся для примера.</small></details>
 <div class="buttons"><a href="#card/${current.id}">Карточка страны →</a><button type="button" id="reset">Сбросить</button></div></form>
 <div id="summary" class="flow"></div></div>${comparison(current)}`
}
function recalc(){
 const form=el('calc')
 if(!form)return
 try{
  if(!form.checkValidity())throw Error('Проверьте значения в полях. Количество объектов и ПО задаётся целыми числами.')
  const c={...current,...Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,+v]))}
  const expanded=el('summary').querySelector('details')?.open
  const a=quarter(c),b=fundingPlan({...c,order:'none'}),result=plan(c,el('order').value)
  current=c
  choice=el('order').value
  el('construction').textContent=result.text
  const cause=a.hunger?`Не хватает ${n(a.hunger)} базовой еды. Спрос на качество не даёт дополнительного штрафа.`:
   a.lackingQuality?`Базовая потребность закрыта. Не хватает ${n(a.lackingQuality)} на качество. ${a.qualityHit?'Второй или последующий квартал подряд.':'Первый квартал. Если дефицит повторится, уровень жизни снизится на 1.'}`:'Базовая потребность и спрос на качество закрыты.'
  const change=x=>x?'−'+x:'0'
  el('summary').innerHTML=`<section class="panel"><div class="split"><h2>Продовольствие</h2><span class="tag ${a.unfilled?'':'approved'}">${n(a.complete)}% спроса</span></div>
   ${top([['Базовая еда',n(a.basic)],['На качество','+'+n(a.premium)],['Получено',n(a.consumed)]])}
   ${line('01 · Урожай',n(a.own))+line('02 · Договоры',n(a.contracts))+line('03 · Из хранилищ',n(a.draw))+line('04 · Закупки',a.bought?n(a.bought)+' за '+n(a.paid):'0')+line('05 · Теневой сектор','≈ '+n(a.hidden))}
   <p>${cause}</p>${line('Уровень жизни',change(a.lifeHit))+line('Стабильность от еды',change(a.stabilityHit))}
   <details ${expanded?'open':''}><summary>Остатки и потери</summary>
   ${line('Порча запаса',n(a.loss))+line('На складе к следующему ходу',n(a.stored)+' / '+n(a.capacity))+line('Не поместилось',n(a.waste))+line('Остаток казны',n(a.cash))}</details>
  </section><section class="panel"><h2>Услуги</h2>
   ${line('Спрос',n(b.need))+line('Выпуск',n(b.output))+line(b.shortage?'Нехватка':'Доступно на экспорт',n(b.shortage||b.spare))}
   <small>Район даёт 25 услуг, отделение даёт 5. Новая стройка начнёт работать со следующего квартала.</small></section>
   <a href="/KhatumGames/atlas.html#wiki/mech/quarter/food">Правила снабжения →</a>`
 }catch(e){el('construction').textContent=e.message;el('summary').replaceChildren()}
}
async function sendImage(file){
 if(file.size>10*1024*1024)throw Error('Размер изображения не должен превышать 10 МБ.')
 return (await api('/images',file)).id
}
bindDossier(root,state,api,refresh,notify)
bindPublishing(root,state,people,api,refresh,notify)
publisher({state,api,notify})
if(state.role!=='guest')current=defaults(state.cards[state.country||'26'])
let refreshing=Promise.resolve()
function refresh(){
 refreshing=refreshing.catch(()=>{}).then(syncState)
 return refreshing
}
async function syncState(){
 const value=await api('/state',undefined,state.sync)
 if(!value)return false
 if(state.country!==value.country||state.role!==value.role){location.reload();return false}
 const nextDirectory=value.cards?await fetch('/KhatumGames/directory.json').then(r=>r.json()):null
 const old=state.cards[current?.id],next=value.cards?.[current?.id]
 if(next&&next.version!==old?.version&&location.hash!=='#economy')current=defaults(next)
 if(value.postDelta){
  const posts=new Map(state.posts.map(p=>[p.id,p]))
  for(const p of value.postDelta)if(p.removed)posts.delete(p.id);else posts.set(p.id,p)
  value.posts=[...posts.values()].sort((a,b)=>b.time-a.time)
  delete value.postDelta
 }
 Object.assign(state,value)
 const forces=root.querySelector('.forces[data-revision]')
 if(forces){
  const id=forces.dataset.country
  const revision=[state.cards[id]?.version,state.forceUpdates?.[id]?.version||0,state.world.year*4+state.world.quarter].join('/')
  if(revision!==forces.dataset.revision){
   const msg=forces.querySelector('#f-error')
   msg.textContent='Данные изменились. Нажмите «Обновить», чтобы увидеть изменения состава.'
   msg.hidden=false
  }
 }
 if(nextDirectory)directory.splice(0,directory.length,...nextDirectory)
 return true
}
const wall=makeWall({root,people,head,flag,state})
const menu=connectNavigation({people,notify,state,update:()=>update()})
root.addEventListener('click',e=>{
 const target=e.target.closest('button')
 if(!target)return
 if(target.id==='addSpot'){
  el('spots').insertAdjacentHTML('beforeend',spotRow())
  el('spots').lastElementChild.querySelector('input').focus()
 }
 if(target.classList.contains('erase'))target.closest('.spot-row').remove()
})
function render(keep=false){
 let [section,id,sub]=location.hash.slice(1).split('/')
 if(!section)section='home'
 // Preserve bookmarks created on the original site, including article fragments.
 if(['wiki','gallery','lore','mech','events','map','about'].includes(section)){
  const path=location.hash.replace(/^#(lore|mech|events)(?=\/|$)/,'#wiki/$1')
  location.replace('/KhatumGames/atlas.html'+path)
  return
 }
 if(['editor','preview','verdict'].includes(section)||section==='wall'&&id==='pending'){
  section='wall';id=undefined;history.replaceState(null,'','#wall')
 }
 if(['card','forces'].includes(section)&&state.role==='guest'){
  section='home';history.replaceState(null,'','#home')
 }
 if(['gm','economy'].includes(section)&&(state.role!=='gm'||state.readOnly)){
  section='home';history.replaceState(null,'','#home')
 }
 if(section==='gm'&&id==='inbox'){id=undefined;history.replaceState(null,'','#gm')}
 if(section==='forces'&&sub==='orders'){sub='land';history.replaceState(null,'','#forces/'+(id||state.country||'8')+'/land')}
 if(section==='card'&&state.role==='player'&&id)history.replaceState(null,'','#card')
 if(!['home','card','forces','wall','gm','news','hotspots','states','economy'].includes(section))section='home'
 el('rail').innerHTML=sidebar(state,people,section)
 root.innerHTML=section==='forces'?'<div class="forces"><h1>Вооружённые силы</h1><p>Загружаем состав…</p></div>':section==='home'?home(state,people,directory):section==='states'?catalogue(directory,state.role==='gm',id):section==='card'?dossier(state,directory,id):section==='economy'?calculator():section==='news'?news(state,id,sub):section==='hotspots'?spots(state):section==='gm'?admin(state,id,sub,people):wall.render(section,id,sub)
 if(section==='card')showCardFiles(root,api)
 if(section==='forces')forcesScreen({host:root.firstElementChild,state,api,notify,refresh,id,section:sub,directory})
 previewEdit(state)
 recalc()
 clock(state.world)
 document.title=section==='home'?'Beyond Earth · Мир 2200':(root.querySelector('h1')?.textContent||'Стена')+' · Beyond Earth'
 if(!keep){
  scrollTo(0,0)
  if(section==='news'&&sub)el('part-'+sub)?.scrollIntoView()
 }
}
root.addEventListener('submit',async e=>{
 e.preventDefault()
 if(e.target.id==='setAccess'){
  const form=e.target,save=form.querySelector('button'),msg=el('accessMessage')
  save.disabled=true
  try{
   const data=Object.fromEntries(new FormData(form))
   if(data.password!==data.repeat)throw Error('Пароли не совпадают.')
   await api('/access',{country:data.country,password:data.password})
   const assigned=state.accessControl.assigned
   if(!assigned.includes(data.country)){
    assigned.push(data.country)
    el('assignedCount').textContent=assigned.length
    form.elements.country.selectedOptions[0].textContent+=' · назначен'
   }
   msg.textContent='Пароль изменён. Прежние сеансы завершены.'
   form.reset()
  }catch(err){msg.textContent=err.message}finally{save.disabled=false}
  return
 }
 if(e.target.id!=='admin')return
 const btn=e.target.querySelector('[type=submit]')
 btn.disabled=true
 try{
  const saved=await saveAdmin(e.target,state,api,sendImage)
  if(saved?.backup)downloadCopy('before-turn')
  await refresh()
  location.hash='home'
  notify('Изменения сохранены')
 }catch(err){if(el('adminError'))el('adminError').textContent=err.message}finally{btn.disabled=false}
})
root.addEventListener('input',e=>{
 if(e.target.id==='nation'){current=defaults(state.cards[e.target.value]);render()}
 else if(e.target.closest('#calc'))recalc()
})
root.addEventListener('click',e=>{
 if(e.target.id==='reset'){current=defaults(state.cards[current.id]);choice='food';render()}
})
function downloadCopy(name){
 const link=document.createElement('a')
 link.href='/api/backup/'+name
 link.download=''
 link.click()
}
root.addEventListener('click',async e=>{
 if(e.target.id==='mediaCheck'){
  e.target.disabled=true
  try{
   const status=await api('/media/check',{})
   state.accessControl.media=status
   if(el('mediaStats'))el('mediaStats').innerHTML=mediaInfo(status)
  }catch(err){notify(err.message)}finally{e.target.disabled=false}
  return
 }
 if(e.target.id!=='backupNow')return
 e.target.disabled=true
 try{await api('/backup',{});downloadCopy('manual')}
 catch(err){notify(err.message)}finally{e.target.disabled=false}
})
addEventListener('hashchange',()=>{menu(false);render();update()})
let polling=false
const update=async()=>{
 if(state.readOnly||document.hidden||polling)return
 polling=true
 try{
  if(await refresh()&&(!/^(#forces|#economy|#gm|#card\/.+\/edit)/.test(location.hash)))render(true)
 }catch{notify('Не удалось обновить страницу. Проверьте соединение.')}finally{polling=false}
}
setInterval(()=>clock(state.world),1000)
if(!state.readOnly)setInterval(update,15000)
addEventListener('visibilitychange',update)
addEventListener('focus',update)
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
render()
if(state.role==='gm'&&!state.readOnly&&location.hash.startsWith('#wall/')){
 const url=new URL(location.href)
 if(url.searchParams.get('edit')==='post'){
  const id=location.hash.split('/')[1]
  const edit=[...root.querySelectorAll('[data-manage]')].find(x=>x.dataset.manage===id)
  url.searchParams.delete('edit')
  history.replaceState(null,'',url)
  if(edit)edit.click()
  else notify('Публикация не найдена в локальном архиве.')
 }
}
if(root.firstElementChild)dispatchEvent(new Event('world-ready'))
