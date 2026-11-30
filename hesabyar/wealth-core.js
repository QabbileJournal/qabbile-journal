/* Qabile Finance OS 3.0 — pure portfolio & ledger diagnostics. No storage or network access. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.QabileWealth=api;
})(typeof window!=='undefined'?window:null,function(){'use strict';
 const cleanNumber=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
 const add=(a,b)=>a===null||b===null?null:a+b;
 const round=n=>n===null?null:Math.round((n+Number.EPSILON)*1e8)/1e8;
 function buildPortfolio({accounts=[],debts=[],gold=null,base='IRT',convert=()=>null}={}){
  const missing=new Set(),details=[];
  let liquid=0,overdraft=0,receivable=0,payable=0;
  function value(amount,currency,kind,id){
   const n=cleanNumber(amount);
   if(n===null){missing.add(currency||'?');return null;}
   if(Math.abs(n)<1e-10)return 0;
   let v=null;
   try{v=cleanNumber(convert(n,currency,base));}catch(_error){v=null;}
   if(v===null){missing.add(currency||'?');return null;}
   details.push({kind,id,currency,native:n,converted:v});
   return v;
  }
  for(const a of accounts){const v=value(a.balance,a.currency,'account',a.id);if(v===null){liquid=null;overdraft=null;continue;}if(liquid!==null&&overdraft!==null){if(v>=0)liquid+=v;else overdraft+=-v;}}
  for(const d of debts){const unpaid=cleanNumber(d.remaining);if(unpaid===null){missing.add(d.currency||'?');continue;}if(unpaid<=0)continue;const dir=d.direction==='receivable'?'receivable':d.direction==='payable'?'payable':null;
   if(!dir)continue;const v=value(unpaid,d.currency,dir,d.id);if(v===null){if(dir==='receivable')receivable=null;else payable=null;continue;}if(dir==='receivable'&&receivable!==null)receivable+=v;if(dir==='payable'&&payable!==null)payable+=v;
  }
  let goldValue=0;
  const goldGrams=Math.max(0,Number(gold?.equivalent18)||0);
  if(goldGrams>1e-8){goldValue=value(gold?.valueIRT,'IRT','gold','gold-wallet');}
  const assets=round(add(add(liquid,goldValue),receivable));
  const liabilities=round(add(overdraft,payable));
  const net=assets===null||liabilities===null||missing.size?null:round(assets-liabilities);
  const hasGaps=missing.size>0||assets===null||liabilities===null;
  return {base,missing:[...missing],complete:!hasGaps,
    liquid:round(liquid),overdraft:round(overdraft),goldValue:round(goldValue),goldGrams,
    receivable:round(receivable),payable:round(payable),assets,liabilities,net,details};
 }
 function auditLedger(book={}){
  const problems=[];const accounts=Array.isArray(book.accounts)?book.accounts:[];
  const tx=Array.isArray(book.transactions)?book.transactions:[];
  const debts=Array.isArray(book.debts)?book.debts:[];
  const checks=Array.isArray(book.checks)?book.checks:[];
  const gold=book.goldWallet&&typeof book.goldWallet==='object'?book.goldWallet:{};
  const ids=new Set(accounts.map(x=>x.id));
  const push=(level,code,message)=>problems.push({level,code,message});
  const seen=new Set();
  for(const a of accounts){
   if(!a.id||seen.has('acc:'+a.id))push('error','duplicate-account','شناسه حساب تکراری یا نامعتبر');seen.add('acc:'+a.id);
   if(typeof a.currency!=='string'||!a.currency)push('error','account-currency','حساب بدون ارز معتبر');
   if(!Number.isFinite(Number(a.openingBalance)))push('error','opening-balance','موجودی اولیه نامعتبر');
  }
  for(const t of tx){
   if(!t.id||seen.has('tx:'+t.id))push('error','duplicate-tx','شناسه تراکنش تکراری یا نامعتبر');seen.add('tx:'+t.id);
   if(!Number.isFinite(Number(t.amount))||Number(t.amount)<=0)push('error','tx-amount','تراکنش با مبلغ نامعتبر');
   for(const aId of(t.type==='transfer'?[t.fromAccountId,t.toAccountId]:[t.accountId]))if(aId&&!ids.has(aId))push('warning','orphan-tx','تراکنش متصل به حساب حذف‌شده');
  }
  for(const d of debts){
   if(!Number.isFinite(Number(d.amount))||Number(d.amount)<0)push('error','debt-amount','طلب یا بدهی با مبلغ نامعتبر');
   const paid=(d.settlements||[]).reduce((s,p)=>s+(Number(p.amount)||0),0);
   if(paid>Number(d.amount)+.0001)push('warning','overpaid','مجموع تسویه از مبلغ بدهی بیشتر است');
  }
  for(const c of checks){if(c.accountId&&!ids.has(c.accountId))push('warning','orphan-check','چک متصل به حساب حذف‌شده');}
  for(const lot of gold.lots||[]){
   const remain=Number(lot.remainingGrams);
   if(!Number.isFinite(remain)||remain<-.000001)push('error','gold-negative','وزن باقی‌مانده طلا نامعتبر است');
  }
  return {errors:problems.filter(p=>p.level==='error').length,warnings:problems.filter(p=>p.level==='warning').length,problems};
 }
 return Object.freeze({buildPortfolio,auditLedger});
});
