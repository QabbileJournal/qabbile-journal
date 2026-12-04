/* QABBILE CLOUD CORE · versioned authenticated encryption + conflict-safe journal merging.
   No service token; the user's encryption passphrase never leaves the browser.
*/
(function(root,factory){
 const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;
 if(root)root.QabbileCloudCore=core;
})(typeof window!=='undefined'?window:null,function(){'use strict';
 const enc=new TextEncoder(),dec=new TextDecoder();
 const toB64=u=>{if(typeof Buffer!=='undefined')return Buffer.from(u).toString('base64');let s='';for(let i=0;i<u.length;i+=16384)s+=String.fromCharCode(...u.slice(i,i+16384));return btoa(s)};
 const fromB64=s=>{if(typeof Buffer!=='undefined')return new Uint8Array(Buffer.from(s,'base64'));const bin=atob(s),x=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)x[i]=bin.charCodeAt(i);return x};
 const crypt=()=>{const c=globalThis.crypto;if(!c?.subtle||!c.getRandomValues)throw Error('برای رمزگذاری، مرورگر امن HTTPS لازم است');return c};
 async function derive(passphrase,salt,rounds){if(typeof passphrase!=='string'||passphrase.length<12)throw Error('رمز همگام‌سازی باید حداقل ۱۲ کاراکتر باشد');const c=crypt(),material=await c.subtle.importKey('raw',enc.encode(passphrase),'PBKDF2',false,['deriveKey']);return c.subtle.deriveKey({name:'PBKDF2',salt,iterations:rounds,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
 const additional=(userId,revision)=>enc.encode('QABBILE:JOURNAL:CLOUD:v1:'+String(userId)+':'+String(revision));
 async function seal(data,passphrase,userId,revision){const c=crypt(),salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12)),rounds=310000,key=await derive(passphrase,salt,rounds),plain=enc.encode(JSON.stringify(data));if(plain.byteLength>4_800_000)throw Error('حجم اطلاعات بیش از ۴٫۸ مگابایت است؛ تصاویر بزرگ را از پرونده‌ها کاهش بده.');const cipher=new Uint8Array(await c.subtle.encrypt({name:'AES-GCM',iv,additionalData:additional(userId,revision),tagLength:128},key,plain));return {v:'1',alg:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:rounds,salt:toB64(salt),iv:toB64(iv),cipher:toB64(cipher)}}
 async function unseal(blob,passphrase,userId,revision){if(!blob||blob.v!=='1'||blob.alg!=='AES-256-GCM'||blob.kdf!=='PBKDF2-SHA256'||blob.iterations!==310000)throw Error('نسخه فایل رمزدار پشتیبانی نمی‌شود');const salt=fromB64(blob.salt),iv=fromB64(blob.iv),cipher=fromB64(blob.cipher);if(salt.length!==16||iv.length!==12||cipher.length<16||cipher.length>8_000_000)throw Error('فایل رمزدار ساختار معتبری ندارد');try{const key=await derive(passphrase,salt,blob.iterations),bytes=await crypt().subtle.decrypt({name:'AES-GCM',iv,additionalData:additional(userId,revision),tagLength:128},key,cipher);return JSON.parse(dec.decode(bytes))}catch{throw Error('رمز همگام‌سازی نادرست است یا اطلاعات ابری مخدوش شده است')}}
 const sig=x=>JSON.stringify(x,Object.keys(x||{}).sort());
 function mergeJournals(local,remote){const out=JSON.parse(JSON.stringify(remote)),conflicts=[],additions={};
   const types=[['accounts',x=>String(x.id)],['trades',x=>String(x.id)],['strategies',x=>String(x.id)],['flows',x=>String(x.id)],['sessions',x=>String(x.date)],['weeklyReports',x=>String(x.weekStart)+'|'+String(x.accountId)],['reviews',x=>String(x.id||x.date||x.when)]];
   for(const [field,key] of types){const a=Array.isArray(local[field])?local[field]:[],b=Array.isArray(remote[field])?remote[field]:[];const map=new Map(b.map(x=>[key(x),x]));additions[field]=0;
     for(const one of a){const id=key(one);if(!map.has(id)){map.set(id,one);additions[field]++}else if(JSON.stringify(map.get(id))!==JSON.stringify(one))conflicts.push(field+':'+id)}out[field]=[...map.values()];
   }
   if(JSON.stringify(local.settings)!==JSON.stringify(remote.settings))conflicts.push('settings');
   // Merge audit history without changing any financial record.
   const hist=new Map([...(remote.audit||[]),...(local.audit||[])].filter(Boolean).map(x=>[String(x.when)+'|'+String(x.message),x]));out.audit=[...hist.values()].sort((a,b)=>String(a.when).localeCompare(String(b.when))).slice(-500);
   const trash=new Map([...(remote.trash||[]),...(local.trash||[])].filter(x=>x?.trade?.id).map(x=>[x.trade.id,x]));out.trash=[...trash.values()].slice(-30);
   return {ok:conflicts.length===0,conflicts,additions,merged:out};
 }
 return Object.freeze({seal,unseal,mergeJournals,toB64,fromB64});
});
