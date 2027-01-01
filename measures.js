// The public directory has no country balances or login data.
export const allowance=10,carryLimit=3
export const nextInfluence=remaining=>allowance+Math.min(carryLimit,remaining)
const measures=[
 ['pop','Население, млн',100000,.000001],['stab','Стабильность',100,.01],['support','Поддержка',100,.01],
 ['tech','Уровень технологий',10,.01],['treasury','Казна',1e9,.01],
 ['factories','Заводы',1e7,1],['vpk','Из них ВПК',1e7,1],
 ['av','Влияние, АВ',allowance+carryLimit,1],['life','Уровень жизни',100,.01],['civil','Гражданские ПО',1e6,1],
 ['raw','Недра',1e8,.01],['food','Продовольствие',1e8,.01],['services','Услуги',1e8,.01],['data','Данные',1e8,.01],
 ['land','Дивизии',1e6,1],['ships','Корабли',1e6,1],['air','Авиация, всего',1e7,1],['stores','Зернохранилища',50000,1],['damaged','Корабли в ремонте',1e7,1],['reserved','Резерв казны',1e9,.01]
]
const show=x=>x==null?'—':Number(x).toLocaleString('ru-RU',{maximumFractionDigits:2})
const details=[['capital','Столица'],['leader','Глава государства'],['form','Форма правления'],['regime','Режим'],['vector','Вектор'],['special','Особые формирования · видны игроку'],['message','Сообщение игроку']]
const formatChange=({key,from,to})=>{
 const measure=measures.find(([id])=>id===key)
 const number=key==='pop'?v=>Number(v).toLocaleString('ru-RU',{maximumFractionDigits:6}):show
 return (measure?.[1]||details.find(([id])=>id===key)?.[1]||({name:'Название',territory:'Зависимость',flag:'Флаг'})[key]||key)+' · '+(measure?number(from):from||'—')+' → '+(measure?number(to):to||'—')
}

export {measures,show,details,formatChange}
