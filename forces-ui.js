import {esc} from './shared.js'
import {show as n} from './measures.js'
const branches={land:'Сухопутные войска',sea:'Военно-морские силы',air:'Авиация',orders:'Заявки и усиление'}
const art={
 land:'M3 15h25l-3 5H6z M7 15l3-6h10l4 6M16 9V6h12M7 23h18',
 sea:'M2 14l14-4 14 4-6 7H8z M9 12V6h14v6 M16 6V2 M3 25q3-3 6 0t6 0 6 0 7 0',
 air:'M16 1l2 3 1 7 11 7v3l-11-3v5l4 3v2l-7-2-7 2v-2l4-3v-5L2 21v-3l11-7 1-7z',
 orders:'M7 4h18v23H7z M12 2h8v4h-8z M11 12h10M11 17h10M11 22h6'
}
const badge=k=>`<svg width="32" height="30" viewBox="0 0 32 30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${art[k]}"/></svg>`
const sum=(list,fn)=>list.reduce((s,x)=>s+fn(x),0)
const countBy=(xs,fn,weight=()=>1)=>{
 const result=new Map()
 for(const x of xs)result.set(fn(x),(result.get(fn(x))||0)+weight(x))
 return [...result].sort((a,b)=>b[1]-a[1])
}
const block=(label,n)=>`<span><small>${esc(label)}</small><b>${esc(n)}</b></span>`
const options=(rows,value)=>rows.map(([k,label])=>`<option value="${esc(k)}" ${String(k)===String(value)?'selected':''}>${esc(label)}</option>`).join('')
const unitLabel=u=>[u.name,u.branch==='land'?u.type:u.group||'',u.branch==='air'?u.parts[0].type:''].filter(Boolean).join(' · ')
const statuses={withdrawn:'Отозвано игроком',building:'Строится',pending:'На рассмотрении',approved:'Одобрено · ожидает ввода',done:'Установлено',rejected:'Отклонено',expired:'Срок истёк',active:'Задача назначена',finished:'Задача завершена'}
const listRows=rows=>rows.map(([k,v])=>`<div class="f-line"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')
const dict=rows=>`<dl>${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`
function guide(f){
 const d=f.manual
 return `<details class="f-manual"><summary>Формуляр · ${esc(d.name)} <span>8 профилей</span></summary>
 <p class="kicker">${esc(d.caption)}</p>${d.intro.map(x=>`<p>${esc(x)}</p>`).join('')}${dict(d.spec)}
 ${[['Профили применения',[],d.roles],...d.sections].map(([title,intro,items])=>`<details><summary>${esc(title)}</summary>${intro.map(x=>`<p>${esc(x)}</p>`).join('')}${dict(items)}</details>`).join('')}</details>`
}
const precise=x=>Number(x).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})
const readSchedule=host=>[0,1,2].map(m=>Array.from(host.querySelectorAll(`[data-month="${m}"]`)).filter(s=>s.value!=='').map(s=>+s.value))
function missionSummary(u,plan){
 if(!u)return ''
 return plan.map((row,m)=>{
  const shares=row.map((task,i)=>{
   const parts=u.parts.filter((_,k)=>k%row.length===i)
   return `${esc(u.tasks[task])} · ${sum(parts,p=>p.count)}`
  })
  return `<div class="f-line"><b>${m+1} мес.</b><span>${shares.join('　/　')||'Без вылета'}${u.followers[m].length?' · ведомых '+u.followers[m].length:''}</span></div>`
 }).join('')
}
function missionPanel(f,u,gm){
 const current=f.orders.find(o=>o.mission!==undefined&&['active','pending'].includes(o.status)&&o.targets.includes(u.id))
 const editable=!gm&&!current
 const plan=current?.plan||[0,1,2].map(()=>current?[current.mission]:[])
 const choices=[['','Без задачи'],...u.tasks.map((t,i)=>[i,t])]
 return `<section class="f-task"><h3>План вылетов на квартал</h3>${current?`<strong>${statuses[current.status]}</strong>`:''}
 <p>${u.parts.length===1?'В крыле одна эскадрилья. Доступна одна задача за месяц.':'До двух задач в месяц. Сайт делит эскадрильи между ними по очереди.'} Свободный месяц можно оставить без вылетов.</p>
 ${editable?[0,1,2].map(m=>`<div class="f-month"><b>${m+1} мес.</b>${[0,1].slice(0,u.parts.length).map(j=>`<select aria-label="Месяц ${m+1}, задача ${j+1}" data-month="${m}">${options(choices,'')}</select>`).join('')}</div>`).join(''):''}
 <div id="missionText">${missionSummary(u,plan)}</div>
 ${u.multirole?`<p>На пару бортов выделяется один свободный БПЛА. Занятые в собственных вылетах БПЛА исключаются в этом месяце. Парк — ${f.pool} БПЛА.</p>`:''}
 ${editable?'<button type="button" data-do="mission">Отправить план ГМу · 0 ПО</button>':current?.status==='pending'&&!gm?`<div data-order="${current.id}"><button data-do="withdraw">Отозвать заявку</button></div>`:''}</section>`
}
function yardPanel(f){
 const groups=f.units.filter(u=>u.branch==='sea')
 return `<details class="panel f-yard"><summary>Верфь · заказать корабль или эскадру</summary>
 <p>Свободно ${n(f.budget.free)} военных ПО. Полная цена списывается при одобрении. Корабли входят в состав только по завершении строительства.</p>
 <div class="f-yard-form"><label>Проект<select id="f-project">${[true,false].map(group=>`<optgroup label="${group?'Готовые формирования':'Отдельные корабли'}">${options(f.shipyard.filter(x=>x.group===group).map(o=>[o.id,`${o.title} · ${o.price} ПО`]),'')}</optgroup>`).join('')}</select></label>
 <label hidden id="dest-label">Назначение<select id="f-dest">${options([['','Новая отдельная группа'],...groups.map(g=>[g.id,g.name])],'')}</select></label>
 <label hidden id="amount-label">Количество<input type="number" min="1" max="100" step="1" value="1" id="f-amount"></label></div>
 <div id="yard-quote"></div><button class="primary" data-do="ship">Отправить заказ ГМу</button></details>`
}
function yardQuote(f,query){
 const item=f.shipyard.find(x=>x.id===query('#f-project').value)
 query('#dest-label').hidden=query('#amount-label').hidden=item.group
 const amount=item.group?1:query('#f-amount').valueAsNumber
 const cost=item.price*amount
 const valid=Number.isInteger(amount)&&amount>0&&amount<=100
 query('#yard-quote').innerHTML=valid?`<p>${item.group?esc(item.composition):amount+' × '+esc(item.title)}</p>
 <div class="f-facts">${block('Кораблей',item.count*amount)}${block('Полная цена',n(cost)+' ПО')}${block('Срок',item.turns+' кв.')}${block('Содержание',n(item.upkeep*amount)+' ПО/кв.')}</div>
 ${cost>f.budget.free?`<p>Не хватает ${n(cost-f.budget.free)} ПО.</p>`:''}`:'<p>Укажите от 1 до 100 кораблей.</p>'
 query('[data-do="ship"]').disabled=!valid||cost>f.budget.free
}

function detailRows(u,f){
 if(u.branch==='land')return `<h3>${u.slots.some(x=>x.status==='done')?'Оснащение с усилением':'Штатное оснащение'}</h3><div class="f-gear">${listRows(Object.entries(u.gear).map(([k,v])=>[k,n(v)]))}</div><p>Тактические аппараты подразделений входят в штат дивизии и учитываются отдельно от авиации.</p>`
 const air=u.branch==='air'
 return `<h3>${air?'Эскадрильи':'Корабельный состав'}</h3>`+u.parts.map((p,j)=>{
  const serial=i=>'№ '+String(i).padStart(3,'0')
  const escorts=u.multirole?u.followers.map((xs,m)=>xs.slice(j*6,j*6+Math.ceil(p.count/2)).length?`<p>${m+1} мес. · Ведомые БПЛА ${xs.slice(j*6,j*6+Math.ceil(p.count/2)).map(serial).join(', ')}</p>`:'').join(''):''
  return `<details class="f-part"><summary>${air?`${j+1}-я эскадрилья · `:''}${esc(p.type)} × ${n(p.count)}${p.repair?` · в ремонте ${p.repair}`:''}</summary>
  <div class="f-numbers">${Array.from({length:Math.min(p.count,500)},(_,i)=>{
   const escort=u.category==='БПЛА'?f.units.filter(x=>x.multirole).flatMap(x=>x.followers.map((xs,m)=>xs.includes(p.first+i)?(m+1)+' мес. · '+x.name:'').filter(Boolean)).join(', '):''
   return `<span class="${i<p.repair?'repair':''}">${serial(p.first+i)}${i<p.repair?' · ремонт':escort?' · '+esc(escort):''}</span>`
  }).join('')}${p.count>500?`<span>… до ${serial(p.first+p.count-1)}</span>`:''}</div>
  ${escorts}</details>`
 }).join('')+`<p>Номера условные, присвоены в пределах класса. Раскройте строку для поштучного списка.</p>`
}
function comparison(list){
 return `<details class="f-compare"><summary>Сравнить соединения · ${list.length}</summary>
 <div class="f-scroll"><div class="f-compare-line"><span>Соединение</span><span>Кач.</span><span>Оснащ.</span><span>Опыт</span><span>Готов.</span></div>
 ${list.map(u=>`<button class="f-compare-line" data-unit="${u.id}"><span>${esc(unitLabel(u))}${u.group?`<small>${esc(u.group)} · ${esc(u.categoryName)}</small>`:''}</span><b>${u.grade}<small>${precise(u.points)}</small></b><span>${precise(u.equipment)}</span><span>${precise(u.experience)}</span><span>${precise(u.readiness)}%</span></button>`).join('')}</div>
 </details>`
}

function detail(u,f,gm){
 const air=u.branch==='air',land=u.branch==='land'
 const fields=[['experience','Опыт',u.experience],['equipment','Оснащение без модулей',u.base],['readiness','Готовность, %',u.readiness]]
 return `<div class="f-unit-head"><div><small>${esc((land?u.group:u.type)+' · '+u.categoryName)}</small><h2 dir="auto">${esc(u.name)}</h2>${u.translation&&u.translation!==u.name?`<small>${esc(u.translation)}</small>`:''}<strong>${esc(land?u.type:air?u.parts[0].type:'Кораблей в составе · '+u.count)}</strong></div>
 <div class="f-grade"><b>${u.grade}</b><small>${precise(u.points)} / 100</small></div></div>
 ${u.context?`<p>${esc(u.context)}</p>`:''}${u.role?`<p>${esc(u.role)}</p>`:''}
 <div class="f-facts">${block('Опыт',precise(u.experience))}${block('Оснащение',precise(u.equipment))}${block('Готовность',precise(u.readiness)+'%')}${block('Мирный квартал',u.upkeep+' ПО')}</div>
 <details class="f-hint"><summary>Как получена оценка ${u.grade} · ${precise(u.points)} из 100</summary>
 <p>Оснащение даёт 60% оценки, опыт — 40%. Округление до сотых. Готовность меняется отдельно. Оснащение до улучшений — ${u.base}, модули дают +${u.gain}, общий предел — 100.</p><p>I от 0　 II от 30　 III от 50　 IV от 70　 V от 85</p>
 <p>Для начальной оценки взяты тип части, специализация, технологии, прежний опыт войск и события первого квартала. ГМ может уточнить их для каждого соединения.</p></details>
 ${land?`<div class="f-people">${listRows([['Людей в мирное время',n(u.people*.7)],['Полный штат людей',n(u.people)],['Создание',n(u.cost)+' ПО']])}</div>`:''}
 ${u.multirole?guide(f):''}
 ${detailRows(u,f)}
 ${air?missionPanel(f,u,gm):''}
 <div class="f-split"><h3>Модули · ${u.slots.length} / 4</h3>${gm?'':`<button data-do="start" ${u.slots.length>=4?'disabled':''}>Усилить →</button>`}</div>
 <div class="f-slots">${Array.from({length:4},(_,i)=>{
  const slot=u.slots[i]
  const m=slot&&f.modules.find(m=>m.id===slot.module)
  return slot?`<span class="${slot.status}">${esc(m.name)}<small>${statuses[slot.status]} · +${m.gain}</small><small>${esc(m.description)}</small></span>`:`<span>＋ Место ${i+1}</span>`
 }).join('')}</div>
 ${gm?`<details class="f-task"><summary>Уточнить показатели · ГМ</summary><div class="f-stats">${fields.map(([id,name,v])=>`<label>${name}<input type="number" min="0" max="100" step="0.01" id="f-${id}" value="${v}"></label>`).join('')}</div><button data-do="stats">Сохранить показатели</button></details>`:''}`
}
function classSummary(units,tab){
 if(tab==='land')return [['Армий',new Set(units.map(u=>u.group)).size],['Дивизий',units.length],['Полный штат',sum(units,u=>u.people)]]
 if(tab==='sea')return [['Эскадр',units.filter(u=>u.type.includes('эскадра')).length],['Отдельных групп',units.filter(u=>u.type.includes('группа')).length],['В ремонте',sum(units,u=>sum(u.parts,p=>p.repair))]]
 return ['Самолёты','Вертолёты','БПЛА'].map(category=>[category,sum(units.filter(u=>u.category===category),u=>u.count)])
}
function breakdown(tab,units,filter,f){
 const land=tab==='land',air=tab==='air'
 const rows=land?countBy(units,u=>u.type):countBy(units.flatMap(u=>u.parts),p=>p.type,p=>p.count)
 const max=rows[0]?.[1]||1
 return `<div class="panel f-breakdown"><div class="f-split"><h2>${land?'Дивизии':air?'Парк авиации':'Классы кораблей'}</h2><button data-do="all" ${filter?'':'disabled'}>Все</button></div>
 <div class="f-facts">${classSummary(units,tab).map(([k,v])=>block(k,n(v))).join('')}</div>
 ${land?`<p>Механизированных всего — ${sum(units,u=>+u.type.startsWith('Механизированная'))}. Танковых — ${sum(units,u=>+u.type.startsWith('Танковая'))}.</p>`:air?`<p>Авиакрыльев — ${units.length} · эскадрилий — ${sum(units,u=>u.parts.length)}.</p>`:`<p>Включая суда обеспечения и корабли в ремонте.</p>`}
 ${rows.map(([type,v])=>`<button class="f-bar" data-class="${esc(type)}" aria-pressed="${type===filter}"><span>${esc(type)}</span><b>${n(v)}</b><i style="width:${100*v/max}%"></i></button>`).join('')}
 ${tab==='sea'&&f.fleet?`<p class="f-notice">${esc(f.fleet)}</p>`:''}
 ${!land?`<details><summary>По типам формирований</summary>${listRows(countBy(units,u=>u.type))}</details>`:''}
 <p>Выберите класс для фильтрации списка. Численность взята из карточки. Распределение и штатное оснащение расчётные.</p></div>`
}

function finances(f,gm){
 const {upkeep,output,limit,custom,spent,free}=f.budget
 return `<section class="panel f-budget"><div class="f-split"><h2>Военные ПО · ${esc(f.period)}</h2><strong>Свободно ${n(free)} ПО</strong></div>
 <div class="f-facts">${[['Выпуск',output],['Содержание',upkeep],[custom?'Лимит ГМа':'На улучшения',limit],['Одобрено',spent]].map(([k,v])=>block(k,n(v))).join('')}</div>
 <p>Из выпуска вычитается мирное содержание. ${custom?'На этот квартал действует лимит ГМа. ':''}${upkeep>output?'На содержание недостаёт '+n(upkeep-output)+' ПО. ':''}Затраты учитываются один раз при одобрении. Ввод модулей при открытии следующего квартала.</p>
 ${gm?`<details><summary>Изменить бюджет на квартал</summary><label>Общий лимит с учётом уже одобренных заявок<input type="number" step="1" min="${spent}" id="f-limit" value="${limit}"></label>
 <div class="buttons"><button data-do="limit">Сохранить</button><button data-do="auto">Вернуть расчёт</button></div></details>`:''}</section>`
}
function ordering(f,branch,mod,selected){
 const ms=f.modules.filter(m=>m.branch===branch),m=ms.find(m=>m.id===mod)||ms[0]
 return `<section class="panel f-create"><h2>Заявка на усиление</h2>
 <label>Род войск<select id="orderBranch">${options(['land','sea','air'].map(k=>[k,branches[k]]),branch)}</select></label>
 <label>Модуль<select id="module">${options(ms.map(x=>[x.id,x.name+' · '+x.cost+' ПО']),m.id)}</select></label>
 <p class="f-notice">${esc(m.description)}. Оснащение +${m.gain} пунктов, максимум 100. Один модуль каждого вида на соединение.</p>
 <div class="f-split"><h3>Соединения</h3><button data-do="clear">Снять выбор</button></div>
 <input id="f-query" type="search" placeholder="Поиск по названию или типу" aria-label="Поиск соединений">
 <div class="f-pick">${f.units.filter(u=>u.branch===branch).map(u=>{
  const locked=u.slots.length>=4||u.slots.some(s=>s.module===m.id)
  return `<label><input type="checkbox" class="f-target" value="${u.id}" ${locked?'disabled':selected.has(u.id)?'checked':''}><span>${esc(unitLabel(u))}<small>${locked?'Уже заказано или нет мест':`${u.slots.length}/4 · оснащение ${precise(u.equipment)} → ${precise(Math.min(100,u.equipment+m.gain))}`}</small></span></label>`
 }).join('')||'<p>У страны нет таких соединений.</p>'}</div>
 <div id="f-quote"></div><button class="primary" data-do="request">Отправить заявку ГМу</button></section>`
}
function journal(f,gm){
 return `<section class="panel f-journal"><h2>${gm?'На рассмотрении и в архиве':'Мои заявки и задачи'}</h2>
 ${f.orders.map(o=>`<div class="f-order" data-order="${o.id}"><div class="f-split"><small>${esc(o.period)}</small><b>${statuses[o.status]}</b></div>
 <h3>${esc(o.title)} · ${n(o.price)} ПО</h3><p>${o.names.map(esc).join('<br>')}</p>
 ${o.module?`<p>${esc(f.modules.find(x=>x.id===o.module).description)} · +${f.modules.find(x=>x.id===o.module).gain} к оснащению. ${['expired','rejected'].includes(o.status)?'':'Ввод — '+esc(o.delivery)+'.'}</p>`:''}
  ${o.vessel?`<p>Кораблей — ${o.hulls}. Срок — ${o.turns} кв. Ввод — ${esc(o.delivery)}. Содержание — ${o.upkeep} ПО/кв.</p>`:''}
 ${o.mission!==undefined?missionSummary(f.units.find(x=>x.id===o.targets[0]),o.plan||[0,1,2].map(()=>[o.mission])):''}
 ${!gm&&o.status==='pending'?'<button data-do="withdraw">Отозвать заявку</button>':''}
 ${o.comment?`<p class="f-notice">ГМ · ${esc(o.comment)}</p>`:''}
 ${gm&&o.status==='pending'?`<label>Комментарий игроку<textarea maxlength="500" rows="2" placeholder="При отказе укажите причину"></textarea></label>
 ${o.price>f.budget.free?'<p>Недостаточно свободных ПО.</p>':''}<div class="buttons"><button class="primary" data-do="approve" ${o.price>f.budget.free?'disabled':''}>Одобрить</button><button data-do="reject">Отклонить</button></div>`:''}</div>`).join('')||'<p>Здесь появятся отправленные заявки и решения ГМа.</p>'}</section>`
}
async function forcesScreen({host,state,api,notify,refresh,id,section,directory}){
 const gm=state.role==='gm'
 id=id||state.country||'8'
 if(!state.cards[id]||state.cards[id].archived){host.textContent='Доступно владельцу действующего государства и ГМу.';return}
 let f,filter='',unitId='',branch='land',mod='',selected=new Set(),busy=false,group=''
 const tab=Object.hasOwn(branches,section)?section:'land'
 const query=sel=>host.querySelector(sel)
 const moduleFor=()=>f.modules.find(m=>m.branch===branch&&m.id===mod)||f.modules.find(m=>m.branch===branch)
 const visible=()=>f.units.filter(u=>u.branch===tab&&(!filter||(tab==='land'?u.type===filter:u.parts.some(p=>p.type===filter)))&&(!group||u.group===group))
 function quote(){
  const m=moduleFor(),cost=m.cost*selected.size
  query('#f-quote').innerHTML=`<div class="f-line"><span>${selected.size} × ${m.cost} ПО</span><strong>Итого ${n(cost)} ПО</strong></div><p>${cost>f.budget.free?'Не хватает '+n(cost-f.budget.free)+' ПО. ':''}Ввод — ${esc(f.next)} · через один ход.</p>`
  query('[data-do="request"]').disabled=!selected.size||cost>f.budget.free
 }
 function unitsPanel(){
  const units=f.units.filter(u=>u.branch===tab)
  const yard=tab==='sea'&&!gm?yardPanel(f):''
  if(!units.length)return yard+'<section class="panel"><p>У государства пока нет формирований этого рода войск.</p></section>'
  const shown=visible(),u=shown.find(x=>x.id===unitId)||shown[0]
  unitId=u?.id||''
  const groups=[...new Set(units.map(u=>u.group))]
  return `${yard}<div class="f-layout">${breakdown(tab,units,filter,f)}
  <section class="panel f-detail"><div class="f-select">
  ${tab==='land'?`<select id="army" aria-label="Армия">${options([['','Все армии'],...groups.map(g=>[g,g])],group)}</select>`:''}
  <select id="formation" aria-label="Соединение">${options(shown.map(x=>[x.id,unitLabel(x)]),unitId)}</select>
  <div><button data-do="prev" aria-label="Предыдущее соединение" ${shown.length<2?'disabled':''}>‹</button><button data-do="next" aria-label="Следующее соединение" ${shown.length<2?'disabled':''}>›</button></div></div>
  ${shown.length>1?comparison(shown):""}
  ${u?detail(u,f,gm):'<p>В этой армии нет соединений выбранного типа. Снимите фильтр или выберите другую армию.</p>'}</section></div>`
 }
 function paint(){
  const flag=directory.find(c=>c.id===id)?.flag
  const tally=branch=>sum(f.units.filter(x=>x.branch===branch),x=>x.count||1)
  const metrics={land:tally("land"),sea:tally("sea"),air:tally("air"),orders:f.orders.filter(x=>x.status==='pending').length}
  const plural=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c
  const labels={land:plural(metrics.land,'дивизия','дивизии','дивизий'),sea:plural(metrics.sea,'корабль','корабля','кораблей'),air:plural(metrics.air,'аппарат','аппарата','аппаратов'),orders:'на рассмотрении'}
  host.dataset.revision=f.revision
  host.dataset.country=id
  host.innerHTML=`<div class="f-split f-top"><a href="#card/${id}">← Карточка государства</a><small>${gm?'Режим ГМа':'Только вы и ГМ'} · ${esc(f.period)}</small><button data-do="reload">Обновить</button></div>
  ${gm&&tab==='orders'?'<a href="#gm/inbox">← Общая очередь ГМа</a>':''}<div class="f-title">${flag?`<img src="${esc(flag)}" alt="">`:''}<div><small class="kicker">${esc(f.name)}</small><h1>Вооружённые силы</h1></div>
  ${gm?`<select id="forceCountry" aria-label="Государство">${options(directory.filter(x=>!x.archived).sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(x=>[x.id,x.name]),id)}</select>`:''}</div>
  <nav class="f-tabs">${Object.entries(branches).map(([k,v])=>`<a href="#forces/${id}/${k}" ${k===tab?'aria-current="page"':''}>${badge(k)}<span>${v}<strong>${n(metrics[k])} <small>${labels[k]}</small></strong></span></a>`).join('')}</nav>
  <p id="f-error" role="alert" hidden></p>
  ${tab==='orders'?`${finances(f,gm)}<div class="f-orders ${gm?'f-gm':''}">${gm?'':ordering(f,branch,mod,selected)}${journal(f,gm)}</div>`:unitsPanel()}`
  if(tab==='orders'&&!gm)quote()
  if(query('#f-project'))yardQuote(f,query)
 }
 async function load(){
  const result=await api('/forces/'+id)
  if(!host.isConnected)return
  f=result
  if(tab==='orders'&&!gm&&!selected.size){
   const target=f.units.find(u=>u.id===location.hash.split('/')[3])
   if(target){
    branch=target.branch
    const m=f.modules.find(x=>x.branch===branch&&!target.slots.some(s=>s.module===x.id))
    if(m&&target.slots.length<4){mod=m.id;selected.add(target.id)}
    history.replaceState(null,'',`#forces/${id}/orders`)
   }
  }
  paint()
  const ref=location.hash.split('/')[3]
  if(gm&&ref&&tab==='orders'){
   const row=Array.from(host.querySelectorAll('[data-order]')).find(x=>x.dataset.order===ref)
   if(row){row.style.borderColor='#69e3de';row.scrollIntoView({block:'center'})}
  }
 }
 function report(e){
  const box=query('#f-error')
  if(box){box.textContent=e.message;box.hidden=false;box.scrollIntoView({block:'nearest'})}
  else host.textContent=e.message
 }
 host.addEventListener('change',e=>{
  const t=e.target
  if(t.id==='forceCountry')location.hash=`forces/${t.value}/${tab}`
  if(t.id==='formation'){unitId=t.value;paint()}
  if(t.id==='army'){group=t.value;unitId='';paint()}
  if(t.id==='orderBranch'){branch=t.value;mod='';selected.clear();paint()}
  if(t.id==='module'){mod=t.value;selected=new Set([...selected].filter(k=>!f.units.find(u=>u.id===k).slots.some(s=>s.module===mod)));paint()}
  if(t.classList.contains('f-target')){t.checked?selected.add(t.value):selected.delete(t.value);quote()}
  if(t.hasAttribute('data-month')){
   const pair=Array.from(host.querySelectorAll('[data-month="'+t.dataset.month+'"]'))
   for(const other of pair)if(t.value&&other!==t&&other.value===t.value)other.value=''
   query('#missionText').innerHTML=missionSummary(f.units.find(x=>x.id===unitId),readSchedule(host))
  }
  if(t.id==='f-project')yardQuote(f,query)
 })
 host.addEventListener('input',e=>{
  if(e.target.id==='f-amount')yardQuote(f,query)
  if(e.target.id==='f-query')for(const node of host.querySelectorAll('.f-pick label'))node.hidden=!node.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim())
 })
 host.addEventListener('click',async e=>{
  const b=e.target.closest('button')
  if(!b||busy)return
  if(b.dataset.unit){unitId=b.dataset.unit;paint();query('.f-unit-head')?.scrollIntoView({block:'nearest'});return}
  const action=b.dataset.do
  if(b.dataset.class!==undefined||action==='all'){filter=filter===b.dataset.class?'':b.dataset.class||'';group='';unitId='';paint();return}
  if(action==='next'||action==='prev'){
   const xs=visible()
   unitId=xs[(xs.findIndex(x=>x.id===unitId)+xs.length+(action==='next'?1:-1))%xs.length].id
   paint();return
  }
  if(action==='start'){location.hash=`forces/${id}/orders/${unitId}`;return}
  if(action==='clear'){selected.clear();paint();return}
  if(!action)return
  try{
   busy=true;b.disabled=true
   if(action==='reload'){selected.clear();await refresh();await load();return}
   const body={id,revision:f.revision,action}
   if(action==='request')Object.assign(body,{targets:[...selected],module:moduleFor().id})
   if(action==='mission')Object.assign(body,{action:'request',plan:readSchedule(host),targets:[unitId]})
   if(action==='withdraw')body.order=b.closest('[data-order]').dataset.order
   if(action==='ship'){
    const item=f.shipyard.find(x=>x.id===query('#f-project').value)
    Object.assign(body,{vessel:item.id,amount:item.group?1:query('#f-amount').valueAsNumber,destination:item.group?'':query('#f-dest').value})
   }
   if(action==='limit'||action==='auto'){
    if(action==='limit'&&(!query('#f-limit').value||!query('#f-limit').checkValidity()))throw Error('Введите лимит.')
    Object.assign(body,{action:'budget',limit:action==='auto'?null:query('#f-limit').valueAsNumber})
   }
   if(action==='stats'){
    body.unit=unitId
    for(const k of ['experience','equipment','readiness'])body[k]=query('#f-'+k).valueAsNumber
   }
   if(['approve','reject'].includes(action)){
    const row=b.closest('[data-order]')
    body.order=row.dataset.order
    body.comment=row.querySelector('textarea').value.trim()
    if(action==='reject'&&!body.comment)throw Error('Укажите причину отказа для игрока.')
   }
   f=await api('/forces',body)
   selected.clear()
   if(host.isConnected)paint()
   if(action==='ship')location.hash='forces/'+id+'/orders'
   notify(action==='withdraw'?'Заявка отозвана':body.action==='request'||action==='ship'?'Отправлено ГМу':action==='approve'?'Заявка одобрена':'Изменения сохранены')
   await refresh()
  }catch(err){report(err)}finally{busy=false;b.disabled=false}
 })
 try{await load()}catch(e){report(e)}
}

export {forcesScreen}
