// Financial district production is a quarterly flow. Orders below only buy
// capacity for the next turn. No hidden charge for ordinary construction.
import {demand,round,DISTRICT_COST,DISTRICT_OUTPUT} from './services.js'
export const BRANCH_COST=DISTRICT_COST/5
export const BRANCH_OUTPUT=DISTRICT_OUTPUT/5
const integer=n=>Number.isSafeInteger(n)&&n>=0
export function fundingPlan({pop,life,districts,branches,civil,baseServices=0,order='cover'}){
 if(!Number.isFinite(baseServices)||baseServices<0||![districts,branches,civil].every(integer)||!Number.isFinite(pop)||pop<=0||
   !Number.isFinite(life)||life<0||life>100||!['none','district','branch','cover'].includes(order))
    throw Error('Проверьте население, уровень жизни, число объектов и доступные ПО')
 const need=demand(pop,life)
 const output=round(baseServices+districts*DISTRICT_OUTPUT+branches*BRANCH_OUTPUT)
 const shortage=Math.max(0,round(need-output))
 const required=Math.ceil(shortage/BRANCH_OUTPUT)
 const available=Math.floor(civil/BRANCH_COST)
 const units=order==='cover'?Math.min(required,available):
   order==='district'&&civil>=DISTRICT_COST?5:order==='branch'&&available?1:0
 const addDistricts=Math.floor(units/5),addBranches=units%5
 const spent=units*BRANCH_COST,next=round(output+units*BRANCH_OUTPUT)
 return {need,output,shortage,required:required*BRANCH_COST,spent,left:civil-spent,
   addDistricts,addBranches,next,remaining:Math.max(0,round(need-next)),
   spare:Math.max(0,round(next-need)),av:0}
}
