/* QABBILE Market Watch v5 – same public quote engine as risk calculator.
 * Venue reference != broker executable price. No fabricated changes or candles.
 * State is in memory only; never writes journal trades or credentials. */
(function(root){
 'use strict';
 const CATALOG=Object.freeze({
  crypto:[
   ['BTCUSDT','Bitcoin','BTC / USDT'],['ETHUSDT','Ethereum','ETH / USDT'],
   ['SOLUSDT','Solana','SOL / USDT'],['BNBUSDT','BNB','BNB / USDT'],
   ['XRPUSDT','XRP','XRP / USDT'],['DOGEUSDT','Dogecoin','DOGE / USDT'],
   ['ADAUSDT','Cardano','ADA / USDT'],['LINKUSDT','Chainlink','LINK / USDT'],
   ['AVAXUSDT','Avalanche','AVAX / USDT'],['LTCUSDT','Litecoin','LTC / USDT']
  ],
  forex:[
   ['EURUSD','یورو / دلار','EUR / USD'],['GBPUSD','پوند / دلار','GBP / USD'],
   ['USDJPY','دلار / ین','USD / JPY'],['AUDUSD','دلار استرالیا / دلار','AUD / USD'],
   ['USDCHF','دلار / فرانک','USD / CHF'],['USDCAD','دلار / دلار کانادا','USD / CAD'],
   ['EURGBP','یورو / پوند','EUR / GBP'],['XAUUSD','طلای جهانی','XAU / USD'],
   ['XAGUSD','نقره جهانی','XAG / USD']
  ]
 });
 const MAX_CRYPTO=10,MAX_FOREX=9, INTERVAL={crypto:30000,forex:45000};
 const state={custom:{crypto:[],forex:[]},market:'crypto',kind:'spot',search:'',selected:'BTCUSDT',source:'auto',apiKey:'',quotes:new Map(),errors:new Map(),observations:new Map(),status:'ready',updated:0};
 let timer=null, batchController=null, generation=0, busy=false, subscribed=false, active=false;
 const byId=id=>document.getElementById(id);
 const key=(market,kind,symbol)=>market+':'+(market==='crypto'?kind:'fx')+':'+symbol;
 const symbols=()=>[...CATALOG[state.market],...state.custom[state.market]];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const format=(num)=>{
  if(!Number.isFinite(Number(num))||Number(num)<=0)return '—';
  const n=Number(num),digits=n>=1000?2:n>=1?4:n>=.01?6:8;
  return n.toLocaleString('en-US',{maximumFractionDigits:digits,minimumFractionDigits:Math.min(2,digits)});
 };
 const faTime=t=>Number.isFinite(t)?new Date(t).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—';
 const marketCatalog=(market)=>[...CATALOG[market],...state.custom[market]].map(x=>x[0]);
 function filteredSymbols(){
  const q=state.search.trim().toLowerCase();return symbols().filter(row=>!q||row.join(' ').toLowerCase().includes(q));
 }
 function getRow(symbol){return symbols().find(x=>x[0]===symbol)}
 function latest(symbol){return state.quotes.get(key(state.market,state.kind,symbol))}
 function errorFor(symbol){return state.errors.get(key(state.market,state.kind,symbol))}
 function selection(){if(!marketCatalog(state.market).includes(state.selected))state.selected=CATALOG[state.market][0][0];}
 function fresh(q){return !!q&&!!root.QabbileMarketQuotes?.isFresh(q)}
 function quoteLabel(q){return q?.source||'—'}
 function cardsHTML(){
  const rows=filteredSymbols();if(!rows.length){const symbol=state.search.trim().toUpperCase().replace(/\s/g,'');const valid=state.market==='crypto'?/^[A-Z0-9]{2,16}(USDT|USDC|BTC|ETH|USD)$/.test(symbol):/^[A-Z]{6}$/.test(symbol);return `<div class="mw-empty">نماد در فهرست پیش‌فرض نیست.${valid?`<button type="button" class="btn mw-add" data-mw-add="${symbol}">افزودن ${symbol} و دریافت قیمت</button>`:'<small>نماد کامل را بنویس؛ مثلاً INJUSDT یا EURCAD.</small>'}</div>`;}
  return rows.map(([symbol,name,pair])=>{
   const q=latest(symbol),err=errorFor(symbol),isFresh=fresh(q),selected=state.selected===symbol;
   const status=q?(isFresh?'updated':'old'):(err?'error':'loading');
   const desc=q?(err?'آخرین دریافت معتبر؛ اتصال تازه ناموفق بود':isFresh?'دریافت اخیر از منبع عمومی':'قیمت قدیمی؛ تازه‌سازی لازم است'):(err?'دریافت ناموفق':'در انتظار داده');
   const displayed=q?format(q.last):'—';
   return `<button type="button" class="mw-tile ${selected?'is-active':''}" data-mw-symbol="${symbol}" aria-pressed="${selected}" aria-label="${esc(name)} ${symbol}">
      <span class="mw-tile-head"><span><b dir="ltr">${symbol}</b><small>${esc(name)}</small></span><i class="mw-status-dot" data-state="${status}" title="${esc(desc)}"></i></span>
      <strong dir="ltr" class="mw-tile-price">${displayed}</strong>
      <span class="mw-tile-bottom"><small dir="ltr">${pair}</small><small>${isFresh&&!err?'● دریافت اخیر':err?'اتصال ناموفق':'—'}</small></span>
    </button>`;
  }).join('');
 }
 function overviewHTML(){
  selection();const row=getRow(state.selected),symbol=row?.[0]||'',q=latest(symbol),err=errorFor(symbol),isFresh=fresh(q);
  const observations=state.observations.get(key(state.market,state.kind,symbol))||[];
  let svg='';if(observations.length>=2){
   const vals=observations.map(p=>p.value);let lo=Math.min(...vals),hi=Math.max(...vals);const margin=(hi-lo)*.12||Math.abs(lo)*.00001||1;lo-=margin;hi+=margin;
   const points=vals.map((v,i)=>`${(i/(vals.length-1)*440).toFixed(2)},${(92-(v-lo)/(hi-lo)*82).toFixed(2)}`).join(' ');
   svg=`<svg class="mw-spark" viewBox="0 0 440 100" role="img" aria-label="تغییرات ثبت‌شده فقط از هنگام بازشدن رصد بازار"><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  const source=q?esc(quoteLabel(q)):'نامشخص';
  const hasBA=q&&Number.isFinite(q.bid)&&Number.isFinite(q.ask);
  const spread=hasBA?format(q.ask-q.bid):'—';
  return `<div class="mw-focus-head"><div><small>SELECTED INSTRUMENT / ${state.market==='crypto'?'CRYPTO':'FOREX'}</small><h2 dir="ltr">${esc(symbol)}</h2><p>${esc(row?.[1]||'—')} · ${state.market==='crypto'?(state.kind==='spot'?'اسپات':'فیوچرز خطی USDT'):'فارکس و فلزات'}</p></div><div class="mw-focus-status" data-state="${isFresh&&!err?'updated':err?'error':'old'}">${isFresh&&!err?'● دریافت اخیر':err?'● خطا در به‌روزرسانی':q?'● قیمت قدیمی':'● منتظر دریافت'}</div></div>
   <div class="mw-large-price" dir="ltr">${q?format(q.last):'—'}</div>
   <div class="mw-detail-grid"><div><small>Bid / فروش</small><b dir="ltr">${hasBA?format(q.bid):'ناموجود'}</b></div><div><small>Ask / خرید</small><b dir="ltr">${hasBA?format(q.ask):'ناموجود'}</b></div><div><small>اسپرد قیمت</small><b dir="ltr">${spread}</b></div></div>
   <div class="mw-spark-area">${svg||'<span>پس از چند نوبت دریافت، تغییرات کوتاه‌مدت همین جلسه نمایش داده می‌شود.</span>'}<small>نمودار فقط از قیمت‌های دریافت‌شده در این جلسه ساخته می‌شود؛ کندل تاریخی یا تغییر ۲۴ساعته نیست.</small></div>
   <div class="mw-meta"><span>منبع: <b>${source}</b></span><span>دریافت در مرورگر: <b>${q?faTime(q.receivedAt):'—'}</b></span><span>زمان تیک منبع: <b>${q?.marketTime?faTime(q.marketTime):'اعلام نشده'}</b></span></div>
   ${err?`<div class="mw-inline-error" role="status">آخرین خطا: ${esc(err)}</div>`:''}`;
 }
 function render(){
  selection();
  return `<section id="mw-root" class="mw-root" aria-label="رصد قیمت بازار">
    <div class="mw-toolbar"><div class="mw-tabs" role="group" aria-label="انتخاب بازار"><button type="button" data-mw-market="crypto" aria-pressed="${state.market==='crypto'}" class="${state.market==='crypto'?'active':''}">کریپتو</button><button type="button" data-mw-market="forex" aria-pressed="${state.market==='forex'}" class="${state.market==='forex'?'active':''}">فارکس</button></div><div class="mw-controls"><label class="mw-search-wrap"><span>جستجوی نماد</span><input id="mw-search" type="search" value="${esc(state.search)}" placeholder="${state.market==='crypto'?'BTCUSDT':'EURUSD'}" autocomplete="off" dir="ltr"></label><button class="btn mw-refresh" type="button" data-mw-refresh>⟳ دریافت قیمت</button></div></div>
    <div class="mw-options">
      <div id="mw-kind-wrap" class="mw-kind" ${state.market==='forex'?'hidden':''}><button data-mw-kind="spot" type="button" aria-pressed="${state.kind==='spot'}" class="${state.kind==='spot'?'active':''}">اسپات</button><button data-mw-kind="linear" type="button" aria-pressed="${state.kind==='linear'}" class="${state.kind==='linear'?'active':''}">فیوچرز USDT</button></div>
      <div id="mw-fx-source" class="mw-fx-source" ${state.market!=='forex'?'hidden':''}><label>منبع فارکس <select id="mw-source"><option value="auto" ${state.source==='auto'?'selected':''}>عمومی (Kraken / Gold API)</option><option value="twelvedata" ${state.source==='twelvedata'?'selected':''}>Twelve Data با کلید شخصی</option></select></label><label id="mw-api-wrap" ${state.source!=='twelvedata'?'hidden':''}>کلید API <input id="mw-api" type="password" autocomplete="off" placeholder="Twelve Data API Key" value="${esc(state.apiKey)}"></label></div>
      <span class="mw-poll-info" id="mw-live-status" role="status" aria-live="polite">به‌روزرسانی خودکار هنگام بازبودن صفحه</span>
    </div>
    <div class="mw-layout"><div class="mw-list"><div class="mw-section-head"><h2 id="mw-list-title">${state.market==='crypto'?'نمادهای کریپتو':'جفت‌ارزها و فلزات فارکس'}</h2><span>${filteredSymbols().length} نماد</span></div><div class="mw-grid" id="mw-grid">${cardsHTML()}</div></div><section class="mw-focus" aria-live="off" id="mw-focus">${overviewHTML()}</section></div>
    <div class="mw-footnote">اگر نمادت در فهرست نیست، کد کامل آن را جست‌وجو کن و به رصد اضافه کن. در حالت Twelve Data درخواست‌ها برای احترام به محدودیت کلید شخصی با فاصله بیشتر انجام می‌شوند. قیمت‌ها از سرویس‌های عمومی همان موتور محاسبه‌گر گرفته می‌شوند، نه حساب معاملاتی شما. قیمت اجرایی TrueTrade، بروکرهای MT5 و پراپ‌فرم‌ها ممکن است متفاوت باشد. زمان دریافت با زمان آخرین معامله بازار یکسان نیست؛ قطع اتصال و قیمت قدیمی به‌صورت جدا نمایش داده می‌شوند.</div>
  </section>`;
 }
 function repaint(){
  if(!active||!byId('mw-root'))return;
  const grid=byId('mw-grid'),focus=byId('mw-focus'),status=byId('mw-live-status');
  if(grid)grid.innerHTML=cardsHTML();if(focus)focus.innerHTML=overviewHTML();
  if(status){const count=marketCatalog(state.market).filter(s=>fresh(latest(s))&&!errorFor(s)).length;status.textContent=(busy?'● در حال دریافت قیمت…':`● ${count} نماد با دریافت اخیر`)+` · بازبینی هر ${currentInterval()/1000} ثانیه`+(state.updated?' · '+faTime(state.updated):'');}
 }
 function currentInterval(){return state.market==='forex'&&state.source==='twelvedata'?300000:INTERVAL[state.market];}
 function setTimer(){if(timer)clearInterval(timer);timer=setInterval(()=>{if(active&&!document.hidden)refresh()},currentInterval());}
 function stopRequests(){generation++;if(batchController)batchController.abort();batchController=null;busy=false;}
 function pause(){active=false;if(timer){clearInterval(timer);timer=null;}stopRequests();}
 function mount(){pause();active=true;selection();subscribe();repaint();setTimer();refresh();}
 function switchMarket(market){if(!Object.hasOwn(CATALOG,market)||state.market===market)return;pause();state.market=market;state.search='';state.selected=CATALOG[market][0][0];state.updated=0;const section=byId('mw-root');if(section){section.outerHTML=render();mount();}}
 function switchKind(kind){if(state.market!=='crypto'||!['spot','linear'].includes(kind)||state.kind===kind)return;pause();state.kind=kind;state.updated=0;const section=byId('mw-root');if(section){section.outerHTML=render();mount();}}
 function setSource(source){if(state.market!=='forex'||!['auto','twelvedata'].includes(source))return;pause();state.source=source;for(const symbol of marketCatalog('forex')){state.quotes.delete(key('forex','spot',symbol));state.errors.delete(key('forex','spot',symbol));state.observations.delete(key('forex','spot',symbol));}const section=byId('mw-root');if(section){section.outerHTML=render();mount();}}
 function addObservation(k,q){if(!Number.isFinite(q.last)||q.last<=0)return;const arr=state.observations.get(k)||[];if(!arr.length||arr[arr.length-1].time!==q.receivedAt){arr.push({value:q.last,time:q.receivedAt});if(arr.length>35)arr.shift();}state.observations.set(k,arr);}
 async function refresh(){
  if(!active||document.hidden||busy||!root.QabbileMarketQuotes)return;
  if(state.market==='forex'&&state.source==='twelvedata'&&!state.apiKey.trim()){
    const notice='برای نمایش این منبع، کلید Twelve Data را وارد کن.';
    for(const s of marketCatalog('forex'))state.errors.set(key('forex','spot',s),notice);
    repaint();return;
  }
  busy=true;const thisGen=++generation;const market=state.market,kind=state.kind,source=state.source,apiKey=state.apiKey;
  const symbolsToFetch=[...new Set([state.selected,...filteredSymbols().map(x=>x[0]),...marketCatalog(market)])].slice(0,market==='crypto'?MAX_CRYPTO:MAX_FOREX);
  batchController=new AbortController();const signal=batchController.signal;
  const items=symbolsToFetch.slice();let cursor=0;
  repaint();
  const throttled=market==='forex'&&source==='twelvedata';
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function worker(){
   while(cursor<items.length&&!signal.aborted&&generation===thisGen&&active){const symbol=items[cursor++];const current=key(market,kind,symbol);
    const ctrl=new AbortController();const abort=()=>ctrl.abort();signal.addEventListener('abort',abort,{once:true});const timeout=setTimeout(()=>ctrl.abort(),8500);
    try{
     const q=await root.QabbileMarketQuotes.fetchQuote({market,kind,symbol,source,apiKey,venue:market==='crypto'?'binance':'reference',signal:ctrl.signal});
     if(signal.aborted||generation!==thisGen||!active)return;
     // A quote from a public venue is never an MT5 broker quote.
     if(market==='forex') {q.venueExact=false;q.source=q.source==='Kraken Spot'?'Kraken FX reference':q.source;}
     state.quotes.set(current,q);state.errors.delete(current);addObservation(current,q);
    }catch(err){if(!signal.aborted&&generation===thisGen&&active){state.errors.set(current,err.name==='AbortError'?'اتصال یا دریافت قیمت بیش از حد طول کشید.':String(err.message||'قیمت دریافت نشد').slice(0,160));}}
    finally{clearTimeout(timeout);signal.removeEventListener('abort',abort);if(generation===thisGen&&active)repaint();}
    if(throttled&&cursor<items.length&&!signal.aborted)await delay(9000); // Keep personal-key usage below common free-tier burst limits.
   }
  }
  try{await Promise.all((throttled?[1]:[1,2,3]).map(()=>worker()));}
  finally{if(generation===thisGen){busy=false;batchController=null;state.updated=Date.now();repaint();}}
 }
 function subscribe(){if(subscribed)return;subscribed=true;
  document.addEventListener('click',e=>{
   const btn=e.target.closest?.('[data-mw-market],[data-mw-kind],[data-mw-symbol],[data-mw-add],[data-mw-refresh]');if(!btn||!byId('mw-root')||!btn.closest('#mw-root'))return;
   if(btn.dataset.mwMarket){switchMarket(btn.dataset.mwMarket);return;}
   if(btn.dataset.mwKind){switchKind(btn.dataset.mwKind);return;}
   if(btn.dataset.mwSymbol){state.selected=btn.dataset.mwSymbol;repaint();if(!latest(state.selected)){stopRequests();refresh();}return;}
   if(btn.dataset.mwAdd){const symbol=btn.dataset.mwAdd;if(marketCatalog(state.market).includes(symbol)||state.custom[state.market].length>=15)return;state.custom[state.market].push([symbol,symbol,symbol]);state.selected=symbol;state.search=symbol;const field=byId('mw-search');if(field)field.value=symbol;stopRequests();repaint();refresh();return;}
   if(btn.hasAttribute('data-mw-refresh')){if(!busy)refresh();return;}
  });
  document.addEventListener('input',e=>{
   if(e.target.id==='mw-search'&&byId('mw-root')){
    state.search=String(e.target.value||'').slice(0,80);
    const grid=byId('mw-grid');if(grid)grid.innerHTML=cardsHTML();
    const title=byId('mw-list-title');if(title?.nextElementSibling)title.nextElementSibling.textContent=filteredSymbols().length+' نماد';
   }else if(e.target.id==='mw-api')state.apiKey=String(e.target.value||'').slice(0,160);
  });
  document.addEventListener('change',e=>{if(e.target.id==='mw-source')setSource(e.target.value);if(e.target.id==='mw-api'&&state.source==='twelvedata')refresh();});
  document.addEventListener('visibilitychange',()=>{if(!active)return;if(document.hidden){stopRequests();}else refresh();});
 }
 root.QabbileMarketWatch=Object.freeze({render,mount,pause,refresh,filteredSymbols,marketCatalog,getState:()=>({market:state.market,kind:state.kind,selected:state.selected})});
})(typeof window!=='undefined'?window:globalThis);
