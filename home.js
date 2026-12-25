import {artwork} from './public/media.js'
import {archiveView} from './archive.js'
import {levels,phases,period,esc} from './shared.js'
const map='/KhatumGames/atlas.html#map/earth/flat',lore='/KhatumGames/atlas.html#wiki/lore',rules='/KhatumGames/atlas.html#wiki/mech/intro'
const svg=k=>`<svg class="ico-svg" aria-hidden="true"><use href="#i-${k}"/></svg>`
const date=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})
const nameOf=x=>x.kind==='summary'?'Сводка':'Событие'
const badge=(icon,label,extra='')=>`<div class="section-h"><h2>${svg(icon)}${label}</h2>${extra}</div>`
const totalRequests=state=>Object.values(state.forceUpdates||{}).reduce((s,c)=>s+c.pending,0)
function inbox(state){
 const rows=Object.entries(state.forceUpdates||{}).flatMap(([id,c])=>(c.inbox||[]).map(o=>({...o,id}))).sort((a,b)=>a.time-b.time)
 return `<div class="page-head"><small class="kicker">Панель ГМа · ${period(state.world)}</small><h1>Военные заявки · ${rows.length}</h1><a href="#gm">← Панель ГМа</a></div>
 <section class="panel"><h2>Все государства игроков</h2><p>Заявки появляются после отправки. Отозванные остаются только в истории страны.</p>
 ${rows.map(o=>`<div class="f-order"><div class="f-split"><b>${esc(state.cards[o.id].name)}</b><small>${esc(o.period)}</small></div>
 <h3>${esc(o.title)} · ${o.price} ПО</h3><p>${esc(o.target)}</p><a href="#forces/${o.id}/orders/${o.order}">Открыть и рассмотреть →</a></div>`).join('')||'<p>Новых заявок нет.</p>'}
 </section>`
}

