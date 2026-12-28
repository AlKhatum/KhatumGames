// Browser and Node use the same packet format. Passwords never leave the device.
const encoder=new TextEncoder()
const tag=id=>encoder.encode('Beyond Earth • карточка v1 • '+id)
export async function derive(password,salt){
 const base=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits'])
 return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},base,256))
}
async function key(bytes){
 return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
}
export async function seal(id,password,raw){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const secret=await derive(password,salt)
 const box=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:tag(id)},await key(secret),raw)
 const packet=new Uint8Array(28+box.byteLength)
 packet.set(salt);packet.set(iv,16);packet.set(new Uint8Array(box),28)
 return packet
}
export async function decrypt(id,secret,packet){
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.slice(16,28),additionalData:tag(id)},await key(secret),packet.slice(28))
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const result=await new Response(stream).json()
 if(result.id!==id||!result.cards||!result.forces||!result.theatre)throw Error('Неверная карточка')
 if(id!=='gm'&&(Object.keys(result.cards).join(',')!==id||Object.keys(result.forces).join(',')!==id))throw Error('Неверная страна')
 return result
}
