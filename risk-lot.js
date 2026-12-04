/* QABBILE Journal | Risk & position size calculator
   Pure calculations; works offline. No orders, no external quotes, no implicit FX conversions.
   All broker contract and minimum/step values MUST be verified by the trader. */
(function (root) {
  'use strict';
  const FIAT = new Set(['USD','EUR','GBP','JPY','CHF','CAD','AUD','NZD','TRY','IRR','IQD','AFN']);
  const CURS = ['USD','USDT','EUR','GBP','JPY','CHF','CAD','AUD','NZD','TRY','IRR','IQD','AFN'];
  const EXAMPLES = ['EURUSD','GBPUSD','USDJPY','EURJPY','GBPJPY','EURGBP','USDCHF','USDCAD','AUDUSD','NZDUSD','XAUUSD','XAGUSD','BTCUSDT','ETHUSDT','SOLUSDT','DOGEUSDT'];
  const DEFAULTS = Object.freeze({symbol:'EURUSD',currency:'USD',capital:'1000',riskPercent:'1',entry:'',stop:'',target:'',side:'long',contract:'100000',step:'0.01',minLot:'0.01',conversion:'',fee:'0',slippage:'0'});
  const key = 'qabbile-position-sizing-form-v1';
  const finite = value => value !== '' && value != null && Number.isFinite(Number(value)) ? Number(value) : NaN;
  const positive = n => Number.isFinite(n) && n > 0;
  const normSymbol = v => String(v||'').trim().toUpperCase().replace(/[\s/\-_.]/g,'');
  function instrument(symbol) {
    const s = normSymbol(symbol);
    if (s === 'XAUUSD') return {kind:'gold',contract:100,step:.01,minLot:.01,quote:'USD',name:'طلا · هر لات معمولاً ۱۰۰ اونس'};
    if (s === 'XAGUSD') return {kind:'silver',contract:5000,step:.01,minLot:.01,quote:'USD',name:'نقره · هر لات معمولاً ۵۰۰۰ اونس'};
    if (s.length===6 && FIAT.has(s.slice(0,3)) && FIAT.has(s.slice(3))) return {kind:'forex',contract:100000,step:.01,minLot:.01,base:s.slice(0,3),quote:s.slice(3),name:'فارکس · هر لات استاندارد ۱۰۰٬۰۰۰ واحد ارز پایه'};
    const quote = ['USDT','USDC','USD','BTC','ETH','EUR'].find(q=>s.endsWith(q)&&s.length>q.length);
    if (quote && /^(BTC|ETH|SOL|BNB|XRP|DOGE|ADA|AVAX|DOT|LINK|UNI|INJ|HYPE|ASTER|LTC|BCH|TRX|SUI|PEPE|SHIB)/.test(s)) return {kind:'crypto',contract:1,step:.001,minLot:.001,quote,name:'کریپتو · هر واحد حجم برابر ۱ واحد دارایی (پیش‌فرض قابل تغییر)'};
    return {kind:'custom',contract:1,step:.01,minLot:.01,quote:null,name:'نماد سفارشی · اندازه قرارداد و ارز قیمت‌گذاری را بررسی کن'};
  }
  function conversionRate(p, info, entry, atPrice) {
    const manual = p.conversion === '' || p.conversion == null ? NaN : finite(p.conversion);
    if (Number.isFinite(manual)) {
      if (!positive(manual)) throw Error('نرخ تبدیل ارز باید بزرگ‌تر از صفر باشد.');
      return {rate:manual,kind:'manual',note:'نرخ تبدیل دستی؛ هر ۱ واحد ارز قیمت‌گذاری به ارز حساب'};
    }
    const currency = String(p.currency||'').trim().toUpperCase();
    const quote = info.quote;
    if (!quote) throw Error('برای نماد سفارشی، نرخ تبدیل ارز قیمت‌گذاری به ارز حساب را وارد کن.');
    if (currency === quote) return {rate:1,kind:'direct',note:'ارز قیمت‌گذاری با ارز حساب یکسان است'};
    if ((currency==='USD' && (quote==='USDT'||quote==='USDC')) || ((currency==='USDT'||currency==='USDC')&&quote==='USD'))
      return {rate:1,kind:'stable',note:'تبدیل USD و استیبل‌کوین با فرض تقریبی ۱:۱ است؛ قیمت واقعی می‌تواند متفاوت باشد'};
    if (info.base && currency===info.base) return {rate:1/atPrice,kind:'base',note:'تبدیل ارز سود/زیان با نرخ سناریوی خروج انجام می‌شود'};
    throw Error(`برای ${quote} → ${currency} نرخ تبدیل دستی را در «تنظیمات پیشرفته» وارد کن؛ بدون نرخ معتبر نمی‌توان لات را محاسبه کرد.`);
  }
  function stepDecimals(v){const s=String(v);return Math.min(10,(s.split('.')[1]||'').length);}
  function floorPermittedLots(raw, minLot, step) {
    // Broker volume steps normally start at the minimum allowed volume, not zero.
    if (raw < minLot - step * 1e-10) return 0;
    const digits = Math.min(10, Math.max(stepDecimals(step),stepDecimals(minLot),2));
    const steps = Math.max(0,Math.floor((raw - minLot)/step + 1e-10));
    return Number((minLot + steps * step).toFixed(digits));
  }
  function compute(input) {
    const p = {...DEFAULTS,...input};
    const capital=finite(p.capital),riskPercent=finite(p.riskPercent),entry=finite(p.entry),stop=finite(p.stop),target=finite(p.target);
    const contract=finite(p.contract),step=finite(p.step),minLot=finite(p.minLot);
    const fee=finite(p.fee),slippage=finite(p.slippage);
    if (!positive(capital)) throw Error('سرمایه باید عددی مثبت باشد.');
    if (!(riskPercent>0 && riskPercent<=100)) throw Error('درصد ریسک باید بیشتر از صفر و حداکثر ۱۰۰ باشد.');
    if (![entry,stop,target].every(positive)) throw Error('قیمت ورود، حد ضرر (SL) و حد سود (TP) باید مثبت و معتبر باشند.');
    if (![contract,step,minLot].every(positive)) throw Error('ضریب قرارداد، حداقل لات و پله لات باید مثبت باشند.');
    if (!(fee>=0 && slippage>=0)) throw Error('کارمزد و لغزش قیمت باید صفر یا مثبت باشند.');
    if (!['long','short'].includes(p.side)) throw Error('جهت معامله نامعتبر است.');
    if (p.side==='long' && !(stop<entry && target>entry)) throw Error('در لانگ، SL باید پایین‌تر از ورود و TP بالاتر از ورود باشد.');
    if (p.side==='short' && !(stop>entry && target<entry)) throw Error('در شورت، SL باید بالاتر از ورود و TP پایین‌تر از ورود باشد.');
    const info=instrument(p.symbol);
    const riskFx=conversionRate(p,info,entry,stop);
    const rewardFx=conversionRate(p,info,entry,target);
    const distance=Math.abs(entry-stop),tpDistance=Math.abs(target-entry);
    const riskBudget=capital*riskPercent/100;
    const perLotRisk=(distance+slippage)*contract*riskFx.rate+fee;
    const perLotProfit=tpDistance*contract*rewardFx.rate-fee;
    if (!positive(perLotRisk)||!Number.isFinite(perLotProfit)) throw Error('پارامترهای قرارداد، نرخ تبدیل یا فاصله قیمت نامعتبر هستند.');
    const rawLots=riskBudget/perLotRisk;
    if (!Number.isFinite(rawLots)||rawLots<0) throw Error('مقدار لات قابل محاسبه نیست.');
    let lots=floorPermittedLots(rawLots,minLot,step);
    // Floating point rounding must never make the estimated stop loss exceed the budget.
    if(lots*perLotRisk > riskBudget + 1e-7) lots=floorPermittedLots(lots-step, minLot, step);
    const actualRisk=lots*perLotRisk,possibleProfit=lots*perLotProfit;
    const quoteValue=lots*contract*entry;
    const valueAccount=quoteValue*conversionRate(p,info,entry,entry).rate;
    const warnings=[];
    if (!lots) warnings.push(`موجودی/درصد ریسک برای حداقل لات ${minLot} کافی نیست؛ ورود با حداقل لات از سقف ریسک عبور می‌کند.`);
    if (perLotProfit<=0) warnings.push('پس از کارمزد برآوردی، سود خالص در TP مثبت نیست.');
    if (info.kind==='custom') warnings.push('برای نماد سفارشی، ارز قیمت‌گذاری و اندازه قرارداد را با مشخصات بروکر تطبیق بده.');
    if (info.kind==='crypto') warnings.push('قراردادهای کریپتو در صرافی‌ها یکسان نیستند؛ مقدار هر قرارداد و پله حجم را حتماً تأیید کن.');
    if (info.kind==='gold'||info.kind==='silver') warnings.push('اندازه قرارداد فلزات در بروکرها ممکن است متفاوت باشد؛ مقدار پیش‌فرض را تأیید کن.');
    if (riskFx.kind==='stable') warnings.push('نرخ استیبل‌کوین به دلار فقط تقریبی ۱:۱ در نظر گرفته شده است.');
    const effectiveRR=perLotProfit/perLotRisk;
    return {lots,rawLots,riskBudget,actualRisk,possibleProfit,contract,quote:info.quote,info,
      units:lots*contract,quoteValue,valueAccount,perLotRisk,perLotProfit,rr:tpDistance/distance,effectiveRR,
      currency:String(p.currency).toUpperCase(),distance,tpDistance,riskFx:riskFx.rate,rewardFx:rewardFx.rate,
      convertNote:riskFx.note,warnings,fee,slippage,step,minLot,riskPercent,capital};
  }
  function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function draft() { try {const x=JSON.parse(sessionStorage.getItem(key)||'null'); return x && typeof x==='object' ? {...DEFAULTS,...x} : {...DEFAULTS};} catch {return {...DEFAULTS};} }
  function fmt(n,maximum=6){return Number(n).toLocaleString('en-US',{maximumFractionDigits:maximum});}
  function money(n,currency){return `<bdi dir="ltr">${fmt(n,2)} ${esc(currency)}</bdi>`;}
  function field(id,label,value,opts=''){return `<label class="field"><span>${label}</span><input id="qlot-${id}" name="${id}" value="${esc(value)}" ${opts}></label>`;}
  function render() {
    const p=draft(),info=instrument(p.symbol);
    const currencies = CURS.includes(p.currency)?CURS:[...CURS,p.currency];
    return `<section class="form-section qlot-section" id="qlotSection" aria-label="ماشین حساب حرفه ای لات سایز">
      <div class="qlot-heading"><div><div class="section-kicker">QABBILE · POSITION SIZE STUDIO</div><h2>محاسبه‌گر حرفه‌ای لات‌سایز</h2><p class="section-note">سرمایه، ارز حساب، نماد و محدوده معامله را وارد کن؛ حجم با رعایت سقف ریسک محاسبه می‌شود.</p></div><div class="qlot-live-mark">● محاسبه محلی</div></div>
      <form id="qlotForm" autocomplete="off" novalidate>
        <div class="qlot-block-label"><span class="qlot-step-num">01</span> سرمایه و میزان ریسک</div>
        <div class="form-grid two qlot-grid">
          ${field('capital','سرمایه حساب',''+p.capital,'type="number" min="0" step="any" inputmode="decimal" required')}
          <label class="field"><span>ارز حساب</span><select id="qlot-currency" name="currency">${currencies.map(c=>`<option value="${esc(c)}" ${p.currency===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
          ${field('riskPercent','ریسک هر معامله (%)',''+p.riskPercent,'type="number" min="0.01" max="100" step="any" inputmode="decimal" required')}
          <label class="field qlot-help-cell"><span>سقف زیان از سرمایه</span><div class="qlot-risk-cap" id="qlotRiskCap" aria-live="polite">—</div></label>
        </div>
        <div class="qlot-block-label"><span class="qlot-step-num">02</span> مشخصات پوزیشن</div>
        <div class="form-grid two qlot-grid">
          <label class="field"><span>نماد معاملاتی</span><input id="qlot-symbol" name="symbol" list="qlot-symbols" maxlength="24" spellcheck="false" value="${esc(p.symbol)}" required placeholder="EURUSD / XAUUSD / BTCUSDT"><datalist id="qlot-symbols">${EXAMPLES.map(s=>`<option value="${s}"></option>`).join('')}</datalist></label>
          <label class="field"><span>جهت معامله</span><select id="qlot-side" name="side"><option value="long" ${p.side==='long'?'selected':''}>لانگ / خرید</option><option value="short" ${p.side==='short'?'selected':''}>شورت / فروش</option></select></label>
          ${field('entry','نقطه ورود (Entry)',p.entry,'type="number" min="0" step="any" inputmode="decimal" placeholder="مثلاً 1.1000" required')}
          ${field('stop','حد ضرر / خروج (SL)',p.stop,'type="number" min="0" step="any" inputmode="decimal" placeholder="مثلاً 1.0950" required')}
          ${field('target','حد سود (TP)',p.target,'type="number" min="0" step="any" inputmode="decimal" placeholder="مثلاً 1.1100" required')}
          <div class="qlot-instrument-note" id="qlotInstrumentNote">${esc(info.name)}</div>
        </div>
        <details class="qlot-advanced"><summary>تنظیمات قرارداد و بروکر <span>اندازه لات، تبدیل ارز، کارمزد و لغزش</span></summary>
          <p>مقادیر پیش‌فرض نمونه‌اند. اندازه هر لات، پله و حداقل حجم را مطابق نماد و بروکر خودت بررسی کن.</p>
          <div class="form-grid two qlot-grid">
            ${field('contract','اندازه قرارداد هر ۱ لات',p.contract,'type="number" min="0" step="any" inputmode="decimal" required')}
            ${field('step','پله لات مجاز',p.step,'type="number" min="0" step="any" inputmode="decimal" required')}
            ${field('minLot','حداقل لات مجاز',p.minLot,'type="number" min="0" step="any" inputmode="decimal" required')}
            ${field('conversion','تبدیل ارز سود/زیان → ارز حساب',p.conversion,'type="number" min="0" step="any" inputmode="decimal" placeholder="خالی = محاسبه خودکار در صورت امکان"')}
            ${field('fee','کارمزد رفت‌وبرگشت هر ۱ لات (ارز حساب)',p.fee,'type="number" min="0" step="any" inputmode="decimal"')}
            ${field('slippage','لغزش احتمالی در SL (واحد قیمت)',p.slippage,'type="number" min="0" step="any" inputmode="decimal"')}
          </div>
        </details>
        <div class="qlot-action"><button type="button" class="btn primary" id="qlot-calc-btn">محاسبه لات‌سایز</button><button type="button" class="btn" id="qlot-reset-btn">پاک‌کردن مقادیر</button><small>قیمت‌ها و نرخ تبدیل، زنده نیستند.</small></div>
      </form>
      <div class="qlot-result" id="qlot-result" role="status" aria-live="polite"></div>
    </section>`;
  }
  function current(form){const p={};for(const [k,v] of new FormData(form).entries())p[k]=v;return p;}
  function paint() {
    const form=document.getElementById('qlotForm'),out=document.getElementById('qlot-result');
    if(!form||!out)return;
    const p=current(form);
    const budget=(finite(p.capital)*finite(p.riskPercent)/100);
    const budgetEl=document.getElementById('qlotRiskCap');if(budgetEl)budgetEl.innerHTML=(positive(budget)?money(budget,p.currency):'—');
    try {
      if (!(positive(finite(p.entry)) && positive(finite(p.stop)) && positive(finite(p.target)))) {
        out.innerHTML='<div class="qlot-placeholder"><span class="qlot-placeholder-icon">◎</span><strong>لات‌سایز آماده محاسبه</strong><p>قیمت ورود، SL و TP را وارد کن تا حجم مجاز همراه با ریسک و سود احتمالی نمایش داده شود.</p></div>';
        return;
      }
      const x=compute(p);
      out.innerHTML=`<div class="qlot-result-head"><div><small>POSITION SIZE / SIZED TO RISK</small><span>حجم مجاز بر اساس حد ضرر</span></div><b>${x.lots?fmt(x.lots,8):'0'} <em>لات</em></b></div>
        <div class="qlot-metrics">
          <div><small>ریسک مجاز</small><strong>${money(x.riskBudget,x.currency)}</strong></div>
          <div><small>زیان تا SL با حجم مجاز</small><strong class="qlot-loss">${money(x.actualRisk,x.currency)}</strong></div>
          <div><small>سود خالص احتمالی در TP</small><strong class="qlot-profit">${money(x.possibleProfit,x.currency)}</strong></div>
          <div><small>ریسک به بازده خالص</small><strong dir="ltr">1 : ${fmt(x.effectiveRR,2)}</strong></div>
          <div><small>تعداد واحد پایه / دارایی</small><strong dir="ltr">${fmt(x.units,8)}</strong></div>
          <div><small>ارزش تقریبی پوزیشن</small><strong>${money(x.valueAccount,x.currency)}</strong></div>
        </div>
        <div class="qlot-subline">لات نظری بدون گرد کردن: <bdi dir="ltr">${fmt(x.rawLots,8)}</bdi> · پله حجم: <bdi dir="ltr">${fmt(x.step,8)}</bdi> · هر ۱ لات: <bdi dir="ltr">${fmt(x.contract,4)}</bdi> واحد · نرخ تبدیل ریسک: <bdi dir="ltr">${fmt(x.riskFx,8)}</bdi></div>
        ${x.warnings.map(w=>`<div class="qlot-warning">${esc(w)}</div>`).join('')}
        <p class="qlot-legal">نتیجه بر اساس قیمت‌های واردشده و مشخصات قراردادی تعیین‌شده است؛ ممکن است به‌دلیل اسپرد، لغزش، تبدیل ارز در لحظه اجرا، سواپ یا محدودیت بروکر متفاوت باشد. هیچ سفارشی ارسال نمی‌شود.</p>`;
    } catch (e) {
      out.innerHTML=`<div class="qlot-error"><strong>محاسبه متوقف شد</strong><p>${esc(e.message)}</p></div>`;
    }
  }
  function presetForSymbol(form) {
    const info=instrument(form.elements.symbol.value);
    ['contract','step','minLot'].forEach(k=>{form.elements[k].value=String(info[k]);});
    form.elements.conversion.value='';
    const label=document.getElementById('qlotInstrumentNote');if(label) label.textContent=info.name;
  }
  function save(form){try{sessionStorage.setItem(key,JSON.stringify(current(form)));}catch{}}
  function init() {
    document.addEventListener('input',e=>{
      const form=e.target.closest?.('#qlotForm');if(!form)return;
      if(e.target.name==='symbol')presetForSymbol(form);
      save(form);paint();
    });
    document.addEventListener('change',e=>{const form=e.target.closest?.('#qlotForm');if(!form)return;save(form);paint();});
    document.addEventListener('click',e=>{
      const calc=e.target.closest?.('#qlot-calc-btn');if(calc){paint();return;}
      if(e.target.closest?.('#qlot-reset-btn')){
        const form=document.getElementById('qlotForm');if(!form)return;
        for (const [k,v] of Object.entries(DEFAULTS)) if(form.elements[k])form.elements[k].value=v;
        try{sessionStorage.removeItem(key)}catch{};
        const label=document.getElementById('qlotInstrumentNote');if(label)label.textContent=instrument('EURUSD').name;
        paint();
      }
    });
  }
  if (typeof document!=='undefined') init();
  root.QabbileRiskLot=Object.freeze({render,paint,compute,instrument,conversionRate});
})(typeof window !== 'undefined' ? window : globalThis);
