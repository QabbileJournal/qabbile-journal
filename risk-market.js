/* QABBILE / Risk Market Bridge 3.0 — publicly documented market references.
   Quotes are not broker-executable unless the exact venue supplies them.
   No trading or private-account API calls. Do not silently simulate prices. */
(function(root){
 'use strict';
 const clean = s => String(s||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
 const positive = n => Number.isFinite(Number(n)) && Number(n)>0;
 function number(x){let n=Number(x);return Number.isFinite(n)?n:NaN;}
 function validateQuote(q){
   if(!positive(q.last))throw Error('منبع قیمت معتبر برنگرداند.');
   if(q.bid!=null && (!positive(q.bid)||!positive(q.ask)||q.bid>q.ask))throw Error('قیمت‌های خرید/فروش معتبر نیستند.');
   if(q.marketTime!=null && (!Number.isFinite(q.marketTime)||q.marketTime>Date.now()+60000))throw Error('زمان داده بازار نامعتبر است.');
   return q;
 }
 async function json(url,signal){
   const controller=signal?null:new AbortController();const s=signal||controller.signal;
   const timer=controller?setTimeout(()=>controller.abort(),9000):null;
   try{
     const r=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store',signal:s,credentials:'omit',referrerPolicy:'no-referrer'});
     if(!r.ok)throw Error(`خطا از سرویس قیمت (${r.status})`);
     const x=await r.json();if(x?.code && x?.msg)throw Error(x.msg);
     return x;
   }catch(e){if(e.name==='AbortError')throw Error('دریافت قیمت بیش از حد طول کشید.');throw e}
   finally{if(timer)clearTimeout(timer)}
 }
 function parseKraken(data,symbol,receivedAt=Date.now()){
   if(!Array.isArray(data?.error)||data.error.length || !data.result)throw Error(data?.error?.join('، ')||'نماد در Kraken پشتیبانی نشد.');
   const v=Object.values(data.result)[0];if(!v)throw Error('نماد در Kraken پیدا نشد.');
   return validateQuote({symbol:clean(symbol),bid:number(v.b?.[0]),ask:number(v.a?.[0]),last:number(v.c?.[0]),receivedAt,marketTime:null,source:'Kraken Spot',kind:'spot',venueExact:false,indicative:false});
 }
 function parseBinance(data,symbol,kind,receivedAt=Date.now()){
   if(!data || clean(data.symbol)!==clean(symbol))throw Error('پاسخ قیمت با نماد انتخاب‌شده مطابقت ندارد.');
   const bid=number(data.bidPrice),ask=number(data.askPrice);
   return validateQuote({symbol:clean(symbol),bid,ask,last:(bid+ask)/2,receivedAt,marketTime:positive(data.time)?Number(data.time):null,source:kind==='spot'?'Binance Spot':'Binance USDⓈ-M Futures',kind,venueExact:true,indicative:false});
 }
 function parseGold(data,symbol,receivedAt=Date.now()){
   const wanted=clean(symbol)==='XAGUSD'?'XAG':'XAU';
   if(clean(data?.symbol)!==wanted || String(data?.currency||'USD').toUpperCase()!=='USD')throw Error('منبع فلز، نماد یا ارز قیمت‌گذاری درخواستی را برنگرداند.');
   const dt=Date.parse(data.updatedAt||data.updated_at||'');
   return validateQuote({symbol:clean(symbol),bid:null,ask:null,last:number(data.price),receivedAt,marketTime:Number.isFinite(dt)?dt:null,source:'Gold-API · spot reference',kind:'spot',venueExact:false,indicative:true});
 }
 function parseTwelve(data,symbol,receivedAt=Date.now()){
   if(data?.status==='error'||data?.code)throw Error(data.message||'خطا در Twelve Data');
   const last=number(data.close??data.price);let bid=number(data.bid),ask=number(data.ask);
   if(!positive(bid)||!positive(ask)||bid>ask){bid=null;ask=null}
   let marketTime=positive(data.timestamp)?Number(data.timestamp)*1000:Date.parse(data.datetime||'');
   if(!Number.isFinite(marketTime))marketTime=null;
   return validateQuote({symbol:clean(symbol),bid,ask,last,receivedAt,marketTime,source:'Twelve Data Forex · composite',kind:'forex',venueExact:false,indicative:bid===null,marketOpen:data.is_market_open});
 }
 function isFresh(q,now=Date.now()){
   if(!q||!positive(q.receivedAt)||now-q.receivedAt>60000)return false;
   if(q.marketOpen===false)return false;
   if(q.marketTime!=null && (q.marketTime>now+45000||now-q.marketTime>(q.symbol?.startsWith('XA')?300000:180000)))return false;
   return true;
 }
 async function fetchQuote({market='forex',venue='truetrade',kind='spot',source='auto',symbol='',apiKey='',signal}={}){
   const s=clean(symbol);if(!/^[A-Z0-9]{6,22}$/.test(s))throw Error('نماد معتبر انتخاب کن.');
   const receivedAt=()=>Date.now();
   if(market==='forex'){
     if(source==='twelvedata'){
       if(!String(apiKey).trim())throw Error('برای اتصال Twelve Data باید کلید API وارد شود.');
       const pair=s==='XAUUSD'?'XAU/USD':s==='XAGUSD'?'XAG/USD':s.slice(0,3)+'/'+s.slice(3);
       return parseTwelve(await json('https://api.twelvedata.com/quote?symbol='+encodeURIComponent(pair)+'&apikey='+encodeURIComponent(apiKey.trim()),signal),s,receivedAt());
     }
     if(['XAUUSD','XAGUSD'].includes(s))return parseGold(await json('https://api.gold-api.com/price/'+(s==='XAUUSD'?'XAU':'XAG'),signal),s,receivedAt());
     const quote=parseKraken(await json('https://api.kraken.com/0/public/Ticker?pair='+encodeURIComponent(s.replace(/^BTC/,'XBT')),signal),s,receivedAt());
     quote.kind='forex';quote.source='Kraken FX reference';quote.venueExact=false;return quote;
   }
   if(source==='kraken' && kind==='spot')return parseKraken(await json('https://api.kraken.com/0/public/Ticker?pair='+encodeURIComponent(s.replace(/^BTC/,'XBT')),signal),s,receivedAt());
   if(source==='coinbase' && kind==='spot'){
     const m=s.match(/^(.+)(USDT|USDC|USD|EUR|GBP)$/);if(!m)throw Error('نماد در Coinbase قابل جست‌وجو نیست.');
     const data=await json('https://api.exchange.coinbase.com/products/'+m[1]+'-'+m[2]+'/ticker',signal);
     const bid=number(data.bid),ask=number(data.ask),last=number(data.price);
     const stamp=Date.parse(data.time||'');return validateQuote({symbol:s,bid,ask,last,receivedAt:receivedAt(),marketTime:Number.isFinite(stamp)?stamp:null,source:'Coinbase Exchange Spot',kind,venueExact:false,indicative:false});
   }
   const isSpot=kind==='spot';const url=isSpot?'https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol=':'https://fapi.binance.com/fapi/v1/ticker/bookTicker?symbol=';
   let q;
   try{q=parseBinance(await json(url+encodeURIComponent(s),signal),s,kind,receivedAt());}
   catch(error){
     if(kind!=='spot'||source!=='auto')throw error;
     // Location-dependent Binance outages: show an explicitly different public spot venue.
     try{q=parseKraken(await json('https://api.kraken.com/0/public/Ticker?pair='+encodeURIComponent(s.replace(/^BTC/,'XBT')),signal),s,receivedAt());
       q.source+=' · منبع جایگزین (Binance در دسترس نبود)';q.venueExact=false;}
     catch{throw Error('Binance و منبع جایگزین Kraken برای نماد انتخاب‌شده در دسترس نیستند.')}
   }
   if(venue==='truetrade'){q.source+=' · مرجع برای TrueTrade';q.venueExact=false;}
   return q;
 }
 function parseBinanceInstrument(raw,symbol,kind){
   if(!raw?.symbols?.length)throw Error('مشخصات نماد دریافت نشد.');
   const i=raw.symbols.find(x=>clean(x.symbol)===clean(symbol));
   if(!i||i.status!=='TRADING')throw Error('این نماد در منبع انتخاب‌شده قابل معامله نیست.');
   if(kind==='linear' && i.contractType && i.contractType!=='PERPETUAL')throw Error('این نماد قرارداد دائمی USDT-M نیست.');
   const lot=i.filters.find(x=>x.filterType==='LOT_SIZE');
   const marketLot=i.filters.find(x=>x.filterType==='MARKET_LOT_SIZE');
   const notional=i.filters.find(x=>x.filterType==='MIN_NOTIONAL'||x.filterType==='NOTIONAL');
   const qtyStep=positive(marketLot?.stepSize)?number(marketLot.stepSize):number(lot?.stepSize);
   const minQty=positive(marketLot?.minQty)?number(marketLot.minQty):number(lot?.minQty);
   const maxQty=positive(marketLot?.maxQty)?number(marketLot.maxQty):number(lot?.maxQty);
   if(!positive(qtyStep)||!positive(minQty))throw Error('گام و حداقل مقدار سفارش از بورس دریافت نشد.');
   return {symbol:clean(symbol),venue:'binance',kind,qtyStep,minQty,maxQty:positive(maxQty)?maxQty:Infinity,minNotional:positive(notional?.minNotional)?number(notional.minNotional):positive(notional?.notional)?number(notional.notional):0,base:i.baseAsset,quote:i.quoteAsset,verified:true,source:kind==='spot'?'Binance Spot exchangeInfo':'Binance Futures exchangeInfo'};
 }
 async function fetchInstrument({venue='binance',kind='spot',symbol='',signal}={}){
   if(venue!=='binance')return null; // No right to infer TrueTrade contract restrictions from Binance.
   const s=clean(symbol);const path=kind==='spot'?'https://data-api.binance.vision/api/v3/exchangeInfo?symbol=':'https://fapi.binance.com/fapi/v1/exchangeInfo?symbol=';
   return parseBinanceInstrument(await json(path+encodeURIComponent(s),signal),s,kind);
 }
 async function fetchConversion(from,to,{signal}={}){
   const a=clean(from),b=clean(to);if(a===b)return {rate:1,source:'یکسان',receivedAt:Date.now()};
   // Conservative bid for selling source; inverse ask for buying source currency.
   for(const [pair,inverted] of [[a+b,false],[b+a,true]]){
     try{
       const q=parseKraken(await json('https://api.kraken.com/0/public/Ticker?pair='+encodeURIComponent(pair.replace(/^BTC/,'XBT')),signal),pair);
       return {rate:inverted?1/q.ask:q.bid,source:'Kraken FX reference',receivedAt:q.receivedAt,pair};
     }catch(e){if(e.name==='AbortError')throw e}
   }
   throw Error('نرخ تبدیل خودکار '+a+' → '+b+' یافت نشد؛ در تنظیمات پیشرفته نرخ معتبر وارد کن.');
 }
 root.QabbileMarketQuotes=Object.freeze({clean,fetchQuote,fetchInstrument,fetchConversion,parseKraken,parseBinance,parseGold,parseTwelve,parseBinanceInstrument,isFresh});
})(typeof window!=='undefined'?window:globalThis);
