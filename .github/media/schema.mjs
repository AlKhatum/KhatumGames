import {createHash} from 'node:crypto'
export const limit=200000
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
export const safeId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(s)
export const yearOK=y=>Number.isInteger(y)&&y>=2200&&y<=9999
export const decade=y=>(y-y%10)+'-'+(y-y%10+9)
export function locationFor(f,through){
 if(!yearOK(through)||!yearOK(f.year)||f.year>through||!safeId(f.id)||
    !Number.isInteger(f.quarter)||f.quarter<1||f.quarter>4||
    typeof f.owner!=='string'||!/^(gm|\d{1,5})$/.test(f.owner))throw Error('Invalid public image coordinates')
 return [f.year<through-through%10?'archive':'current',decade(f.year),f.year,'Q'+f.quarter,f.owner,f.id+'.webp'].join('/')
}
export function checkIndex(data){
 if(data?.v!==1||!yearOK(data.through)||!Array.isArray(data.files))throw Error('Unknown image index')
 const seen=new Set()
 for(const f of data.files){
  if(seen.has(f.id)||!hash(f.source)||!hash(f.digest)||!Number.isInteger(f.bytes)||f.bytes<12||f.bytes>limit||
    f.path!==locationFor(f,data.through))throw Error('Invalid media index')
  seen.add(f.id)
 }
 return data
}
// No free text, URLs, draft data, private flags or notes enter the export.
export function references(posts,events,pages=false){
 const result=new Map()
 for(const [items,gm] of [[posts,false],[events,true]])for(const item of items){
  if(item.secret||item.private||item.hidden||item.draft||item.deleted||item.isSecret||item.isPrivate||
    (item.visibility&&item.visibility!=='public'))continue
  const p=/^(I|II|III|IV) квартал (\d{4})$/.exec(item.period)
  if(!p)continue
  const owner=gm?'gm':String(item.country)
  const ids=(item.blocks||[]).filter(b=>b.kind==='image'||b.kind==='figure').map(b=>b.image)
  if(gm)ids.push(item.image)
  for(const name of ids){
   if(!name||typeof name!=='string')continue
   const id=pages?name.replace(/\.(jpg|webp|png)$/,''):name
   if(!safeId(id)||result.has(id))continue
   const entry={id,owner,quarter:['','I','II','III','IV'].indexOf(p[1]),year:Number(p[2])}
   locationFor(entry,entry.year)
   result.set(id,entry)
  }
 }
 return result
}
export async function bounded(response,max){
 if(!response.ok||Number(response.headers.get('content-length'))>max)throw Error('Unavailable or oversized media response '+response.status)
 const blocks=[]
 let total=0
 for await(const b of response.body){
  total+=b.length
  if(total>max)throw Error('Media response exceeded limit')
  blocks.push(b)
 }
 return Buffer.concat(blocks)
}
