/* QABBILE / Risk Studio 4.0
   One native journal calculator, market-specific position sizing, optional public market data.
   Not a broker bridge: no unverified broker execution quotes or contract specifications.
   Calculations are deterministic. No orders; existing journal database is untouched. */
(function(root){
 'use strict';
 const M=()=>root.QabbileMarketQuotes;
 const KEY='qabbile-risk-studio-3';
 const FIAT=new Set(['USD','EUR','GBP','JPY','CHF','CAD','AUD','NZD','TRY']);
 const FOREX=['EURUSD','GBPUSD','USDJPY','EURGBP','USDCHF','USDCAD','AUDUSD','NZDUSD','EURJPY','GBPJPY','XAUUSD','XAGUSD'];
 const CRYPTO=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT','ADAUSDT','AVAXUSDT','LINKUSDT','LTCUSDT','INJUSDT','SUIUSDT','UNIUSDT','HYPEUSDT','ASTERUSDT'];
 const BROKERS=[['truetrade','TrueTrade / MT5'],['alpari','Alpari'],['amarkets','AMarkets'],['litefinance','LiteFinance'],['errante','Errante'],['opofinance','OpoFinance'],['xchief','xChief'],['wm','WM Markets'],['proopco','پراپکو (ProopCo) · پراپ‌فرم'],['sgb','سرمایه‌گذار برتر (SGB) · پراپ‌فرم'],['other','بروکر دیگر']];
 const DF={mode:'forex',kind:'spot',venue:'binance',broker:'truetrade',source:'auto',symbol:'EURUSD',currency:'USD',capital:'1000',riskPercent:'1',side:'long',entry:'',stop:'',target:'',autoEntry:true,contract:'100000',step:'0.01',minLot:'0.01',maxLot:'100',qtyStep:'0.00001',minQty:'0.00001',maxQty:'1000000',minNotional:'0',leverage:'100',fee:'0',feeOpen:'0.10',feeClose:'0.10',slippage:'0',conversion:'',contractConfirmed:false,propPhase:'evaluation',propDailyRemaining:'',propOverallRemaining:'',propOpenRisk:''};
 let quote=null,spec=null,conversion=null,quoteReq=0,metaReq=0,convReq=0,quoteCtrl=null,metaCtrl=null,convCtrl=null,pollTimer=null,symbolTimer=null,lastFetch=0,lastPaintError='';
 const PROPS=new Set(['proopco','sgb']);
 const isProp=p=>p.mode==='forex'&&PROPS.has(String(p.broker||''));
 const n=x=> x===null||x===undefined||String(x).trim()===''?NaN:Number(x);
 const good=x=>Number.isFinite(x)&&x>0;
 const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=(v,d=6)=>Number(v).toLocaleString('en-US',{maximumFractionDigits:d});
 const fmtMoney=(v,c)=>`${fmt(v,2)} ${c}`;
 const norm=s=>M()?.clean(s)||String(s||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
 const opt=(value,text,selected)=>`<option value="${safe(value)}" ${selected===value?'selected':''}>${safe(text)}</option>`;
 const field=(k,label,val,extra='')=>`<label class="field"><span>${label}</span><input id="qlot-${k}" name="${k}" value="${safe(val)}" ${extra}></label>`;
 const dec=v=>{const s=Number(v).toFixed(12).replace(/0+$/,'');return Math.min(12,(s.split('.')[1]||'').length)};
 function floorVolume(raw,min,step,max,anchor){
   if(!(good(step)&&good(min)&&good(max))||raw<min-1e-10)return 0;
   const cap=Math.min(raw,max);if(cap<min-1e-10)return 0;
   const k=anchor==='zero'?Math.floor((cap+step*1e-8)/step):Math.floor((cap-min+step*1e-8)/step);
   const v=anchor==='zero'?k*step:min+k*step;
   return v+1e-10<min?0:Number(Math.min(v,max).toFixed(Math.max(dec(step),dec(min))));
 }
 function identify(p){
   const sym=norm(p.symbol);
   if(p.mode==='forex'){
     if(sym==='XAUUSD')return {sym,base:'XAU',quote:'USD',type:'metal',contract:100,step:.01,min:.01,max:100,name:'طلا • XAU/USD (قرارداد نمونه ۱۰۰ اونس)'};
     if(sym==='XAGUSD')return {sym,base:'XAG',quote:'USD',type:'metal',contract:5000,step:.01,min:.01,max:100,name:'نقره • XAG/USD (قرارداد نمونه ۵۰۰۰ اونس)'};
     const m=sym.match(/^([A-Z]{3})([A-Z]{3})$/);
     if(m&&FIAT.has(m[1])&&FIAT.has(m[2])&&m[1]!==m[2])return {sym,base:m[1],quote:m[2],type:'fx',contract:100000,step:.01,min:.01,max:100,name:`${m[1]}/${m[2]} • لات استاندارد نمونه`};
     return {sym,base:null,quote:null,type:'custom',contract:1,step:.01,min:.01,max:100,name:'نماد CFD سفارشی • مشخصات قرارداد ضروری است'};
   }
   const m=sym.match(/^(.+?)(USDT|USDC|USD|EUR|GBP|BTC|ETH)$/);
   if(!m)throw Error('نماد ارز دیجیتال معتبر نیست؛ مانند BTCUSDT.');
   if(p.kind==='spot'&&p.side==='short')throw Error('معامله فروش استقراضی در حالت اسپات پشتیبانی نمی‌شود؛ «فیوچرز» را انتخاب کن.');
   if(p.kind==='linear'&&!['USDT','USDC'].includes(m[2]))throw Error('برای فیوچرز خطی، جفت‌ارز USDT یا USDC انتخاب کن. قرارداد معکوس پشتیبانی نمی‌شود.');
   return {sym,base:m[1],quote:m[2],type:'crypto',contract:1,step:NaN,min:NaN,max:Infinity,name:`${m[1]}/${m[2]} • ${p.kind==='spot'?'اسپات':'فیوچرز خطی'}`};
 }
 function rates(p,ins,entry,stop,target,external){
   const currency=String(p.currency||'').toUpperCase(), from=ins.quote;
   if(!from)throw Error('برای این نماد ارز قیمت‌گذاری مشخص نیست. فقط با مشخصات معتبر بروکر می‌توان محاسبه کرد.');
   if(currency===from)return {loss:1,reward:1,entry:1,status:'same'};
   if(ins.type==='fx' && currency===ins.base)return {loss:1/stop,reward:good(target)?1/target:1/entry,entry:1/entry,status:'base'};
   const manual=n(p.conversion);
   if(good(manual))return {loss:manual,reward:manual,entry:manual,status:'manual'};
   if(external && external.from===from && external.to===currency && good(external.rate) && Date.now()-external.receivedAt<120000)
     return {loss:external.rate,reward:external.rate,entry:external.rate,status:'market'};
   throw Error(`برای تبدیل ${from} به ${currency} نرخ معتبر لازم است. «دریافت نرخ تبدیل» را بزن یا نرخ را در تنظیمات پیشرفته وارد کن.`);
 }
 function compute(input,opts={}){
   const p={...DF,...input},capital=n(p.capital),riskPct=n(p.riskPercent),entry=n(p.entry),stop=n(p.stop),target=n(p.target);
   if(!(good(capital)&&riskPct>0&&riskPct<=100))throw Error('موجودی حساب و ریسک ۰ تا ۱۰۰ درصد را صحیح وارد کن.');
   if(!(good(entry)&&good(stop)))throw Error('قیمت ورود و حد ضرر معتبر را وارد کن.');
   if(p.side==='long' ? stop>=entry : stop<=entry)throw Error(p.side==='long'?'در خرید، حد ضرر باید پایین‌تر از ورود باشد.':'در فروش، حد ضرر باید بالاتر از ورود باشد.');
   if(Number.isFinite(target)&&target!==0&&(p.side==='long'?target<=entry:target>=entry))throw Error('حد سود باید در سمت سودده معامله باشد.');
   if(!['long','short'].includes(p.side))throw Error('جهت معامله معتبر نیست.');
   const ins=identify(p),fx=rates(p,ins,entry,stop,target,opts.conversion),requestedBudget=capital*riskPct/100;
   let budget=requestedBudget;const prop=isProp(p);let propCaps=null;
   if(prop){
     const optionalAmount=(value,label)=>{
       if(value===null||value===undefined||String(value).trim()==='')return null;
       const number=Number(value);
       if(!Number.isFinite(number)||number<0)throw Error(label+' باید عدد صفر یا مثبت باشد.');
       return number;
     };
     const daily=optionalAmount(p.propDailyRemaining,'فضای مجاز افت روزانه');
     const overall=optionalAmount(p.propOverallRemaining,'فضای مجاز افت کل');
     const openRisk=optionalAmount(p.propOpenRisk,'ریسک معاملات باز')??0;
     // Remaining room is supplied by the user, never inferred from generic prop rules.
     if(daily!==null)budget=Math.min(budget,Math.max(0,daily-openRisk));
     if(overall!==null)budget=Math.min(budget,Math.max(0,overall-openRisk));
     propCaps={daily,overall,openRisk,complete:daily!==null&&overall!==null,limited:budget<requestedBudget-1e-10};
   }
   const slippage=n(p.slippage),leverage=n(p.leverage);
   if(!(slippage>=0&&slippage<=10))throw Error('لغزش قیمت باید بین صفر و ۱۰٪ باشد.');
   if(!(good(leverage)&&leverage<=1000))throw Error('اهرم معتبر وارد کن (۱ تا ۱۰۰۰).');
   const hasTarget=good(target),dist=Math.abs(entry-stop),tpDist=hasTarget?Math.abs(target-entry):0;
   let unitRisk,unitProfit,raw,volume,unit,notional,margin,pipValue=null,step,min,max,minNotional=0;
   const warnings=[];
   if(prop){
     const name=p.broker==='proopco'?'پراپکو':'سرمایه‌گذار برتر';
     warnings.push('این حساب، حساب ارزیابی پراپ است؛ انتخاب '+name+' قیمت اختصاصی MT5 یا مشخصات قرارداد آن را به صورت خودکار وصل نمی‌کند.');
     if(!propCaps.complete)warnings.push('برای بررسی سقف ضرر حساب پراپ، فضای باقی‌مانده افت روزانه و کلی را از پنل همان پلن وارد کن. تا آن زمان محاسبه فقط با درصد ریسک انجام شده است.');
     if(propCaps.limited)warnings.push('بودجه ریسک به دلیل محدودیت افت حساب پراپ از '+fmtMoney(requestedBudget,p.currency)+' به '+fmtMoney(budget,p.currency)+' کاهش یافت.');
     if(propCaps.openRisk>0)warnings.push('ریسک معاملات باز از فضای مجاز افت درج‌شده کسر شده است؛ ریسک شناور و قوانین همبستگی همچنان نیازمند بررسی هستند.');
     warnings.push('سقف‌های افت، مبنای بالانس/اکوئیتی، محدودیت ریسک شناور، کمیسیون و شرایط هر پلن را از قوانین جاری و پنل همان حساب تأیید کن.');
   }
   if(ins.type==='crypto'){
     step=n(p.qtyStep);min=n(p.minQty);max=n(p.maxQty);minNotional=n(p.minNotional);
     const feeOpen=n(p.feeOpen)/100,feeClose=n(p.feeClose)/100;
     if(!(good(step)&&good(min)&&good(max)&&minNotional>=0&&feeOpen>=0&&feeClose>=0&&feeOpen<=.1&&feeClose<=.1))throw Error('محدودیت حجم یا نرخ کارمزد ارز دیجیتال نامعتبر است.');
     if(p.kind==='spot'&&p.side!=='long')throw Error('در اسپات فقط خرید نقدی پشتیبانی می‌شود.');
     const open=p.side==='long'?entry*(1+slippage/100):entry*(1-slippage/100);
     const exitStop=p.side==='long'?stop*(1-slippage/100):stop*(1+slippage/100);
     const exitTake=hasTarget?(p.side==='long'?target*(1-slippage/100):target*(1+slippage/100)):NaN;
     unitRisk=(p.side==='long'?open-exitStop:exitStop-open) + open*feeOpen + exitStop*feeClose;
     unitProfit=hasTarget?(p.side==='long'?exitTake-open:open-exitTake) - open*feeOpen - exitTake*feeClose:NaN;
     unitRisk*=fx.loss; if(hasTarget)unitProfit*=fx.reward;
     if(!good(unitRisk))throw Error('ریسک هر واحد معتبر نیست؛ قیمت‌ها و کارمزد را بررسی کن.');
     raw=budget/unitRisk;
     // Do not propose unaffordable cash/initial margin positions.
     const perUnitRequired=(entry / (p.kind==='spot'?1:leverage)+entry*feeOpen)*fx.entry;
     if(!good(perUnitRequired))throw Error('مارجین یا سرمایه لازم قابل محاسبه نیست.');
     raw=Math.min(raw,capital/perUnitRequired);
     volume=floorVolume(raw,min,step,max,'zero');
     if(volume*entry<minNotional-1e-7)volume=0;
     unit=volume;notional=volume*entry*fx.entry; margin=volume*perUnitRequired;
     if(p.kind==='spot'&&capital/perUnitRequired<budget/unitRisk) warnings.push('در اسپات، موجودی نقدی و کارمزد ورود سقف مقدار خرید را محدود کرده‌اند.');
     if(p.kind==='linear')warnings.push('مارجین تقریبی است؛ نگهداری مارجین، فاندینگ، محدودیت اهرم و قیمت لیکوئیدیشن لحاظ نشده‌اند.');
     if(p.venue==='truetrade')warnings.push('برای TrueTrade قیمت مرجع از Binance است. محدودیت حجم و کارمزد TrueTrade به‌طور خودکار تأیید نشده است.');
     if(!opts.specVerified) warnings.push('حداقل سفارش/گام حجم/کارمزد صرافی انتخاب‌شده تأیید نشده؛ نتیجه برآورد است.');
   }else{
     const contract=Object.prototype.hasOwnProperty.call(input,'contract')?n(p.contract):ins.contract,fee=n(p.fee);
     step=Object.prototype.hasOwnProperty.call(input,'step')?n(p.step):ins.step;
     min=Object.prototype.hasOwnProperty.call(input,'minLot')?n(p.minLot):ins.min;
     max=Object.prototype.hasOwnProperty.call(input,'maxLot')?n(p.maxLot):ins.max;
     if(!(good(contract)&&good(step)&&good(min)&&good(max)&&fee>=0))throw Error('مشخصات قرارداد فارکس یا کمیسیون نامعتبر است.');
     const slipAmount=entry*slippage/100;
     unitRisk=(dist+slipAmount)*contract*fx.loss+fee;
     unitProfit=hasTarget?Math.max(-Infinity,(tpDist-slipAmount)*contract*fx.reward-fee):NaN;
     if(!good(unitRisk))throw Error('ریسک هر لات قابل محاسبه نیست.');
     raw=budget/unitRisk;
     const mPerLot=contract*entry*fx.entry/leverage;
     if(!good(mPerLot))throw Error('مارجین با این ارز حساب قابل محاسبه نیست.');
     raw=Math.min(raw,capital/mPerLot);
     volume=floorVolume(raw,min,step,max,'min');
     unit=volume*contract;notional=unit*entry*fx.entry;margin=volume*mPerLot;
     pipValue=(ins.type==='fx'||ins.type==='metal')?contract*(ins.quote==='JPY'?.01:ins.type==='metal'?.01:.0001)*fx.loss:null;
     if(!p.contractConfirmed)warnings.push('اندازه قرارداد، حداقل/گام لات، اهرم و کمیسیون برای این حساب MT5 تأیید نشده‌اند؛ لات پیشنهادی برآوردی است.');
     if(ins.type==='custom')warnings.push('برای CFD سفارشی فرمول عمومی الزاماً با روش محاسبه سود MT5 یکسان نیست؛ خروجی قابل تأیید نیست.');
     warnings.push('مارجین CFD/MT5 بسته به نوع نماد، نرخ تبدیل و قوانین بروکر می‌تواند با این برآورد متفاوت باشد.');
   }
   const risk=volume*unitRisk, profit=hasTarget&&volume>0?volume*unitProfit:null;
   if(!volume)warnings.unshift('برای حداقل سفارش مجاز، سرمایه یا سقف ریسک کافی نیست؛ سفارش پیشنهاد نمی‌شود.');
   if(hasTarget&&volume>0&&profit<=0)warnings.push('پس از هزینه‌های تخمینی، سود احتمالی مثبت نیست.');
   if(risk>budget+1e-7)throw Error('خطای اعتبارسنجی: ریسک محاسبه‌شده از بودجه عبور کرد.');
   const result={mode:p.mode,kind:p.kind,volume,unit,raw,capital,budget,requestedBudget,propCaps,propFirm:prop?p.broker:null,risk,profit,rr:hasTarget&&risk>0?profit/risk:null,
     step,min,max,notional,margin,unitRisk,unitProfit,pipValue,quote:ins.quote,currency:p.currency,hasTarget,ins,fx,
     warnings,verified:ins.type==='crypto'?!!opts.specVerified:(!!p.contractConfirmed&&ins.type!=='custom')};
   return result;
 }
 function load(){try{const p=JSON.parse(sessionStorage.getItem(KEY)||'null');return p&&typeof p==='object'?{...DF,...p}:({...DF});}catch{return {...DF}}}
 function snapshot(form){const p={};for(const [k,v] of new FormData(form).entries())p[k]=v;p.autoEntry=form.elements.autoEntry.checked;p.contractConfirmed=form.elements.contractConfirmed.checked;return p;}
 function save(form){try{sessionStorage.setItem(KEY,JSON.stringify(snapshot(form)));}catch{}}
 function setMode(form,preserveSymbol=false){
   const p=snapshot(form),fx=p.mode==='forex';
   document.getElementById('qlot-forex-row').hidden=!fx;
   document.getElementById('qlot-crypto-row').hidden=fx;
   const propPanel=document.getElementById('qlot-prop-row');if(propPanel)propPanel.hidden=!isProp(p);
   document.querySelectorAll('#qlotForm .qlot-only-fx').forEach(e=>e.hidden=!fx);
   document.querySelectorAll('#qlotForm .qlot-only-crypto').forEach(e=>e.hidden=fx);
   document.getElementById('qlot-api-wrap').hidden=!fx||p.source!=='twelvedata';
   const s=document.getElementById('qlot-symbol'),prev=norm(s.value);
   const names=fx?FOREX:CRYPTO;
   if(!preserveSymbol)s.value=fx?'EURUSD':'BTCUSDT';
   document.getElementById('qlot-symbol-list').innerHTML=names.map(x=>`<option value="${x}"></option>`).join('');
   if(!preserveSymbol){form.elements.currency.value=fx?'USD':'USDT';form.elements.leverage.value=fx?'100':'1';form.elements.feeOpen.value=fx?'0':'0.10';form.elements.feeClose.value=fx?'0':'0.10';}
   form.elements.venue.disabled=fx;
   document.getElementById('qlot-side').querySelector('option[value="short"]').disabled=!fx&&p.kind==='spot';
   if(!fx&&p.kind==='spot'&&p.side==='short')form.elements.side.value='long';
   const note=document.getElementById('qlot-market-note');
   if(note)note.textContent=fx?(isProp(p)?'قیمت فقط مرجع عمومی فارکس است؛ برای این پراپ‌فرم قیمت قابل اجرای MT5 و مشخصات نماد از سرور اختصاصی دریافت نشده است.':'قیمت عمومی بازار با قیمت حساب MT5 یکسان نیست؛ قرارداد هر حساب را تأیید کن.'):p.venue==='truetrade'?'قیمت Binance صرفاً مرجع TrueTrade است؛ مشخصات قرارداد خودکار از TrueTrade دریافت نمی‌شود.':'قیمت و فیلترهای سفارش Binance از API عمومی دریافت می‌شوند؛ کارمزد به حساب کاربر وابسته است.';
 }
 function applyFxPreset(form){
   if(form.elements.mode.value!=='forex')return;
   const i=identify(snapshot(form));
   for(const [k,v] of [['contract',i.contract],['step',i.step],['minLot',i.min],['maxLot',i.max]])form.elements[k].value=String(v);
   form.elements.contractConfirmed.checked=false;
 }
 function resultHTML(r,p){
   const checkedText=r.propFirm?(r.propCaps?.complete?'برآورد بر اساس سقف‌های واردشده؛ قواعد حساب تأیید نشده':'برآورد مشروط؛ محدودیت‌های پراپ کامل نیست') : r.mode==='crypto' && r.verified ? 'فیلترهای سفارش Binance دریافت شدند؛ کارمزد برآوردی است' : r.verified?'با مشخصات بررسی‌شده کاربر':'برآوردی؛ قرارداد/هزینه‌ها تأیید نشده‌اند';
   const vol=r.volume?fmt(r.volume,r.mode==='forex'?4:9):'0';const curr=safe(r.currency),warn=r.warnings.map(x=>`<p class="qlot-alert">${safe(x)}</p>`).join('');
   return `<div class="qlot-output-head"><div><small>POSITION SIZE • RISK FIRST</small><span>حجم پیشنهادی • ${safe(checkedText)}</span></div><b dir="ltr">${vol} <em>${r.mode==='forex'?'LOT':r.ins.base}</em></b></div>
   <div class="qlot-output-grid">
     <div><small>${r.propFirm?'بودجه نهایی با سقف پراپ':'ریسک مجاز'}</small><b dir="ltr">${fmtMoney(r.budget,curr)}</b></div>
     <div><small>زیان تا حد ضرر (با هزینه‌ها)</small><b dir="ltr" class="qlot-neg">${fmtMoney(r.risk,curr)}</b></div>
     <div><small>سود خالص در تارگت</small><b dir="ltr" class="qlot-pos">${r.hasTarget?fmtMoney(r.profit,curr):'—'}</b></div>
     <div><small>ریسک به ریوارد خالص</small><b dir="ltr">${r.rr!=null?`1 : ${fmt(r.rr,2)}`:'—'}</b></div>
     <div><small>${r.mode==='forex'?'حجم دارایی پایه':'حجم سفارش'}</small><b dir="ltr">${fmt(r.unit,9)}</b></div>
     <div><small>ارزش تقریبی پوزیشن</small><b dir="ltr">${fmtMoney(r.notional,curr)}</b></div>
     <div><small>${r.mode==='crypto'&&r.kind==='spot'?'نقدینگی لازم با کارمزد':'مارجین اولیه تخمینی'}</small><b dir="ltr">${fmtMoney(r.margin,curr)}</b></div>
     <div><small>${r.mode==='forex'?'ارزش هر پیپ / ۱ لات':'گام حجم سفارش'}</small><b dir="ltr">${r.pipValue!=null?fmt(r.pipValue,5)+' '+curr:fmt(r.step,9)}</b></div>
   </div>
   ${warn}<div class="qlot-calc-note">${quote && M()?.isFresh(quote)?'نرخ مرجع جاری دریافت شده اما صحت اجرای آن در بروکر تضمین نیست.':'قیمت زنده تأیید نشده؛ محاسبه با قیمت موجود در فرم انجام شده است.'} هیچ سفارشی ارسال نشده و هزینه‌های متغیر مانند سواپ و تغییرات فاندینگ پوشش داده نشده‌اند.</div>`;
 }
 function render(){
   const p=load();const fx=p.mode==='forex';
   return `<section class="form-section qlot-section" id="qlotSection"><div class="qlot-heading"><div><div class="section-kicker">QABBILE · RISK CALCULATOR 4.0</div><h2>محاسبه‌گر هوشمند معامله</h2><p class="section-note">بازار و نماد را انتخاب کن؛ قیمت به‌صورت خودکار دریافت می‌شود. برای تعیین حجم فقط حد ضرر را مشخص کن.</p></div><span class="qlot-live-mark">● قیمت با منبع مشخص</span></div>
   <form id="qlotForm" autocomplete="off" novalidate>
     <div class="qlot-block-label"><span class="qlot-step-num">01</span> بازار معامله</div>
     <div class="qlot-market-switch" role="group" aria-label="انتخاب بازار">
       <label><input type="radio" name="mode" value="forex" ${fx?'checked':''}><span>FOREX<small>جفت‌ارز و فلزات</small></span></label>
       <label><input type="radio" name="mode" value="crypto" ${!fx?'checked':''}><span>CRYPTO<small>اسپات و فیوچرز</small></span></label></div>
     <div class="form-grid two qlot-grid qlot-select-row" id="qlot-forex-row" ${!fx?'hidden':''}>
       <label class="field"><span>بروکر فارکس</span><select name="broker">${BROKERS.map(([k,t])=>opt(k,t,p.broker)).join('')}</select></label>
       <label class="field"><span>منبع قیمت مرجع</span><select name="source">${opt('auto','خودکار • Kraken / Gold-API (بدون کلید)',p.source)}${opt('twelvedata','Twelve Data (API Key)',p.source)}</select></label></div>
     <div class="qlot-prop-panel" id="qlot-prop-row" ${!isProp(p)?'hidden':''}>
       <div class="qlot-prop-head"><div><strong>کنترل محدودیت حساب پراپ</strong><small>سقف‌های واقعی پلن خودت را از پنل حساب وارد کن؛ برنامه هیچ درصد ثابتی را برای پراپکو یا SGB فرض نمی‌کند.</small></div><span>PROP RISK</span></div>
       <div class="form-grid two qlot-grid">
         <label class="field"><span>مرحله حساب</span><select name="propPhase">${opt('evaluation','چالش / ارزیابی',p.propPhase)}${opt('funded','حساب فاند / مرحله نهایی',p.propPhase)}</select></label>
         ${field('propDailyRemaining','فضای باقی‌مانده افت روزانه',p.propDailyRemaining,'type="number" min="0" step="any" inputmode="decimal" placeholder="از پنل حساب، به ارز حساب"')}
         ${field('propOverallRemaining','فضای باقی‌مانده افت کل',p.propOverallRemaining,'type="number" min="0" step="any" inputmode="decimal" placeholder="از پنل حساب، به ارز حساب"')}
         ${field('propOpenRisk','ریسک معاملات باز (اختیاری)',p.propOpenRisk,'type="number" min="0" step="any" inputmode="decimal" placeholder="اگر در اعداد بالا کسر نشده"')}
       </div>
       <p>ریسک معاملات باز فقط وقتی از سقف‌ها کم می‌شود که آن را قبلاً در مقادیر بالا لحاظ نکرده باشی. محدودیت‌های ریسک شناور، زمان ریست و قوانین اختصاصی پلن به‌صورت خودکار تأیید نمی‌شوند.</p>
     </div>
     <div class="form-grid two qlot-grid qlot-select-row" id="qlot-crypto-row" ${fx?'hidden':''}>
       <label class="field"><span>نوع معامله</span><select name="kind">${opt('spot','اسپات • خرید نقدی',p.kind)}${opt('linear','فیوچرز خطی USDT-M',p.kind)}</select></label>
       <label class="field"><span>صرافی / قیمت مرجع</span><select name="venue">${opt('binance','Binance • قیمت همین صرافی',p.venue)}${opt('truetrade','TrueTrade • قیمت مرجع Binance',p.venue)}</select></label></div>
     <div class="qlot-block-label"><span class="qlot-step-num">02</span> نماد و قیمت زنده</div>
     <div class="form-grid two qlot-grid">
       <label class="field"><span>نام نماد (قابل جست‌وجو)</span><input name="symbol" id="qlot-symbol" list="qlot-symbol-list" dir="ltr" value="${safe(p.symbol)}" maxlength="24" spellcheck="false" placeholder="EURUSD / XAUUSD / BTCUSDT"><datalist id="qlot-symbol-list"></datalist></label>
       <label class="field"><span>نوع پوزیشن</span><select name="side" id="qlot-side">${opt('long','خرید / LONG',p.side)}${opt('short','فروش / SHORT',p.side)}</select></label></div>
     <div class="qlot-market-card" id="qlot-market-card">
       <div class="qlot-market-top"><div><span class="qlot-eyebrow">LIVE PRICE / REFERENCE</span><strong id="qlot-price-symbol">${safe(p.symbol)}</strong></div><span class="qlot-status" id="qlot-status" data-state="wait">در حال آماده‌سازی…</span></div>
       <div class="qlot-price-big" dir="ltr" id="qlot-price-big">—</div>
       <div class="qlot-bidask"><div><small>BID / فروش</small><b id="qlot-bid">—</b></div><div><small>ASK / خرید</small><b id="qlot-ask">—</b></div></div>
       <div class="qlot-source" id="qlot-market-details">منبع و زمان آخرین قیمت پس از اتصال نمایش داده می‌شود.</div>
       <div class="qlot-source" id="qlot-market-note">قیمت عمومی، قیمت اجرایی بروکر نیست.</div>
       <div class="qlot-live-actions"><button type="button" class="btn primary" id="qlot-refresh">↻ دریافت قیمت الآن</button><button type="button" class="btn" id="qlot-take-price" disabled>جایگذاری قیمت برای ورود</button></div>
     </div>
     <div class="form-grid two qlot-grid qlot-api-config" id="qlot-api-wrap" hidden><label class="field"><span>کلید شخصی Twelve Data (فقط این صفحه)</span><input type="password" id="qlot-api" autocomplete="off" placeholder="API key" dir="ltr"></label><p>برای قیمت فارکس از سرویس اختیاری Twelve Data استفاده می‌شود. این کلید در ژورنال ذخیره نمی‌شود.</p></div>
     <div class="qlot-block-label"><span class="qlot-step-num">03</span> سرمایه و پلن معامله</div>
     <div class="form-grid two qlot-grid">
       ${field('capital','سرمایه حساب',p.capital,'type="number" min="0" step="any" inputmode="decimal"')}
       <label class="field"><span>ارز حساب</span><select name="currency">${['USD','USDT','EUR','GBP','JPY','CHF','CAD','AUD','NZD'].map(x=>opt(x,x,p.currency)).join('')}</select></label>
       ${field('riskPercent','ریسک مجاز (%)',p.riskPercent,'type="number" min="0.01" max="100" step="any" inputmode="decimal"')}
       <div class="field"><span>بودجه ریسک این معامله</span><div class="qlot-risk-cap" id="qlot-risk-cap">—</div></div>
       <label class="field"><span>نقطه ورود (با قیمت زنده پر می‌شود)</span><input id="qlot-entry" type="number" name="entry" value="${safe(p.entry)}" step="any" min="0" inputmode="decimal" placeholder="دریافت خودکار"></label>
       ${field('stop','حد ضرر (SL) • ضروری',p.stop,'type="number" min="0" step="any" inputmode="decimal" placeholder="حد ضرر را مشخص کن"')}
       ${field('target','حد سود (TP) • اختیاری',p.target,'type="number" min="0" step="any" inputmode="decimal" placeholder="برای محاسبه ریوارد"')}
       <div class="field"><span>میانبر حد سود</span><div class="qlot-quick-actions"><button type="button" class="btn" data-qlot-rr="2">تارگت 2R</button><button type="button" class="btn" data-qlot-rr="3">3R</button></div></div>
     </div>
     <label class="qlot-autofill"><input type="checkbox" name="autoEntry" ${p.autoEntry?'checked':''}> قیمت ورود را هنگام دریافت قیمت جدید، خودکار به‌روز کن (در صورت ویرایش دستی، غیرفعال می‌شود)</label>
     <div class="qlot-quickstop">میانبر فاصله حد ضرر: <button type="button" class="btn" data-qlot-stop="0.5">۰٫۵٪</button><button type="button" class="btn" data-qlot-stop="1">۱٪</button><button type="button" class="btn" data-qlot-stop="2">۲٪</button></div>
     <details class="qlot-advanced"><summary>تنظیمات حرفه‌ای قرارداد و هزینه‌ها <small>برای حساب‌های خاص، اهرم، کمیسیون و نرخ تبدیل</small></summary>
       <p>برای فارکس اعداد فقط نمونه استاندارد هستند؛ هیچ قراردادی از سرور MT5 بروکر شما خوانده نشده است. در Binance اسپات/فیوچرز، در صورت اتصال موفق، حداقل سفارش و گام حجم از API رسمی دریافت می‌شوند.</p>
       <div class="form-grid two qlot-grid">
         ${field('leverage','اهرم / Leverage',p.leverage,'type="number" min="1" max="1000" step="any"')}
         ${field('slippage','لغزش احتمالی هر سمت (%)',p.slippage,'type="number" min="0" max="10" step="any"')}
         <div class="qlot-only-fx field" ${!fx?'hidden':''}>${field('contract','اندازه قرارداد هر لات',p.contract,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-fx field" ${!fx?'hidden':''}>${field('step','گام لات بروکر',p.step,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-fx field" ${!fx?'hidden':''}>${field('minLot','حداقل لات',p.minLot,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-fx field" ${!fx?'hidden':''}>${field('maxLot','حداکثر لات',p.maxLot,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-fx field" ${!fx?'hidden':''}>${field('fee','کمیسیون رفت‌وبرگشت هر لات (ارز حساب)',p.fee,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-crypto field" ${fx?'hidden':''}>${field('qtyStep','گام مقدار ارز',p.qtyStep,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-crypto field" ${fx?'hidden':''}>${field('minQty','حداقل مقدار ارز',p.minQty,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-crypto field" ${fx?'hidden':''}>${field('maxQty','حداکثر مقدار ارز',p.maxQty,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-crypto field" ${fx?'hidden':''}>${field('minNotional','حداقل ارزش سفارش (ارز مظنه)',p.minNotional,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-crypto field" ${fx?'hidden':''}>${field('feeOpen','کارمزد ورود (%)',p.feeOpen,'type="number" min="0" step="any"')}</div>
         <div class="qlot-only-crypto field" ${fx?'hidden':''}>${field('feeClose','کارمزد خروج (%)',p.feeClose,'type="number" min="0" step="any"')}</div>
         ${field('conversion','تبدیل ۱ واحد ارز مظنه به ارز حساب (اختیاری)',p.conversion,'type="number" min="0" step="any" placeholder="در صورت نیاز، خودکار دریافت می‌شود"')}
         <div class="field"><span>نرخ تبدیل خودکار</span><button type="button" class="btn" id="qlot-convert">دریافت نرخ تبدیل</button></div>
       </div>
       <label class="qlot-autofill qlot-only-fx" ${!fx?'hidden':''}><input type="checkbox" name="contractConfirmed" ${p.contractConfirmed?'checked':''}> اندازه قرارداد، گام حجم و کارمزد را از مشخصات نماد همین حساب MT5 بررسی کرده‌ام.</label>
       <div class="qlot-source" id="qlot-spec-status">مشخصات قرارداد هنوز تأیید نشده است.</div>
     </details>
     <div class="qlot-action"><button type="button" class="btn primary" id="qlot-calc-btn">محاسبه حجم معامله</button><button type="button" class="btn" id="qlot-reset-btn">پاک‌کردن فرم</button><span class="qlot-mini-status" id="qlot-auto-state">به‌روزرسانی خودکار بازار</span></div>
   </form><div class="qlot-result" id="qlot-result" aria-live="polite"></div>
   </section>`;
 }
 function showQuote(form){
   const el=id=>document.getElementById(id);const p=snapshot(form),fresh=M()?.isFresh(quote);
   const name=norm(p.symbol);if(el('qlot-price-symbol'))el('qlot-price-symbol').textContent=name;
   const status=el('qlot-status');if(!status)return;
   if(!quote || quote.symbol!==name){status.textContent=lastPaintError?'اتصال ناموفق':'در انتظار قیمت';status.dataset.state=lastPaintError?'bad':'wait';
      el('qlot-price-big').textContent='—';el('qlot-bid').textContent='—';el('qlot-ask').textContent='—';
      el('qlot-market-details').textContent=lastPaintError||'منتظر دریافت قیمت از منبع انتخاب‌شده…';el('qlot-take-price').disabled=true;return;}
   const q=quote;
   const fx=p.mode==='forex', digits=fx?(name==='XAUUSD'||name==='XAGUSD'?2:name.endsWith('JPY')?3:5):(q.last<1?8:q.last<100?5:2);
   el('qlot-price-big').textContent=Number(q.last).toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});
   el('qlot-bid').textContent=q.bid!=null?fmt(q.bid,9):'ناموجود';
   el('qlot-ask').textContent=q.ask!=null?fmt(q.ask,9):'ناموجود';
   el('qlot-market-details').textContent=`${q.source} · دریافت: ${new Date(q.receivedAt).toLocaleTimeString('fa-IR')} ${q.marketTime?'· زمان منبع: '+new Date(q.marketTime).toLocaleTimeString('fa-IR'): '· زمان تیک از منبع در دسترس نیست'}`;
   status.textContent=fresh?(q.marketTime?'قیمت تازه · خودکار':'دریافت تازه · زمان تیک نامشخص'):'قیمت قدیمی';status.dataset.state=fresh?'ok':'bad';
   el('qlot-take-price').disabled=!fresh;
   el('qlot-market-note').textContent=q.venueExact?'قیمت مربوط به Binance است؛ کارمزد و شرایط حساب شما می‌توانند متفاوت باشند.':'قیمت فقط مرجع عمومی است؛ قیمت اجرایی بروکر/TrueTrade و اسپرد واقعی ممکن است متفاوت باشد.';
 }
 function autoFillEntry(form){
   if(!quote || !M()?.isFresh(quote) || !form.elements.autoEntry.checked)return;
   const side=form.elements.side.value;
   const price=side==='long'?(quote.ask??quote.last):(quote.bid??quote.last);
   if(good(price)){form.elements.entry.value=String(price);save(form)}
 }
 async function getPrice(auto=false){
   const form=document.getElementById('qlotForm');if(!form||!M())return;
   const p=snapshot(form),id=++quoteReq;
   if(auto&&document.hidden)return;
   if(auto && Date.now()-lastFetch<14000)return;
   lastFetch=Date.now();quoteCtrl?.abort();const ctrl=new AbortController();quoteCtrl=ctrl;
   const status=document.getElementById('qlot-status');if(status&&!auto){status.textContent='در حال دریافت…';status.dataset.state='wait';}
   const timer=setTimeout(()=>ctrl.abort(),10000);
   try{
     const response=await M().fetchQuote({market:p.mode,venue:p.venue,kind:p.kind,source:p.source,symbol:p.symbol,apiKey:document.getElementById('qlot-api')?.value||'',signal:ctrl.signal});
     if(id!==quoteReq||!document.contains(form)||norm(form.elements.symbol.value)!==response.symbol||form.elements.mode.value!==p.mode||form.elements.kind.value!==p.kind)return;
     quote=response;lastPaintError='';autoFillEntry(form);showQuote(form);paint();
   }catch(e){if(id!==quoteReq||!document.contains(form))return;quote=null;lastPaintError=String(e.message||e);showQuote(form);paint();}
   finally{clearTimeout(timer)}
 }
 async function getInstrument(){
   const form=document.getElementById('qlotForm');if(!form||!M())return;
   const p=snapshot(form),id=++metaReq;
   spec=null;metaCtrl?.abort();const ctrl=new AbortController();metaCtrl=ctrl;
   const box=document.getElementById('qlot-spec-status');if(box)box.textContent=p.mode==='crypto'&&p.venue==='binance'?'در حال دریافت قوانین سفارش از Binance…':'مشخصات قرارداد این بروکر از سرور MT5 دریافت نشده‌اند.';
   if(p.mode!=='crypto'||p.venue!=='binance'){paint();return}
   const timer=setTimeout(()=>ctrl.abort(),10000);
   try{
     const found=await M().fetchInstrument({venue:p.venue,kind:p.kind,symbol:p.symbol,signal:ctrl.signal});
     if(id!==metaReq||!document.contains(form)||norm(form.elements.symbol.value)!==found.symbol||form.elements.venue.value!==p.venue||form.elements.kind.value!==p.kind)return;
     spec=found;
     for(const k of ['qtyStep','minQty','maxQty','minNotional'])form.elements[k].value=String(found[k]===Infinity?1000000000:found[k]);
     if(box)box.textContent=`${found.source} · گام: ${found.qtyStep} · حداقل: ${found.minQty} · کارمزد حساب از API عمومی مشخص نمی‌شود.`;
     save(form);paint();
   }catch(e){if(id!==metaReq||!document.contains(form))return;spec=null;if(box)box.textContent='مشخصات سفارش از منبع تأیید نشد: '+e.message;paint();}
   finally{clearTimeout(timer)}
 }
 async function getConversion(){
   const form=document.getElementById('qlotForm');if(!form||!M())return;
   let p=snapshot(form),ins;try{ins=identify(p)}catch{return}
   if(!ins.quote||p.currency===ins.quote||(ins.type==='fx'&&p.currency===ins.base)){conversion=null;paint();return}
   const id=++convReq;convCtrl?.abort();const ctrl=new AbortController();convCtrl=ctrl;
   const btn=document.getElementById('qlot-convert');if(btn)btn.textContent='در حال تبدیل…';const timer=setTimeout(()=>ctrl.abort(),9000);
   try{
     const value=await M().fetchConversion(ins.quote,p.currency,{signal:ctrl.signal});
     if(id!==convReq||!document.contains(form)||form.elements.currency.value!==p.currency||norm(form.elements.symbol.value)!==ins.sym)return;
     conversion={...value,from:ins.quote,to:p.currency};if(btn)btn.textContent=`${fmt(value.rate,7)} (${value.source})`;paint();
   }catch(e){if(btn)btn.textContent='تبدیل ناموفق: ورود دستی';conversion=null;paint();}
   finally{clearTimeout(timer)}
 }
 function paint(){
   const form=document.getElementById('qlotForm');if(!form)return;
   if(!form.dataset.ready){
      form.dataset.ready='1';setMode(form,true);
      if(!pollTimer)pollTimer=setInterval(()=>{
         const f=document.getElementById('qlotForm');if(!f||document.hidden)return;
         showQuote(f);
         const period=f.elements.mode.value==='crypto'?15000:f.elements.source.value==='twelvedata'?60000:30000;
         if(Date.now()-lastFetch>=period)getPrice(true);
      },5000);
      setTimeout(()=>{if(document.contains(form)){getPrice();getInstrument();getConversion();}},50);
   }
   const p=snapshot(form),out=document.getElementById('qlot-result');if(!out)return;
   let amount=n(p.capital)*n(p.riskPercent)/100;
   if(isProp(p)){
     const open=n(p.propOpenRisk);const reserved=Number.isFinite(open)&&open>=0?open:0;
     for(const key of ['propDailyRemaining','propOverallRemaining']){
       const raw=p[key];if(raw!==''&&raw!==undefined&&raw!==null){const x=n(raw);if(Number.isFinite(x)&&x>=0)amount=Math.min(amount,Math.max(0,x-reserved));}
     }
   }
   const cap=document.getElementById('qlot-risk-cap');if(cap)cap.textContent=good(amount)?fmtMoney(amount,p.currency):'—';
   const st=document.getElementById('qlot-auto-state');if(st)st.textContent=quote&&M()?.isFresh(quote)?'● به‌روزرسانی خودکار روشن':'○ قیمت زنده تأیید نشده';
   showQuote(form);
   try{
      if(!good(n(p.entry))||!good(n(p.stop))){out.innerHTML='<div class="qlot-placeholder"><span class="qlot-placeholder-icon">◎</span><strong>فقط حد ضرر را مشخص کن</strong><p>قیمت ورود با دریافت بازار به‌صورت خودکار وارد می‌شود. حد ضرر (SL) را بنویس تا حجم مجاز بلافاصله محاسبه شود؛ تارگت اختیاری است.</p></div>';return;}
      const verified=p.mode==='crypto'?spec?.verified&&p.venue==='binance'&&spec.symbol===norm(p.symbol):p.contractConfirmed;
      const result=compute(p,{conversion,specVerified:verified});out.innerHTML=resultHTML(result,p);
   }catch(e){out.innerHTML=`<div class="qlot-error"><strong>برای محاسبه این مورد را اصلاح کن</strong><p>${safe(e.message)}</p></div>`;}
 }
 function resetMarket(form,{resetValues=false}={}){
   quoteReq++;metaReq++;convReq++;quoteCtrl?.abort();metaCtrl?.abort();convCtrl?.abort();quote=null;spec=null;conversion=null;lastPaintError='';lastFetch=0;
   if(resetValues){form.elements.entry.value='';form.elements.stop.value='';form.elements.target.value='';form.elements.autoEntry.checked=true;form.elements.conversion.value='';}
   setMode(form,true);save(form);paint();
   clearTimeout(symbolTimer);symbolTimer=setTimeout(()=>{if(document.contains(form)){getPrice();getInstrument();getConversion();}},450);
 }
 function init(){
   document.addEventListener('input',e=>{
     const f=e.target.closest?.('#qlotForm');if(!f)return;
     const k=e.target.name;
     if(k==='entry') f.elements.autoEntry.checked=false;
     if(k==='symbol'){if(f.elements.mode.value==='forex')applyFxPreset(f);resetMarket(f,{resetValues:true});return;}
     if(k==='conversion')conversion=null;
     save(f);paint();
   });
   document.addEventListener('change',e=>{
     const f=e.target.closest?.('#qlotForm');if(!f)return;
     const k=e.target.name;
     if(k==='mode'){
       const fx=f.elements.mode.value==='forex';f.elements.symbol.value=fx?'EURUSD':'BTCUSDT';
       f.elements.currency.value=fx?'USD':'USDT';f.elements.leverage.value=fx?'100':'1';
       f.elements.feeOpen.value=fx?'0':'0.10';f.elements.feeClose.value=fx?'0':'0.10';
       if(f.elements.mode.value==='forex')applyFxPreset(f);
       resetMarket(f,{resetValues:true});return;
     }
     if(k==='kind'){
       if(f.elements.mode.value==='crypto'){f.elements.leverage.value=f.elements.kind.value==='spot'?'1':'10';f.elements.feeOpen.value=f.elements.kind.value==='spot'?'0.10':'0.04';f.elements.feeClose.value=f.elements.kind.value==='spot'?'0.10':'0.04'}
       resetMarket(f,{resetValues:true});return;
     }
     if(k==='broker'){
       applyFxPreset(f);f.elements.fee.value='0';f.elements.leverage.value='100';
       for(const key of ['propDailyRemaining','propOverallRemaining','propOpenRisk'])f.elements[key].value='';
       setMode(f,true);save(f);paint();return;
     }
     if(k==='venue' && f.elements.venue.value==='truetrade' && f.elements.kind.value==='spot'){f.elements.kind.value='linear';f.elements.leverage.value='10';f.elements.feeOpen.value='0.04';f.elements.feeClose.value='0.04';}
     if(['venue','source'].includes(k)){resetMarket(f,{resetValues:false});return;}
     if(k==='currency'){conversion=null;f.elements.conversion.value='';save(f);paint();getConversion();return;}
     if(k==='side'){autoFillEntry(f);save(f);paint();return;}
     if(k==='symbol'){if(f.elements.mode.value==='forex')applyFxPreset(f);resetMarket(f,{resetValues:true});return;}
     save(f);paint();
   });
   document.addEventListener('click',e=>{
     const btn=e.target.closest?.('#qlotSection button');if(!btn)return;
     const f=document.getElementById('qlotForm');if(!f)return;
     if(btn.id==='qlot-refresh'){getPrice();return;}
     if(btn.id==='qlot-take-price'){f.elements.autoEntry.checked=true;autoFillEntry(f);paint();return;}
     if(btn.id==='qlot-convert'){getConversion();return;}
     if(btn.id==='qlot-calc-btn'){paint();return;}
     if(btn.dataset.qlotStop){const entry=n(f.elements.entry.value),rate=n(btn.dataset.qlotStop)/100;if(!good(entry))return;
       f.elements.stop.value=String(entry*(1+(f.elements.side.value==='long'?-rate:rate)));save(f);paint();return;}
     if(btn.dataset.qlotRr){const entry=n(f.elements.entry.value),stop=n(f.elements.stop.value),factor=n(btn.dataset.qlotRr);if(!good(entry)||!good(stop))return;
       f.elements.target.value=String(entry+(f.elements.side.value==='long'?1:-1)*Math.abs(entry-stop)*factor);save(f);paint();return;}
     if(btn.id==='qlot-reset-btn'){
       const fx=f.elements.mode.value==='forex';const next={...DF,mode:fx?'forex':'crypto',symbol:fx?'EURUSD':'BTCUSDT',currency:fx?'USD':'USDT'};
       for(const [k,v] of Object.entries(next)){
         if(k==='mode'){f.querySelector(`input[name="mode"][value="${v}"]`).checked=true;continue}
         if(!f.elements[k])continue;
         if(f.elements[k].type==='checkbox')f.elements[k].checked=!!v;
         else f.elements[k].value=String(v);
       }
       resetMarket(f,{resetValues:true});return;
     }
   });
 }
 if(typeof document!=='undefined')init();
 root.QabbileRiskLot=Object.freeze({render,paint,compute,identify,floorVolume});
})(typeof window!=='undefined'?window:globalThis);
