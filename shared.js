export function defaults(c){
 const {id,pop,life=75,civil=600,treasury=30,food=0,services=0}=c
 return {id,version:c.version,pop,life,civil,baseFood:food,baseServices:services,queued:c.queued,districts:0,branches:0,
  farms:0,plots:0,harvest:100,contracts:0,stores:c.stores??0,grain:0,
  price:1,treasury,limit:0,gmLimit:30,market:10,shadow:0,streak:0}
}

export const levels=['Не задана','Низкая','Умеренная','Повышенная','Высокая','Критическая']
export const phases=['Ходы игроков','Вердикты ГМа','Перерыв']
export const quarterNames=['I квартал','II квартал','III квартал','IV квартал']
export const period=x=>quarterNames[x.quarter-1]+' '+x.year
export const esc=x=>String(x??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