export function sidebar(state,people,section){
 const w=state.world,isGM=state.role==='gm',player=people.find(c=>c.id===state.country)
 const nav=(href,icon,name,active)=>`<a href="${href}" ${active?'class="here" aria-current="page"':''}>${svg(icon)}${name}</a>`
 const contact=(url,label,icon)=>url?`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${svg(icon)}${label} <span>↗</span></a>`:`<span class="missing" title="ГМ может добавить ссылку в настройках мира">${svg(icon)}${label}<small>—</small></span>`
 return `<a class="brand" href="#home"><img src="/KhatumGames/assets/logo.jpg" alt="">BEYOND <b>EARTH</b></a>
 <div class="rail-date"><b>${w.year} год</b><span>${period(w).split(' ')[0]} квартал · ${phases[w.phase]}</span><div class="season">${[1,2,3,4].map(i=>`<i class="${i<=w.quarter?'lit':''}"></i>`).join('')}</div></div>
 <nav class="rail-links" aria-label="Основные разделы">
 ${nav('#home','home','Главная',section==='home')}
 ${state.role!=='guest'?nav(isGM?'#card/8':'#card','my',isGM?'Карточки стран':'Моя страна',['card','forces'].includes(section)):''}${nav('#wall','article','Игровые посты',['wall','verdict','editor','preview'].includes(section))}
 ${nav('#news','events','События',section==='news')}${nav(map,'map','Карта мира')}${nav('#states','states','Государства',section==='states')}
 ${state.role!=='guest'?nav('#economy','calc','Калькулятор',section==='economy'):''}
 ${isGM?nav('#gm','mech','Панель ГМа',section==='gm'&&location.hash!=='#gm/inbox')+nav('#gm/inbox','article','Заявки · <span id="inboxCount">'+totalRequests(state)+'</span>',location.hash==='#gm/inbox'):''}
 <a class="rail-label" href="/KhatumGames/atlas.html#wiki/guide">Вики <span>↗</span></a>
 ${nav(lore,'lore','Лор мира')}${nav(rules,'wiki','Механики')}${nav('/KhatumGames/atlas.html#gallery','gallery','Галерея')}
 </nav>
 <div class="rail-bottom"><div class="identity">${player?`<strong><img class="flag" src="${player.flag}" alt="">${player.name}</strong>`:isGM?'<strong>Главный администратор</strong>':''}
 ${state.readOnly?'<small>Вход временно закрыт</small>':state.role==='guest'?'<button data-login="player" class="primary">Войти на сайт</button>':'<button id="leave">Выйти</button>'}</div>
 <div class="rail-contacts">${contact(w.chat,'Беседа ВК','article')}${contact(w.group,'Группа ВК','blocs')}</div>
 <a href="/KhatumGames/atlas.html#about" class="credits">Проект создан<br><strong>${esc(w.author)}</strong></a></div>`
}
function welcome(state,people){
 if(state.readOnly)return `<section class="greeting" id="greeting"><small>Гостевой доступ</small><h2>Добро пожаловать</h2>
 <a class="primary" href="#news">${svg('events')}Сводка событий →</a>
 <a href="#states">${svg('states')}Государства →</a>
 <small>Вход игроков и ГМа временно закрыт</small></section>`
 if(state.role==='guest')return `<section class="greeting" id="greeting"><small>Вход на сайт</small><h2>Добро пожаловать</h2>
 <button class="primary" data-login="player">${svg('my')}Войти как игрок <span>→</span></button>
 <button data-login="gm">${svg('mech')}Войти как ГМ <span>→</span></button>
 <small>Просмотр доступен без входа</small></section>`
 if(state.role==='gm')return `<section class="greeting"><small>Главный администратор</small><h2>Режим ГМа</h2><a href="#gm/event" class="primary">Создать событие →</a><a href="#wall/pending">На рассмотрении · ${state.posts.filter(p=>!p.verdict).length}</a></section>`
 const c=people.find(x=>x.id===state.country)
 return `<section class="greeting"><small>Вы играете за государство</small><h2><img class="flag" src="${c.flag}" alt="">${c.name}</h2><a href="#editor" class="primary">Написать пост →</a><a href="#card">Моя карточка →</a></section>`
}
const art=(item,i)=>item.image?artwork(item.image):'/KhatumGames/assets/site/'+['c03f499ae93d7d98','6a6c53d84b73a6b9','7984f4aa0de16a58','b037dd21e215993d'][i%4]+'.jpg'
const teaser=(x,i)=>`<a class="teaser" href="${x.href||'#news/'+x.id}">
 <img src="${art(x,i)}" alt=""><div><small>${x.href?'Из лора мира':nameOf(x)+' · '+esc(x.period)}</small><h3>${esc(x.title)}</h3></div></a>`
