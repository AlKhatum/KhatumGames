import {artwork} from './public/media.js'
import {archiveView,coverImage,turnWall,turnKey,byTurn,fromSummary} from './archive.js?v=4d84f0947d7b'
import {levels,phases,period,esc,stages,tensionMeter,stageLabel} from './shared.js'
const map='/KhatumGames/atlas.html#map/earth/flat',lore='/KhatumGames/atlas.html#wiki/lore',rules='/KhatumGames/atlas.html#wiki/mech/intro'
const svg=k=>`<svg class="ico-svg" aria-hidden="true"><use href="#i-${k}"/></svg>`
const date=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})
const nameOf=x=>x.kind==='summary'?'Сводка':'Событие'
const badge=(icon,label,extra='')=>`<div class="section-h"><h2>${svg(icon)}${label}</h2>${extra}</div>`
function gmTools(state){
 if(state.role!=='gm')return ''
 if(state.canPublish&&!state.readOnly)return `<div class="gm-tools"><small>Локальный редактор</small><button type="button" id="publishSite">Опубликовать на сайт</button></div>`
 if(!state.editorLink)return ''
 return `<div class="gm-tools"><small>Редактор на компьютере</small>${state.editorLink({hash:'#gm',edit:'panel',label:'Панель ГМа ↗'})}<div id="currentEdit">${pageEditor(state)}</div><small>Если не открывается, запустите «Редактор ГМа.cmd».</small></div>`
}
export function pageEditor(state){
 if(state.role!=='gm'||!state.editorLink)return ''
 const hash=globalThis.location?.hash||'#home'
 const [route,id]=hash.slice(1).split('/')
 if(route==='card')return state.cards?.[id]?.archived?'':state.editorLink({hash:'#card/'+(id||'8')+'/edit',edit:'card',label:'Правка карточки ↗'})
 if(route==='forces')return state.editorLink({hash,edit:'forces',label:'Правка войск ↗'})
 if(route==='map')return state.editorLink({hash,edit:'map',label:'Правка карты ↗'})
 if(route==='hotspots')return state.editorLink({hash:'#gm/world',label:'Состояние мира ↗'})
 if(route==='news'){
  const entry=state.events?.find(x=>x.id===id)
  return state.editorLink({hash:entry?'#gm/'+entry.kind+'/'+entry.id:'#news',label:'Правка событий ↗'})
 }
 if(route==='wall')return state.editorLink({hash,edit:state.posts?.some(p=>p.id===id)?'post':'panel',label:'Правка стены ↗'})
 return state.editorLink({hash,label:route==='states'?'Редактор стран ↗':'Правка страницы ↗'})
}
export function sidebar(state,people,section){
 const w=state.world,isGM=state.role==='gm',player=people.find(c=>c.id===state.country)
 const nav=(href,icon,name,active)=>`<a href="${href}" ${active?'class="here" aria-current="page"':''}>${svg(icon)}${name}</a>`
 const contact=(url,label,icon)=>url?`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${svg(icon)}${label} <span>↗</span></a>`:`<span class="missing" title="ГМ может добавить ссылку в настройках мира">${svg(icon)}${label}<small>—</small></span>`
 return `<a class="brand" href="#home"><img src="/KhatumGames/assets/logo.jpg" alt="">BEYOND <b>EARTH</b></a>
 <div class="rail-date"><b>${w.year} год</b><span>${period(w).split(' ')[0]} квартал · ${phases[w.phase]}</span><div class="season">${[1,2,3,4].map(i=>`<i class="${i<=w.quarter?'lit':''}"></i>`).join('')}</div></div>
 ${gmTools(state)}
 <nav class="rail-links" aria-label="Основные разделы">
 ${nav('#home','home','Главная',section==='home')}
 ${state.role!=='guest'?nav(isGM?'#card/8':'#card','my',isGM?'Карточки стран':'Моя страна',['card','forces'].includes(section)):''}${nav('#wall','article','Игровые посты',section==='wall')}
 ${nav('#news','events','События',section==='news')}${nav(map,'map','Карта мира')}${nav('#states','states','Государства',section==='states')}
 ${isGM&&!state.readOnly?nav('#economy','calc','Калькулятор',section==='economy'):''}
 ${isGM&&!state.readOnly?nav('#gm','mech','Панель ГМа',section==='gm'):''}
 <a class="rail-label" href="/KhatumGames/atlas.html#wiki/guide">Вики <span>↗</span></a>
 ${nav(lore,'lore','Лор мира')}${nav(rules,'wiki','Механики')}${nav('/KhatumGames/atlas.html#gallery','gallery','Галерея')}
 </nav>
 <div class="rail-bottom"><div class="identity">${player?`<strong><img class="flag" src="${player.flag}" alt="">${esc(player.name)}</strong>`:isGM?'<strong>Главный администратор</strong>':''}
 ${state.role==='guest'?'<button data-login="player" class="primary">Войти на сайт</button>':'<button id="leave">Выйти</button>'}</div>
 <div class="rail-contacts">${contact(w.chat,'Беседа ВК','article')}${contact(w.group,'Группа ВК','blocs')}</div>
 <a href="/KhatumGames/atlas.html#about" class="credits">Проект создан<br><strong>${esc(w.author)}</strong></a></div>`
}
function welcome(state,people){
 if(state.role==='guest')return `<section class="greeting" id="greeting"><small>Вход на сайт</small><h2>Добро пожаловать</h2>
 <button class="primary" data-login="player">${svg('my')}Войти как игрок <span>→</span></button>
 <button data-login="gm">${svg('mech')}Войти как ГМ <span>→</span></button>
 <small>${state.readOnly?'Личные карточки открываются по паролю':'Просмотр доступен без входа'}</small></section>`
 if(state.role==='gm'&&state.readOnly)return `<section class="greeting"><small>Главный администратор</small><h2>Управление игрой</h2>${state.editorLink?.({hash:'#gm',label:'Открыть редактор ГМа ↗'})||''}<a href="#card/8">Карточки стран →</a><a href="#forces/8/land">Состав войск →</a><small>Сохраните правки в редакторе и нажмите «Опубликовать на сайт».</small></section>`
 if(state.role==='gm')return `<section class="greeting"><small>Главный администратор</small><h2>Режим ГМа</h2><a href="#gm/event" class="primary">Создать событие →</a><a href="#card/8">Карточки стран →</a></section>`
 const c=people.find(x=>x.id===state.country)
 return `<section class="greeting"><small>Вы играете за государство</small><h2><img class="flag" src="${c.flag}" alt="">${esc(c.name)}</h2><a class="primary" href="#card">Моя карточка →</a>${state.world.group?`<a href="${esc(state.world.group)}" target="_blank" rel="noopener noreferrer">Стена игры в ВК ↗</a>`:''}</section>`
}
const art=(item,i)=>item.image?artwork(item.image):'/KhatumGames/assets/site/'+['c03f499ae93d7d98','6a6c53d84b73a6b9','7984f4aa0de16a58','b037dd21e215993d'][i%4]+'.jpg'
const teaser=(x,i)=>`<a class="teaser" href="${x.href||'#news/'+x.id}">
 <img src="${x.image?coverImage(x.image):art(x,i)}" loading="lazy" decoding="async" alt=""><div><small>${x.href?'Из лора мира':nameOf(x)+' · '+esc(x.period)}</small><h3>${esc(x.title)}</h3></div></a>`
