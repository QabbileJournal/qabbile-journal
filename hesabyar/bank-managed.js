/* Qabile Finance OS 7.1 — managed bank onboarding, no fake server provisioning. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.QabileManagedBank=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const TIMEOUT=9000;
 function urlBase(raw){
  const u=new URL(String(raw||''));
  const local=(u.hostname==='127.0.0.1'||u.hostname==='localhost')&&u.protocol==='http:';
  if(!((u.protocol==='https:')||local)||u.username||u.password||u.search||u.hash||!u.hostname)throw Error('آدرس درگاه امن معتبر نیست');
  return u.href.replace(/\/$/,'');
 }
 function urlLink(raw,mode){
  if(!raw)return '';
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.username||u.password||u.hash)throw Error('لینک نصب امن نیست');
  if(mode==='ios'&&!(u.hostname==='www.icloud.com'&&/^\/shortcuts\/[A-Za-z0-9-]{12,}$/.test(u.pathname)))throw Error('میانبر باید از لینک معتبر iCloud منتشر شود');
  return u.href;
 }
 function service(data){
  if(!data||typeof data!=='object')throw Error('فایل تنظیمات اتصال معتبر نیست');
  if(data.enabled!==true)return Object.freeze({enabled:false,apiBase:'',iosShortcutUrl:'',androidAppUrl:''});
  return Object.freeze({enabled:true,apiBase:urlBase(data.apiBase),iosShortcutUrl:urlLink(data.iosShortcutUrl,'ios'),androidAppUrl:urlLink(data.androidAppUrl,'android')});
 }
 async function request(url,options={}){
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),TIMEOUT);
  try{
   const response=await fetch(url,{...options,signal:controller.signal,cache:'no-store',headers:{Accept:'application/json','Content-Type':'application/json',...(options.headers||{})}});
   if(!response.ok)throw Error(response.status===429?'تعداد درخواست‌ها زیاد است؛ بعداً تلاش کن.':response.status===503?'درگاه در دسترس نیست.':response.status===401?'دسترسی این دستگاه تأیید نشد.':'خطای درگاه: '+response.status);
   const result=await response.json();if(!result||typeof result!=='object')throw Error('پاسخ درگاه معتبر نیست');return result;
  }finally{clearTimeout(timeout)}
 }
 async function loadService(path='./bank-service.json'){
  const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('تنظیمات اتصال در دسترس نیست');return service(await r.json());
 }
 async function bootstrap(conf,{workspace='personal',device='android'}={}){
  if(!conf.enabled)throw Error('سرویس مشترک هنوز فعال نشده است');
  if(!['personal','business'].includes(workspace)||!['android','ios'].includes(device))throw Error('ورودی اتصال معتبر نیست');
  const result=await request(conf.apiBase+'/v1/bootstrap',{method:'POST',body:JSON.stringify({workspace,device,acceptPrivacy:true})});
  if(typeof result.readToken!=='string'||!/^[A-Za-z0-9_-]{40,120}$/.test(result.readToken))throw Error('درگاه کلید معتبر برنگرداند');
  return {readToken:result.readToken};
 }
 async function invite(conf,readToken,platform){
  if(!['android','ios'].includes(platform))throw Error('گوشی معتبر نیست');
  const result=await request(conf.apiBase+'/v1/pair/start',{method:'POST',headers:{Authorization:'Bearer '+readToken},body:JSON.stringify({platform})});
  if(!/^[A-Za-z0-9_-]{35,140}$/.test(String(result.ticket||''))||!Number.isInteger(result.expiresIn)||result.expiresIn<30||result.expiresIn>600)throw Error('پاسخ اتصال گوشی معتبر نیست');
  return {invite:result.ticket,expiresIn:result.expiresIn};
 }
 function androidPairUrl(conf,ticket){
  if(!/^[A-Za-z0-9_-]{35,140}$/.test(String(ticket||'')))throw Error('شناسه اتصال معتبر نیست');
  return 'qabilebank://pair?gateway='+encodeURIComponent(conf.apiBase)+'&ticket='+encodeURIComponent(ticket);
 }
 function iosHandoff(conf,ticket){
  if(!/^[A-Za-z0-9_-]{35,140}$/.test(String(ticket||'')))throw Error('شناسه اتصال معتبر نیست');
  // Shortcuts can read a JSON dictionary from the clipboard on first-run.
  // This is a short-lived single-use ticket, NEVER a long-lived write token.
  return JSON.stringify({qabile:'bank-setup-v1',url:conf.apiBase,ticket,platform:'ios'});
 }
 return Object.freeze({urlBase,service,request,loadService,bootstrap,invite,androidPairUrl,iosHandoff});
});
