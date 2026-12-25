// The legacy wiki expects an event handler to populate this lore entry.
// Render a public snapshot. The private country model stays on the server.
addEventListener('kg:calc-hydrate',async e=>{
 const host=e.detail.querySelector('[data-calc="rating"]')
 if(!host)return
 try{
  const response=await fetch('/KhatumGames/data/rankings.json')
  if(!response.ok)throw Error()
  const rows=await response.json()
  host.innerHTML='<p>До 100 баллов. Экономика и ресурсы дают до 39, население и общество — до 30, вооружённые силы — до 21, технологии — до 10. Изменения ГМа учитываются после сохранения. <a href="#wiki/mech/indicators/power">Как читать индекс</a></p><div class="mt-wrap"><table class="mt"><thead><tr><th>Место</th><th>Государство</th><th>Индекс</th></tr></thead><tbody></tbody></table></div>'
  const body=host.querySelector('tbody')
  rows.forEach((item,i)=>{
   const row=body.insertRow()
   row.insertCell().textContent=item.rank
   const link=document.createElement('a')
   link.href=item.lore?'#wiki/lore/states/'+item.lore:'#map/earth/flat/'+item.id
   link.textContent=item.name
   row.insertCell().append(link)
   row.insertCell().textContent=item.score.toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})
  })
 }catch{host.textContent='Не удалось загрузить рейтинг. Обновите страницу.'}
})
