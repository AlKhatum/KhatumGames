import {artwork} from './public/media.js'
import {vkLink} from './archive.js'
import {adjustments,changesView,previewEdit,readEdit} from './dossier.js'
import {effects,quoteVerdict} from './verdict.js'
import {esc,period} from './shared.js'
const paragraph=(value='')=>({kind:'text',value})
let draft,nextImage=0,revision=0,writing=false,loading=false,pending=Promise.resolve()
let root,people,head,flag,notify,estimate,state,api,refresh,sendImage
const country=id=>people.find(x=>x.id===id)
const imgUrl=b=>artwork(b.image)
const postHeader=p=>`<div class="split"><div class="by">${flag(p.country)}<div><strong>${country(p.country).name}</strong><small>${p.origin==='vk-q1'?'Архив ВК':p.byGM?'Публикация ГМа за страну':'Пост государства'} · ${p.period||period(state.world)}</small></div></div><span class="tag ${p.verdict?'approved':''}">${p.id==='draft'?'Черновик':p.verdict?'Вердикт вынесен':'Ожидает вердикта'}</span></div>`
const body=p=>`<h2 class="post-title">${esc(p.title)}</h2>`+p.blocks.map(b=>b.kind==='text'?`<p>${esc(b.value)}</p>`:`<figure class="${b.scene?'scene':''}"><img loading="lazy" decoding="async" alt="${esc(b.caption||'Иллюстрация к статье')}" src="${imgUrl(b)}">${b.caption?`<figcaption>${esc(b.caption)}</figcaption>`:''}</figure>`).join('')
const num=x=>x.toLocaleString('ru-RU')
const savedRows=rows=>rows?.length?`<ul class="outcomes">${rows.map(row=>`<li><strong>${esc(row.label)}${row.quantity>1?' × '+esc(row.quantity):''}</strong><span>${esc(row.detail)} · ${num(row.spent)} ПО</span></li>`).join('')}</ul>`:''
function consequence(key){
 const {label,field}=effects[key]
 return `<div class="decision" data-key="${key}">
 <div><strong>${label}</strong><small class="cost"></small></div>
 ${field?`<input type="number" aria-label="Количество · ${label}" min="1" step="1" required value="1">`:''}
 <button data-action="discard" aria-label="Убрать · ${label}" title="Убрать">×</button></div>`
}
const answer=p=>p.verdict?`<section class="answer"><h3>Вердикт ГМа · от лица мира</h3><p>${esc(p.verdict.text)}</p>${savedRows(p.verdict.rows)}<small>${esc(p.verdict.effect)}</small></section>`:`<div class="split post-end"><small>Последствия пока не учтены</small>${state.role==='gm'?`<a class="primary" href="#verdict/${p.id}">Вынести вердикт →</a>`:''}</div>`
const post=(p,verdict=true)=>`<article id="post-${p.id}" class="panel">${postHeader(p)+body(p)+(verdict?answer(p):'')}
 ${p.note?`<section class="sealed"><b>Закрытая записка · автор и ГМ</b><p>${esc(p.note)}</p></section>`:''}
 ${p.changes?.length?`<section class="sealed"><b>Изменения в карточке · автор и ГМ</b>${changesView(p.changes)}</section>`:''}
 ${state.role==='gm'&&verdict?`<div class="buttons"><a href="#card/${p.country}">Карточка</a><button type="button" data-manage="${p.id}">Изменить</button><button type="button" class="danger" data-remove="post" data-id="${p.id}">Удалить</button></div>`:''}</article>`
