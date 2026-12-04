/* QABBILE / live market price references.
   No trades executed. All quotes have provenance & receive times.
   Kraken public spot (crypto and selected fiat pairs); TwelveData FX optional personal key.
*/
(function(root){
 'use strict';
 const norm=x=>String(x||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
 const isPositive=x=>Number.isFinite(Number(x))&&Number(x)>0;
 function choose(mode,provider){
   const allowed=mode==='crypto'?['kraken','coinbase']:['kraken','twelvedata'];
   if(!allowed.includes(provider))throw Error('ارائه‌دهنده با بازار انتخاب‌شده سازگار نیست.');
 }
 function pairName(symbol, mode){
   const s=norm(symbol);
   if(!/^[A-Z0-9]{6,20}$/.test(s))throw Error('نماد معتبر وارد کن.');
   return s.replace(/^BTC(?=USD|USDT|EUR|GBP|JPY|CAD|CHF)/,'XBT');
 }
 function parseKraken(json, symbol,receivedAt=Date.now()){
   if(!json||!Array.isArray(json.error)||json.error.length||!json.result||typeof json.result!=='object')throw Error('کرکن برای این نماد نرخ معتبری برنگرداند. نماد را بررسی کن.');
   const v=Object.values(json.result)[0];
   const bid=Number(v?.b?.[0]),ask=Number(v?.a?.[0]),last=Number(v?.c?.[0]);
   if(![bid,ask,last].every(isPositive)||bid>ask)throw Error('مقادیر Bid/Ask نامعتبرند؛ نمی‌توان به قیمت اعتماد کرد.');
   return {symbol:norm(symbol),bid,ask,last,receivedAt,marketTime:null,source:'Kraken Spot',marketTimeKnown:false,executableAtBroker:false};
 }
 function parseCoinbase(j,symbol,receivedAt=Date.now()){
   const bid=Number(j?.bid),ask=Number(j?.ask),last=Number(j?.price);
   if(![bid,ask,last].every(isPositive)||bid>ask)throw Error('قیمت دریافتی Coinbase نامعتبر است.');
   const time=Date.parse(j?.time||'');
   return {symbol:norm(symbol),bid,ask,last,receivedAt,marketTime:Number.isFinite(time)?time:null,source:'Coinbase Exchange Spot',marketTimeKnown:Number.isFinite(time),executableAtBroker:false};
 }
 function parseTwelve(j,symbol,receivedAt=Date.now()){
   if(!j||j.status==='error'||j.code||j.message&&!('close'in j))throw Error(j?.message||'منبع فارکس اطلاعات معتبر نداد.');
   const last=Number(j.close ?? j.price ?? j.previous_close);
   let bid=Number(j.bid),ask=Number(j.ask);
   if(!isPositive(last))throw Error('داده فارکس فاقد قیمت جاری معتبر است.');
   if(!isPositive(bid)||!isPositive(ask)||bid>ask){bid=null;ask=null;}
   let marketTime=Number(j.timestamp)*1000;
   if(!Number.isFinite(marketTime)||marketTime<1e12){marketTime=Date.parse(j.datetime||'');}
   if(!Number.isFinite(marketTime))marketTime=null;
   return {symbol:norm(symbol),bid,ask,last,receivedAt,marketTime,source:'Twelve Data FX',marketTimeKnown:marketTime!=null,executableAtBroker:false,indicative:bid===null,marketOpen:j.is_market_open};
 }
 function priceForSide(q,side){
   if(!q||!isPositive(q.last))throw Error('نرخ بازار موجود نیست.');
   if(!isPositive(q.bid)||!isPositive(q.ask))throw Error('این منبع Bid/Ask ندارد؛ ورود دستی یا نرخ اجرایی بروکر لازم است.');
   return side==='short'?Number(q.bid):Number(q.ask);
 }
 function quoteAge(q,now=Date.now()){return q?Math.max(0,now-(q.marketTime||q.receivedAt)):Infinity}
 function isFresh(q,mode,now=Date.now()){
   if(!q||!Number.isFinite(q.receivedAt)||now-q.receivedAt>60000)return false;
   if(q.marketTime!=null && (q.marketTime>now+30000 || now-q.marketTime>(mode==='crypto'?120000:180000)))return false;
   if(q.marketOpen===false)return false;
   return true;
 }
 function requestURL(mode,provider,symbol,key){
   choose(mode,provider);const s=pairName(symbol,mode);
   if(provider==='kraken')return 'https://api.kraken.com/0/public/Ticker?pair='+encodeURIComponent(s);
   if(provider==='coinbase'){
     const m=s.match(/^(.+?)(USDT|USDC|USD|EUR|GBP|BTC|ETH)$/);
     if(!m)throw Error('این نماد در قالب Coinbase قابل تبدیل به جفت ارز نیست.');
     return `https://api.exchange.coinbase.com/products/${m[1]==='XBT'?'BTC':m[1]}-${m[2]}/ticker`;
   }
   if(!key||String(key).trim().length<5)throw Error('برای قیمت زنده این ارائه‌دهنده، کلید شخصی Twelve Data لازم است.');
   const compact=norm(symbol),base=compact.slice(0,3),quote=compact.slice(3);
   const pair=compact==='XAUUSD'?'XAU/USD':compact==='XAGUSD'?'XAG/USD':base+'/'+quote;
   return 'https://api.twelvedata.com/quote?symbol='+encodeURIComponent(pair)+'&apikey='+encodeURIComponent(String(key).trim());
 }
 async function fetchQuote({mode,provider,symbol,key='',signal,fetcher}={}){
   const url=requestURL(mode,provider,symbol,key);
   const fn=fetcher||fetch;
   const result=await fn(url,{cache:'no-store',signal,headers:{'Accept':'application/json'}});
   if(!result.ok)throw Error(`دریافت نرخ با خطای HTTP ${result.status} مواجه شد.`);
   const data=await result.json(),now=Date.now();
   if(provider==='kraken')return parseKraken(data,symbol,now);
   if(provider==='coinbase')return parseCoinbase(data,symbol,now);
   return parseTwelve(data,symbol,now);
 }
 function testConvertRate(q, quote, currency){
   const pair=norm(q.symbol);const direct=norm(quote)+norm(currency),reverse=norm(currency)+norm(quote);
   if(pair===direct)return Number(q.bid || q.last); // conservative: selling quote currency
   if(pair===reverse)return 1/Number(q.ask || q.last); // buying account currency
   throw Error('جفت‌ارز تبدیل با ارز حساب همخوان نیست.');
 }
 root.QabbileMarketQuotes=Object.freeze({norm,pairName,parseKraken,parseCoinbase,parseTwelve,priceForSide,quoteAge,isFresh,requestURL,fetchQuote,testConvertRate});
})(typeof window!=='undefined'?window:globalThis);
