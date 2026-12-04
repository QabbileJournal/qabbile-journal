/* QABBILE broker import: closed POSITION exports only; private, local, no exchange APIs. */
(function(root){'use strict';
 const norm=h=>String(h||'').trim().toLowerCase().replace(/^\ufeff/,'').replace(/[\s\-_()/.]+/g,'').replace(/&/g,'and');
 const names={
  id:['position','positionid','positionticket','ticket','tradeid','id','positionnumber'],
  symbol:['symbol','instrument','pair','ticker'],
  side:['side','type','direction','tradetype','orderdirection'],
  volume:['volume','lots','size','quantity','lot'],
  openTime:['opentime','entrytime','opendate','entrydate','timeopen'],
  closeTime:['closetime','exittime','closedate','exitdate','timeclose'],
  openPrice:['openprice','entryprice','priceopen'],
  closePrice:['closeprice','exitprice','priceclose'],
  profit:['profit','grossprofit','grosspnl','tradeprofit','profitloss'],
  commission:['commission','commissions'],
  swap:['swap','swaps','financing'],
  fee:['fee','fees','otherfee'],
  net:['net','netpnl','netprofit','totalprofit','totalpnl','netresult'],
  sl:['sl','stoploss','stopprice'],tp:['tp','takeprofit','takeprofitprice'],
  currency:['currency','accountcurrency','profitcurrency']
 };
 const positionsOnly='فقط گزارش معاملات بسته‌شده «یک ردیف برای هر پوزیشن» پشتیبانی می‌شود. گزارش Deals/Orders با اجراهای چندبخشی بدون تجمیع امن وارد نمی‌شود.';
 function csv(text,sep){let rows=[],row=[],field='',q=false;for(let i=0;i<text.length;i++){
  const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){field+='"';i++}else q=!q}
  else if(!q&&c===sep){row.push(field);field=''}
  else if(!q&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(s=>s.trim()))rows.push(row);row=[];field=''}
  else field+=c;
 }
 if(q)throw Error('فایل CSV نقل‌قول ناقص دارد.');row.push(field);if(row.some(s=>s.trim()))rows.push(row);return rows;
 }
 function headers(row){const h=row.map(norm);const map={};for(const [k,v] of Object.entries(names))map[k]=h.findIndex(x=>v.includes(x));return map}
 function score(m){return ['id','symbol','side','openTime','closeTime','openPrice','closePrice'].filter(k=>m[k]>=0).length+(m.net>=0||m.profit>=0?2:0)}
 function parseTable(text,name){
  if(text.length>8_000_000)throw Error('گزارش از ۸ مگابایت بزرگ‌تر است.');
  const isHTML=/\.html?$/i.test(name)||/^\s*(?:<!doctype\s+html|<html\b)/i.test(text);
  if(isHTML){if(typeof DOMParser==='undefined')throw Error('خواندن HTML در این محیط پشتیبانی نمی‌شود.');
   const doc=new DOMParser().parseFromString(text,'text/html');let best=null;
   for(const table of [...doc.querySelectorAll('table')].slice(0,40)){
    const trs=[...table.querySelectorAll('tr')].slice(0,20001).map(tr=>[...tr.children].filter(e=>/^(TH|TD)$/.test(e.tagName)).map(e=>e.textContent.trim()));
    for(let i=0;i<Math.min(15,trs.length);i++){const map=headers(trs[i]),points=score(map);if(points>=8&&(!best||points>best.points))best={rows:trs.slice(i),points,source:'HTML / Positions'};}
   }
   if(!best)throw Error('جدول پوزیشن‌های بسته‌شده در HTML شناسایی نشد. '+positionsOnly);
   return {...best,columns:best.rows[0],rows:best.rows.slice(1)};
  }
  // Select the separator by recognized header fields, not by comma frequency
  // (European decimal commas can outnumber actual semicolon delimiters).
  let best=null,winning=null,parseError=null;
  for(const delim of ['\t',',',';']){
   let rows;try{rows=csv(text.replace(/^\ufeff/,''),delim)}catch(e){parseError=e;continue}
   for(let i=0;i<Math.min(25,rows.length-1);i++){
    const m=headers(rows[i]),points=score(m);
    if(points>=8&&(!best||points>best.points)){best={index:i,points};winning=rows}
   }
  }
  if(!best)throw parseError||Error('ستون‌های گزارش پوزیشن شناسایی نشد. '+positionsOnly);
  return {source:'CSV / Positions',columns:winning[best.index],rows:winning.slice(best.index+1)};
 }
 function amount(s){if(s==null||String(s).trim()==='')return null;
  let x=String(s).trim().replace(/[\u200e\u200f\u202a-\u202e\s]/g,'').replace(/[\u06f0-\u06f9\u0660-\u0669]/g,ch=>String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(ch)%10));
  let negative=false;if(/^\(.*\)$/.test(x)){negative=true;x=x.slice(1,-1)}
  if(!/^[+\-]?[0-9.,]+$/.test(x))return null;
  const dot=x.lastIndexOf('.'),comma=x.lastIndexOf(',');if(dot>=0&&comma>=0){const dec=dot>comma?'.':',';const grouping=dec==='.'?',':'.';x=x.split(grouping).join('').replace(dec,'.')}
  else if(comma>=0){if((x.match(/,/g)||[]).length!==1)return null;const p=x.split(',');if(p[1].length===3)return null;x=p[0]+'.'+p[1]}
  else if(dot>=0&&(x.match(/\./g)||[]).length>1)return null;
  const n=Number(x);return Number.isFinite(n)?(negative?-n:n):null;
 }
 function date(s){if(!s||!String(s).trim())return null;let x=String(s).trim().replace(/\//g,'-');let m=x.match(/^(\d{4})[.-](\d{2})[.-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if(!m){const d=x.match(/^(\d{2})[.-](\d{2})[.-](\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);if(d)m=[d[0],d[3],d[2],d[1],d[4],d[5],d[6]]}
  if(!m)return null;
  const [_,y,mo,day,h,mi,se]=m,check=new Date(`${y}-${mo}-${day}T${h}:${mi}:${se||'00'}`);
  if(!Number.isFinite(check.getTime())||check.getFullYear()!=Number(y)||check.getMonth()+1!=Number(mo)||check.getDate()!=Number(day)||check.getHours()!=Number(h)||check.getMinutes()!=Number(mi))return null;
  return `${y}-${mo}-${day}T${h}:${mi}${se?':'+se:''}`;
 }
 function preview(text,opts){
  const parsed=parseTable(text,opts.fileName||'report.csv');const col=headers(parsed.columns),read=(row,key)=>col[key]>=0?String(row[col[key]]||'').trim():'';
  const warnings=[],errors=[],good=[],seen=new Set();let duplicates=0,rejected=0,sum=0,grossTotal=0,costsTotal=0;
  const reject=(line,msg)=>{rejected++;if(errors.length<60)errors.push(`ردیف ${line}: ${msg}`)};
  if(!opts.accountId)throw Error('حساب مقصد انتخاب نشده است.');
  const rate=Number(opts.usdRate);if(!Number.isFinite(rate)||rate<=0||rate>1000000000)throw Error('نرخ تبدیل ارز حساب به دلار باید مثبت و معتبر باشد.');
  if(opts.currency!=='USD'&&!opts.confirmConversion)throw Error('برای ارز حساب غیر از USD، نرخ تبدیل و تأیید آن الزامی است.');
  if(col.id<0||col.symbol<0||col.side<0||col.openTime<0||col.closeTime<0)throw Error('شناسه پوزیشن، نماد، نوع، زمان ورود و خروج الزامی هستند.');
  if(col.net<0&&col.profit<0)throw Error('ستون NET یا PROFIT شناسایی نشد؛ نتیجه حدسی محاسبه نمی‌شود.');
  if(col.profit>=0&&col.net<0&&col.commission<0)warnings.push('ستون Net وجود ندارد و Commission هم نیست؛ خروجی Profit ممکن است خالص نباشد. تأیید بروکر ضروری است.');
  const existing=new Map((opts.existing||[]).filter(t=>t&&t.sourceRecordKey).map(t=>[t.sourceRecordKey,t]));
  const rows=parsed.rows.slice(0,10000);
  if(parsed.rows.length>10000)warnings.push('فقط ۱۰هزار ردیف نخست بررسی می‌شود؛ بقیه وارد نمی‌شوند.');
  for(let i=0;i<rows.length;i++){
   const row=rows[i],line=i+2;
   if(row.length<2||row.every(x=>!String(x).trim()))continue;
   const id=read(row,'id'),symbol=read(row,'symbol').toUpperCase(),sideRaw=read(row,'side').toLowerCase();
   if(!/^[-\w.]{1,100}$/.test(id)||!symbol||!/^[a-z0-9_.\-\/]{2,40}$/i.test(symbol)){reject(line,'شناسه پوزیشن یا نماد معتبر نیست.');continue}
   const side=/^(buy|long|خرید|لانگ)$/.test(sideRaw)?'long':/^(sell|short|فروش|شورت)$/.test(sideRaw)?'short':null;
   if(!side){reject(line,'جهت معامله معتبر نیست.');continue}
   const entryTime=date(read(row,'openTime')),exitTime=date(read(row,'closeTime'));
   if(!entryTime||!exitTime||exitTime<entryTime){reject(line,'تاریخ ورود/خروج نامعتبر یا ناسازگار است.');continue}
   const entryPrice=amount(read(row,'openPrice')),exitPrice=amount(read(row,'closePrice')),qty=amount(read(row,'volume'));
   if(entryPrice!=null&&entryPrice<=0||exitPrice!=null&&exitPrice<=0||qty!=null&&qty<=0){reject(line,'قیمت یا حجم نامعتبر است.');continue}
   const gross=amount(read(row,'profit')),net=amount(read(row,'net'));
   const commission=col.commission>=0?amount(read(row,'commission')):0,swap=col.swap>=0?amount(read(row,'swap')):0,fee=col.fee>=0?amount(read(row,'fee')):0;
   if((col.profit>=0&&gross===null)||(col.net>=0&&net===null)||[commission,swap,fee].some(n=>n===null)){reject(line,'فیلدهای مالی ناقص یا مبهم است.');continue}
   if(commission>0||fee>0){reject(line,'کارمزد مثبت است؛ علامت کارمزد منبع باید مشخص شود تا نتیجه اشتباه نشود.');continue}
   const calculated=gross===null?null:gross+commission+swap+fee;
   if(net!==null&&calculated!==null&&Math.abs(net-calculated)>0.025){reject(line,`تطبیق خالص و ناخالص ناموفق: NET=${net} و PROFIT+هزینه=${Number(calculated.toFixed(5))}`);continue}
   const netSource=net!==null?net:calculated;
   if(!Number.isFinite(netSource)){reject(line,'نتیجه قابل اتکا موجود نیست.');continue}
   const ref=`MT5_POSITION:${opts.accountId}:${id}`;
   if(seen.has(ref)){duplicates++;continue}seen.add(ref);if(existing.has(ref)){duplicates++;const previous=existing.get(ref);if(Number.isFinite(Number(previous.sourceNetPnl))&&Math.abs(Number(previous.sourceNetPnl)-netSource)>0.000001)reject(line,`پوزیشن ${id} قبلاً وارد شده ولی نتیجه فایل با نتیجه قبلی متفاوت است؛ خودکار بازنویسی نمی‌شود.`);continue}
   const sourceCurrency=read(row,'currency').toUpperCase();if(sourceCurrency&&sourceCurrency!==opts.currency){reject(line,'ارز گزارش با ارز انتخاب‌شده متفاوت است.');continue}
   const value=Number((netSource*rate).toFixed(8));
   const t={id:opts.newId(),sourceRecordKey:ref,positionId:id,sourceFormat:parsed.source,sourceFile:opts.fileName||'report.csv',sourceCurrency:opts.currency,sourceNetPnl:netSource,sourceUsdRate:rate,accountId:opts.accountId,symbol,market:'فارکس',side,status:'closed',entryTime,exitTime,entryPrice,exitPrice,quantity:qty,netPnl:value,fees:Number((Math.max(0,-commission-fee-swap)*rate).toFixed(8)),grossPnl:gross,brokerCommission:commission,brokerSwap:swap,brokerFee:fee,reviewStatus:'pending',discipline:'',images:[],quickCaptured:false};
   const sl=amount(read(row,'sl')),tp=amount(read(row,'tp'));if(sl>0)t.stop=sl;if(tp>0)t.target=tp;
   good.push(t);sum+=value;if(gross!=null)grossTotal+=gross*rate;costsTotal+=(commission+fee+swap)*rate;
  }
  return {trades:good,total:parsed.rows.length,accepted:good.length,rejected,duplicates,errors,warnings,netTotal:Number(sum.toFixed(6)),grossTotal:Number(grossTotal.toFixed(6)),costsTotal:Number(costsTotal.toFixed(6)),format:parsed.source,currency:opts.currency,rate};
 }
 const api={preview,parseTable,amount,date,positionsOnly};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.QabbileBrokerImport=api;
 })(typeof window!=='undefined'?window:globalThis);
