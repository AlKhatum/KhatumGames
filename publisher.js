import {artwork} from './public/media.js'
import {esc} from './shared.js'
const el=id=>document.getElementById(id)
const uploader=`<input type="file" accept="image/png,image/webp,image/jpeg" name="picture">`
const upload=async(api,file)=>file?.size?(await api('/images',file)).id:''
const input=(label,key,value,rows=0)=>`<label>${label}${rows?`<textarea rows="${rows}" name="${key}">${esc(value)}</textarea>`:`<input name="${key}" value="${esc(value)}">`}</label>`
function panel(title,body,save,cta='Сохранить'){
 const dialog=document.createElement('dialog')
 dialog.className='publish-box'
 dialog.innerHTML=`<form><div class="pub-heading"><h2>${esc(title)}</h2><button type="button" aria-label="Закрыть" data-close>×</button></div>
 ${body}<p role="alert"></p><div class="pub-actions"><button type="submit" class="primary">${esc(cta)}</button><button type="button" data-close>Отмена</button></div></form>`
 dialog.addEventListener('click',e=>{if(e.target.closest('[data-close]'))dialog.close()})
 dialog.addEventListener('close',()=>dialog.remove())
 dialog.addEventListener('submit',async e=>{
  e.preventDefault()
  const btn=e.submitter||dialog.querySelector('[type=submit]')
  btn.disabled=true
  try{
   await save(Object.fromEntries(new FormData(e.target)),dialog)
   dialog.close()
  }catch(err){dialog.querySelector('[role=alert]').textContent=err.message}finally{btn.disabled=false}
 })
 document.body.append(dialog)
 dialog.showModal()
 return dialog
}
function editPost(old,people,api){
 const block=x=>`<div class="pub-block" data-image="${esc(x.image)}">
 ${x.kind==='image'?`<img alt="" src="${artwork(x.image)}">${input('Подпись','caption',x.caption)}`:input('Абзац','body',x.value,4)}
 <button type="button" data-cut>Убрать блок</button></div>`
 const dialog=panel(old?'Правка публикации':'Добавить публикацию из ВК',`
 ${old?`<p>${esc(people.find(p=>p.id===old.country).name)} · ${esc(old.period)}</p>`:`<label>Автор<select name="country">${people.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>`}
 ${input('Заголовок','title',old?.title)}
 <div class="pub-blocks">${(old?.blocks||[{kind:'text'}]).map(block).join('')}</div>
 <div class="pub-actions"><button type="button" data-add-text>＋ Абзац</button><button type="button" data-add-image>＋ Изображение</button></div>
 ${input('Ссылка на публикацию в ВК','source',old?.source||'')}
 ${input(old?.reportOnly||old?.verdict?.reportOnly?'Итоги по сводке':'Вердикт ГМа из ВК','ruling',old?.verdict?.text||'',4)}
 <small>Публикация пополнит открытый архив. Показатели страны меняются отдельно в карточке.</small>`,async(data,d)=>{
  const blocks=[]
  for(const node of d.querySelectorAll('.pub-block')){
   const text=node.querySelector('textarea')
   if(text)blocks.push({kind:'text',value:text.value})
   else{
    const image=node.dataset.image||await upload(api,node.querySelector('[type=file]')?.files[0])
    if(!image)throw Error('Выберите файл изображения.')
    blocks.push({kind:'image',image,caption:node.querySelector('[name=caption]').value})
   }
  }
  const result=await api('/manage-post',{id:old?.id,title:data.title,country:old?.country||data.country,blocks,ruling:data.ruling,source:data.source})
  history.replaceState(null,'','/KhatumGames/#wall/'+result.id)
  location.reload()
 })
 dialog.addEventListener('click',e=>{
  const list=dialog.querySelector('.pub-blocks')
  if(e.target.matches('[data-cut]'))e.target.closest('.pub-block').remove()
  if(e.target.matches('[data-add-text]'))list.insertAdjacentHTML('beforeend',block({kind:'text'}))
  if(e.target.matches('[data-add-image]'))list.insertAdjacentHTML('beforeend',`<div class="pub-block">${uploader}${input('Подпись','caption','')}<button type="button" data-cut>Убрать блок</button></div>`)
 })
}
function bindPublishing(root,state,people,api){
 if(state.role!=='gm'||state.readOnly)return
 root.addEventListener('click',event=>{
  const btn=event.target.closest('button')
  if(!btn)return
  if(btn.dataset.manage)editPost(state.posts.find(x=>x.id===btn.dataset.manage),people,api)
  if(btn.dataset.remove){
   const {remove:kind,id}=btn.dataset
   const x=(kind==='post'?state.posts:state.events).find(x=>x.id===id)
   panel('Убрать публикацию?',`<p>${esc(x.title)}</p><p>Запись исчезнет со стены и из сводок. Уже внесённые изменения страны сохранятся.</p>`,async()=>{
    await api('/remove',{kind,id})
    history.replaceState(null,'',kind==='post'?'#wall':'#news')
    location.reload()
   },'Удалить')
  }
 })
}
function gallery(item,api){
 const d=panel(item?'Изменить иллюстрацию':'Новая иллюстрация',`
 ${input('Подпись','title',item?.title,3)}
 <label>Изображение ${uploader}</label>
 ${item?`<img src="${esc(item.img)}" alt=""><label><input type="checkbox" name="hide"> Удалить из галереи</label>`:''}`,async data=>{
  const image=await upload(api,data.picture)
  if(!item&&!image)throw Error('Добавьте изображение.')
  await api('/gallery',{id:item?.id,image,title:data.title,hide:!!data.hide})
  location.reload()
 })
 return d
}
const coverSelector='[data-cover],.library-hero,.library-card,.mast,.teaser,.hero,.country-banner'
const copySelector='[data-edit-text],h1,h2,h3,h4,p,figcaption,blockquote,th,td,li,dt,dd,.library-card b,.library-card small,.ct b,.ct span,.rail-links a,.mast-links a,.section-h a,.rule-tabs a,.subtitle,.greeting small,.credits strong,.ls-passport>div,.rich>div'
const excluded='dialog,form,.dossier,.forces,.state-list,.postTools,#eventsList,#page-map,.news-item,.post-link,[id^=post-],.editor-block,.edit-only,.gm-only,#admin,.identity,.rail-date,.stats,.pub-bar,.cms-image,#wikiQRes,#wtree'
const textSlot=target=>target.closest(copySelector)
function contentKey(node,isCover){
 if(isCover&&node.matches('img')&&node.closest('.brand'))return 'picture:site-logo'
 if(isCover&&node.hasAttribute('data-cover'))return 'cover:'+node.dataset.cover
 const label=node.closest('[data-edit-text],[data-edit],[data-cover]')
 const id=label?.dataset.editText||label?.dataset.edit||label?.dataset.cover
 const path=[]
 for(let n=node;n&&n!==label&&n.id!=='root'&&n.id!=='rail'&&n!==document.body;n=n.parentElement){
  if(n.id){path.unshift('#'+n.id);break}
  const index=[...n.parentElement.children].filter(x=>x.tagName===n.tagName&&!x.classList.contains('cms-image')).indexOf(n)
  path.unshift(n.tagName+index)
 }
 const route=node.closest('#rail')?'rail':location.hash.replace(/^#/,'').split('/').slice(0,4).join('/')||'home'
 const href=node.closest('a')?.getAttribute('href')
 const scope=id||(route==='rail'&&href?'nav:'+href:route+':'+(href||''))
 return (isCover?'picture:':'text:')+scope+':'+path.join('.')
}
function editor(node,cover,existing,api){
 const key=contentKey(node,cover),pic=node.matches('img')
 const body=`${cover?'':input('Текст','copy',existing?.text??node.innerText,5)}
 <label>${cover?'Заменить изображение':'Добавить изображение после текста'}${uploader}</label>
 ${cover?'':input('Подпись к изображению','caption',existing?.caption)}
 ${existing?.image?'<label><input type="checkbox" name="clear"> Убрать загруженное изображение</label>':''}
 ${cover?'<label><input type="checkbox" name="hide"> Скрыть изображение</label>':''}
 ${existing?'<label><input type="checkbox" name="reset"> Вернуть исходный материал</label>':''}
 <small>После сохранения правка станет видна всем посетителям локального сайта.</small>`
 panel(pic||cover?'Обложка или изображение':'Редактировать текст',body,async data=>{
  const image=await upload(api,data.picture)||(!data.clear&&existing?.image)||''
  const text=!cover&&(data.copy!==node.innerText||existing?.text!==undefined)?data.copy:undefined
  await api('/content',{key,text,image,caption:data.caption,reset:!!data.reset,hide:!!data.hide})
  location.reload()
 })
}
function replaceCopy(node,text){
 if(node.innerText===text||node.textContent===text)return
 const icons=[...node.querySelectorAll(':scope>svg,:scope>img')]
 node.replaceChildren(...icons,document.createTextNode(text))
 node.style.whiteSpace='pre-line'
}
function mount(node,item,picture){
 if(picture){
  const url=item.image?artwork(item.image):''
  if(node.matches('img')){
   if(item.hide)node.hidden=true
   else if(url&&node.getAttribute('src')!==url)node.src=url
   return
  }
  const face=node.querySelector('.cover-img,img')||node
  if(face.tagName==='IMG'){
   face.hidden=!!item.hide
   if(url)face.src=url
  }else{
   face.style.setProperty('background-image',item.hide||!url?'none':`linear-gradient(100deg,#050f2099,#05122335),url("${url}")`,'important')
   face.style.backgroundSize='cover'
   face.style.backgroundPosition='center'
   face.classList.add('new-background')
  }
 }else{
  if(item.text!==undefined)replaceCopy(node,item.text)
  if(item.image&&node.nextElementSibling?.dataset.content!==item.key){
   const fig=document.createElement('figure')
   fig.className='cms-image';fig.dataset.content=item.key
   fig.innerHTML=`<img alt="${esc(item.caption)}" src="${artwork(item.image)}">${item.caption?`<figcaption>${esc(item.caption)}</figcaption>`:''}`
   node.after(fig)
  }
 }
}
async function publisher({state,api,notify}){
 const gm=state.role==='gm'&&!state.readOnly,items=new Map((await api('/content')).map(x=>[x.key,x]))
 const doc=document.body,rail=el('rail')
 const active=()=>doc.classList.contains('content-edit')
 const available=node=>!node.closest(excluded)&&node.closest('#root,#rail,.page.active,#welcome')
 const find=(node,cover)=>items.get(contentKey(node,cover))
 let queued=false
 function apply(){
  queued=false
  if(items.size){
   for(const node of document.querySelectorAll(copySelector+','+coverSelector+',main img,#rail img')){
    if(!available(node))continue
    const cover=node.matches(coverSelector+',img')
    const entry=find(node,cover)
    if(entry)mount(node,entry,cover)
   }
  }
  if(!gm)return
  if(rail&&!el('editPages')){
   const button=document.createElement('button')
   button.id='editPages'
   button.textContent=active()?'Закончить правку':'✎ Правка страниц'
   button.onclick=()=>{
    doc.classList.toggle('content-edit')
    button.textContent=active()?'Закончить правку':'✎ Правка страниц'
    schedule()
   }
   rail.querySelector('.rail-links')?.after(button)
  }
  const bar=el('pubBar')
  if(!bar)return
  bar.hidden=!active()
  el('pubGallery').hidden=location.hash!=='#gallery'
  el('pubMap').hidden=!location.hash.startsWith('#map')
 }
 function schedule(){
  if(!queued){queued=true;requestAnimationFrame(apply)}
 }
 if(gm){
  doc.insertAdjacentHTML('beforeend',`<div class="pub-bar" id="pubBar" hidden><span>Выберите текст или изображение</span><button id="pubGallery">＋ В галерею</button><button id="pubMap">Объекты карты</button><button id="pubFinish">Готово</button></div>`)
  el('pubFinish').onclick=()=>el('editPages').click()
  el('pubGallery').onclick=()=>gallery(null,api)
  el('pubMap').onclick=()=>mapEditor(api)
  document.addEventListener('click',e=>{
   if(!active()||!available(e.target))return
   const item=e.target.closest('.gal-item')
   const text=textSlot(e.target),face=e.target.closest(coverSelector+',img')
   const selected=e.target.matches('img')?face:text||face
   if(!selected&&!item)return
   e.preventDefault();e.stopImmediatePropagation()
   if(item)return gallery(window.KGSite.data.gallery[[...el('galGrid').querySelectorAll('figure')].indexOf(item)],api)
   editor(selected,selected===face,find(selected,selected===face),api)
  },true)
 }
 if(gm||items.size){
  new MutationObserver(schedule).observe(doc,{childList:true,subtree:true})
  window.addEventListener('routechange',schedule)
  schedule()
 }
}

async function mapEditor(api){
 const map=await (await fetch('/KhatumGames/data/map.json')).json()
 const groups=[['countries','Государства'],['cities','Города'],['provinces','Провинции'],['satellites','Спутники'],['satTypes','Категории спутников'],['alliances','Союзы']]
 const titles={name:'Название',note:'Описание',color:'Цвет',capital:'Столица',pop:'Население',real:'Историческое название',type:'Тип',head:'Глава',gov:'Форма правления',lang:'Язык',regime:'Режим',x:'Положение X',y:'Положение Y',owner:'Страна',cc:'Страна города',h:'Высота орбиты, км'}
 const d=panel('Объекты карты',`<label>Слой<select id="worldLayer" name="layer">${groups.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label>
 <label>Объект<select id="worldEntity" name="id"></select></label><div id="worldFields"></div><label><input type="checkbox" name="reset"> Вернуть исходный объект</label>`,async data=>{
  const values={}
  for(const field of d.querySelectorAll('[data-object]'))values[field.name]=field.type==='number'?Number(field.value):field.type==='checkbox'?field.checked:field.value
  await api('/object',{layer:data.layer,id:data.id,values,reset:!!data.reset,image:await upload(api,data.picture)})
  location.reload()
 })
 function fill(){
  const layer=el('worldLayer').value,item=map[layer][el('worldEntity').value]
  if(!item)return
  const fields={...item,...item.info}
  el('worldFields').innerHTML=Object.entries(fields).filter(([k,v])=>titles[k]&&['number','boolean','string'].includes(typeof v)).map(([k,v])=>{
   const t=typeof v==='boolean'?'checkbox':typeof v==='number'?'number':k==='color'?'color':'text'
   return `<label>${titles[k]}<input data-object name="${k}" type="${t}" step="any" value="${esc(v)}" ${v===true?'checked':''}></label>`
  }).join('')+(layer==='countries'?`<label>Флаг ${uploader}</label>`:'')
 }
 function select(){
  const layer=el('worldLayer').value
  el('worldEntity').innerHTML=Object.entries(map[layer]).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name),'ru')).map(([id,x])=>`<option value="${esc(id)}">${esc(x.name||id)} · ${esc(id)}</option>`).join('')
  fill()
 }
 el('worldLayer').onchange=select
 el('worldEntity').onchange=fill
 select()
}

export {publisher,bindPublishing}
