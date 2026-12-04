/* QABBILE Journal | Risk & position size calculator
   Local risk mathematics + optional independently-sourced market references.
   Offline manual mode preserved. No orders or implicit FX conversions.
   The user must verify broker contract, minimum/step, spread, and fee values. */
(function (root) {
  'use strict';
  const FIAT = new Set(['USD','EUR','GBP','JPY','CHF','CAD','AUD','NZD','TRY','IRR','IQD','AFN']);
  const CURS = ['USD','USDT','EUR','GBP','JPY','CHF','CAD','AUD','NZD','TRY','IRR','IQD','AFN'];
  const EXAMPLES = ['EURUSD','GBPUSD','USDJPY','EURJPY','GBPJPY','EURGBP','USDCHF','USDCAD','AUDUSD','NZDUSD','XAUUSD','XAGUSD','BTCUSDT','ETHUSDT','SOLUSDT','DOGEUSDT'];
  const DEFAULTS = Object.freeze({mode:'forex',provider:'kraken',symbol:'EURUSD',currency:'USD',capital:'1000',riskPercent:'1',entry:'',stop:'',target:'',side:'long',contract:'100000',step:'0.01',minLot:'0.01',conversion:'',fee:'0',slippage:'0'});
  const key = 'qabbile-position-sizing-form-v2';
  const Quotes=()=>root.QabbileMarketQuotes;
  let quoteState=null, conversionState=null, requestSeq=0, refreshTimer=null, requestController=null, lastRequestAt=0;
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
    const currency = String(p.currency||'').trim().toUpperCase();
    const quote = info.quote;
    if(p.conversion !== '' && p.conversion != null && !positive(finite(p.conversion))) throw Error('نرخ تبدیل ارز باید بزرگ‌تر از صفر باشد.');
    if (quote && currency === quote) return {rate:1,kind:'direct',note:'ارز قیمت‌گذاری با ارز حساب یکسان است'};
    const manual = p.conversion === '' || p.conversion == null ? NaN : finite(p.conversion);
    if (Number.isFinite(manual)) {
      if (!positive(manual)) throw Error('نرخ تبدیل ارز باید بزرگ‌تر از صفر باشد.');
      return {rate:manual,kind:'manual',note:'نرخ تبدیل دستی؛ هر ۱ واحد ارز قیمت‌گذاری به ارز حساب'};
    }
    if (!quote) throw Error('برای نماد سفارشی، نرخ تبدیل ارز قیمت‌گذاری به ارز حساب را وارد کن.');
    if ((currency==='USD' && (quote==='USDT'||quote==='USDC')) || ((currency==='USDT'||currency==='USDC')&&quote==='USD'))
      throw Error(`برای تبدیل ${quote} → ${currency} نرخ واقعی بازار لازم است؛ فرض ۱:۱ به‌عنوان تبدیل دقیق پذیرفته نمی‌شود.`);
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
    if(p.mode==='forex' && !['forex','gold','silver','custom'].includes(info.kind))throw Error('نماد انتخابی با بازار فارکس سازگار نیست.');
    if(p.mode==='crypto' && !['crypto','custom'].includes(info.kind))throw Error('نماد انتخابی با بازار کریپتو سازگار نیست.');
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
        <div class="qlot-block-label"><span class="qlot-step-num">01</span> ابتدا بازار را انتخاب کن</div>
        <div class="qlot-market-switch" role="group" aria-label="انتخاب بازار">
          <label><input type="radio" name="mode" value="forex" ${p.mode!=='crypto'?'checked':''}><span>FOREX <small>فارکس و فلزات</small></span></label>
          <label><input type="radio" name="mode" value="crypto" ${p.mode==='crypto'?'checked':''}><span>CRYPTO <small>ارزهای دیجیتال</small></span></label>
        </div>
        <div class="qlot-block-label"><span class="qlot-step-num">02</span> سرمایه و میزان ریسک</div>
        <div class="form-grid two qlot-grid">
          ${field('capital','سرمایه حساب',''+p.capital,'type="number" min="0" step="any" inputmode="decimal" required')}
          <label class="field"><span>ارز حساب</span><select id="qlot-currency" name="currency">${currencies.map(c=>`<option value="${esc(c)}" ${p.currency===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
          ${field('riskPercent','ریسک هر معامله (%)',''+p.riskPercent,'type="number" min="0.01" max="100" step="any" inputmode="decimal" required')}
          <label class="field qlot-help-cell"><span>سقف زیان از سرمایه</span><div class="qlot-risk-cap" id="qlotRiskCap" aria-live="polite">—</div></label>
        </div>
        <div class="qlot-block-label"><span class="qlot-step-num">03</span> قیمت جاری و مشخصات پوزیشن</div>
        <div class="form-grid two qlot-grid">
          <label class="field"><span>نماد معاملاتی</span><input id="qlot-symbol" name="symbol" list="qlot-symbols" maxlength="24" spellcheck="false" value="${esc(p.symbol)}" required placeholder="EURUSD / XAUUSD / BTCUSDT"><datalist id="qlot-symbols">${EXAMPLES.map(s=>`<option value="${s}"></option>`).join('')}</datalist></label>
          <label class="field"><span>جهت معامله</span><select id="qlot-side" name="side"><option value="long" ${p.side==='long'?'selected':''}>لانگ / خرید</option><option value="short" ${p.side==='short'?'selected':''}>شورت / فروش</option></select></label>
          ${field('entry','نقطه ورود (Entry)',p.entry,'type="number" min="0" step="any" inputmode="decimal" placeholder="مثلاً 1.1000" required')}
          ${field('stop','حد ضرر / خروج (SL)',p.stop,'type="number" min="0" step="any" inputmode="decimal" placeholder="مثلاً 1.0950" required')}
          ${field('target','حد سود (TP)',p.target,'type="number" min="0" step="any" inputmode="decimal" placeholder="مثلاً 1.1100" required')}
          <div class="qlot-instrument-note" id="qlotInstrumentNote">${esc(info.name)}</div>
        </div>
        <div class="qlot-quote-panel" id="qlotQuotePanel">
          <div class="qlot-quote-title"><div><strong>MARKET DATA / PRICE REFERENCE</strong><small>قیمت جاری بازار؛ مستقل از قیمت اجرایی بروکر شما</small></div><span class="qlot-quote-dot" id="qlotQuoteState">هنوز دریافت نشده</span></div>
          <div class="form-grid two qlot-grid qlot-provider-grid">
            <label class="field"><span>منبع قیمت</span><select name="provider" id="qlot-provider" data-preferred="${esc(p.provider)}"></select></label>
            <label class="field qlot-api-key-field" id="qlotApiBox" hidden><span>کلید شخصی Twelve Data</span><input id="qlot-api-key" type="password" placeholder="API key (فقط در حافظه همین صفحه)" autocomplete="off"></label>
          </div>
          <div id="qlotQuoteReadout" class="qlot-quote-prices"><div><small>BID / قیمت فروش</small><strong>—</strong></div><div><small>ASK / قیمت خرید</small><strong>—</strong></div><div><small>LAST / مرجع</small><strong>—</strong></div></div>
          <div class="qlot-quote-actions"><button class="btn primary" type="button" id="qlot-fetch-price">دریافت قیمت بازار</button><button class="btn" type="button" id="qlot-use-price" disabled>استفاده از Bid/Ask برای ورود</button><button class="btn" type="button" id="qlot-convert" hidden>دریافت نرخ تبدیل ارز</button></div>
          <p class="qlot-quote-caption" id="qlotQuoteMeta" aria-live="polite">ورود، SL و TP تا زمانی که خودت انتخاب نکنی تغییر نمی‌کنند. قیمت Bid/Ask عمومی با قیمت بروکر/صرافی شما متفاوت است.</p>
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
        <div class="qlot-action"><button type="button" class="btn primary" id="qlot-calc-btn">محاسبه لات‌سایز</button><button type="button" class="btn" id="qlot-reset-btn">پاک‌کردن مقادیر</button><small>قیمت دریافت‌شده فقط مرجع است؛ دقت نهایی وابسته به قرارداد و کارمزد بروکر شماست.</small></div>
      </form>
      <div class="qlot-result" id="qlot-result" role="status" aria-live="polite"></div>
    </section>`;
  }
  function current(form){const p={};for(const [k,v] of new FormData(form).entries())p[k]=v;return p;}
  function modeOf(form){return form?.querySelector('input[name="mode"]:checked')?.value||'forex';}
  function providerOptions(mode,selected){
    const x=mode==='crypto'?[['kraken','Kraken Spot · رایگان'],['coinbase','Coinbase Spot · رایگان']]:[['kraken','Kraken FX Spot · رایگان'],['twelvedata','Twelve Data Forex · کلید شخصی']];
    return x.map(([v,t])=>`<option value="${v}" ${v===selected?'selected':''}>${t}</option>`).join('');
  }
  function updateProvider(form,selected){
    const select=form?.elements?.provider;if(!select)return;
    select.innerHTML=providerOptions(modeOf(form),selected);
    if(!select.value)select.value='kraken';
    const apiBox=document.getElementById('qlotApiBox');if(apiBox)apiBox.hidden=select.value!=='twelvedata';
  }
  function quoteStatus(status,message){
    const pill=document.getElementById('qlotQuoteState');if(pill){pill.textContent=status;pill.dataset.state=status==='دریافت شد'?'ok':status==='دریافت ناموفق'?'bad':'wait';}
    const meta=document.getElementById('qlotQuoteMeta');if(meta)meta.textContent=message;
  }
  function clearQuote(message='برای دریافت نرخ جاری، منبع و نماد را انتخاب کن.'){
    quoteState=null;conversionState=null;requestSeq++;if(requestController)requestController.abort();
    const read=document.getElementById('qlotQuoteReadout');if(read)read.innerHTML='<div><small>BID / فروش</small><strong>—</strong></div><div><small>ASK / خرید</small><strong>—</strong></div><div><small>LAST / مرجع</small><strong>—</strong></div>';
    const use=document.getElementById('qlot-use-price');if(use)use.disabled=true;
    quoteStatus('هنوز دریافت نشده',message);
  }
  function displayQuote(form){
    const read=document.getElementById('qlotQuoteReadout'),q=quoteState;
    if(!read||!q)return;
    const mode=modeOf(form),fresh=Quotes().isFresh(q,mode);
    const val=n=>n==null?'—':fmt(n,10);
    read.innerHTML=`<div><small>BID / فروش</small><strong dir="ltr">${val(q.bid)}</strong></div><div><small>ASK / خرید</small><strong dir="ltr">${val(q.ask)}</strong></div><div><small>LAST / مرجع</small><strong dir="ltr">${val(q.last)}</strong></div>`;
    const use=document.getElementById('qlot-use-price');if(use)use.disabled=!fresh||q.bid==null||q.ask==null;
    const time=new Date(q.receivedAt).toLocaleTimeString('fa-IR');
    const lag=q.marketTimeKnown?` · زمان آخرین نرخ: ${new Date(q.marketTime).toLocaleTimeString('fa-IR')}`:' · زمان خودِ معامله/تیک توسط منبع ارائه نشده';
    quoteStatus(fresh?'دریافت شد':'نرخ قدیمی',`${q.source} · زمان دریافت ${time}${lag} · ${fresh?'نرخ قابل استفاده به‌عنوان مرجع است':'نرخ قدیمی/بازار بسته؛ ورود با این نرخ غیرفعال است'} · قیمت بروکر و اندازه قرارداد را جداگانه بررسی کن.`);
  }
  async function fetchPrice({auto=false}={}){
    const form=document.getElementById('qlotForm');if(!form||!Quotes())return;
    const p=current(form),mode=modeOf(form);if(!p.symbol)return;
    if(auto && (document.hidden||Date.now()-lastRequestAt<29000))return;
    const seq=++requestSeq;lastRequestAt=Date.now();
    requestController?.abort();requestController=new AbortController();const timeout=setTimeout(()=>requestController?.abort(),9000);
    if(!auto)quoteStatus('در حال دریافت','در حال دریافت قیمت از منبع انتخاب‌شده ...');
    try{
      const quote=await Quotes().fetchQuote({mode,provider:p.provider||'kraken',symbol:p.symbol,key:document.getElementById('qlot-api-key')?.value||'',signal:requestController.signal});
      if(seq!==requestSeq||!document.getElementById('qlotForm'))return;
      if(Quotes().norm(quote.symbol)!==Quotes().norm(form.elements.symbol.value)||mode!==modeOf(form)||p.provider!==form.elements.provider.value)return;
      quoteState=quote;displayQuote(form);if(!auto)paint();
    }catch(error){
      if(seq!==requestSeq)return;
      quoteState=null;document.getElementById('qlot-use-price').disabled=true;
      quoteStatus('دریافت ناموفق',`${String(error.message||error)} · ورود قیمت به‌صورت دستی ممکن است، ولی نرخ زنده تأییدشده نیست.`);
    }finally{clearTimeout(timeout);}
  }
  async function fetchConversion(){
    const form=document.getElementById('qlotForm');if(!form||!Quotes())return;
    const p=current(form),info=instrument(p.symbol),from=info.quote,to=p.currency;
    if(!from||!to||from===to||info.base===to){quoteStatus('تبدیل خودکار','این جفت ارز نیازمند نرخ تبدیل مستقل نیست.');return;}
    const btn=document.getElementById('qlot-convert');btn.disabled=true;btn.textContent='در حال دریافت نرخ تبدیل...';
    try{
      let q,rate,lastError=null;
      // Direct pair first; inverse pair only when direct is unavailable.
      for(const pair of [from+to,to+from]){
        try{
          q=await Quotes().fetchQuote({mode:modeOf(form),provider:p.provider,symbol:pair,key:document.getElementById('qlot-api-key')?.value||''});
          rate=Quotes().testConvertRate(q,from,to);break;
        }catch(e){lastError=e;}
      }
      if(!Number.isFinite(rate)||rate<=0||!Quotes().isFresh(q,modeOf(form)))throw lastError||Error('نرخ تبدیل معتبر یا تازه یافت نشد.');
      if(!document.contains(form)||instrument(form.elements.symbol.value).quote!==from||form.elements.currency.value!==to||form.elements.provider.value!==p.provider)throw Error('نماد، ارز حساب یا منبع عوض شده؛ درخواست تبدیل قبلی لغو شد.');
      form.elements.conversion.value=String(rate);
      conversionState={rate,at:Date.now(),pair:q.symbol,source:q.source};save(form);paint();
      quoteStatus('تبدیل خودکار',`تبدیل ${from} → ${to}: ${fmt(rate,9)} (${q.source}) · فقط برای محاسبه مرجع؛ نرخ تسویه بروکر می‌تواند فرق کند.`);
    }catch(e){quoteStatus('تبدیل ناموفق',`${e.message} · نرخ واقعی را در تنظیمات بروکر دستی وارد کن.`);}
    finally{btn.disabled=false;btn.textContent='دریافت نرخ تبدیل ارز';}
  }
  function syncConversionButton(form){
    const btn=document.getElementById('qlot-convert');if(!btn)return;
    const p=current(form),info=instrument(p.symbol);
    btn.hidden=!!(!info.quote||p.currency===info.quote||p.currency===info.base);
  }
  function updateMarket(form){
    const mode=modeOf(form),s=Quotes()?.norm(form.elements.symbol.value)||'';
    if(mode==='crypto' && !['BTC','ETH','SOL','DOGE','ADA','XRP','AVAX','LINK','LTC','DOT','UNI','INJ'].some(x=>s.startsWith(x)))form.elements.symbol.value='BTCUSDT';
    if(mode==='forex'&& !['forex','gold','silver'].includes(instrument(s).kind))form.elements.symbol.value='EURUSD';
    updateProvider(form,'kraken');presetForSymbol(form);clearQuote();syncConversionButton(form);
  }

  function paint() {
    const form=document.getElementById('qlotForm'),out=document.getElementById('qlot-result');
    if(!form||!out)return;
    if(!form.dataset.marketReady){quoteState=null;form.dataset.marketReady='1';updateProvider(form,form.querySelector('[name="provider"]')?.dataset.preferred||draft().provider);setTimeout(()=>fetchPrice({auto:true}),300);}
    if(quoteState)displayQuote(form);
    if(!refreshTimer)refreshTimer=setInterval(()=>{
      const liveForm=document.getElementById('qlotForm');
      if(!liveForm){quoteState=null;return;}
      if(quoteState)displayQuote(liveForm);
      if(liveForm.elements.provider.value==='kraken')fetchPrice({auto:true});
    },30000);
    const p=current(form);
    if(conversionState && Date.now()-conversionState.at>120000 && p.conversion===String(conversionState.rate)){
      form.elements.conversion.value='';conversionState=null;p.conversion='';
    }
    syncConversionButton(form);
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
        <p class="qlot-legal">${quoteState && Quotes()?.isFresh(quoteState,modeOf(form))?'قیمت مرجع '+esc(quoteState.source)+' دریافت شده؛ اما محاسبه بر اساس قیمت ورود داخل فرم انجام شده است.':'قیمت زنده‌ای برای این محاسبه تأیید نشده است.'} نتیجه بر اساس قیمت‌های واردشده و مشخصات قراردادی تعیین‌شده است؛ ممکن است به‌دلیل اسپرد، لغزش، تبدیل ارز در لحظه اجرا، سواپ یا محدودیت بروکر متفاوت باشد. هیچ سفارشی ارسال نمی‌شود.</p>`;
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
      if(e.target.name==='symbol'){presetForSymbol(form);clearQuote();}
      if(e.target.name==='conversion')conversionState=null;
      save(form);paint();
    });
    document.addEventListener('change',e=>{
      const form=e.target.closest?.('#qlotForm');if(!form)return;
      if(e.target.name==='mode')updateMarket(form);
      if(e.target.name==='provider'){
        const box=document.getElementById('qlotApiBox');if(box)box.hidden=e.target.value!=='twelvedata';
        form.elements.conversion.value='';conversionState=null;clearQuote();
      }
      if(e.target.name==='currency'){form.elements.conversion.value='';conversionState=null;}
      if(e.target.name==='symbol'){presetForSymbol(form);clearQuote();}
      save(form);paint();
    });
    document.addEventListener('click',e=>{
      if(e.target.closest?.('#qlot-fetch-price')){fetchPrice();return;}
      if(e.target.closest?.('#qlot-convert')){fetchConversion();return;}
      if(e.target.closest?.('#qlot-use-price')){
        const form=document.getElementById('qlotForm');if(!form||!quoteState||!Quotes().isFresh(quoteState,modeOf(form)))return;
        try{form.elements.entry.value=String(Quotes().priceForSide(quoteState,form.elements.side.value));save(form);paint();}catch(e){quoteStatus('خطا',e.message);}return;
      }
      const calc=e.target.closest?.('#qlot-calc-btn');if(calc){paint();return;}
      if(e.target.closest?.('#qlot-reset-btn')){
        const form=document.getElementById('qlotForm');if(!form)return;
        for (const [k,v] of Object.entries(DEFAULTS)) if(form.elements[k])form.elements[k].value=v;
        try{sessionStorage.removeItem(key)}catch{};
        const radio=form.querySelector('input[name="mode"][value="forex"]');if(radio)radio.checked=true;
        const label=document.getElementById('qlotInstrumentNote');if(label)label.textContent=instrument('EURUSD').name;
        updateProvider(form,'kraken');clearQuote();paint();
      }
    });
  }
  if (typeof document!=='undefined') init();
  root.QabbileRiskLot=Object.freeze({render,paint,compute,instrument,conversionRate,fetchPrice});
})(typeof window !== 'undefined' ? window : globalThis);
