/* Qabile Bank Connection 6.9 — opt-in, per-device protected connection; independent of ledger backups.
   IMPORTANT: This only protects secrets at rest on this origin. Code running on a compromised
   origin can use the key; use HTTPS, CSP and minimal scopes in production. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.QabileBankConnection=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const DB='qabile_bank_connector_v1',STORE='vault';
 function valid(config){
  if(!config||typeof config!=='object')throw Error('کد اتصال معتبر نیست');
  let u;try{u=new URL(String(config.url||''));}catch(e){throw Error('آدرس درگاه معتبر نیست')}
  if(!((u.protocol==='https:')||((u.hostname==='localhost'||u.hostname==='127.0.0.1')&&u.protocol==='http:'))||u.username||u.password||u.search||u.hash)throw Error('درگاه باید HTTPS بدون اطلاعات اضافه در آدرس باشد');
  const token=String(config.token||'');if(!/^[A-Za-z0-9_~.\-+/=]{32,256}$/.test(token))throw Error('کلید اتصال معتبر نیست');
  const workspace=['personal','business'].includes(config.workspace)?config.workspace:'personal';
  return {url:u.href.replace(/\/$/,''),token,workspace};
 }
 function parseCode(raw){
  const input=String(raw||'').trim();if(!/^QB1\.[A-Za-z0-9_-]{30,1200}$/.test(input))throw Error('کد اتصال باید با QB1. شروع شود');
  try{const b64=input.slice(4).replace(/-/g,'+').replace(/_/g,'/');const str=atob(b64);return valid(JSON.parse(new TextDecoder().decode(Uint8Array.from(str,c=>c.charCodeAt(0)))))}catch(e){if(e.message&&e.message.includes('درگاه'))throw e;throw Error('کد اتصال خوانده نشد؛ آن را کامل کپی کن')}
 }
 function open(){return new Promise((resolve,reject)=>{
  if(!('indexedDB'in globalThis)||!globalThis.crypto?.subtle){reject(Error('ذخیره‌سازی امن در این مرورگر در دسترس نیست'));return}
  const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(STORE))q.result.createObjectStore(STORE)};
  q.onerror=()=>reject(q.error||Error('خطای بازکردن صندوق اتصال'));q.onsuccess=()=>resolve(q.result);
 })}
 async function txget(db,key){return new Promise((resolve,reject)=>{const t=db.transaction(STORE,'readonly');const q=t.objectStore(STORE).get(key);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
 async function txput(db,key,data){return new Promise((resolve,reject)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(data,key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
 async function save(config){
  const c=valid(config),db=await open();try{
   let key=await txget(db,'key');if(!key){key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await txput(db,'key',key)}
   const iv=crypto.getRandomValues(new Uint8Array(12));const bytes=new TextEncoder().encode(JSON.stringify(c));
   const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);
   await txput(db,'config',{v:1,iv,ciphertext,storedAt:Date.now()});
  }finally{db.close()}return true;
 }
 async function load(){const db=await open();try{
  const config=await txget(db,'config');if(!config)return null;
  const key=await txget(db,'key');if(!key||config.v!==1)throw Error('اتصال ذخیره‌شده آسیب دیده؛ دوباره جفت کن');
  const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(config.iv)},key,config.ciphertext);
  return valid(JSON.parse(new TextDecoder().decode(plaintext)));
 }finally{db.close()}}
 async function clear(){const db=await open();try{await new Promise((resolve,reject)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).clear();t.oncomplete=resolve;t.onerror=()=>reject(t.error)})}finally{db.close()}}
 return Object.freeze({parseCode,valid,save,load,clear});
});
