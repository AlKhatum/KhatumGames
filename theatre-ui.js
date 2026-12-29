import {esc,stageLabel,tensionMeter} from './shared.js'
function conflictLayer(session,api){
 const map=window.KGMap
 if(!map?.battlefield)return
 const tools=map.battlefield,gm=session.role==='gm'&&!session.readOnly
 const by=id=>document.getElementById(id)
 const frame=by('mapFrame'),layer=by('conflictsLayer'),viewport=by('viewport')
 const sphere=document.createElementNS('http://www.w3.org/2000/svg','svg')
 sphere.id='globeConflicts'
 by('globeWrap').append(sphere)
 const toggle=document.createElement('button'),panel=document.createElement('div')
 toggle.id='battleToggle';toggle.textContent='Конфликты и рельеф'
 panel.id='battlePanel';panel.hidden=true;panel.className='panel'
 frame.append(toggle,panel)
 let tension=session.world.tension,selected=-1,province=0,fronts=[],ground={},drawing=null,pointer=null,dirty=false,open=false,ready=false
 const tip=t=>window.KG.toast(t)
 const selectedFront=()=>fronts[selected]
 const visible=()=>layer.style.display!=='none'
 const names=()=>map.state?.countries||{}
 const country=k=>names()[k]?.name?.replace(/\n/g,' ')||'—'
 const prov=k=>map.state?.provinces?.[k]
 const city=(f,k)=>map.state?.cities?.[f?.cities?.[k]]
 const place=(f,k)=>city(f,k)?.name||prov(k)?.name
 const point=(f,k)=>{
  const c=city(f,k)
  return c?[c.x,c.y]:prov(k)?.label
 }
 const colorFor=f=>({war:'#ff8573',aftermath:'#65dfce',crisis:'#e3ba78',tension:'#8acaff'})[f.stage]||'#ff7658'
 const path=ps=>ps.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ')
 function scale(){
  const z=Math.min(3.9,Math.max(.15,1/map.view.s))
  for(const node of layer.querySelectorAll('g[data-point]')){
   // At world scale a single marker represents the region. Selection reveals the individual sites.
   node.style.display=map.view.s<1.1&&+node.dataset.place>0&&+node.dataset.spot!==selected?'none':''
   node.setAttribute('transform',`translate(${node.dataset.point}) scale(${z})`)
  }
 }
 let lastProjection='',globePins=[],globePaths=[]
 function project(g){
  if(!visible()||!tools.globeMode||!ready)return
  const w=g.cv.clientWidth,h=g.cv.clientHeight,key=[w,h,g.lon,g.lat,g.zoom,selected].join('/')
  if(key===lastProjection)return
  lastProjection=key
  const pos=ll=>{
   const [x,y,z]=g.project(...ll)
   return z>0?[w/2+x,h/2+y]:null
  }
  for(const [el,ll] of globePins){
   const xy=pos(ll)
   const show=xy&&(g.zoom>=1.8||+el.dataset.spot===selected||+el.dataset.place===0)
   el.style.display=show?'':'none'
   if(show)el.setAttribute('transform','translate('+xy.join(' ')+')')
  }
  for(const [el,line] of globePaths){
   const pts=line.map(pos),whole=pts.every(Boolean)
   el.setAttribute('d',pts.map((xy,i)=>xy?((i&&pts[i-1]?'L':'M')+xy.join(' ')):'').join(' ')+(whole&&el.dataset.area?'Z':''))
   el.setAttribute('fill',whole&&el.dataset.area?'#ff443c40':'none')
  }
 }
 tools.afterGlobe.push(project)
 function buildSphere(pins,lines){
  sphere.innerHTML=lines.map(d=>'<path stroke="#ff6154" stroke-width="3" '+(d.kind==='area'?'data-area="1"':'')+'/>').join('')+pins
  const ll=xy=>window.KGGeo.toLL(...xy)
  globePaths=[...sphere.querySelectorAll('path')].map((el,i)=>[el,lines[i].points.map(ll)])
  globePins=[...sphere.querySelectorAll('[data-point]')].map(el=>[el,ll(el.dataset.point.split(' ').map(Number))])
  lastProjection=''
  if(tools.globeMode&&map.globe)project(map.globe)
 }
 sphere.addEventListener('click',e=>{
  const pin=e.target.closest('[data-spot]')
  if(pin)choose(+pin.dataset.spot,+pin.dataset.place)
 })
 function svg(){
  if(!ready||!visible())return
  const f=selectedFront()
  const areas=(f?.actors||[]).map(id=>`<path d="${tools.shape(id)||''}" fill="${colorFor(f)}" fill-opacity=".19" stroke="${colorFor(f)}" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`).join('')
  const sites=(f?.sites||[]).filter(id=>!city(f,id)).map(id=>`<path d="${tools.provincePath(id)||''}" fill="#efa530" fill-opacity=".21" stroke="#ffc65b" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')
  const pins=fronts.flatMap((x,i)=>x.sites.map((k,j)=>{
   const p=point(x,k)
   if(!p)return ''
   const color=i===selected?'#ffcd56':colorFor(x)
   return `<g data-point="${p.join(' ')}" data-spot="${i}" data-place="${j}" class="war-pin"><title>${esc(x.name)} · ${esc(place(x,k))}</title><circle r="13" fill="#121723" stroke="${color}" stroke-width="2"/><text y="4" text-anchor="middle" fill="${color}" font-weight="bold" font-size="12">${i+1}</text></g>`
  })).join('')
  const lines=fronts.flatMap((x,i)=>x.drawings.map(d=>({...d,index:i})))
  if(drawing)lines.push(drawing)
  const shapes=lines.map(d=>`<path ${d===drawing?'id="frontDraft"':''} d="${path(d.points)}${d.kind==='area'&&d.points.length>2?'Z':''}" stroke="${d===drawing?'#70fff4':'#ff4c54'}" stroke-linejoin="round" stroke-width="3" vector-effect="non-scaling-stroke" fill="${d.kind==='area'?'#ff443c40':'none'}"><title>${esc(d.label)}</title></path>`).join('')
  layer.innerHTML=areas+sites+shapes+pins
  buildSphere(pins,lines)
  tools.highlight(f?.actors||[],f?colorFor(f):'#ff8573')
  scale()
 }
 tools.afterView.push(scale)
 function terrainCard(){
  const t=ground[province]
  if(!t)return '<p>Выберите провинцию на карте. Нажмите на её территорию или введите номер ниже.</p>'
  return `<div class="ground-card"><small>№ ${province} · ${esc(t.type)}${t.coast?' · у моря':''}</small><b>${esc(prov(province)?.name)}</b>
   ${t.hint?`<p>${esc(t.hint)}</p>${t.coast?'<p>Первая высадка даёт лёгкой пехоте +10%, механизированным +5%.</p>':''}
   ${t.towns.length?`<p>Штурм города · ${t.towns.map(esc).join(', ')}. Шагоходные +10%, лёгкие и механизированные +5%. Город заменяет рельеф.</p>`:''}`:''}</div>`
 }
 function paint(){
  panel.hidden=!open
  if(tools.globeMode&&open&&frame.clientWidth<760&&!by('satPanel').classList.contains('collapsed'))by('satToggle').click()
  if(!ready||!open)return
  const f=selectedFront()
  const editable=gm&&!tools.globeMode
  const keepEdit=by('battleEdit')?.open,keepName=by('battleName')?.value
  panel.innerHTML=`<div class="bt-row"><b>Обстановка</b><button data-action="close" aria-label="Свернуть">×</button></div>
  ${tensionMeter(tension)}
  <div class="bt-row"><label><input id="showFront" type="checkbox" ${visible()?'checked':''}> Конфликты</label>
  <label><input id="showLand" type="checkbox" ${by('provBordersLayer').style.display!=='none'?'checked':''}> Провинции</label></div>
  <select id="frontSelect" aria-label="Горячая точка"><option value="-1">Все очаги · ${fronts.length}</option>${fronts.map((x,i)=>`<option value="${i}" ${selected===i?'selected':''}>${i+1}. ${esc(x.name)}</option>`).join('')}</select>
  ${f?`<div class="front-active">${stageLabel(f.stage)}<p>${esc(f.note)}</p></div><div class="bt-chips">${f.sites.map(k=>`<button data-site="${k}" aria-pressed="${province===k}">${esc(place(f,k))}</button>`).join('')}</div>
  <p>${f.actors.length?'Вовлечены · '+f.actors.map(x=>esc(country(x))).join(', '):'Страны не указаны'}</p>
  ${f.drawings.map((d,i)=>`<div class="bt-row"><button data-locate="${d.province}">${d.kind==='line'?'Фронт':'Участок'} · ${esc(d.label)} · № ${d.province}</button>${editable?`<button data-delete="${i}" aria-label="Удалить участок">×</button>`:''}</div>`).join('')}`:''}
  ${!f&&fronts.length?`<div class="front-index">${fronts.map((x,i)=>`<button class="front-item" data-pick="${i}"><b>${i+1}</b><span>${stageLabel(x.stage)}${esc(x.name)}</span></button>`).join('')}</div>`:''}
  ${f?`<p class="front-key">Метки показывают места событий. Подсветка стран не обозначает границы оккупации.</p>`:''}
  ${terrainCard()}
  <div class="bt-row"><input id="provNumber" type="number" placeholder="№ провинции" min="1" max="1020" aria-label="Номер провинции"><button data-action="search">Перейти</button></div>
  ${editable&&f?`<details id="battleEdit" ${dirty||drawing?'open':''}><summary>Участники и линия фронта · ГМ</summary>
   <div class="bt-chips">${f.actors.map(id=>`<button data-actor="${id}">${esc(country(id))} ×</button>`).join('')}</div>
   <select id="addActor" aria-label="Добавить страну"><option value="">＋ Участник</option>${Object.keys(names()).filter(id=>!f.actors.includes(id)).sort((a,b)=>country(a).localeCompare(country(b),'ru')).map(k=>`<option value="${esc(k)}">${esc(country(k))}</option>`).join('')}</select>
   <button data-action="pin" ${province?'':'disabled'}>${f.sites.includes(province)?'Убрать метку':'Поставить метку'} ${province?'№ '+province:''}</button>
   ${drawing?`<p>Рисуйте с зажатой кнопкой мыши или касаниями. Для завершения выберите «Готово».</p>
   <div class="bt-row"><button data-action="finish">Готово</button><button data-action="undo">Шаг назад</button><button data-action="cancel">Отмена</button></div>`:`
   <p>Выберите провинцию и назовите участок. Граница на карте не меняет владельца всей провинции.</p>
   <input id="battleName" maxlength="100" placeholder="Название участка" aria-label="Название участка">
   <div class="bt-row"><button data-action="line">Линия фронта</button><button data-action="area">Граница участка</button></div>`}
   <div class="bt-row"><button class="bt-save" data-action="save" ${dirty&&!drawing?'':'disabled'}>Сохранить на карте</button>${dirty?'<button data-action="reset">Сбросить</button>':''}</div>
  </details>`:''}`
  if(keepEdit&&by('battleEdit'))by('battleEdit').open=true
  if(keepName&&by('battleName'))by('battleName').value=keepName
  viewport.classList.toggle('drawing-front',!!drawing)
 }
 function focus(k,front=null){
  const pos=point(front,k)
  if(!pos)return tip('Провинция не найдена')
  province=+k
  tools.show('provBorders')
  if(tools.globeMode)tools.lookAt(...pos,2.4)
  else tools.centerOn(...pos,2)
  paint()
 }
 function choose(i,j=0){
  if(dirty||drawing){paint();return tip('Завершите или сбросьте правку участка.')}
  selected=i;open=true
  tools.show('conflicts')
  const k=selectedFront()?.sites[j]
  if(k)focus(k,selectedFront())
  else {province=0;if(tools.globeMode)tools.lookAt(2390,1500,1);else map.fit();paint()}
  svg()
 }
 async function refresh(){
  const data=await api('/theatre')
  tension=data.tension??session.world.tension;fronts=data.fronts;ground=data.ground;ready=true
  if(!fronts[selected])selected=-1
  dirty=false;drawing=null
  paint();svg()
 }
 async function start(){
  if(!ready){await map.ready();await refresh()}
  open=true
  tools.show('provBorders')
  await tools.ensureProvinces()
  paint();svg()
 }
 toggle.onclick=async()=>{if(open&&!drawing){open=false;paint();return}await start();tools.show('conflicts')}
 window.addEventListener('front-layer',async e=>{
  if(e.detail){await start()}else if(ready){layer.innerHTML='';sphere.replaceChildren();globePaths=[];globePins=[];tools.highlight([],'#ff8573');paint()}
 })
 window.addEventListener('province-picked',async e=>{
  if(drawing)return
  province=+e.detail
  if(!ready)await start()
  open=true;paint()
 })
 panel.onchange=e=>{
  const t=e.target
  if(t.id==='frontSelect')choose(+t.value)
  if(t.id==='showFront')tools.show('conflicts',t.checked)
  if(t.id==='showLand')tools.show('provBorders',t.checked)
  if(t.id==='addActor'&&t.value){selectedFront().actors.push(t.value);dirty=true;paint();svg()}
 }
 panel.onclick=async e=>{
  const button=e.target.closest('button')
  if(!button)return
  const d=button.dataset,action=d.action,f=selectedFront()
  try{
   if(d.pick!==undefined)return choose(+d.pick)
   if(d.site)focus(+d.site,f)
   if(action==='close'){if(!drawing)open=false}
   if(d.locate)focus(+d.locate)
   if(action==='search')focus(+by('provNumber').value)
   if(gm&&f){
    if(d.actor){f.actors=f.actors.filter(x=>x!==d.actor);dirty=true}
    if(d.delete!==undefined){f.drawings.splice(+d.delete,1);dirty=true}
    if(action==='pin'&&province){f.sites=f.sites.includes(province)?f.sites.filter(x=>x!==province):[...f.sites,province];dirty=true}
    if(action==='area'||action==='line'){
     const label=by('battleName').value.trim()
     if(!province||!label)return tip('Нужны провинция и название участка.')
     drawing={kind:action,points:[],label,province}
     tools.show('conflicts')
    }
    if(action==='undo')drawing.points.pop()
    if(action==='cancel')drawing=null
    if(action==='finish'){
     if(drawing.points.length<(drawing.kind==='line'?2:3))return tip('Добавьте ещё точки на карте.')
     f.drawings.push(drawing);drawing=null;dirty=true
    }
    if(action==='reset')return await refresh()
    if(action==='save'){
     button.disabled=true
     const saved=await api('/theatre',f)
     Object.assign(f,saved);dirty=false;tip('Границы участка сохранены')
    }
   }
   paint();svg()
  }catch(err){button.disabled=false;tip(err.message)}
 }
 function mark(e){
  const [x,y]=tools.toMap(e),point=[(x%4087+4087)%4087,Math.max(0,Math.min(y,3554))]
  const last=drawing.points.at(-1)
  if(last&&Math.hypot(point[0]-last[0],point[1]-last[1])*map.view.s<3)return
  if(drawing.points.length<1200){
   drawing.points.push(point)
   const draft=by('frontDraft')
   draft?.setAttribute('d',path(drawing.points)+(drawing.kind==='area'&&drawing.points.length>2?'Z':''))
  }
 }
 viewport.addEventListener('pointerdown',e=>{
  const pin=e.target.closest('[data-spot]')
  if(!drawing&&!pin)return
  e.preventDefault();e.stopImmediatePropagation()
  if(!drawing)return choose(+pin.dataset.spot,+pin.dataset.place)
  pointer=e.pointerId;viewport.setPointerCapture(pointer);mark(e)
 },true)
 viewport.addEventListener('pointermove',e=>{if(drawing&&pointer===e.pointerId){e.stopImmediatePropagation();mark(e)}},true)
 for(const event of ['pointerup','pointercancel'])viewport.addEventListener(event,e=>{if(pointer===e.pointerId){e.stopImmediatePropagation();pointer=null}},true)
 window.addEventListener('earth-view',()=>{
  if(!ready)return
  paint()
  if(!visible())return
  svg()
  if(open&&selectedFront()&&province){
   if(tools.globeMode)focus(province,selectedFront())
   else requestAnimationFrame(()=>requestAnimationFrame(()=>focus(province,selectedFront())))
  }
 })
 const params=new URLSearchParams(location.search),direct=params.get('conflict')
 const fromCard=location.hash.startsWith('#map/earth/globe')&&(params.has('satellite')||params.has('fleet'))
 if(location.hash.startsWith('#map')&&(direct!==null||visible())){
  // Keep the conflict markers, but let the satellite panel own the initial selection.
  if(fromCard&&direct===null)map.ready().then(refresh).catch(e=>tip(e.message))
  else start().then(()=>{if(direct==='all')choose(-1);else if(direct!==null&&fronts[+direct])choose(+direct)}).catch(e=>tip(e.message))
 }
}

export {conflictLayer}
