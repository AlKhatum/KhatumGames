// Quarterly service production and domestic demand, population in millions.
export const DISTRICT_COST=600, DISTRICT_OUTPUT=25
export const round=x=>Math.round((x+1e-10)*100)/100||0
export const demand=(pop,life)=>round(pop*(1+life/50))