const stories=[{title:'Мир после Великого Потопа',href:lore+'/chronology'},{title:'Опорные города Евразии',href:lore+'/states/sov'}]
function condition(state,people){
 const w=state.world,posts=state.posts.filter(x=>x.period===period(w))
 return `<section class="panel conditions">${badge('map','Состояние мира')}
 <div class="world-counts">
 <a href="#states"><span>${svg('states')}Игроки</span><strong>${people.length}</strong></a>
 <a href="#hotspots"><span>${svg('regions')}Горячие точки</span><strong>${w.spots.length}</strong></a>
 <a href="${posts.length?turnWall(period(w)):'#wall'}"><span>${svg('article')}Посты · ${period(w).split(' ')[0]} кв.</span><strong>${posts.length}</strong></a>
 </div>
 ${tensionMeter(w.tension)}
 ${w.spots.length?`<a class="spot-link" href="#hotspots">${w.spots.slice(0,2).map(x=>`<span><b>${esc(x.name)}</b>${x.note?' · '+esc(x.note):''}</span>`).join('')}${w.spots.length>2?'<small>Ещё '+(w.spots.length-2)+' →</small>':''}</a>`:'<p class="muted quiet">ГМ пока не отметил горячих точек.</p>'}
 </section>`
}
const plural=new Intl.PluralRules('ru')
const noun=(n,one,few,many)=>({one,few,many})[plural.select(n)]||many
function stats(summary,posts,directory){
 if(!summary)return ''
 const played=posts.filter(p=>p.period===summary.period)
 const replies=posts.filter(p=>(p.outcomePeriod||p.period)===summary.period).reduce((n,p)=>n+(p.references?.length||(!fromSummary(p)&&p.verdict?1:0)),0)
 const [year,q]=turnKey(summary.period).split('-q')
 const months=['Январь — март','Апрель — июнь','Июль — сентябрь','Октябрь — декабрь'][q-1]
 const wall=turnWall(summary.period)
 return `<nav class="turn-stats" aria-label="Итоги · ${esc(summary.period)}">
 <a href="#news/${summary.id}"><small>Итоги ${esc(summary.period.split(' ')[0])} квартала</small><b>${months?months+' '+year:esc(summary.period)}　↗</b></a>
 <a href="${wall}"><b>${played.length}</b> ${noun(played.length,'публикация','публикации','публикаций')}</a>
 <a href="${wall}"><b>${replies}</b> ${noun(replies,'ответ','ответа','ответов')} ГМа</a>
 <a href="#states/rating"><b>${directory.filter(x=>!x.archived).length}</b> в рейтинге</a>
 <a href="#states/archive"><b>${directory.filter(x=>x.archived).length}</b> в архиве</a></nav>`
}
export function home(state,people,directory=[]){
 const w=state.world,events=[...state.events].sort(byTurn),brief=events.find(x=>x.kind==='summary')
 const posts=[...state.posts].sort(byTurn)
 return `<div class="front">
 <section class="mast"><div class="mast-main">
 <div class="eyebrow"><i></i>${period(w)} <span>/</span> ${phases[w.phase]} ${w.deadline?'<time id="clock"></time>':''}</div>
 <h1>BEYOND <em>EARTH</em></h1>
 <p>Военно-политическая ролевая игра<br>о мире после Великого Потопа</p>
 <div class="mast-links"><a class="primary" href="#wall">${svg('article')}К игровым постам</a><a class="primary" href="${map}">${svg('map')}Открыть карту</a></div>
 </div>${welcome(state,people)}</section>
 ${stats(brief,posts,directory)}
 <div class="dashboard">
 <section class="panel highlights">${badge('events','Главное сейчас','<a href="#news">Все события →</a>')}
 <div class="teasers">${[...events,...stories].slice(0,2).map(teaser).join('')}</div></section>
 ${condition(state,people)}
 <section class="panel briefing">${badge('chronology','Сводка событий',`<small>${brief?esc(brief.period):period(w)}</small>`)}
 ${brief?`<h3>${esc(brief.title)}</h3><p class="clip">${esc(brief.lead||brief.text)}</p><a href="#news/${brief.id}">Читать сводку →</a>`:
 `<h3>${phases[w.phase]} · ${period(w)}</h3><p>Сводка ГМа за текущий ход ещё не опубликована. Сначала игроки описывают решения государств на стене ВК, затем ГМ выносит вердикты и подводит итоги квартала.</p><a href="/KhatumGames/atlas.html#wiki/mech/quarter/turn">Как проходит ход →</a>`}</section>
 <section class="panel last-posts">${badge('article','Игровые посты','<a href="#wall">Ко всем →</a>')}
 ${posts.length?posts.slice(0,3).map(p=>{const c=people.find(x=>x.id===p.country);return `<a class="post-link" href="#wall/${p.id}"><img class="flag" src="${c.flag}" alt=""><div><small>${esc(c.name)}</small><strong>${esc(p.title)}</strong></div></a>`}).join(''):
 `<p>Пока нет постов. Первый опубликованный ход появится здесь.</p><a href="#states">Государства игроков →</a>`}</section></div></div>`
}
export function news(state,id,sub){
 const gm=state.role==='gm'&&!state.readOnly,selected=state.events.find(x=>x.id===id)
 const entries=selected?[selected]:[...state.events].sort(byTurn)
 return `<div class="page-head"><small class="kicker">Хроника мира · ${esc(selected?.period||period(state.world))}</small><h1>${selected?nameOf(selected):'События и сводки'}</h1>
 <div class="buttons">${selected?'<a href="#news">← Все события</a>':''}${gm?'<a class="primary" href="#gm/event">Добавить событие</a><a href="#gm/summary">Написать сводку</a>':state.editorLink?.({hash:selected?'#gm/'+selected.kind+'/'+selected.id:'#news',label:selected?'Редактировать на ПК ↗':'Управление событиями ↗'})||''}</div></div>
 ${entries.map(x=>x.blocks?archiveView(x,gm,!!selected,sub):`<article class="panel news-item"><div class="split"><small>${nameOf(x)} · ${esc(x.period)} · ГМ · ${date(x.time)}</small>${gm?`<a href="#gm/${x.kind}/${x.id}">Редактировать</a>`:''}</div>
 <h2 class="post-title"><a href="#news/${x.id}">${esc(x.title)}</a></h2>${x.image?`<img alt="" src="${art(x,0)}">`:''}<p>${esc(x.text)}</p></article>`).join('')||'<section class="panel"><h2>Новости мира</h2><p>ГМ ещё не опубликовал события. До первого выпуска можно изучить историю мира.</p><a href="'+lore+'/chronology">Открыть хронологию →</a></section>'}`
}
export function spots(state){
 const w=state.world
 const f=w.fallout,t=f?.elapsed
 const advisory=f&&t<f.closures.length-1?`<section class="panel">
 <small class="kicker">${t===0?'Региональная ядерная осень':'Последствия ядерных ударов'} · III квартал 2200</small>
 <h2>Загрязнение и снабжение</h2>
 <p>Начальная тяжесть загрязнения — ${f.severity}/10. В шести районах выделены локальные пустоши. Границы зон ориентировочные. В пострадавших районах сохраняется риск новых потерь среди населения.</p>
 ${t===0?'<p>Под дымом отдельные солнечные станции теряют 5–15% выработки. При затяжном задымлении поздние культуры могут недобрать 3–7% местного урожая.</p>':''}
 ${f.freight[t]?`<p>Пока растут расходы на страхование и фрахт, доставка морем обходится в среднем на <b>${f.freight[t]}%</b> дороже. На затронутых средиземноморских маршрутах действует единая надбавка <b>${f.mediterranean[t]}%</b>. Надбавки не суммируются и касаются только стоимости перевозки.</p>`:''}
 <div class="buttons"><a href="/KhatumGames/atlas.html?impacts=1#map/earth/flat">Зоны на карте →</a><a href="#news/2200-q3-177">Хроника событий →</a></div></section>`:''
 return `<div class="page-head"><small class="kicker">Состояние мира · ${period(w)}</small><h1>Горячие точки</h1></div>
 ${advisory}
 <section class="panel conflict-list">
 <div class="conflict-heading">${tensionMeter(w.tension)}
 <div class="buttons"><a class="primary" href="/KhatumGames/atlas.html?conflict=all#map/earth/flat">Все очаги на карте</a>${state.role==='gm'&&!state.readOnly?'<a href="#gm/world">Редактировать</a>':''}</div></div>
 ${w.spots.map((x,i)=>`<article><span class="spot-order">${i+1}</span><div><div class="spot-title"><h3>${esc(x.name)}</h3>${stageLabel(x.stage)}</div><p>${esc(x.note)}</p>
 <a href="/KhatumGames/atlas.html?conflict=${i}#map/earth/flat" aria-label="${esc(x.name)} на карте">На карте →</a></div></article>`).join('')||'<p>На этот ход ГМ не отметил горячих точек.</p>'}
 </section>`
}
export function clock(w){
 const el=document.getElementById('clock')
 if(!el||!w.deadline)return
 const seconds=Math.max(0,Math.floor((Date.parse(w.deadline)-Date.now())/1000))
 const left=[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(x=>('0'+x).slice(-2)).join(':')
 el.textContent=seconds?`Осталось ${Math.floor(seconds/86400)} д. ${left}`:'Срок этапа истёк'
}
export function spotRow(x={}){
 return `<div class="spot-row" data-previous="${esc(x.name||'')}"><label>Название<input class="place" required maxlength="100" value="${esc(x.name)}"></label><label>Стадия<select class="stage"><option value="">Не задана</option>${Object.entries(stages).map(([k,name])=>`<option value="${k}" ${k===x.stage?'selected':''}>${name}</option>`).join('')}</select></label><label>Что происходит<input class="situation" maxlength="240" value="${esc(x.note)}"></label><button type="button" class="erase" aria-label="Убрать точку">×</button></div>`
}
const options=(all,index)=>all.map((x,i)=>`<option value="${i}" ${i===index?'selected':''}>${x}</option>`).join('')
export function mediaInfo(x){
 if(!x)return ''
 return `<p>Период ${esc(x.period)} · WebP до 200 КБ</p>
  <div class="line"><span>Проверено на GitHub</span><b>${x.stored} · ${(x.bytes/1000000).toFixed(2)} МБ</b></div>
  <div class="line"><span>Ожидают переноса</span><b>${x.pending}</b></div>
  <p>Архивы · ${x.archives.length?x.archives.map(esc).join(', '):'завершённых десятилетий пока нет'}</p>
  <small>${!x.connected?'Локальная проверка. Удалённое хранилище отключено.':x.issue?esc(x.issue):x.lastCheck?'Последняя проверка · '+new Date(x.lastCheck).toLocaleString('ru-RU'):'Ожидается первая проверка GitHub.'}</small>`
}
export function admin(state,mode='event',id,people=[]){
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
 <label>Уровень напряжённости<select name="tension">${options(levels.map((v,i)=>i?i+'/'+(levels.length-1)+' · '+v:v),w.tension)}</select></label>
 <h3>Горячие точки</h3><div id="spots">${w.spots.map(spotRow).join('')}</div><button type="button" id="addSpot">＋ Добавить точку</button>`:
 mode==='links'?`<h2>Ссылки и авторство</h2>
 <label>Беседа ВК<input name="chat" type="url" placeholder="https://vk.me/join/…" value="${esc(w.chat)}"></label>
 <label>Группа ВК<input name="group" type="url" placeholder="https://vk.ru/…" value="${esc(w.group)}"></label>
 <label>Кем создан проект<input name="author" required maxlength="140" value="${esc(w.author)}"></label>
 <small>Ссылки доступны всем посетителям. Оставьте поле пустым, чтобы не публиковать адрес.</small>`:
 `<h2>${old?'Редактирование':summary?'Сводка событий':'Новость от лица мира'}</h2>
 <p>${summary?'Последняя сводка появится на главной странице. Предыдущие останутся в разделе событий.':'Новость появится в разделе «Главное сейчас» и в хронике событий.'}</p>
 <label>Заголовок<input name="title" maxlength="160" required value="${esc(old?.title)}"></label>
 ${old?.blocks?'<p>Сохраните пустые строки между блоками, чтобы иллюстрации остались на месте. В таблицах разделяйте столбцы знаком «|» и сохраняйте число строк и столбцов.</p>':''}
 <label>Текст<textarea name="text" rows="${old?.blocks?18:9}" maxlength="180000" required>${esc(old?.text)}</textarea></label>
 <label>Обложка · JPEG, PNG или WebP до 10 МБ<input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label>
 ${old?.image?'<label><input type="checkbox" name="remove"> Убрать прежнюю обложку</label>':''}`}
 <div class="buttons"><button type="submit" class="primary">${['world','links'].includes(mode)||old?'Сохранить':summary?'Опубликовать сводку':'Опубликовать событие'}</button><a href="#home">Отмена</a></div>
 ${old?`<button type="button" class="danger" data-remove="news" data-id="${old.id}">Удалить публикацию</button>`:''}
 <p role="alert" id="adminError"></p></form>
 <div>${state.accessControl?`<section class="panel"><h2>Доступ игроков</h2>
 <p>Пароли назначены для <b id="assignedCount">${state.accessControl.assigned.length}</b> из ${people.length} государств.</p>
 <form id="setAccess"><label>Государство<select name="country" required><option value="">Выберите государство</option>${people.map(c=>`<option value="${c.id}">${esc(c.name)}${state.accessControl.assigned.includes(c.id)?' · назначен':''}</option>`).join('')}</select></label>
 <label>Новый пароль<input name="password" type="password" minlength="15" maxlength="128" required autocomplete="new-password"></label>
 <label>Повторите пароль<input name="repeat" type="password" required autocomplete="new-password"></label>
 <p>От 15 до 128 символов. Смена пароля завершит открытые сеансы игрока.</p>
 <button class="primary" type="submit">Назначить пароль</button><p role="status" id="accessMessage"></p></form></section>
 <section class="panel"><h2>Изображения публикаций</h2>
 <div id="mediaStats">${mediaInfo(state.accessControl.media)}</div>
 <p>В архив попадают только опубликованные иллюстрации. Перенос выполняется по расписанию.</p>
 <button type="button" id="mediaCheck" ${state.accessControl.media?.connected?'':'disabled'}>Проверить копии на GitHub</button></section>
 <section class="panel"><h2>Копия мира</h2><button id="backupNow" type="button">Скачать текущую базу</button>
 <p>Занято данными на момент обновления страницы — ${state.accessControl.used} МиБ. При ${state.accessControl.limit} МиБ загрузка новых иллюстраций приостановится. Текстовые ходы останутся доступны.</p>
 <p>Перед открытием нового квартала создаётся копия. Сохраните её на компьютере до следующей смены квартала.</p>
 <a href="/api/backup/before-turn" download>Последняя копия перед сменой квартала ↓</a></section>`:''}
 <section class="panel"><h2>Государства</h2><p>Сверяйте показатели с итогами из ВК и вносите изменения вручную.</p><a href="#card/8">Карточки стран →</a></section>
 <section class="panel"><h2>Вооружённые силы</h2><p>Обновите численность по классам, оснащение и показатели отдельных соединений.</p><a href="#forces/8/land">Состав войск →</a></section>
 <section class="panel"><h2>Публикации ГМа</h2><button type="button" data-manage="new">Добавить публикацию из ВК</button>${state.events.slice(0,5).map(x=>`<a class="post-link" href="#gm/${x.kind}/${x.id}">${esc(x.title)} ↗</a>`).join('')||'<p>Публикаций пока нет.</p>'}<a href="#news">Все события →</a></section></div></div>`
}
export async function saveAdmin(form,state,api,sendImage){
 const data=Object.fromEntries(new FormData(form)),kind=form.dataset.mode,id=form.dataset.id
 if(kind==='world'||kind==='links'){
  const values=kind==='links'?data:{year:+data.year,quarter:+data.quarter+1,phase:+data.phase,tension:+data.tension,
   deadline:data.deadline?new Date(data.deadline).toISOString():'',
   spots:[...form.querySelectorAll('.spot-row')].map(r=>({previous:r.dataset.previous,name:r.querySelector('.place').value,stage:r.querySelector('.stage').value,note:r.querySelector('.situation').value}))}
  return api('/world',{...state.world,...values})
 }else{
  const image=data.image.size?await sendImage(data.image):data.remove?'':state.events.find(x=>x.id===id)?.image
  await api('/news',{id,kind,title:data.title,text:data.text,image})
 }
}
