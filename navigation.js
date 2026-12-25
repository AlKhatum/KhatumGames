// The static site has no authentication endpoint and accepts no writes.
const files = new Map([
  ['/state', 'state'], ['/session', 'session'],
  ['/content', 'content'], ['/theatre', 'theatre']
])
export async function api(path, body) {
  if (body !== undefined || !files.has(path)) throw Error('Вход временно закрыт')
  const res = await fetch('./public/' + files.get(path) + '.json')
  if (!res.ok) throw Error('Не удалось загрузить данные сайта')
  return res.json()
}

export function connectNavigation() {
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
