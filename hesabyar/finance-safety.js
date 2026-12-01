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
 const TX_TYPES=new Set(['income','expense','transfer','capital_in','capital_out']);
 const CHECK_STATUSES=new Set(['pending','cleared','bounced','cancelled']);
 const CHECK_DIRECTIONS=new Set(['incoming','outgoing']);
 const CHECK_TREATMENTS=new Set(['income','expense','capital']);
 const plain=obj=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj);
 const amount=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<MAX_AMOUNT;
 const strictDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split('-').map(Number);if(y<1000||y>9999||m<1||m>12||d<1||d>31)return false;const parsed=new Date(Date.UTC(y,m-1,d));return parsed.getUTCFullYear()===y&&parsed.getUTCMonth()+1===m&&parsed.getUTCDate()===d};
 // All ids are interpolated in data attributes; reject attribute-breaking characters at the import boundary.
 const id=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,159}$/.test(s);
 const positive=n=>amount(n)&&n>0;
 const b64shape=(s,bytes)=>typeof s==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(s)&&s.length===Math.ceil(bytes/3)*4&&s.endsWith(bytes%3===1?'==':bytes%3===2?'=':'');
 function inspectBackup(data){
  const errors=[],warnings=[],stats={};
  const fail=(scope,message)=>{if(errors.length<80)errors.push(scope+': '+message)};
  const warn=(scope,message)=>{if(warnings.length<80)warnings.push(scope+': '+message)};
  if(!plain(data)||data.version!==1||!plain(data.workspaces)){
   fail('ساختار','فرمت یا نسخه فایل پشتیبان ناسازگار است');return {ok:false,errors,warnings,stats};
  }
  if(data.settings!==undefined&&!plain(data.settings))fail('تنظیمات','ساختار تنظیمات معتبر نیست');
  const pin=data.settings?.pinLock;
  if(pin!==undefined&&pin!==null&&pin!==false){
   if(!plain(pin)||pin.version!==1||!Number.isInteger(pin.iterations)||pin.iterations<100000||pin.iterations>500000||!b64shape(pin.salt,16)||!b64shape(pin.hash,32))fail('تنظیمات','PIN بازیابی‌شده معتبر نیست؛ امکان قفل‌شدن برنامه وجود دارد');
  }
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
    if(!TX_TYPES.has(t.type))fail(scope,`نوع تراکنش ${t.id} پشتیبانی نمی‌شود`);
    if(!strictDate(t.date))fail(scope,`تاریخ تراکنش ${t.id} معتبر نیست`);
    if(t.receipt!=null&&(!plain(t.receipt)||typeof t.receipt.data!=='string'||t.receipt.data.length>3000000||!/^data:(?:image\/(?:png|jpeg|webp)|application\/pdf);base64,[A-Za-z0-9+/]+={0,2}$/.test(t.receipt.data)))fail(scope,`پیوست تراکنش ${t.id} غیرمجاز است`);
    if(t.type==='transfer'){
     if(!id(t.fromAccountId)||!id(t.toAccountId)||t.fromAccountId===t.toAccountId)fail(scope,`انتقال ${t.id} مبدأ و مقصد معتبر ندارد`);
     if(t.receivedAmount!==undefined&&(!amount(t.receivedAmount)||t.receivedAmount<=0))fail(scope,`مبلغ دریافتی انتقال ${t.id} معتبر نیست`);
     for(const a of [t.fromAccountId,t.toAccountId])if(!id(a)||!accountIds.has(a))fail(scope,`انتقال ${t.id} به حساب مفقود متصل است`);
    }else if(!id(t.accountId)||!accountIds.has(t.accountId))fail(scope,`تراکنش ${t.id} به حساب مفقود متصل است`);
   }
   for(const d of debts){if(!plain(d)||!id(d.id)||debtIds.has(d.id)){fail(scope,'شناسه طلب/بدهی تکراری یا نامعتبر');continue;}debtIds.add(d.id);
    if(!amount(d.amount)||d.amount<0)fail(scope,`مبلغ طلب/بدهی ${d.id} معتبر نیست`);
    if(!CURRENCIES.has(d.currency))fail(scope,`ارز طلب/بدهی ${d.id} معتبر نیست`);
    if(d.settlements!==undefined&&!Array.isArray(d.settlements)){fail(scope,`تسویه‌های ${d.id} معتبر نیست`);continue;}
    if(!['receivable','payable'].includes(d.direction))fail(scope,`جهت طلب/بدهی ${d.id} نامعتبر است`);
    const settlementIds=new Set();let paid=0;
    for(const s of d.settlements||[]){
     if(!plain(s)){fail(scope,`رکورد تسویه ${d.id} معتبر نیست`);continue;}
     if(!amount(s.amount)||s.amount<=0)fail(scope,`مبلغ تسویه ${d.id} معتبر نیست`);else paid+=s.amount;
     if(s.id!==undefined&&(!id(s.id)||settlementIds.has(s.id)))fail(scope,`شناسه تسویه ${d.id} تکراری یا نامعتبر است`);
     if(s.id!==undefined)settlementIds.add(s.id);
     if(!strictDate(s.date))fail(scope,`تاریخ تسویه ${d.id} معتبر نیست`);
     if(!id(s.accountId)||!accountIds.has(s.accountId))fail(scope,`تسویه ${d.id} به حساب مفقود متصل است`);
    }
    if(paid>d.amount+1e-5)fail(scope,`مجموع تسویه‌ها از مبلغ ${d.id} بیشتر است`);
   }
   const linkedInitials=new Map();
   for(const x of tx)if(x&&x.sourceDebtId){
    const d=debts.find(d=>d?.id===x.sourceDebtId);
    if(!d)fail(scope,`گردش اولیه ${x.id} به بدهی حذف‌شده متصل است`);
    if(linkedInitials.has(x.sourceDebtId))fail(scope,`چند گردش اولیه برای بدهی ${x.sourceDebtId} ثبت شده`);
    linkedInitials.set(x.sourceDebtId,x);
    if(d&&(x.type!==(d.direction==='receivable'?'capital_out':'capital_in')||Math.abs(x.amount-d.amount)>.00001))fail(scope,`گردش اولیه بدهی ${d.id} با اصل بدهی هماهنگ نیست`);
    if(d){const a=accounts.find(a=>a.id===x.accountId);if(a&&a.currency!==d.currency)fail(scope,`ارز گردش اولیه بدهی ${d.id} هماهنگ نیست`);}
   }
   const checkIds=new Set();
   for(const c of book.checks||[]){
    if(!plain(c)||!id(c.id)||checkIds.has(c.id)){fail(scope,'شناسه چک تکراری یا نامعتبر');continue;}
    checkIds.add(c.id);
    if(!amount(c.amount)||c.amount<=0)fail(scope,`مبلغ چک ${c.id} معتبر نیست`);
    if(!CHECK_STATUSES.has(c.status))fail(scope,`وضعیت چک ${c.id} معتبر نیست`);
    if(!CHECK_DIRECTIONS.has(c.direction))fail(scope,`جهت چک ${c.id} معتبر نیست`);
    if(c.treatment!==undefined&&!CHECK_TREATMENTS.has(c.treatment))fail(scope,`نوع ثبت مالی چک ${c.id} معتبر نیست`);
    const linked=accounts.find(a=>a.id===c.accountId);
    if(!linked)fail(scope,`چک ${c.id} به حساب مفقود متصل است`);
    if(!CURRENCIES.has(c.currency)||linked&&linked.currency!==c.currency)fail(scope,`ارز چک ${c.id} با حساب هم‌خوان نیست`);
    for(const im of [c.imageFront,c.imageBack])if(im!=null&&(!plain(im)||typeof im.data!=='string'||im.data.length>3000000||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(im.data)))fail(scope,`تصویر پیوست چک ${c.id} غیرمجاز است`);
    for(const field of ['issueDate','dueDate'])if(!strictDate(c[field]))fail(scope,`تاریخ ${field} چک ${c.id} معتبر نیست`);
    if(c.status==='cleared'&&!strictDate(c.clearedDate))fail(scope,`چک پاس‌شده ${c.id} تاریخ وصول معتبر ندارد`);
    if(c.clearedDate!==undefined&&c.clearedDate!==''&&!strictDate(c.clearedDate))fail(scope,`تاریخ وصول چک ${c.id} معتبر نیست`);
    if(c.debtId){const d=debts.find(d=>d.id===c.debtId);if(!d)fail(scope,`چک ${c.id} به بدهی مفقود متصل است`);else if(d.currency!==c.currency||(d.direction==='receivable')!==(c.direction==='incoming'))fail(scope,`جهت یا ارز چک ${c.id} با بدهی مرتبط نمی‌خواند`);}
   }
   // Enforce all linked records with the same schema during backup import and audit.
   const checkById=new Map((book.checks||[]).filter(c=>plain(c)&&id(c.id)).map(c=>[c.id,c]));
   const settlementsByCheck=new Map();
   for(const d of debts)if(plain(d))for(const st of d.settlements||[]){
    if(!plain(st)||!st.checkId)continue;
    if(!id(st.checkId)||!checkById.has(st.checkId)){fail(scope,`تسویه ${d.id} به چک مفقود وصل است`);continue;}
    if(settlementsByCheck.has(st.checkId))fail(scope,`چک ${st.checkId} بیش از یک بار تسویه شده`);
    settlementsByCheck.set(st.checkId,{d,st});
    const c=checkById.get(st.checkId);
    if(c.status!=='cleared'||c.debtId!==d.id||c.accountId!==st.accountId||Math.abs(c.amount-st.amount)>.00001||c.clearedDate!==st.date)fail(scope,`تسویه و وصول چک ${c.id} با هم سازگار نیستند`);
   }
   for(const c of book.checks||[])if(plain(c)&&c.debtId){
    if(c.status==='cleared'&&!settlementsByCheck.has(c.id))fail(scope,`چک پاس‌شده ${c.id} تسویه مرتبط ندارد`);
    if(c.status!=='cleared'&&settlementsByCheck.has(c.id))fail(scope,`چک غیرپاس‌شده ${c.id} تسویه مرتبط دارد`);
   }
   const budgetIds=new Set(),budgetPairs=new Set();
   for(const b of book.budgets||[]){
    if(!plain(b)||!id(b.id)||budgetIds.has(b.id)){fail(scope,'شناسه بودجه تکراری یا نامعتبر');continue;}budgetIds.add(b.id);
    if(!positive(b.limit))fail(scope,`سقف بودجه ${b.id} باید مثبت باشد`);
    if(!CURRENCIES.has(b.currency))fail(scope,`ارز بودجه ${b.id} نامعتبر است`);
    if(typeof b.category!=='string'||!b.category.trim())fail(scope,`دسته بودجه ${b.id} نامعتبر است`);
    const pair=b.category+'|'+b.currency;if(budgetPairs.has(pair))fail(scope,`بودجه ${b.id} برای همان دسته و ارز تکراری است`);budgetPairs.add(pair);
   }
   const recurringIds=new Set();
   for(const r of book.recurring||[]){
    if(!plain(r)||!id(r.id)||recurringIds.has(r.id)){fail(scope,'شناسه برنامه دوره‌ای تکراری یا نامعتبر');continue;}recurringIds.add(r.id);
    if(!['income','expense'].includes(r.type)||!positive(r.amount)||!strictDate(r.nextDate))fail(scope,`مبلغ/نوع/تاریخ برنامه دوره‌ای ${r.id} نامعتبر است`);
    const a=accounts.find(a=>a.id===r.accountId);
    if(!a||r.currency!==a.currency)fail(scope,`برنامه دوره‌ای ${r.id} به حساب معتبر با ارز یکسان وصل نیست`);
   }
   const goalIds=new Set();
   for(const g of book.goals||[]){
    if(!plain(g)||!id(g.id)||goalIds.has(g.id)){fail(scope,'شناسه هدف پس‌انداز تکراری یا نامعتبر');continue;}goalIds.add(g.id);
    if(!CURRENCIES.has(g.currency)||!positive(g.target)||!amount(g.saved??0)||Number(g.saved??0)<0)fail(scope,`مبلغ یا ارز هدف ${g.id} نامعتبر است`);
    if(g.dueDate&& !strictDate(g.dueDate))fail(scope,`تاریخ هدف ${g.id} نامعتبر است`);
    if(g.movements!==undefined&&!Array.isArray(g.movements))fail(scope,`حرکات هدف ${g.id} ساختار معتبر ندارد`);
    const movementIds=new Set();
    for(const m of Array.isArray(g.movements)?g.movements:[]){
     if(!plain(m)||!id(m.id)||movementIds.has(m.id)||!amount(m.amount)||m.amount===0||!strictDate(m.date)){fail(scope,`گردش پس‌انداز ${g.id} معتبر نیست`);continue;}movementIds.add(m.id);
    }
   }
   // Every gold lot must originate in an opening/buy trade. A sell's FIFO allocations
   // must explain the difference between the starting and remaining weight of each lot.
   const lots=book.goldWallet?.lots||[],trades=book.goldWallet?.trades||[],tradeById=new Map(),lotById=new Map(),allocated=new Map();
   for(const t of trades){
    if(!plain(t)||!id(t.id)||tradeById.has(t.id)){fail(scope,'شناسه معامله طلا تکراری یا نامعتبر');continue;}
    tradeById.set(t.id,t);
    if(!['opening','buy','sell'].includes(t.type)||!strictDate(t.date))fail(scope,`نوع/تاریخ معامله طلا ${t.id} معتبر نیست`);
    if(t.accountId&&(!accountIds.has(t.accountId)||!CURRENCIES.has(t.currency)||accounts.find(a=>a.id===t.accountId)?.currency!==t.currency))fail(scope,`حساب معامله طلا ${t.id} نامعتبر است`);
    if(t.type==='sell'){
     if(!Array.isArray(t.allocations)||t.allocations.length===0)fail(scope,`فروش طلا ${t.id} تخصیص FIFO ندارد`);
     let sum=0;
     for(const a of t.allocations||[]){
      if(!plain(a)||!id(a.lotId)||!positive(a.grams)){fail(scope,`تخصیص فروش ${t.id} نامعتبر است`);continue;}
      allocated.set(a.lotId,(allocated.get(a.lotId)||0)+a.grams);sum+=a.grams;
     }
     if(Math.abs(sum-t.grams)>.00001)fail(scope,`مجموع تخصیص فروش ${t.id} با وزن فروش برابر نیست`);
    }
   }
   for(const l of lots){
    if(!plain(l)||!id(l.id)||lotById.has(l.id)){fail(scope,'شناسه موجودی طلا تکراری یا نامعتبر');continue;}lotById.set(l.id,l);
    const origin=tradeById.get(l.tradeId);
    if(!origin||!['opening','buy'].includes(origin.type)||origin.karat!==l.karat||Math.abs(origin.grams-l.grams)>.00001)fail(scope,`موجودی طلا ${l.id} منشأ خرید/افتتاحیه معتبر ندارد`);
    if(!positive(l.grams)||!amount(l.remainingGrams)||l.remainingGrams<-.00001||l.remainingGrams>l.grams+.00001)fail(scope,`وزن موجودی طلا ${l.id} معتبر نیست`);
    if(Math.abs(l.grams-l.remainingGrams-(allocated.get(l.id)||0))>.00001)fail(scope,`موجودی طلا ${l.id} با فروش‌های ثبت‌شده هماهنگ نیست`);
   }
   for(const [lotId] of allocated)if(!lotById.has(lotId))fail(scope,`فروش طلا به موجودی حذف‌شده ${lotId} اشاره دارد`);
   for(const lot of book.goldWallet?.lots||[]){if(!plain(lot)||!Number.isFinite(lot.remainingGrams)||lot.remainingGrams<-.000001)fail(scope,'وزن باقی‌مانده در کیف پول طلا معتبر نیست');}
   for(const trade of book.goldWallet?.trades||[]){if(!plain(trade)||!amount(trade.grams)||trade.grams<=0||![18,21,22,24].includes(trade.karat))fail(scope,'معامله با وزن/عیار نامعتبر در کیف پول طلا');}
  }
  return {ok:errors.length===0,errors,warnings,stats};
 }
 return Object.freeze({inspectBackup,strictDate,validPINRecord:pin=>pin==null||pin===false||(plain(pin)&&pin.version===1&&Number.isInteger(pin.iterations)&&pin.iterations>=100000&&pin.iterations<=500000&&b64shape(pin.salt,16)&&b64shape(pin.hash,32))});
});
