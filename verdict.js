import {FARM_COST,FARM_OUTPUT,SMALL_COST,SMALL_OUTPUT,STORE_COST,STORE_SIZE,foodPlan} from './food.js'
import {DISTRICT_COST,DISTRICT_OUTPUT} from './services.js'
import {BRANCH_COST,BRANCH_OUTPUT,fundingPlan} from './finance.js'
// This is an all-or-nothing quote. Apply explicit decisions to a copy first.
// Automatic requests then fill only the gaps left by those decisions.
export const effects={
 plot:{label:'Малое хозяйство',field:'plots',price:SMALL_COST,output:SMALL_OUTPUT,unit:'еды'},
 farm:{label:'Агрокомплекс',field:'farms',price:FARM_COST,output:FARM_OUTPUT,unit:'еды'},
 store:{label:'Зернохранилище',field:'stores',price:STORE_COST,output:STORE_SIZE,unit:'мест'},
 branch:{label:'Отделение',field:'branches',price:BRANCH_COST,output:BRANCH_OUTPUT,unit:'услуг'},
 district:{label:'Финансовый район',field:'districts',price:DISTRICT_COST,output:DISTRICT_OUTPUT,unit:'услуг'},
 food:{label:'Закрыть нехватку еды'},
 cover:{label:'Закрыть нехватку услуг'}
}
const n=x=>x.toLocaleString('ru-RU')
export function quoteVerdict(country,orders,civil){
 if(!Number.isSafeInteger(civil)||civil<0)throw Error('Укажите доступные гражданские ПО.')
 const c={...country,civil,baseFood:(country.baseFood||0)+(country.queued?.food||0),
  baseServices:(country.baseServices||0)+(country.queued?.services||0)}
 const additions={food:0,services:0,stores:0}
 const seen=new Set()
 const rows=orders.map(({key,quantity})=>{
  if(!Object.hasOwn(effects,key)||seen.has(key))throw Error('Проверьте перечень последствий.')
  seen.add(key)
  const {field,price,output,unit,label}=effects[key]
  if(!field)return {key,label}
  if(!Number.isSafeInteger(quantity)||quantity<1||!Number.isSafeInteger(quantity*price))throw Error('Количество объектов должно быть целым положительным числом.')
  c[field]+=quantity
  if(field==='stores')additions.stores+=quantity
  else additions[unit==='еды'?'food':'services']+=quantity*output
  return {key,label,quantity,spent:quantity*price,detail:`+${n(quantity*output)} ${unit}`}
 })
 for(const row of rows){
  if(row.key==='food'){
   const plan=foodPlan({...c,civil:foodPlan(c,'food').want},'food')
   row.spent=plan.spent
   additions.food+=plan.added
   row.detail=plan.added?`+${n(plan.added)} еды · агрокомплексы ${n(plan.farms)}, малые хозяйства ${n(plan.plots)}`:'Уже обеспечено'
  }
  if(row.key==='cover'){
   const plan=fundingPlan({...c,civil:fundingPlan(c).required})
   row.spent=plan.spent
   additions.services+=plan.spent/BRANCH_COST*BRANCH_OUTPUT
   row.detail=plan.spent?`+${n(plan.next-plan.output)} услуг · районы ${n(plan.addDistricts)}, отделения ${n(plan.addBranches)}`:'Уже обеспечено'
  }
 }
 const spent=rows.reduce((total,row)=>total+row.spent,0)
 const left=civil-spent
 const text=!rows.length?'Только текст. Затрат ПО нет.':
  `Итого ${n(spent)} ПО. `+(left<0?`Не хватает ${n(-left)} ПО. Уменьшите объём или увеличьте бюджет.`:
  `Останется ${n(left)} ПО.`+(spent?' Новые объекты заработают со следующего квартала.':''))
 return {rows,spent,left,text,additions,blocked:left<0}
}
