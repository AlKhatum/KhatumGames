// One set of small vector marks for SVG, the list, and both canvas globes.
;(()=>{
 const frame=(shape,tone)=>`<path d="M7 1H17L23 7V17L17 23H7L1 17V7Z" stroke="#041022" stroke-width="2" fill="#071729"/><path d="M7 2H17L22 7V17L17 22H7L2 17V7Z" stroke="${tone}" fill="none" stroke-width="1.7"/><path fill="#edfcff" d="${shape}"/>`
 const cities={
  mega:frame('M5 18V10H8V18ZM9 18V6L12 3L15 6V18ZM16 18V8H19V18Z','#ec8adb'),
  agglo:frame('M5 18V9L10 6V18ZM12 18V5L16 7V18ZM17 18V12H19V18Z','#ffac53'),
  million:frame('M6 17V11H10V17ZM12 17V6H18V17Z','#ffdc5e'),
  large:frame('M5 12L12 5L19 12H17V18H13V13H11V18H7V12Z','#6feeed'),
  big:frame('M6 11L12 5L18 11V18H6Z','#72d9e3'),
  medium:'<circle cx="12" cy="12" r="11" fill="#0b2132" stroke="#beeeee" stroke-width="2"/><path d="M5 12L12 5L19 12L12 19Z" fill="#d2fffc"/>',
  small:'<circle fill="#071a33" cx="12" cy="12" r="12"/><circle fill="#aff7ff" cx="12" cy="12" r="6"/>',
  capital:frame('M4 10L12 4L20 10ZM6 11H9V16H6ZM11 11H13V16H11ZM15 11H18V16H15ZM5 17H19V19H5Z','#ffe697')
 }
 const crown='<path d="M2 5L7 10L12 2L17 10L22 5L19 20H5Z" fill="#ffda59" stroke="#1b1524" stroke-width="2.2" stroke-linejoin="round"/>'
 const satellite={
  station:'M1 7H7V17H1ZM17 7H23V17H17ZM9 5H15V19H9ZM12 2V5M12 19V22M1 12H23',
  square:'M3 16L13 6L18 11L8 21ZM13 5L16 2L22 8L19 11ZM5 7L4 2M8 5L9 2M2 10L5 11',
  diamond:'M12 2L20 20L12 16L4 20ZM12 2V16M5 5L2 9M19 5L22 9',
  triangle:'M4 7L17 20Q3 22 4 7ZM10 14L15 9M14 4Q20 4 20 10M14 1Q23 1 23 10M7 19L5 22',
  dot:'M2 12Q12 -2 22 12Q12 26 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12M12 1V5M12 19V23',
  star:'M4 14L15 3L21 9L10 20L2 22ZM11 7L17 13M6 12L12 18M2 8L7 3M16 21L21 16',
  cross:'M4 12A8 8 0 1 0 20 12A8 8 0 1 0 4 12ZM12 1V8M12 16V23M1 12H8M16 12H23M11 12H13'
 }
 const icon=(shape,color)=>`<g stroke-linecap="round" stroke-linejoin="round"><path fill="#071627" stroke="#031225" stroke-width="4" d="${satellite[shape]||satellite.dot}"/><path fill="none" stroke="${/^#[0-9a-f]{6}$/i.test(color)?color:'#95fbff'}" stroke-width="1.9" d="${satellite[shape]||satellite.dot}"/></g>`
 const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 24 24">${body}</svg>`
 const cache=new Map()
 function get(key,make){
  if(!cache.has(key)){
   const img=new Image()
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(make()))
   cache.set(key,img)
  }
  return cache.get(key)
 }
 function orbit(ctx,s,x,y,selected){
  const img=get(s.shape+s.color,()=>icon(s.shape,s.color)),size=selected?26:18
  if(img.naturalWidth)ctx.drawImage(img,x-size/2,y-size/2,size,size)
  else{ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fillStyle=s.color;ctx.fill()}
 }
 window.Markers={orbit,icon:(s,c)=>svg(icon(s,c)),city:id=>get(id,()=>cities[id]||cities.large),crown:()=>get('crown',()=>crown),
  defs:'<defs>'+Object.entries({...cities,capStar:crown}).map(([key,v])=>`<symbol id="${key==='capStar'?key:'city-'+key}" viewBox="0 0 24 24">${v}</symbol>`).join('')+'</defs>'}
 const style=document.createElement('style')
 style.textContent=Object.entries(cities).map(([k,v])=>`.cp-ico.t-${k}{background:transparent url("data:image/svg+xml,${encodeURIComponent(svg(v))}") center/contain no-repeat!important;box-shadow:none!important;border:0!important}`).join('')+
 '.sat-row svg,.sat-label svg,.sat-list svg,.sat-name + svg, .orbit-mark svg{width:20px;height:20px;vertical-align:middle;flex:none}.orbit-mark{display:flex;align-items:center}'
 document.head.append(style)
})()