const stories=[{title:'Мир после Великого Потопа',href:lore+'/chronology'},{title:'Опорные города Евразии',href:lore+'/states/sov'}]
function condition(state,people){
 const w=state.world
 return `<section class="panel conditions">${badge('map','Состояние мира')}
 <div class="world-counts">
 <a href="#states"><span>${svg('states')}Игроки</span><strong>${people.length}</strong></a>
 <a href="#hotspots"><span>${svg('regions')}Горячие точки</span><strong>${w.spots.length}</strong></a>
 <a href="#wall"><span>${svg('article')}Посты · ${period(w).split(' ')[0]} кв.</span><strong>${state.posts.filter(x=>x.period===period(w)).length}</strong></a>
 </div>
 <div class="level split"><span>Напряжённость</span><b data-level="${w.tension}">${levels[w.tension]}</b></div>
 <div class="gauge">${[1,2,3,4,5].map(i=>`<i class="${w.tension>=i?'lit':''}"></i>`).join('')}</div>
 ${w.spots.length?`<a class="spot-link" href="#hotspots">${w.spots.slice(0,2).map(x=>`<span><b>${esc(x.name)}</b>${x.note?' · '+esc(x.note):''}</span>`).join('')}${w.spots.length>2?'<small>Ещё '+(w.spots.length-2)+' →</small>':''}</a>`:'<p class="muted quiet">ГМ пока не отметил горячих точек.</p>'}
 </section>`
}
export function home(state,people,directory=[]){
 const played=state.posts.filter(p=>p.origin==='vk-q1')
 const w=state.world,events=state.events.filter(x=>x.kind==='event'||x.blocks),brief=state.events.find(x=>x.kind==='summary')
 return `<div class="front">
 <section class="mast"><div class="mast-main">
 <div class="eyebrow"><i></i>${period(w)} <span>/</span> ${phases[w.phase]} ${w.deadline?'<time id="clock"></time>':''}</div>
 <h1>BEYOND <em>EARTH</em></h1>
 <p>Военно-политическая ролевая игра<br>о мире после Великого Потопа</p>
 <div class="mast-links"><a class="primary" href="#wall">${svg('article')}К игровым постам</a><a class="primary" href="${map}">${svg('map')}Открыть карту</a></div>
 </div>${welcome(state,people)}</section>
 ${played.length?`<nav class="turn-stats" aria-label="Итоги первого квартала"><a href="#news/2200-q1"><small>Итоги I квартала</small><b>Январь — март 2200　↗</b></a><a href="#wall"><b>${played.length}</b> публикаций</a><a href="#wall"><b>${played.reduce((n,p)=>n+(p.references?.length||0),0)}</b> ответов ГМа</a><a href="#states/rating"><b>${directory.filter(x=>!x.archived).length}</b> в рейтинге</a><a href="#states/archive"><b>${directory.filter(x=>x.archived).length}</b> в архиве</a></nav>`:''}
 <div class="dashboard">
 <section class="panel highlights">${badge('events','Главное сейчас','<a href="#news">Все события →</a>')}
 <div class="teasers">${[...events,...stories].slice(0,2).map(teaser).join('')}</div></section>
 ${condition(state,people)}
 <section class="panel briefing">${badge('chronology','Сводка событий',`<small>${brief?esc(brief.period):period(w)}</small>`)}
 ${brief?`<h3>${esc(brief.title)}</h3><p class="clip">${esc(brief.lead||brief.text)}</p><a href="#news/${brief.id}">Читать сводку →</a>`:
 `<h3>${phases[w.phase]} · ${period(w)}</h3><p>Сводка ГМа за текущий ход ещё не опубликована. Сначала игроки описывают решения государств, затем ГМ выносит вердикты и подводит итоги квартала.</p><a href="/KhatumGames/atlas.html#wiki/mech/quarter/turn">Как проходит ход →</a>`}</section>
 <section class="panel last-posts">${badge('article','Игровые посты','<a href="#wall">Ко всем →</a>')}
 ${state.posts.length?state.posts.slice(0,3).map(p=>{const c=people.find(x=>x.id===p.country);return `<a class="post-link" href="#wall/${p.id}"><img class="flag" src="${c.flag}" alt=""><div><small>${c.name}</small><strong>${esc(p.title)}</strong></div></a>`}).join(''):
 `<p>Пока нет постов. Первый опубликованный ход появится здесь.</p>${state.role==='player'?'<a href="#editor">Написать пост →</a>':'<a href="#states">Государства игроков →</a>'}`}</section></div></div>`
}
export function news(state,id){
 const gm=state.role==='gm',selected=state.events.find(x=>x.id===id)
 const entries=selected?[selected]:state.events
 return `<div class="page-head"><small class="kicker">Хроника мира · ${esc(selected?.period||period(state.world))}</small><h1>${selected?nameOf(selected):'События и сводки'}</h1>
 <div class="buttons">${selected?'<a href="#news">← Все события</a>':''}${gm?'<a class="primary" href="#gm/event">Добавить событие</a><a href="#gm/summary">Написать сводку</a>':''}</div></div>
 ${entries.map(x=>x.blocks?archiveView(x,gm,!!selected):`<article class="panel news-item"><div class="split"><small>${nameOf(x)} · ${esc(x.period)} · ГМ · ${date(x.time)}</small>${gm?`<a href="#gm/${x.kind}/${x.id}">Редактировать</a>`:''}</div>
 <h2 class="post-title"><a href="#news/${x.id}">${esc(x.title)}</a></h2>${x.image?`<img alt="" src="${art(x,0)}">`:''}<p>${esc(x.text)}</p></article>`).join('')||'<section class="panel"><h2>Новости мира</h2><p>ГМ ещё не опубликовал события. До первого выпуска можно изучить историю мира.</p><a href="'+lore+'/chronology">Открыть хронологию →</a></section>'}`
}
export function spots(state){
 return `<div class="page-head"><small class="kicker">Состояние мира</small><h1>Горячие точки</h1></div><section class="panel">
 ${state.world.spots.map((x,i)=>`<h3>${esc(x.name)}</h3><p>${esc(x.note)}</p><a href="/KhatumGames/atlas.html?conflict=${i}#map/earth/flat">На карте →</a>`).join('')||'<p>На этот ход ГМ не отметил горячих точек.</p>'}
 <div class="buttons"><a class="primary" href="${map}">Открыть карту</a>${state.role==='gm'?'<a href="#gm/world">Редактировать</a>':''}</div></section>`
}
export function clock(w){
 const el=document.getElementById('clock')
 if(!el||!w.deadline)return
 const seconds=Math.max(0,Math.floor((Date.parse(w.deadline)-Date.now())/1000))
 const left=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(x=>('0'+x).slice(-2)).join(':')
 el.textContent=seconds?`Осталось ${Math.floor(seconds/86400)} д. ${left}`:'Срок этапа истёк'
}
export function spotRow(x={}){
 return `<div class="spot-row" data-previous="${esc(x.name||'')}"><label>Название<input class="place" required maxlength="100" value="${esc(x.name)}"></label><label>Что происходит<input class="situation" maxlength="240" value="${esc(x.note)}"></label><button type="button" class="erase" aria-label="Убрать точку">×</button></div>`
}
const options=(all,index)=>all.map((x,i)=>`<option value="${i}" ${i===index?'selected':''}>${x}</option>`).join('')
export function admin(state,mode='event',id){
 if(mode==='inbox')return inbox(state)
 const w=state.world,old=state.events.find(x=>x.id===id),summary=mode==='summary'
 const deadline=w.deadline?new Date(Date.parse(w.deadline)-new Date(w.deadline).getTimezoneOffset()*60000).toISOString().slice(0,16):''
 return `<div class="page-head"><small class="kicker">${period(w)} · ${phases[w.phase]}</small><h1>Панель ГМа</h1></div>
 <div class="manage-tabs">${[['event','Событие'],['summary','Сводка'],['world','Состояние мира'],['links','Контакты']].map(([k,v])=>`<a href="#gm/${k}" class="${mode===k?'active':''}">${v}</a>`).join('')}</div>
 <div class="wall-grid"><form class="panel" id="admin" data-mode="${mode}" data-id="${old?.id||''}">
 ${mode==='world'?`<h2>Параметры хода</h2><div class="fields">
 <label>Игровой год<input name="year" type="number" min="2200" max="9999" required value="${w.year}"></label>
 <label>Квартал<select name="quarter">${options(['I','II','III','IV'],w.quarter-1)}</select></label>
 <label>Этап<select name="phase">${options(phases,w.phase)}</select></label>
 <label>Срок этапа по местному времени<input name="deadline" type="datetime-local" value="${deadline}"></label></div>
 <small>Без даты отсчёт скрыт. При открытии нового квартала сайт начислит 10 АВ с переносом до 3, зачислит налоги компаний и введёт одобренные постройки. Бюджет гражданских ПО на новый ход задаёт ГМ.</small>
 <label>Уровень напряжённости<select name="tension">${options(levels,w.tension)}</select></label>
 <h3>Горячие точки</h3><div id="spots">${w.spots.map(spotRow).join('')}</div><button type="button" id="addSpot">＋ Добавить точку</button>`:
 mode==='links'?`<h2>Ссылки и авторство</h2>
 <label>Беседа ВК<input name="chat" type="url" placeholder="https://vk.me/join/…" value="${esc(w.chat)}"></label>
 <label>Группа ВК<input name="group" type="url" placeholder="https://vk.ru/…" value="${esc(w.group)}"></label>
 <label>Кем создан проект<input name="author" required maxlength="140" value="${esc(w.author)}"></label>
 <small>Ссылки доступны всем посетителям. Оставьте поле пустым, чтобы не публиковать адрес.</small>`:
 `<h2>${old?'Редактирование':summary?'Сводка событий':'Новость от лица мира'}</h2>
 <p>${summary?'Последняя сводка появится на главной странице. Предыдущие останутся в разделе событий.':'Новость появится в разделе «Главное сейчас» и в хронике событий.'}</p>
 <label>Заголовок<input name="title" maxlength="160" required value="${esc(old?.title)}"></label>
 ${old?.blocks?'<p>Иллюстрации привязаны к абзацам. Сохраните двойные переносы между ними при правке текста.</p>':''}
 <label>Текст<textarea name="text" rows="9" maxlength="60000" required>${esc(old?.text)}</textarea></label>
 <label>Обложка · JPEG, PNG или WebP до 8 МБ<input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label>
 ${old?.image?'<label><input type="checkbox" name="remove"> Убрать прежнюю обложку</label>':''}`}
 <div class="buttons"><button type="submit" class="primary">${['world','links'].includes(mode)||old?'Сохранить':summary?'Опубликовать сводку':'Опубликовать событие'}</button><a href="#home">Отмена</a></div>
 ${old?`<button type="button" class="danger" data-remove="news" data-id="${old.id}">Удалить публикацию</button>`:''}
 <p role="alert" id="adminError"></p></form>
 <div><section class="panel"><h2>Государства</h2><p>Проверяйте показатели, читайте записки игроков и выносите вердикты.</p><a href="#card/8">Карточки стран →</a></section>
 <section class="panel"><h2>Заявки вооружённых сил</h2><a href="#gm/inbox">Общая очередь · ${totalRequests(state)} →</a>${Object.entries(state.forceUpdates||{}).filter(([,v])=>v.pending).map(([id,v])=>`<a class="post-link" href="#forces/${id}/orders">${esc(state.cards[id].name)} · ${v.pending} →</a>`).join("")||"<p>Все заявки рассмотрены.</p>"}<a href="#forces/8">Состав войск →</a></section>
 <section class="panel"><h2>Вердикты</h2><p>Ожидают рассмотрения · ${state.posts.filter(p=>!p.verdict).length}</p><a href="#wall/pending">К постам игроков →</a></section>
 <section class="panel"><h2>Публикации ГМа</h2><button type="button" data-manage="new">Добавить пост за страну</button>${state.events.slice(0,5).map(x=>`<a class="post-link" href="#gm/${x.kind}/${x.id}">${esc(x.title)} ↗</a>`).join('')||'<p>Публикаций пока нет.</p>'}<a href="#news">Все события →</a></section></div></div>`
}
export async function saveAdmin(form,state,api,sendImage){
 const data=Object.fromEntries(new FormData(form)),kind=form.dataset.mode,id=form.dataset.id
 if(kind==='world'||kind==='links'){
  const values=kind==='links'?data:{year:+data.year,quarter:+data.quarter+1,phase:+data.phase,tension:+data.tension,
   deadline:data.deadline?new Date(data.deadline).toISOString():'',
   spots:[...form.querySelectorAll('.spot-row')].map(r=>({previous:r.dataset.previous,name:r.querySelector('.place').value,note:r.querySelector('.situation').value}))}
  await api('/world',{...state.world,...values})
 }else{
  const image=data.image.size?await sendImage(data.image):data.remove?'':state.events.find(x=>x.id===id)?.image
  await api('/news',{id,kind,title:data.title,text:data.text,image})
 }
}
