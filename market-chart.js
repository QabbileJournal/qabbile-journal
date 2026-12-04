/* QABBILE Market Chart 6.0
 * Genuine OHLC candles only. No fabricated/interpolated historical bars.
 * Self-contained Canvas engine, source labels and staleness warnings.
 * Chart candles and separate market-watch quotes can have different venues/timestamps.
 */
(function(root){
 'use strict';
 const INTERVALS=['1m','5m','15m','1h','4h','1d'];
 const KRAKEN_INTERVAL={'1m':1,'5m':5,'15m':15,'1h':60,'4h':240,'1d':1440};
 const TWELVE_INTERVAL={'1m':'1min','5m':'5min','15m':'15min','1h':'1h','4h':'4h','1d':'1day'};
 const S_MS={'1m':60000,'5m':300000,'15m':900000,'1h':3600000,'4h':14400000,'1d':86400000};
 const positive=n=>Number.isFinite(Number(n))&&Number(n)>0;
 function format(n){if(!Number.isFinite(n))return '—';const a=Math.abs(n);return n.toLocaleString('en-US',{maximumFractionDigits:a>=1000?2:a>=10?3:a>=1?5:a>=.01?6:8});}
 function validateBars(bars){
  if(!Array.isArray(bars))throw Error('پاسخ نمودار نامعتبر است.');
  const map=new Map();
  for(const p of bars){const t=Number(p.time),o=Number(p.open),h=Number(p.high),l=Number(p.low),c=Number(p.close),v=Number(p.volume||0);
   if(!Number.isSafeInteger(t)||t<1000000000||![o,h,l,c].every(positive)||h<Math.max(o,c,l)||l>Math.min(o,c,h)||!Number.isFinite(v)||v<0)continue;
   map.set(t,{time:t,open:o,high:h,low:l,close:c,volume:v});
  }
  const cleaned=[...map.values()].sort((a,b)=>a.time-b.time);
  if(cleaned.length<5)throw Error('منبع داده کندلی کافی برای نمودار برنگرداند.');
  return cleaned.slice(-500);
 }
 function parseBinance(rows){if(!Array.isArray(rows))throw Error('پاسخ کندل Binance نامعتبر است.');return validateBars(rows.map(r=>({time:Math.floor(Number(r[0])/1000),open:r[1],high:r[2],low:r[3],close:r[4],volume:r[5]})));}
 function parseKraken(raw){if(!raw||!Array.isArray(raw.error)||raw.error.length||!raw.result)throw Error((raw?.error||[]).join('، ')||'کندل این نماد در Kraken در دسترس نیست.');const k=Object.keys(raw.result).find(x=>x!=='last');if(!k||!Array.isArray(raw.result[k]))throw Error('داده کندلی Kraken موجود نیست.');return validateBars(raw.result[k].map(r=>({time:Number(r[0]),open:r[1],high:r[2],low:r[3],close:r[4],volume:r[6]})));}
 function utcDateTime(s){ // Twelve Data with timezone=UTC returns a date/time string without an offset.
  const v=String(s||'').trim();if(!/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}:\d{2})?$/.test(v))return NaN;
  return Date.parse(v.replace(' ','T')+(v.includes(' ')?'Z':'T00:00:00Z'))/1000;
 }
 function parseTwelve(raw){if(raw?.status==='error'||raw?.code)throw Error(raw.message||'خطا در Twelve Data');if(!Array.isArray(raw?.values))throw Error('سرویس Twelve Data کندل قابل استفاده برنگرداند.');return validateBars(raw.values.map(r=>({time:utcDateTime(r.datetime),open:r.open,high:r.high,low:r.low,close:r.close,volume:r.volume||0})));}
 async function getJSON(url,signal){const response=await fetch(url,{cache:'no-store',credentials:'omit',signal,headers:{Accept:'application/json'},referrerPolicy:'no-referrer'});if(!response.ok)throw Error('سرویس نمودار پاسخ نداد ('+response.status+').');return response.json();}
 async function fetchCandles({market,kind,symbol,source,apiKey,interval,signal}){
  if(!INTERVALS.includes(interval))throw Error('بازه زمانی پشتیبانی نمی‌شود.');
  const s=String(symbol||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(market==='crypto'){
   if(!/^[A-Z0-9]{5,24}$/.test(s))throw Error('نماد کریپتو نامعتبر است.');
   const base=kind==='linear'?'https://fapi.binance.com/fapi/v1/klines':'https://data-api.binance.vision/api/v3/klines';
   const url=base+'?symbol='+encodeURIComponent(s)+'&interval='+encodeURIComponent(interval)+'&limit=260';
   return {bars:parseBinance(await getJSON(url,signal)),source:kind==='linear'?'Binance USDⓈ-M Futures':'Binance Spot',volume:true};
  }
  if(market!=='forex'||!/^[A-Z]{6}$/.test(s))throw Error('جفت‌ارز فارکس نامعتبر است.');
  if(source==='twelvedata'){
   if(!String(apiKey||'').trim())throw Error('برای نمودار فارکس با Twelve Data کلید API لازم است.');
   const sym=s.slice(0,3)+'/'+s.slice(3);
   const url='https://api.twelvedata.com/time_series?'+new URLSearchParams({symbol:sym,interval:TWELVE_INTERVAL[interval],outputsize:'200',timezone:'UTC',format:'JSON',apikey:String(apiKey).trim()}).toString();
   return {bars:parseTwelve(await getJSON(url,signal)),source:'Twelve Data Forex · Composite',volume:false};
  }
  // Kraken is a spot FX reference only; metals are not FX pairs on Kraken.
  if(['XAU','XAG'].includes(s.slice(0,3)))throw Error('نمودار کندلی طلا و نقره از منبع عمومی فعلی قابل‌تأیید نیست؛ منبع Twelve Data را انتخاب و کلید خود را وارد کن.');
  const url='https://api.kraken.com/0/public/OHLC?pair='+encodeURIComponent(s)+'&interval='+KRAKEN_INTERVAL[interval];
  return {bars:parseKraken(await getJSON(url,signal)),source:'Kraken Spot FX Reference',volume:true};
 }
 function movingAverage(data,period){const out=[],multiplier=2/(period+1);let sum=0,ema=NaN;for(let i=0;i<data.length;i++){if(i<period){sum+=data[i].close;if(i===period-1)ema=sum/period;out.push(i===period-1?ema:null);continue}ema=(data[i].close-ema)*multiplier+ema;out.push(ema)}return out}
 function canvasStyle(){const style=getComputedStyle(document.documentElement);return {background:style.getPropertyValue('--panel2').trim()||'#121b29',text:style.getPropertyValue('--text').trim()||'#dce6f1',muted:style.getPropertyValue('--muted').trim()||'#8995a8',border:style.getPropertyValue('--line').trim()||'#2e3747'};}
 class CandleCanvas {
  constructor(target){this.target=target;this.canvas=document.createElement('canvas');this.canvas.className='mw-chart-canvas';this.canvas.setAttribute('role','img');this.canvas.setAttribute('aria-label','نمودار شمعی قابل بزرگنمایی و حرکت');this.canvas.tabIndex=0;target.appendChild(this.canvas);this.ctx=this.canvas.getContext('2d');this.data=[];this.interval='15m';this.count=64;this.shift=0;this.pointer=null;this.drag=null;this.ema=true;this.vol=true;this.highlight=-1;this._onResize=()=>this.draw();this.ro=typeof ResizeObserver==='function'?new ResizeObserver(this._onResize):null;if(this.ro)this.ro.observe(target);else window.addEventListener('resize',this._onResize);
   this.onWheel=e=>{if(!this.data.length)return;e.preventDefault();this.count=Math.max(18,Math.min(220,Math.round(this.count*(e.deltaY>0?1.12:.88))));this.shift=Math.min(Math.max(0,this.shift),Math.max(0,this.data.length-this.count));this.draw()};
   this.onDown=e=>{if(!this.data.length)return;e.preventDefault();this.canvas.setPointerCapture?.(e.pointerId);this.drag={x:e.clientX,shift:this.shift};this.draw()};
   this.onMove=e=>{const box=this.canvas.getBoundingClientRect();this.pointer={x:e.clientX-box.left,y:e.clientY-box.top};if(this.drag){const step=Math.max(3,(box.width-78)/Math.min(this.count,this.data.length));this.shift=Math.max(0,Math.min(Math.max(0,this.data.length-12),Math.round(this.drag.shift+(e.clientX-this.drag.x)/step)))}this.draw()};
   this.onUp=()=>{this.drag=null};this.onOut=()=>{this.pointer=null;this.drag=null;this.draw()};this.onDouble=()=>{this.shift=0;this.count=64;this.draw()};
   this.onKey=e=>{if(!this.data.length)return;if(['ArrowLeft','ArrowRight','+','-','=','Home'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')this.shift=Math.min(this.data.length-12,this.shift+3);else if(e.key==='ArrowRight')this.shift=Math.max(0,this.shift-3);else if(e.key==='Home')this.shift=0;else this.count=Math.max(18,Math.min(220,Math.round(this.count*(e.key==='-'?1.15:.85))));this.draw()}};
   for(const [evt,handler,opts] of [['wheel',this.onWheel,{passive:false}],['pointerdown',this.onDown],['pointermove',this.onMove],['pointerup',this.onUp],['pointercancel',this.onUp],['pointerleave',this.onOut],['dblclick',this.onDouble],['keydown',this.onKey]])this.canvas.addEventListener(evt,handler,opts);
  }
  setBars(data,interval){this.data=data||[];this.interval=interval;this.shift=0;this.highlight=-1;this.draw()}
  toggles({ema,vol}={}){if(ema!==undefined)this.ema=!!ema;if(vol!==undefined)this.vol=!!vol;this.draw()}
  draw(){const canvas=this.canvas,box=this.target.getBoundingClientRect();if(!box.width||!this.ctx)return;const dpr=Math.min(window.devicePixelRatio||1,2.25),w=Math.max(240,Math.round(box.width)),h=Math.max(240,Math.round(box.height));const rw=Math.round(w*dpr),rh=Math.round(h*dpr);if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;canvas.style.width=w+'px';canvas.style.height=h+'px'}const ctx=this.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const css=canvasStyle();ctx.fillStyle=css.background;ctx.fillRect(0,0,w,h);const axis=74,left=12,top=18,bottom=28,volHeight=this.vol?Math.max(52,Math.round(h*.21)):0,priceBottom=h-bottom-volHeight-12,plotW=w-axis-left,plotH=priceBottom-top;const data=this.data;if(!data.length){ctx.fillStyle=css.muted;ctx.textAlign='center';ctx.font='13px Tahoma';ctx.fillText('داده معتبر کندلی دریافت نشده است',w/2,h/2);return}
    const n=Math.min(this.count,data.length);this.shift=Math.min(Math.max(0,this.shift),Math.max(0,data.length-n));const end=data.length-this.shift,start=Math.max(0,end-n),view=data.slice(start,end),cw=plotW/view.length;
    let min=Math.min(...view.map(x=>x.low)),max=Math.max(...view.map(x=>x.high));let pad=Math.max((max-min)*.09,max*.00005);min-=pad;max+=pad;const y=p=>top+(max-p)/(max-min)*plotH;const x=i=>left+cw*(i+.5);
    ctx.strokeStyle=css.border;ctx.globalAlpha=.5;ctx.lineWidth=1;ctx.font='11px Segoe UI, sans-serif';ctx.textBaseline='middle';ctx.textAlign='left';for(let i=0;i<=5;i++){const p=max-(max-min)*i/5,yy=y(p);ctx.beginPath();ctx.moveTo(left,yy+.5);ctx.lineTo(w-axis,yy+.5);ctx.stroke();ctx.fillStyle=css.muted;ctx.globalAlpha=.85;ctx.fillText(format(p),w-axis+7,yy)}ctx.globalAlpha=1;
    const width=Math.max(1,Math.min(17,cw*.65));const maxVol=Math.max(...view.map(v=>v.volume),1);
    for(let i=0;i<view.length;i++){const bar=view[i],xx=x(i),up=bar.close>=bar.open,color=up?'#20ba95':'#f16c79';ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=Math.max(1,Math.min(2,cw*.16));ctx.beginPath();ctx.moveTo(xx,Math.round(y(bar.high)));ctx.lineTo(xx,Math.round(y(bar.low)));ctx.stroke();const a=y(Math.max(bar.open,bar.close)),b=y(Math.min(bar.open,bar.close));ctx.fillRect(xx-width/2,Math.round(a),Math.max(1,width),Math.max(1,Math.round(b-a)));
      if(this.vol){ctx.globalAlpha=.53;const vH=(bar.volume/maxVol)*(volHeight-12);ctx.fillRect(xx-width/2,h-bottom-vH,width,vH);ctx.globalAlpha=1}
    }
    if(this.ema){for(const [period,color] of [[9,'#e4b464'],[21,'#7896f6']]){const avg=movingAverage(data,period);ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.beginPath();let started=false;for(let i=0;i<view.length;i++){let p=avg[start+i];if(p===null||p<min||p>max){started=false;continue}if(!started){ctx.moveTo(x(i),y(p));started=true}else ctx.lineTo(x(i),y(p))}ctx.stroke()}}
    ctx.font='10px Segoe UI, sans-serif';ctx.textAlign='center';ctx.fillStyle=css.muted;const step=Math.max(1,Math.floor(view.length/(plotW<310?2:5)));for(let i=0;i<view.length;i+=step){const dt=new Date(view[i].time*1000);let label=this.interval==='1d'?dt.toLocaleDateString('en-GB',{month:'short',day:'numeric',timeZone:'UTC'}):dt.toLocaleDateString('en-GB',{month:'short',day:'numeric',timeZone:'UTC'})+' '+dt.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'UTC'});ctx.fillText(plotW<310?label.replace(/^[A-Za-z]+ /,''):label,x(i),h-bottom+13)}
    const last=view[view.length-1],lastY=y(last.close);if(lastY>=top&&lastY<=priceBottom){const color=last.close>=last.open?'#20ba95':'#f16c79';ctx.strokeStyle=color;ctx.globalAlpha=.65;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(left,lastY);ctx.lineTo(w-axis,lastY);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;ctx.fillStyle=color;ctx.fillRect(w-axis,lastY-11,axis,22);ctx.fillStyle='#061322';ctx.font='bold 11px Segoe UI, sans-serif';ctx.textAlign='center';ctx.fillText(format(last.close),w-axis/2,lastY)}
    if(this.pointer){const px=this.pointer.x,py=this.pointer.y;if(px>=left&&px<=w-axis&&py>=top&&py<=h-bottom){ctx.setLineDash([3,5]);ctx.strokeStyle=css.muted;ctx.lineWidth=1;ctx.globalAlpha=.8;ctx.beginPath();ctx.moveTo(px,top);ctx.lineTo(px,h-bottom);if(py<priceBottom){ctx.moveTo(left,py);ctx.lineTo(w-axis,py)}ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;const i=Math.max(0,Math.min(view.length-1,Math.floor((px-left)/cw)));const b=view[i];const label='O '+format(b.open)+'   H '+format(b.high)+'   L '+format(b.low)+'   C '+format(b.close);ctx.font='bold 11px Segoe UI, sans-serif';ctx.textAlign='left';let tw=ctx.measureText(label).width+16;ctx.fillStyle='rgba(8,18,30,.89)';ctx.fillRect(left+3,top+3,Math.min(tw,w-axis-left-6),24);ctx.fillStyle=css.text;ctx.fillText(label,left+11,top+16);}}
  }
  destroy(){this.ro?.disconnect();if(!this.ro)window.removeEventListener('resize',this._onResize);for(const [evt,fn] of [['wheel',this.onWheel],['pointerdown',this.onDown],['pointermove',this.onMove],['pointerup',this.onUp],['pointercancel',this.onUp],['pointerleave',this.onOut],['dblclick',this.onDouble],['keydown',this.onKey]])this.canvas.removeEventListener(evt,fn);this.canvas.remove()}
 }
 let instance=null,active=false,seq=0,controller=null,timer=null,options=null,tf='15m',lastRecord=null,prefs={ema:true,vol:true};
 const el=id=>document.getElementById(id);
 function stop(){active=false;seq++;if(controller){controller.abort();controller=null}clearInterval(timer);timer=null;if(instance){instance.destroy();instance=null}lastRecord=null;const panel=el('mw-chart-panel');panel?.classList.remove('is-expanded');document.body.classList.remove('mw-chart-expanding')}
 function setStatus(s,msg){const status=el('mw-chart-status');if(status){status.dataset.state=s;status.textContent=msg}const empty=el('mw-chart-empty');if(empty){empty.hidden=s==='ok'||s==='stale'||(s==='loading'&&!!lastRecord?.bars?.length);empty.textContent=msg}const head=el('mw-chart-source');if(head){head.textContent=lastRecord?.source||'—'}}
 function candlesAge(bars,interval){const last=bars[bars.length-1];return Date.now()-(last.time*1000+S_MS[interval])}
 async function load(){if(!active||!options||document.hidden)return;let current=++seq;controller?.abort();controller=new AbortController();const timeout=setTimeout(()=>controller?.abort(),13000);const cfg={...options,interval:tf,signal:controller.signal};setStatus('loading','در حال دریافت کندل‌های واقعی '+tf+'…');try{
  const result=await fetchCandles(cfg);if(!active||current!==seq)return;
  lastRecord={...result,interval:tf,symbol:cfg.symbol,market:cfg.market,receivedAt:Date.now()};instance?.setBars(result.bars,tf);instance?.toggles({ema:prefs.ema,vol:prefs.vol&&result.volume});const volBtn=el('mw-chart-panel')?.querySelector('[data-mw-chart-action="vol"]');if(volBtn){volBtn.disabled=!result.volume;volBtn.title=result.volume?'نمایش حجم معاملات':'این منبع حجم معاملات ارائه نمی‌کند';volBtn.classList.toggle('active',prefs.vol&&result.volume)}
  const age=candlesAge(result.bars,tf),stale=age>Math.max(2*S_MS[tf],180000);const last=result.bars[result.bars.length-1];const line=el('mw-chart-ohlc');if(line)line.textContent='O '+format(last.open)+'  H '+format(last.high)+'  L '+format(last.low)+'  C '+format(last.close);
  setStatus(stale?'stale':'ok',stale?'آخرین کندل قدیمی است؛ وضعیت بازار یا اتصال را بررسی کن.':'کندل واقعی · '+new Date(last.time*1000).toLocaleString('fa-IR',{hour:'2-digit',minute:'2-digit',month:'short',day:'numeric'}));
 }catch(error){if(!active||current!==seq)return;const msg=error?.name==='AbortError'?'دریافت کندل بیش از حد طول کشید.':String(error?.message||'داده کندلی در دسترس نیست.');setStatus('error',msg);if(instance){instance.setBars([],tf);}const line=el('mw-chart-ohlc');if(line)line.textContent='OHLC —';lastRecord=null}
 finally{clearTimeout(timeout);if(current===seq)controller=null}
 }
 function attachEvents(host){host.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;
  if(btn.dataset.mwTf&&INTERVALS.includes(btn.dataset.mwTf)&&tf!==btn.dataset.mwTf){tf=btn.dataset.mwTf;host.querySelectorAll('[data-mw-tf]').forEach(x=>{x.classList.toggle('active',x.dataset.mwTf===tf);x.setAttribute('aria-pressed',String(x.dataset.mwTf===tf))});load();}
  if(btn.dataset.mwChartAction==='refresh')load();if(btn.dataset.mwChartAction==='expand'){const panel=el('mw-chart-panel');if(panel){const next=panel.classList.toggle('is-expanded');document.body.classList.toggle('mw-chart-expanding',next);btn.textContent=next?'کوچک‌کردن':'تمام‌صفحه';instance?.draw()}}if(btn.dataset.mwChartAction==='reset'){instance?.onDouble?.()}
  if(btn.dataset.mwChartAction==='ema'){prefs.ema=!prefs.ema;btn.setAttribute('aria-pressed',String(prefs.ema));btn.classList.toggle('active',prefs.ema);instance?.toggles(prefs)}
  if(btn.dataset.mwChartAction==='vol'&&!btn.disabled){prefs.vol=!prefs.vol;btn.setAttribute('aria-pressed',String(prefs.vol));btn.classList.toggle('active',prefs.vol);instance?.toggles(prefs)}
 })}
 function mount(host,cfg){stop();if(!host)return;active=true;options={...cfg};tf=INTERVALS.includes(tf)?tf:'15m';host.innerHTML=`<div class="mw-chart-top"><div><b>نمودار کندلی</b><span id="mw-chart-source">—</span></div><div class="mw-chart-switch" role="group" aria-label="تایم‌فریم">${INTERVALS.map(x=>`<button type="button" class="${x===tf?'active':''}" data-mw-tf="${x}" aria-pressed="${x===tf}">${x.toUpperCase()}</button>`).join('')}</div></div><div class="mw-chart-tools"><span id="mw-chart-ohlc" dir="ltr">OHLC —</span><div><button type="button" class="${prefs.ema?'active':''}" data-mw-chart-action="ema" aria-pressed="${prefs.ema}">EMA 9/21</button><button type="button" class="${prefs.vol?'active':''}" data-mw-chart-action="vol" aria-pressed="${prefs.vol}">حجم</button><button type="button" data-mw-chart-action="reset" title="بازگشت زوم">↺</button><button type="button" data-mw-chart-action="expand" title="نمایش تمام صفحه">تمام‌صفحه</button><button type="button" data-mw-chart-action="refresh" title="به‌روزرسانی نمودار">⟳</button></div></div><div class="mw-chart-frame"><div class="mw-chart-viewport" id="mw-chart-viewport"></div><div class="mw-chart-empty" id="mw-chart-empty" role="status">در حال دریافت نمودار...</div></div><div class="mw-chart-footer"><span id="mw-chart-status" data-state="loading">دریافت کندل واقعی...</span><span>کشیدن: جابه‌جایی · اسکرول: زوم · UTC</span></div><p class="mw-chart-note">کندل‌ها از منبع اعلام‌شده نمودار دریافت می‌شوند؛ ممکن است منبع آن با قیمت تابلو یا قیمت اجرای بروکر متفاوت باشد. کندل ناقص آخر نیز ممکن است تغییر کند.</p>`;instance=new CandleCanvas(el('mw-chart-viewport'));instance.toggles(prefs);attachEvents(host);load();timer=setInterval(()=>{if(active&&!document.hidden)load()},cfg.market==='forex'&&cfg.source==='twelvedata'?300000:cfg.market==='forex'?60000:30000)}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const panel=el('mw-chart-panel');if(panel?.classList.contains('is-expanded')){panel.classList.remove('is-expanded');document.body.classList.remove('mw-chart-expanding');const button=panel.querySelector('[data-mw-chart-action="expand"]');if(button)button.textContent='تمام‌صفحه';instance?.draw()}}});
 function refreshConfig(cfg){const next=JSON.stringify({...cfg,apiKey:cfg.apiKey||''});const prev=options?JSON.stringify({...options,apiKey:options.apiKey||''}):null;if(next===prev)return;if(el('mw-chart-panel'))mount(el('mw-chart-panel'),cfg)}
 function publicState(){return {active,interval:tf,selected:options?.symbol,bars:lastRecord?.bars?.length||0,source:lastRecord?.source||'',lastDate:lastRecord?.bars?.at(-1)?.time||null}}
 root.QabbileMarketChart=Object.freeze({mount,stop,load,refreshConfig,publicState,parseBinance,parseKraken,parseTwelve,validateBars,fetchCandles});
})(typeof window!=='undefined'?window:globalThis);
