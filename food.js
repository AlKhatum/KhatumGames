import {round} from './services.js'
export const FARM_COST=480, FARM_OUTPUT=20, SMALL_COST=120, SMALL_OUTPUT=5
export const STORE_COST=180, STORE_SIZE=15
const floor=x=>Math.floor(x*100+1e-8)/100
const whole=x=>Number.isSafeInteger(x)&&x>=0
const valid=x=>Number.isFinite(x)&&x>=0
const less=(a,b)=>Math.max(0,round(a-b))
// A single good, consumed first for basic nutrition, then for quality.
// The consumer price and quality ramp are tuning values for the prototype.
export function foodDemand(pop,life){
 const basic=round(pop)
 const premium=round(basic*Math.max(0,Math.min(50,life-50))*.004)
 return {basic,premium,need:round(basic+premium)}
}
export function quarter(c){
 const {pop,life,baseFood=0,farms,plots,stores,grain,harvest,contracts,market,treasury,limit,gmLimit,price,shadow,streak}=c
 if(![farms,plots,stores,streak].every(whole)||![baseFood,pop,life,grain,harvest,contracts,market,treasury,limit,gmLimit,shadow,price].every(valid)||
    pop<.01||life>100||price<.01||grain>stores*STORE_SIZE||harvest>200)
  throw Error('Проверьте параметры. Начальный запас не может превышать вместимость хранилищ.')
 const result=foodDemand(pop,life)
 const {need,basic}=result
 const capacity=stores*STORE_SIZE,loss=round(grain*.05)
 const ready=less(grain,loss)
 const own=round((baseFood+farms*FARM_OUTPUT+plots*SMALL_OUTPUT)*harvest/100)
 const supply=round(own+contracts)
 const gap=less(need,supply)
 const draw=Math.min(ready,gap)
 const spending=Math.min(treasury,limit,gmLimit)
 const bought=Math.min(less(gap,draw),round(market),floor(spending/price))
 // Bill in hundredths, rounding the final invoice up to avoid free fractional lots.
 const paid=Math.ceil(Math.round(bought*100)*Math.round(price*100)/100)/100
 const hidden=Math.min(less(less(gap,draw),bought),round(shadow))
 const total=round(supply+draw+bought+hidden)
 const consumed=Math.min(need,total)
 const surplus=less(supply,need)
 const available=round(ready-draw+surplus)
 const stored=Math.min(available,capacity),waste=less(available,stored)
 const hunger=less(basic,consumed)
 const lackingQuality=less(result.premium,less(consumed,basic))
 // A worse shortfall must never spare a country a penalty. A basic
 // shortage can also leave the premium unmet, but costs are never stacked.
 const consecutive=lackingQuality>0?streak+1:0
 const coverage=Math.min(100,consumed/basic*100)
 const qualityHit=!hunger&&consecutive>=2?1:0
 const ratio=Math.round(consumed*100)*100
 const base=Math.round(basic*100)
 const lifeHit=hunger?(ratio<60*base?3:ratio<75*base?2:ratio<=90*base||consecutive>=2?1:0):qualityHit
 const stabilityHit=hunger?(ratio<60*base?4:ratio<75*base?3:ratio<=90*base?2:ratio<=95*base?1:0):0
 return {...result,capacity,loss,ready,own,contracts,gap,draw,bought,paid,hidden,consumed,stored,waste,
  hunger,lackingQuality,consecutive,lifeHit,stabilityHit,qualityHit,coverage:round(coverage),
  complete:round(100*consumed/need),cash:less(treasury,paid),unfilled:less(need,consumed)}
}
export function foodPlan(c,order){
 // Plan against normal harvest and already contracted supply. Avoid building
 // extra capacity merely because this quarter suffered an isolated crop shock.
 if(![c.farms,c.plots,c.civil].every(whole)||![c.pop,c.life,c.contracts,c.baseFood??0].every(valid)||c.pop<.01||c.life>100||
   !['food','farm','plot','store','none'].includes(order))throw Error('Проверьте параметры строительства.')
 const {need}=foodDemand(c.pop,c.life)
 const gap=less(need,(c.baseFood??0)+c.farms*FARM_OUTPUT+c.plots*SMALL_OUTPUT+c.contracts)
 const want=Math.ceil(gap/SMALL_OUTPUT)
 const available=Math.floor(c.civil/SMALL_COST)
 const units=order==='food'?Math.min(want,available):
  order==='farm'&&available>=4?4:order==='plot'&&available?1:0
 const stores=Number(order==='store'&&c.civil>=STORE_COST)
 const spent=units*SMALL_COST+stores*STORE_COST
 return {farms:Math.floor(units/4),plots:units%4,stores,spent,left:c.civil-spent,
  added:units*SMALL_OUTPUT,addedStorage:stores*STORE_SIZE,gap,want:want*SMALL_COST,
  remaining:less(gap,units*SMALL_OUTPUT),av:0}
}

// A reproducible example independent of the country's editable quarterly plan.
export function fourQuarters(pop){
 let prev={pop,life:75,farms:0,plots:0,stores:1,grain:0,harvest:100,market:0,treasury:0,
  limit:0,gmLimit:0,price:1,shadow:0,streak:0}
 return [1,1,1.2,.5].map(multiplier=>{
  const result=quarter({...prev,contracts:round(multiplier*pop)})
  prev={...prev,grain:result.stored,treasury:result.cash,life:prev.life-result.lifeHit,streak:result.consecutive}
  return result
 })
}
