/* Local notice only. No tracking, data collection, storage changes, or forced redirect. */
(()=>{'use strict';
 const dialog=document.getElementById('hy-migration-notice');
 const backup=document.getElementById('hy-migration-backup');
 const ack=document.getElementById('hy-migration-ack');
 if(!dialog||!backup||!ack)return;
 const deadline=Date.parse('2026-12-04T00:00:00+03:30');
 const countdown=dialog.querySelector('.hy-countdown');
 const status=document.getElementById('hy-countdown-status');
 const fields=['hours','minutes','seconds'].map(k=>document.getElementById('hy-countdown-'+k));
 const fa=new Intl.NumberFormat('fa-IR',{minimumIntegerDigits:2,useGrouping:false});
 let timer=null;
 function tick(){
   if(!countdown||!status||fields.some(x=>!x))return false;
   const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
   [Math.floor(left/3600),Math.floor(left/60)%60,left%60].forEach((n,i)=>{const s=fa.format(n);if(fields[i].textContent!==s)fields[i].textContent=s;});
   countdown.classList.toggle('is-expired',left===0);
   if(left===0){status.textContent='مهلت انتقال به پایان رسید';document.getElementById('hy-migration-title').textContent='مهلت انتقال به پایان رسید.';if(timer!==null){clearInterval(timer);timer=null;}}
   return left>0;
 }
 function startCountdown(){if(timer!==null)clearInterval(timer);timer=null;if(tick())timer=setInterval(tick,250);}
 window.addEventListener('pageshow',startCountdown);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)startCountdown();});
 startCountdown();
 let hiddenAt=0;
 function show(){if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else{dialog.setAttribute('open','');document.body.classList.add('hy-migration-fallback');}}}
 function close(){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');document.body.classList.remove('hy-migration-fallback');}
 dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation()});
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();}});
 ack.addEventListener('click',close);
 document.addEventListener('hesabyar:migration-ready',()=>{backup.disabled=false;});
 backup.addEventListener('click',()=>{if(backup.disabled)return;close();document.dispatchEvent(new Event('hesabyar:migration-backup'));});
 window.addEventListener('pageshow',e=>{if(e.persisted)show();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(hiddenAt){const elapsed=Date.now()-hiddenAt;hiddenAt=0;if(elapsed>=120000)show();}});
 show();
})();
