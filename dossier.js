import {measures,details,formatChange,show} from './measures.js?v=b771b63eb4c2'
import {esc,period,phases} from './shared.js'
const el=id=>document.getElementById(id)
const linkTo=c=>c.onMap?`/KhatumGames/atlas.html#map/earth/flat/${c.id}`:`/KhatumGames/atlas.html#wiki/lore/states/${c.article}`
const flag=c=>c.flag?`<img class="flag" alt="" src="${c.flag}">`:`<span class="no-flag">◇</span>`
const changesView=items=>items?.length?`<ul class="log-lines">${items.map(x=>`<li>${esc(x.key==='checked'?'Сверка с ВК · '+(x.to?'завершена':'ожидается'):formatChange(x))}</li>`).join('')}</ul>`:''
function indexOfPower(directory,gm){
 const live=directory.filter(c=>!c.archived).sort((a,b)=>a.rank-b.rank)
 return `<div class="page-head"><small class="kicker">Государства и территории · ${live.length} действующих</small><h1>Индекс национальной мощи</h1></div>
 <div class="catalog-tools"><nav class="manage-tabs"><a href="#states">Каталог</a><a class="active" href="#states/rating">Рейтинг</a><a href="#states/archive">Архив</a></nav><input id="findCountry" type="search" placeholder="Поиск по названию" aria-label="Поиск в списке"></div>
 <div class="panel"><p>${live[0]?.comparison?'Изменения рассчитаны от начала II квартала 2200 года.':'Места и ИНМ сопоставлены со стартовым предложением до учёта первого хода.'} Положительное движение места означает подъём в рейтинге.</p><div class="scroll"><table class="turn-ranking"><thead><tr><th>Место</th><th>Государство</th><th>Было</th><th>ИНМ</th><th>Δ ИНМ</th><th>Δ места</th></tr></thead><tbody>
 ${live.map(c=>`<tr class="entry" data-query="${esc(c.name+' '+c.region)}"><td>${c.rank}</td><td><a href="${gm?'#card/'+c.id:'/KhatumGames/atlas.html#wiki/lore/states/'+c.article}">${flag(c)} ${esc(c.name)}</a></td><td>${show(c.previous?.[1])}</td><td><b>${show(c.score)}</b></td><td>${c.previous?delta(c.score-c.previous[1]):'—'}</td><td>${c.previous?delta(c.previous[0]-c.rank):'—'}</td></tr>`).join('')}</tbody></table></div><p id="noMatch" hidden>Совпадений нет.</p></div>`
}
function delta(n){
 n=Math.round(n*100)/100
 return `<span class="${n>0?'gain':n<0?'loss':'muted'}">${n>0?'+':''}${show(n)}</span>`
}
export function renderCardFiles(items){
 const line=x=>{
  if(x.rows){
   const [head,...rows]=x.rows
   return '<div class="scroll"><table><thead><tr>'+head.map(t=>'<th scope="col">'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+esc(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
  }
  return x.heading?'<h4>'+esc(x.text)+'</h4>':'<p>'+esc(x.text)+'</p>'
 }
 return '<details class="panel private-papers"><summary>Закрытые материалы · II квартал 2200 <small>Только для владельца и ГМа　·　'+items.length+'</small></summary>'+
  items.map(d=>'<details class="private-file"><summary><small>'+esc(d.kind)+'</small> '+esc(d.title)+'</summary>'+d.blocks.map(line).join('')+'</details>').join('')+'</details>'
}
export async function showCardFiles(root,api){
 const slot=root.querySelector('[data-papers]')
 if(!slot)return
 const id=slot.dataset.papers
 try{
  const result=await api('/card-files/'+id)
  if(!slot.isConnected||result.owner!==id||!result.items.length)return
  slot.innerHTML=renderCardFiles(result.items)
  slot.hidden=false
 }catch{
  if(slot.isConnected){slot.hidden=false;slot.textContent='Не удалось загрузить закрытые материалы. Обновите карточку.'}
 }
}
function secondQuarter(c,gm){
 const r=c.secondReview,a=c.secondAudit
 if(!r)return ''
 const fmt=v=>typeof v==='number'?show(v):esc(v||'—')
 const notes=items=>items.map(t=>'<p>'+esc(t)+'</p>').join('')
 const outcome=({title,fact,next,section})=>`<details class="recap"><summary>${esc(title)}</summary><p>${esc(fact)}</p>${next?'<p><small>'+esc(next)+'</small></p>':''}${Number.isInteger(section)?'<a href="#news/2200-q2/'+section+'">К разделу сводки →</a>':''}</details>`
 const stats=r.fields.map(v=>`<tr><td>${esc(v.label)}</td><td>${fmt(v.from)}</td><td>${typeof v.from==='number'&&typeof v.to==='number'?delta(v.key==='rank'?v.from-v.to:v.to-v.from):'→'}</td><td>${fmt(v.to)}</td></tr>`).join('')
 return `<details class="panel corporate recap" open><summary>Итоги II квартала 2200 <span>На момент открытия III квартала</span></summary>
 <p><a href="#news/2200-q2">Сводка второго хода</a>　·　<a href="#wall/2200-q2">Архив публикаций</a></p>
 <div class="scroll"><table><thead><tr><th>Показатель</th><th>Начало II кв.</th><th>Изменение</th><th>Начало III кв.</th></tr></thead><tbody>${stats}</tbody></table></div>
 ${notes(r.budget)}
 ${r.military.length?'<h3>Вооружённые силы и потери</h3>'+notes(r.military):''}
 ${r.events.length?'<h3>События и сроки проектов</h3>'+r.events.map(outcome).join(''):''}
 </details>`+(gm&&a?`<details class="panel corporate recap"><summary>Основания и оценки · II квартал <span>Только для ГМа</span></summary>
 ${a.adjustments.map(x=>`<p><b>${esc(x.label)}　${fmt(x.from)} → ${fmt(x.to)}</b> <small>${esc(x.kind)}</small><br>${esc(x.reason)}</p>`).join('')}${notes(a.notes)}
 </details>`:'')
}
function retrospective(c,gm){
 if(!c.review)return ''
 const r=c.review,a=c.audit
 const fields=c.log.find(x=>x.reason==='I квартал 2200 · итоги по решениям ГМа')?.changes.filter(x=>x.key!=='checked')||[]
 const values=[{label:'Индекс мощи',from:r.previous[1],to:r.opening[1]},{label:'Место',from:r.previous[0],to:r.opening[0]},...fields.map(x=>({...x,label:measures.find(z=>z[0]===x.key)?.[1]||details.find(z=>z[0]===x.key)?.[1]||x.key})),...r.flows]
 const fmt=v=>typeof v==='number'?show(v):esc(v||'—')
 return `<details class="panel corporate recap" ${c.secondReview?'':'open'}><summary>Итоги I квартала 2200 <span>На момент открытия II квартала</span></summary>
 ${r.fleet?'<p>'+esc(r.fleet)+'</p>':''}
 <div class="scroll"><table><thead><tr><th>Показатель</th><th>До сверки</th><th>Изменение</th><th>Начало II кв.</th></tr></thead><tbody>
 ${values.map(x=>`<tr><td>${esc(x.label)}</td><td>${fmt(x.from)}</td><td>${typeof x.from==='number'&&typeof x.to==='number'?delta(x.to-x.from):'→'}</td><td>${fmt(x.to)}</td></tr>`).join('')}</tbody></table></div>
 ${r.projects.length?'<h3>В работе и на контроле</h3>'+r.projects.map(x=>`<p><b>${esc(x.title)}</b> · ${esc(x.state)}<br><small>${esc(x.next)}</small></p>`).join(''):''}
 </details>`+(gm&&a?`<details class="panel corporate recap"><summary>Основания и оценки · I квартал <span>Только для ГМа</span></summary>
 ${a.notes.map(t=>'<p>'+esc(t)+'</p>').join('')}
 ${a.adjustments.map(x=>`<p><b>${esc(x.label)}　${fmt(x.from)} → ${fmt(x.to)}</b> <small>${esc(x.kind)} · ${esc(x.source)}</small><br>${esc(x.reason)}</p>`).join('')||'<p>Прямых поправок к цифрам нет.</p>'}
 ${a.confidential.length?'<h3>Закрытая сверка ГМа</h3>'+a.confidential.map(x=>`<p><b>${esc(x.title)}</b> · ${esc(x.status)}<br>${esc(x.impact)}</p>`).join(''):''}
 </details>`:'')
}
function catalogue(directory,gm,group){
 if(group==='rating')return indexOfPower(directory,gm)
 const arch=directory.some(x=>x.archived)
 const groups=[['active','Заняты'],['vacant','Не заняты'],['territories','Зависимые территории'],...(arch?[['archive','Архив']]:[])]
 if(!groups.some(([k])=>k===group))group='active'
 const selected=c=>c.archived?'archive':c.active?'active':c.territory?'territories':'vacant'
 return `<div class="page-head"><small class="kicker">Справочник мира · ${directory.length} записей</small><h1>Государства</h1></div>
 <div class="recruit"><b>Набор игроков закрыт</b><span>Регистрация за незанятые государства возможна только с разрешения ГМа. Зависимые территории не участвуют в наборе.</span></div>
 <div class="catalog-tools"><nav class="manage-tabs"><a href="#states/rating">Рейтинг ИНМ</a>${groups.map(([id,text])=>`<a href="#states/${id}" class="${id===group?'active':''}">${text} · ${directory.filter(x=>selected(x)===id).length}</a>`).join('')}</nav><input id="findCountry" type="search" placeholder="Поиск по названию или региону" aria-label="Поиск в списке"></div>
 <div class="panel state-list">${directory.filter(c=>selected(c)===group).map(c=>`<div class="state entry" data-query="${esc(c.name+' '+c.region)}">${flag(c)}<div><a href="/KhatumGames/atlas.html#wiki/lore/states/${c.article}"><b>${esc(c.name)}</b></a><small>${c.archived?esc(c.archiveLabel||'Прекратили существование')+' · без места':esc(c.territory||c.region)+' · ИНМ '+show(c.score)+' · № '+c.rank}${c.leader?' · '+esc(c.leader):''}${c.capital?' · '+esc(c.capital):''}${c.onMap?` · <a href="${linkTo(c)}">На карте ↗</a>`:''}</small></div>
 ${gm?`<a class="tag" href="#card/${c.id}">Карточка →</a>`:`<span class="tag">${c.archived?'Архив':c.active?'Занято':c.territory?'Вне набора':'По разрешению ГМа'}</span>`}</div>`).join('')}<p hidden id="noMatch">В этом разделе совпадений нет.</p></div>`
}
function adjustments(c,full=false){
 return `<div class="adjustments" data-version="${c.version}" data-owner="${c.id}">
 <div class="edit-grid">${measures.map(([id,label,max,step])=>`<label>${label}<span><b>${measureText(c,id)}</b> → <input type="number" aria-label="${label}" min="0" max="${max}" step="${step}" data-value="${id}" value="${c[id]??''}" placeholder="—" ${c[id]!=null?'required':''}></span></label>`).join('')}</div>
 ${full?`<div class="edit-grid">${details.map(([key,label])=>`<label>${label}<textarea rows="${['special','message'].includes(key)?3:1}" data-value="${key}" maxlength="3500">${esc(c[key])}</textarea></label>`).join('')}</div>
 <label>Военная заметка · только для ГМа<textarea id="staffMemo" rows="3" maxlength="3500" placeholder="Фактический состав и закрытые сведения">${esc(c.staff.memo)}</textarea></label>
 <label><input type="checkbox" data-value="checked" ${c.checked?'checked':''}> Итоги ${c.secondReview?'II':'I'} квартала сверены с ВК</label>
 <label>Причина изменения показателей · видна игроку<input id="reason" maxlength="500" placeholder="Например, итоги I квартала с игровой стены ВК"></label>`:''}
 <div class="change-preview" role="status"></div></div>`
}
function readEdit(state,scope=document){
 const box=scope.querySelector('.adjustments')
 if(!box)return
 const c=state.cards[box.dataset.owner],version=+box.dataset.version
 if(version!==c.version)throw Error('Карточка изменилась. Откройте её заново и проверьте значения.')
 const values={},changes=[]
 for(const field of box.querySelectorAll('[data-value]')){
  if(!field.checkValidity())throw Error('Проверьте значение поля «'+field.getAttribute('aria-label')+'».')
  const key=field.dataset.value,to=field.type==='checkbox'?field.checked:field.type==='number'?(field.value===''?null:Number(field.value)):field.value
  if(c[key]===to)continue
  changes.push({key,from:c[key],to});values[key]=to
 }
 if((values.vpk??c.vpk)>(values.factories??c.factories))throw Error('Заводов ВПК больше общего числа заводов.')
 return {id:c.id,version,values,changes}
}
function previewEdit(state){
 const out=document.querySelector('.change-preview')
 if(!out)return
 try{
  const {changes}=readEdit(state)
  out.innerHTML=changes.length?'<strong>Изменения в карточке</strong>'+changesView(changes):'Показатели без изменений'
  const memo=el('staffMemo')
  if(memo&&memo.value!==state.cards[out.closest('.adjustments').dataset.owner].staff.memo)out.innerHTML+='<p>Военная заметка изменится только у ГМа.</p>'
 }catch(e){out.textContent=e.message}
}
const measureText=(c,k)=>k==='pop'&&c[k]!=null?Number(c[k]).toLocaleString('ru-RU',{maximumFractionDigits:6}):show(c[k])
function monthReport(c){
 const x=c.month177
 if(!x)return ''
 const m=x.military
 return `<section class="panel"><small>III квартал 2200 · первый месяц</small><h2>Потери и эвакуация</h2>
 ${x.displaced?`<p>Погибли мирные жители — <b>${show(x.civilianDeaths)}</b>. Покинули дома — <b>${show(x.displaced)}</b>. Переселенцы остаются в составе населения.</p>`:''}
 ${m?`<p>Военные потери — <b>${show(m.deaths+m.wounded+m.missing+m.captured)}</b>. Погибли ${show(m.deaths)}, ранены ${show(m.wounded)}, пропали без вести ${show(m.missing)}, в плену ${show(m.captured)}. Потери у Мальты включены.</p>
 <p>${esc(x.fleet)} Потеряно единиц авиации — ${show(m.airLost)}. Распределение по классам техники предварительное.</p>`:''}
 <p>Погибших учли в населении один раз. После пересчёта — <b>${show(x.populationAfter)} чел.</b></p>
 <p>${esc(x.effect)}</p><a href="#news/2200-q3-177">Хроника месяца →</a></section>`
}
function orbitRoster(c){
 const fleet=c.satellites
 if(!fleet?.length)return ''
 const groups=new Map()
 const orbit={geo:'Геостационарная',circ:'Круговая',ell:'Эллиптическая'}
 const description=s=>s.orbit==='geo'?Math.abs(s.lon)+'° '+(s.lon<0?'з. д.':'в. д.'):
  (s.orbit==='ell'?show(s.hp)+'–'+show(s.ha):show(s.h))+' км'
 for(const s of fleet){
  const key=s.type+'/'+s.orbit
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(s)
 }
 const link=s=>`<a href="/KhatumGames/atlas.html?satellite=${encodeURIComponent(s.id)}#map/earth/globe" title="Показать на шаре · ${esc(description(s))}">${esc(s.name)}${s.linkLost?' · нет связи':''} ↗</a>`
 const rows=[...groups.values()].sort(([a],[b])=>a.typeName.localeCompare(b.typeName,'ru')).map(items=>{
  const first=items[0]
  items.sort((a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true}))
  return `<div class="orbit-group"><div><b>${esc(first.typeName)} · ${items.length}</b><small>${orbit[first.orbit]} орбита${items.length===1?' · '+esc(description(first)):''}</small></div><div class="orbit-links">${items.map(link).join('')}</div></div>`
 })
 return `<section class="panel card-orbits"><div class="orbit-title"><h2>Спутники на орбите · ${fleet.length}</h2><a href="/KhatumGames/atlas.html?fleet=${encodeURIComponent(c.id)}#map/earth/globe">Показать на шаре ↗</a></div>
 ${rows.join('')}
 ${fleet.some(s=>s.orbit==='geo')?'<small>Геостационарные спутники движутся вместе с вращением Земли и остаются над одной точкой экватора.</small>':''}</section>`
}
function overview(c,gm,updates){
 const {firms,boost,gains,tax,taxRate,income,military}=c.industry
 const labels={...Object.fromEntries(measures),civil:'Выработка гражданских ПО',military:'Выработка военных ПО'}
 const row=(label,note)=>`<div class="summary-row"><span>${label}</span><b>${note}</b></div>`
 const stats=(start,end)=>measures.slice(start,end).map(([k,label])=>`<div data-metric="${k}"><small>${label}</small><b>${show(c[k])}</b></div>`).join('')
 return `<div class="summary-grid">
 <section class="panel"><h2>Выпуск за квартал</h2><div class="summary-stats">${stats(10,14)}</div></section>
 <section class="panel"><h2>Вооружённые силы</h2><div class="summary-stats">${stats(14,17)}<div><small>Военные ПО / кв.</small><b>${show(military)}</b></div></div><div class="buttons force-open"><a href="#forces/${c.id}" class="primary">Состав и оснащение →</a></div></section>
 </div>
 <div class="power-line storage-line"><span>Зернохранилища　<b>${show(c.stores)}</b> · вместимость ${show(c.stores*15)}</span><span>${Object.values(c.queued).some(Boolean)?'К следующему кварталу　'+[['food','еды'],['services','услуг'],['stores','хранилищ']].filter(([k])=>c.queued[k]).map(([k,t])=>'+'+show(c.queued[k])+' '+t).join(' · '):'Нет одобренных строек в очереди'}</span></div>
 ${monthReport(c)}
 ${orbitRoster(c)}
 <details class="panel corporate" id="corporations"><summary>Корпорации · ${firms.length} <span>Налоги за квартал　+${show(tax)}</span></summary>
 ${firms.length?`<p>Вклад уже учтён. Ставка компаний составляет ${show(taxRate)}% от базы сборов страны (${show(c.industry.taxBasis??income)}). Открытие нового квартала приносит налог один раз.</p>
 <div class="sector-list">${Object.entries(boost).map(([k,p])=>row(labels[k],`+${show(gains[k])}　·　+${show(p)}%`)).join('')}</div>
 <p>Предел прибавки в каждой отрасли — 3%. Предел налога — 2% от расчётных сборов. Вклад в гражданские ПО показан до расходов.</p>
 ${firms.map(x=>`<div class="firm"><a href="/KhatumGames/atlas.html#wiki/lore/corporations/${x.id}">${esc(x.name)} ↗</a><span>${esc(x.specialty)}</span><small>${labels[x.key]} · +${show(x.weight)}%</small></div>`).join('')}`:
 '<p>Здесь пока нет предприятий из реестра. Дополнительного выпуска и налогов от них нет.</p>'}
 <a href="/KhatumGames/atlas.html#wiki/mech/indicators/companies">Как считается вклад ↗</a></details>
 ${gm?`<details class="panel corporate" id="baseline"><summary>Сравнить с исходной карточкой <span>Только ГМ</span></summary>
 <p>${esc(c.reason||'Стартовая оценка учитывает прежний масштаб экономики, образование, географию и промышленную базу.')}</p>
 <p>Исходный индекс по прежней шкале — ${show(c.original.score)}, место — ${c.original.rank}. Новая шкала учитывает уровень жизни и ресурсы. Прочерк означает, что исходного значения не было.</p>
 <div class="scroll"><table><thead><tr><th>Показатель</th><th>Было</th><th>Предложение</th><th>Сейчас</th></tr></thead><tbody>${measures.filter(([k])=>!["av","stores"].includes(k)).map(([key,label])=>`<tr><td>${label}</td><td>${show(c.original[key])}</td><td>${show(c.proposal[key])}</td><td>${measureText(c,key)}</td></tr>`).join('')}</tbody></table></div></details>`:''}`
}

function dossier(state,directory,id){
 const gm=state.role==='gm'
 if(gm&&id&&!Object.hasOwn(state.cards,id))return '<section class="panel"><h1>Государство не найдено</h1><a href="#states">К списку государств</a></section>'
 const c=state.cards[gm?id:state.country]||Object.values(state.cards)[0]
 if(!c)return ''
 const country=directory.find(x=>x.id===c.id)
 if(c.archived)return `<div class="page-head"><small class="kicker">Архив · ${c.archiveLabel?'II':'I'} квартал 2200</small><h1>${esc(c.name)}</h1></div><section class="panel"><h2>${esc(c.archiveLabel||'Прекратили существование')}</h2><p>Карточка выведена из рейтинга и всех новых начислений. Гражданские активы учтены у получателя.</p><div class="buttons"><a href="#card/${c.successor}">${esc(state.cards[c.successor].name)} →</a><a href="#states/archive">Архив</a></div><h3>До передачи · исторические значения</h3>${measures.map(([k,label])=>`<div class="summary-row"><span>${esc(label)}</span><b>${show(c.audit.prior[k])}</b></div>`).join('')}<p>${esc(c.audit?.transfer||'Прежний военный состав не зачисляется получателю автоматически.')} Данные не участвуют в суммах по миру.</p></section>`
 const posts=state.posts.filter(p=>p.country===c.id)
 const own=posts.filter(p=>p.period===period(state.world))
 return `<div class="dossier">
 <div class="card-context"><span class="kicker">${gm?(state.readOnly?'Карточки государств · ГМ · Только чтение':'Карточки государств · ГМ'):'Личная карточка'} · ${period(state.world)} · ${phases[state.world.phase]}</span>
 ${gm?`<select id="chooseCard" aria-label="Государство">${[true,false].map(active=>`<optgroup label="${active?'Игроки':'Остальные страны'}">${directory.filter(x=>x.active===active).sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(x=>`<option value="${x.id}" ${c.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select>`:'<small>Только для чтения · вы и ГМ</small>'}</div>
 <section class="country-banner"><div class="country-emblem">${flag(country)}</div><div><h1>${esc(c.name)}</h1><p>${esc([c.capital,c.form,c.regime].filter(Boolean).join(' · '))}</p><small>${esc([c.leader,c.vector].filter(Boolean).join(' · '))}</small></div>
 <div class="card-actions">${gm&&!state.readOnly?`<a class="primary" href="#card/${c.id}/edit" id="openFields">Изменить показатели</a>`:state.editorLink?.({hash:'#card/'+c.id+'/edit',edit:'card',label:'Изменить показатели на ПК ↗'})||''}
 <a href="${linkTo(country)}">${country.onMap?'Открыть карту':'Открыть статью'} ↗</a></div></section>
 ${!c.checked&&c.secondReview?'<div class="check-pending">ГМ повторно проверяет итоги II квартала.</div>':!c.checked?'<div class="check-pending">Ожидает сверки с ВК · I квартал прошёл на стене группы. Сейчас действуют предложенные стартовые значения II квартала с правками ГМа.</div>':c.secondReview?'<div class="check-pending verified">Итоги II квартала учтены. Начисления III квартала проведены.</div>':'<div class="check-pending verified">ГМ сверил итоги I квартала с ВК.</div>'}
 ${gm&&!state.readOnly&&location.hash.endsWith('/edit')?`<form id="cardForm" class="panel"><h2>Открытые сведения</h2>
 <div class="edit-grid"><label>Название государства<input id="publicName" required maxlength="150" value="${esc(c.name)}"></label>
 <label>Флаг<input id="publicFlag" type="file" accept="image/png,image/webp,image/jpeg"></label>
 ${country.active?'':`<label>Зависимость · пусто для суверенной страны<input id="publicTerritory" maxlength="100" value="${esc(country.territory)}"></label>`}
 <label><input id="resetFlag" type="checkbox"> Восстановить исходный флаг</label></div>
 <h2>Закрытые показатели · было → станет</h2><p>Общая численность распределяется по текущим долям. Чтобы изменить отдельный класс, откройте «Состав и оснащение». При сокращении первыми списываются последние номера.</p>${adjustments(c,true)}<div class="buttons"><button class="primary">Сохранить карточку</button><a href="#card/${c.id}">Отмена</a></div></form>`:''}
 <div class="power-line"><a href="#states/rating">Национальная мощь　<b>${show(c.score)}</b>　·　${c.rank} место из ${directory.filter(x=>!x.archived).length} ↗</a><a href="/KhatumGames/atlas.html#wiki/mech/indicators">Что значат показатели ↗</a></div>
 <div class="panel card-measures">${measures.slice(0,10).map(([key,label,max])=>`<div data-metric="${key}"><small>${label}</small><b>${measureText(c,key)}</b>${(max===100||max===10||key==='av')&&c[key]!=null?`<div class="metric-track"><i style="width:${Math.min(100,c[key]*100/max)}%"></i></div>`:''}</div>`).join('')}</div>
 <div class="power-line"><span>Прямые сборы　<b>${show(c.industry.income)}</b></span><span>Свободно в казне　<b>${show(c.treasury-(c.reserved||0))}</b></span><span>Ремонт флота　<b>${c.damaged||0}</b> · вне ремонта　<b>${c.ships-(c.damaged||0)}</b></span></div>
 ${overview(c,gm,state.forceUpdates?.[c.id])}
 <div hidden data-papers="${esc(c.id)}"></div>
 ${secondQuarter(c,gm)}
 ${retrospective(c,gm)}
 <div class="card-columns"><div>
 <section class="panel"><h2>Архив хода</h2>
 <p>${own.length?'Публикаций за квартал · '+own.length:'За этот квартал в архиве пока нет публикаций.'}</p>
 ${own.map(x=>`<a class="case-row" href="#wall/${x.id}"><b>${esc(x.title)}</b><small>${x.verdict?'Есть вердикт':'Публикация'} →</small></a>`).join('')}
 <div class="buttons"><a href="#wall">Архив ВК</a></div></section>
 ${[...new Set(posts.filter(x=>x.origin?.startsWith('vk-')).map(x=>x.period))].map(label=>'<section class="panel"><h2>Публикации · '+esc(label)+'</h2>'+posts.filter(x=>x.period===label&&x.origin?.startsWith('vk-')).map(p=>'<a class="case-row" href="#wall/'+p.id+'">'+esc(p.title)+' →</a>').join('')+'</section>').join('')}
 <section class="panel"><h2>Последние изменения</h2>${c.log.slice(0,6).map(x=>`<h3>${esc(x.reason)}</h3>${changesView(x.changes)}`).join('')||'<p>Изменений в карточке пока нет.</p>'}</section></div>
 <div>${c.message?`<section class="panel"><h2>Сообщение ГМа</h2><p>${esc(c.message)}</p></section>`:''}
 ${c.special?`<section class="panel special"><small>Закрытые сведения</small><h2>Особые формирования</h2><p>${esc(c.special)}</p></section>`:''}
 ${gm&&c.staff.memo?`<section class="panel special" id="staffOnly"><small>Только для ГМа</small><h2>Военная заметка</h2><p>${esc(c.staff.memo)}</p></section>`:''}
 <section class="panel"><h2>Справка</h2><p>Гражданские ПО показывают свободный остаток на строительство. Численность войск указана по соединениям на суше и по единицам техники в воздухе и на воде. Каждый квартал начисляется 10 АВ. Переносится до 3 неизрасходованных АВ, общий максимум — 13.</p>
 <a href="/KhatumGames/atlas.html#wiki/lore/states/${country.article}">Открытая статья государства ↗</a></section></div></div></div>`
}
function bindDossier(root,state,api,refresh,notify){
 root.addEventListener('change',e=>{if(e.target.id==='chooseCard')location.hash='card/'+e.target.value})
 root.addEventListener('input',e=>{
  if(e.target.closest('.adjustments'))previewEdit(state)
  if(e.target.id!=='findCountry')return
  const q=e.target.value.trim().toLowerCase().replaceAll('ё','е')
  let count=0
  for(const row of root.querySelectorAll('.entry')){
   row.hidden=!row.dataset.query.toLowerCase().replaceAll('ё','е').includes(q)
   if(!row.hidden)count++
  }
  el('noMatch').hidden=!!count
 })
 root.addEventListener('submit',async e=>{
  if(e.target.id!=='cardForm')return
  e.preventDefault()
  try{
   const edit=readEdit(state)
   const file=el('publicFlag').files[0]
   const profile={name:el('publicName').value,territory:el('publicTerritory')?.value||'',resetFlag:el('resetFlag').checked,image:file?(await api('/images',file)).id:''}
   const staff={version:state.cards[edit.id].staff.version,memo:el('staffMemo').value}
   await api('/card',{...edit,profile,staff,reason:el('reason').value})
   history.replaceState(null,'','/KhatumGames/#card/'+edit.id)
   location.reload()
  }catch(err){notify(err.message)}
 })
}

export {catalogue,dossier,adjustments,changesView,previewEdit,readEdit,bindDossier}
