import sharp from 'sharp'
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {sha,hash,yearOK,limit,locationFor,decade,checkIndex,bounded} from './schema.mjs'
sharp.cache(false)
sharp.concurrency(1)
export async function convert(data){
 const input=sharp(data,{limitInputPixels:40000000,failOn:'error'})
 const {format,width,height,pages}=await input.metadata()
 if(!['jpeg','webp','png'].includes(format)||pages>1)throw Error('Unsupported or animated image')
 // Re-encode even small uploads. This strips metadata and trailing data.
 for(let side=Math.min(1920,Math.max(width,height));side>0;side=Math.floor(side*.8)){
  let best
  for(const q of [92,84,76,68,60,52]){
   const b=await input.clone().rotate().resize(side,side,{fit:'inside',withoutEnlargement:true})
    .webp({quality:q,effort:4}).toBuffer()
   if(b.length<=limit){
    best=b
    if(b.length<150000&&q!==92){
     let lo=q+1,hi=q+7
     while(lo<=hi){
      const quality=(lo+hi)>>1
      const alt=await input.clone().rotate().resize(side,side,{fit:'inside',withoutEnlargement:true})
       .webp({quality,effort:4}).toBuffer()
      if(alt.length>limit)hi=quality-1
      else {best=alt;lo=quality+1}
     }
    }
    return best
   }
  }
 }
 throw Error('Cannot fit WebP budget')
}
const json=(path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n')
export async function sync(root,feed,read){
 if(feed?.v!==1||!yearOK(feed.year)||!Array.isArray(feed.items))throw Error('Invalid media feed')
 const path=join(root,'index.json')
 const data=existsSync(path)?checkIndex(JSON.parse(readFileSync(path,'utf8'))):{v:1,through:2200,files:[]}
 const through=Math.max(feed.year,data.through)
 const existing=new Map(data.files.map(f=>[f.id,f]))
 let added=0,moved=0,errors=0
 for(const f of data.files){
  const next=locationFor(f,through)
  if(next!==f.path){
   const dest=join(root,next)
   mkdirSync(dirname(dest),{recursive:true})
   renameSync(join(root,f.path),dest)
   f.path=next
   moved++
  }
 }
 for(const item of feed.items){
  const {id,owner,quarter,year,source}=item
  const file={id,owner,quarter,year,source}
  file.path=locationFor(file,through)
  if(!hash(source))throw Error('Missing source digest')
  if(existing.has(id)){
   if(existing.get(id).source!==source)throw Error('Immutable media ID conflict')
   continue
  }
  if(added>=100)break
  try{
   const bytes=await read(item)
   if(bytes.length>8388608||sha(bytes)!==source)throw Error('Source changed')
   const out=await convert(bytes)
   file.bytes=out.length
   file.digest=sha(out)
   mkdirSync(dirname(join(root,file.path)),{recursive:true})
   writeFileSync(join(root,file.path),out,{flag:'wx'})
   existing.set(id,file)
   data.files.push(file)
   added++
  }catch{
   errors++
   console.error('Cannot publish image',id)
  }
 }
 data.through=through
 data.files.sort((a,b)=>a.year-b.year||a.quarter-b.quarter||(a.id<b.id?-1:1))
 checkIndex(data)
 const archives=new Map()
 for(const f of data.files)if(f.path.startsWith('archive/')){
  const period=decade(f.year)
  if(!archives.has(period))archives.set(period,[])
  archives.get(period).push(f)
 }
 for(const [period,files] of archives)json(join(root,'archive',period,'catalog.json'),{period,files})
 json(path,data)
 return {added,moved,errors,files:data.files.length,bytes:data.files.reduce((s,f)=>s+f.bytes,0)}
}
export async function pull(root,origin,get=fetch){
 if(!/^https:\/\/[a-z0-9][a-z0-9-]*\.alwaysdata\.net$/.test(origin))throw Error('Check BE_ORIGIN')
 const load=async(path,max)=>bounded(await get(origin+path,{redirect:'error',signal:AbortSignal.timeout(30000)}),max)
 const feed=JSON.parse(await load('/api/media/export',4200000))
 return sync(root,feed,x=>load('/api/images/'+x.id,8388608))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const outcome=await pull(process.argv[2],process.env.BE_ORIGIN)
 console.log(outcome)
 if(outcome.errors)console.error('Unprocessed images remain in the queue')
}
