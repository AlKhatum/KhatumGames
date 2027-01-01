import {artwork} from './public/media.js'
import {vkLink,turnKey,turnWall,byTurn,fromSummary} from './archive.js?v=c530481b0bb0'
import {esc,period} from './shared.js'
let root,people,head,flag,state
const country=id=>people.find(x=>x.id===id)
const imgUrl=b=>artwork(b.image)
const decision=p=>fromSummary(p)?'Итоги по сводке':p.verdict?'Вердикт ГМа':'Публикация'
const postHeader=p=>`<div class="split"><div class="by">${flag(p.country)}<div><strong>${esc(country(p.country).name)}</strong><small>${p.origin?.startsWith('vk-')?'Архив ВК':p.byGM?'Архив государства':'Пост государства'} · ${esc(p.period||period(state.world))}</small></div></div><span class="tag ${p.verdict?'approved':''}">${decision(p)}</span></div>`
const report=label=>state.events.find(x=>x.kind==='summary'&&x.period===label)
const pretty=value=>value.split(/\n\s*\n/).map(x=>{
 const safe=esc(x).replace(/^#{1,4} +(.+)$/gm,'<strong>$1</strong>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/^\*([^*\n]+)\*$/gm,'<em>$1</em>')
 return safe.trim()?'<p>'+safe+'</p>':''
}).join('')
const cover=p=>p.blocks.find(b=>b.kind==='image')
function previewPost(p){
 const pic=cover(p),intro=p.blocks.find(b=>b.kind==='text')?.value||''
 return `<article class="panel archive-tile" id="post-${p.id}">${postHeader(p)}
 <a href="#wall/${p.id}" class="post-card">${pic?`<img loading="lazy" src="${imgUrl(pic)}" alt="">`:''}
 <div><h2>${esc(p.title)}</h2><p>${esc(intro.replace(/[#*]/g,'').slice(0,320))}</p><small>Читать публикацию →</small></div></a></article>`
}
function archivePost(p){
 const summary=report(p.outcomePeriod||p.period)
 const quote=p.verdict?.text?.replace(/^#Вердикт\s*/i,'')||''
 return `<article id="post-${p.id}" class="panel turn-post"><div class="split"><a href="${turnWall(p.period)}">← ${esc(p.period||'Все посты')}</a>${p.source?vkLink(p.source,p.number?'ВК · №'+p.number:'Оригинал в ВК'):''}</div>${postHeader(p)}
 <h2 class="post-title">${esc(p.title)}</h2>
 ${p.blocks.map(b=>b.kind==='text'?pretty(b.value):`<figure><a href="${imgUrl(b)}" target="_blank" rel="noopener"><img src="${imgUrl(b)}" alt="${esc(b.caption||p.title)}" loading="lazy"></a>${b.caption?'<figcaption>'+esc(b.caption)+'</figcaption>':''}</figure>`).join('')}
 ${p.signatures?.length?`<details class="recap"><summary>Подписи сторон · ${p.signatures.length}</summary>${p.signatures.map(s=>pretty(s.text)+vkLink(s.url,'Подпись №'+s.id)).join('')}</details>`:''}
 ${p.outcomePeriod?'<p class="tag">Последствия относятся к следующему ходу · '+esc(p.outcomePeriod)+'</p>':''}
 ${quote?`<section class="answer"><h3>${decision(p)}</h3>${pretty(quote)}<div class="issue-links">${(p.references||[]).map(r=>vkLink(r.url,'Ответ №'+r.id)+(r.photo?'　'+vkLink(r.photo,'Фото к ответу'):'')).join('')}${p.reportOnly&&summary?`<a href="#news/${summary.id}/${p.excerpt}">Читать раздел сводки →</a>`:''}</div></section>`:''}
 <div class="buttons"><a href="#wall">← К стене</a>${summary?`<a href="#news/${summary.id}">Сводка · ${esc(summary.period)} →</a>`:''}
 ${state.role==='gm'&&!state.readOnly?`<a href="#card/${p.country}">Карточка</a><button type="button" data-manage="${p.id}">Изменить</button><button type="button" class="danger" data-remove="post" data-id="${p.id}">Удалить</button>`:state.editorLink?.({hash:'#wall/'+p.id,edit:'post',label:'Изменить пост на ПК ↗'})||''}</div></article>`
}
function archiveMenu(list,id,base){
 const countries=[...new Set(list.map(p=>p.country))].sort((a,b)=>country(a).name.localeCompare(country(b).name,'ru'))
 return `<nav aria-label="Фильтр по государству" class="panel archive-menu"><h2>Государства</h2><a href="${base}" ${id?'':'aria-current="page"'}>Все государства <b>${list.length}</b></a>
 ${countries.map(k=>`<a href="${base}/country-${k}" ${id===k?'aria-current="page"':''}>${flag(k)}<span>${esc(country(k).name)}</span><b>${list.filter(p=>p.country===k).length}</b></a>`).join('')}
 </nav>`
}
function periods(list,chosen,countryId){
 const labels=[...new Set(list.map(p=>p.period).filter(turnKey))]
 if(labels.length<2&&!chosen)return ''
 return `<nav class="archive-turns" aria-label="Фильтр по кварталу">${['',...labels].map(label=>{
  const posts=label?list.filter(p=>p.period===label):list
  const keep=countryId&&posts.some(p=>p.country===countryId)
  return `<a href="${turnWall(label)}${keep?'/country-'+countryId:''}" ${chosen===label?'aria-current="page"':''}>${esc(label||'Все ходы')}<b>${posts.length}</b></a>`
 }).join('')}</nav>`
}
function render(section,id='',sub=''){
 const list=[...state.posts].sort(byTurn)
 const chosen=list.find(p=>p.id===id)
 const label=chosen?.period||list.find(p=>turnKey(p.period)===id&&id)?.period||''
 const base=turnWall(label)
 const subset=label?list.filter(p=>p.period===label):list
 const filter=(label?sub:id).match(/^country-(\d+)$/)?.[1]
 const countryId=filter&&country(filter)?filter:''
 const visible=countryId?subset.filter(p=>p.country===countryId):subset
 const summary=label&&report(label)
 const related=label&&!chosen?list.filter(p=>p.outcomePeriod===label&&p.period!==label&&(!countryId||countryId===p.country)):[]
 const vk=state.world.group
 const tools=`<section class="panel"><h2>Стена игры в ВК</h2>
 <p>Публикуйте ходы и читайте ответы ГМа в сообществе игры. Здесь хранится архив.</p>
 ${vk?`<a class="primary" href="${esc(vk)}" target="_blank" rel="noopener noreferrer">Открыть ВК ↗</a>`:''}
 ${state.role==='gm'&&!state.readOnly?'<div class="buttons"><button type="button" data-manage="new">Добавить в архив</button></div>':''}</section>`
 const note=countryId?esc(country(countryId).name):'Решения государств и вердикты ГМа.'
 return (chosen?'':head('Игровые посты','Архив ВК · '+visible.length,note))+
 periods(list,label,countryId)+
 `<div class="wall-grid"><div>${chosen?archivePost(chosen):visible.length?visible.map(previewPost).join(''):'<section class="panel blank-wall"><h2>В архиве пока нет публикаций</h2><a href="#wall">Все государства</a></section>'}</div>
 <div>${summary?`<a class="panel wall-brief" href="#news/${summary.id}"><small class="kicker">${esc(summary.period)}</small><strong>${esc(summary.title)}　→</strong></a>`:''}${related.map(p=>`<a class="panel wall-brief" href="#wall/${p.id}"><small class="kicker">Вердикт этого хода · пост за ${esc(p.period)}</small><strong>${esc(p.title)} →</strong></a>`).join('')}${tools}${archiveMenu(subset,countryId,base)}</div></div>`
}
export function makeWall(ctx){
 ;({root,people,head,flag,state}=ctx)
 return {render}
}
