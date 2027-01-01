import {artwork} from './public/media.js'
import {esc,quarterNames} from './shared.js'
const rich=x=>x.runs?.length?x.runs.map(([s,b,i])=>{
 const text=i?'<em>'+esc(s)+'</em>':esc(s)
 return b?'<strong>'+text+'</strong>':text
}).join(''):esc(x.text)

export function turnKey(label){
 const year=String(label||'').split(' ').at(-1)
 const q=quarterNames.findIndex(name=>name+' '+year===label)
 return q>=0&&/^\d{4}$/.test(year)?year+'-q'+(q+1):''
}
export const turnWall=label=>'#wall'+(turnKey(label)?'/'+turnKey(label):'')
export const byTurn=(a,b)=>turnKey(b.period).localeCompare(turnKey(a.period))||b.time-a.time
export const fromSummary=p=>p.reportOnly||p.verdict?.reportOnly
export const vkLink=(url,title)=>url?`<a class="source-vk" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`:''
const textOf=b=>b.kind==='ul'?b.lines.map(x=>x.text).join('\n'):b.kind==='table'?b.rows.map(row=>row.join(' | ')).join('\n'):b.text
export const articleText=blocks=>blocks.filter(b=>b.kind!=='figure').map(textOf).join('\n\n')
export function revision(blocks,text){
 text=text.replace(/\r\n?/g,'\n').trim()
 if(text===articleText(blocks).trim())return blocks
 const parts=text.split(/\n\n/),count=blocks.filter(b=>b.kind!=='figure').length
 if(parts.length!==count)return null
 const updated=[]
 let i=0
 for(const b of blocks){
  if(b.kind==='figure'){updated.push(b);continue}
  const p=parts[i++]
  if(p===textOf(b)){updated.push(b);continue}
  if(!p.trim())return null
  if(b.kind==='table'){
   const rows=p.split('\n').map(line=>line.split('|').map(v=>v.trim()))
   if(rows.length!==b.rows.length||rows.some((row,j)=>row.length!==b.rows[j].length))return null
   updated.push({kind:b.kind,rows})
  }else if(b.kind==='ul'){
   updated.push({kind:b.kind,lines:p.split('\n').map((text,j)=>b.lines[j]?.text===text?b.lines[j]:{text})})
  }else updated.push({kind:b.kind,text:p})
 }
 return updated
}
function reportTable(b,i,section){
 const [head,...rows]=b.rows
 return `<div id="part-${i}" class="chron-table" role="region" aria-label="${esc(section)}" tabindex="0"><table>
  <thead><tr>${head.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(([first,...rest])=>`<tr><th scope="row">${esc(first)}</th>${rest.map(t=>`<td>${esc(t)}</td>`).join('')}</tr>`).join('')}</tbody>
 </table></div>`
}
const datedEntry=b=>b.kind==='p'&&/^День\s+\d+\./.test(b.text)&&b.runs?.[0]?.[1]
export function story(x,wiki=false){
 let ix=0,section=x.title
 const total=x.blocks.filter(b=>b.kind==='figure').length
 return x.blocks.map((b,i)=>{
  if(b.kind==='figure'){
   const src=artwork(b.image)
   const description=b.caption||section
   ix++
   return `<figure id="part-${i}" class="turn-figure"><a href="${src}" target="_blank" rel="noopener" title="Открыть в полном размере"><img src="${src}" width="${Number(b.width)}" height="${Number(b.height)}" alt="${esc(description)}" loading="${ix===1?'eager':'lazy'}" decoding="async"></a><figcaption>${b.caption?esc(b.caption):''}<small>${String(ix).padStart(2,'0')} / ${total}　↗</small></figcaption></figure>`
  }
  if(b.kind==='table')return reportTable(b,i,section)
  if(b.kind==='ul')return `<ul id="part-${i}">`+b.lines.map(t=>'<li>'+rich(t)+'</li>').join('')+'</ul>'
  if(x.impactMap&&datedEntry(b)){
   section=b.text
   return `<h3 id="part-${i}" class="chron-h3">${rich(b)}</h3>`
  }
  if(['cite','h2','h3'].includes(b.kind))section=b.text
  const tag=({cite:'h3',h2:'h2',h3:'h3',blockquote:'blockquote'})[b.kind]||'p'
  return `<${tag} id="part-${i}" class="chron-${b.kind}">${rich(b)}${b.text?.startsWith('Аудиовложение в оригинале ВК')?'　'+vkLink(x.source,'Источник'):''}</${tag}>`
 }).join('')
}
function indexOfIssue(x,route,selected){
 const grouped=x.blocks.filter(b=>b.kind==='h2').length>16&&x.blocks.some(b=>b.kind==='cite')
 const chapters=[],tables=[]
 let group,subject=x.title
 x.blocks.forEach((b,i)=>{
  if(b.kind==='table')tables.push({i,title:subject})
  if(['h2','h3','cite'].includes(b.kind))subject=b.text
  if(x.impactMap&&['h2','cite'].includes(b.kind)){
   group={i,title:b.text,items:[]}
   chapters.push(group)
  }else if(x.impactMap&&group&&datedEntry(b)){
   group.items.push({i,title:b.text,sub:true})
  }else if(b.kind==='h2'&&/^Часть\s/i.test(b.text)){
   group=null
   chapters.push({i,title:b.text,major:true})
  }else if(grouped&&b.kind==='cite'){
   group={i,title:b.text,items:[]}
   chapters.push(group)
  }else if(b.kind==='h2'||group&&b.kind==='h3'){
   ;(group?.items||chapters).push({i,title:b.text,sub:b.kind==='h3'})
  }
 })
 const item=({i,title,major,sub})=>`<a class="${major?'major':sub?'minor':''}" href="${route}/${i}" ${+selected===i?'aria-current="location"':''}>${esc(title)}</a>`
 const fold=(title,items)=>`<details ${items.some(t=>t.i===+selected)?'open':''}><summary>${esc(title)}</summary>${items.map(item).join('')}</details>`
 return `<aside id="part-index" class="panel issue-index"><small class="kicker">Содержание</small>
 ${chapters.map(c=>c.items?.length?fold(c.title,[{i:c.i,title:'Начало раздела'},...c.items]):item(c)).join('')}
 ${tables.length?fold('Таблицы · '+tables.length,tables):''}
 <small>Иллюстрации · ${x.blocks.filter(b=>b.kind==='figure').length}<br>Нажмите на фото для увеличения</small></aside>`
}
// Only the two large original covers have local WebP previews. Full articles keep their source links.
export function coverImage(cover){
 const id=cover.replace(/\.jpg$/,'')
 if(id==='q1-plate-01'||id==='q2-plate-01')return '/KhatumGames/assets/site/'+id+'-preview.webp'
 return `${artwork(cover)}`
}
export function archiveView(x,gm,selected,sub){
 const route='#news/'+x.id
 const edit=gm?`<a href="#gm/${x.kind}/${x.id}">Редактировать</a>`:''
 const credit=`<small class="kicker">${x.kind==='event'?'Событие　/　':''}${esc(x.period)}　/　${esc(x.author||'ГМ')}</small>`
 const wallLabel=x.wall?.match(/_(\d+)/)?.[1]
 const cover=x.image||x.blocks.find(b=>b.kind==='figure')?.image
 if(!selected)return `<article class="panel digest">${cover?`<a href="${route}"><img src="${coverImage(cover)}" loading="lazy" decoding="async" alt=""></a>`:''}<div>${credit}<h2><a href="${route}">${esc(x.title)}</a></h2><p>${esc(x.lead)}</p><div class="buttons"><a class="primary" href="${route}">${x.kind==='event'?'Читать событие':'Читать сводку'} →</a>${edit}</div></div></article>`
 const atlas=x.impactMap?'<a href="atlas.html?impacts=1#map/earth/flat">Районы ядерных ударов ↗</a>':''
 return `<div class="issue-grid"><article class="panel issue"><header>${credit}<h2>${esc(x.title)}</h2><div class="issue-links">${atlas}<a href="${turnWall(x.period)}">Посты за квартал</a>${vkLink(x.source,'Статья ВК')}${vkLink(x.wall,wallLabel?'Запись №'+wallLabel:'Запись ВК')}${edit}</div></header>${story(x)}<footer><a href="${route}">К началу ↑</a><a href="${turnWall(x.period)}">Игровые посты →</a></footer></article>${indexOfIssue(x,route,sub)}<a class="issue-jump" href="${route}/index">Содержание ↑</a></div>`
}

