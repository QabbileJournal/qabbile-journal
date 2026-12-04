/* QABBILE Trade Draft Guard — ephemeral per-tab recovery, no server or analytics. */
(function(){'use strict';
 const PREFIX='qabbile-journal-trade-draft-v1:';
 const byId=form=>String(form?.dataset.tradeId||'new').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,100)||'new';
 const key=form=>PREFIX+byId(form);
 const formNow=()=>document.getElementById('tradeForm');
 const isAllowed=form=>form&&form.dataset.demo!=='1';
 function serialize(form){const result={};for(const item of form.elements){if(!item.name||item.type==='file'||item.type==='submit'||item.type==='button'||item.disabled)continue;if(item.type==='checkbox')result[item.name]=item.checked;else result[item.name]=String(item.value).slice(0,12000)}return {version:1,tradeId:byId(form),savedAt:new Date().toISOString(),values:result}}
 function save(form){if(!isAllowed(form)||form.querySelector('.dg-banner'))return;try{sessionStorage.setItem(key(form),JSON.stringify(serialize(form)))}catch{}}
 function get(form){if(!isAllowed(form))return null;try{const raw=sessionStorage.getItem(key(form));if(!raw)return null;const item=JSON.parse(raw);return item?.version===1&&item?.tradeId===byId(form)&&item.values&&typeof item.values==='object'?item:null}catch{return null}}
 function remove(form){try{if(form)sessionStorage.removeItem(key(form))}catch{}}
 function onRender(){const form=formNow();if(!isAllowed(form)||form.dataset.draftMounted==='1')return;form.dataset.draftMounted='1';const data=get(form);if(!data)return;
  const box=document.createElement('div');box.className='dg-banner';box.setAttribute('role','status');box.innerHTML='<div><b>پیش‌نویس ثبت‌نشده پیدا شد</b><small>پیش‌نویس تنها در همین تب مرورگر نگهداری شده است؛ فایل‌های تصویری جزو آن نیستند.</small></div><div class="dg-actions"><button class="btn primary small" type="button" data-dg="restore">بازیابی پیش‌نویس</button><button class="btn small" type="button" data-dg="discard">حذف پیش‌نویس</button></div>';
  form.prepend(box)
 }
 document.addEventListener('input',e=>{const form=e.target.closest?.('#tradeForm');if(form&&e.target.type!=='file')save(form)},true);
 document.addEventListener('change',e=>{const form=e.target.closest?.('#tradeForm');if(form&&e.target.type!=='file')save(form)},true);
 document.addEventListener('click',e=>{
  const btn=e.target.closest?.('[data-dg]');if(!btn)return;
  const form=formNow();if(!form)return;const box=btn.closest('.dg-banner');
  if(btn.dataset.dg==='discard'){remove(form);box?.remove();return}
  if(btn.dataset.dg==='restore'){
   const draft=get(form);if(!draft){box?.remove();return}
   for(const [name,value] of Object.entries(draft.values)){
    const item=form.elements.namedItem(name);
    if(!item||!('value'in item)||item.type==='file')continue;
    if(item.type==='checkbox')item.checked=!!value;
    else if(item.tagName==='SELECT' && ![...item.options].some(o=>o.value===value))continue;
    else item.value=value;
   }
   box?.remove();form.dispatchEvent(new Event('input',{bubbles:true}));
  }
 },true);
 new MutationObserver(onRender).observe(document.documentElement,{subtree:true,childList:true});
 window.QabbileDraft=Object.freeze({clearFor(id){try{sessionStorage.removeItem(PREFIX+(String(id||'new').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,100)||'new'))}catch{}},getFor(id){try{return JSON.parse(sessionStorage.getItem(PREFIX+(id||'new'))||'null')}catch{return null}}});
})();
