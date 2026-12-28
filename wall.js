import {artwork} from './public/media.js'
import {vkLink} from './archive.js'
import {esc,period} from './shared.js'
let root,people,head,flag,state
const country=id=>people.find(x=>x.id===id)
const imgUrl=b=>artwork(b.image)
const postHeader=p=>`<div class="split"><div class="by">${flag(p.country)}<div><strong>${esc(country(p.country).name)}</strong><small>${p.origin==='vk-q1'?'Архив ВК':p.byGM?'Архив государства':'Пост государства'} · ${p.period||period(state.world)}</small></div></div><span class="tag ${p.verdict?'approved':''}">${p.verdict?'Вердикт ГМа':'Публикация'}</span></div>`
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
 <div><h2>${esc(p.title)}</h2><p>${esc(intro.replace(/[#*]/g,'').slice(0,320))}</p><small>Читать публикацию →</small></div></a></article>`
}
function archivePost(p){
 const quote=p.verdict?.text?.replace(/^#Вердикт\s*/i,'')||''
 return `<article id="post-${p.id}" class="panel turn-post"><div class="split"><a href="#wall">← Все посты</a>${p.source?vkLink(p.source,p.number?'ВК · №'+p.number:'Оригинал в ВК'):''}</div>${postHeader(p)}
 <h2 class="post-title">${esc(p.title)}</h2>
 ${p.blocks.map(b=>b.kind==='text'?pretty(b.value):`<figure><a href="${imgUrl(b)}" target="_blank" rel="noopener"><img src="${imgUrl(b)}" alt="${esc(b.caption||p.title)}" loading="lazy"></a>${b.caption?'<figcaption>'+esc(b.caption)+'</figcaption>':''}</figure>`).join('')}
 ${quote?`<section class="answer"><h3>Вердикт ГМа</h3>${pretty(quote)}<div class="issue-links">${(p.references||[]).map(r=>vkLink(r.url,'Ответ №'+r.id)).join('')}</div></section>`:''}
 <div class="buttons"><a href="#wall">← К стене</a>${firstTurn(p)?'<a href="#news/2200-q1">Сводка первого хода →</a>':''}
 ${state.role==='gm'&&!state.readOnly?`<a href="#card/${p.country}">Карточка</a><button type="button" data-manage="${p.id}">Изменить</button><button type="button" class="danger" data-remove="post" data-id="${p.id}">Удалить</button>`:''}</div></article>`
}
function archiveMenu(list,id){
 const countries=[...new Set(list.map(p=>p.country))].sort((a,b)=>country(a).name.localeCompare(country(b).name,'ru'))
 return `<nav class="panel archive-menu"><h2>Государства</h2><a href="#wall">Все публикации</a>
 ${countries.map(k=>`<a href="#wall/country-${k}" ${id==='country-'+k?'aria-current="page"':''}>${flag(k)}<span>${esc(country(k).name)}</span><b>${list.filter(p=>p.country===k).length}</b></a>`).join('')}
 </nav>`
}
function render(section,id=''){
 const list=state.posts
 const chosen=list.find(p=>p.id===id)
 const visible=id.startsWith('country-')?list.filter(p=>p.country===id.slice(8)):list
 const vk=state.world.group
 const tools=`<section class="panel"><h2>Стена игры в ВК</h2>
 <p>Публикуйте ходы и читайте ответы ГМа в сообществе игры. Здесь хранится архив.</p>
 ${vk?`<a class="primary" href="${esc(vk)}" target="_blank" rel="noopener noreferrer">Открыть ВК ↗</a>`:''}
 ${state.role==='gm'&&!state.readOnly?'<div class="buttons"><button type="button" data-manage="new">Добавить в архив</button></div>':''}</section>`
 return (chosen?'':head('Игровые посты','Архив ВК · '+list.length,'Решения государств и вердикты ГМа.'))+
 `<div class="wall-grid"><div>${chosen?archivePost(chosen):visible.length?visible.map(previewPost).join(''):'<section class="panel blank-wall"><h2>В архиве пока нет публикаций</h2><a href="#wall">Все государства</a></section>'}</div>
 <div>${tools}${archiveMenu(list,id)}</div></div>`
}
export function makeWall(ctx){
 ;({root,people,head,flag,state}=ctx)
 return {render}
}
