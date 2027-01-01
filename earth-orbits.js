// The satellite controls and selection are exclusive to the Earth globe.
export function earthOrbits(){
 const map=window.KGMap,tools=map.battlefield,model=window.KGSats,sat=map.sat
 const el=id=>document.getElementById(id)
 const frame=el('mapFrame'),view=el('viewport'),panel=el('satPanel'),head=panel.querySelector('.sat-head'),list=el('satList')
 const enabled=document.createElement('input')
 enabled.type='checkbox';enabled.checked=true;enabled.title='Показывать спутники';enabled.setAttribute('aria-label',enabled.title)
 const caption=head.querySelector('span')
 head.prepend(enabled)
 const filters=document.createElement('div')
 filters.className='orbit-filters'
 filters.innerHTML='<select aria-label="Владелец спутников"></select><select aria-label="Тип спутника"></select><small></small>'
 list.before(filters)
 const [owner,type]=filters.querySelectorAll('select')
 const status=filters.querySelector('small')
 const option=(select,title,id)=>select.add(new Option(title,id))
 const which=it=>(!owner.value||(it.raw.owner||'-')===owner.value)&&(!type.value||it.raw.type===type.value)
 sat.scope=it=>enabled.checked&&which(it)
 const toggle=el('satToggle')
 let initialized=false
 function dropdowns(){
  const selectedOwner=owner.value,selectedType=type.value
  owner.replaceChildren()
  type.replaceChildren()
  option(owner,'Все владельцы','')
  const byCountry=new Map(),types=new Map()
  for(const it of sat.items){
   const id=it.raw.owner||'-'
   const v=byCountry.get(id)||{name:it.s.ownerName||'Международные',n:0}
   v.n++;byCountry.set(id,v)
   types.set(it.raw.type,it.s.typeName)
  }
  for(const [id,v] of [...byCountry].sort((a,b)=>a[1].name.localeCompare(b[1].name,'ru')))option(owner,v.name+' · '+v.n,id)
  option(type,'Все типы','')
  for(const [id,title] of types)option(type,title,id)
  if(byCountry.has(selectedOwner))owner.value=selectedOwner
  if(types.has(selectedType))type.value=selectedType
 }
 function update(){
  const picked=sat.items.filter(which)
  const ids=new Set(picked.map(it=>it.s.id))
  const missing=new Set(picked.filter(it=>it.raw.linkLost).map(it=>it.s.id))
  for(const row of list.children){
   row.hidden=!ids.has(row.dataset.id)
   if(missing.has(row.dataset.id)){
    const tag=row.querySelector('.sat-type')
    if(tag){tag.textContent='Нет связи';tag.title='Нет связи с 27-го дня. Гибель аппарата не подтверждена.';tag.style.color='#ffc274'}
   }
  }
  for(const it of sat.items)if(!sat.scope(it))it.screen=null
  caption.textContent='Спутники · '+ids.size
  status.textContent=ids.size?'На шаре видны аппараты с ближней стороны и над горизонтом.':'По этому фильтру аппаратов нет.'
  if(missing.size)status.textContent+=' Без связи — '+missing.size+'.'
  if(!ids.has(sat.sel))tools.selectSat(picked[0]?.s.id||null,false)
  tools.globeDirty()
 }
 function compact(){
  const short=panel.classList.contains('collapsed')
  toggle.textContent=short?'＋':'−'
  toggle.setAttribute('aria-expanded',String(!short))
  toggle.title=short?'Развернуть список спутников':'Свернуть список спутников'
  toggle.setAttribute('aria-label',toggle.title)
  if(!short&&frame.clientWidth<760&&!el('battlePanel').hidden&&!view.classList.contains('drawing-front'))el('battleToggle').click()
 }
 head.addEventListener('click',e=>{if(e.target!==enabled&&e.target!==toggle)toggle.click()})
 toggle.addEventListener('click',compact)
 for(const select of [owner,type])select.onchange=()=>{
  enabled.checked=true
  update()
  const first=sat.items.find(it=>which(it)&&it.on&&!it.dead)
  if(first)tools.selectSat(first.s.id,true)
  list.scrollTop=0
 }
 enabled.onchange=()=>{if(!enabled.checked){sat.follow=false;el('satFollow').checked=false}update()}
 function openFromCard(){
  const params=new URLSearchParams(location.search)
  const id=params.get('satellite'),country=params.get('fleet')
  const target=sat.items.find(it=>id?it.s.id===id:country&&it.raw.owner===country)
  if(!target)return
  owner.value=target.raw.owner||'-'
  if(id)type.value=target.raw.type
  panel.classList.remove('collapsed')
  const visible=new Set()
  for(const it of sat.items)if(which(it)&&(!id||it===target)){
   it.on=true
   visible.add(it.s.id)
  }
  for(const row of list.children)if(visible.has(row.dataset.id))row.querySelector('input').checked=true
  update()
  tools.selectSat(target.s.id,true)
  const row=Array.from(list.children).find(item=>item.dataset.id===target.s.id)
  if(row)list.scrollTop=row.offsetTop-list.firstElementChild.offsetTop
 }
 function layout(){
  if(!tools.globeMode)return
  for(const it of sat.items)it.pos=model.at(it.raw,sat.time)
  dropdowns()
  if(!initialized&&sat.items.length){initialized=true;openFromCard()}
  compact();update()
 }
 window.addEventListener('earth-view',layout)
 window.addEventListener('atlas-orbits',layout)
 map.ready().then(layout)
}
