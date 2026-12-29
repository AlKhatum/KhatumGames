import {esc} from './shared.js'
import {show as n} from './measures.js'
const branches={land:'Сухопутные войска',sea:'Военно-морские силы',air:'Авиация'}
const art={
 land:'M3 15h25l-3 5H6z M7 15l3-6h10l4 6M16 9V6h12M7 23h18',
 sea:'M2 14l14-4 14 4-6 7H8z M9 12V6h14v6 M16 6V2 M3 25q3-3 6 0t6 0 6 0 7 0',
 air:'M16 1l2 3 1 7 11 7v3l-11-3v5l4 3v2l-7-2-7 2v-2l4-3v-5L2 21v-3l11-7 1-7z',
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

const listRows=rows=>rows.map(([k,v])=>`<div class="f-line"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')
const dict=rows=>`<dl>${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`
function guide(f){
 const d=f.manual
 return `<details class="f-manual"><summary>Формуляр · ${esc(d.name)} <span>8 профилей</span></summary>
 <p class="kicker">${esc(d.caption)}</p>${d.intro.map(x=>`<p>${esc(x)}</p>`).join('')}${dict(d.spec)}
 ${[['Профили применения',[],d.roles],...d.sections].map(([title,intro,items])=>`<details><summary>${esc(title)}</summary>${intro.map(x=>`<p>${esc(x)}</p>`).join('')}${dict(items)}</details>`).join('')}</details>`
}
const precise=x=>Number(x).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})
function detailRows(u,f){
 if(u.branch==='land')return `<h3>${u.slots.some(x=>x.status==='done')?'Оснащение с усилением':'Штатное оснащение'}</h3><div class="f-gear">${listRows(Object.entries(u.gear).map(([k,v])=>[k,n(v)]))}</div><p>Тактические аппараты подразделений входят в штат дивизии и учитываются отдельно от авиации.</p>`
 const air=u.branch==='air'
 return `<h3>${air?'Эскадрильи':'Корабельный состав'}</h3>`+u.parts.map((p,j)=>{
  const serial=i=>'№ '+String(i).padStart(3,'0')
  return `<details class="f-part"><summary>${air?`${j+1}-я эскадрилья · `:''}${esc(p.type)} × ${n(p.count)}${p.repair?` · в ремонте ${p.repair}`:''}</summary>
  <div class="f-numbers">${Array.from({length:Math.min(p.count,500)},(_,i)=>{

   return `<span class="${i<p.repair?'repair':''}">${serial(p.first+i)}${i<p.repair?' · ремонт':''}</span>`
  }).join('')}${p.count>500?`<span>… до ${serial(p.first+p.count-1)}</span>`:''}</div>
  </details>`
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
 ${air&&u.tasks?.length?`<p><b>Назначение</b> · ${u.tasks.map(esc).join(' · ')}</p>`:''}
 ${u.slots.length?`<h3>Установленные модули · ${u.slots.length} / 4</h3>`:''}
 <div class="f-slots">${u.slots.map((_,i)=>{
  const slot=u.slots[i]
  const m=slot&&f.modules.find(m=>m.id===slot.module)
  return slot?`<span class="done">${esc(m.name)}<small>+${m.gain}</small><small>${esc(m.description)}</small></span>`:''
 }).join('')}</div>
 ${gm?`<details class="f-task"><summary>Уточнить показатели · ГМ</summary><div class="f-stats">${fields.map(([id,name,v])=>`<label>${name}<input type="number" min="0" max="100" step="0.01" id="f-${id}" value="${v}"></label>`).join('')}</div><fieldset><legend>Оснащение · до четырёх модулей</legend>${f.modules.filter(m=>m.branch===u.branch).map(m=>`<label class="f-check"><input type="checkbox" data-module="${esc(m.id)}" ${u.slots.some(s=>s.module===m.id)?'checked':''}>${esc(m.name)} · +${m.gain}</label>`).join('')}</fieldset><button data-do="stats">Сохранить показатели</button></details>`:''}`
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

function composition(f,branch){
 const rows=f.classes[branch]
 const count=sum(rows,r=>r.count)
 return `<details class="panel f-admin"><summary>Изменить состав по классам · ГМ</summary>
 <p>Укажите фактические количества после вердикта. Сайт пересчитает итоги и индекс страны. При сокращении первыми списываются последние номера выбранного класса.</p>
 <div class="f-change-grid">${rows.map(r=>`<label>${esc(r.name)}<span>${n(r.count)} → <input type="number" step="1" min="0" required data-count="${esc(r.id)}" value="${r.count}"></span></label>`).join('')}</div>
 <div class="f-split"><b>Всего　${n(count)} → <output id="f-sum">${n(count)}</output></b><button class="primary" data-do="composition" disabled>Сохранить состав</button></div>
 </details>`
}
async function forcesScreen({host,state,api,notify,refresh,id,section,directory}){
 const gm=state.role==='gm',canEdit=gm&&!state.readOnly
 id=id||state.country||'8'
 if(!state.cards[id]||state.cards[id].archived){host.textContent='Доступно владельцу действующего государства и ГМу.';return}
 let f,filter='',unitId='',busy=false,group=''
 const tab=Object.hasOwn(branches,section)?section:'land'
 const query=sel=>host.querySelector(sel)
 const params=canEdit&&globalThis.location?.search?new URLSearchParams(location.search):null
 let openEditor=params?.get('edit')==='forces'
 function desktopLink(){
  if(!gm||!state.readOnly)return ''
  const link=state.editorLink?.({hash:'#forces/'+id+'/'+tab,edit:'forces',unit:unitId,label:'Редактировать на ПК ↗'})||''
  return link?'<div class="f-pc-editor">'+link+'</div>':''
 }

 const visible=()=>f.units.filter(u=>u.branch===tab&&(!filter||(tab==='land'?u.type===filter:u.parts.some(p=>p.type===filter)))&&(!group||u.group===group))
 function unitsPanel(){
  const units=f.units.filter(u=>u.branch===tab)
  const edit=canEdit?composition(f,tab):''
  if(!units.length){
   unitId=''
   return edit+desktopLink()+'<section class="panel"><p>У государства пока нет формирований этого рода войск.</p></section>'
  }
  const shown=visible(),u=shown.find(x=>x.id===unitId)||shown[0]
  unitId=u?.id||''
  const groups=[...new Set(units.map(u=>u.group))]
  return `${edit}<div class="f-layout">${breakdown(tab,units,filter,f)}
  <section class="panel f-detail"><div class="f-select">
  ${tab==='land'?`<select id="army" aria-label="Армия">${options([['','Все армии'],...groups.map(g=>[g,g])],group)}</select>`:''}
  <select id="formation" aria-label="Соединение">${options(shown.map(x=>[x.id,unitLabel(x)]),unitId)}</select>
  <div><button data-do="prev" aria-label="Предыдущее соединение" ${shown.length<2?'disabled':''}>‹</button><button data-do="next" aria-label="Следующее соединение" ${shown.length<2?'disabled':''}>›</button></div></div>
  ${desktopLink()}${shown.length>1?comparison(shown):""}
  ${u?detail(u,f,canEdit):'<p>В этой армии нет соединений выбранного типа. Снимите фильтр или выберите другую армию.</p>'}</section></div>`
 }
 function paint(){
  const flag=directory.find(c=>c.id===id)?.flag
  const tally=branch=>sum(f.units.filter(x=>x.branch===branch),x=>x.count||1)
  const metrics={land:tally("land"),sea:tally("sea"),air:tally("air")}
  const plural=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c
  const labels={land:plural(metrics.land,'дивизия','дивизии','дивизий'),sea:plural(metrics.sea,'корабль','корабля','кораблей'),air:plural(metrics.air,'аппарат','аппарата','аппаратов')}
  host.dataset.revision=f.revision
  host.dataset.country=id
  host.innerHTML=`<div class="f-split f-top"><a href="#card/${id}">← Карточка государства</a><small>${gm?(canEdit?'Режим ГМа':'ГМ · Только чтение'):'Только вы и ГМ'} · ${esc(f.period)}</small><button data-do="reload">Обновить</button></div>
  <div class="f-title">${flag?`<img src="${esc(flag)}" alt="">`:''}<div><small class="kicker">${esc(f.name)}</small><h1>Вооружённые силы</h1></div>
  ${gm?`<select id="forceCountry" aria-label="Государство">${options(directory.filter(x=>!x.archived).sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(x=>[x.id,x.name]),id)}</select>`:''}</div>
  <nav class="f-tabs">${Object.entries(branches).map(([k,v])=>`<a href="#forces/${id}/${k}" ${k===tab?'aria-current="page"':''}>${badge(k)}<span>${v}<strong>${n(metrics[k])} <small>${labels[k]}</small></strong></span></a>`).join('')}</nav>
  <p id="f-error" role="alert" hidden></p>
  ${unitsPanel()}`
 }
 async function load(){
  const result=await api('/forces/'+id)
  if(!host.isConnected)return
  f=result
  const requested=openEditor&&params.get('unit')
  const found=requested&&f.units.some(u=>u.branch===tab&&u.id===requested)
  if(found)unitId=requested
  paint()
  if(!openEditor)return
  // A stale link must never select the first remaining unit for editing.
  const editor=query(found?'.f-task':'.f-admin')
  if(!editor)return
  editor.open=true
  openEditor=false
  params.delete('edit')
  params.delete('unit')
  const rest=params.toString()
  globalThis.history?.replaceState?.(history.state,'',location.pathname+(rest?'?'+rest:'')+location.hash)
  editor.scrollIntoView?.({block:'center'})
  if(requested&&!found)notify?.('Соединение отсутствует в текущем составе. Открыта правка по классам.')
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
 })
 host.addEventListener('input',e=>{
  if(!canEdit||!e.target.matches('[data-count]'))return
  const fields=[...host.querySelectorAll('[data-count]')]
  const valid=fields.every(t=>t.validity.valid)
  query('#f-sum').textContent=valid?n(sum(fields,t=>t.valueAsNumber)):'—'
  query('[data-do="composition"]').disabled=!valid||fields.every(t=>t.value===t.defaultValue)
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
  if(action!=='reload'&&(!canEdit||!['stats','composition'].includes(action)))return
  try{
   busy=true;b.disabled=true
   if(action==='reload'){await refresh();await load();return}
   const body={id,revision:f.revision,action}
   if(action==='composition'){
    body.branch=tab
    body.counts=Object.fromEntries([...host.querySelectorAll('[data-count]')].map(t=>[t.dataset.count,t.valueAsNumber]))
   }else{
    body.unit=unitId
    for(const k of ['experience','equipment','readiness']){
     const input=query('#f-'+k)
     if(!input.value||!input.checkValidity())throw Error('Введите показатель от 0 до 100.')
     body[k]=input.valueAsNumber
    }
    body.modules=[...host.querySelectorAll('[data-module]:checked')].map(t=>t.dataset.module)
    if(body.modules.length>4)throw Error('У соединения может быть до четырёх модулей.')
   }
   f=await api('/forces',body)
   if(action==='composition'){filter='';group=''}
   if(host.isConnected)paint()
   notify('Изменения сохранены')
   await refresh()
  }catch(err){report(err)}finally{busy=false;b.disabled=false}
 })
 try{await load()}catch(e){report(e)}
}

export {forcesScreen}