const firstTurn=p=>p.origin==='vk-q1'
const pretty=value=>value.split(/\n\s*\n/).map(x=>{
 const safe=esc(x).replace(/^#{1,4} +(.+)$/gm,'<strong>$1</strong>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/^\*([^*\n]+)\*$/gm,'<em>$1</em>')
 return safe.trim()?'<p>'+safe+'</p>':''
}).join('')
const cover=p=>p.blocks.find(b=>b.kind==='image')
function previewPost(p){
 const pic=cover(p),intro=p.blocks.find(b=>b.kind==='text')?.value||''
 return `<article class="panel archive-tile" id="post-${p.id}">${postHeader(p)}
 <a href="#wall/${p.id}" class="post-card">${pic?`<img loading="lazy" src="${imgUrl(pic)}" alt="">`:''}
 <div><h2>${esc(p.title)}</h2><p>${esc(intro.replace(/[#*]/g,'').slice(0,320))}</p><small>Пост и вердикт　→</small></div></a></article>`
}
function archivePost(p){
 const quote=p.verdict?.text.replace(/^#Вердикт\s*/i,'')||''
 return `<article id="post-${p.id}" class="panel turn-post"><div class="split"><a href="#wall">← Все посты</a>${vkLink(p.source,'ВК · №'+p.number)}</div>${postHeader(p)}
 <h2 class="post-title">${esc(p.title)}</h2>
 ${p.blocks.map(b=>b.kind==='text'?pretty(b.value):`<figure><a href="${imgUrl(b)}" target="_blank" rel="noopener"><img src="${imgUrl(b)}" alt="${esc(b.caption||p.title)}" loading="lazy"></a>${b.caption?'<figcaption>'+esc(b.caption)+'</figcaption>':''}</figure>`).join('')}
 <section class="answer"><h3>Вердикт ГМа</h3>${pretty(quote)}<div class="issue-links">${p.references.map(r=>vkLink(r.url,'Ответ №'+r.id)).join('')}</div></section>
 <div class="buttons"><a href="#wall">← К стене</a><a href="#news/2200-q1">Сводка первого хода →</a>
 ${state.role==='gm'?`<a href="#card/${p.country}">Карточка</a><button type="button" data-manage="${p.id}">Изменить</button><button type="button" class="danger" data-remove="post" data-id="${p.id}">Удалить</button>`:''}</div></article>`
}
function archiveMenu(list){
 return `<nav class="panel archive-menu"><h2>Первый ход</h2><a href="#wall">Все государства</a>${[...new Set(list.map(p=>p.country))].sort((a,b)=>country(a).name.localeCompare(country(b).name,'ru')).map(k=>`<a href="#wall/country-${k}">${flag(k)}<span>${esc(country(k).name)}</span><b>${list.filter(p=>p.country===k).length}</b></a>`).join('')}<a href="#news/2200-q1">Читать сводку →</a></nav>`
}
function feed(id=''){
 const player=state.role==='player',gm=state.role==='gm'
 const list=state.posts
 const pending=list.filter(x=>!x.verdict)
 const filter=gm&&location.hash==='#wall/pending'
 const played=list.filter(firstTurn),chosen=played.find(p=>p.id===id)
 const archive=played.length&&!filter?archiveMenu(played):''
 const visible=filter?pending:chosen?[chosen]:id.startsWith('country-')?played.filter(p=>p.country===id.slice(8)):list
 if(chosen)return '<div class="wall-grid"><div>'+archivePost(chosen)+'</div><div>'+archive+'</div></div>'
 return head('Игровые посты','Стена государств · '+(visible.length&&visible.every(firstTurn)?visible[0].period:period(state.world)),'Решения игроков и вердикты ГМа от лица мира.')+
 `<div class="wall-grid"><div>${visible.length?visible.map(p=>firstTurn(p)?previewPost(p):post(p)).join(''):`<section class="panel blank-wall"><h2>${filter?'Все посты рассмотрены':'Пока нет публикаций'}</h2><p>${filter?'Новые посты появятся в этой очереди.':'Здесь появятся первые решения государств и ответы ГМа.'}</p>${player?'<a class="primary" href="#editor">Написать пост →</a>':''}</section>`}</div>
 <div><section class="panel"><h2>${gm?'На рассмотрении':player?'Ваше государство':'Просмотр без входа'}</h2>
 ${gm?`<button type="button" data-manage="new">Добавить пост за страну</button><p>Ожидают вердикта · ${pending.length}</p><a href="${filter?'#wall':'#wall/pending'}">${filter?'Все посты':'Показать очередь'} →</a>`:
 player?`<p>${flag(state.country)} ${country(state.country).name}</p><a class="primary" id="compose" href="#editor">${draft?'Продолжить черновик':'Написать пост'} →</a>${draft?`<p class="muted">${esc(draft.title||'Без заголовка')}</p>`:''}`:
 state.readOnly?'<p>Посты государств и вердикты ГМа открыты для чтения. Вход и публикация временно закрыты.</p><a href="#news">Сводка событий →</a>':
 '<p>Читать посты и вердикты можно без пароля. Публикация доступна после входа за государство.</p><button class="primary" data-login="player">Войти как игрок</button>'}</section>
 ${archive}<section class="panel"><h2>Порядок хода</h2><p>Первые семь дней игроки описывают решения за три игровых месяца. Следующие семь дней ГМ рассматривает посты и выпускает сводку.</p><a href="/KhatumGames/atlas.html#wiki/mech/quarter/turn">Правила хода →</a></section></div></div>`
}
const insert=i=>`<div class="insert"><button type="button" data-action="paragraph" data-i="${i}">＋ Абзац</button><button type="button" data-action="image" data-i="${i}">＋ Изображение</button></div>`
function block(b,i){
 return `<section class="editor-block" data-block="${i}"><div class="split"><small>${i+1} · ${b.kind==='text'?'Абзац':'Изображение'}</small>
 <div class="actions"><button type="button" data-action="up" aria-label="Поднять блок ${i+1}" ${i?'':'disabled'}>↑</button><button type="button" data-action="down" aria-label="Опустить блок ${i+1}" ${i<draft.blocks.length-1?'':'disabled'}>↓</button>
 <button type="button" class="danger" data-action="delete">Убрать</button></div></div>
 ${b.kind==='text'?`<textarea rows="4" data-field="value" aria-label="Текст абзаца ${i+1}" placeholder="Что сделало государство в этом квартале?">${esc(b.value)}</textarea>`:
 `<img alt="Загруженное изображение" src="${imgUrl(b)}"><input aria-label="Подпись под изображением ${i+1}" data-field="caption" value="${esc(b.caption)}" placeholder="Подпись под изображением">`}</section>${insert(i+1)}`
}
function editor(){
 draft??={id:'draft',country:state.country,title:'',blocks:[paragraph()]}
 return head('Пост государства','Публикации · '+period(state.world),'Черновик видит ваша страна. После отправки пост сразу появится на общей стене локального сайта.')+
 `<div class="wall-grid"><div><section class="panel"><div class="by">${flag(state.country)}<strong>${country(state.country).name}</strong></div>
 <label>Заголовок<input id="draftTitle" required maxlength="200" value="${esc(draft.title)}" placeholder="Название статьи"></label>
 <input id="upload" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden>
 ${insert(0)}${draft.blocks.map(block).join('')}
 <section class="sealed"><label><b>Закрытая записка ГМу</b><textarea id="privateNote" maxlength="16000" rows="4" placeholder="Например, цели переговоров и предел уступок">${esc(draft.note)}</textarea></label><small>Пока это черновик, записку видите только вы. После отправки её прочтёт ГМ. На публичную стену записка не попадёт.</small></section></section>
 <div class="postTools"><div class="split"><span class="muted" id="saved">Автосохранение включено</span><button data-action="save">Сохранить черновик</button></div>
 <div class="buttons"><button data-action="preview">Предпросмотр</button><button data-action="send" class="primary">Опубликовать →</button></div></div></div>
 <div><section class="panel"><h2>Как оформить ход</h2><p>Опишите ситуацию, решение и ресурсы, которые страна готова выделить. Итог и реакцию соседей определит ГМ.</p>
 <p>Вставьте изображение между абзацами. Стрелки меняют порядок блоков. Доступны JPEG, PNG и WebP.</p><small>Государство определяется при входе и закреплено за автором.</small></section>
 <section class="panel"><h2>Открытый текст</h2><p>Не добавляйте закрытые приказы и сведения о войсках в открытый текст.</p></section></div></div>`
}
function verdict(p){
 if(!p||p.verdict)return feed()
 return head('Вердикт от лица мира','Игровые посты · ГМ','Опишите результат и добавьте нужные последствия. Ответ сохранится под постом на общей стене.')+
 `<div class="wall-grid ruling-grid"><div>${post(p,false)}
 <section class="panel"><h2>Карточка · было → станет</h2><p>Изменения увидят только ГМ и владелец страны. Остаток ПО рассчитывается при выборе построек.</p>
 ${adjustments(state.cards[p.country])}</section></div>
 <section class="panel sticky"><h2>Решение ГМа</h2>
 <label>Текст вердикта<textarea id="ruling" rows="7" placeholder="Что произошло в мире после решения государства?"></textarea></label>
 <label>Доступно гражданских ПО<input type="number" id="funds" min="0" max="1000000" step="1" required value="${estimate(country(p.country)).civil}"></label>
 <h3>Последствия</h3>
 <div id="decisions"></div>
 <select id="change" aria-label="Добавить последствие"><option value="">＋ Добавить последствие</option>${Object.entries(effects).map(([k,v])=>`<option value="${k}">${v.label}${v.price?' · '+v.price+' ПО':''}</option>`).join('')}</select>
 <small class="decision-help">Можно оставить только текст. Автоподбор учитывает выбранные постройки и уже одобренные за квартал заказы.</small>
 <div id="impact" class="hintblock" aria-live="polite"></div>
 <div class="buttons"><button class="primary" data-action="verdict" data-id="${p.id}">Опубликовать вердикт</button><a href="#wall">Отмена</a></div>
 <p class="muted">Текст и список построек появятся на стене. Изменения карточки сохранятся одновременно с вердиктом. Проверьте доступные ПО. Одобренные объекты начнут работать при открытии следующего квартала.</p></section></div>`
}
const query=q=>root.querySelector(q)
function impact(){
 const change=query('#change'),input=query('#funds')
 if(!change)return
 const p=state.posts.find(p=>p.id===query('[data-action=verdict]').dataset.id)
 const nodes=[...root.querySelectorAll('.decision')]
 const orders=nodes.map(node=>({key:node.dataset.key,quantity:Number(node.querySelector('input')?.value??1)}))
 for(const option of change.options)if(option.value)option.disabled=orders.some(item=>item.key===option.value)
 change.disabled=orders.length===Object.keys(effects).length
 change.options[0].textContent=change.disabled?'Все последствия добавлены':orders.length?'＋ Добавить ещё':'＋ Добавить последствие'
 let r
 try{
  if(!input.checkValidity()||input.value==='')throw Error('Укажите целое число ПО от 0 до 1 000 000.')
  r=quoteVerdict(estimate(country(p.country)),orders,+input.value)
 }catch(e){r={text:e.message,blocked:true}}
 nodes.forEach((node,i)=>{
  const row=r.rows?.[i]
  node.querySelector('.cost').textContent=row?`${row.detail} · ${num(row.spent)} ПО`:''
 })
 const civil=query('[data-value="civil"]')
 if(civil){
  if(!civil.readOnly)civil.dataset.previous=civil.value
  civil.readOnly=!!r.spent
  civil.value=r.spent?Math.max(0,r.left):civil.dataset.previous
  previewEdit(state)
 }
 query('#impact').textContent=r.text
 query('#impact').classList.toggle('over-budget',r.blocked)
 query('[data-action=verdict]').disabled=r.blocked
 return r
}
function addDecision(e){
 if(e.target.id!=='change'||!e.target.value)return
 const key=e.target.value
 e.target.value=''
 if(!Object.hasOwn(effects,key)||query('[data-key="'+key+'"]'))return
 query('#decisions').insertAdjacentHTML('beforeend',consequence(key))
 impact()
}
function render(section,id){
 if(section==='editor')return editor()
 if(section==='preview'&&draft)return head('Предпросмотр','Черновик · Вид статьи','До отправки пост виден только в редакторе.')+`<div class="wall-grid"><div>${post(draft,false)}</div><section class="sticky panel"><h2>Перед отправкой</h2><p>Проверьте текст и изображения. Статус ожидания появится после отправки.</p><div class="buttons"><a href="#editor">Изменить</a><button class="primary" data-action="send">Опубликовать →</button></div></section></div>`
 if(section==='verdict')return verdict(state.posts.find(x=>x.id===id))
 return feed(id)
}
function repaint(i){
 root.innerHTML=render('editor')
 if(i!=null)query('[data-block="'+i+'"] [data-field]')?.focus()
}
async function autosave(){
 const current=++revision
 const copy=structuredClone(draft)
 pending=pending.catch(()=>{}).then(()=>api('/draft',copy))
 try{
  await pending
  if(current===revision&&query('#saved'))query('#saved').textContent='Черновик сохранён'
 }catch(e){if(current===revision)notify(e.message)}
}
function edit(e){
 const x=e.target
 if(x.id==='funds'||x.closest('.decision')){impact();return}
 if(!draft||writing)return
 if(x.id==='privateNote')draft.note=x.value
 else if(x.id==='draftTitle')draft.title=x.value
 else if(x.dataset.field)draft.blocks[+x.closest('[data-block]').dataset.block][x.dataset.field]=x.value
 else return
 autosave()
}
function validate(){
 if(!draft.title.trim())throw Error('Добавьте заголовок статьи.')
 if(!draft.blocks.some(b=>b.kind==='text'&&b.value.trim()))throw Error('Добавьте хотя бы один абзац текста.')
}
async function click(e){
 const btn=e.target.closest('button[data-action]')
 if(!btn||writing)return
 if(loading){notify('Дождитесь загрузки изображения.');return}
 const action=btn.dataset.action
 if(action==='discard'){
  btn.closest('.decision').remove()
  impact()
  query('#change').focus()
  return
 }
 if(action==='verdict'){
  const p=state.posts.find(p=>p.id===btn.dataset.id),text=query('#ruling').value.trim(),r=impact()
  if(!text)throw Error('Напишите вердикт от лица мира.')
  if(!p||p.verdict||r.blocked)return
  writing=true
  try{
   await api('/verdict',{id:p.id,text,card:readEdit(state),civil:Number(query('#funds').value),orders:r.rows.map(({key,quantity})=>({key,quantity}))})
   await refresh()
   location.hash='wall'
  }finally{writing=false}
  return
 }
 if(!draft)return
 if(action==='save'){await autosave();return}
 if(action==='preview'){validate();location.hash='preview';return}
 if(action==='send'){
  validate()
  const p={...draft,blocks:draft.blocks.filter(b=>b.kind!=='text'||b.value.trim())}
  writing=true
  try{
   await pending.catch(()=>{})
   await api('/posts',p)
   draft=null
   await refresh()
   location.hash='wall'
  }finally{writing=false}
  return
 }
 const i=Number(btn.dataset.i??btn.closest('[data-block]')?.dataset.block)
 if(action==='image'){nextImage=i;query('#upload').click();return}
 if(action==='paragraph')draft.blocks.splice(i,0,paragraph())
 else if(action==='delete'){
  if((draft.blocks[i].value||draft.blocks[i].image)&&!confirm('Убрать блок из черновика?'))return
  draft.blocks.splice(i,1)
  if(!draft.blocks.length)draft.blocks.push(paragraph())
 }else if(['up','down'].includes(action)){
  const [item]=draft.blocks.splice(i,1)
  draft.blocks.splice(i+(action==='up'?-1:1),0,item)
 }else return
 repaint(action==='paragraph'?i:null);await autosave()
}
async function upload(e){
 if(e.target.id!=='upload')return
 const files=[...e.target.files]
 e.target.value=''
 if(!files.length)return
 const article=draft,index=nextImage
 const items=[]
 for(const file of files){
  if(!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error('Выберите PNG, JPEG или WebP.')
  const img=await createImageBitmap(file).catch(()=>null)
  if(!img)throw Error('Браузер не смог открыть изображение.')
  img.close()
  items.push({kind:'image',image:await sendImage(file),caption:''})
 }
 if(draft!==article)return
 draft.blocks.splice(index,0,...items)
 if(query('#upload'))repaint(index)
 await autosave()
}
export async function makeWall(ctx){
 ;({root,people,head,flag,notify,estimate,state,api,refresh,sendImage}=ctx)
 if(state.role==='player'){
  const saved=await api('/draft')
  if(saved)draft={...saved,id:'draft'}
 }
 root.addEventListener('input',edit)
 root.addEventListener('change',addDecision)
 const report=err=>notify(err.name==='QuotaExceededError'?'Недостаточно места в браузере. Черновик остался открыт.':err.message)
 root.addEventListener('click',e=>click(e).catch(report))
 root.addEventListener('change',async e=>{
  if(e.target.id!=='upload'||loading)return
  loading=true
  try{await upload(e)}catch(err){report(err)}finally{loading=false}
 })
 return {render,impact,flush:()=>pending.catch(()=>{})}
}
