import {esc} from './shared.js'
const rich=x=>x.runs?.length?x.runs.map(([s,b,i])=>{
 const text=i?'<em>'+esc(s)+'</em>':esc(s)
 return b?'<strong>'+text+'</strong>':text
}).join(''):esc(x.text)
const textOf=b=>b.kind==='ul'?b.lines.map(x=>x.text).join('\n'):b.text
export const articleText=blocks=>blocks.filter(b=>b.kind!=='figure').map(textOf).join('\n\n')
export function revision(blocks,text){
 if(text===articleText(blocks).trim())return blocks
 const parts=text.split(/\n\n/),lines=blocks.filter(b=>b.kind!=='figure')
 if(parts.length!==lines.length)return null
 let i=0
 return blocks.map(b=>{
  if(b.kind==='figure')return b
  const p=parts[i++]
  if(p===textOf(b))return b
  return b.kind==='ul'?{kind:b.kind,lines:p.split('\n').map(text=>({text}))}:{kind:b.kind,text:p}
 })
}
export const vkLink=(url,title)=>`<a class="source-vk" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`
export function story(x,wiki=false){
 let ix=0,section=x.title
 return x.blocks.map((b,i)=>{
  if(b.kind==='figure'){
   const src='/KhatumGames/public/images/'+encodeURIComponent(b.image)
   const description=b.caption||section
   ix++
   return `<figure class="turn-figure"><a href="${src}" target="_blank" rel="noopener" title="Открыть в полном размере"><img src="${src}" width="${Number(b.width)}" height="${Number(b.height)}" alt="${esc(description)}" loading="${ix===1?'eager':'lazy'}" decoding="async"></a><figcaption>${b.caption?esc(b.caption):''}<small>${String(ix).padStart(2,'0')} / 24　↗</small></figcaption></figure>`
  }
  if(b.kind==='ul')return '<ul>'+b.lines.map(t=>'<li>'+rich(t)+'</li>').join('')+'</ul>'
  if(['cite','h2','h3'].includes(b.kind))section=b.text
  const tag=({cite:'h3',h2:'h2',h3:'h3',blockquote:'blockquote'})[b.kind]||'p'
  return `<${tag} id="part-${i}" class="chron-${b.kind}">${rich(b)}</${tag}>`
 }).join('')
}
export function archiveView(x,gm,selected){
 const route='#news/'+x.id
 const chapters=x.blocks.map((b,i)=>({i,b})).filter(({b})=>b.kind==='h2')
 const edit=gm?`<a href="#gm/${x.kind}/${x.id}">Редактировать</a>`:''
 const credit=`<small class="kicker">${esc(x.period)}　/　${esc(x.author)}</small>`
 if(!selected)return `<article class="panel digest"><a href="${route}"><img src="/KhatumGames/public/images/${esc(x.image)}" alt=""></a><div>${credit}<h2><a href="${route}">${esc(x.title)}</a></h2><p>${esc(x.lead)}</p><div class="buttons"><a class="primary" href="${route}">Читать сводку →</a>${edit}</div></div></article>`
 return `<div class="issue-grid"><article class="panel issue"><header>${credit}<h2>${esc(x.title)}</h2><div class="issue-links">${vkLink(x.source,'Статья ВК')}${vkLink(x.wall,'Запись №142')}${edit}</div></header>${story(x)}<footer><a href="${route}">К началу ↑</a><a href="#wall">Игровые посты →</a></footer></article><aside class="panel issue-index"><small class="kicker">Содержание</small>${chapters.map(({b,i})=>`<a class="${b.text.startsWith('Часть')?'major':''}" href="${route}/${i}">${esc(b.text)}</a>`).join('')}<small>24 иллюстрации · нажмите для увеличения</small></aside></div>`
}

