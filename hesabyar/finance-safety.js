/* Qabile Finance OS 3.0 — pure backup preflight and data-integrity checks.
   No storage, telemetry or network access. The original ledger schema stays version 1. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.QabileSafety=api;
})(typeof window!=='undefined'?window:null,function(){'use strict';
 const CURRENCIES=new Set('IRT IRR USDT USD EUR GBP CHF JPY CNY CAD AUD NZD SEK NOK DKK SGD HKD KRW INR TRY SAR AED QAR KWD ZAR BRL MXN RUB PLN THB IDR AFN PKR IQD'.split(' '));
 const LIMITS={accounts:20000,transactions:250000,debts:100000,budgets:100000,checks:100000,recurring:100000,goals:100000,customReminders:100000};
 const MAX_AMOUNT=1e15;
 const plain=obj=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj);
 const amount=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<MAX_AMOUNT;
 const strictDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split('-').map(Number);if(y<1000||y>9999||m<1||m>12||d<1||d>31)return false;const parsed=new Date(Date.UTC(y,m-1,d));return parsed.getUTCFullYear()===y&&parsed.getUTCMonth()+1===m&&parsed.getUTCDate()===d};
 const id=s=>typeof s==='string'&&s.length>0&&s.length<=160;
 function inspectBackup(data){
  const errors=[],warnings=[],stats={};
  const fail=(scope,message)=>{if(errors.length<80)errors.push(scope+': '+message)};
  const warn=(scope,message)=>{if(warnings.length<80)warnings.push(scope+': '+message)};
  if(!plain(data)||data.version!==1||!plain(data.workspaces)){
   fail('ساختار','فرمت یا نسخه فایل پشتیبان ناسازگار است');return {ok:false,errors,warnings,stats};
  }
  if(data.settings!==undefined&&!plain(data.settings))fail('تنظیمات','ساختار تنظیمات معتبر نیست');
  const unsafe=['__proto__','prototype','constructor'];
  // Reject pollution keys in any nested imported object before it enters application state.
  const stack=[data];let inspected=0;
  while(stack.length){const node=stack.pop();if(!node||typeof node!=='object')continue;if(++inspected>650000){fail('ساختار','تعداد عناصر فایل از حد ایمن بیشتر است');break;}
   for(const k of Object.keys(node)){if(unsafe.includes(k)){fail('ساختار','کلید ناامن در فایل وجود دارد');break;}const value=node[k];if(value&&typeof value==='object')stack.push(value);}
   if(errors.length>=80)break;
  }
  for(const scope of ['personal','business']){
   const book=data.workspaces[scope];if(!plain(book)){fail(scope,'دفتر مالی وجود ندارد');continue;}
   const mandatory=['accounts','transactions','debts','budgets'];
   for(const name of mandatory)if(!Array.isArray(book[name]))fail(scope,`بخش ${name} معتبر نیست`);
   for(const [name,max] of Object.entries(LIMITS))if(book[name]!==undefined&&(!Array.isArray(book[name])||book[name].length>max))fail(scope,`تعداد/ساختار ${name} نامعتبر است`);
   if(!plain(book.categories)||!Array.isArray(book.categories.income)||!Array.isArray(book.categories.expense))fail(scope,'دسته‌بندی‌ها معتبر نیستند');
   if(book.goldWallet!==undefined&&(!plain(book.goldWallet)||!Array.isArray(book.goldWallet.lots)||!Array.isArray(book.goldWallet.trades)))fail(scope,'دفتر طلای نامعتبر');
   if(errors.length>=80)continue;
   const accounts=Array.isArray(book.accounts)?book.accounts:[], tx=Array.isArray(book.transactions)?book.transactions:[],debts=Array.isArray(book.debts)?book.debts:[];
   stats[scope]={accounts:accounts.length,transactions:tx.length,debts:debts.length,goldTrades:book.goldWallet?.trades?.length||0};
   const accountIds=new Set(),transactionIds=new Set(),debtIds=new Set();
   for(const a of accounts){if(!plain(a)||!id(a.id)||accountIds.has(a.id)){fail(scope,'شناسه حساب تکراری یا نامعتبر');continue;}accountIds.add(a.id);
    if(!CURRENCIES.has(a.currency))fail(scope,`ارز حساب ${a.id} پشتیبانی نمی‌شود`);
    if(!amount(a.openingBalance??0))fail(scope,`موجودی اولیه حساب ${a.id} معتبر نیست`);
   }
   for(const t of tx){if(!plain(t)||!id(t.id)||transactionIds.has(t.id)){fail(scope,'شناسه تراکنش تکراری یا نامعتبر');continue;}transactionIds.add(t.id);
    if(!amount(t.amount)||t.amount<=0)fail(scope,`مبلغ تراکنش ${t.id} معتبر نیست`);
    if(t.date!==undefined&&!strictDate(t.date))fail(scope,`تاریخ تراکنش ${t.id} معتبر نیست`);
    if(t.type==='transfer'){
     if(!id(t.fromAccountId)||!id(t.toAccountId)||t.fromAccountId===t.toAccountId)fail(scope,`انتقال ${t.id} مبدأ و مقصد معتبر ندارد`);
     if(t.receivedAmount!==undefined&&(!amount(t.receivedAmount)||t.receivedAmount<=0))fail(scope,`مبلغ دریافتی انتقال ${t.id} معتبر نیست`);
     for(const a of [t.fromAccountId,t.toAccountId])if(a&&!accountIds.has(a))warn(scope,`انتقال ${t.id} به حساب مفقود متصل است`);
    }else if(t.accountId&&!accountIds.has(t.accountId))warn(scope,`تراکنش ${t.id} به حساب مفقود متصل است`);
   }
   for(const d of debts){if(!plain(d)||!id(d.id)||debtIds.has(d.id)){fail(scope,'شناسه طلب/بدهی تکراری یا نامعتبر');continue;}debtIds.add(d.id);
    if(!amount(d.amount)||d.amount<0)fail(scope,`مبلغ طلب/بدهی ${d.id} معتبر نیست`);
    if(!CURRENCIES.has(d.currency))fail(scope,`ارز طلب/بدهی ${d.id} معتبر نیست`);
    if(d.settlements!==undefined&&!Array.isArray(d.settlements)){fail(scope,`تسویه‌های ${d.id} معتبر نیست`);continue;}
    let paid=0;for(const s of d.settlements||[]){if(!plain(s)||!amount(s.amount)||s.amount<=0)fail(scope,`مبلغ تسویه ${d.id} معتبر نیست`);else paid+=s.amount;
     if(s.date!==undefined&&!strictDate(s.date))fail(scope,`تاریخ تسویه ${d.id} معتبر نیست`);
     if(s.accountId&&!accountIds.has(s.accountId))warn(scope,`تسویه ${d.id} به حساب مفقود متصل است`);
    }
    if(paid>d.amount+1e-5)warn(scope,`مجموع تسویه‌ها از مبلغ ${d.id} بیشتر است`);
   }
   for(const lot of book.goldWallet?.lots||[]){if(!plain(lot)||!Number.isFinite(lot.remainingGrams)||lot.remainingGrams<-.000001)fail(scope,'وزن باقی‌مانده در کیف پول طلا معتبر نیست');}
   for(const trade of book.goldWallet?.trades||[]){if(!plain(trade)||!amount(trade.grams)||trade.grams<=0||![18,21,22,24].includes(trade.karat))fail(scope,'معامله با وزن/عیار نامعتبر در کیف پول طلا');}
  }
  return {ok:errors.length===0,errors,warnings,stats};
 }
 return Object.freeze({inspectBackup,strictDate});
});
