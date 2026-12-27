// The static site has no authentication endpoint and accepts no writes.
const files = new Map([
  ['/state', 'state'], ['/session', 'session'],
  ['/content', 'content'], ['/theatre', 'theatre']
])
export async function api(path, body) {
  if (body !== undefined || !files.has(path)) throw Error('Статическая страница доступна только для просмотра.')
  const res = await fetch('./public/' + files.get(path) + '.json')
  if (!res.ok) throw Error('Не удалось загрузить данные сайта')
  return res.json()
}

export function connectNavigation({people,state}) {
  const modal=document.getElementById('welcome')
  const country=modal.querySelector('#plCountry')
  const link=modal.querySelector('#openLogin')
  const game=state.gameOrigin
  const ready=/^https:\/\/[a-z0-9][a-z0-9-]*\.alwaysdata\.net$/.test(game)
  const roster=[...new Map(people.map(c=>[c.id,c])).values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'))
  country.replaceChildren(...roster.map(c=>new Option(c.name,c.id)))
  let role='player'
  function refresh(){
    const gm=role==='gm'
    modal.querySelector('#playerLogin').hidden=gm
    modal.querySelector('#gmLogin').hidden=!gm
    for(const button of modal.querySelectorAll('[data-role]'))button.setAttribute('aria-pressed',String(button.dataset.role===role))
    const selection=roster.find(c=>c.id===country.value)
    const preview=modal.querySelector('#viewCountry')
    preview.href='/KhatumGames/atlas.html#wiki/lore/states/'+encodeURIComponent(selection?.article||'')
    preview.hidden=gm||!selection?.article
    link.hidden=!ready
    if(ready)link.href=new URL('#login/'+(gm?'gm':'player/'+country.value),game).href
    modal.querySelector('#connection').textContent=ready?'Пароль вводится на игровом сервере.':'Сервер входа ещё не подключён. Пока доступны открытые разделы сайта.'
  }
  country.onchange=refresh
  function select(kind){
    role=kind==='gm'?'gm':'player'
    refresh()
    if(!modal.open)modal.showModal()
    modal.querySelector(role==='player'?'#plCountry':'[data-role="gm"]').focus()
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('button')
    if(!button)return
    if(button.dataset.login||button.dataset.role)select(button.dataset.login||button.dataset.role)
    if(button.id==='guest'||button.id==='dialogClose')modal.close()
  })
  const login=/^#login\/(gm|player)$/.exec(location.hash)
  if(login)select(login[1])
  const toggle = document.getElementById('menuToggle')
  const shade = document.getElementById('shade')
  function menu(show) {
    document.body.classList.toggle('show-menu', show)
    toggle.setAttribute('aria-expanded', String(show))
    shade.hidden = !show
  }
  toggle.onclick = () => menu(shade.hidden)
  shade.onclick = () => menu(false)
  document.getElementById('rail').addEventListener('click', () => menu(false))
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false) })
  return menu
}
