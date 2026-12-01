/* Local notice only. No tracking, data collection, storage changes, or forced redirect. */
(()=>{'use strict';
 const dialog=document.getElementById('hy-migration-notice');
 const backup=document.getElementById('hy-migration-backup');
 const ack=document.getElementById('hy-migration-ack');
 if(!dialog||!backup||!ack)return;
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
