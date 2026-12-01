/* Qabile Bank Bridge 6.8 — deterministic, privacy-minimising bank notification parser.
   No raw SMS body is stored by this module. Never accept OTP/security messages. */
(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.QabileBankBridge=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const BANKS=[['ملت',/ملت|mellat/i],['ملی',/\bbank\s*melli\b|\bmelli\b|بانک\s*ملی/i],['تجارت',/تجارت|tejarat/i],['صادرات',/صادرات|saderat/i],['سامان',/سامان|saman/i],['پاسارگاد',/پاسارگاد|pasargad/i],['پارسیان',/پارسیان|parsian/i],['رفاه',/رفاه|refah/i],['سپه',/سپه|sepah/i],['کشاورزی',/کشاورزی|keshavarzi/i],['رسالت',/رسالت|resalat/i],['شهر',/بانک\s*شهر/i],['مهر ایران',/مهر\s*ایران/i],['آینده',/آینده|ayandeh/i]];
 const OTP=/(?:رمز(?:\s*(?:پویا|دوم|یکبار|یک‌بار|ورود|تایید|تأیید))?|کد\s*(?:تایید|تأیید|ورود|امنیتی)|کد\s*فعال.?سازی|OTP\b|one[ -]?time|verification\s*code|password|PIN\s*code|احراز\s*هویت|CVV2)/i;
 const OUT=/(?:برداشت|پرداخت|خرید|کسر\s*از|تراکنش\s*بدهکار|debit|withdrawal|purchase)/i;
 const IN=/(?:واریز|دریافت\s*وجه|افزایش\s*موجودی|تراکنش\s*بستانکار|credit\b|deposit)/i;
 function digits(s){return String(s??'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x06f0)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x0660)).replace(/[٬،,\u00a0]/g,',').replace(/[٫]/g,'.').replace(/[يى]/g,'ی').replace(/ك/g,'ک');}
 function positive(raw){const n=Number(String(raw).replace(/[,\s]/g,''));return Number.isSafeInteger(n)&&n>0&&n<=1e15?n:null;}
 function extract(label,body){const p=new RegExp('(?:'+label+')\\s*(?:[:：=\\-]|به\\s*مبلغ)?\\s*([0-9][0-9,\\s]{0,20})(?:\\s*(ریال|تومان|IRR|IRT))?','i');const m=body.match(p);if(!m)return null;return {amount:positive(m[1]),unit:m[2]||null};}
 function parse(message,{sender='',receivedAt}={}){
  const raw=String(message??'');if(raw.length>2500||raw.length<10)return {ok:false,reason:'پیام کوتاه یا بیش از حد طولانی است'};
  const text=digits(raw).normalize('NFKC');
  if(OTP.test(text))return {ok:false,reason:'پیام امنیتی یا رمز یک‌بارمصرف است'};
  const debit=OUT.test(text),credit=IN.test(text);
  if(!debit&&!credit)return {ok:false,reason:'عملیات مالی قابل تشخیص نیست'};
  const mixed=debit&&credit;
  // Read only explicitly labelled transaction amounts; never treat remaining balance as amount.
  const amount=extract('(?:مبلغ\\s*(?:تراکنش|برداشت|واریز|پرداخت)?|amount)',text);
  if(!amount||!amount.amount)return {ok:false,reason:'مبلغ تراکنش مشخص نیست'};
  const amountLine=text.match(/(?:مبلغ|amount)[^\n\r]{0,50}/i)?.[0]||'';
  const detectedCurrency=/(?:ریال|IRR)/i.test(amount.unit||amountLine)?'IRR':/(?:تومان|IRT)/i.test(amount.unit||amountLine)?'IRT':null;
  // Currency is mandatory: guessing Rial vs Toman creates a 10x financial error.
  const bank=BANKS.find(([,re])=>re.test(text+' '+sender))?.[0]||'نامشخص';
  const cardLine=text.split(/[\r\n]/).find(line=>/(?:کارت|card)/i.test(line)&&/[0-9]{4}/.test(line))||'';
  const tail=cardLine.match(/([0-9]{4})(?![\s\S]*[0-9])/);const last4=tail?tail[1]:null;
  const date=new Date(receivedAt||Date.now());if(!Number.isFinite(date.getTime()))return {ok:false,reason:'تاریخ دریافت معتبر نیست'};
  const direction=mixed?'review':debit?'expense':'income';
  const reason= mixed?'پیام شامل واریز و برداشت است؛ ثبت نیازمند بررسی دستی است':!detectedCurrency?'واحد ریال/تومان معلوم نیست':'مناسب بررسی و ثبت';
  return {ok:true,proposal:{type:direction,amount:amount.amount,currency:detectedCurrency,bank,last4,receivedAt:date.toISOString(),status:'pending',reason,origin:'sms',confidence:direction==='review'||!detectedCurrency?'review':'high'}};
 }
 function fingerprint(message){const s=digits(String(message||'')).normalize('NFKC').replace(/\s+/g,' ').trim();if(typeof require==='function')return Promise.resolve(require('node:crypto').createHash('sha256').update(s).digest('hex'));const bytes=new TextEncoder().encode(s);return crypto.subtle.digest('SHA-256',bytes).then(buf=>Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join(''));}
 function convert(amount,from,to){if(!Number.isSafeInteger(amount)||amount<=0)return null;if(from===to)return amount;if(from==='IRR'&&to==='IRT')return amount%10===0?amount/10:null;if(from==='IRT'&&to==='IRR')return Number.isSafeInteger(amount*10)?amount*10:null;return null;}
 return Object.freeze({parse,fingerprint,convert,digits});
});
