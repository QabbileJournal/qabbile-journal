/* Qabile Finance OS 3.1 Phase 1 — Product experience rebuild; 3.0 accounting engine preserved */
(()=>{'use strict';
const APP_VERSION='7.6';
let migrationBackupPending=false;
function openMigrationBackup(){if(!state.data)return;if(state.locked){migrationBackupPending=true;document.querySelector('#pin-unlock-form input')?.focus();return;}migrationBackupPending=false;if(state.tourActive)endTour();document.getElementById('guide-welcome-root').innerHTML='';state.menu=false;state.page='settings';renderShell();encryptedBackupModal();}
let bankBridgeConnection={url:'',token:'',workspace:'personal',status:'disconnected',lastPoll:0,error:''};
let bankSyncBusy=false;
let appUpdateState={status:'idle',latest:null,checkedAt:null,message:''};
const DB_NAME='hesabyar_local_v1', STORE='data', KEY='ledger';
const WORLD_FIAT=["USD","EUR","GBP","CHF","JPY","CNY","CAD","AUD","NZD","SEK","NOK","DKK","SGD","HKD","KRW","INR","TRY","SAR","AED","QAR","KWD","ZAR","BRL","MXN","RUB","PLN","THB","IDR","AFN","PKR","IQD"];
const CURRENCIES={IRT:'تومان',IRR:'ریال',USDT:'تتر',USD:'دلار آمریکا',EUR:'یورو',GBP:'پوند انگلیس',CHF:'فرانک سوئیس',JPY:'ین ژاپن',CNY:'یوان چین',CAD:'دلار کانادا',AUD:'دلار استرالیا',NZD:'دلار نیوزیلند',SEK:'کرون سوئد',NOK:'کرون نروژ',DKK:'کرون دانمارک',SGD:'دلار سنگاپور',HKD:'دلار هنگ‌کنگ',KRW:'وون کره جنوبی',INR:'روپیه هند',TRY:'لیر ترکیه',SAR:'ریال عربستان',AED:'درهم امارات',QAR:'ریال قطر',KWD:'دینار کویت',ZAR:'راند آفریقای جنوبی',BRL:'رئال برزیل',MXN:'پزوی مکزیک',RUB:'روبل روسیه',PLN:'زلوتی لهستان',THB:'بات تایلند',IDR:'روپیه اندونزی',AFN:'افغانی افغانستان',PKR:'روپیه پاکستان',IQD:'دینار عراق'};
const ACCOUNT_TYPES={bank:'حساب بانکی',cash:'وجه نقد',wallet:'کیف پول دیجیتال',other:'سایر'};
const TX_TYPES={income:'درآمد',expense:'هزینه',transfer:'انتقال بین حساب‌ها',capital_in:'ورودی غیر درآمدی',capital_out:'خروجی غیر هزینه‌ای'};
const CHECK_STATUSES={pending:'در انتظار',cleared:'وصول / پاس‌شده',bounced:'برگشتی',cancelled:'باطل‌شده'};
const ICONS={
 refresh:'<path d="M20 11a8 8 0 0 0-14-5L4 8M4 3v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5"/>',
 book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M8 7h8M8 11h6"/>',
 dashboard:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
 transactions:'<path d="M7 7h14m0 0-4-4m4 4-4 4M17 17H3m0 0 4-4m-4 4 4 4"/>',
 wallets:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 9h18M16 15h2"/>',
 debts:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 reports:'<path d="M3 3v18h18M7 16l5-5 4 3 5-8"/>',
 settings:'<path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06-1.9 1.9-.06-.06A1.65 1.65 0 0 0 16 18.4a1.65 1.65 0 0 0-1 .6V21H9v-2a1.65 1.65 0 0 0-1-.6 1.65 1.65 0 0 0-1.82.33l-.06.06-1.9-1.9.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-.6-1H2v-4h2a1.65 1.65 0 0 0 .6-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06 1.9-1.9.06.06A1.65 1.65 0 0 0 8 5.6a1.65 1.65 0 0 0 1-.6V3h6v2a1.65 1.65 0 0 0 1 .6 1.65 1.65 0 0 0 1.82-.33l.06-.06 1.9 1.9-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 .6 1h2v4h-2a1.65 1.65 0 0 0-.6 1Z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',chevron:'<path d="m9 18 6-6-6-6"/>',
 income:'<path d="M12 3v18m-7-7 7 7 7-7M5 3h14"/>',expense:'<path d="M12 21V3m-7 7 7-7 7 7M5 21h14"/>',
 transfer:'<path d="M7 7h14m0 0-4-4m4 4-4 4M17 17H3m0 0 4-4m-4 4 4 4"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 phone:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>',
 bank:'<path d="m3 10 9-7 9 7M4 10h16M6 10v9M10 10v9M14 10v9M18 10v9M3 21h18"/>',
 cash:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9h.01M18 15h.01"/>',
 wallet:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18m-5 6h2"/>',
 receipt:'<path d="M5 3h14v18l-4-2-3 2-3-2-4 2V3ZM8 8h8M8 12h8"/>',
 edit:'<path d="M12 20h9M16 4a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z"/>',
 trash:'<path d="M3 6h18M8 6V4h8v2m3 0-1 15H6L5 6m5 4v7m4-7v7"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 upload:'<path d="M12 21V9m-5 5 5-5 5 5M4 7V3h16v4"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 alert:'<path d="M12 9v4M12 17h.01M10 3 2 20h20L14 3h-4Z"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>', image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 print:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6v-7Z"/>',
 shield:'<path d="m12 22 8-4V6l-8-4-8 4v12l8 4ZM9 12l2 2 4-4"/>',
 theme:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.4l1.4-1.4"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 arrow:'<path d="M19 12H5m7 7-7-7 7-7"/>',
 chart:'<path d="M3 3v18h18M8 17v-6M13 17V7M18 17V4"/>',
 gold:'<path d="M3 9 8 3h8l5 6-9 12L3 9Z"/><path d="M3 9h18M8 3l4 6 4-6M12 9v12"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6"/>'
};
const icon=(name,size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||ICONS.info}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const faDigits=s=>String(s??'').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/٬|,|\s/g,'').replace(/٫/g,'.');
const num=s=>Number(faDigits(s));
const validAmount=n=>Number.isFinite(n)&&n>0&&n<1e15;
const uid=()=>globalThis.crypto?.randomUUID?.()||('id_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2));
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const currentTime=()=>new Date().toTimeString().slice(0,5);
const PERSIAN_MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const locale=()=>state.data?.settings?.language==='en'?'en':'fa';
const localizedCurrency=c=>locale()==='en'?(CURRENCY_EN[c]||window.HY_I18N?.translate(CURRENCIES[c]||c)||c):(CURRENCIES[c]||c);
const CURRENCY_EN={IRT:'Toman',IRR:'Iranian Rial',USDT:'Tether',USD:'US Dollar',EUR:'Euro',GBP:'British Pound',CHF:'Swiss Franc',JPY:'Japanese Yen',CNY:'Chinese Yuan',CAD:'Canadian Dollar',AUD:'Australian Dollar',NZD:'New Zealand Dollar',SEK:'Swedish Krona',NOK:'Norwegian Krone',DKK:'Danish Krone',SGD:'Singapore Dollar',HKD:'Hong Kong Dollar',KRW:'South Korean Won',INR:'Indian Rupee',TRY:'Turkish Lira',SAR:'Saudi Riyal',AED:'UAE Dirham',QAR:'Qatari Riyal',KWD:'Kuwaiti Dinar',ZAR:'South African Rand',BRL:'Brazilian Real',MXN:'Mexican Peso',RUB:'Russian Ruble',PLN:'Polish Zloty',THB:'Thai Baht',IDR:'Indonesian Rupiah',AFN:'Afghan Afghani',PKR:'Pakistani Rupee',IQD:'Iraqi Dinar'};
const localize=root=>{document.documentElement.lang=locale();document.documentElement.dir=locale()==='en'?'ltr':'rtl';document.title=locale()==='en'?'Hesabyar 7.6 | Qabile Finance OS':'حساب‌یار ۷.۶ | حسابداری قبیله';window.HY_I18N?.apply(root,locale());};
const jalaliParts=(date)=>{const d=new Date(date+'T12:00:00');const parts=new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'}).formatToParts(d);const find=t=>Number(parts.find(x=>x.type===t)?.value);return {year:find('year'),month:find('month'),day:find('day')}};
const jalaliKey=date=>{const j=jalaliParts(date);return `${j.year}-${String(j.month).padStart(2,'0')}`};
const monthNow=()=>calendarMonthKey(today());
const fmtJalaliDate=(date)=>{if(!date)return '—';const j=jalaliParts(date);return locale()==='en'?`${j.day} ${window.HY_I18N?.months[j.month-1]||''} ${j.year}`:new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'long',day:'numeric'}).format(new Date(date+'T12:00:00'))};
const fmtDate=(date)=>formatCalendarDate(date);
/* Hesabyar 2.5.3 — presentation calendar. All financial dates stay ISO/Gregorian internally. */
const CALENDAR_IDS=['persian','gregorian','islamic'];
const CALENDAR_LABELS={persian:['شمسی','Solar Hijri'],gregorian:['میلادی','Gregorian'],islamic:['قمری','Hijri']};
const CALENDAR_ICU={persian:'persian',gregorian:'gregory',islamic:'islamic-umalqura'};
const ISLAMIC_MONTHS_FA=['محرم','صفر','ربیع‌الاول','ربیع‌الثانی','جمادی‌الاول','جمادی‌الثانی','رجب','شعبان','رمضان','شوال','ذی‌القعده','ذی‌الحجه'];
const WEEKDAYS_FA=['ش','ی','د','س','چ','پ','ج'];
let calendarFieldCounter=0;
const selectedCalendar=()=>CALENDAR_IDS.includes(state?.data?.settings?.calendar)?state.data.settings.calendar:(locale()==='en'?'gregorian':'persian');
const calendarLabel=(id=selectedCalendar())=>CALENDAR_LABELS[id]?.[locale()==='en'?1:0]||CALENDAR_LABELS.persian[0];
const calendarDigits=text=>locale()==='en'?String(text):String(text).replace(/\d/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)]);
function calendarParts(iso,id=selectedCalendar()){
 if(!iso||!/^(\d{4})-(\d{2})-(\d{2})$/.test(iso))return null;
 if(id==='gregorian'){const [year,month,day]=iso.split('-').map(Number);return {year,month,day};}
 const d=new Date(iso+'T12:00:00Z');if(!Number.isFinite(d.getTime()))return null;
 const pieces=new Intl.DateTimeFormat('en-US-u-ca-'+CALENDAR_ICU[id],{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(d);
 const val=key=>Number(pieces.find(p=>p.type===key)?.value);
 return {year:val('year'),month:val('month'),day:val('day')};
}
function calendarMonthKey(iso,id=selectedCalendar()){const p=calendarParts(iso,id);return p?`${p.year}-${String(p.month).padStart(2,'0')}`:'';}
function formatCalendarDate(iso,id=selectedCalendar()){
 if(!iso)return '—';const d=new Date(iso+'T12:00:00Z');if(!Number.isFinite(d.getTime()))return '—';
 return new Intl.DateTimeFormat((locale()==='en'?'en-GB':'fa-IR')+'-u-ca-'+CALENDAR_ICU[id],{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'}).format(d);
}
function calendarCompact(iso,id=selectedCalendar()){
 const p=calendarParts(iso,id);return p?calendarDigits(`${p.year}/${String(p.month).padStart(2,'0')}/${String(p.day).padStart(2,'0')}`):'';
}
function calendarToISO(year,month,day,id=selectedCalendar()){
 if(!Number.isInteger(year)||!Number.isInteger(month)||!Number.isInteger(day)||month<1||month>12||day<1||day>31)return '';
 if(id==='persian')return checkJalaliToISO(year,month,day);
 if(id==='gregorian'){
  if(year<1000||year>9999)return '';
  const d=new Date(Date.UTC(year,month-1,day));
  return d.getUTCFullYear()===year&&d.getUTCMonth()+1===month&&d.getUTCDate()===day?`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`:'';
 }
 if(year<1100||year>1700)return '';
 // Inverse of Intl islamic-umalqura: binary-search Gregorian days, then verify by round trip.
 const approx=Math.round(622+year*0.970225),start=Date.UTC(approx-2,0,1),end=Date.UTC(approx+2,11,31);
 const target=year*384+month*32+day;
 let lo=Math.floor(start/86400000),hi=Math.floor(end/86400000);
 while(lo<=hi){const mid=Math.floor((lo+hi)/2),d=new Date(mid*86400000),iso=`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  const p=calendarParts(iso,'islamic');if(!p)return '';
  const n=p.year*384+p.month*32+p.day;
  if(n===target)return iso;
  if(n<target)lo=mid+1;else hi=mid-1;
 }
 return '';
}
function calendarMonthLength(y,m,id=selectedCalendar()){
 if(id==='persian')return checkJalaliMonthLength(y,m);
 const first=calendarToISO(y,m,1,id);const ny=m===12?y+1:y,nm=m===12?1:m+1;
 const next=calendarToISO(ny,nm,1,id);
 return first&&next?Math.round((Date.parse(next+'T00:00:00Z')-Date.parse(first+'T00:00:00Z'))/86400000):0;
}
function calendarMonthName(y,m,id=selectedCalendar()){
 if(id==='persian')return locale()==='en'?(window.HY_I18N?.months?.[m-1]||PERSIAN_MONTHS[m-1]):PERSIAN_MONTHS[m-1];
 if(id==='islamic'&&locale()==='fa')return ISLAMIC_MONTHS_FA[m-1];
 const iso=calendarToISO(y,m,1,id);if(!iso)return String(m);
 return new Intl.DateTimeFormat((locale()==='en'?'en-GB':'fa-IR')+'-u-ca-'+CALENDAR_ICU[id],{timeZone:'UTC',month:'long'}).format(new Date(iso+'T12:00:00Z'));
}
function calendarParseText(text,id=selectedCalendar()){
 const raw=String(text||'').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).trim();
 const m=raw.match(/^(\d{4})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})$/);
 return m?calendarToISO(Number(m[1]),Number(m[2]),Number(m[3]),id):'';
}
function syncCalendarField(input,dispatch=false){
 const wrapper=input.closest('[data-calendar-ui]');if(!wrapper)return false;
 const native=wrapper.querySelector('[data-calendar-native]'),raw=input.value.trim(),iso=raw?calendarParseText(raw):'';
 native.value=iso;
 const valid=!!iso||(!raw&&!input.required);
 input.setCustomValidity(valid?'':(locale()==='en'?'Enter a valid '+calendarLabel()+' date (YYYY/MM/DD).':'تاریخ '+calendarLabel()+' معتبر وارد کن (سال/ماه/روز).'));
 input.setAttribute('aria-invalid',valid?'false':'true');
 const hint=wrapper.querySelector('[data-calendar-hint]');if(hint)hint.textContent=iso?formatCalendarDate(iso)+' · '+iso:(valid?'':(locale()==='en'?'Invalid date':'تاریخ نامعتبر'));
 if(dispatch&&valid){native.dispatchEvent(new Event('change',{bubbles:true}));}
 return valid;
}
function upgradeCalendarInputs(root){
 if(selectedCalendar()==='gregorian')return;
 for(const input of root.querySelectorAll('input[type="date"]:not([data-calendar-native])')){
  const required=input.required,iso=input.value||'',id='hy-cal-'+(++calendarFieldCounter);
  input.type='hidden';input.dataset.calendarNative=id;input.required=false;input.classList.add('hy-calendar-native');
  const container=document.createElement('div');container.className='hy-calendar-widget';container.dataset.calendarUi=id;
  container.innerHTML=`<div class="hy-calendar-entry"><input type="text" class="field hy-calendar-display" data-calendar-display="${id}" inputmode="numeric" maxlength="12" autocomplete="off" dir="ltr" ${required?'required':''} placeholder="${selectedCalendar()==='persian'?'۱۴۰۵/۰۹/۰۸':'۱۴۴۸/۰۶/۱۹'}" aria-label="${calendarLabel()}" value="${esc(calendarCompact(iso))}"/><button type="button" class="btn secondary hy-calendar-trigger" data-action="calendar-toggle" data-calendar-id="${id}" aria-expanded="false">${icon('calendar',17)} ${locale()==='en'?'Choose date':'انتخاب تاریخ'}</button></div><div class="hy-calendar-hint" data-calendar-hint>${iso?esc(formatCalendarDate(iso)+' · '+iso):''}</div><div class="hy-calendar-popup" data-calendar-popup hidden></div>`;
  input.replaceWith(container);container.prepend(input);
 }
}
function closeCalendarPopups(){document.querySelectorAll('[data-calendar-popup]').forEach(x=>{x.hidden=true;x.closest('[data-calendar-ui]')?.querySelector('[data-action="calendar-toggle"]')?.setAttribute('aria-expanded','false')});}
function renderCalendarPopup(wrapper,y,m){
 const id=selectedCalendar(),first=calendarToISO(y,m,1,id),length=calendarMonthLength(y,m,id);
 if(!first||!length)return;
 const popup=wrapper.querySelector('[data-calendar-popup]'),offset=(new Date(first+'T12:00:00Z').getUTCDay()+1)%7;
 const chosen=calendarParts(wrapper.querySelector('[data-calendar-native]')?.value,id),current=calendarParts(today(),id);
 const weekdays=locale()==='en'?['Sa','Su','Mo','Tu','We','Th','Fr']:WEEKDAYS_FA;
 const cells=Array.from({length:offset},()=>'<span class="check-calendar-empty" aria-hidden="true"></span>').join('')+Array.from({length},(_,i)=>{const d=i+1,same=chosen?.year===y&&chosen?.month===m&&chosen?.day===d,now=current?.year===y&&current?.month===m&&current?.day===d;return `<button type="button" class="check-calendar-day ${same?'selected':''} ${now?'today':''}" data-action="calendar-pick" data-calendar-id="${wrapper.dataset.calendarUi}" data-year="${y}" data-month="${m}" data-day="${d}" aria-pressed="${same}">${calendarDigits(d)}</button>`;}).join('');
 popup.dataset.year=y;popup.dataset.month=m;
 popup.innerHTML=`<div class="check-calendar-head"><button type="button" class="check-calendar-nav" data-action="calendar-month" data-calendar-id="${wrapper.dataset.calendarUi}" data-offset="-1" aria-label="${locale()==='en'?'Previous month':'ماه قبل'}">❮</button><strong>${calendarMonthName(y,m,id)} ${calendarDigits(y)}</strong><button type="button" class="check-calendar-nav" data-action="calendar-month" data-calendar-id="${wrapper.dataset.calendarUi}" data-offset="1" aria-label="${locale()==='en'?'Next month':'ماه بعد'}">❯</button></div><div class="check-calendar-grid">${weekdays.map(d=>`<span class="check-calendar-weekday">${d}</span>`).join('')}${cells}</div><div class="check-calendar-footer"><button type="button" class="btn sm secondary" data-action="calendar-today" data-calendar-id="${wrapper.dataset.calendarUi}">${locale()==='en'?'Today':'امروز'}</button><button type="button" class="btn sm ghost" data-action="calendar-close" data-calendar-id="${wrapper.dataset.calendarUi}">${locale()==='en'?'Close':'بستن'}</button></div>`;
 popup.hidden=false;wrapper.querySelector('[data-action="calendar-toggle"]')?.setAttribute('aria-expanded','true');
}
function calendarPickerAction(el){
 const action=el.dataset.action,wrapper=document.querySelector(`[data-calendar-ui="${el.dataset.calendarId}"]`);if(!wrapper)return;
 const popup=wrapper.querySelector('[data-calendar-popup]');
 if(action==='calendar-close'){closeCalendarPopups();return;}
 if(action==='calendar-toggle'){
  const wasOpen=!popup.hidden;closeCalendarPopups();checkJalaliCloseCalendars();if(wasOpen)return;
  const part=calendarParts(wrapper.querySelector('[data-calendar-native]')?.value||today());renderCalendarPopup(wrapper,part.year,part.month);return;
 }
 if(action==='calendar-month'){
  let y=Number(popup.dataset.year),m=Number(popup.dataset.month)+Number(el.dataset.offset);if(m<1){m=12;y--;}else if(m>12){m=1;y++;}
  renderCalendarPopup(wrapper,y,m);return;
 }
 const iso=action==='calendar-today'?today():calendarToISO(Number(el.dataset.year),Number(el.dataset.month),Number(el.dataset.day));
 if(!iso)return;
 const visible=wrapper.querySelector('[data-calendar-display]');visible.value=calendarCompact(iso);syncCalendarField(visible,true);closeCalendarPopups();
}

/* Persian check-date picker. Financial records continue to use ISO Gregorian days internally. */
const CHECK_JALALI_WEEKDAYS=['ش','ی','د','س','چ','پ','ج'];
const checkPad=n=>String(n).padStart(2,'0');
const checkText=(fa,en)=>locale()==='en'?en:fa;
const checkMonthName=m=>locale()==='en'?(window.HY_I18N?.months?.[m-1]||PERSIAN_MONTHS[m-1]):PERSIAN_MONTHS[m-1];
const checkLocalizedDigits=text=>locale()==='en'?String(text):String(text).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
function checkJalaliCompact(iso){if(!isISODate(iso))return '';const j=jalaliParts(iso);return checkLocalizedDigits(`${j.year}/${checkPad(j.month)}/${checkPad(j.day)}`);}
function checkPersianYearStart(y){
 if(!Number.isInteger(y)||y<1200||y>1600)return null;
 const gy=y+621;
 for(let d=17;d<=26;d++){
  const iso=`${gy}-03-${checkPad(d)}`;
  const j=jalaliParts(iso);
  if(j.year===y&&j.month===1&&j.day===1)return Date.UTC(gy,2,d);
 }
 return null;
}
function checkJalaliMonthLength(y,m){
 if(!Number.isInteger(m)||m<1||m>12)return 0;
 if(m<=6)return 31;
 if(m<=11)return 30;
 const thisStart=checkPersianYearStart(y),nextStart=checkPersianYearStart(y+1);
 return thisStart!==null&&nextStart!==null?Math.round((nextStart-thisStart)/86400000)-336:0;
}
function checkJalaliToISO(y,m,d){
 if(!Number.isInteger(y)||!Number.isInteger(m)||!Number.isInteger(d)||d<1||d>checkJalaliMonthLength(y,m))return '';
 const start=checkPersianYearStart(y);
 if(start===null)return '';
 const offset=(m<=6?(m-1)*31:186+(m-7)*30)+d-1;
 const day=new Date(start+offset*86400000);
 const iso=`${day.getUTCFullYear()}-${checkPad(day.getUTCMonth()+1)}-${checkPad(day.getUTCDate())}`;
 const roundtrip=jalaliParts(iso);
 return roundtrip.year===y&&roundtrip.month===m&&roundtrip.day===d?iso:'';
}
function checkParseJalali(text){
 const raw=String(text||'').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).trim();
 const match=raw.match(/^(\d{4})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})$/);
 return match?checkJalaliToISO(Number(match[1]),Number(match[2]),Number(match[3])):'';
}
function checkJalaliControl(name,iso){
 const selected=isISODate(iso)?iso:today();
 return `<div class="check-jalali-field" data-jalali-field="${name}"><input type="hidden" name="${name}" value="${esc(selected)}"/><div class="check-jalali-entry"><input class="field check-jalali-input" type="text" data-jalali-input="${name}" inputmode="numeric" autocomplete="off" required maxlength="12" dir="ltr" spellcheck="false" placeholder="۱۴۰۵/۰۱/۰۱" aria-label="${checkText('تاریخ شمسی','Jalali date')}" value="${esc(checkJalaliCompact(selected))}"/><button type="button" class="btn secondary check-jalali-trigger" data-action="jalali-toggle" data-field="${name}" aria-label="${checkText('انتخاب از تقویم شمسی','Choose a Persian calendar date')}" aria-expanded="false">${icon('calendar',17)}</button></div><div class="check-jalali-hint" data-jalali-hint>${checkText('معادل میلادی: ','Gregorian equivalent: ')}${esc(selected)}</div><div class="check-jalali-calendar" data-jalali-calendar hidden></div></div>`;
}
function checkJalaliField(name,label,iso){if(selectedCalendar()!=='persian')return f(label,name,`<input class="field" type="date" name="${name}" required value="${esc(iso||today())}"/>`,false,gt('تاریخ را از تقویم انتخاب کن یا وارد کن.','Select or enter a calendar date.'));return f(label,name,checkJalaliControl(name,iso),false,checkText('تاریخ را به شمسی بنویس یا از تقویم انتخاب کن.','Enter a Jalali date or select one from the Persian calendar.'));}
function checkJalaliSync(visible,report=false){
 const field=visible.closest('[data-jalali-field]');if(!field)return false;
 const iso=checkParseJalali(visible.value),hidden=field.querySelector(`input[type="hidden"][name="${visible.dataset.jalaliInput}"]`);
 if(hidden)hidden.value=iso;
 const hint=field.querySelector('[data-jalali-hint]');if(hint)hint.textContent=iso?checkText('معادل میلادی: ','Gregorian equivalent: ')+iso:checkText('تاریخ شمسی نامعتبر است؛ نمونه: ۱۴۰۵/۰۱/۰۱','Invalid Jalali date. Example: 1405/01/01');
 visible.setCustomValidity(iso?'':checkText('تاریخ شمسی معتبر وارد کن؛ نمونه ۱۴۰۵/۰۱/۰۱','Enter a valid Jalali date, e.g. 1405/01/01'));
 visible.setAttribute('aria-invalid',iso?'false':'true');
 if(report&&!iso)visible.reportValidity();
 return !!iso;
}
function checkJalaliCalendar(field,year,month){
 const popup=field.querySelector('[data-jalali-calendar]');if(!popup)return;
 const first=checkJalaliToISO(year,month,1);if(!first)return;
 const count=checkJalaliMonthLength(year,month),offset=(new Date(first+'T12:00:00').getDay()+1)%7;
 const iso=field.querySelector('input[type="hidden"]')?.value,selected=isISODate(iso)?jalaliParts(iso):{},todayJ=jalaliParts(today());
 const cells=Array.from({length:offset},()=>'<span class="check-calendar-empty" aria-hidden="true"></span>').join('')+Array.from({length:count},(_,index)=>{const d=index+1,chosen=selected.year===year&&selected.month===month&&selected.day===d,now=todayJ.year===year&&todayJ.month===month&&todayJ.day===d;return `<button type="button" class="check-calendar-day ${chosen?'selected':''} ${now?'today':''}" data-action="jalali-pick" data-field="${field.dataset.jalaliField}" data-year="${year}" data-month="${month}" data-day="${d}" aria-label="${checkLocalizedDigits(d)} ${checkMonthName(month)} ${checkLocalizedDigits(year)}" aria-pressed="${chosen}">${checkLocalizedDigits(d)}</button>`;}).join('');
 popup.dataset.year=String(year);popup.dataset.month=String(month);
 popup.innerHTML=`<div class="check-calendar-head"><button type="button" class="check-calendar-nav" data-action="jalali-month" data-field="${field.dataset.jalaliField}" data-offset="-1" aria-label="${checkText('ماه قبل','Previous month')}">❮</button><strong>${checkMonthName(month)} ${checkLocalizedDigits(year)}</strong><button type="button" class="check-calendar-nav" data-action="jalali-month" data-field="${field.dataset.jalaliField}" data-offset="1" aria-label="${checkText('ماه بعد','Next month')}">❯</button></div><div class="check-calendar-grid">${(locale()==='en'?['Sa','Su','Mo','Tu','We','Th','Fr']:CHECK_JALALI_WEEKDAYS).map(d=>`<span class="check-calendar-weekday">${d}</span>`).join('')}${cells}</div><div class="check-calendar-footer"><button type="button" class="btn sm secondary" data-action="jalali-today" data-field="${field.dataset.jalaliField}">${checkText('امروز','Today')}</button><button type="button" class="btn sm ghost" data-action="jalali-close" data-field="${field.dataset.jalaliField}">${checkText('بستن','Close')}</button></div>`;
 popup.hidden=false;field.querySelector('[data-action="jalali-toggle"]')?.setAttribute('aria-expanded','true');
}
function checkJalaliCloseCalendars(){document.querySelectorAll('[data-jalali-calendar]').forEach(el=>{el.hidden=true;el.closest('[data-jalali-field]')?.querySelector('[data-action="jalali-toggle"]')?.setAttribute('aria-expanded','false')});}
function checkJalaliAction(a){
 const action=a.dataset.action,name=a.dataset.field;
 const field=Array.from(document.querySelectorAll('[data-jalali-field]')).find(el=>el.dataset.jalaliField===name);
 if(!field)return;
 const popup=field.querySelector('[data-jalali-calendar]');
 if(action==='jalali-close'){checkJalaliCloseCalendars();return;}
 if(action==='jalali-toggle'){
  const open=!popup.hidden;checkJalaliCloseCalendars();if(open)return;
  const selected=checkParseJalali(field.querySelector('[data-jalali-input]')?.value)||field.querySelector('input[type="hidden"]')?.value||today();
  const j=jalaliParts(isISODate(selected)?selected:today());checkJalaliCalendar(field,j.year,j.month);return;
 }
 if(action==='jalali-month'){
  let year=Number(popup.dataset.year),month=Number(popup.dataset.month)+Number(a.dataset.offset);
  if(month<1){year--;month=12;}if(month>12){year++;month=1;}
  if(year>=1200&&year<=1599)checkJalaliCalendar(field,year,month);return;
 }
 let iso='';
 if(action==='jalali-today')iso=today();
 else if(action==='jalali-pick')iso=checkJalaliToISO(Number(a.dataset.year),Number(a.dataset.month),Number(a.dataset.day));
 if(!iso)return;
 const hidden=field.querySelector('input[type="hidden"]'),visible=field.querySelector('[data-jalali-input]');
 hidden.value=iso;visible.value=checkJalaliCompact(iso);checkJalaliSync(visible);checkJalaliCloseCalendars();
}
const fmtMonth=(key)=>{const [y,m]=String(key).split('-').map(Number);return `${calendarMonthName(y,m)} ${calendarDigits(y)}`};
const PRECISION={IRT:0,IRR:0,USDT:6,JPY:0,KRW:0,IDR:0,KWD:3,IQD:3};
const money=(amount,cur='IRT')=>new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:PRECISION[cur]??2}).format(Number(amount)||0);
const validCurrencyAmount=(amount,cur,allowNegative=false)=>Number.isFinite(amount)&&(allowNegative?Math.abs(amount)<1e15:validAmount(amount))&&!/[eE]/.test(String(amount))&&((String(amount).split('.')[1]||'').length<=(PRECISION[cur]??2));
const amountLabel=(n,cur)=>`${money(n,cur)} <small>${esc(localizedCurrency(cur))}</small>`;
const DEFAULT_PINNED_CURRENCIES=['IRT','USD','USDT','EUR','AED','IQD'];
function pinnedCurrencies(){
 const value=state?.data?.settings?.pinnedCurrencies;
 const list=Array.isArray(value)?value:DEFAULT_PINNED_CURRENCIES;
 return [...new Set(list.filter(c=>typeof c==='string'&&Object.prototype.hasOwnProperty.call(CURRENCIES,c)))];
}
/* Normalize favorites on first load and before committing restored backups.
   This is independent of the currently displayed workspace. */
function normalizePinnedCurrencies(settings=state?.data?.settings){
 if(!settings)return;
 const list=Array.isArray(settings.pinnedCurrencies)?settings.pinnedCurrencies:DEFAULT_PINNED_CURRENCIES;
 settings.pinnedCurrencies=[...new Set(list.filter(c=>typeof c==='string'&&Object.prototype.hasOwnProperty.call(CURRENCIES,c)))];
}
function isPinnedCurrency(cur){return pinnedCurrencies().includes(cur);}
async function togglePinnedCurrency(cur){
 if(!Object.prototype.hasOwnProperty.call(CURRENCIES,cur))return;
 const pinned=pinnedCurrencies();
 state.data.settings.pinnedCurrencies=pinned.includes(cur)?pinned.filter(c=>c!==cur):[...pinned,cur];
 await persist();
}
function currencyOptions(selected){
 const pins=pinnedCurrencies();
 const ordered=[...pins,...Object.keys(CURRENCIES).filter(k=>!pins.includes(k))];
 return ordered.map(k=>`<option value="${k}" ${selected===k?'selected':''}>${pins.includes(k)?'★ ':''}${esc(localizedCurrency(k))} (${k})</option>`).join('');
}
function q53PinnedCurrenciesStrip(target=ws().reportCurrency,{compact=false,showManage=true}={}){
 const pins=pinnedCurrencies(),isMarket=state.page==='fx-market';
 const subtitle=isMarket?gt('مبنای نمایش قیمت‌ها','Market quote base'):gt('واحد نمایش اعداد','Display currency');
 return `<section class="q53-currency-strip ${compact?'compact':''}" aria-label="${gt('دسترسی سریع به ارزها','Pinned currency shortcuts')}">
  <div class="q53-currency-strip-head"><div><span class="q53-strip-kicker"><span class="q54-pulse-dot"></span> ${gt('مجموعه منتخب شما','YOUR CURRENCY COLLECTION')}</span><h3>${gt('ارزهای منتخب','Pinned currencies')} <small>${pins.length} / ${Object.keys(CURRENCIES).length}</small></h3></div>${showManage?`<button class="btn sm secondary" data-action="nav" data-page="fx-market">${icon('transfer',15)} ${gt('مدیریت ارزها','Manage currencies')}</button>`:''}</div>
  <p class="q54-pinned-hint">${subtitle}: <b>${esc(localizedCurrency(target))} (${esc(target)})</b> · ${gt('ستاره‌ها جداگانه قابل حذف هستند','Use the star button to unpin')}</p>
  <div class="q53-currency-pills" role="group" aria-label="${gt('انتخاب ارز منتخب','Choose a pinned currency')}">${pins.length?pins.map(cur=>{
   const active=cur===target,quote=cur===target?gt('ارز فعال','Active currency'):(fxConvert(1,cur,target)===null?gt('بدون نرخ معتبر','Missing valid quote'):fxMarketRateLabel(fxConvert(1,cur,target),target)+' '+localizedCurrency(target));
   return `<div class="q53-currency-pill ${active?'active':''}"><button type="button" class="q54-currency-select" data-action="currency-pick" data-currency="${cur}" aria-pressed="${active}" aria-label="${gt('انتخاب','Select')} ${esc(localizedCurrency(cur))}"><span class="q53-currency-pill-code">${esc(cur)}</span><span class="q53-currency-pill-name">${esc(localizedCurrency(cur))}</span><small>${esc(quote)}</small></button><button type="button" class="q53-pin-toggle" data-action="currency-pin-toggle" data-currency="${cur}" title="${gt('برداشتن از پین‌ها','Unpin currency')}" aria-label="${gt('برداشتن پین','Unpin')} ${esc(localizedCurrency(cur))}" aria-pressed="true">★</button></div>`;
  }).join(''):`<p class="q53-pin-empty">${gt('هنوز ارزی پین نشده؛ در بازار ارزها ستاره را انتخاب کن.','No favorites yet. Star currencies in the market.')}</p>`}</div>
 </section>`;
}
function q53PinnedManager(){
 const pins=pinnedCurrencies();
 return `<section class="panel q53-pin-panel"><div class="split-title"><div><p class="eyebrow">${gt('شخصی‌سازی','PERSONALIZE YOUR MARKET')}</p><h3>${gt('ارزهای پین‌شده','Pinned currencies')}</h3><p class="panel-sub">${gt('از ستاره کنار هر ارز در تابلوی بازار استفاده کن؛ ترتیب انتخاب‌ها حفظ می‌شود.','Star any currency in the market board. Your selection order is preserved.')}</p></div>${icon('transfer',20)}</div><div class="q53-pin-chip-wrap">${pins.length?pins.map(cur=>`<div class="q53-pin-chip"><button type="button" class="q54-chip-pick" data-action="currency-pick" data-currency="${cur}">${esc(cur)} · ${esc(localizedCurrency(cur))}</button><button type="button" class="q54-chip-remove" data-action="currency-pin-toggle" data-currency="${cur}" aria-label="${gt('برداشتن پین','Unpin')} ${esc(localizedCurrency(cur))}">×</button></div>`).join(''):`<p class="q53-pin-empty">${gt('هیچ ارزی پین نشده است.','No currencies pinned.')}</p>`}</div></section>`;
}
async function q53SetDisplayCurrency(cur){
 if(!Object.prototype.hasOwnProperty.call(CURRENCIES,cur))return;
 if(state.page==='fx-market'){
  if(fxMarketBase()===cur)return;
  state.data.settings.fxMarketBase=cur;
 }else{
  if(ws().reportCurrency===cur)return;
  ws().reportCurrency=cur;
 }
 q54RefreshFavoritesUI();
 await persist();
 q52UpdateCurrencyDisplay();
 q54RefreshFavoritesUI();
}
function q54RefreshFavoritesUI(){
 const inMarket=state.page==='fx-market',target=inMarket?fxMarketBase():ws().reportCurrency;
 const strip=document.querySelector('.v4-content .q53-currency-strip');
 if(strip){
  const compact=strip.classList.contains('compact');
  const showManage=!!strip.querySelector('[data-action="nav"][data-page="fx-market"]');
  const temp=document.createElement('template');temp.innerHTML=q53PinnedCurrenciesStrip(target,{compact,showManage});
  strip.replaceWith(temp.content.firstElementChild);
 }
 const manager=document.querySelector('.v4-content .q53-pin-panel');
 if(manager){const temp=document.createElement('template');temp.innerHTML=q53PinnedManager();manager.replaceWith(temp.content.firstElementChild);}
 if(inMarket){
  const picker=document.getElementById('fxm-base');
  if(picker)picker.value=fxMarketBase();
  updateFxMarketResults();
 }
 for(const btn of document.querySelectorAll('.v4-content .q53-currency-strip [data-action="currency-pick"]')){
  const active=btn.dataset.currency===target;
  btn.setAttribute('aria-pressed',String(active));
  btn.closest('.q53-currency-pill')?.classList.toggle('active',active);
 }
}

/* FX rates are ONLY presentation data; actual ledger entries remain in their own currencies.
   IRT is toman; IRR = 0.1 IRT. Never use the international API's official IRR quote
   as the Iranian free-market quote. Worldwide currencies use cross rates:
   1 foreign unit = (USD/IRT free-market) / (USD/foreign exchange rate).
   NerkhAra direct Tehran quotes override these estimates when available. */
const FX_EDITABLE=[...WORLD_FIAT,'USDT'];
const FX_FEATURED=['USD','USDT','EUR','AED','AFN','IQD'];
const FX_PROVIDER='نرخ‌آرا';
const FX_PROVIDER_URL='https://nerkhara.com/en/api/';
const FX_FEED_URL='https://nerkhara.com/api/v1/latest.json';
const FX_GLOBAL_PROVIDER='ExchangeRate-API';
const FX_GLOBAL_PROVIDER_URL='https://www.exchangerate-api.com';
const FX_GLOBAL_URL='https://open.er-api.com/v6/latest/USD';
const FX_INTERVAL_MS=5*60*1000,FX_STALE_MS=2*60*60*1000;
const FX_GLOBAL_INTERVAL_MS=4*60*60*1000,FX_GLOBAL_STALE_MS=36*60*60*1000;
let fxRefreshInFlight=null,fxLastFetchAttempt=0,fxLastGlobalFetchAttempt=0,fxLiveError='';
const fxMode=()=>state.data?.settings?.fxMode==='manual'?'manual':'auto';
const safeFxRate=value=>{const n=Number(value);return Number.isFinite(n)&&n>0&&n<1e15?n:null;};
const fxManualQuote=cur=>safeFxRate(state.data?.settings?.fxToIRT?.[cur]);
const fxSourceDateValue=str=>{if(typeof str!=='string'||!str)return null;const normalized=/[zZ]|[+-]\d\d:?\d\d$/.test(str)?str:str+'Z';const ms=Date.parse(normalized);return Number.isFinite(ms)?ms:null;};
const fxDirectQuote=cur=>safeFxRate(state.data?.settings?.fxAutoToIRT?.[cur]);
const fxGlobalRate=cur=>safeFxRate(state.data?.settings?.fxGlobalUsdRates?.[cur]);
const fxGlobalUpdated=()=>fxSourceDateValue(state.data?.settings?.fxGlobalUpdatedAt);
const fxSourceKind=cur=>fxDirectQuote(cur)?'direct':WORLD_FIAT.includes(cur)&&cur!=='USD'&&fxGlobalRate(cur)&&(fxDirectQuote('USD')||fxManualQuote('USD'))?'cross':'none';
const fxAutoQuote=cur=>{
 const direct=fxDirectQuote(cur);if(direct!==null)return direct;
 if(!WORLD_FIAT.includes(cur)||cur==='USD')return null;
 const usdInToman=fxDirectQuote('USD')??fxManualQuote('USD');
 const targetPerUSD=fxGlobalRate(cur);
 return usdInToman!==null&&targetPerUSD!==null?safeFxRate(usdInToman/targetPerUSD):null;
};
const fxQuote=cur=>cur==='IRT'?1:cur==='IRR'?0.1:(fxMode()==='auto'?(fxAutoQuote(cur)??fxManualQuote(cur)):fxManualQuote(cur));
const fxHasManualFallback=()=>fxMode()==='auto'&&FX_EDITABLE.some(c=>!fxAutoQuote(c)&&fxManualQuote(c));
const fxRateTime=cur=>{const settings=state.data?.settings||{};
 if(fxSourceKind(cur)==='direct')return settings.fxAutoTimes?.[cur]||null;
 if(fxSourceKind(cur)==='cross'){
  const global=fxGlobalUpdated(),usd=fxDirectQuote('USD')?fxSourceDateValue(settings.fxAutoTimes?.USD):null;
  return global!==null?new Date(usd!==null?Math.min(global,usd):global).toISOString():null;
 }
 return null;
};
const fxRateIsStale=cur=>{
 const settings=state.data?.settings||{},now=Date.now(),kind=fxSourceKind(cur);
 if(kind==='direct'){
  const updated=fxSourceDateValue(settings.fxAutoTimes?.[cur]);
  return settings.fxAutoStale?.[cur]===true||updated===null||now-updated>FX_STALE_MS;
 }
 if(kind==='cross'){
  const global=fxGlobalUpdated(),usd=fxDirectQuote('USD')?fxSourceDateValue(settings.fxAutoTimes?.USD):null;
  return global===null||now-global>FX_GLOBAL_STALE_MS||(usd!==null&&(now-usd>FX_STALE_MS||settings.fxAutoStale?.USD===true));
 }
 return false;
};
function fxSourceStatus(){
 if(fxMode()==='manual')return {label:'نرخ دستی',stale:false,age:null,source:'manual'};
 const current=FX_EDITABLE.filter(c=>fxAutoQuote(c)!==null);
 if(!current.length){const global=fxGlobalUpdated();if(global!==null)return {label:'نرخ جهانی موجود است؛ نرخ دلار آزاد برای تبدیل به تومان لازم است',stale:Date.now()-global>FX_GLOBAL_STALE_MS,age:Date.now()-global,source:'global'};return {label:'هنوز نرخ آنلاین دریافت نشده',stale:true,age:null,source:'none'};}
 const times=current.map(fxRateTime).map(fxSourceDateValue).filter(v=>v!==null);
 const age=times.length?Math.max(0,Date.now()-Math.min(...times)):null;
 const stale=current.some(fxRateIsStale);
 return {label:stale?'برخی نرخ‌ها قدیمی‌اند':'نرخ‌های آنلاین و ترکیبی',stale,age,source:'auto',oldest:times.length?Math.min(...times):null};
}
function fxUpdatedLabel(value){const ms=fxSourceDateValue(value);return ms===null?'نامشخص':new Intl.DateTimeFormat(locale()==='en'?'en-GB':'fa-IR',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(ms));}
async function fxGetJson(url,controller){const response=await fetch(url,{method:'GET',cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('پاسخ '+response.status);return response.json();}
async function refreshFxRates({force=false,silent=true}={}){
 if(!state.data||state.locked||fxMode()!=='auto')return;
 if(fxRefreshInFlight)return fxRefreshInFlight;
 const now=Date.now();
 const localDue=force||now-fxLastFetchAttempt>=FX_INTERVAL_MS;
 const globalDue=(now-fxLastGlobalFetchAttempt>=FX_GLOBAL_INTERVAL_MS)&&
  (!state.data.settings.fxGlobalReceivedAt||now-fxSourceDateValue(state.data.settings.fxGlobalReceivedAt)>=FX_GLOBAL_INTERVAL_MS);
 // The free international feed updates once daily; force does NOT bypass its cooldown.
 if(!localDue&&!globalDue)return;
 if(localDue)fxLastFetchAttempt=now;
 if(globalDue)fxLastGlobalFetchAttempt=now;
 fxRefreshInFlight=(async()=>{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  const responses=await Promise.allSettled([
   localDue?fxGetJson(FX_FEED_URL,controller):Promise.resolve(null),
   globalDue?fxGetJson(FX_GLOBAL_URL,controller):Promise.resolve(null)
  ]);
  const settings=state.data.settings;let gotLocal=false,gotGlobal=false;const errors=[];
  try{
   if(localDue){
    const response=responses[0];
    if(response.status==='fulfilled'){
     const data=response.value;
     if(data?.api==='nerkhara/v1'&&Array.isArray(data.items)){
      const mapped={},times={},changes={},stale={};
      for(const item of data.items){
       const currency=String(item?.id||'').toUpperCase();
       if(!FX_EDITABLE.includes(currency)||item.unit!=='IRT'||typeof item.price!=='number')continue;
       const rate=safeFxRate(item.price),updated=fxSourceDateValue(item.updated_utc);
       if(rate===null||updated===null||updated>Date.now()+24*60*60*1000)continue;
       mapped[currency]=rate;times[currency]=new Date(updated).toISOString();
       stale[currency]=item.stale===true;
       if(typeof item.change_pct==='number'&&Number.isFinite(item.change_pct))changes[currency]=item.change_pct;
      }
      if(Object.keys(mapped).length){
       settings.fxAutoToIRT={...(settings.fxAutoToIRT||{}),...mapped};
       settings.fxAutoTimes={...(settings.fxAutoTimes||{}),...times};
       settings.fxAutoStale={...(settings.fxAutoStale||{}),...stale};
       settings.fxAutoChanges={...(settings.fxAutoChanges||{}),...changes};
       settings.fxAutoReceivedAt=new Date().toISOString();gotLocal=true;
      }else errors.push('نرخ مستقیم معتبری دریافت نشد');
     }else errors.push('قالب داده بازار آزاد تغییر کرده است');
    }else errors.push('بازار آزاد: '+(response.reason?.message||'عدم اتصال'));
   }
   if(globalDue){
    const response=responses[1];
    if(response.status==='fulfilled'){
     const data=response.value,stamp=Number(data?.time_last_update_unix)*1000;
     if(data?.result==='success'&&data.base_code==='USD'&&
       Number.isFinite(stamp)&&stamp>Date.now()-15*86400000&&stamp<Date.now()+86400000&&
       data.rates&&typeof data.rates==='object'){
      const mapped={};
      for(const c of WORLD_FIAT){const r=safeFxRate(data.rates[c]);if(r!==null)mapped[c]=r;}
      if(Object.keys(mapped).length>=25&&Math.abs(mapped.USD-1)<0.000001){
       settings.fxGlobalUsdRates={...(settings.fxGlobalUsdRates||{}),...mapped};
       settings.fxGlobalUpdatedAt=new Date(stamp).toISOString();
       settings.fxGlobalReceivedAt=new Date().toISOString();gotGlobal=true;
      }else errors.push('پوشش نرخ‌های جهانی ناقص است');
     }else errors.push('ساختار یا تاریخ نرخ جهانی نامعتبر است');
    }else errors.push('نرخ جهانی: '+(response.reason?.message||'عدم اتصال'));
   }
   fxLiveError=errors.join('؛ ');
   if(gotLocal||gotGlobal){await persist();if(!silent)toast('نرخ‌ها به‌روزرسانی شدند؛ مبالغ اصلی حساب‌ها حفظ شدند.');}
   else if(!silent)toast('دریافت نرخ انجام نشد؛ نرخ‌های ذخیره‌شده یا دستی حفظ شدند.');
   if((gotLocal||gotGlobal)&&!document.activeElement?.closest?.('#fx-rates-form'))renderShell();
  }finally{clearTimeout(timeout);fxRefreshInFlight=null;}
 })();
 return fxRefreshInFlight;
}
function fxConvert(amount,from,to){
 const value=Number(amount);if(!Number.isFinite(value)||!CURRENCIES[from]||!CURRENCIES[to])return null;
 if(from===to)return value;
 const a=fxQuote(from),b=fxQuote(to);
 if(a!==null&&b!==null&&b>0)return value*a/b;
 // If the Iran free-market anchor is missing, fiat-to-fiat conversion can still
 // use the international USD cross rates; conversions to IRT/IRR remain unknown.
 if(fxMode()==='auto'&&WORLD_FIAT.includes(from)&&WORLD_FIAT.includes(to)){
  const rFrom=fxGlobalRate(from),rTo=fxGlobalRate(to);
  if(rFrom!==null&&rTo!==null)return value*rTo/rFrom;
 }
 return null;
}
function fxMissingText(codes){const unique=[...new Set(codes)].filter(Boolean);return unique.length?'برای تبدیل '+unique.map(c=>CURRENCIES[c]||c).join('، ')+' نرخ ثبت نشده است.':'';}
function fxBalancesSummary(target,balances=accountBalances()){
 let sum=0;const missing=[];
 for(const a of ws().accounts){const amount=Number(balances.get(a.id))||0;if(!amount)continue;
 const n=fxConvert(amount,a.currency,target);if(n===null)missing.push(a.currency);else sum+=n;
 }
 return {total:missing.length?null:sum,missing:[...new Set(missing)]};
}
function fxHint(missing){return `<div class="fx-notice" role="note">${icon('info',17)} <span>${esc(fxMissingText(missing))} نرخ‌های استفاده‌نشده را در تنظیمات بررسی کن؛ تا نرخ کامل نشود موجودی کل نشان داده نمی‌شود.</span><button class="btn sm secondary" data-action="nav" data-page="settings">مدیریت نرخ‌ها</button></div>`;}
function fxRateNotice(){const status=fxSourceStatus(),s=state.data.settings;
 if(fxMode()==='manual')return `<p class="fx-disclaimer">حالت نرخ دستی فعال است. ارزش معادل دارایی‌ها تقریبی است و موجودی اصلی حساب‌ها تغییر نمی‌کند.</p>`;
 const when=s.fxAutoTimes?.USD?fxUpdatedLabel(s.fxAutoTimes.USD):'نامشخص';
 const global=s.fxGlobalUpdatedAt?fxUpdatedLabel(s.fxGlobalUpdatedAt):'هنوز دریافت نشده';
 return `<div class="fx-live-status ${status.stale?'is-stale':''}" role="status"><span class="fx-live-indicator"></span><span><b>${esc(status.label)}</b><small>دلار بازار آزاد: ${esc(when)} · نرخ جهانی: ${esc(global)}${fxHasManualFallback()?' · بعضی نرخ‌ها دستی هستند.':''}${fxLiveError?' · خطای اتصال: '+esc(fxLiveError):''} · <a href="${FX_GLOBAL_PROVIDER_URL}" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a></small></span><button class="btn sm secondary" data-action="fx-refresh">${icon('transfer',14)} تازه‌سازی</button></div>`;
}
function fxBalanceLabel(amount,from,target){
 const value=fxConvert(amount,from,target);
 return value===null?`<span class="fx-unavailable">نیاز به نرخ تبدیل</span>`:`<strong>${money(value,target)} ${esc(CURRENCIES[target])}</strong>`;
}
/* QABILE 6.5 / Performance Engine
   One read-only financial index for each synchronous page render. Never cache across
   saves, calendar changes, FX updates, tab-conflict recovery, or ledger mutations.
   The IndexedDB schema and accounting equations are unchanged. */
let q65ActiveIndex=null, q65RenderDepth=0;
function q65Scoped(fn){
 const owner=q65RenderDepth===0;
 if(owner)q65ActiveIndex=null;
 q65RenderDepth++;
 try{return fn();}
 finally{q65RenderDepth--;if(owner)q65ActiveIndex=null;}
}
function q65CreateIndex(){
 const book=ws(),byMonth=new Map(),expensesByMonth=new Map(),accounts=new Map((book.accounts||[]).map(a=>[a.id,a.currency]));
 const dates=new Map();
 const getMonth=date=>{if(typeof date!=='string')return '';if(!dates.has(date))dates.set(date,calendarMonthKey(date));return dates.get(date);};
 const row=(month,cur)=>{if(!byMonth.has(month))byMonth.set(month,new Map());const group=byMonth.get(month);if(!group.has(cur))group.set(cur,{income:0,expense:0,capitalIn:0,capitalOut:0,settleIn:0,settleOut:0});return group.get(cur);};
 for(const t of book.transactions||[]){
  if(!t||!TX_TYPES[t.type]||t.type==='transfer'||typeof t.amount!=='number'||!Number.isFinite(t.amount)||t.amount<=0)continue;
  const cur=accounts.get(t.accountId),month=getMonth(t.date);
  if(!cur||!month)continue;
  const field={income:'income',expense:'expense',capital_in:'capitalIn',capital_out:'capitalOut'}[t.type];
  if(!field)continue;
  row(month,cur)[field]+=t.amount;
  if(t.type==='expense'){
   if(!expensesByMonth.has(month))expensesByMonth.set(month,[]);
   expensesByMonth.get(month).push({currency:cur,category:t.category||'بدون دسته',amount:t.amount});
  }
 }
 for(const d of book.debts||[]){
  // Match historical per-month settlement-ID deduplication semantics.
  const seen=new Set();
  for(const entry of d.settlements||[]){
   if(!entry||!isISODate(entry.date)||typeof entry.amount!=='number'||!Number.isFinite(entry.amount)||entry.amount<=0)continue;
   const month=getMonth(entry.date);if(!month)continue;
   const key=month+'|'+String(entry.id||'');if(entry.id&&seen.has(key))continue;if(entry.id)seen.add(key);
   if(d.direction==='receivable')row(month,d.currency).settleIn+=entry.amount;
   else if(d.direction==='payable')row(month,d.currency).settleOut+=entry.amount;
  }
 }
 const seenCheckIds=new Set();
 for(const c of book.checks||[]){
  if(!c||seenCheckIds.has(c.id))continue;seenCheckIds.add(c.id);
  if(c.status!=='cleared'||c.debtId||!c.clearedDate||!isISODate(c.clearedDate)||typeof c.amount!=='number'||!Number.isFinite(c.amount)||c.amount<=0)continue;
  const month=getMonth(c.clearedDate);if(!month)continue;
  const field={income:'income',expense:'expense',capital_in:'capitalIn',capital_out:'capitalOut'}[checkAccountingType(c)];
  if(field)row(month,c.currency)[field]+=c.amount;
 }
 return {byMonth,expensesByMonth,views:new Map(),categoryViews:new Map()};
}
function q65Index(){
 if(!q65ActiveIndex)q65ActiveIndex=q65CreateIndex();
 return q65ActiveIndex;
}
function monthSummaryView(month,target){return q65Scoped(()=>{
 const index=q65Index(),cacheKey=month+'|'+target;
 if(index.views.has(cacheKey))return index.views.get(cacheKey);
 const result={income:0,expense:0,capitalIn:0,capitalOut:0,settleIn:0,settleOut:0},missing=[];
 for(const [from,native] of index.byMonth.get(month)||[]){
  for(const key of Object.keys(result)){
   const amount=native[key];if(!amount)continue;
   const converted=fxConvert(amount,from,target);
   if(converted===null)missing.push(from);else result[key]+=converted;
  }
 }
 result.net=result.income-result.expense;
 result.cashFlow=result.net+result.capitalIn-result.capitalOut+result.settleIn-result.settleOut;
 result.missing=[...new Set(missing)];result.incomplete=result.missing.length>0;
 index.views.set(cacheKey,result);return result;
});}
function spendByCategoryView(month,target){return q65Scoped(()=>{
 const index=q65Index(),key=month+'|'+target;
 if(index.categoryViews.has(key))return index.categoryViews.get(key);
 const totals=new Map(),missing=[];
 for(const t of index.expensesByMonth.get(month)||[]){
  const value=fxConvert(t.amount,t.currency,target);
  if(value===null){missing.push(t.currency);continue;}
  totals.set(t.category,(totals.get(t.category)||0)+value);
 }
 const result={rows:[...totals.entries()].sort((a,b)=>b[1]-a[1]),missing:[...new Set(missing)]};
 index.categoryViews.set(key,result);return result;
});}
function fxAutoCard(c){const quote=fxAutoQuote(c),fallback=fxManualQuote(c),active=fxQuote(c),kind=fxSourceKind(c),time=fxRateTime(c),change=Number(state.data.settings.fxAutoChanges?.[c]);
 const source=kind==='direct'?'نرخ مستقیم بازار آزاد':kind==='cross'?'محاسبه با نرخ جهانی و دلار آزاد':fallback?'پشتیبان دستی':'ناموجود';
 const stale=kind!=='none'&&fxRateIsStale(c);
 return `<div class="fx-auto-card"><div class="fx-auto-card-top"><b>${esc(localizedCurrency(c))} <small>${c}</small></b><span class="fx-auto-source">${source}</span></div><strong>${active===null?'—':money(active,'IRT')+' تومان'}</strong><small>${quote!==null?`آخرین نرخ: ${esc(fxUpdatedLabel(time))}${stale?' · قدیمی':''}`:fallback?'نرخ دستی پشتیبان':'نرخ تبدیل موجود نیست'}</small>${kind==='direct'&&Number.isFinite(change)&&state.data.settings.fxAutoChanges?.[c]!=null?`<span class="fx-auto-change ${change<0?'down':'up'}">تغییر اعلام‌شده: ${change>0?'+':''}${change.toFixed(2)}٪</span>`:''}</div>`;
}
const fxManualField=(c,manual)=>`<label class="fx-rate-item"><span>${esc(localizedCurrency(c))} <small>${c}</small></span><div class="fx-rate-input"><span>۱ ${esc(localizedCurrency(c))} = </span><input class="field" type="text" inputmode="decimal" autocomplete="off" name="fx_${c}" value="${esc(manual[c]??'')}" placeholder="نرخ به تومان"/><span>تومان</span></div></label>`;
function renderFxSettings(){const manual=state.data.settings.fxToIRT||{},mode=fxMode(),status=fxSourceStatus(),extra=FX_EDITABLE.filter(c=>!FX_FEATURED.includes(c));return `<section class="panel spaced fx-settings-panel"><div class="split-title"><div><p class="eyebrow">نمایش چندارزی</p><h3>نرخ تبدیل ۳۱ ارز جهانی</h3><p class="panel-sub">۳۱ ارز رایج جهانی به‌علاوه تومان، ریال و تتر. تبدیل فقط نمایشی است؛ هیچ مانده یا تراکنشی تغییر نمی‌کند.</p></div>${icon('transfer',22)}</div>
 <div class="fx-source-control"><label for="fx-mode-picker">روش دریافت نرخ</label><select id="fx-mode-picker" class="select" data-action-change="fx-mode"><option value="auto" ${mode==='auto'?'selected':''}>خودکار — بازار آزاد + جهانی</option><option value="manual" ${mode==='manual'?'selected':''}>دستی — نرخ دلخواه</option></select><button type="button" class="btn secondary" data-action="fx-refresh" ${mode==='manual'?'disabled':''}>${icon('transfer',16)} دریافت نرخ جدید</button></div>
 <p class="setting-caption">قیمت‌های مستقیم دلار، تتر و ارزهای تحت پوشش از <a class="fx-provider-link" href="${FX_PROVIDER_URL}" target="_blank" rel="noopener noreferrer">${FX_PROVIDER}</a> است؛ نرخ سایر ارزها از دلار بازار آزاد و <a class="fx-provider-link" href="${FX_GLOBAL_PROVIDER_URL}" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a> محاسبه می‌شود. منبع جهانی روزانه به‌روزرسانی می‌شود و قیمت قطعی خریدوفروش نیست. نرخ افغانی و سایر ارزها ممکن است با قیمت واقعی بازار محلی اختلاف داشته باشد.</p>
 ${mode==='auto'?`<div class="fx-auto-grid">${FX_FEATURED.map(fxAutoCard).join('')}</div><details class="fx-extra-rates"><summary>نمایش نرخ ${extra.length} ارز دیگر</summary><div class="fx-auto-grid">${extra.map(fxAutoCard).join('')}</div></details>${fxRateNotice()}`:''}
 <div class="fx-manual-heading"><h4>${mode==='auto'?'نرخ‌های دستی پشتیبان':'نرخ‌های دستی'}</h4><p>هر نرخ معادل ارزش یک واحد ارز به تومان است. ۱ تومان = ۱۰ ریال. در حالت خودکار، نرخ‌های مستقیم بر نرخ جهانی محاسبه‌شده اولویت دارند.</p></div>
 <form data-form="fx-rates-form" id="fx-rates-form"><div class="fx-rate-grid">${FX_FEATURED.map(c=>fxManualField(c,manual)).join('')}</div><details class="fx-extra-rates" ${mode==='manual'?'open':''}><summary>نرخ دستی ${extra.length} ارز دیگر</summary><div class="fx-rate-grid">${extra.map(c=>fxManualField(c,manual)).join('')}</div></details>
 <div class="fx-rate-footer"><p>آخرین ثبت نرخ دستی: ${state.data.settings.fxRatesUpdatedAt?fmtDate(state.data.settings.fxRatesUpdatedAt.slice(0,10)):'هنوز ثبت نشده'} · ذخیره تمام ورودی‌های دستی حتی در بخش بسته‌شده.</p><button type="submit" class="btn primary">${icon('check',16)} ذخیره نرخ‌های دستی</button></div></form>
 <p class="setting-caption">قطع اینترنت یا در دسترس نبودن یکی از منابع، مبلغ اصلی حساب‌ها را تغییر نمی‌دهد. نرخ قبلی با هشدار قدیمی‌بودن نگه داشته می‌شود. اگر برای یک ارز هیچ نرخ معتبری وجود نداشته باشد، مجموع دارایی ناقص نمایش داده نمی‌شود.</p>
 </section>`;}


/* Currency market board 2.7. Rates are display-only and never mutate transactions. */
const FX_MARKET_FILTERS=['all','pinned','available','unavailable'];
function fxMarketBase(){const c=state.data?.settings?.fxMarketBase;return CURRENCIES[c]?c:'IRT';}
function fxMarketSource(cur,base){
 if(cur==='IRT'||cur==='IRR')return 'مبنای ثابت (۱ تومان = ۱۰ ریال)';
 if(fxMode()==='manual')return fxManualQuote(cur)!==null?'نرخ ثبت‌شده دستی':'بدون نرخ';
 if(fxDirectQuote(cur)!==null)return 'بازار آزاد تهران';
 if(cur==='USD'&&fxManualQuote(cur)!==null)return 'پشتیبان دستی';
 if(WORLD_FIAT.includes(cur)&&fxGlobalRate(cur)!==null){
  if(fxAutoQuote(cur)!==null)return 'برآورد از نرخ جهانی و دلار آزاد';
  if(WORLD_FIAT.includes(base)&&fxGlobalRate(base)!==null)return 'نرخ متقاطع جهانی';
 }
 if(fxManualQuote(cur)!==null)return 'پشتیبان دستی';
 return 'نرخ موجود نیست';
}
function fxMarketMeta(cur,base){
 const rate=fxConvert(1,cur,base);
 const source=fxMarketSource(cur,base);
 const targetKind=fxSourceKind(base),kind=fxSourceKind(cur);
 const usesManual=source.includes('دستی')||(fxMode()==='auto'&&base!=='IRT'&&base!=='IRR'&&fxAutoQuote(base)===null&&fxManualQuote(base)!==null);
 const stale=(kind!=='none'&&fxRateIsStale(cur))||(targetKind!=='none'&&fxRateIsStale(base));
 let timestamp=null;
 if(cur==='IRT'||cur==='IRR')timestamp=fxRateTime(base);
 else if(kind!=='none')timestamp=fxRateTime(cur);
 else if(WORLD_FIAT.includes(cur)&&WORLD_FIAT.includes(base)&&fxGlobalRate(cur)&&fxGlobalRate(base))timestamp=state.data.settings.fxGlobalUpdatedAt||null;
 if(base!==cur&&(targetKind!=='none')&&fxRateTime(base)){
  const t1=fxSourceDateValue(timestamp),t2=fxSourceDateValue(fxRateTime(base));
  timestamp=new Date(t1===null?t2:Math.min(t1,t2)).toISOString();
 }
 const change=Number(state.data.settings.fxAutoChanges?.[cur]);
 return {rate,source,stale:stale||usesManual,timestamp,change:Number.isFinite(change)&&state.data.settings.fxAutoChanges?.[cur]!=null&&fxMode()==='auto'&&kind==='direct'?change:null};
}
function fxMarketRows(){
 const base=fxMarketBase(),q=state.fxMarketQuery.trim().toLocaleLowerCase(),filter=FX_MARKET_FILTERS.includes(state.fxMarketFilter)?state.fxMarketFilter:'all';
 return [...pinnedCurrencies(),...Object.keys(CURRENCIES).filter(c=>!isPinnedCurrency(c))].map(cur=>({cur,meta:fxMarketMeta(cur,base)})).filter(({cur,meta})=>{
  const match=(!q||cur.toLowerCase().includes(q)||localizedCurrency(cur).toLocaleLowerCase().includes(q)||CURRENCIES[cur].includes(q));
  return match&&(filter==='all'||(filter==='pinned'?isPinnedCurrency(cur):filter==='available'?meta.rate!==null:meta.rate===null));
 });
}
function fxMarketRateLabel(rate,base){if(rate===null)return '—';
 const precision=(base==='IRT'||base==='IRR')?Math.max(0,rate<1?6:rate<100?4:2):Math.max(PRECISION[base]??2,rate<0.01?8:rate<1?6:rate<10?4:2);
 return new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:Math.min(10,precision)}).format(rate);
}
function fxMarketRow({cur,meta},base){
 const valid=meta.rate!==null,display=valid?fxMarketRateLabel(meta.rate,base):'—';
 const status=!valid?'ناموجود':meta.stale?'قدیمی / ترکیبی':'دریافت‌شده';
 const stamp=meta.timestamp?'آخرین نرخ: '+fxUpdatedLabel(meta.timestamp):'زمان نرخ مشخص نیست';
 const ch=meta.change!==null?`<span class="fxm-change ${meta.change<0?'negative':'positive'}" title="تغییر اعلامی منبع بازار آزاد">${meta.change>0?'+':''}${meta.change.toFixed(2)}٪</span>`:'';
 const pinBtn=`<button type="button" class="q53-row-pin ${isPinnedCurrency(cur)?'is-pinned':''}" data-action="currency-pin-toggle" data-currency="${cur}" aria-pressed="${isPinnedCurrency(cur)}" title="${isPinnedCurrency(cur)?gt('حذف از پین‌ها','Remove from pinned currencies'):gt('پین‌کردن ارز','Pin currency')}">${isPinnedCurrency(cur)?'★':'☆'}</button>`;
 return `<article class="fxm-row ${valid?'':'fxm-unavailable'}" role="listitem" aria-label="${esc(localizedCurrency(cur))}: ${esc(display)}">
  <div class="fxm-currency"><span class="fxm-symbol">${esc(cur.slice(0,3))}</span><div><strong>${esc(localizedCurrency(cur))}</strong><small>${esc(cur)}</small></div></div>
  <div class="fxm-quote"><strong class="${valid?'':'fxm-dash'}" dir="ltr">${display}</strong><span>${valid?esc(localizedCurrency(base)):'نرخ در دسترس نیست'}</span>${ch}</div>
  <div class="fxm-meta"><span class="fxm-source">${esc(meta.source)}</span><small>${valid&&cur===base?'ارز مبنا':esc(stamp)}</small><span class="fxm-status ${!valid?'missing':meta.stale?'stale':'ok'}">${status}</span></div>
  <div class="q53-row-pin-wrap">${pinBtn}</div>
 </article>`;
}
function fxMarketCounts(){const all=Object.keys(CURRENCIES).map(c=>fxMarketMeta(c,fxMarketBase()));return {all:all.length,available:all.filter(x=>x.rate!==null).length,unavailable:all.filter(x=>x.rate===null).length,stale:all.filter(x=>x.rate!==null&&x.stale).length};}
function fxMarketResults(){const rows=fxMarketRows();const base=fxMarketBase();return rows.length?rows.map(r=>fxMarketRow(r,base)).join(''):'<div class="fxm-empty">ارزی با این شرایط پیدا نشد؛ جست‌وجو یا فیلتر را تغییر بده.</div>';}
function updateFxMarketResults(){
 if(state.page!=='fx-market')return;
 const list=document.getElementById('fxm-list');if(list)list.innerHTML=fxMarketResults();
 const count=document.getElementById('fxm-result-count');if(count)count.textContent=String(fxMarketRows().length)+' ارز';
 document.querySelectorAll('[data-action="fx-market-filter"]').forEach(el=>{const yes=el.dataset.value===state.fxMarketFilter;el.classList.toggle('selected',yes);el.setAttribute('aria-pressed',String(yes));});
}
function renderFxMarket(){
 const base=fxMarketBase(),counts=fxMarketCounts(),mode=fxMode(),status=fxSourceStatus();
 return `<div class="fxm-market">
 <section class="fxm-hero" aria-labelledby="fxm-heading">
  <div class="fxm-hero-copy"><span class="fxm-eyebrow">QABILE · CURRENCY MARKET</span><h2 id="fxm-heading">تابلوی نرخ ارزها</h2><p>قیمت نمایشی تمام ${counts.all} ارز حساب‌یار، با نرخ‌های بازار آزاد و مرجع جهانی؛ بدون تغییر موجودی یا تراکنش‌ها.</p><div class="fxm-hero-tags"><span>${mode==='auto'?'دریافت خودکار فعال':'حالت نرخ دستی'}</span><span>${esc(status.label)}</span></div></div>
  <div class="fxm-hero-actions"><button class="btn primary" data-action="fx-refresh" ${mode==='manual'?'disabled title="ابتدا حالت خودکار را در تنظیمات فعال کن"':''}>${icon('transfer',17)} دریافت آخرین نرخ</button><button class="btn secondary" data-action="nav" data-page="settings">${icon('settings',17)} تنظیمات نرخ</button></div>
 </section>
 <div class="fxm-kpis" aria-label="خلاصه پوشش نرخ‌ها"><div class="fxm-kpi"><span>کل ارزها</span><strong>${counts.all}</strong></div><div class="fxm-kpi"><span>دارای نرخ</span><strong>${counts.available}</strong></div><div class="fxm-kpi"><span>بدون نرخ</span><strong>${counts.unavailable}</strong></div><div class="fxm-kpi"><span>قدیمی یا ترکیبی</span><strong>${counts.stale}</strong></div></div>
 ${q53PinnedCurrenciesStrip(fxMarketBase(),{showManage:false})}<section class="panel fxm-panel"><div class="fxm-controls"><div class="fxm-control"><label for="fxm-base">نمایش قیمت هر واحد به</label><select class="select" id="fxm-base" data-action-change="fx-market-base">${currencyOptions(base)}</select></div><div class="fxm-control"><label for="fxm-search">جست‌وجوی ارز</label><div class="fxm-search-wrap">${icon('search',18)}<input id="fxm-search" class="field" type="search" data-fx-market-search autocomplete="off" placeholder="نام ارز یا کد مثل USD، IQD" value="${esc(state.fxMarketQuery)}"/></div></div></div>
 <div class="fxm-tabs" role="group" aria-label="فیلتر نرخ‌ها"><button data-action="fx-market-filter" data-value="all" class="${state.fxMarketFilter==='all'?'selected':''}" aria-pressed="${state.fxMarketFilter==='all'}">همه ارزها</button><button data-action="fx-market-filter" data-value="pinned" class="${state.fxMarketFilter==='pinned'?'selected':''}" aria-pressed="${state.fxMarketFilter==='pinned'}">★ ${gt('منتخب‌ها','Favorites')}</button><button data-action="fx-market-filter" data-value="available" class="${state.fxMarketFilter==='available'?'selected':''}" aria-pressed="${state.fxMarketFilter==='available'}">دارای نرخ</button><button data-action="fx-market-filter" data-value="unavailable" class="${state.fxMarketFilter==='unavailable'?'selected':''}" aria-pressed="${state.fxMarketFilter==='unavailable'}">فاقد نرخ</button><span id="fxm-result-count" aria-live="polite">${fxMarketRows().length} ارز</span></div>
 <div class="fxm-table-heading"><span>ارز</span><span>قیمت یک واحد</span><span>منبع و به‌روزرسانی</span></div>
 <div class="fxm-list" id="fxm-list" role="list">${fxMarketResults()}</div>
 </section>
 <section class="fxm-disclaimer" role="note">${icon('info',19)} <div><strong>اطلاعات نرخ‌ها</strong><p>منبع مستقیم: نرخ‌آرا (بازار آزاد تهران). سایر ارزها ممکن است از نرخ دلار آزاد و نرخ جهانی برآورد شوند. نرخ جهانی معمولاً روزانه منتشر می‌شود؛ برنامه هنگام باز بودن، نرخ بازار آزاد را هر پنج دقیقه بررسی می‌کند. نبود نرخ با خط تیره مشخص می‌شود و نرخ‌های ذخیره‌شده ممکن است قدیمی باشند. این قیمت‌ها پیشنهاد خریدوفروش نیستند.</p>${fxRateNotice()}</div></section>
 </div>`;
}

const typeLabel=t=>{const v=TX_TYPES[t]||({settle_in:'دریافت طلب',settle_out:'پرداخت بدهی',check_in:'وصول چک',check_out:'پرداخت چک'}[t]||'تراکنش');return locale()==='en'?window.HY_I18N?.translate(v)||v:v};
const typeColor=t=>['income','capital_in','settle_in','check_in'].includes(t)?'color-green':['expense','capital_out','settle_out','check_out'].includes(t)?'color-red':'color-accent';
const defaultCategories=kind=>kind==='personal'?{income:['حقوق','پروژه و فریلنسری','هدیه','سود سرمایه‌گذاری','سایر درآمدها'],expense:['خوراک','مسکن','قبوض','حمل‌ونقل','سلامت','آموزش','تفریح','خرید شخصی','سایر هزینه‌ها']}:{income:['فروش','خدمات','کمیسیون','درآمد پروژه','سایر درآمدها'],expense:['حقوق کارکنان','اجاره','تبلیغات','تجهیزات','مواد اولیه','نرم‌افزار','حمل‌ونقل','مالیات','سایر هزینه‌ها']};
const newWorkspace=kind=>({accounts:[],transactions:[],debts:[],checks:[],recurring:[],goals:[],customReminders:[],goldWallet:{lots:[],trades:[]},bankInbox:[],budgets:[],categories:defaultCategories(kind),reportCurrency:'IRT'});
const newData=()=>({version:1,createdAt:new Date().toISOString(),settings:{theme:'studio',visualEffects:'full',calendar:'persian',lastBackup:null},workspaces:{personal:newWorkspace('personal'),business:newWorkspace('business')}});
const THEME_OPTIONS=[[
  'studio','استودیوی روشن','سفید گرم، سرمه‌ای و آبی آرام'],
  ['night','شبِ ابریشمی','سرمه‌ای عمیق + فیروزه‌ای دودی، دقیق و آینده‌نگر'],
  ['sage','آرامشِ سبز','سبز مریم‌گلی + ذغالی زیتونی، آرام و بالغ'],
  ['obsidian','آبسیدینِ طلایی','مشکی آبسیدین + طلایی شامپاینی، لوکس و قدرتمند'],
  ['platinum','پلاتینِ مه‌آلود','نقره‌ای پلاتینی + آبی یخی، روشن و مهندسی‌شده'],
  ['royal','یاقوتِ سلطنتی','نیلی سلطنتی + آبی برقی، عمیق و باصلابت'],
  ['rose','رز نوآر','زرشکی عمیق + رزگلد، گرم و مجلل'],
  ['emerald','زمرد اشرافی','زمرد تیره + نقره‌ای سرد، حرفه‌ای و ممتاز'],
  ['sand','شنِ ابریشمی','کرم ابریشمی + موکا، گرم و لوکس'],
  ['velvet','مشکی مخملی','گرافیت مخملی + نقره‌ای مات، صنعتی و لطیف'],
  ['violet','بنفش مه‌آلود','بنفش دودی + یاسی مه‌آلود، هنری و آرام'],
  ['aurora','شفق قطبی','سرمه‌ای نیمه‌شب + سبزآبی شفق، سینمایی و زنده']
];
const state={data:null,workspace:'personal',page:'intelligence',intelligenceRange:6,privacy:false,filter:{q:'',type:'all',account:'all',from:'',to:''},reportMonth:jalaliKey(today()),debtFilter:'all',checkFilter:'all',reminderAll:false,reminderShowCompleted:false,locked:false,pinAttempts:0,pinBlockedUntil:0,backgroundAt:0,checkImagesRemoved:{front:false,back:false},guideQuery:'',guideGroup:'all',tourActive:false,tourStep:-1,menu:false,modal:null,receiptRemoved:false,storageError:false,fxMarketQuery:'',fxMarketFilter:'all',q50SearchQuery:'',q50SearchKind:'all',q50Scenario:{initial:'0',monthly:'1000000',months:'12'}};
let idb, saveQueue=Promise.resolve(), lastConfirmedJSON=null, lastSeenRevision=0, storageConflict=false;
// Compatible, idempotent migrations for backups and existing IndexedDB data.
// This function never changes an account balance or historical transaction amount.
function ensureDataDefaults(data){
 if(!data?.workspaces?.personal||!data?.workspaces?.business)throw Error('ساختار داده معتبر نیست.');
 if(!data.settings||typeof data.settings!=='object'||Array.isArray(data.settings))data.settings={};
 for(const w of Object.values(data.workspaces)){
  if(!w.budgets)w.budgets=[];
  if(!Array.isArray(w.bankInbox))w.bankInbox=[];
  for(const key of ['checks','recurring','goals','customReminders'])if(!Array.isArray(w[key]))w[key]=[];
  if(!w.goldWallet||typeof w.goldWallet!=='object'||Array.isArray(w.goldWallet))w.goldWallet={lots:[],trades:[]};
  for(const k of ['lots','trades'])if(!Array.isArray(w.goldWallet[k]))w.goldWallet[k]=[];
  if(!CURRENCIES[w.reportCurrency])w.reportCurrency='IRT';
 }
 const s=data.settings;
 s.theme=({dark:'night',light:'studio',burgundy:'sage'}[s.theme]||s.theme);
 s.theme=THEME_OPTIONS.some(t=>t[0]===s.theme)?s.theme:'studio';
 s.language=s.language==='en'?'en':'fa';
 s.calendar=CALENDAR_IDS.includes(s.calendar)?s.calendar:(s.language==='en'?'gregorian':'persian');
 s.visualEffects=FX_MODES.includes(s.visualEffects)?s.visualEffects:'subtle';
 s.fxToIRT=s.fxToIRT&&typeof s.fxToIRT==='object'&&!Array.isArray(s.fxToIRT)?s.fxToIRT:{};
 s.fxMode=s.fxMode==='manual'?'manual':'auto';
 s.fxMarketBase=CURRENCIES[s.fxMarketBase]?s.fxMarketBase:'IRT';
 s.goldMode=s.goldMode==='manual'?'manual':'auto';
 s.goldRates=s.goldRates&&typeof s.goldRates==='object'&&!Array.isArray(s.goldRates)?s.goldRates:{};
 for(const key of ['fxAutoToIRT','fxAutoTimes','fxAutoStale','fxAutoChanges','fxGlobalUsdRates'])if(!s[key]||typeof s[key]!=='object'||Array.isArray(s[key]))s[key]={};
 s.reminderDays=REMINDER_CHOICES.includes(Number(s.reminderDays))?Number(s.reminderDays):7;
 normalizePinnedCurrencies(s);
 return data;
}

function dbOpen(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function dbGet(){return new Promise((resolve,reject)=>{const r=idb.transaction(STORE,'readonly').objectStore(STORE).get(KEY);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function dbSet(value){return new Promise((resolve,reject)=>{
 const tx=idb.transaction(STORE,'readwrite'), store=tx.objectStore(STORE);let conflict=false,committedRevision=null;
 const req=store.get(KEY);req.onsuccess=()=>{
  const latest=req.result,revision=Number.isSafeInteger(latest?.__qabile_revision)?latest.__qabile_revision:0;
  if(revision!==lastSeenRevision){conflict=true;try{tx.abort()}catch(_e){}return;}
  committedRevision=revision+1;value.__qabile_revision=committedRevision;store.put(value,KEY);
 };
 req.onerror=()=>{try{tx.abort()}catch(_e){}};
 tx.oncomplete=()=>{lastSeenRevision=committedRevision;resolve();};
 tx.onerror=()=>reject(tx.error||Error('خطای ذخیره‌سازی'));
 tx.onabort=()=>reject(conflict?Object.assign(Error('دفتر در تب دیگری تغییر کرده است. قبل از ادامه، صفحه را تازه‌سازی کن؛ هیچ داده جدیدی روی نسخه دیگر نوشته نشد.'),{code:'LEDGER_CONFLICT'}):tx.error||Error('ذخیره‌سازی لغو شد'));
})}
async function persist(){
 const snapshot=JSON.parse(JSON.stringify(state.data)), encoded=JSON.stringify(snapshot);
 saveQueue=saveQueue.catch(()=>{}).then(async()=>{await dbSet(snapshot);lastConfirmedJSON=JSON.stringify(snapshot);state.data.__qabile_revision=lastSeenRevision;});
 try{await saveQueue;state.storageError=false}
 catch(e){
  // The write was rejected: never keep unsaved financial edits in active memory.
  state.storageError=true;
  if(e?.code==='LEDGER_CONFLICT')storageConflict=true;
  if(lastConfirmedJSON!==null)state.data=JSON.parse(lastConfirmedJSON);
  console.error(e);
  try{renderShell()}catch(_renderError){}
  if(e?.code==='LEDGER_CONFLICT')throw e;
  throw new Error('ذخیره انجام نشد؛ تغییر اخیر اعمال نشد. فضای ذخیره‌سازی یا مجوز مرورگر را بررسی کن.');
 }
}
const ask=msg=>window.confirm(locale()==='en'?(window.HY_I18N?.translate(msg)||msg):msg);
const ws=()=>state.data.workspaces[state.workspace];
const allAccounts=()=>ws().accounts;
const findAccount=id=>ws().accounts.find(a=>a.id===id);
const accountName=id=>findAccount(id)?.name||'حساب حذف‌شده';
const remaining=d=>Math.max(0,Number((d.amount-(d.settlements||[]).reduce((sum,s)=>sum+Number(s.amount),0)).toFixed(4)));
const debtPaid=d=>(d.settlements||[]).reduce((sum,s)=>sum+Number(s.amount),0);
const isISODate=d=>window.QabileSafety?.strictDate(d)??false;
const addMonths=(date,n=1)=>{const [y,m,d]=date.split('-').map(Number);const yr=y+Math.floor((m-1+n)/12),mo=((m-1+n)%12+12)%12+1;const last=new Date(yr,mo,0).getDate();return `${yr}-${String(mo).padStart(2,'0')}-${String(Math.min(d,last)).padStart(2,'0')}`;};
const roundCur=(x,cur)=>Number(Number(x).toFixed(PRECISION[cur]??2));
const addMonthsAnchored=(date,anchor)=>{const [y,m]=date.split('-').map(Number);const nextY=y+(m===12?1:0),nextM=m===12?1:m+1;const last=new Date(nextY,nextM,0).getDate();return `${nextY}-${String(nextM).padStart(2,'0')}-${String(Math.min(Number(anchor)||1,last)).padStart(2,'0')}`;};
const checkAccountingType=c=>c.treatment==='income'?'income':c.treatment==='expense'?'expense':c.direction==='incoming'?'capital_in':'capital_out';
function installmentSchedule(d){const count=Number(d.installmentCount)||0;if(!count||!isISODate(d.installmentStart))return [];const precision=PRECISION[d.currency]??2;let allocated=0,paid=debtPaid(d);return Array.from({length:count},(_,i)=>{const amount=i===count-1?roundCur(d.amount-allocated,d.currency):Number((d.amount/count).toFixed(precision));allocated=roundCur(allocated+amount,d.currency);const paidHere=Math.max(0,Math.min(amount,paid));paid=roundCur(paid-paidHere,d.currency);return {number:i+1,date:addMonths(d.installmentStart,i),amount,paid:paidHere,remaining:roundCur(amount-paidHere,d.currency)};});}
function accountMovements(accountId){const entries=[];for(const t of ws().transactions){if(t.type==='transfer'){if(t.fromAccountId===accountId)entries.push({date:t.date,amount:-Number(t.amount),label:'انتقال به '+accountName(t.toAccountId),ref:t.id});if(t.toAccountId===accountId)entries.push({date:t.date,amount:Number(t.receivedAmount??t.amount),label:'انتقال از '+accountName(t.fromAccountId),ref:t.id});}else if(t.accountId===accountId){entries.push({date:t.date,amount:((t.type==='income'||t.type==='capital_in')?1:-1)*Number(t.amount),label:typeLabel(t.type)+(t.party?' · '+t.party:''),ref:t.id});}}
for(const d of ws().debts)for(const t of d.settlements||[])if(t.accountId===accountId)entries.push({date:t.date,amount:(d.direction==='receivable'?1:-1)*Number(t.amount),label:(d.direction==='receivable'?'وصول طلب':'پرداخت بدهی')+' · '+d.person,ref:t.id});
for(const c of ws().checks||[])if(c.status==='cleared'&&!c.debtId&&c.accountId===accountId)entries.push({date:c.clearedDate||c.dueDate,amount:(c.direction==='incoming'?1:-1)*Number(c.amount),label:'چک '+c.number+' · '+c.party,ref:c.id});
return entries.sort((a,b)=>b.date.localeCompare(a.date));}

function accountBalances(){
 const book=ws(),balances=new Map(book.accounts.map(a=>[a.id,Number.isFinite(a.openingBalance)?a.openingBalance:NaN]));
 const finitePositive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
 const add=(id,delta)=>{if(balances.has(id)&&Number.isFinite(delta))balances.set(id,balances.get(id)+delta);};
 for(const t of book.transactions){
  if(!finitePositive(t.amount)||!TX_TYPES[t.type])continue;
  if(t.type==='transfer'){
   if(t.fromAccountId===t.toAccountId||!balances.has(t.fromAccountId)||!balances.has(t.toAccountId))continue;
   const received=t.receivedAmount===undefined?t.amount:t.receivedAmount;
   if(!finitePositive(received))continue;
   add(t.fromAccountId,-t.amount);add(t.toAccountId,received);
  }else if(balances.has(t.accountId))add(t.accountId,((t.type==='income'||t.type==='capital_in')?1:-1)*t.amount);
 }
 for(const d of book.debts){
  if(!['payable','receivable'].includes(d.direction))continue;
  const seenSettlements=new Set();
  for(const t of d.settlements||[]){
   if(!t||!finitePositive(t.amount)||!isISODate(t.date)||t.id&&seenSettlements.has(t.id))continue;
   if(t.id)seenSettlements.add(t.id);
   add(t.accountId,(d.direction==='receivable'?1:-1)*t.amount);
  }
 }
 const seenCheckIds=new Set();
 for(const c of book.checks||[]){
  if(!c||seenCheckIds.has(c.id))continue;
  seenCheckIds.add(c.id);
  if(c.status!=='cleared'||c.debtId||!isISODate(c.clearedDate)||!finitePositive(c.amount)||!['incoming','outgoing'].includes(c.direction))continue;
  add(c.accountId,(c.direction==='incoming'?1:-1)*c.amount);
 }
 for(const a of book.accounts)balances.set(a.id,Number.isFinite(balances.get(a.id))?roundCur(balances.get(a.id),a.currency):NaN);
 return balances;
}

function monthSummary(month,cur){return q65Scoped(()=>{
 const s=q65Index().byMonth.get(month)?.get(cur)||{income:0,expense:0,capitalIn:0,capitalOut:0,settleIn:0,settleOut:0};
 const {income,expense,capitalIn,capitalOut,settleIn,settleOut}=s;
 return {income,expense,capitalIn,capitalOut,settleIn,settleOut,net:income-expense,cashFlow:income-expense+capitalIn-capitalOut+settleIn-settleOut};
});}
function recentMonths(n){const j=calendarParts(today()),current=j.year*12+j.month-1,r=[];for(let i=n-1;i>=0;i--){const value=current-i,y=Math.floor(value/12),m=value%12+1;r.push(`${y}-${String(m).padStart(2,'0')}`)}return r}
function activityRows(){const rows=ws().transactions.map(t=>({...t,kind:'tx'}));for(const d of ws().debts)for(const s of d.settlements||[])rows.push({id:s.id,date:s.date,type:d.direction==='receivable'?'settle_in':'settle_out',amount:s.amount,accountId:s.accountId,category:'بدهی و طلب',party:d.person,note:s.note,kind:'settlement',debtId:d.id});const seenActivityChecks=new Set();for(const c of ws().checks||[])if(c&&c.status==='cleared'&&!c.debtId&&c.clearedDate&&isISODate(c.clearedDate)&&typeof c.amount==='number'&&Number.isFinite(c.amount)&&c.amount>0&&!seenActivityChecks.has(c.id)){seenActivityChecks.add(c.id);rows.push({id:c.id,date:c.clearedDate,type:checkAccountingType(c),amount:c.amount,accountId:c.accountId,category:'چک',party:c.party,note:'چک شماره '+c.number,kind:'check',checkId:c.id});}
return rows.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.time||'').localeCompare(a.time||'')||(b.createdAt||'').localeCompare(a.createdAt||''))}
function baseSelectAccounts(selected='',currency='',exclude=''){const filtered=ws().accounts.filter(a=>(!currency||a.currency===currency)&&a.id!==exclude);return `<option value="">انتخاب حساب</option>`+filtered.map(a=>`<option value="${a.id}" ${a.id===selected?'selected':''}>${esc(a.name)} · ${esc(CURRENCIES[a.currency])}</option>`).join('')}
function empty(title,subtitle,action='',label=''){return `<div class="empty"><div class="empty-art"><span class="empty-orbit orbit-one"></span><span class="empty-orbit orbit-two"></span><span class="empty-core">${icon('wallets',32)}</span></div><h4>${esc(title)}</h4><p>${esc(subtitle)}</p>${action?`<button class="btn primary" data-action="${action}">${icon('plus',16)} ${esc(label)}</button>`:''}</div>`}
function toast(message){const r=document.getElementById('toast-root');const msg=String(message||'');const translated=locale()==='en'?(window.HY_I18N?.translate(msg)||msg):msg;const failure=/(نشد|خطا|اشتباه|نامعتبر|کافی نیست|مجاز نیست|failed|error|invalid)/i.test(msg);const success=!failure&&/(ثبت شد|انجام شد|ذخیره شد|ساخته شد|به‌روزرسانی شد|برگردانده شد|فعال شد|موفق|حذف شد|تغییر کرد|پاس شد)/.test(msg);r.innerHTML=`<div class="toast hy-feedback ${success?'hy-feedback-success':failure?'hy-feedback-error':'hy-feedback-info'}">${success?`<span class="hy-feedback-mark" aria-hidden="true">${icon('check',17)}</span>`:''}<span>${esc(translated)}</span></div>`;clearTimeout(toast.timer);toast.timer=setTimeout(()=>r.innerHTML='',4300)}
function navButton(id,label,ic){return `<button data-action="nav" data-page="${id}" class="nav-item ${state.page===id?'active':''}" aria-current="${state.page===id?'page':'false'}"><span class="nav-symbol">${icon(ic,20)}</span><span>${label}</span>${state.page===id?`<span class="nav-active-dot"></span>`:''}</button>`}
function workspacePicker(compact=false){return `<div class="workspace-switch ${compact?'compact':''}" role="group" aria-label="انتخاب دفتر مالی"><button class="${state.workspace==='personal'?'selected':''}" data-action="workspace" data-workspace="personal">${icon('user',17)} <span>شخصی</span></button><button class="${state.workspace==='business'?'selected':''}" data-action="workspace" data-workspace="business">${icon('briefcase',17)} <span>کسب‌وکار</span></button></div>`}
function applyThemeBranding(theme){
 // The three strokes keep the exact Journal logo geometry. Only the palette changes.
 const active=THEME_OPTIONS.some(([id])=>id===theme)?theme:'studio';
 const iconLink=document.querySelector('link[rel="icon"]');
 const appleLink=document.querySelector('link[rel="apple-touch-icon"]');
 const manifestLink=document.querySelector('link[rel="manifest"]');
 const metaTheme=document.querySelector('meta[name="theme-color"]');
 if(iconLink)iconLink.href=`themes/${active}.svg`;
 if(appleLink)appleLink.href=`themes/${active}-180.png`;
 if(manifestLink)manifestLink.href=`themes/${active}.webmanifest`;
 const browserChromeColors={studio:'#465FC7',night:'#101B2E',sage:'#347766',obsidian:'#1D1712',platinum:'#F3F5F8',royal:'#18203A',rose:'#2B1923',emerald:'#172924',sand:'#F7F1E8',velvet:'#171A1E',violet:'#201C27'};
 if(metaTheme)metaTheme.content=browserChromeColors[active];
 return active;
}
/* Hesabyar 2.3 — bilingual, contextual and interactive help. Financial data remains unchanged. */
const GUIDE_TOPICS=[
 {id:'overview',group:'start',ic:'dashboard',page:'intelligence',
  fa:['فرماندهی و نمای کلی','خلاصه موجودی، درآمد، هزینه و فعالیت‌های اخیر هر دفتر را یک‌جا ببین.', ['از منو یا نوار پایین موبایل «فرماندهی» را باز کن.','دفتر شخصی یا کسب‌وکار را انتخاب کن.','از تنظیمات یا انتخاب ارز گزارش، ارز محاسبات را مشخص کن.','کارت‌های دارایی، جریان نقدی و فعالیت‌های اخیر را بررسی کن.'],'ارزش معادل موجودی‌ها از نرخ‌های دستی تنظیمات محاسبه می‌شود؛ اگر نرخی ثبت نشده باشد مجموع نهایی نمایش داده نمی‌شود.'],
  en:['Dashboard & overview','See balances, income, expenses and recent activity for each ledger.',['Open Command Center from the menu or mobile dock.','Choose the personal or business ledger.','Set the reporting currency in Settings.','Review assets, cash flow and recent activity.'],'Cross-currency estimates use available exchange rates; do not treat indicative conversions as bank-confirmed balances.']},
 {id:'workspaces',group:'start',ic:'briefcase',page:'dashboard',
  fa:['دو دفتر مستقل','حساب‌های شخصی را از امور کسب‌وکار جدا نگه دار.', ['در بالای منوی کناری یا زیر نوار بالای موبایل، «شخصی» یا «کسب‌وکار» را انتخاب کن.','برای هر دفتر حساب‌های جداگانه بساز.','درآمد، هزینه، بدهی و بودجه را در دفتر مربوط ثبت کن.'],'تعویض دفتر، داده‌های دفتر دیگر را پاک یا جابه‌جا نمی‌کند.'],
  en:['Two separate ledgers','Keep personal and business finances separate.',['Use the Personal / Business switch in the sidebar or below the mobile header.','Create separate accounts in each ledger.','Record income, expenses, debts and budgets in the right ledger.'],'Switching ledgers never deletes or moves records from the other ledger.']},
 {id:'accounts',group:'start',ic:'wallets',page:'accounts',
  fa:['ساخت حساب و کیف پول','برای هر حساب بانکی، پول نقد یا کیف پول دیجیتال یک حساب بساز.', ['به «حساب‌ها و کیف پول‌ها» برو.','«حساب جدید» را انتخاب کن.','نام، نوع حساب و ارز آن را مشخص کن.','موجودی اولیه را وارد و ذخیره کن.'],'موجودی اولیه یعنی مبلغی که پیش از ثبت اولین تراکنش در آن حساب داشته‌ای.'],
  en:['Accounts & wallets','Create a record for every bank, cash account or digital wallet.',['Open Accounts & wallets.','Select New account.','Enter a name, account type and currency.','Enter the opening balance and save.'],'Opening balance is what you had before your first recorded transaction.']},
 {id:'transactions',group:'daily',ic:'transactions',page:'transactions',
  fa:['ثبت درآمد و هزینه','هر پولی که واقعاً به دست می‌آوری یا خرج می‌کنی ثبت کن.', ['ابتدا حداقل یک حساب بساز.','به «تراکنش‌ها» برو و «ثبت تراکنش» را بزن.','«درآمد» یا «هزینه» را انتخاب کن.','حساب، مبلغ، دسته‌بندی، تاریخ و توضیح را وارد کن.','تراکنش را ذخیره کن؛ موجودی حساب خودکار محاسبه می‌شود.'],'برای جابه‌جایی پول بین حساب‌های خودت، به‌جای درآمد یا هزینه از «انتقال» استفاده کن.'],
  en:['Income & expenses','Record money you actually earn or spend.',['Create at least one account first.','Open Transactions and select Add transaction.','Choose Income or Expense.','Enter account, amount, category, date and notes.','Save; the account balance is recalculated automatically.'],'Moving money between your own accounts is a Transfer, not income or expense.']},
 {id:'transfers',group:'daily',ic:'transfer',page:'transactions',
  fa:['انتقال پول و تبدیل ارز','جابجایی پول بین دو حساب خودت را بدون ثبت درآمد یا هزینه انجام بده.', ['دو حساب مبدأ و مقصد ایجاد کن.','«ثبت تراکنش» را باز کن و نوع «انتقال» را انتخاب کن.','حساب مبدأ، حساب مقصد و مبلغ برداشت را مشخص کن.','اگر ارز دو حساب فرق دارد، مبلغ واقعی دریافتی مقصد را هم وارد کن.','تراکنش را ذخیره کن.'],'برنامه نرخ تبدیل ارز را حدس نمی‌زند؛ مبلغ مقصد باید مطابق تراکنش واقعی باشد.'],
  en:['Transfers & currency exchange','Move money between your accounts without counting it as income or expense.',['Create the source and destination accounts.','Open Add transaction and choose Transfer.','Select both accounts and the outgoing amount.','If currencies differ, enter the actual amount received.','Save the transfer.'],'The app does not guess exchange rates; enter the real destination amount.']},
 {id:'capital',group:'daily',ic:'income',page:'transactions',
  fa:['ورودی و خروجی سرمایه','پولی را که جابه‌جا می‌شود اما درآمد یا هزینه واقعی نیست، جدا ثبت کن.', ['«ثبت تراکنش» را باز کن.','«ورودی سرمایه» یا «خروجی سرمایه» را انتخاب کن.','حساب، مبلغ، تاریخ و توضیح را وارد کن.','ذخیره کن تا موجودی تغییر کند ولی سود و هزینه ماهانه مخدوش نشود.'],'مثلاً دریافت وام، بازپرداخت اصل وام یا تزریق سرمایه معمولاً درآمد یا هزینه عملیاتی نیست.'],
  en:['Capital movements','Track money movements that are not real income or expenses.',['Open Add transaction.','Choose Capital inflow or Capital outflow.','Enter the account, amount, date and note.','Save; the balance changes without distorting income and expenses.'],'For example, loan principal or owner capital should not be counted as operating income.']},
 {id:'debts',group:'daily',ic:'debts',page:'debts',
  fa:['بدهی‌ها، طلب‌ها و تسویه','مبلغی را که بدهکاری یا از دیگران طلب داری تا تسویه پیگیری کن.', ['به «طلب‌ها و بدهی‌ها» برو و «ثبت مورد» را بزن.','مشخص کن طلبکاری یا بدهکار، سپس شخص، مبلغ و سررسید را ثبت کن.','وقتی پول پرداخت یا دریافت شد، روی «ثبت تسویه» بزن.','مبلغ تسویه و حساب مربوط را انتخاب کن.'],'ثبت تسویه موجودی حساب را تغییر می‌دهد. در ثبت بدهی تازه می‌توانی حساب گردش اولیه را هم مشخص کنی؛ اگر قبلاً گردش را ثبت کرده‌ای، آن را خالی بگذار.'],
  en:['Debts, receivables & settlements','Track what you owe and what others owe you until settled.',['Open Receivables & payables and select Add entry.','Choose receivable or payable; enter the person, amount and due date.','When money is paid or received, select Record settlement.','Enter the settlement amount and matching account.'],'Recording a settlement updates the selected account balance. When creating a new debt, you can optionally record the initial loan cash flow in one step.']},
 {id:'receipts',group:'daily',ic:'receipt',page:'transactions',
  fa:['پیوست رسید و فاکتور','مدرک هر تراکنش را همراه همان تراکنش نگه دار.', ['فرم ثبت یا ویرایش تراکنش را باز کن.','به قسمت «رسید اختیاری» برو.','یک تصویر یا فایل PDF تا سقف ۲ مگابایت انتخاب کن.','تراکنش را ذخیره کن؛ برای دریافت فایل بعداً روی «رسید» بزن.'],'پیوست‌ها در مرورگر ذخیره می‌شوند و همراه فایل پشتیبان قرار می‌گیرند.'],
  en:['Receipts & invoices','Keep supporting documents attached to transactions.',['Open the new or edit transaction form.','Find Optional receipt.','Select an image or PDF up to 2 MB.','Save, then use Receipt on the transaction to retrieve it.'],'Attachments are stored in the browser and included in full backups.']},
 {id:'reports',group:'analysis',ic:'reports',page:'reports',
  fa:['گزارش‌ها و نمودارها','عملکرد مالی را در یک ماه و ارز مشخص بررسی کن.', ['به «تحلیل و گزارش‌ها» برو.','ماه شمسی و ارز گزارش را انتخاب کن.','درآمد، هزینه، مازاد و جریان نقدی را بررسی کن.','نمودار شش‌ماهه و هزینه‌ها به تفکیک دسته را ببین.','در صورت نیاز «چاپ / PDF» را انتخاب کن.'],'انتقال بین حساب‌ها در درآمد و هزینه لحاظ نمی‌شود؛ تغییر جریان نقدی می‌تواند با سود متفاوت باشد.'],
  en:['Reports & charts','Review financial performance for a selected month and currency.',['Open Reports & insights.','Choose the Jalali reporting month and currency.','Review income, expenses, net surplus and cash flow.','Explore the six-month chart and spending categories.','Use Print / PDF if needed.'],'Transfers are excluded from income and expenses. Cash-flow change may differ from profit.']},
 {id:'budgets',group:'analysis',ic:'chart',page:'reports',
  fa:['بودجه‌بندی ماهانه','برای دسته‌های هزینه سقف تعیین کن و میزان مصرف را ببین.', ['به «تحلیل و گزارش‌ها» برو.','در بخش «بودجه‌های ماهانه» روی «افزودن» بزن.','دسته هزینه، ارز و سقف ماهانه را وارد کن.','ماه گزارش را انتخاب کن تا هزینه واقعی و مانده بودجه را ببینی.'],'بودجه برای هر دسته و ارز جداگانه تعریف می‌شود و بر اساس تراکنش‌های هزینه محاسبه می‌شود.'],
  en:['Monthly budgets','Set spending limits and track how much of each budget you have used.',['Open Reports & insights.','Select Add in Monthly budgets.','Choose an expense category, currency and monthly limit.','Choose a report month to see spending and remaining budget.'],'Budgets are separate by category and currency and use recorded expenses.']},
 {id:'categories',group:'control',ic:'file',page:'settings',
  fa:['دسته‌بندی‌های دلخواه','دسته‌های مخصوص زندگی یا کسب‌وکارت بساز.', ['به «تنظیمات و پشتیبان» برو.','در قسمت «دسته‌بندی‌ها» روی «دسته جدید» بزن.','نوع درآمد یا هزینه و نام دسته را انتخاب کن.','هنگام ثبت تراکنش از دسته جدید استفاده کن.'],'دسته‌ای که در تراکنش یا بودجه استفاده شده باشد، تا حذف وابستگی‌ها قابل حذف نیست.'],
  en:['Custom categories','Create categories that match your life or business.',['Open Settings & backup.','Select New category in the categories section.','Choose Income or Expense and enter the name.','Use the category in new transactions.'],'Categories already used in transactions or budgets cannot be deleted until dependencies are removed.']},
 {id:'appearance',group:'control',ic:'theme',page:'settings',
  fa:['زبان و ظاهر برنامه','حساب‌یار را مطابق سلیقه خودت تنظیم کن.', ['به «تنظیمات و پشتیبان» برو.','یکی از ۱۲ تم را انتخاب کن؛ لوگو و آیکن برنامه هم هماهنگ می‌شوند.','برای تغییر زبان، فارسی یا انگلیسی را انتخاب کن.','همه اطلاعات مالی بدون تغییر باقی می‌مانند.'],'تم و زبان، فقط نمایش برنامه را تغییر می‌دهند؛ مبلغ‌ها و تراکنش‌ها دست‌نخورده می‌مانند.'],
  en:['Language & appearance','Personalize Hesabyar without changing your records.',['Open Settings & backup.','Choose one of 12 themes; the logo and app icon adapt.','Choose Persian or English for the interface.','All financial records remain unchanged.'],'Theme and language affect appearance only, never the underlying financial data.']},
 {id:'backup',group:'control',ic:'shield',page:'settings',
  fa:['پشتیبان‌گیری و بازیابی','برای محافظت از اطلاعات هر دو دفتر، نسخه پشتیبان بگیر.', ['به «تنظیمات و پشتیبان» برو.','«دریافت فایل پشتیبان» را بزن و فایل JSON را در جایی امن نگه دار.','برای بازگرداندن اطلاعات، «بازیابی اطلاعات» را بزن و فایل را انتخاب کن.','پیام تأیید را با دقت بخوان؛ بازیابی جایگزین تمام اطلاعات فعلی هر دو دفتر می‌شود.'],'اطلاعات فقط در همین مرورگر نگهداری می‌شوند. پاک کردن داده‌های مرورگر یا تعویض دستگاه بدون پشتیبان ممکن است باعث از دست رفتن اطلاعات شود.'],
  en:['Backup & restore','Protect both ledgers by regularly exporting a backup.',['Open Settings & backup.','Select Download backup and store the JSON file safely.','To restore, select Restore data and choose the file.','Read the confirmation carefully: restore replaces both existing ledgers.'],'Data is stored only in this browser. Clearing browser data or changing devices without a backup may cause data loss.']}
 ,{id:'checks',group:'daily',ic:'receipt',page:'checks',
  fa:['مدیریت چک‌های دریافتی و پرداختی','شماره، بانک، مبلغ، طرف حساب، سررسید و وضعیت چک را ثبت و دنبال کن.',['از منو «مدیریت چک‌ها» را باز کن.','«ثبت چک» را بزن و نوع، حساب، مبلغ و سررسید را مشخص کن.','اگر چک مربوط به طلب یا بدهی قبلی است، آن رکورد را انتخاب کن.','تا قبل از وصول یا پاس‌شدن هیچ پولی وارد یا خارج نمی‌شود.','در زمان پاس‌شدن دکمه «ثبت وصول/پاس‌شدن» را بزن؛ موجودی و تسویه مرتبط خودکار به‌روز می‌شوند.'],'چک متصل به بدهی دوباره در درآمد یا هزینه ثبت نمی‌شود. برای اصلاح چک پاس‌شده، آن را به حالت در انتظار برگردان.'],
  en:['Checks management','Track incoming and outgoing checks, banks, due dates and settlement.',['Open Checks management.','Create a check and choose type, account, amount and due date.','Optionally link the check to a matching debt or receivable.','Pending checks have no effect on balances.','Mark it as cleared only when the bank actually processes it.'],'Linked debt settlements are counted exactly once. You can undo a cleared check to reverse its impact.']},
 {id:'installments',group:'daily',ic:'calendar',page:'debts',
  fa:['اقساط بدهی و طلب','برای یک بدهی یا طلب، تعداد قسط و تاریخ شروع تعریف کن.',['در بخش «طلب‌ها و بدهی‌ها»، مورد تازه ایجاد یا مورد قبلی را ویرایش کن.','تعداد اقساط ماهانه و تاریخ اولین قسط را وارد کن.','برنامه سررسید اقساط را در کارت همان مورد مشاهده کن.','هر پرداخت یا وصول را با «ثبت تسویه» و انتخاب حساب ثبت کن.','با هر تسویه، مانده اقساط به ترتیب سررسید کاهش پیدا می‌کند.'],'برنامه اقساط از مبلغ اصلی مشتق می‌شود و هر تسویه موجودی حساب را تغییر می‌دهد.'],
  en:['Installment plans','Split a debt or receivable into monthly installments.',['Open Receivables & payables and create or edit a debt.','Set number of monthly installments and first due date.','View the schedule on the debt card.','Record each payment through Record settlement.','Remaining installment balances update in due-date order.'],'Installment schedules are tracking tools; only recorded settlements affect account balances.']},
 {id:'recurring',group:'daily',ic:'calendar',page:'recurring',
  fa:['تراکنش‌های ماهانه تکراری','هزینه یا درآمد ثابت را یک بار تعریف کن؛ در سررسید با تأیید خودت ثبت کن.',['در «تراکنش‌های دوره‌ای» یک برنامه بساز.','نوع، مبلغ، حساب و تاریخ نوبت اول را وارد کن.','وقتی سررسید رسید روی «ثبت این دوره» بزن.','تراکنش در گردش حساب ثبت می‌شود و تاریخ نوبت بعدی یک ماه جلو می‌رود.'],'برنامه هرگز بدون تأیید شما حساب را شارژ یا بدهکار نمی‌کند.'],
  en:['Recurring transactions','Create repeating monthly income or expenses, with manual confirmation.',['Open Recurring transactions and create a plan.','Choose type, account, amount and next due date.','When due, select Post this cycle.','A transaction is recorded and the next due date moves forward one month.'],'Recurring transactions are not posted automatically.']},
 {id:'goals',group:'analysis',ic:'chart',page:'goals',
  fa:['اهداف پس‌انداز','مدیریت هدف مالی با سابقه افزودن و برداشت، و انتقال واقعی اختیاری بین حساب‌ها.',['«اهداف پس‌انداز» را باز کن و هدف جدیدی با مبلغ و ارز مشخص بساز.','از دکمه «افزودن» یا «برداشت» برای ثبت مبلغ و تاریخ استفاده کن.','برای پیگیری ساده، «ثبت دستی» را انتخاب کن؛ موجودی حساب تغییر نمی‌کند.','برای جابه‌جایی واقعی، دو حساب هم‌ارز متفاوت بساز و «انتقال واقعی بین دو حساب» را انتخاب کن.','مبلغ، نوار پیشرفت و تاریخچه هر هدف را بررسی کن.'],'انتقال واقعی درآمد یا هزینه نیست و صرفاً وجه را میان دو حساب خودت جابه‌جا می‌کند. برای اصلاح انتقال از بخش تاریخچه هدف استفاده کن.'],
  en:['Savings goals','Track contributions and withdrawals, optionally with actual transfers between accounts.',['Create a goal with a title, target and currency.','Use Add or Withdraw and set the amount and date.','Choose Manual tracking when no account balance should change.','Choose Real transfer when you have two different accounts in the same currency.','Review the balance, progress and history.'],'Real transfers move money between your accounts without creating income or expense. Reverse them from the goal history.']},
 {id:'encrypted',group:'control',ic:'lock',page:'settings',
  fa:['پشتیبان رمزدار','یک فایل پشتیبان رمزگذاری‌شده با گذرواژه شخصی بساز.',['به «تنظیمات و پشتیبان» برو.','«پشتیبان رمزدار» را انتخاب کن.','یک گذرواژه مطمئن با حداقل ۱۲ کاراکتر وارد کن.','فایل JSON را در محل امن ذخیره کن.','برای بازیابی، «بازیابی اطلاعات» و فایل رمزدار را انتخاب کن.'],'بدون گذرواژه بازیابی ممکن نیست. اطلاعات موجود در مرورگر جداگانه رمزگذاری نمی‌شوند.'],
  en:['Encrypted backups','Export an AES-GCM encrypted backup protected by your password.',['Open Settings & backup.','Choose Encrypted backup.','Set a secure password of at least 12 characters.','Store the JSON file safely.','To restore, choose Restore data and select the encrypted file.'],'You cannot recover the backup without the password. Local browser data is not encrypted.']}
,

 {id:'command',group:'analysis',ic:'chart',page:'intelligence',
  fa:['اتاق فرمان مالی','نمای مدیریت مالی بر اساس داده‌های همان دفتر.',['از منو «فرماندهی» یا «اتاق فرمان مالی» را باز کن.','دفتر شخصی یا کسب‌وکار را انتخاب کن.','کارت ارزش خالص، جریان نقدی و فعالیت اخیر را مشاهده کن.','در صورت نیاز دامنه تحلیل را به ۶ یا ۱۲ ماه تغییر بده.'],'ارقام معادل ارزهای مختلف به نرخ‌های موجود وابسته‌اند؛ این صفحه تراکنش جدیدی ثبت نمی‌کند.'],
  en:['Financial command center','A management view based on the active ledger.',['Open Command Center.','Choose the correct workspace.','Review net wealth, cash flow and recent activity.','Change the analysis range between 6 and 12 months.'],'Converted totals depend on available rates; this page does not create transactions.']},
 {id:'wealth',group:'analysis',ic:'chart',page:'wealth',
  fa:['چشم‌انداز ثروت','دارایی حساب‌ها، طلا و تعهدات را در یک نما ببین.',['«چشم‌انداز ثروت» را باز کن.','ارز گزارش و دفتر را بررسی کن.','دارایی‌ها، بدهی‌ها و سهم هر نوع دارایی را بخوان.'],'ارزش طلا و تبدیل ارز وابسته به نرخ‌هاست؛ برآورد با مانده نقدی یکسان نیست.'],
  en:['Wealth overview','View accounts, gold and outstanding obligations.',['Open Wealth Overview.','Check your reporting currency and workspace.','Review assets, liabilities and composition.'],'Gold valuation and FX conversions rely on quotes.']},
 {id:'gold',group:'daily',ic:'gold',page:'gold',
  fa:['کیف پول طلا','مقدار و گردش طلای واقعی را مستقل از پول نقد ثبت کن.',['«کیف پول طلا» را باز کن.','نرخ و عیار را بررسی کن.','خرید، فروش یا اصلاح موجودی را با مقادیر واقعی ثبت کن.','ارزش کل و تاریخچه طلا را مرور کن.'],'مقدار گرم طلا و مبلغ پول در دو دفتر متفاوت محاسبه می‌شوند؛ نرخ لحظه‌ای تضمینی نیست.'],
  en:['Gold wallet','Track real gold holdings apart from cash balances.',['Open Gold Wallet.','Review gold rate and karat.','Record real purchases, sales or adjustments.','Review holdings and transaction history.'],'Gold grams and cash totals are separate. Live rates are indicative.']},
 {id:'fx',group:'analysis',ic:'transfer',page:'fx-market',
  fa:['بازار ارز و نرخ‌ها','نرخ‌ها و ارزهای منتخب را برای گزارش‌های چندارزی بررسی کن.',['«بازار ارزها» را باز کن.','ارز مبنا یا ارزهای سنجاق‌شده را تغییر بده.','زمان و منبع آخرین نرخ را بررسی کن.','اگر نرخ آنلاین در دسترس نبود، از بخش تنظیمات نرخ دستی ثبت کن.'],'نرخ‌ها فقط برای تبدیل و گزارش استفاده می‌شوند؛ هیچ معامله بانکی اجرا نمی‌شود.'],
  en:['FX market & rates','Review currencies and pinned market quotes.',['Open FX Market.','Choose the base or pinned currencies.','Check rate source and timestamp.','Use manual rates in Settings if the feed is unavailable.'],'Rates are informational; no trades are executed.']},
 {id:'reminders',group:'control',ic:'bell',page:'reminders',
  fa:['تقویم و یادآورها','سررسید چک‌ها، بدهی‌ها و یادآورهای شخصی را یکجا ببین.',['«تقویم و یادآورها» را از منو یا زنگ باز کن.','موارد نزدیک به سررسید و وضعیت تکمیل را بررسی کن.','یادآور دستی را بساز یا تکمیل کن.','فاصله هشدار را از تنظیمات تغییر بده.'],'اعلان مرورگر به مجوز و پشتیبانی دستگاه بستگی دارد؛ نمایش یادآور با پرداخت خودکار فرق دارد.'],
  en:['Calendar & reminders','Track due checks, liabilities and personal reminders.',['Open Calendar & Reminders.','Review items due and completion state.','Add or complete your reminders.','Adjust alert lead time in Settings.'],'Browser notifications depend on device permissions; reminders do not make payments.']},
 {id:'explore',group:'analysis',ic:'search',page:'explore',
  fa:['کاوشگر اطلاعات','در حساب‌ها، تراکنش‌ها و سایر سوابق دفتر فعال جست‌وجو کن.',['«کاوشگر اطلاعات» را باز کن.','نام، مبلغ یا عبارت موردنظر را وارد کن.','با فیلترها نوع رکورد را محدود کن.','برای مشاهده جزئیات روی نتیجه بزن یا CSV بگیر.'],'خروجی CSV فقط نتایج جست‌وجو است و جای پشتیبان کامل JSON را نمی‌گیرد.'],
  en:['Record explorer','Search the active ledger across multiple record types.',['Open Record Explorer.','Enter a name, amount or phrase.','Filter to the matching record type.','Open a result or export the filtered CSV.'],'Search CSV is not a full JSON backup.']},
 {id:'planner',group:'analysis',ic:'chart',page:'planner',
  fa:['آزمایشگاه سناریو','برآورد ریاضی پس‌انداز بدون تغییر تراکنش واقعی.',['«آزمایشگاه سناریو» را باز کن.','مبلغ اولیه، پس‌انداز ماهانه و مدت را وارد کن.','نتیجه برآورد و مراحل زمانی را مشاهده کن.'],'این صفحه نرخ سود، تورم و انتقال واقعی را لحاظ نمی‌کند و تراکنشی ثبت نمی‌کند.'],
  en:['Scenario lab','Estimate savings without changing your ledger.',['Open Scenario Lab.','Enter initial amount, monthly contribution and duration.','Review projected totals and milestones.'],'No investment return, inflation or real transaction is assumed.']},
 {id:'audit',group:'control',ic:'shield',page:'audit',
  fa:['سلامت اطلاعات','وضعیت سازگاری و ساختار سوابق حسابداری را بررسی کن.',['«سلامت اطلاعات» را باز کن.','اخطارها و نتیجه بررسی را بخوان.','در صورت مشاهده مغایرت، پیش از هر اصلاح پشتیبان رمزدار بگیر.'],'این بررسی تضمین نمی‌کند تمام تراکنش‌های واقعی بانک با دفتر برابر باشند.'],
  en:['Data health & audit','Review validation findings on local ledger structure.',['Open Data Health.','Read warnings and validation results.','Back up before changing records with discrepancies.'],'Validation cannot confirm that every bank movement was entered.']},
 {id:'bank',group:'daily',ic:'receipt',page:'bank',
  fa:['پیامک بانکی و صندوق بررسی','پیامک‌های مالی را به پیشنهاد تراکنش تبدیل کن، نه ثبت فوری.',['«صندوق پیامک بانکی» را باز کن.','دکمه «شروع اتصال» را بزن؛ نوع گوشی شناسایی می‌شود.','اگر درگاه امن آماده است، کد اتصال را کپی کن و «اتصال از کد کپی‌شده» را بزن.','دکمه بازکردن دریافت‌کننده اندروید یا Shortcuts آیفون را بزن و مجوز/اتوماسیون لازم را فعال کن.','پس از دریافت پیامک بانکی، مورد را در «منتظر بررسی» تأیید یا رد کن.'],'اتصال ذخیره می‌شود؛ اما تنها اتصال درگاه به معنی فعال شدن پیامک گوشی نیست. دریافت واقعی نیازمند مجوز اندروید یا اتوماسیون آیفون، درگاه امن و آزمایش پیام است.'],
  en:['Bank SMS & review inbox','Turn bank messages into proposed transactions, never automatic postings.',['Open Bank SMS Inbox.','Tap Start connection; the phone type is detected.','If your relay is provisioned, copy its code and tap Connect from clipboard.','Open the Android companion or iOS Shortcuts and grant the necessary permission / configure the automation.','Review and confirm or dismiss each proposed transaction.'],'The pairing is remembered on this browser. Messages arriving while the web app is closed require an always-on relay and phone automation.']},
 {id:'updates',group:'control',ic:'settings',page:'settings',
  fa:['بررسی به‌روزرسانی','نسخه منتشرشده را بدون دست‌زدن به اطلاعات مالی بررسی کن.',['«تنظیمات» را باز کن.','در بخش «به‌روزرسانی برنامه»، «بررسی به‌روزرسانی» را بزن.','اگر نسخه جدید پیدا شد، ابتدا پشتیبان رمزدار بگیر و سپس مراحل نصب را دنبال کن.'],'به‌روزرسانی فایل برنامه جایگزین پشتیبان و آزمایش بازیابی نیست.'],
  en:['App updates','Check the latest release without changing your ledger.',['Open Settings.','Select Check for Updates.','Back up securely before applying a newer release.'],'Updating the app is not a backup or restore verification.']}
];
const GUIDE_GROUPS={all:['همه موضوعات','All topics'],start:['شروع کار','Getting started'],daily:['عملیات روزانه','Daily operations'],analysis:['گزارش و تحلیل','Reports & insights'],control:['تنظیمات و امنیت','Settings & safety']};
const GUIDE_FAQ=[
 [['آیا برای استفاده باید ثبت‌نام کنم؟','Do I need an account?'],['خیر. اطلاعات در مرورگر فعلی ذخیره می‌شود و حساب کاربری یا همگام‌سازی ابری وجود ندارد.','No. Data is stored in this browser; there is no account or cloud sync.']],
 [['اگر مرورگر را پاک کنم چه می‌شود؟','What if I clear my browser data?'],['ممکن است سوابق پاک شوند. مرتب از بخش تنظیمات فایل پشتیبان JSON بگیر و در محل امن نگه دار.','Your records may be lost. Export a JSON backup regularly from Settings and keep it somewhere safe.']],
 [['درآمد با ورودی سرمایه چه فرقی دارد؟','Income vs capital inflow?'],['درآمد در گزارش سود و هزینه حساب می‌شود؛ ورودی سرمایه موجودی را زیاد می‌کند اما درآمد عملیاتی نیست.','Income contributes to the profit report; capital inflow increases balance but is not operating income.']],
 [['چرا موجودی دلار و تومان با هم جمع نمی‌شوند؟','Why are USD and Toman not combined?'],['برای نمایش مجموع معادل، در تنظیمات نرخ آنلاین را فعال کن یا نرخ‌های دستی را وارد کن.','Enable online quotes or enter manual exchange rates in Settings to display converted totals.']]
,
 [['چطور پیامک بانکی خودکار وارد می‌شود؟','How do bank SMS messages arrive automatically?'],['اندروید به برنامه همراه و مجوز دریافت پیامک، آیفون به اتوماسیون Shortcuts و هر دو به درگاه امن همیشه‌فعال نیاز دارند. PWA خودش SMS را نمی‌خواند.','Android needs a companion app and SMS permission; iPhone requires Shortcuts, and both need a secure always-on relay. The PWA cannot read SMS.']],
 [['آیا اتصال بانکی برای همیشه حفظ می‌شود؟','Does bank pairing persist?'],['اتصال روی همین مرورگر تا وقتی داده‌های آن پاک نشده و درگاه فعال است حفظ می‌شود. در صورت قطع اینترنت پیام‌ها باید روی درگاه بمانند تا حسابداری دوباره باز شود.','Pairing remains on this browser until its data is cleared, while the relay stays active. Messages must be retained by the relay until you reopen the app.']]];
const TOUR_STEPS=[
 {page:'intelligence',selector:'.fo-mobile-workspace .workspace-switch, .fo-workspace-desktop .workspace-switch, .fo-drawer-workspace .workspace-switch',fa:['دفتر فعال را انتخاب کن','شخصی و کسب‌وکار دو دفتر جدا هستند. هر فعالیت و گزارش را در دفتر درست بررسی کن.'],en:['Select your workspace','Personal and Business are separate ledgers. Always choose the right one.']},
 {page:'accounts',selector:'[data-action="new-account"]',fa:['حساب جدید بساز','برای بانک، وجه نقد یا کیف پول یک حساب با ارز اصلی ایجاد کن و موجودی اولیه را ثبت کن.'],en:['Add an account','Create a bank, cash or wallet account and enter the opening balance.']},
 {page:'transactions',selector:'[data-action="new-tx"]',fa:['تراکنش‌ها را ثبت کن','درآمد، هزینه، انتقال و ورودی یا خروجی سرمایه از همین بخش ثبت می‌شود.'],en:['Record transactions','Enter income, expenses, transfers and capital movements here.']},
 {page:'bank',selector:'[data-action="bank-quick-start"]',fa:['اتصال پیامک بانکی را شروع کن','دکمه شروع اتصال، گوشی را شناسایی و مراحل امن را باز می‌کند؛ برای آزمایش بدون بانک، شبیه‌ساز موجود است.'],en:['Try bank SMS detection','Simulate a test SMS. Real delivery requires a secured relay and phone setup.']},
 {page:'reports',selector:'[data-action="new-budget"]',fa:['گزارش و بودجه را ببین','درآمد، هزینه و بودجه هر ماه را بر اساس دفتر و ارز گزارش تحلیل کن.'],en:['View reports & budgets','Explore monthly income, expenses and budget progress by reporting currency.']},
 {page:'settings',selector:'[data-action="backup"]',fa:['پشتیبان امن تهیه کن','قبل از انتشار آپدیت و کارهای مهم، از هر دو دفتر پشتیبان رمزدار بگیر.'],en:['Back up your ledgers','Create encrypted backups before major changes or updates.']}
]
const gt=(fa,en)=>locale()==='en'?en:fa;
const guideTopic=id=>GUIDE_TOPICS.find(t=>t.id===id)||GUIDE_TOPICS[0];
const guideTitle=t=>t[locale()==='en'?'en':'fa'][0];
const guideDescription=t=>t[locale()==='en'?'en':'fa'][1];
const guideSteps=t=>t[locale()==='en'?'en':'fa'][2];
const guideTip=t=>t[locale()==='en'?'en':'fa'][3];
function guideDetailHtml(t){return `<div class="guide-detail"><p class="guide-detail-lead">${esc(guideDescription(t))}</p><div class="guide-detail-label">${gt('مراحل انجام کار','Step by step')}</div><ol class="guide-steps">${guideSteps(t).map((s,i)=>`<li><span class="guide-step-number">${i+1}</span><span>${esc(s)}</span></li>`).join('')}</ol><div class="guide-tip">${icon('info',20)}<p><strong>${gt('نکته مهم','Important tip')}</strong><span>${esc(guideTip(t))}</span></p></div><button class="btn primary guide-detail-cta" data-action="guide-open" data-id="${t.id}">${icon('arrow',16)} ${gt('رفتن به این بخش','Go to this section')}</button></div>`}
function openGuideDetail(id){const t=guideTopic(id);showModal(guideTitle(t),guideDetailHtml(t));}
function filteredGuideTopics(){const q=state.guideQuery.trim().toLocaleLowerCase();return GUIDE_TOPICS.filter(t=>(state.guideGroup==='all'||t.group===state.guideGroup)&&(!q||[...t.fa.slice(0,2),...t.en.slice(0,2),...t.fa[2],...t.en[2]].join(' ').toLocaleLowerCase().includes(q)));}
function renderGuideCards(){const topics=filteredGuideTopics();return topics.length?topics.map(t=>`<button type="button" class="guide-card" data-action="guide-detail" data-id="${t.id}"><span class="guide-card-icon">${icon(t.ic,23)}</span><span class="guide-card-body"><span class="guide-card-group">${esc(GUIDE_GROUPS[t.group][locale()==='en'?1:0])}</span><strong>${esc(guideTitle(t))}</strong><span class="guide-card-summary">${esc(guideDescription(t))}</span><span class="guide-card-footer">${gt('آموزش مرحله‌به‌مرحله','Step-by-step guide')} ${icon('arrow',15)}</span></span></button>`).join(''):`<div class="guide-no-results">${icon('search',25)}<strong>${gt('راهنمایی پیدا نشد','No guides found')}</strong><p>${gt('عبارت دیگری جست‌وجو کن یا دسته‌بندی را تغییر بده.','Try another search or choose a different category.')}</p></div>`;}
function updateGuideResults(){const results=document.getElementById('guide-results');if(results)results.innerHTML=renderGuideCards();const count=document.getElementById('guide-count');if(count)count.textContent=gt(`${filteredGuideTopics().length} موضوع آموزشی`,`${filteredGuideTopics().length} guides`);document.querySelectorAll('[data-action="guide-filter"]').forEach(b=>{const active=b.dataset.group===state.guideGroup;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
function renderHelp(){return `<div class="help-center"><section class="help-hero"><div class="help-hero-ornament">${icon('book',92)}</div><div class="help-hero-copy"><span class="help-kicker">QABILE / HESABYAR ACADEMY</span><h3>${gt('راهنمای حساب‌یار','Hesabyar Help Center')}</h3><p>${gt('هر قابلیتی را به زبان ساده یاد بگیر؛ از ساخت اولین حساب تا گزارش‌گیری و محافظت از اطلاعات.','Learn every feature in plain language, from your first account to reporting and data safety.')}</p><div class="help-hero-actions"><button class="help-start" data-action="guide-tour-start">${icon('plus',17)} ${gt('شروع آموزش تعاملی','Start interactive tour')}</button><span>${icon('check',15)} ${gt('بدون تغییر اطلاعات مالی','Your financial data stays unchanged')}</span></div></div></section><section class="help-search-panel"><div class="help-search-field">${icon('search',21)}<input class="field" type="search" data-guide-search value="${esc(state.guideQuery)}" placeholder="${gt('جست‌وجو در راهنماها...','Search the guides...')}" aria-label="${gt('جست‌وجو در راهنماها','Search guides')}"/></div><div class="help-groups" role="group" aria-label="${gt('دسته‌بندی راهنما','Guide categories')}">${Object.entries(GUIDE_GROUPS).map(([id,names])=>`<button type="button" data-action="guide-filter" data-group="${id}" class="help-filter ${state.guideGroup===id?'active':''}" aria-pressed="${state.guideGroup===id}">${esc(names[locale()==='en'?1:0])}</button>`).join('')}</div><div class="help-list-head"><h3>${gt('آموزش امکانات','Explore features')}</h3><span id="guide-count">${gt(`${filteredGuideTopics().length} موضوع آموزشی`,`${filteredGuideTopics().length} guides`)}</span></div><div id="guide-results" class="guide-grid">${renderGuideCards()}</div></section><section class="help-faq"><div class="help-faq-head"><span class="help-faq-mark">${icon('info',21)}</span><div><h3>${gt('سؤال‌های پرتکرار','Frequently asked questions')}</h3><p>${gt('پاسخ‌های کوتاه به نکات مهم مالی و امنیت اطلاعات','Quick answers about finance and data safety')}</p></div></div>${GUIDE_FAQ.map((q,i)=>`<details class="help-faq-item"><summary>${esc(q[0][locale()==='en'?1:0])}${icon('plus',17)}</summary><p>${esc(q[1][locale()==='en'?1:0])}</p></details>`).join('')}</section><section class="panel spaced q69-guide-current" style="margin-top:20px"><p class="eyebrow">QABILE / GUIDE 7.6</p><h3>${gt('آموزش مطابق نسخه فعلی','Guides updated for this release')}</h3><p>${gt('راهنماها با مسیر واقعی بخش‌ها، ۱۲ تم، بانک پیامکی، فرماندهی و مرکز به‌روزرسانی هماهنگ شده‌اند.','Guides now match navigation, 12 themes, Bank Inbox, Command Center and Update Center.')}</p><button class="btn primary" data-action="guide-open" data-id="bank">${gt('آموزش اتصال بانکی','Bank connection guide')}</button></section><div class="help-endnote">${icon('shield',19)}<span>${gt('حساب‌یار اطلاعات را فقط در مرورگر شما ذخیره می‌کند؛ تهیه پشتیبان منظم را فراموش نکن.','Hesabyar stores data in your browser only. Remember to back up regularly.')}</span><button data-action="guide-open" data-id="backup">${gt('آموزش پشتیبان‌گیری','Backup guide')}</button></div></div>`;}
function showGuideWelcome(){const root=document.getElementById('guide-welcome-root');if(!root)return;root.innerHTML=`<div class="guide-welcome-backdrop"><div class="guide-welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title"><div class="guide-welcome-emblem">${icon('book',34)}</div><span class="guide-welcome-kicker">HESABYAR / GETTING STARTED</span><h2 id="welcome-title">${gt('به حساب‌یار خوش آمدی','Welcome to Hesabyar')}</h2><p>${gt('با یک آموزش کوتاه، مسیر ساخت حساب، ثبت تراکنش و گرفتن پشتیبان را یاد بگیر.','A quick walkthrough will show you how to create accounts, record transactions and back up your data.')}</p><div class="guide-welcome-points"><span>${icon('check',16)} ${gt('۶ مرحله کوتاه','6 short steps')}</span><span>${icon('check',16)} ${gt('بدون تغییر اطلاعات','No data changes')}</span><span>${icon('check',16)} ${gt('قابل رد کردن','Skip anytime')}</span></div><div class="guide-welcome-actions"><button class="btn primary" data-action="guide-intro-start">${gt('شروع آموزش','Start tour')} ${icon('arrow',17)}</button><button class="btn secondary" data-action="guide-intro-dismiss">${gt('بعداً یاد می‌گیرم','Maybe later')}</button></div></div></div>`;}
async function dismissGuideWelcome(){document.getElementById('guide-welcome-root').innerHTML='';state.data.settings.guideIntroSeen=true;try{await persist()}catch(e){console.warn('Guide intro preference could not be saved',e)}}
function showTourStep(step){if(step<0||step>=TOUR_STEPS.length){endTour();return}state.tourActive=true;state.tourStep=step;state.page=TOUR_STEPS[step].page;state.menu=false;closeModal();renderShell();window.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(updateTourOverlay);}
function endTour(){state.tourActive=false;state.tourStep=-1;document.getElementById('tour-root').innerHTML='';}
function updateTourOverlay(){if(!state.tourActive)return;const s=TOUR_STEPS[state.tourStep],root=document.getElementById('tour-root');if(!s||!root)return;const matches=[...document.querySelectorAll(s.selector)];const target=matches.find(el=>{const r=el.getBoundingClientRect(),style=getComputedStyle(el);return r.width>0&&r.height>0&&style.display!=='none'&&style.visibility!=='hidden'})||document.querySelector('.fo-page-heading');if(!target)return;let rect=target.getBoundingClientRect();if(rect.top<8||rect.bottom>innerHeight-10){target.scrollIntoView({block:'center',behavior:'instant'});rect=target.getBoundingClientRect();}const pad=6,left=Math.max(6,rect.left-pad),top=Math.max(6,rect.top-pad),width=Math.min(innerWidth-left-6,rect.width+pad*2),height=rect.height+pad*2;const mobile=innerWidth<=650,popWidth=Math.min(360,innerWidth-24);let popTop=rect.bottom+17;if(popTop+255>innerHeight)popTop=Math.max(12,rect.top-260);if(popTop+240>innerHeight)popTop=Math.max(12,innerHeight-255);const popLeft=Math.max(12,Math.min(innerWidth-popWidth-12,rect.left));const [title,desc]=s[locale()==='en'?'en':'fa'];root.innerHTML=`<div class="tour-spotlight" style="left:${left}px;top:${top}px;width:${width}px;height:${height}px"></div><div class="tour-card" role="dialog" aria-label="${gt('آموزش تعاملی','Interactive tour')}" style="${mobile?'':`top:${popTop}px;left:${popLeft}px;width:${popWidth}px;`}"><div class="tour-top"><span>${gt('آموزش تعاملی حساب‌یار','Hesabyar guided tour')}</span><button data-action="guide-tour-close" aria-label="${gt('بستن آموزش','Close tour')}">${icon('plus',17)}</button></div><div class="tour-progress" aria-label="${state.tourStep+1} / ${TOUR_STEPS.length}">${TOUR_STEPS.map((_,i)=>`<i class="${i<=state.tourStep?'done':''}"></i>`).join('')}</div><h3>${esc(title)}</h3><p>${esc(desc)}</p><div class="tour-bottom"><span>${state.tourStep+1} / ${TOUR_STEPS.length}</span><div><button class="btn sm secondary" data-action="guide-tour-prev" ${state.tourStep===0?'disabled':''}>${gt('قبلی','Back')}</button><button class="btn sm primary" data-action="guide-tour-next">${state.tourStep===TOUR_STEPS.length-1?gt('پایان آموزش','Finish'):gt('مرحله بعد','Next')}</button></div></div></div>`;}


/* Visual experience: presentation only — does not mutate ledger state or calculations. */
const FX_MODES=['full','subtle','off'];
const requestedFx=()=>FX_MODES.includes(state.data?.settings?.visualEffects)?state.data.settings.visualEffects:'subtle';
const reduceFx=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const effectiveFx=()=>reduceFx()?'off':requestedFx();
function syncVisualEffects(){document.body.dataset.fx=effectiveFx();}
function animateFinancialNumbers(){
 if(state.page!=='dashboard'||effectiveFx()==='off'||document.visibilityState==='hidden')return;
 const els=[...document.querySelectorAll('[data-hy-count]')];
 for(const el of els){
  const target=Number(el.dataset.hyCount);if(!Number.isFinite(target)||Math.abs(target)<1e-6)continue;
  const currency=el.dataset.hyCurrency;
  const format=new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:PRECISION[currency]??2});
  const duration=effectiveFx()==='full'?660:340;
  let start=0;
  // Screen readers receive the final balance, not intermediate animation values.
  el.setAttribute('aria-label',format.format(target));
  const frame=t=>{if(!el.isConnected||effectiveFx()==='off')return;
   if(!start)start=t;
   const p=Math.min(1,(t-start)/duration),k=1-Math.pow(1-p,3);
   el.textContent=p===1?format.format(target):format.format(target*k);
   if(p<1)requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
 }
}
function runVisualEnhancements(){
 syncVisualEffects();
 if(effectiveFx()==='off')return;
 requestAnimationFrame(()=>animateFinancialNumbers());
}

/* Gold Finance 2.7 — gold quantities and cash ledgers stay separate. */
const GOLD_KARATS=[18,21,22,24], GOLD_REFRESH_MS=5*60*1000, GOLD_MAX_AGE_MS=8*60*60*1000;
let goldFetchAt=0,goldFetchPromise=null,goldFetchError='';
const goldRound=v=>Math.round((Number(v)+Number.EPSILON)*1e6)/1e6;
const goldValidGrams=v=>Number.isFinite(v)&&v>0&&v<=1e7&&Math.abs(v-goldRound(v))<1e-8;
const goldWallet=()=>ws().goldWallet;
function goldPrice18IRT(){const g=state.data.settings.goldRates||{},mode=state.data.settings.goldMode==='manual'?'manual':'auto';
 const rate=(mode==='manual'?g.manual18:g.auto18)??(mode==='manual'?null:g.manual18);
 if(Number.isFinite(Number(rate))&&Number(rate)>0)return Number(rate);
 const other=(mode==='manual'?g.manual24:g.auto24)??(mode==='manual'?null:g.manual24);
 return Number(other)>0?Number(other)*18/24:null;
}
function goldPriceIRT(karat){const k=Number(karat),settings=state.data.settings,g=settings.goldRates||{},mode=settings.goldMode==='manual'?'manual':'auto';
 if(k===18)return goldPrice18IRT();
 const direct24=(mode==='manual'?g.manual24:g.auto24)??(mode==='manual'?null:g.manual24);
 if(Number(direct24)>0)return Number(direct24)*k/24;
 const p=goldPrice18IRT();return p!==null?p*k/18:null;
}
function goldRateStatus(){const g=state.data.settings.goldRates||{},mode=state.data.settings.goldMode==='manual'?'manual':'auto',p=goldPrice18IRT();
 if(mode==='manual')return {label:'نرخ دستی',stale:false,updated:g.manualUpdated||null,available:p!==null};
 const t=g.auto18?g.auto18Updated:g.auto24Updated;
 const ms=fxSourceDateValue(t);
 const stale=!ms||Date.now()-ms>GOLD_MAX_AGE_MS||(g.auto18?g.auto18Stale:g.auto24Stale)===true;
 return {label:!p?'نرخ طلا ثبت نشده':stale?'نرخ طلا قدیمی است':'نرخ خودکار بازار طلا',stale,updated:t||g.manualUpdated||null,available:p!==null};
}
async function refreshGoldRates({force=false,silent=true}={}){
 if(!state.data||state.locked||state.data.settings.goldMode==='manual'||goldFetchPromise)return goldFetchPromise;
 const now=Date.now();if(!force&&now-goldFetchAt<GOLD_REFRESH_MS)return;
 goldFetchAt=now;
 goldFetchPromise=(async()=>{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const ids=['gold-18k','gold-24k'];
   const results=await Promise.allSettled(ids.map(id=>fxGetJson('https://nerkhara.com/api/v1/latest/'+id+'.json',controller)));
   const rates=state.data.settings.goldRates||(state.data.settings.goldRates={});
   let success=0;const failures=[];
   results.forEach((result,i)=>{
    if(result.status!=='fulfilled'){failures.push(ids[i]+': خطای دریافت');return;}
    const item=result.value?.item;
    const ms=fxSourceDateValue(item?.updated_utc);
    if(result.value?.api!=='nerkhara/v1'||item?.id!==ids[i]||item?.unit!=='IRT'||!Number.isFinite(item?.price)||item.price<=0||item.price>=1e12||ms===null||ms>Date.now()+86400000||Date.now()-ms>7*86400000){failures.push(ids[i]+': داده نامعتبر');return;}
    const key=i===0?'auto18':'auto24';rates[key]=item.price;rates[key+'Updated']=new Date(ms).toISOString();rates[key+'Stale']=item.stale===true;success++;
   });
   goldFetchError=failures.join('؛ ');
   if(success){rates.receivedAt=new Date().toISOString();await persist();if(!silent)toast('قیمت طلا به‌روزرسانی شد.');if(!document.activeElement?.closest?.('#gold-rates-form'))renderShell();}
   else if(!silent)toast('قیمت جدید دریافت نشد؛ نرخ قبلی حفظ شد.');
  }catch(e){goldFetchError=String(e?.message||e);if(!silent)toast('دریافت نرخ طلا انجام نشد؛ نرخ قبلی حفظ شد.');}
  finally{clearTimeout(timeout);goldFetchPromise=null;}
 })();return goldFetchPromise;
}
function goldHoldings(){
 const lots=goldWallet().lots||[],trades=goldWallet().trades||[];
 const remaining=Object.fromEntries(GOLD_KARATS.map(k=>[k,0]));let eq18=0,pure=0,partialBasis=false,totalCostIRT=0;
 for(const lot of lots){const qty=goldRound(Math.max(0,Number(lot.remainingGrams)||0));if(!GOLD_KARATS.includes(lot.karat)||!qty)continue;
  remaining[lot.karat]=goldRound(remaining[lot.karat]+qty);eq18+=qty*lot.karat/18;pure+=qty*lot.karat/24;
  if(Number.isFinite(lot.unitCostIRT))totalCostIRT+=qty*lot.unitCostIRT;else partialBasis=true;
 }
 const price=goldPrice18IRT();let valueIRT=0;for(const k of GOLD_KARATS){const q=goldPriceIRT(k);if(q===null&&remaining[k]>0){valueIRT=null;break;}if(q!==null)valueIRT+=remaining[k]*q;}
 const realize=trades.filter(x=>x.type==='sell'),known=realize.filter(x=>Number.isFinite(x.realizedIRT));
 return {remaining,eq18,pure,price,valueIRT,totalCostIRT:partialBasis?null:totalCostIRT,unrealizedIRT:valueIRT!==null&&!partialBasis?valueIRT-totalCostIRT:null,realizedIRT:known.length===realize.length?known.reduce((sum,t)=>sum+t.realizedIRT,0):null,sales:realize.length};
}
function goldGramLabel(v,digits=4){return new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{minimumFractionDigits:0,maximumFractionDigits:digits}).format(Number(v)||0)}
function goldMoneyIRT(v){return v===null?'—':money(v,'IRT')+' '+gt('تومان','Toman')}
function goldFxValue(valueIRT,currency){return valueIRT===null?null:fxConvert(valueIRT,'IRT',currency)}
function goldWealthSummary(){
 const gold=goldHoldings(),cash=fxBalancesSummary('IRT');
 const all=cash.total!==null&&gold.valueIRT!==null?cash.total+gold.valueIRT:null;
 return {gold,cash,all,allGram18:all!==null&&gold.price!==null?all/gold.price:null,cashGram18:cash.total!==null&&gold.price!==null?cash.total/gold.price:null};
}
function goldAccountSelector(currency,selected=''){return `<option value="">${gt('بدون ثبت گردش بانکی / فقط کیف پول طلا','Gold wallet only (no bank posting)')}</option>`+baseSelectAccounts(selected,currency).replace('<option value="">انتخاب حساب</option>','')}
function goldTradeModal(type='buy'){
 if(!['buy','sell','opening'].includes(type))return;
 const h=goldHoldings(),firstCur=ws().accounts[0]?.currency||'IRT',currency=firstCur,kr=18;
 const labels={buy:gt('خرید طلا','Buy gold'),sell:gt('فروش طلا','Sell gold'),opening:gt('ثبت موجودی اولیه طلا','Opening gold balance')};
 const note=type==='buy'?'مبلغ خرید بدون کارمزد را وارد کن؛ کارمزد جداگانه اضافه می‌شود.':type==='sell'?'مبلغ فروش قبل از کسر کارمزد را وارد کن.':'موجودی اولیه را بدون ایجاد تراکنش بانکی ثبت کن؛ بهای خرید اختیاری است.';
 const body=`<input type="hidden" name="type" value="${type}"/><div class="gold-form-note">${gt(note,type==='buy'?'Enter the purchase price before fees.':type==='sell'?'Enter sale proceeds before fees.':'Opening holdings do not change bank balances; cost is optional.')}</div><div class="form-grid">
 ${f(gt('عیار طلا','Gold karat'),'karat',`<select class="select" name="karat">${GOLD_KARATS.map(k=>`<option value="${k}" ${k===kr?'selected':''}>${k}K ${type==='sell'?`(${goldGramLabel(h.remaining[k])} ${gt('گرم','g')})`:''}</option>`).join('')}</select>`,false,gt('عیار هر معامله جدا ثبت و محاسبه می‌شود.','Each karat has its own inventory.'))}
 ${f(gt('وزن طلا (گرم)','Gold weight (grams)'),'grams',`<input class="field" name="grams" inputmode="decimal" required placeholder="مثلاً 2.350"/>`,false,gt('حداکثر ۶ رقم اعشار','Up to 6 decimal places'))}
 ${f(gt('تاریخ ثبت','Date'),'date',`<input class="field" name="date" type="date" value="${today()}" required/>`)}
 ${f(gt('ارز پرداخت / دریافت','Currency'),'currency',`<select class="select" name="currency" id="gold-trade-currency">${currencyOptions(currency)}</select>`)}
 ${f(gt(type==='opening'?'بهای خرید قبلی (اختیاری)':'مبلغ کل بدون کارمزد',type==='opening'?'Historical purchase amount (optional)':'Total price before fees'),'gross',`<input class="field" name="gross" inputmode="decimal" value="" placeholder="0" ${type==='opening'?'':'required'}/>`)}
 ${f(gt('کارمزد / اجرت معامله','Fee / making charge'),'fee',`<input class="field" name="fee" inputmode="decimal" value="0"/>`)}
 ${type==='opening'?'':f(gt(type==='buy'?'پرداخت از حساب (اختیاری)':'واریز به حساب (اختیاری)',type==='buy'?'Pay from account (optional)':'Receive into account (optional)'),'accountId',`<select class="select" name="accountId" id="gold-trade-account">${goldAccountSelector(currency)}</select>`,true,gt('فقط حساب با همان ارز. اگر این انتقال را قبلاً ثبت کرده‌ای، حسابی انتخاب نکن.','Only same-currency accounts. Leave blank if you have already recorded this money movement.'))}
 ${f(gt('معادل تومانی کل (اختیاری)','Historical Toman value (optional)'),'manualIRT',`<input class="field" name="manualIRT" inputmode="decimal" placeholder="${gt('برای بهای تمام‌شده دقیق تاریخی','For historical cost basis')}"/>`,true,gt('برای معاملات گذشته، مبلغ تومانی واقعی همان تاریخ را وارد کن؛ اگر خالی باشد از نرخ تبدیل موجود هنگام ثبت استفاده می‌شود.','For historical trades, enter the actual Toman value at the time. Otherwise the current saved FX quote is used.'))}
 ${f(gt('یادداشت','Notes'),'note',`<textarea class="field" name="note" rows="2" maxlength="350" placeholder="${gt('مثلاً شمش، طلای آب‌شده، رسید خرید...','For example, bar or jewellery receipt')}"></textarea>`,true)}</div>`;
 showModal(labels[type],body,'gold-trade-form',gt('ثبت در کیف پول طلا','Save gold transaction'));
}
function renderGoldWallet(){
 const h=goldHoldings(),wealth=goldWealthSummary(),cur=ws().reportCurrency,rate=goldRateStatus(),g=state.data.settings.goldRates||{},last=rate.updated?fxUpdatedLabel(rate.updated):gt('هنوز دریافت نشده','Not received'),has=h.eq18>1e-7;
 const val=goldFxValue(h.valueIRT,cur),valueText=val===null?'—':money(val,cur)+' '+localizedCurrency(cur);
 const grams18=goldGramLabel(h.eq18,5),pure=goldGramLabel(h.pure,5);
 const trades=[...goldWallet().trades].reverse().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.createdAt||'').localeCompare(a.createdAt||''));
 return `<div class="gold-finance" aria-label="${gt('کیف پول طلا','Gold Wallet')}">
  <div class="gold-lead"><div><span class="gold-label">QABILE / GOLD FINANCE <i></i> V4.2</span><h2>${gt('دارایی طلا، با واحد واقعی وزن','Gold wealth, measured in grams')}</h2><p>${gt('وزن طلای واقعی ثابت می‌ماند؛ ارزش روز آن با قیمت بازار تغییر می‌کند.','Your gold weight stays fixed; market value moves with gold prices.')}</p><div class="gold-actions"><button class="btn primary" data-action="gold-new-buy">${icon('plus',18)} ${gt('خرید طلا','Buy gold')}</button><button class="btn secondary" data-action="gold-new-sell" ${!has?'disabled':''}>${icon('arrow',17)} ${gt('فروش طلا','Sell gold')}</button><button class="btn secondary" data-action="gold-new-opening">${icon('wallet',17)} ${gt('موجودی اولیه','Opening balance')}</button></div></div><div class="gold-lead-symbol" aria-hidden="true">Au<span>79</span></div></div>
  <section class="gold-pricing panel"><div class="gold-pricing-head"><div><p class="gold-overline">LIVE MARKET / IRAN</p><h3>${gt('نرخ مرجع طلا','Reference gold rates')}</h3></div><button class="btn sm secondary" data-action="gold-refresh">${icon('transfer',16)} ${gt('دریافت قیمت','Refresh price')}</button></div><div class="gold-prices"><div><small>${gt('هر گرم طلای ۱۸ عیار','1 g · 18K Gold')}</small><b>${goldMoneyIRT(goldPriceIRT(18))}</b></div><div><small>${gt('هر گرم طلای ۲۴ عیار','1 g · 24K Gold')}</small><b>${goldMoneyIRT(goldPriceIRT(24))}</b></div></div><p class="gold-rate-note ${rate.stale?'gold-stale':''}">${icon('info',15)} ${esc(rate.label)} · ${gt('آخرین ثبت:','As of:')} ${esc(last)}${goldFetchError?' · '+esc(goldFetchError):''} · <a href="https://nerkhara.com/en/api/" target="_blank" rel="noopener noreferrer">${gt('منبع: نرخ‌آرا','Source: NerkhAra')}</a></p><details class="gold-manual-settings"><summary>${gt('مدیریت نرخ دستی و پشتیبان','Manual price and fallback settings')}</summary><form data-form="gold-rates-form" id="gold-rates-form"><div class="form-grid"><label class="form-group"><span class="form-label">${gt('روش قیمت‌گذاری','Pricing mode')}</span><select name="mode" class="select"><option value="auto" ${state.data.settings.goldMode!=='manual'?'selected':''}>${gt('آنلاین با نرخ پشتیبان','Auto with fallback')}</option><option value="manual" ${state.data.settings.goldMode==='manual'?'selected':''}>${gt('دستی','Manual')}</option></select></label>${f(gt('قیمت دستی ۱۸ عیار (تومان/گرم)','Manual 18K (Toman/g)'),'manual18',`<input class="field" name="manual18" inputmode="decimal" value="${g.manual18||''}"/>`)}${f(gt('قیمت دستی ۲۴ عیار (تومان/گرم)','Manual 24K (Toman/g)'),'manual24',`<input class="field" name="manual24" inputmode="decimal" value="${g.manual24||''}"/>`)}</div><button type="submit" class="btn primary">${gt('ذخیره تنظیمات قیمت طلا','Save gold price settings')}</button></form></details></section>
  <div class="gold-metrics"><section class="gold-hero-balance"><span class="gold-overline">PHYSICAL GOLD · PORTFOLIO</span><p>${gt('مجموع دارایی واقعی به معادل ۱۸ عیار','Physical holdings · 18K equivalent')}</p><div class="gold-grams"><strong>${grams18}</strong><span>${gt('گرم','grams')}</span></div><div class="gold-metrics-bottom"><span>${gt('طلای خالص:','Pure gold:')} ${pure} ${gt('گرم','g')}</span><span>${gt('ارزش روز:','Market value:')} ${goldMoneyIRT(h.valueIRT)}</span></div></section><section class="gold-value-card panel"><small>${gt('ارزش روز به ارز انتخابی','Market value in display currency')}</small><strong>${valueText}</strong><small>${gt('تغییر ارز نمایشی فقط روی معادل قیمت اثر دارد.','Display currency does not change gold quantity.')}</small></section><section class="gold-value-card panel"><small>${gt('سود / زیان تحقق‌نیافته','Unrealized gain / loss')}</small><strong class="${h.unrealizedIRT===null?'':'gold-profit '+(h.unrealizedIRT>=0?'plus':'minus')}">${h.unrealizedIRT===null?'—':goldMoneyIRT(h.unrealizedIRT)}</strong><small>${h.unrealizedIRT===null?gt('برای محاسبه، بهای خرید همه موجودی‌ها باید مشخص باشد.','Historical cost basis is required for all holdings.'):gt('بر اساس بهای ثبت‌شده و ارزش روز؛ قبل از کسر هزینه فروش','Based on historical cost and current value; before selling costs')}</small></section></div>
  <div class="gold-submetrics"><div><small>${gt('سود / زیان تحقق‌یافته از فروش‌ها','Realized gain / loss on sales')}</small><strong class="${h.realizedIRT===null?'':h.realizedIRT>=0?'gold-profit plus':'gold-profit minus'}">${h.realizedIRT===null?'—':goldMoneyIRT(h.realizedIRT)}</strong></div><div><small>${gt('بهای تمام‌شده طلای باقی‌مانده','Cost basis of remaining gold')}</small><strong>${goldMoneyIRT(h.totalCostIRT)}</strong></div></div>
  <section class="panel gold-wealth"><div class="gold-wealth-title"><div><p class="gold-overline">WEALTH / IN GOLD</p><h3>${gt('نمایش مجموع دارایی‌ها به طلا','Total liquid wealth in gold')}</h3></div><span>${icon('chart',23)}</span></div><div class="gold-wealth-grid"><div><small>${gt('پول و موجودی حساب‌ها به معادل طلای ۱۸ عیار','Cash and accounts as 18K equivalent')}</small><b>${wealth.cashGram18===null?'—':goldGramLabel(wealth.cashGram18,5)+' '+gt('گرم','g')}</b></div><div><small>${gt('طلا + مانده نقدی به معادل طلای ۱۸ عیار','Physical gold + cash as 18K equivalent')}</small><b>${wealth.allGram18===null?'—':goldGramLabel(wealth.allGram18,5)+' '+gt('گرم','g')}</b></div></div><p>${gt('موجودی واقعی کیف پول طلا و «معادل طلایی حساب‌های نقدی» از هم جدا هستند؛ جمع آنها دوباره‌شماری نمی‌شود. بدهی‌ها و سایر دارایی‌های ثبت‌نشده در این رقم نیستند.','Physical holdings and cash-equivalent gold are separate; no double counting. Debts and untracked assets are excluded.')}</p>${wealth.cash.missing.length?fxHint(wealth.cash.missing):''}</section>
  ${goldWeightTrend()}
  <section class="panel gold-inventory"><div class="gold-section-top"><div><p class="gold-overline">KARAT INVENTORY</p><h3>${gt('موجودی بر اساس عیار','Holdings by karat')}</h3></div><span>${icon('wallet',21)}</span></div><div class="gold-karat-grid">${GOLD_KARATS.map(k=>`<div class="gold-karat-item"><span>${k}K</span><b>${goldGramLabel(h.remaining[k],5)} ${gt('گرم','g')}</b><small>${goldMoneyIRT(goldPriceIRT(k)===null?null:h.remaining[k]*goldPriceIRT(k))}</small></div>`).join('')}</div></section>
  <section class="panel gold-history"><div class="gold-section-top"><div><p class="gold-overline">GOLD JOURNAL</p><h3>${gt('تاریخچه معاملات طلا','Gold transaction history')}</h3></div><b>${trades.length} ${gt('رویداد','records')}</b></div>${trades.length?`<div class="gold-trades">${trades.map(t=>{const actionLabel={buy:gt('خرید','Buy'),sell:gt('فروش','Sell'),opening:gt('موجودی اولیه','Opening')}[t.type]||t.type;return `<div class="gold-trade"><div class="gold-trade-symbol ${t.type}">${icon(t.type==='sell'?'income':'wallet',19)}</div><div class="gold-trade-main"><strong>${actionLabel} · ${t.karat}K</strong><small>${fmtDate(t.date)} · ${goldGramLabel(t.grams,6)} ${gt('گرم','g')}${t.note?' · '+esc(t.note):''}</small><small>${t.accountId?gt('گردش متصل:','Linked account:')+' '+esc(accountName(t.accountId)):gt('ثبت مستقل از حساب بانکی','No bank posting')}</small></div><div class="gold-trade-side"><b>${t.type==='sell'?'−':'+'}${goldGramLabel(t.grams,5)} ${gt('گرم','g')}</b><small>${t.gross?money(t.gross,t.currency)+' '+esc(localizedCurrency(t.currency)):'—'}${t.fee?' · '+gt('کارمزد','Fee')+': '+money(t.fee,t.currency):''}${t.type==='sell'&&t.realizedIRT!==null?' · '+gt('سود/زیان','P/L')+': '+goldMoneyIRT(t.realizedIRT):''}</small><button class="view-btn" data-action="gold-delete-trade" data-id="${esc(t.id)}">${gt('حذف / اصلاح','Delete / correct')}</button></div></div>`}).join('')}</div>`:empty(gt('هنوز طلایی ثبت نشده','No gold holdings yet'),gt('موجودی اولیه یا اولین خرید طلا را ثبت کن.','Record opening gold or your first purchase.'),'gold-new-opening',gt('ثبت طلا','Add gold'))}</section>
  <p class="gold-disclaimer">${gt('این کیف پول برای ثبت حسابداری طلای واقعی است و محل نگهداری یا خریدوفروش آنلاین طلا نیست. نرخ بازار صرفاً مرجع ارزیابی است؛ اجرت، مالیات، اختلاف خریدوفروش و وضعیت واقعی مصنوعات ممکن است قیمت نهایی را تغییر دهند.','This is a tracking ledger, not gold custody or a trading service. Reference quotes may differ from actual buy/sell prices, taxes and making charges.')}</p>
 </div>`;
}
function goldWeightTrend(){
 const trades=[...goldWallet().trades].sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.createdAt||'').localeCompare(b.createdAt||''));
 let current=0;const points=[{date:trades[0]?.date||today(),g:0}];
 for(const t of trades){current=Math.max(0,current+(t.type==='sell'?-1:1)*Number(t.grams)*Number(t.karat)/18);points.push({date:t.date,g:current});}
 const last=points.slice(-24),max=Math.max(1,...last.map(x=>x.g)),W=640,H=160,pad=14;
 const coords=last.map((q,i)=>({x:pad+i*(W-2*pad)/Math.max(1,last.length-1),y:H-pad-(q.g/max)*(H-2*pad)}));
 const line=coords.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' ');
 const area=line+' L'+coords.at(-1).x.toFixed(2)+' '+(H-pad)+' L'+coords[0].x.toFixed(2)+' '+(H-pad)+' Z';
 return `<section class="panel gold-trend"><div class="gold-section-top"><div><p class="gold-overline">GOLD HOLDINGS TREND</p><h3>${gt('روند موجودی طلای شما','Gold holding history')}</h3></div><b>${goldGramLabel(current,4)} ${gt('گرم ۱۸ عیار','g 18K equivalent')}</b></div>${trades.length?`<svg role="img" aria-label="${gt('نمودار موجودی به گرم طلای ۱۸ عیار','18K gram equivalent holding chart')}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="gold-chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6a363" stop-opacity=".32"/><stop offset="1" stop-color="#c6a363" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#gold-chart-fill)"/><path d="${line}" fill="none" stroke="#c6a363" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="gold-trend-axis"><span>${fmtDate(last[0].date)}</span><span>${fmtDate(last.at(-1).date)}</span></div>`:`<div class="gold-chart-empty">${gt('پس از اولین خرید یا ثبت موجودی اولیه، نمودار وزنی ساخته می‌شود.','The chart appears after your first recorded gold holding.')}</div>`}<p class="gold-trend-foot">${gt('این نمودار تغییر وزن دارایی را نشان می‌دهد؛ نمودار قیمت تاریخی یا بازده بازار نیست.','This charts gold weight over time, not historical prices or market return.')}</p></section>`;
}
function goldTradeSave(form){for(const input of form.querySelectorAll?.('[data-calendar-display]')||[])if(!syncCalendarField(input))throw Error('تاریخ طلا معتبر نیست.');const w=ws(),gw=w.goldWallet,type=value(form,'type'),date=value(form,'date'),karat=Number(value(form,'karat')),grams=num(value(form,'grams')),currency=value(form,'currency'),grossRaw=value(form,'gross'),gross=grossRaw?num(grossRaw):0,fee=num(value(form,'fee')||'0'),accountId=value(form,'accountId'),note=value(form,'note'),manualIRTText=value(form,'manualIRT'),manualIRT=manualIRTText?num(manualIRTText):null;
 if(!['buy','sell','opening'].includes(type)||!GOLD_KARATS.includes(karat)||!goldValidGrams(grams)||!isISODate(date)||!CURRENCIES[currency]||!Number.isFinite(gross)||gross<0||gross>=1e15||!Number.isFinite(fee)||fee<0||fee>=1e15||!validCurrencyAmount(gross,currency,true)||!validCurrencyAmount(fee,currency,true)||note.length>350||manualIRT!==null&&(!validAmount(manualIRT)||manualIRT>=1e15))throw Error('وزن، عیار، تاریخ یا مبلغ طلا معتبر نیست.');
 if(type!=='opening'&&(!validAmount(gross)||type==='sell'&&gross<=fee))throw Error('مبلغ معامله باید مثبت و از کارمزد بیشتر باشد.');
 if(type==='opening'&&fee)throw Error('برای ثبت موجودی اولیه، کارمزد را در بهای تمام‌شده لحاظ کن.');
 const linked=accountId?findAccount(accountId):null;if(accountId&&(!linked||linked.currency!==currency))throw Error('ارز حساب انتخابی باید با ارز معامله یکسان باشد.');
 const cashAmount=type==='sell'?gross-fee:gross+fee;
 if(linked&&!validCurrencyAmount(cashAmount,currency))throw Error('مبلغ نهایی با دقت اعشار ارز حساب همخوانی ندارد.');
 if(linked&&type==='buy'&&(accountBalances().get(linked.id)||0)+1e-7<cashAmount)throw Error('موجودی حساب برای خرید و کارمزد کافی نیست.');
 const instant=type==='sell'?gross-fee:gross+fee,recordIRT=manualIRT!==null?manualIRT:fxConvert(instant,currency,'IRT'),hasBasis=Number.isFinite(recordIRT)&&recordIRT>=0;
 const tradeId=uid(),now=new Date().toISOString();
 const trade={id:tradeId,type,date,createdAt:now,karat,grams,currency,gross,fee,accountId:linked?.id||'',note,valueIRT:hasBasis?recordIRT:null,manualIRT:manualIRT!==null};
 if(type==='sell'){
  const lots=gw.lots.filter(l=>l.karat===karat&&l.remainingGrams>0&&(!l.date||l.date<=date)).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.createdAt||'').localeCompare(b.createdAt||''));
  const total=goldRound(lots.reduce((sum,l)=>sum+(Number(l.remainingGrams)||0),0));if(grams>total+1e-7)throw Error('برای فروش در این عیار و تاریخ انتخاب‌شده طلای کافی موجود نیست.');
  let toSell=grams,costIRT=0,hasFullBasis=true;trade.allocations=[];
  for(const lot of lots){if(toSell<=1e-8)break;const part=goldRound(Math.min(toSell,lot.remainingGrams));if(part<=0)continue;trade.allocations.push({lotId:lot.id,grams:part});if(Number.isFinite(lot.unitCostIRT))costIRT+=part*lot.unitCostIRT;else hasFullBasis=false;toSell=goldRound(toSell-part);}
  if(toSell>1e-6)throw Error('موجودی کافی برای تخصیص فروش وجود ندارد.');
  trade.realizedIRT=hasFullBasis&&hasBasis?recordIRT-costIRT:null;
  for(const a of trade.allocations){const lot=gw.lots.find(x=>x.id===a.lotId);lot.remainingGrams=goldRound(lot.remainingGrams-a.grams);}
 }else{
  const basis=(type==='opening'&&gross===0&&manualIRT===null)?null:(hasBasis?recordIRT:null);
  gw.lots.push({id:uid(),tradeId,karat,grams,remainingGrams:grams,unitCostIRT:basis===null?null:basis/grams,date,createdAt:now});
 }
 if(linked){const txId=uid();trade.txId=txId;w.transactions.push({id:txId,goldTradeId:tradeId,type:type==='sell'?'capital_in':'capital_out',amount:roundCur(cashAmount,currency),accountId:linked.id,date,time:currentTime(),party:'کیف پول طلا',note:(type==='sell'?'فروش ':'خرید ')+grams+' گرم طلا، '+karat+' عیار'+(note?' · '+note:''),category:'',createdAt:now});}
 gw.trades.push(trade);
}
function goldDeleteTrade(id){const gw=goldWallet(),trade=gw.trades.find(t=>t.id===id);if(!trade)return;
 if(!ask('این عملیات طلا حذف شود؟ در صورت اتصال به حساب بانکی، گردش متناظر هم برگردانده می‌شود.'))return false;
 if(trade.type==='sell'){for(const a of trade.allocations||[]){const lot=gw.lots.find(l=>l.id===a.lotId);if(!lot)throw Error('رکورد خرید مرتبط با این فروش یافت نشد؛ برای جلوگیری از خطا حذف انجام نشد.');}}
 else{const lot=gw.lots.find(l=>l.tradeId===trade.id);if(!lot)throw Error('موجودی مرتبط با این خرید پیدا نشد.');if(lot.remainingGrams+1e-6<lot.grams)throw Error('از این موجودی قبلاً فروش ثبت شده است. ابتدا فروش‌های مرتبط را حذف کن.');}
 if(trade.type==='sell'){for(const a of trade.allocations||[]){const lot=gw.lots.find(l=>l.id===a.lotId);lot.remainingGrams=goldRound(lot.remainingGrams+a.grams);}}
 else gw.lots=gw.lots.filter(l=>l.tradeId!==trade.id);
 gw.trades=gw.trades.filter(x=>x.id!==id);ws().transactions=ws().transactions.filter(t=>t.goldTradeId!==id);return true;
}
function goldSaveRates(form){const settings=state.data.settings,mode=value(form,'mode'),m18=value(form,'manual18'),m24=value(form,'manual24');if(!['auto','manual'].includes(mode))throw Error('روش قیمت‌گذاری طلا معتبر نیست.');const checked={};for(const [k,v] of [['manual18',m18],['manual24',m24]]){if(v===''){checked[k]=null;continue;}const n=num(v);if(!validAmount(n)||n>=1e12)throw Error('نرخ دستی طلا معتبر نیست.');checked[k]=n;}
 if(mode==='manual'&&!checked.manual18&&!checked.manual24)throw Error('برای حالت دستی دست‌کم نرخ یکی از عیارهای ۱۸ یا ۲۴ را وارد کن.');
 settings.goldRates={...(settings.goldRates||{}),...checked,manualUpdated:new Date().toISOString()};settings.goldMode=mode;
}

/* Keyboard-accessible command navigation: no data leaves the device. */
const COMMAND_PAGES=[
 ['intelligence','اتاق فرمان مالی','نمای جامع مدیریتی، سررسید و تحلیل‌ها','chart'],
 ['wealth','مرکز ثروت','ارزش کل، طلا و بدهی‌ها','chart'],
 ['dashboard','داشبورد مالی','خانه و وضعیت ماهانه','dashboard'],
 ['transactions','تراکنش‌ها','ثبت درآمد، هزینه و انتقال','transactions'],
 ['bank','صندوق پیامک بانکی','اتصال یک‌باره و بررسی تراکنش‌ها','receipt'],
 ['accounts','حساب‌ها و کیف پول‌ها','موجودی حساب‌ها','wallets'],
 ['debts','طلب‌ها و بدهی‌ها','تعهدات و تسویه','debts'],
 ['checks','مدیریت چک‌ها','چک دریافتی و پرداختی','receipt'],
 ['gold','کیف پول طلا','خرید، فروش و ارزش روز','gold'],
 ['fx-market','بازار ارزها','۳۴ ارز و نرخ تبدیل','transfer'],
 ['goals','اهداف پس‌انداز','برنامه‌های مالی','chart'],
 ['recurring','تراکنش‌های دوره‌ای','پرداخت‌های منظم','calendar'],
 ['reminders','مرکز یادآورها','سررسید و برنامه‌ها','bell'],
 ['reports','تحلیل و گزارش‌ها','بودجه و نمودارها','reports'],
 ['audit','سلامت اطلاعات','کنترل سازگاری داده‌ها','shield'],
 ['settings','تنظیمات و پشتیبان','امنیت و ظاهر برنامه','settings'],
 ['help','راهنمای حساب‌یار','آموزش استفاده','book']
];
const COMMAND_EN={bank:['Bank inbox','Pair devices and review bank transactions'],intelligence:['Command center','Executive dashboard and action radar'],wealth:['Wealth center','Net worth, gold and liabilities'],dashboard:['Financial dashboard','Monthly overview'],transactions:['Transactions','Income, expenses and transfers'],accounts:['Accounts & wallets','Balances by currency'],debts:['Debts & receivables','Obligations and settlements'],checks:['Checks','Incoming and outgoing checks'],gold:['Gold wallet','Gold trades and valuation'],'fx-market':['Currency market','34 currencies and exchange rates'],goals:['Savings goals','Financial goals'],recurring:['Recurring transactions','Scheduled payments'],reminders:['Reminders','Due dates and alerts'],reports:['Reports & analytics','Budgets and charts'],audit:['Data integrity','Check ledger consistency'],settings:['Settings & backup','Security and appearance'],help:['Help center','How to use Hesabyar']};
function commandResultsHtml(term=''){
 const q=String(term).trim().toLocaleLowerCase();const found=COMMAND_PAGES.filter(([p,t,h])=>!q||(t+' '+h+' '+p+' '+(COMMAND_EN[p]||[]).join(' ')).toLocaleLowerCase().includes(q));
 return `${!q?`<button type="button" class="q31-command-item q31-command-primary" data-action="command-new-tx">${icon('plus',18)}<span><strong>${gt('ثبت تراکنش جدید','New transaction')}</strong><small>${gt('میانبر عملیات مالی','Quick financial action')}</small></span><i>+</i></button>`:''}${found.map(([p,t,h,ic])=>`<button type="button" class="q31-command-item" data-action="command-nav" data-page="${p}">${icon(ic,19)}<span><strong>${esc(gt(t,COMMAND_EN[p]?.[0]||t))}</strong><small>${esc(gt(h,COMMAND_EN[p]?.[1]||h))}</small></span>${icon('chevron',15)}</button>`).join('')||`<p class="q31-command-no-results">${gt('بخشی با این عبارت پیدا نشد.','No matching section found.')}</p>`}`;
}
function updateCommandResults(term){const el=document.getElementById('q31-command-results');if(el)el.innerHTML=commandResultsHtml(term);}
function closeCommandPalette(){const root=document.getElementById('command-root');if(root)root.innerHTML='';}
function openCommandPalette(){if(state.locked||state.modal)return;state.menu=false;
 const root=document.getElementById('command-root');if(!root)return;
 root.innerHTML=`<div class="q31-command-backdrop" data-action="close-command"><section class="q31-command-dialog" role="dialog" aria-modal="true" aria-label="${gt('جست‌وجو در بخش‌های حساب‌یار','Find a section')}"><div class="q31-command-field">${icon('search',21)}<input type="search" data-command-search aria-label="جست‌وجو" placeholder="${gt('نام بخش یا عملیات را بنویسید…','Search pages or actions…')}" autocomplete="off"/><button type="button" data-action="close-command" class="q31-escape">ESC</button></div><div class="q31-command-label">${gt('دسترسی سریع به بخش‌ها','Quick navigation')}</div><div id="q31-command-results" class="q31-command-results">${commandResultsHtml()}</div><div class="q31-command-help">${gt('برای باز کردن بخش، روی گزینه موردنظر بزنید.','Select a section to open it.')}</div></section></div>`;
 root.querySelector('[data-command-search]')?.focus();
}
document.addEventListener('keydown',event=>{
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
  if(!state.locked){event.preventDefault();document.querySelector('#command-root .q31-command-dialog')?closeCommandPalette():openCommandPalette();}
 }else if(event.key==='Escape'&&document.querySelector('#command-root .q31-command-dialog'))closeCommandPalette();
});
function renderShell(){return q65Scoped(()=>renderShellCore());}
function renderShellCore(){
 const activeTheme=applyThemeBranding(state.data.settings.theme||'studio');
 document.body.dataset.theme=activeTheme;
 syncVisualEffects();
 const titles={explore:'کاوشگر اطلاعات',planner:'آزمایشگاه سناریو',intelligence:'اتاق فرمان مالی',wealth:'چشم‌انداز ثروت',audit:'سلامت اطلاعات',reminders:'تقویم و یادآورها',dashboard:'داشبورد مالی',transactions:'دفتر تراکنش‌ها',accounts:'حساب‌ها و کیف پول‌ها',debts:'طلب‌ها و بدهی‌ها',checks:'مدیریت چک‌ها',recurring:'پرداخت‌های دوره‌ای',goals:'اهداف پس‌انداز',reports:'گزارش‌ها و تحلیل',settings:'تنظیمات',bank:'صندوق پیامک بانکی',help:'راهنمای حساب‌یار','fx-market':'بازار ارزها','gold':'کیف پول طلا'};
 const subtitles={explore:'جست‌وجوی سراسری در همه سوابق دفتر فعال',planner:'برآورد پس‌انداز با فرض‌های قابل تغییر',intelligence:'مرکز تحلیل، مدیریت و تصمیم‌سازی بر پایه داده‌های واقعی',wealth:'دید کامل به دارایی‌ها، تعهدات و تغییرات مالی',audit:'بررسی ساختار اطلاعات بدون تغییر داده‌ها',reminders:'زمان‌بندی تعهدات و کارهای مالی',dashboard:'وضعیت واقعی دفتر مالی شما',transactions:'ورودی‌ها، خروجی‌ها و انتقال‌ها',accounts:'موجودی حساب‌ها با ارز اصلی',debts:'پرداخت‌ها، وصول‌ها و مانده افراد',checks:'سوابق و سررسید چک‌ها',recurring:'عملیات مالی تکرارشونده',goals:'از برنامه تا پیشرفت واقعی',reports:'تحلیل دخل‌وخرج و بودجه',settings:'ظاهر، داده‌ها، پشتیبان و امنیت',bank:'تشخیص و تأیید تراکنش‌های بانکی؛ بدون خواندن مستقیم پیامک',help:'آشنایی با تمام امکانات','fx-market':'۳۴ ارز و نرخ‌های تبدیل','gold':'دارایی واقعی طلا و گردش آن'};
 const isPersonal=state.workspace==='personal';
 const navTop=[['intelligence','فرماندهی','chart'],['gold','کیف پول طلا','gold'],['wealth','ثروت','chart'],['dashboard','خانه','dashboard'],['transactions','تراکنش‌ها','transactions'],['accounts','حساب‌ها','wallets'],['reports','گزارش‌ها','reports']];
 // Contextual workspace links remain real navigation, not decorative/inert controls.
 const sigPaths={explore:['transactions','accounts','checks'],planner:['goals','reports','wealth'],intelligence:['gold','planner','wealth'],wealth:['accounts','gold','reports'],dashboard:['transactions','accounts','reports'],transactions:['accounts','debts','checks'],accounts:['transactions','wealth','fx-market'],gold:['wealth','fx-market','reports'],reports:['dashboard','wealth','transactions'],debts:['checks','reminders','transactions'],checks:['reminders','debts','accounts'],recurring:['reminders','transactions','accounts'],goals:['wealth','accounts','reports'],reminders:['checks','recurring','debts'],'fx-market':['accounts','gold','wealth'],settings:['bank','audit','help'],bank:['transactions','accounts','settings'],audit:['settings','wealth','help'],help:['dashboard','settings','wealth']};
 const sigIcons={explore:'search',planner:'chart',intelligence:'chart',wealth:'chart',accounts:'wallets',gold:'gold',reports:'reports',dashboard:'dashboard',transactions:'transactions',debts:'debts',checks:'receipt',reminders:'bell',recurring:'calendar',goals:'chart','fx-market':'transfer',settings:'settings',bank:'receipt',audit:'shield',help:'book'};
 const sigNearby=(sigPaths[state.page]||sigPaths.wealth).map(key=>`<button type="button" class="sig-route-chip" data-action="nav" data-page="${key}">${icon(sigIcons[key]||'chart',15)}<span>${titles[key]}</span></button>`).join('');

 const toplink=([page,label,ic])=>`<button type="button" class="v4-toplink ${state.page===page?'selected':''}" data-action="nav" data-page="${page}" aria-current="${state.page===page?'page':'false'}">${icon(ic,17)}<span>${label}</span></button>`;
 document.body.dataset.q45Private=state.privacy?'on':'off';
 document.body.dataset.q45Page=state.page;
 document.getElementById('app').innerHTML=`
 ${storageConflict?`<div role="alert" class="section-note" style="position:sticky;top:0;z-index:9999;background:#502b27;color:white;padding:13px 20px;font-weight:700">دفتر در یک تب دیگر تغییر کرده است. ذخیره در این تب متوقف شد تا داده‌ها از بین نروند. بدون ثبت تغییر جدید، این صفحه را تازه‌سازی کن.</div>`:''}
 <div class="mobile-scrim fo-scrim v4-scrim ${state.menu?'show':''}" data-action="close-menu"></div>
 <aside class="sidebar fo-drawer v4-drawer ${state.menu?'open':''}" aria-label="تمام بخش‌های حساب‌یار">
  <div class="v4-drawer-title"><span class="v4-drawer-monogram">Q</span><div><b>حساب‌یار</b><small>QABILE FINANCE / 7.6 AUTO BANK</small></div><button type="button" data-action="close-menu" class="mobile-menu-close fo-drawer-close" aria-label="بستن منو">×</button></div>
  <div class="v4-drawer-workspace"><span>دفتر فعال</span>${workspacePicker()}</div>
  <button type="button" class="q31-side-search" data-action="open-command">${icon('search',17)}<span>جست‌وجو در همه بخش‌ها</span><kbd>Ctrl K</kbd></button>
  <div class="nav-section"><span class="side-label">نمای کلی</span><nav class="nav">${navButton('intelligence','اتاق فرمان','chart')}${navButton('explore','کاوشگر اطلاعات','search')}${navButton('planner','آزمایشگاه سناریو','chart')}${navButton('wealth','مرکز ثروت','chart')}${navButton('dashboard','داشبورد مالی','dashboard')}${navButton('reports','گزارش‌ها و بودجه','reports')}</nav></div>
  <div class="nav-section"><span class="side-label">حسابداری</span><nav class="nav">${navButton('transactions','تراکنش‌ها','transactions')}${navButton('bank','صندوق پیامک بانکی'+(state.data.workspaces.personal.bankInbox.filter(x=>x.status==='pending').length+state.data.workspaces.business.bankInbox.filter(x=>x.status==='pending').length?' · '+(state.data.workspaces.personal.bankInbox.filter(x=>x.status==='pending').length+state.data.workspaces.business.bankInbox.filter(x=>x.status==='pending').length):''),'receipt')}${navButton('accounts','حساب‌ها','wallets')}${navButton('debts','طلب‌ها و بدهی‌ها','debts')}${navButton('checks','چک‌ها و سررسیدها','receipt')}</nav></div>
  <div class="nav-section"><span class="side-label">دارایی‌ها و برنامه‌ها</span><nav class="nav">${navButton('gold','کیف پول طلا','gold')}${navButton('fx-market','بازار ۳۴ ارز','transfer')}${navButton('goals','اهداف پس‌انداز','chart')}${navButton('recurring','تراکنش‌های دوره‌ای','calendar')}${navButton('reminders','یادآورها','bell')}</nav></div>
  <div class="nav-section preferences"><span class="side-label">برنامه</span><nav class="nav">${navButton('audit','سلامت اطلاعات','shield')}${navButton('settings','تنظیمات و پشتیبان','settings')}${navButton('help','راهنمای برنامه','book')}</nav></div>
  <div class="v4-drawer-foot">${icon('shield',18)} اطلاعات به‌صورت محلی در مرورگر ذخیره می‌شوند.</div>
 </aside>
 <div class="fo-app-layout v4-layout">
  <header class="fo-global-header v4-header">
    <div class="v4-header-inner">
     <button class="v4-identity" data-action="nav" data-page="wealth" aria-label="حساب‌یار، نمای ثروت"><span class="v4-identity-icon"><img src="themes/${activeTheme}.svg" width="37" height="37" alt="نشان حساب‌یار"></span><span class="v4-identity-name"><strong>حساب‌یار</strong><small>QABILE FINANCE</small></span></button>
     <nav class="v4-topnav" aria-label="صفحات اصلی">${navTop.map(toplink).join('')}</nav>
     <div class="v4-header-actions"><button class="v4-header-btn q45-privacy-toggle" data-action="q45-privacy" aria-pressed="${state.privacy?'true':'false'}" title="${gt('پوشاندن اطلاعات حساس','Hide sensitive data')}">${icon(state.privacy?'lock':'shield',20)}<span>${gt('حریم خصوصی','Privacy')}</span></button><button class="v4-header-btn v4-search" data-action="open-command" title="جست‌وجوی سریع Ctrl+K">${icon('search',20)}<span>جست‌وجو</span><kbd>Ctrl K</kbd></button><button class="v4-header-btn v4-reminders" data-action="nav" data-page="reminders" aria-label="یادآورها">${icon('bell',20)}${reminderBadge()?`<span class="reminder-counter">${Math.min(reminderBadge(),99)}</span>`:''}</button><button class="v4-header-btn v4-lang" data-action="switch-language" title="تغییر زبان">${locale()==='en'?'فا':'EN'}</button><button class="v4-header-btn v4-menu-trigger" data-action="toggle-menu" aria-label="تمام بخش‌ها" aria-expanded="${state.menu?'true':'false'}">${icon('menu',22)}</button></div>
    </div>
  </header>
  <main class="main fo-main v4-main safe-area">
   <div class="v4-workspace-line"><div class="v4-path"><span class="v4-path-dot"></span><span>${isPersonal?'دفتر شخصی':'دفتر کسب‌وکار'}</span><span class="v4-path-separator">/</span><b>${titles[state.page]}</b></div><div class="v4-workspace-wrap"><span class="v4-date">${fmtDate(today())}</span>${workspacePicker()}</div></div>
   <section class="v4-page-intro fo-page-heading" data-q44-page="${state.page}"><div class="q44-index" aria-hidden="true">${String(Object.keys(titles).indexOf(state.page)+1).padStart(2,'0')}</div><div class="v4-page-title"><span class="v4-eyebrow">QABILE FINANCE / SIGNATURE · VOL. 07.6</span><h1>${titles[state.page]}</h1><p>${subtitles[state.page]}</p></div><div class="v4-intro-actions">${state.page!=='help'?`<button class="v4-button v4-button-outline" data-action="help-context">${icon('info',17)} راهنمای بخش</button>`:''}<button class="v4-button v4-button-primary" data-action="new-tx">${icon('plus',18)} تراکنش جدید</button></div></section>
   <nav class="sig-workspace-rail" aria-label="${gt('دسترسی مرتبط','Related sections')}"><div class="sig-rail-identity"><span class="sig-rail-seal" aria-hidden="true">Q</span><span class="sig-rail-desc"><b>${gt('دسترسی هوشمند','Quick navigation')}</b><small>${gt('بخش‌های مرتبط با صفحه فعلی','Related financial workspaces')}</small></span></div><div class="sig-rail-links">${sigNearby}</div></nav>
   <div class="page-entry fo-page-entry v4-content" data-current-page="${state.page}">${renderPage()}</div>
   <footer class="v4-footer"><span>QABILE FINANCE OS 7.6 · AUTO BANK</span><span>نسخه آزمایشی — برای نگهداری داده‌ها پشتیبان تهیه کنید</span></footer>
  </main>
 </div>
 <nav class="mobile-bar fo-bottom-dock v4-mobile-dock" aria-label="دسترسی سریع موبایل"><button class="${state.page==='intelligence'?'selected':''}" data-action="nav" data-page="intelligence">${icon('chart',21)}<span>فرمان</span></button><button class="${state.page==='transactions'?'selected':''}" data-action="nav" data-page="transactions">${icon('transactions',21)}<span>گردش‌ها</span></button><button class="v4-mobile-add" data-action="new-tx" aria-label="ثبت تراکنش">${icon('plus',24)}</button><button class="${state.page==='gold'?'selected':''}" data-action="nav" data-page="gold">${icon('gold',21)}<span>طلا</span></button><button class="${state.menu?'selected':''}" data-action="toggle-menu">${icon('menu',21)}<span>بخش‌ها</span></button></nav>`;
 localize(document.getElementById('app'));
 upgradeCalendarInputs(document.getElementById('app'));
 runVisualEnhancements();
 if(state.tourActive)requestAnimationFrame(updateTourOverlay);
}
/* GRAND 4.5 / Executive Command Center: strictly read-only derived views. */
function q45Delta(current,previous){
 if(!Number.isFinite(current)||!Number.isFinite(previous)||previous<=0)return null;
 return (current-previous)/previous*100;
}
function q45InlineSpark(values){
 const clean=values.map(v=>Math.max(0,Number(v)||0));const w=320,h=110,p=8,max=Math.max(1,...clean);
 const points=clean.map((v,i)=>[p+(i/Math.max(1,clean.length-1))*(w-p*2),h-p-v/max*(h-p*2)]);
 const line=points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+','+y.toFixed(2)).join(' ');
 const area=line+' L'+(w-p)+','+(h-p)+' L'+p+','+(h-p)+' Z';
 return `<svg class="q45-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${gt('روند درآمد ماهانه','Monthly income trend')}"><defs><linearGradient id="q45-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#q45-area)"/><path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function q45DueItems(){
 const end=addDays(today(),21),items=[];
 for(const c of ws().checks||[])if(c.status==='pending'&&isISODate(c.dueDate)&&c.dueDate<=end)items.push({date:c.dueDate,label:gt('چک ','Check · ')+(c.direction==='incoming'?gt('دریافتی','Incoming'):gt('پرداختی','Outgoing'))+' · '+(c.party||''),page:'checks',kind:'check'});
 for(const d of ws().debts||[])if(remaining(d)>0&&isISODate(d.dueDate)&&d.dueDate<=end)items.push({date:d.dueDate,label:(d.direction==='receivable'?gt('طلب','Receivable'):gt('بدهی','Debt'))+' · '+(d.person||''),page:'debts',kind:'debt'});
 for(const r of ws().customReminders||[])if(!r.completed&&isISODate(r.dueDate)&&r.dueDate<=end)items.push({date:r.dueDate,label:r.title,page:'reminders',kind:'reminder'});
 return items.sort((a,b)=>a.date.localeCompare(b.date));
}
function renderLegacyCommandCenter(){
 const book=ws(),cur=book.reportCurrency,p=wealthPortfolio(),dataOk=!(p.missing||[]).length;
 const month=monthNow(),current=monthSummaryView(month,cur),months=recentMonths(state.intelligenceRange||6);
 const summaries=months.map(m=>monthSummaryView(m,cur)),chartOk=summaries.every(s=>!s.incomplete);
 const categories=spendByCategoryView(month,cur),categoryOk=!categories.missing.length;
 const categoryRows=categories.rows.slice(0,6),categoryTotal=categories.rows.reduce((sum,row)=>sum+row[1],0),maxCategory=Math.max(1,...categoryRows.map(x=>x[1]));
 const values=chartOk?summaries.map(x=>x.income):[],max=Math.max(1,...summaries.map(s=>Math.max(s.income,s.expense)));
 const due=q45DueItems(),audit=window.QabileWealth.auditLedger(book,state.data.settings),balances=accountBalances();
 const accounts=book.accounts||[],goals=(book.goals||[]).slice().sort((a,b)=>(b.dueDate||'9999').localeCompare(a.dueDate||'9999')).slice(0,4);
 const prev=monthSummaryView(recentMonths(2)[0],cur),delta=(!prev.incomplete&&!current.incomplete)?q45Delta(current.expense,prev.expense):null;
 const moneyOrDash=(n,valid=true)=>valid&&Number.isFinite(n)?money(n,cur):'—';
 const deadlineCount=due.length,shownDue=due.slice(0,7);
 const auditLabel=audit.errors?gt('نیازمند اصلاح','Needs attention'):audit.warnings?gt('نیازمند بررسی','Review warnings'):gt('بدون خطای ساختاری مهم','No critical structural errors');
 const flags=[{num:accounts.length,label:gt('حساب فعال','Accounts'),ic:'wallets'},{num:deadlineCount,label:gt('سررسیدهای فوری','Actionable deadlines'),ic:'bell'},{num:(book.goals||[]).length,label:gt('هدف مالی','Savings goals'),ic:'chart'},{num:audit.errors,label:gt('خطای ساختاری','Critical data issues'),ic:'shield'}];
 const bare=(book.transactions||[]).length===0&&accounts.length===0;
 return `<div class="q45-command" aria-label="${gt('مرکز فرمان مالی','Financial command center')}">
  <section class="q45-stage" aria-labelledby="q45-stage-title"><div class="q45-stage-text"><div class="q45-overline"><i></i> QABILE / PRIVATE WEALTH INTELLIGENCE <span>№ 01—45</span></div><p class="q45-pretitle">${gt('کنترل، وضوح و آینده‌نگری','CONTROL / CLARITY / PERSPECTIVE')}</p><h2 id="q45-stage-title">${gt('اتاق فرمان مالی تو','Your financial command deck')}</h2><p class="q45-lede">${gt('تمام حساب‌ها، تصمیم‌ها، تعهدات و حرکت سرمایه؛ در یک نمای مدیریتی پویا. اعداد از دفتر فعلی محاسبه می‌شوند و هیچ داده‌ای به سرویس بیرونی ارسال نمی‌شود.','A live, private view of accounts, obligations, goals and cash flow, derived from your local ledger.')}</p><div class="q45-stage-actions"><button class="q45-primary-action" data-action="new-tx">${icon('plus',18)} ${gt('تراکنش جدید','New transaction')}</button><button class="q45-secondary-action" data-action="nav" data-page="reports">${gt('کاوش گزارش‌ها','Explore analytics')} ${icon('arrow',17)}</button></div><div class="q45-stage-tags"><span>${state.workspace==='personal'?'PERSONAL LEDGER':'BUSINESS LEDGER'}</span><span>${esc(CURRENCIES[cur])}</span><span>${gt('ثبت و نگهداری محلی','LOCAL-FIRST')}</span></div></div><div class="q45-orbit-display" aria-hidden="true"><div class="q45-orbit q45-orbit-outer"></div><div class="q45-orbit q45-orbit-middle"></div><div class="q45-orbit q45-orbit-inner"></div><div class="q45-orbit-center"><b>Q</b><span>FINANCE<br/>OPERATING<br/>SYSTEM</span></div><div class="q45-orbit-constellation one"></div><div class="q45-orbit-constellation two"></div><div class="q45-orbit-constellation three"></div></div></section>
  <div class="q45-overview-strip">${flags.map((f,i)=>`<button class="q45-brief" data-action="nav" data-page="${['accounts','reminders','goals','audit'][i]}"><span class="q45-brief-top">${icon(f.ic,17)} <small>0${i+1}</small></span><strong>${f.num.toLocaleString(locale()==='en'?'en-US':'fa-IR')}</strong><span>${f.label}</span></button>`).join('')}</div>
  <div class="q45-main-bento">
   <section class="q45-chamber q45-chamber-wealth"><div class="q45-chamber-top"><span>${gt('برآورد ثروت','NET WEALTH / SNAPSHOT')}</span>${icon('chart',21)}</div><div class="q45-wealth-label">${gt('ارزش خالص ثبت‌شده','Recorded net worth')}</div><div class="q45-wealth-amount q45-money">${dataOk&&accounts.length?moneyOrDash(p.net):'—'}<small>${esc(CURRENCIES[cur])}</small></div><p>${bare?gt('با ساخت اولین حساب، این نما فعال می‌شود.','Create your first account to populate this view.'):!dataOk?gt('به‌دلیل نرخ تبدیل ناموجود، مجموع ناقص نشان داده نمی‌شود.','Missing exchange rates prevent an accurate total.'):gt('دارایی‌ها منهای بدهی‌ها؛ بر اساس اطلاعات ثبت‌شده و نرخ‌های نمایشی.','Recorded assets less liabilities, using displayed FX rates.')}</p><div class="q45-wealth-pills"><span><i class="q45-dot green"></i>${gt('دارایی','Assets')}: <b class="q45-money">${moneyOrDash(p.assets,dataOk)}</b></span><span><i class="q45-dot coral"></i>${gt('تعهدات','Liabilities')}: <b class="q45-money">${moneyOrDash(p.liabilities,dataOk)}</b></span></div><button class="q45-text-link" data-action="nav" data-page="wealth">${gt('نمای تفصیلی دارایی‌ها','Full wealth breakdown')} ${icon('arrow',16)}</button></section>
   <section class="q45-chamber q45-chamber-cash"><div class="q45-chamber-top"><span>${gt('خلاصه ماه جاری','CURRENT MONTH / PULSE')}</span>${icon('reports',21)}</div><div class="q45-trend-title">${gt('جریان درآمد و هزینه','Income & expenditure')}</div><div class="q45-two-metrics"><div><label>${gt('درآمد','Income')}</label><b class="q45-money">${moneyOrDash(current.income,!current.incomplete)}</b></div><div><label>${gt('هزینه','Expenses')}</label><b class="q45-money">${moneyOrDash(current.expense,!current.incomplete)}</b></div></div><div class="q45-cash-art">${chartOk?q45InlineSpark(values):`<div class="q45-unavailable">${gt('نرخ تبدیل بعضی ارزها مشخص نیست','Exchange rates missing')}</div>`}</div><div class="q45-month-net"><span>${gt('مازاد / کسری ماه','Monthly surplus / deficit')}</span><strong class="q45-money ${current.net<0?'is-negative':''}">${moneyOrDash(current.net,!current.incomplete)}</strong></div></section>
   <section class="q45-chamber q45-chamber-actions"><div class="q45-chamber-top"><span>${gt('اقدامات فوری','PRIORITY / ACTION RADAR')}</span>${icon('bell',20)}</div><h3>${gt('سررسیدهای پیشِ رو','What needs attention')}</h3>${due.length?`<div class="q45-deadline-list">${shownDue.map((r,i)=>`<button data-action="nav" data-page="${r.page}" class="q45-deadline"><span class="q45-deadline-index">${String(i+1).padStart(2,'0')}</span><span class="q45-deadline-info"><b>${esc(r.label)}</b><small>${fmtDate(r.date)} · ${r.date<today()?gt('سررسید گذشته','Overdue'):gt('تا ۲۱ روز آینده','Within 21 days')}</small></span>${icon('arrow',16)}</button>`).join('')}</div>`:`<div class="q45-clear-state"><span class="q45-clear-icon">${icon('check',24)}</span><strong>${gt('سررسید فوری ثبت نشده','No immediate deadlines')}</strong><p>${gt('چک‌ها، بدهی‌ها و یادآورهای ۲۱ روز آینده اینجا دیده می‌شوند.','Checks, debts and reminders due in 21 days will appear here.')}</p></div>`}<button class="q45-text-link" data-action="nav" data-page="reminders">${gt('تقویم مالی','Open financial calendar')} ${icon('arrow',16)}</button></section>
   <section class="q45-chamber q45-chamber-chart"><div class="q45-chamber-top"><span>${gt('روند نقدی','CASH FLOW / EXPLORER')}</span><div class="q45-chart-switch"><button data-action="q45-range" data-range="6" aria-pressed="${state.intelligenceRange===6?'true':'false'}">6M</button><button data-action="q45-range" data-range="12" aria-pressed="${state.intelligenceRange===12?'true':'false'}">12M</button></div></div><h3>${gt('ریتم درآمد و هزینه','The rhythm of your money')}</h3>${chartOk?`<div class="q45-chart" data-months="${months.length}" style="--q45-cols:${months.length}" role="img" aria-label="${gt('مقایسه ماهانه درآمد و هزینه','Monthly income and expense comparison')}">${months.map((m,i)=>`<div class="q45-chart-col" title="${esc(fmtMonth(m))} • ${gt('درآمد','Income')}: ${moneyOrDash(summaries[i].income)} • ${gt('هزینه','Expense')}: ${moneyOrDash(summaries[i].expense)}"><div class="q45-chart-pair"><span class="q45-chart-income" style="--q45-bar:${(summaries[i].income/max*100).toFixed(2)}%"></span><span class="q45-chart-expense" style="--q45-bar:${(summaries[i].expense/max*100).toFixed(2)}%"></span></div><small>${esc(calendarMonthName(Number(m.slice(0,4)),Number(m.slice(5))))}</small></div>`).join('')}</div>`:`<div class="q45-unavailable">${gt('برای نمایش نمودار ترکیبی باید نرخ تبدیل همه ارزهای استفاده‌شده مشخص باشد.','Complete the required exchange rates to display the combined chart.')}</div>`}<div class="q45-chart-legend"><span><i class="q45-dot green"></i>${gt('درآمد','Income')}</span><span><i class="q45-dot coral"></i>${gt('هزینه','Expense')}</span><span class="q45-rates-note">${gt('محاسبه با نرخ نمایشی فعلی؛ نه نرخ تاریخی','Converted at current displayed rates, not historical rates')}</span></div></section>
   <section class="q45-chamber q45-chamber-categories"><div class="q45-chamber-top"><span>${gt('ردپای هزینه‌ها','SPENDING / ANATOMY')}</span>${icon('chart',21)}</div><h3>${gt('هزینه‌ها کجا رفته‌اند؟','Where the money goes')}</h3>${!categoryOk?`<div class="q45-unavailable">${gt('نرخ تبدیل برخی هزینه‌ها ناموجود است.','Some expense exchange rates are missing.')}</div>`:categoryRows.length?`<div class="q45-categories"><div class="q45-category-ring" style="--q45-arc:${Math.round(categoryRows[0][1]/Math.max(1,categoryTotal)*100)}%"><strong>${Math.round(categoryRows[0][1]/Math.max(1,categoryTotal)*100)}٪</strong><small>${gt('بزرگ‌ترین دسته','Top category')}</small></div><div class="q45-category-bars">${categoryRows.map(([name,value],i)=>`<div class="q45-category"><div><span>${esc(name)}</span><b class="q45-money">${money(value,cur)}</b></div><div class="q45-progress"><i style="width:${Math.min(100,Math.max(0,value/maxCategory*100)).toFixed(1)}%;--q45-bar-index:${i}"></i></div></div>`).join('')}</div></div>`:`<div class="q45-clear-state"><span class="q45-clear-icon">${icon('receipt',22)}</span><strong>${gt('هزینه‌ای در این ماه ثبت نشده','No expenses this month')}</strong><p>${gt('با ثبت هزینه، نقشه دسته‌بندی ساخته می‌شود.','Your category breakdown appears after adding an expense.')}</p></div>`}<div class="q45-category-foot">${gt('تغییر هزینه نسبت به ماه قبل','Expense change vs. previous month')}: <b>${delta===null?'—':(delta>0?'+':'')+Math.round(delta).toLocaleString(locale()==='en'?'en-US':'fa-IR')+'٪'}</b></div></section>
   <section class="q45-chamber q45-chamber-goals"><div class="q45-chamber-top"><span>${gt('پروژه‌های مالی','GOALS / MILESTONES')}</span>${icon('chart',21)}</div><h3>${gt('نقشه اهداف تو','Your wealth milestones')}</h3>${goals.length?`<div class="q45-goals">${goals.map((g,i)=>{const amount=goalSaved(g),target=Math.max(0,Number(g.target)||0),progress=target?Math.min(100,Math.max(0,amount/target*100)):0;return `<button class="q45-goal" data-action="nav" data-page="goals"><div class="q45-goal-title"><span>0${i+1} · ${esc(g.title)}</span><b>${Math.round(progress)}٪</b></div><div class="q45-progress"><i style="width:${progress.toFixed(1)}%"></i></div><small class="q45-money">${money(amount,g.currency)} / ${money(target,g.currency)} ${esc(CURRENCIES[g.currency]||g.currency)}</small></button>`}).join('')}</div>`:`<div class="q45-clear-state"><span class="q45-clear-icon">${icon('chart',23)}</span><strong>${gt('هنوز هدف مالی مشخص نشده','No goals yet')}</strong><p>${gt('برای پس‌انداز، خرید دارایی یا پروژه‌های بزرگ هدف تعریف کن.','Set a target for saving, purchases or future projects.')}</p><button class="q45-inline-action" data-action="new-goal">${gt('ساخت هدف','Create goal')}</button></div>`}</section>
   <section class="q45-chamber q45-chamber-accounts"><div class="q45-chamber-top"><span>${gt('اکوسیستم حساب‌ها','ACCOUNT / CONSTELLATION')}</span>${icon('wallets',21)}</div><h3>${gt('موجودی در هر حساب','Individual account balances')}</h3>${accounts.length?`<div class="q45-accounts">${accounts.slice(0,5).map((a,i)=>`<button class="q45-account" data-action="nav" data-page="accounts"><span class="q45-account-mark">${String(i+1).padStart(2,'0')}</span><span class="q45-account-name"><b>${esc(a.name)}</b><small>${esc(localizedCurrency(a.currency))}</small></span><strong class="q45-money">${money(balances.get(a.id)||0,a.currency)}</strong></button>`).join('')}</div>`:`<div class="q45-clear-state"><span class="q45-clear-icon">${icon('wallets',23)}</span><strong>${gt('هیچ حسابی تعریف نشده','No accounts yet')}</strong><button class="q45-inline-action" data-action="new-account">${gt('افزودن حساب','Add account')}</button></div>`}<div class="q45-account-foot">${gt('مانده‌ها با ارز اصلی هر حساب نمایش داده می‌شوند.','Balances always use the accounts’ native currencies.')}</div></section>
   <section class="q45-chamber q45-chamber-activity"><div class="q45-chamber-top"><span>${gt('آخرین وقایع','ACTIVITY / LEDGER')}</span>${icon('transactions',21)}</div><h3>${gt('جریان رویدادهای اخیر','Your latest activity')}</h3>${activityRows().length?`<div class="q45-activity">${activityRows().slice(0,5).map(rowRecent).join('')}</div>`:`<div class="q45-clear-state"><span class="q45-clear-icon">${icon('receipt',22)}</span><strong>${gt('فعالیتی ثبت نشده','No recorded activity')}</strong><p>${gt('اولین رویداد مالی را ثبت کن.','Your latest ledger entries will appear here.')}</p></div>`}<button class="q45-text-link" data-action="nav" data-page="transactions">${gt('مشاهده دفتر کامل','View full ledger')} ${icon('arrow',16)}</button></section>
  </div>
  <section class="q45-system-bar"><span><i></i>${gt('کنترل ساختاری اطلاعات','LEDGER INTEGRITY')}</span><strong>${auditLabel}</strong><button data-action="nav" data-page="audit">${gt('بررسی کامل','Run diagnostics')} ${icon('arrow',16)}</button><div class="q45-system-note">${gt('این ابزار گزارش مدیریتی است؛ مشاوره سرمایه‌گذاری یا حسابرسی تخصصی نیست.','This is a management summary, not investment advice or a professional audit.')}</div></section>
 </div>`;
}

/* Qabile Finance OS 4.6 / PREMIERE / read-only cockpit + explicit, local exports.
   No storage engine or accounting equations changed. */
function q46SafeNum(x){return typeof x==='number'&&Number.isFinite(x)?x:null;}
function q46Num(x,cur=ws().reportCurrency){return q46SafeNum(x)===null?'—':money(x,cur);}
function q46Pct(x){return new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:1}).format(x)+'٪';}
function q46Path(values,side=100,w=510,h=130){
 const clean=values.map(v=>Math.max(0,Number(v)||0));const max=Math.max(1,...clean);const p=10;
 return clean.map((v,i)=>`${i?'L':'M'}${(p+(i/Math.max(1,clean.length-1))*(w-p*2)).toFixed(2)},${(h-p-v/max*(h-p*2)).toFixed(2)}`).join(' ');
}
function q46AlertBook(book,cur,month,monthly,portfolio,spends,audit,deadlines){
 const arr=[];const budgets=(book.budgets||[]).filter(b=>b.currency===cur&&Number(b.limit)>0);
 if(audit.errors)arr.push({kind:'error',title:gt('اشکال در ساختار داده','Ledger data issue'),detail:gt(`${audit.errors} مورد نیازمند اصلاح`,`${audit.errors} issues need attention`),page:'audit'});
 else if(audit.warnings)arr.push({kind:'warning',title:gt('هشدارهای دفتر مالی','Ledger warnings'),detail:gt(`${audit.warnings} هشدار قابل بررسی`,`${audit.warnings} warnings to review`),page:'audit'});
 if(monthly.incomplete||spends.missing.length||(portfolio.missing||[]).length)arr.push({kind:'warning',title:gt('نرخ تبدیل کامل نیست','Missing conversion rates'),detail:gt('بعضی جمع‌ها برای جلوگیری از خطا نمایش داده نمی‌شوند','Some totals are withheld rather than guessed'),page:'settings'});
 if(deadlines.some(x=>x.date<today()))arr.push({kind:'warning',title:gt('سررسید گذشته','Overdue items'),detail:gt('تعهدات معوق را بررسی کن','Review overdue obligations'),page:'reminders'});
 if(!spends.missing.length)for(const b of budgets){const used=spends.rows.find(([cat])=>cat===b.category)?.[1]||0;if(used>Number(b.limit))arr.push({kind:'warning',title:gt('عبور از بودجه','Budget exceeded')+' · '+b.category,detail:gt('برای تنظیم سقف یا بررسی هزینه‌ها وارد گزارش شو','Review category spending'),page:'reports'});}
 if(!state.data.settings.lastBackup)arr.push({kind:'info',title:gt('زمان تهیه پشتیبان','Backup recommended'),detail:gt('هنوز پشتیبان ثبت‌شده‌ای در تنظیمات مشاهده نشد','No recorded backup was found in settings'),page:'settings'});
 if(!book.accounts.length)arr.push({kind:'info',title:gt('اولین حساب را بساز','Set up your first account'),detail:gt('شروع ثبت بدون داده آزمایشی','Start with your own data, not sample balances'),page:'accounts'});
 return arr.slice(0,5);
}
function q46CsvValue(value){
 let v=String(value??'').replace(/[\r\n\t]+/g,' ').replace(/^[\s\uFEFF]*/,'');
 // Escape spreadsheet formula execution (Excel/Sheets) even when text is quoted.
 if(/^[=+@\-]/.test(v))v="'"+v;
 return '"'+v.replace(/"/g,'""')+'"';
}
function q46ExportLedger(){
 const book=ws();const accounts=new Map((book.accounts||[]).map(a=>[a.id,a]));
 const rows=[['date','type','category','source_account','source_currency','destination_account','destination_currency','amount','received_amount','counterparty','note']];
 for(const tx of book.transactions||[]){
  const a=accounts.get(tx.accountId||tx.fromAccountId)||{},b=accounts.get(tx.toAccountId)||{};
  rows.push([tx.date||'',tx.type||'',tx.category||'',a.name||'',a.currency||'',b.name||'',b.currency||'',Number(tx.amount)||0,tx.type==='transfer'?(Number(tx.receivedAmount)||''):'',tx.party||'',tx.note||'']);
 }
 const content='\uFEFF'+rows.map(row=>row.map(q46CsvValue).join(',')).join('\r\n');
 const blob=new Blob([content],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='qabile-'+state.workspace+'-transactions-'+today()+'.csv';a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 toast(gt('CSV تراکنش‌ها ذخیره شد؛ جایگزین پشتیبان کامل JSON نیست.','Transactions CSV saved; this is not a full data backup.'));
}
function renderCommandCenter(){
 const book=ws(),cur=book.reportCurrency,unit=esc(CURRENCIES[cur]||cur),accounts=book.accounts||[];
 const p=wealthPortfolio(),dataOk=p.complete===true||(!(p.missing||[]).length&&p.net!==null);
 const month=monthNow(),current=monthSummaryView(month,cur),previous=monthSummaryView(recentMonths(2)[0],cur);
 const months=recentMonths(state.intelligenceRange===12?12:6),summaries=months.map(m=>monthSummaryView(m,cur)),chartOk=summaries.every(s=>!s.incomplete);
 const cat=spendByCategoryView(month,cur),cats=cat.rows.slice(0,6),categoriesOk=!cat.missing.length;
 const audit=window.QabileWealth.auditLedger(book,state.data.settings),due=q45DueItems(),goals=(book.goals||[]).slice(0,4);
 const liquid=Number(p.liquid),net=Number(p.net),validNet=dataOk&&Number.isFinite(net),bals=accountBalances();
 const fmt=(n,okay=true)=>okay&&q46SafeNum(n)!==null?q46Num(n,cur):'—';
 const maxBar=Math.max(1,...summaries.flatMap(s=>[s.income,s.expense]));
 const peak=Math.max(1,...cats.map(r=>r[1]));
 const budgets=(book.budgets||[]).filter(b=>b.currency===cur&&Number(b.limit)>0).slice(0,5);
 const expenseDelta=(!current.incomplete&&!previous.incomplete&&previous.expense>0)?(current.expense-previous.expense)/previous.expense*100:null;
 const last3=recentMonths(4).slice(0,3).map(m=>monthSummaryView(m,cur));
 const burnValid=dataOk&&accounts.length>0&&Number.isFinite(liquid)&&liquid>0&&last3.every(m=>!m.incomplete)&&last3.some(m=>m.expense>0);
 const monthlyBurn=burnValid?last3.reduce((s,m)=>s+m.expense,0)/3:null;
 const runway=burnValid&&monthlyBurn>0?liquid/monthlyBurn:null;
 const alerts=q46AlertBook(book,cur,month,current,p,cat,audit,due);
 const isEmpty=!accounts.length&&!(book.transactions||[]).length;
 const ratesComplete=dataOk&&!current.incomplete&&categoriesOk;
 const incomeVals=summaries.map(s=>s.income),expenseVals=summaries.map(s=>s.expense);
 const chartMax=Math.max(1,...incomeVals,...expenseVals);
 const rows=activityRows().slice(0,6);
 const card=(id,kicker,label,amount,note,kind='')=>`<div class="q46-metric ${kind}" data-q46-metric="${id}"><span class="q46-metric-kicker">${kicker}</span><div class="q46-metric-label">${label}</div><strong class="q46-money">${amount}</strong><small>${note}</small></div>`;
 return `<div class="q46-cockpit ${state.data.settings.q46Density==='compact'?'q46-compact':''}" aria-label="${gt('مرکز فرمان مالی','Finance command center')}">
  <div class="q46-eyebrow"><div class="q46-on-air"><i></i> QABILE FINANCE <span>/</span> PREMIÈRE EDITION <span>/</span> 04.6</div><div class="q46-status-cluster"><span>${state.workspace==='personal'?gt('دفتر شخصی','Personal ledger'):gt('دفتر کسب‌وکار','Business ledger')}</span><span>${fmtDate(today())}</span><span>${gt('اطلاعات محلی','Local data')}</span></div></div>
  <section class="q46-hero" aria-labelledby="q46-hero-title"><div class="q46-hero-grid" aria-hidden="true"></div><div class="q46-hero-content"><div class="q46-rank"><span>PRIVATE WEALTH STUDIO</span><span>№ 0046 / SELECT</span></div><h2 id="q46-hero-title">${gt('همه‌چیز، زیر نظر تو.','Your finances, in focus.')}</h2><p>${gt('فراتر از ثبت اعداد؛ تصویری یکپارچه از نقدینگی، تصمیم‌ها، بودجه‌ها و تعهدات.','Clarity across cash, budgets, obligations and financial decisions.')}</p><div class="q46-hero-actions"><button class="q46-btn q46-btn-primary" data-action="new-tx">${icon('plus',17)} ${gt('ثبت تراکنش','New transaction')}</button><button class="q46-btn q46-btn-soft" data-action="new-account">${icon('wallets',16)} ${gt('حساب جدید','New account')}</button><button class="q46-btn q46-btn-plain" data-action="nav" data-page="reports">${gt('تحلیل پیشرفته','Advanced reports')} ${icon('arrow',15)}</button></div></div><div class="q46-hero-asset"><div class="q46-ring-a"></div><div class="q46-ring-b"></div><div class="q46-asset-top">${gt('برآورد خالص ثروت','NET WORTH / ESTIMATE')}</div><div class="q46-asset-value q46-money">${validNet&&accounts.length?fmt(p.net):'—'}</div><div class="q46-asset-currency">${unit}</div><div class="q46-asset-note">${validNet&&accounts.length?gt('پس از لحاظ دارایی‌ها و تعهدات','Assets minus liabilities'):gt('برای محاسبه دقیق، حساب و نرخ‌های تبدیل را کامل کن','Complete accounts and FX rates for totals')}</div></div></section>
  <div class="q46-toolbar"><div class="q46-toolbar-heading"><span class="q46-pip"></span><b>${gt('پالس مالی','LIVE FINANCIAL PULSE')}</b><small>${esc(fmtMonth(month))}</small></div><div class="q46-toolbar-actions"><div class="q46-segment" role="group" aria-label="${gt('بازه گزارش','Chart period')}"><button data-action="q45-range" data-range="6" aria-pressed="${state.intelligenceRange!==12}">۶ ماه</button><button data-action="q45-range" data-range="12" aria-pressed="${state.intelligenceRange===12}">۱۲ ماه</button></div><button class="q46-tool-btn" data-action="q46-density" aria-pressed="${state.data.settings.q46Density==='compact'}">${icon('dashboard',15)} ${state.data.settings.q46Density==='compact'?gt('نمای باز','Comfortable view'):gt('نمای فشرده','Compact view')}</button><button class="q46-tool-btn" data-action="q46-export" title="خروجی CSV تراکنش‌های دفتر فعال">${icon('receipt',16)} CSV</button></div></div>
  <div class="q46-metrics">
    ${card('accounts','01 / ACCOUNTS',gt('حساب‌های ثبت‌شده','Accounts'),String(accounts.length),gt('در دفتر فعال','Current ledger'))}
    ${card('income','02 / INCOME',gt('درآمد ماه','Monthly income'),fmt(current.income,!current.incomplete),unit,'good')}
    ${card('expense','03 / SPENDING',gt('هزینه ماه','Monthly expenses'),fmt(current.expense,!current.incomplete),unit,'warm')}
    ${card('surplus','04 / SURPLUS',gt('مازاد / کسری ماه','Monthly surplus'),fmt(current.net,!current.incomplete),unit,current.net<0?'negative':'')}
    ${card('due','05 / AGENDA',gt('سررسید تا ۲۱ روز','Due within 21 days'),String(due.length),gt('شامل موارد معوق','Including overdue'))}
  </div>
  <div class="q46-grid">
   <section class="q46-panel q46-trends"><div class="q46-panel-top"><div><small>01 / FINANCIAL INTELLIGENCE</small><h3>${gt('نقشه جریان نقدی','Cash-flow overview')}</h3></div><span class="q46-corner-mark">${icon('chart',23)}</span></div><div class="q46-chart-kpis"><div><span>${gt('جمع درآمد دوره','Period income')}</span><strong class="q46-money">${fmt(summaries.reduce((sum,r)=>sum+r.income,0),chartOk)}</strong></div><div><span>${gt('جمع هزینه دوره','Period spending')}</span><strong class="q46-money">${fmt(summaries.reduce((sum,r)=>sum+r.expense,0),chartOk)}</strong></div><div><span>${gt('تغییر هزینه نسبت به ماه قبل','Expense vs last month')}</span><strong>${expenseDelta===null?'—':(expenseDelta>0?'+':'')+q46Pct(expenseDelta)}</strong></div></div>
    ${chartOk?`<div class="q46-chart" style="--q46-cols:${months.length}" role="img" aria-label="${gt('مقایسه ماهانه درآمد و هزینه','Income and expense by month')}">${months.map((m,i)=>`<div class="q46-bar-col" title="${esc(fmtMonth(m))} • ${gt('درآمد','Income')}: ${fmt(incomeVals[i])} • ${gt('هزینه','Spending')}: ${fmt(expenseVals[i])}"><div class="q46-bar-pair"><span class="q46-bar-income" style="--bar-h:${Math.max(0,Math.min(100,incomeVals[i]/chartMax*100)).toFixed(2)}%"></span><span class="q46-bar-expense" style="--bar-h:${Math.max(0,Math.min(100,expenseVals[i]/chartMax*100)).toFixed(2)}%"></span></div><small>${esc(calendarMonthName(Number(m.slice(0,4)),Number(m.slice(5))))}</small></div>`).join('')}</div>`:`<div class="q46-empty-graph">${gt('نرخ تبدیل بعضی ارزها مشخص نیست؛ برای جلوگیری از جمع اشتباه، نمودار متوقف شده است.','Missing FX rates: chart hidden to avoid inaccurate totals.')}</div>`}<div class="q46-chart-footer"><span><i class="q46-legend-dot income"></i>${gt('درآمد','Income')}</span><span><i class="q46-legend-dot expense"></i>${gt('هزینه','Expense')}</span><button data-action="nav" data-page="reports">${gt('گزارش کامل','Full report')} ${icon('arrow',14)}</button></div></section>
   <section class="q46-panel q46-alerts"><div class="q46-panel-top"><div><small>02 / CONTROL ROOM</small><h3>${gt('موارد نیازمند توجه','Attention radar')}</h3></div><span class="q46-corner-mark">${icon('shield',22)}</span></div><div class="q46-alert-status"><span class="q46-alert-beacon ${audit.errors?'bad':alerts.length?'caution':'ok'}"></span><div><b>${audit.errors?gt('اصلاح اطلاعات ضروری است','Data correction required'):audit.warnings?gt('بررسی اطلاعات پیشنهاد می‌شود','Review recommended'):gt('بررسی ساختار دفتر','Ledger review')}</b><small>${gt(`${audit.errors} خطای ساختاری · ${audit.warnings} هشدار`,`${audit.errors} errors · ${audit.warnings} warnings`)}</small></div><button data-action="nav" data-page="audit" aria-label="${gt('باز کردن سلامت اطلاعات','View audit')}">${icon('arrow',17)}</button></div>${alerts.length?`<div class="q46-alert-items">${alerts.map((a,i)=>`<button class="q46-alert-item" data-action="nav" data-page="${a.page}"><span class="q46-alert-index">${String(i+1).padStart(2,'0')}</span><div><b>${esc(a.title)}</b><small>${esc(a.detail)}</small></div>${icon('arrow',15)}</button>`).join('')}</div>`:`<div class="q46-complete">${icon('check',22)} ${gt('مورد فوری شناسایی نشد','Nothing urgent detected')}</div>`}<p class="q46-panel-disclaimer">${gt('این بررسی جایگزین حسابرسی تخصصی نیست.','This automated review is not a professional audit.')}</p></section>
   <section class="q46-panel q46-budget"><div class="q46-panel-top"><div><small>03 / SPENDING ARCHITECTURE</small><h3>${gt('هوشمندی بودجه','Budget intelligence')}</h3></div><button data-action="nav" data-page="reports" class="q46-mini-action">${gt('مدیریت بودجه','Manage budgets')} ${icon('arrow',14)}</button></div>${categoriesOk?`<div class="q46-cat-list">${cats.length?cats.map(([name,value],i)=>`<div class="q46-cat"><div class="q46-cat-head"><span><i>${String(i+1).padStart(2,'0')}</i>${esc(name)}</span><strong class="q46-money">${fmt(value)}</strong></div><div class="q46-track"><span style="width:${Math.max(1,Math.min(100,value/peak*100)).toFixed(1)}%"></span></div></div>`).join(''):`<div class="q46-quiet">${gt('با اولین هزینه، دسته‌بندی اینجا شکل می‌گیرد.','Categories will appear with your first expense.')}</div>`}</div>`:`<div class="q46-quiet">${gt('برای نمایش دسته‌بندی، نرخ تبدیل ارزها را مشخص کن.','Set missing exchange rates to display spending.')}</div>`}<div class="q46-budget-summary"><b>${gt('کنترل سقف هزینه','Budget limits')}</b><span>${budgets.length} ${gt('بودجه فعال','active limits')}</span></div><div class="q46-limit-list">${budgets.length?budgets.map(b=>{const spent=categoriesOk?(cat.rows.find(x=>x[0]===b.category)?.[1]||0):null;const ratio=spent===null?null:spent/Number(b.limit)*100;return `<div class="q46-limit"><div><b>${esc(b.category)}</b><span class="${ratio!==null&&ratio>100?'q46-over':''}">${ratio===null?'—':q46Pct(ratio)}</span></div><div class="q46-limit-track"><i style="width:${ratio===null?0:Math.min(100,Math.max(0,ratio)).toFixed(1)}%" class="${ratio!==null&&ratio>100?'exceeded':''}"></i></div></div>`}).join(''):`<p class="q46-quiet">${gt('برای مدیریت دقیق هزینه‌ها سقف بودجه تعریف کن.','Create category limits to track budgets.')}</p>`}</div></section>
   <section class="q46-panel q46-forecast"><div class="q46-panel-top"><div><small>04 / LIQUIDITY</small><h3>${gt('دید نقدینگی','Liquidity outlook')}</h3></div><span class="q46-corner-mark">${icon('wallets',23)}</span></div><div class="q46-runway"><span>${gt('برآورد پوشش هزینه با نقدینگی','Estimated expense coverage')}</span><strong class="q46-money">${runway!==null?new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:1}).format(Math.max(0,Math.min(runway,999)))+' ×':'—'}</strong><small>${runway!==null?gt('مقدار بالا به معنی چند برابر هزینه ماهانه است، نه درصد سود.','Multiple of average monthly expenses; not a return rate.'):gt('برای برآورد، هزینه سه ماه گذشته و نقدینگی معتبر لازم است.','Requires 3-month expense data and valid liquidity.')}</small></div><div class="q46-liquidity-pair"><div><span>${gt('نقدینگی ثبت‌شده','Recorded liquidity')}</span><b class="q46-money">${fmt(p.liquid, dataOk)}</b></div><div><span>${gt('میانگین هزینه ۳ ماه','3-month expense average')}</span><b class="q46-money">${fmt(monthlyBurn,monthlyBurn!==null)}</b></div></div><p class="q46-clarification">${gt('این شاخص صرفاً مقایسه نقدینگی فعلی با هزینه‌های گذشته است؛ پیش‌بینی قطعی آینده نیست.','A simple comparison to past spending; not a financial forecast.')}</p></section>
   <section class="q46-panel q46-agenda"><div class="q46-panel-top"><div><small>05 / UPCOMING</small><h3>${gt('تقویم تعهدات','Upcoming obligations')}</h3></div><button data-action="nav" data-page="reminders" class="q46-mini-action">${gt('همه سررسیدها','All dates')} ${icon('arrow',14)}</button></div>${due.length?`<div class="q46-agenda-list">${due.slice(0,5).map((d,i)=>`<button data-action="nav" data-page="${d.page}" class="q46-agenda-item"><span class="q46-agenda-date">${esc(fmtDate(d.date))}</span><span><b>${esc(d.label)}</b><small>${d.date<today()?gt('معوق','Overdue'):gt('در ۲۱ روز پیش‌رو','Next 21 days')}</small></span>${icon('arrow',14)}</button>`).join('')}</div>`:`<div class="q46-quiet">${gt('سررسید فوری ثبت نشده است.','No near-term commitments.')}</div>`}</section>
   <section class="q46-panel q46-accounts"><div class="q46-panel-top"><div><small>06 / BANKING MATRIX</small><h3>${gt('حساب‌ها و موجودی‌ها','Account matrix')}</h3></div><button data-action="nav" data-page="accounts" class="q46-mini-action">${gt('همه حساب‌ها','View accounts')} ${icon('arrow',14)}</button></div>${accounts.length?`<div class="q46-account-list">${accounts.slice(0,5).map((a,i)=>`<button data-action="nav" data-page="accounts" class="q46-account-row"><span class="q46-account-symbol">${icon(a.type==='bank'?'bank':'wallets',18)}</span><span><b>${esc(a.name)}</b><small>${esc(CURRENCIES[a.currency]||a.currency)}</small></span><strong class="q46-money">${q46Num(bals.get(a.id),a.currency)}</strong></button>`).join('')}</div>`:`<div class="q46-quiet">${gt('هنوز حسابی ثبت نشده است.','No accounts yet.')}</div>`}</section>
   <section class="q46-panel q46-goals"><div class="q46-panel-top"><div><small>07 / WEALTH TARGETS</small><h3>${gt('نقشه اهداف','Goal progression')}</h3></div><button data-action="nav" data-page="goals" class="q46-mini-action">${gt('اهداف مالی','Goals')} ${icon('arrow',14)}</button></div>${goals.length?`<div class="q46-goal-list">${goals.map(g=>{const value=goalSaved(g),target=Number(g.target)||0,percent=target>0?Math.max(0,Math.min(value/target*100,100)):0;return `<div class="q46-goal"><div class="q46-goal-head"><b>${esc(g.title)}</b><span>${q46Pct(percent)}</span></div><div class="q46-track"><span style="width:${percent.toFixed(1)}%"></span></div><small>${q46Num(value,g.currency)} / ${q46Num(target,g.currency)} ${esc(CURRENCIES[g.currency]||g.currency)}</small></div>`}).join('')}</div>`:`<div class="q46-quiet">${gt('هدف مالی ثبت نشده است.','No savings goals registered.')}</div>`}</section>
   <section class="q46-panel q46-activity"><div class="q46-panel-top"><div><small>08 / LEDGER STREAM</small><h3>${gt('آخرین حرکت‌های دفتر','Recent ledger activity')}</h3></div><button data-action="nav" data-page="transactions" class="q46-mini-action">${gt('دفتر کامل','Full ledger')} ${icon('arrow',14)}</button></div>${rows.length?`<div class="q46-activity-list">${rows.map((t,i)=>{const a=findAccount(t.accountId||t.fromAccountId),currency=a?.currency||cur;return `<div class="q46-activity-row"><span class="q46-activity-type ${t.type==='expense'?'out':'in'}">${icon(t.type==='expense'?'arrow':'transactions',16)}</span><div><b>${esc(t.party||t.category||gt('تراکنش','Transaction'))}</b><small>${esc(fmtDate(t.date||today()))} · ${esc(accountName(t.accountId||t.fromAccountId))}</small></div><strong class="q46-money">${q46Num(t.amount,currency)}</strong></div>`}).join('')}</div>`:`<div class="q46-quiet">${gt('فعلاً فعالیتی ثبت نشده است.','No recorded activity yet.')}</div>`}</section>
  </div>
  <footer class="q46-footer"><span><i></i> QABILE FINANCE OS / V4.6 PREMIÈRE</span><p>${gt('اطلاعات فقط از دفتر فعلی محاسبه می‌شوند. داده کامل و نرخ قابل اتکا برای نمایش جمع‌های چندارزی ضروری است.','Figures are computed from the current ledger. Currency totals require valid exchange rates.')}</p><button data-action="nav" data-page="settings">${icon('shield',15)} ${gt('امنیت و پشتیبان‌گیری','Security & backup')}</button></footer>
 </div>`;
}

/* Qabile Finance OS 5.0 / Imperial. Presentation and read-only insight modules.
   Bookkeeping equation, IndexedDB store, and raw transaction objects unchanged. */
function q50Pad(n){return new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:0}).format(n);}
function q50PlainMoney(n,cur=ws().reportCurrency,complete=true){return complete&&typeof n==='number'&&Number.isFinite(n)?money(n,cur):'—';}
/* 6.7: One ledger entry = one native-account amount; never pretend transfers are in the reporting currency.
   Keeping the number isolated also prevents RTL bidi reordering and CSS word-breaking of digits. */
function q67LedgerAmount(entry){
 const transfer=entry.type==='transfer';
 const account=findAccount(transfer?entry.fromAccountId:entry.accountId);
 const amount=Number(entry.amount);
 if(!account||!Number.isFinite(amount)||amount<=0){
  return `<strong class="q67-ledger-amount q67-ledger-missing" aria-label="${gt('ارز یا مبلغ نامشخص','Unknown amount or currency')}">—</strong>`;
 }
 const sign=['income','capital_in','settle_in'].includes(entry.type)?'+':(['expense','capital_out','settle_out'].includes(entry.type)?'−':'');
 const cur=account.currency;
 return `<strong class="q50-sensitive q67-ledger-amount" dir="ltr" aria-label="${esc(gt('مبلغ اصلی','Native amount'))}: ${esc(sign+money(amount,cur))} ${esc(localizedCurrency(cur))}"><span class="q67-ledger-number" dir="ltr">${sign}${money(amount,cur)}</span><small class="q67-ledger-unit" dir="auto">${esc(localizedCurrency(cur))}</small></strong>`;
}
function q50WeekDates(){return q45DueItems().slice(0,5);}
function q50PanelHead(index,en,fa,desc='',action=''){return `<div class="q50-panel-head"><div><span class="q50-number">${index} / ${en}</span><h3>${gt(fa,en)}</h3>${desc?`<p>${desc}</p>`:''}</div>${action}</div>`;}
function q50Ribbon(label,detail,ic='shield'){return `<span class="q50-ribbon-item">${icon(ic,15)}<span>${label}<small>${detail}</small></span></span>`;}
function q50LineChart(months,series,complete){
 if(!complete)return `<div class="q50-hint">${gt('برای نمایش مجموع دقیق، نرخ تمام ارزهای استفاده‌شده را کامل کن.','Complete the missing exchange rates before comparing totals.')}</div>`;
 const ymax=Math.max(1,...series.flatMap(x=>[x.income,x.expense]));
 return `<div class="q50-month-chart" style="--q50-n:${months.length}" role="img" aria-label="${gt('درآمد و هزینه ماهانه','Monthly income and expense')}">${months.map((m,i)=>`<div class="q50-month-pair" title="${esc(fmtMonth(m))} • ${q50PlainMoney(series[i].income)} / ${q50PlainMoney(series[i].expense)}"><div class="q50-month-columns"><i style="--h:${(100*series[i].income/ymax).toFixed(2)}%"></i><i style="--h:${(100*series[i].expense/ymax).toFixed(2)}%"></i></div><small>${esc(calendarMonthName(+m.slice(0,4),+m.slice(5)))}</small></div>`).join('')}</div>`;
}
function q50SpendMap(cat,cur){
 if(cat.missing.length)return `<div class="q50-hint">${gt('نرخ تبدیل برخی هزینه‌ها ناموجود است.','Some expense rates are missing.')}</div>`;
 const rows=cat.rows.slice(0,5);if(!rows.length)return `<div class="q50-empty">${gt('هنوز هزینه‌ای در این ماه ثبت نشده است.','No expenses recorded this month.')}</div>`;
 const total=cat.rows.reduce((s,x)=>s+x[1],0),pct=total?Math.round(rows[0][1]/total*100):0;
 return `<div class="q50-spend-composition"><div class="q50-donut" style="--q50-pct:${pct}%"><div><strong>${q50Pad(pct)}%</strong><small>${gt('دسته اصلی','Top category')}</small></div></div><div class="q50-bars">${rows.map(([name,value],i)=>`<div class="q50-bar-row"><span>${esc(name)}</span><b>${q50PlainMoney(value,cur)}</b><div class="q50-track"><i style="width:${total?Math.min(100,value/total*100).toFixed(1):0}%;--order:${i}"></i></div></div>`).join('')}</div></div>`;
}
function q50BudgetRows(cat,cur){
 const book=ws(),valid=!cat.missing.length;
 const budgets=(book.budgets||[]).filter(b=>b.currency===cur&&Number(b.limit)>0);
 if(!valid)return `<div class="q50-hint">${gt('بدون نرخ تبدیل نمی‌توان مصرف بودجه را صحیح محاسبه کرد.','Budget comparisons require complete FX rates.')}</div>`;
 if(!budgets.length)return `<div class="q50-empty"><strong>${gt('بودجه‌ای تعیین نشده','No budget limits yet')}</strong><button data-action="new-budget">${gt('ایجاد اولین بودجه','Set a category budget')} ${icon('plus',15)}</button></div>`;
 return budgets.slice(0,5).map(b=>{const used=cat.rows.find(x=>x[0]===b.category)?.[1]||0,ratio=used/Number(b.limit)*100;return `<button class="q50-budget-row" data-action="edit-budget" data-id="${esc(b.id)}"><span><b>${esc(b.category)}</b><small>${q50PlainMoney(used,cur)} / ${q50PlainMoney(Number(b.limit),cur)}</small></span><strong class="${ratio>100?'q50-over':''}">${q50Pad(Math.round(ratio))}%</strong><div class="q50-track"><i style="width:${Math.min(100,ratio).toFixed(1)}%;" class="${ratio>100?'over':''}"></i></div></button>`;}).join('');
}
function q54FlowSignature(cur){
 const months=recentMonths(6),series=months.map(m=>monthSummaryView(m,cur));
 if(series.some(r=>r.incomplete))return `<div class="q54-spark-empty">${gt('برای نمایش روند، نرخ تبدیل ارزها را کامل کن.','Complete FX rates to view this trend.')}</div>`;
 const values=series.map(x=>Number(x.net)||0),lo=Math.min(...values,0),hi=Math.max(...values,0),span=hi-lo||1;
 const xs=values.map((_,i)=>12+i*(296/(values.length-1))),ys=values.map(v=>83-67*(v-lo)/span),path=xs.map((x,i)=>`${i?'L':'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join(' ');
 const zero=83-67*(0-lo)/span;
 return `<div class="q54-sparkline" role="img" aria-label="${gt('روند مازاد یا کسری ثبت‌شده در شش ماه اخیر','Recorded monthly net income for six months')}"><div class="q54-sparkline-head"><span>${gt('روند خالص شش‌ماهه','SIX-MONTH NET TREND')}</span><b>${gt('بر پایه تراکنش‌ها','Recorded entries only')}</b></div><svg viewBox="0 0 320 100" aria-hidden="true" preserveAspectRatio="none"><line x1="10" y1="${zero.toFixed(1)}" x2="310" y2="${zero.toFixed(1)}" stroke="currentColor" stroke-opacity=".15" stroke-dasharray="3 6"/><path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="q54-spark-path"/>${xs.map((x,i)=>`<circle cx="${x.toFixed(1)}" cy="${ys[i].toFixed(1)}" r="${i===5?4:2}" fill="var(--accent)"/>`).join('')}</svg></div>`;
}

/* 6.1: Read-only budget risk meter; zero data and missing FX remain explicit. */
function q61BudgetPulse(categoryView,currency){
 const active=(ws().budgets||[]).filter(b=>b.currency===currency&&Number(b.limit)>0);
 if(!active.length)return `<div class="q61-budget-state">${gt('برای این ارز هنوز بودجه‌ای تنظیم نشده','No budget is configured for this currency')}</div>`;
 if(categoryView.missing.length)return `<div class="q61-budget-state" role="note">${gt('نرخ تبدیل بعضی هزینه‌ها کامل نیست','Some expense exchange rates are missing')}</div>`;
 const rows=new Map(categoryView.rows),ratios=active.map(b=>({label:b.category,value:(rows.get(b.category)||0)/Number(b.limit)*100}));
 const highest=ratios.reduce((m,r)=>r.value>m.value?r:m,ratios[0]);
 const pct=Math.max(0,highest.value),visual=Math.min(100,pct);
 return `<div class="q61-budget-meter" role="group" aria-label="${gt('بیشترین مصرف بودجه در ماه جاری','Highest monthly budget usage')}"><div class="q61-budget-caption"><span>${gt('بیشترین مصرف','Highest used')} · ${esc(highest.label)}</span><b class="${pct>100?'over':''}">${q50Pad(Math.round(pct))}٪</b></div><div class="q61-budget-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(visual)}" aria-valuetext="${Math.round(pct)}%"><i style="width:${visual.toFixed(1)}%" class="${pct>100?'over':''}"></i></div></div>`;
}

/* 6.4 / Account composition — sourced only from the active ledger, no synthetic balances. */
function q62AccountComposition(currency){
 const book=ws(),balances=accountBalances(),missing=new Set(),negative=[],items=[];
 for(const a of book.accounts||[]){
  const amount=Number(balances.get(a.id));
  if(!Number.isFinite(amount)){missing.add(a.currency);continue;}
  if(amount<0){negative.push(a.name);continue;}
  if(amount===0)continue;
  const converted=fxConvert(amount,a.currency,currency);
  if(converted===null||!Number.isFinite(converted)){missing.add(a.currency);continue;}
  items.push({name:a.name,converted,currency:a.currency});
 }
 if(missing.size)return `<div class="q62-composition-empty" role="note">${icon('info',19)}<p>${gt('برای نمایش ترکیب دقیق حساب‌ها، نرخ تبدیل این ارزها را کامل کن:','Complete exchange rates to show an accurate account composition:')} <b>${esc([...missing].join('، '))}</b></p></div>`;
 const total=items.reduce((sum,r)=>sum+r.converted,0);
 if(!Number.isFinite(total)||total<=0)return `<div class="q62-composition-empty">${icon('wallets',23)}<p>${gt('هنوز مانده مثبت معتبری برای نمایش ترکیب حساب‌ها ثبت نشده است.','No positive account balances are available for this composition.')}</p></div>`;
 const sorted=items.sort((a,b)=>b.converted-a.converted);
 const top=sorted.slice(0,4),other=sorted.slice(4).reduce((sum,r)=>sum+r.converted,0);
 if(other>0)top.push({name:gt('سایر حساب‌ها','Other accounts'),converted:other,currency});
 const colors=['var(--ink-a)','var(--ink-b)','var(--duo-ink-soft,var(--muted))','var(--yellow)','var(--green)'];
 const segments=top.map((r,i)=>`<span class="q62-mix-segment" style="width:${(r.converted/total*100).toFixed(4)}%;background:${colors[i]}" title="${esc(r.name)}: ${q50Pad(Math.round(r.converted/total*100))}%"></span>`).join('');
 const legend=top.map((r,i)=>`<div class="q62-mix-item"><i style="background:${colors[i]}" aria-hidden="true"></i><span>${esc(r.name)}</span><b>${q50Pad(Math.round(r.converted/total*100))}%</b><small class="q50-sensitive">${q50PlainMoney(r.converted,currency,true)}</small></div>`).join('');
 return `<div class="q62-mix-body"><p class="q62-mix-caption">${gt('سهم هر حساب از مجموع مانده‌های مثبت، با نرخ‌های نمایشی فعلی','Share of positive account balances at current display conversion rates')}</p><div class="q62-mix-total"><small>${gt('مجموع مانده‌های مثبت','Positive balance total')}</small><strong class="q50-sensitive">${q50PlainMoney(total,currency,true)}</strong><small>${esc(CURRENCIES[currency]||currency)}</small></div><div class="q62-mix-stacked" role="img" aria-label="${gt('ترکیب مانده مثبت حساب‌ها','Positive account balance composition')}">${segments}</div><div class="q62-mix-legend">${legend}</div>${negative.length?`<p class="q62-mix-note">${gt('حساب‌های با مانده منفی در این نمودار سهم ندارند؛ در محاسبه اصلی دارایی‌ها جداگانه بررسی می‌شوند.','Negative balances are not part of this positive-balance composition.')}</p>`:''}</div>`;
}
function q62NetTrail(months,series,complete,currency){
 if(!complete)return `<p class="q62-net-notice">${gt('به‌دلیل نرخ‌های تبدیل ناقص، روند مازاد/کسری نمایش داده نمی‌شود.','Net cash flow trend unavailable due to incomplete exchange rates.')}</p>`;
 const max=Math.max(1,...series.map(r=>Math.abs(r.net)));
 return `<div class="q62-net-trail" aria-label="${gt('روند مازاد یا کسری ماهانه','Monthly cash flow surplus or deficit')}"><div class="q62-net-head"><strong>${gt('مازاد / کسری ماهانه','Monthly surplus / deficit')}</strong><small>${gt('بر اساس ثبت‌های دفتر فعال','From recorded ledger entries')}</small></div><div class="q62-net-grid" role="list">${months.map((m,i)=>{const n=series[i].net,neg=n<0,percent=Math.min(100,Math.abs(n)/max*100);return `<div class="q62-net-month" role="listitem" title="${esc(fmtMonth(m))}: ${q50PlainMoney(n,currency,true)}"><div class="q62-net-bar"><i class="${neg?'negative':'positive'}" style="height:${Math.max(3,percent).toFixed(2)}%"></i></div><span>${esc(calendarMonthName(+m.slice(0,4),+m.slice(5)))}</span><small>${n>0?'+':n<0?'−':'='}</small></div>`;}).join('')}</div><div class="q62-net-legend"><span><i class="positive"></i>${gt('مازاد','Surplus')}</span><span><i class="negative"></i>${gt('کسری','Deficit')}</span></div></div>`;
}
function renderImperialCommand(){
 const book=ws(),cur=book.reportCurrency,unit=esc(CURRENCIES[cur]||cur),p=wealthPortfolio(),accounts=book.accounts||[];
 const month=monthNow(),current=monthSummaryView(month,cur),months=recentMonths(state.intelligenceRange===12?12:6),series=months.map(m=>monthSummaryView(m,cur)),chartOk=series.every(x=>!x.incomplete);
 const cat=spendByCategoryView(month,cur),due=q50WeekDates(),audit=window.QabileWealth.auditLedger(book,state.data.settings),goals=(book.goals||[]).slice(0,4),gold=goldHoldings(),goldRate=goldRateStatus(),goldValue=goldFxValue(gold.valueIRT,cur);
 const netOk=!p.missing?.length&&p.complete!==false&&accounts.length>0&&Number.isFinite(p.net);
 const accountTotal=accounts.length,flows=activityRows().slice(0,5),backup=state.data.settings.lastBackup,rows=(book.transactions||[]).length,budgetCount=(book.budgets||[]).length,pinCount=pinnedCurrencies().length;
 const act=(page,fa,en,ic='arrow')=>`<button class="q50-plain-link" data-action="nav" data-page="${page}">${gt(fa,en)} ${icon(ic,15)}</button>`;
 const metric=(label,value,detail,mark,mode='')=>`<div class="q50-metric ${mode}"><span class="q50-metric-index">${mark}</span><span>${label}</span><strong class="q50-sensitive">${value}</strong><small>${detail}</small></div>`;
 const spotlight=(eyebrow,title,value,detail,action,extra='')=>`<section class="q55-spotlight"><span class="q60-spotlight-pattern" aria-hidden="true"></span><span class="q55-spotlight-kicker">${eyebrow}</span><b class="q50-sensitive">${value}</b><strong>${title}</strong><small>${detail}</small>${extra}${action||''}</section>`;
 const controlDetail=gt(`همراه با ${q50Pad(accountTotal)} حساب و ${q50Pad(rows)} ثبت`,'With current books and entries');
 return `<div class="q50-imperial q55-imperial" aria-label="${gt('فرماندهی مالی','Financial command room')}">
  <div class="q50-topline"><div><span class="q50-dot"></span> QABILE FINANCE / MOBILE STUDIO <em>VOL 06.6</em></div><div class="q50-topline-right"><span>${state.workspace==='personal'?gt('دفتر شخصی','Personal ledger'):gt('دفتر کسب‌وکار','Business ledger')}</span><span>${esc(fmtDate(today()))}</span><span>${gt('داده‌های محلی','Local data')}</span></div></div>
  <div class="q55-command-top">
   <section class="q50-value-panel q55-value-panel"><span class="q50-vp-eyebrow">01 / NET WEALTH · ESTIMATED</span><div class="q50-vp-title">${gt('ارزش خالص ثبت‌شده','Recorded net worth')}</div><strong class="q50-sensitive q50-vp-value">${q50PlainMoney(p.net,cur,netOk)}</strong><span class="q50-vp-unit">${unit}</span><div class="q50-vp-rule"></div><div class="q50-vp-mini"><span>${gt('دارایی‌ها','Assets')}<b class="q50-sensitive">${q50PlainMoney(p.assets,cur,netOk)}</b></span><span>${gt('تعهدات','Liabilities')}<b class="q50-sensitive">${q50PlainMoney(p.liabilities,cur,netOk)}</b></span></div><details class="q61-wealth-expand" ${typeof window!=='undefined'&&window.matchMedia('(min-width: 651px)').matches?'open':''}><summary>${icon('chart',16)} ${gt('روند شش‌ماهه و توضیحات ارزش‌گذاری','Six-month trend and valuation notes')}</summary><div class="q61-wealth-expand-content">${q54FlowSignature(cur)}<p>${!accounts.length?gt('برای شروع، اولین حساب را بساز.','Create an account to begin.'):!netOk?gt('نرخ‌های مفقود اجازه نمایش مجموع دقیق را نمی‌دهند.','Missing exchange rates prevent accurate totals.'):gt('جمع‌بندی کل ثروت بر اساس داده‌های واقعی دفتر؛ با تبدیل نمایشی و بدون دست‌کاری مبدا حساب‌ها.','A true ledger-based snapshot with display-only conversion and untouched account source currencies.')}</p></div></details><div class="q55-value-actions"><button class="q50-action-main" data-action="new-tx">${icon('plus',17)} ${gt('ثبت عملیات مالی','New transaction')}</button><button class="q50-action-alt" data-action="nav" data-page="wealth">${icon('chart',17)} ${gt('جزئیات دارایی‌ها','Wealth breakdown')}</button></div></section>
   
   <div class="q60-top-pins">${q53PinnedCurrenciesStrip(cur,{compact:true})}<div class="q62-pin-nav" aria-label="${gt('پیمایش ارزهای منتخب','Navigate pinned currencies')}"><span>${icon('arrow',14)} ${gt('برای دیدن ارزهای بیشتر ورق بزن','Swipe or use arrows for more currencies')}</span><div class="q62-pin-nav-actions"><button type="button" data-action="q62-pin-scroll" data-direction="previous" aria-label="${gt('ارزهای قبلی','Previous pinned currencies')}">‹</button><button type="button" data-action="q62-pin-scroll" data-direction="next" aria-label="${gt('ارزهای بعدی','Next pinned currencies')}">›</button></div></div></div>
   <div class="q55-spot-grid">${spotlight('02 / MONTH PULSE',gt('مازاد / کسری این ماه','Monthly net'),q50PlainMoney(current.net,cur,!current.incomplete),gt('درآمد منهای هزینه ثبت‌شده','Recorded income minus expenses'),act('reports','تحلیل ماه','Monthly analysis'))}${spotlight('03 / GOLD VAULT',gt('ارزش دارایی طلای ثبت‌شده','Recorded gold value'),q50PlainMoney(goldValue,cur,goldValue!==null),goldRate.label,act('gold','مدیریت طلا','Manage gold'))}${spotlight('04 / UPCOMING',gt('تعهدات نزدیک','Upcoming items'),q50Pad(q45DueItems().length),gt('معوق و تا ۲۱ روز آینده','Overdue and due within 21 days'),act('reminders','تقویم کامل','Calendar'))}${spotlight('05 / CONTROL',gt('بودجه‌های فعال','Active budgets'),q50Pad(budgetCount),controlDetail,act('reports','جزئیات بودجه','Budget details'),q61BudgetPulse(cat,cur))}</div>
  </div>
  <div class="q56-command-bar" role="group" aria-label="${gt('عملیات کلیدی دفتر','Key ledger actions')}">
   <div class="q56-command-lead"><span class="q56-command-signal"></span><div><strong>${gt('اتاق فرمان مالی','Financial command room')}</strong><small>${gt('عملیات فوری؛ بدون منوهای تکراری','Quick actions without duplicate menus')}</small></div></div>
   <div class="q56-command-actions"><button data-action="new-tx">${icon('plus',17)} ${gt('تراکنش جدید','New transaction')}</button><button data-action="nav" data-page="gold">${icon('gold',17)} ${gt('کیف پول طلا','Gold wallet')}</button><button data-action="nav" data-page="reports">${icon('chart',17)} ${gt('گزارش‌ها','Reports')}</button><button data-action="nav" data-page="planner">${icon('chart',17)} ${gt('سناریوساز','Scenario lab')}</button></div>
  </div>
  <div class="q50-quickbar"><span class="q50-quicktag">SYSTEM PULSE <i></i></span>${q50Ribbon(gt('دفتر فعال','Active book'),state.workspace==='personal'?'PERSONAL':'BUSINESS','book')}${q50Ribbon(gt('سلامت داده','Data integrity'),audit.errors?gt('نیازمند اصلاح','Needs correction'):audit.warnings?gt('هشدار موجود','Warnings present'):gt('بدون خطای بحرانی شناسایی‌شده','No critical errors detected'),'shield')}${q50Ribbon(gt('پشتیبان','Backup'),backup?fmtDate(backup.slice(0,10)):gt('ثبت نشده','Not recorded'),'download')}<span class="q50-quick-spacer"></span><button data-action="q45-privacy" aria-pressed="${state.privacy}">${icon('lock',15)} ${state.privacy?gt('نمایش ارقام','Reveal amounts'):gt('پوشاندن ارقام','Hide amounts')}</button></div>
  <div class="q50-metric-grid q60-pulse-grid" aria-label="${gt('شاخص‌های روزآمد دفتر','Updated ledger metrics')}">
   ${metric(gt('درآمد این ماه','Monthly income'),q50PlainMoney(current.income,cur,!current.incomplete),unit,'01','positive')}
   ${metric(gt('هزینه این ماه','Monthly spending'),q50PlainMoney(current.expense,cur,!current.incomplete),unit,'02','expense')}
   ${metric(gt('حساب‌های ثبت‌شده','Accounts'),q50Pad(accountTotal),gt('حساب در دفتر فعلی','Current workspace'),'03')}
   ${metric(gt('رویدادهای ثبت‌شده','Ledger entries'),q50Pad(rows),gt('تراکنش در این دفتر','Transactions'),'04')}
  </div>
  <div class="q50-toolbar"><div class="q50-toolbar-name"><i></i><b>${gt('مرکز تحلیل و عملیات','ANALYTICS & OPERATIONS')}</b><span>${esc(fmtMonth(month))}</span></div><div class="q50-toolbar-controls"><div class="q50-range"><button data-action="q45-range" data-range="6" aria-pressed="${state.intelligenceRange!==12}">6M</button><button data-action="q45-range" data-range="12" aria-pressed="${state.intelligenceRange===12}">12M</button></div><button data-action="q46-density">${icon('dashboard',15)} ${state.data.settings.q46Density==='compact'?gt('نمای باز','Spacious view'):gt('نمای فشرده','Compact view')}</button><button data-action="q50-fx" aria-label="${gt('تغییر شدت جلوه‌های ویژه','Cycle motion intensity')}">${icon('theme',15)} FX ${state.data.settings.visualEffects==='full'?'MAX':state.data.settings.visualEffects==='subtle'?'SOFT':'OFF'}</button><button data-action="q46-export">${icon('download',15)} CSV</button></div></div>
  <div class="q50-mosaic ${state.data.settings.q46Density==='compact'?'q50-compact':''}">
   <section class="q50-module q50-cash">${q50PanelHead('06','CASH FLOW','ریتم جریان نقدی',gt('مقایسه جریان درآمد و هزینه در بازه انتخابی','Income and expense across selected months'),act('reports','گزارش جامع','Detailed report'))}<div class="q50-chart-totals"><div><span>${gt('درآمد دوره','Total income')}</span><strong class="q50-sensitive">${q50PlainMoney(series.reduce((a,x)=>a+x.income,0),cur,chartOk)}</strong></div><div><span>${gt('هزینه دوره','Total expense')}</span><strong class="q50-sensitive">${q50PlainMoney(series.reduce((a,x)=>a+x.expense,0),cur,chartOk)}</strong></div></div>${q50LineChart(months,series,chartOk)}${q62NetTrail(months,series,chartOk,cur)}<div class="q50-chart-key"><span><i class="income"></i>${gt('درآمد','Income')}</span><span><i class="expense"></i>${gt('هزینه','Spending')}</span><small>${gt('با نرخ نمایشی فعلی ارزها','Converted at current displayed FX rates')}</small></div></section>
   <section class="q50-module q50-radar">${q50PanelHead('07','PRIORITY RADAR','رادار تعهدات',gt('کارهایی که نیازمند توجه تو هستند','Items requiring your attention'),act('reminders','تقویم کامل','Open calendar'))}${due.length?due.map((r,i)=>`<button class="q50-alert-row" data-action="nav" data-page="${r.page}"><span class="q50-alert-index">${String(i+1).padStart(2,'0')}</span><div><strong>${esc(r.label)}</strong><small>${esc(fmtDate(r.date))} ${r.date<today()?' · '+gt('معوق','Overdue'):''}</small></div>${icon('arrow',15)}</button>`).join(''):`<div class="q50-empty"><span>${icon('check',28)}</span><strong>${gt('سررسید فوری ثبت نشده','No imminent deadlines')}</strong><small>${gt('چک‌ها و تعهدات نزدیک اینجا دیده می‌شوند.','Upcoming commitments appear here.')}</small></div>`}<div class="q50-radar-end">${icon('shield',17)} ${gt('اعلان‌ها فقط از داده‌های ثبت‌شده ساخته می‌شوند.','Alerts use recorded ledger data only.')}</div></section>
   <section class="q50-module q50-spending">${q50PanelHead('08','SPENDING MAP','آناتومی هزینه‌ها',gt('ترکیب هزینه ماه جاری','Current-month category mix'),act('reports','جزئیات','Full report'))}${q50SpendMap(cat,cur)}</section>
   <section class="q50-module q50-budgets">${q50PanelHead('09','BUDGET CONTROL','کنترل بودجه',gt('نسبت هزینه واقعی به سقف تعیین‌شده','Actual spending versus assigned limits'),`<button class="q50-icon-add" data-action="new-budget" title="${gt('افزودن بودجه','Add budget')}">${icon('plus',19)}</button>`)}<div class="q50-budget-list">${q50BudgetRows(cat,cur)}</div></section>
   <section class="q50-module q50-gold">${q50PanelHead('10','ASSET VAULT','خزانه دارایی',gt('طلا و دارایی‌های ثبت‌شده','Recorded gold and assets'),act('gold','کیف پول طلا','Gold wallet'))}<div class="q50-gold-gem" aria-hidden="true">${icon('gold',63)}</div><div class="q50-gold-stat"><span>${gt('دارایی طلای ثبت‌شده','Recorded gold value')}</span><b class="q50-sensitive">${q50PlainMoney(goldValue,cur,goldValue!==null)}</b><small>${unit}</small></div><div class="q52-gold-meta"><div><small>${gt('موجودی واقعی به معادل ۱۸ عیار','18K-equivalent physical holdings')}</small><strong>${goldGramLabel(gold.eq18,4)} ${gt('گرم','g')}</strong></div><div><small>${gt('وضعیت نرخ طلا','Gold quote status')}</small><strong>${esc(goldRate.label)}</strong></div></div><div class="q50-gold-note">${gt('ارزش نمایشی با نرخ موجود؛ وزن و بهای خرید تغییر نمی‌کنند.','Estimated current value only; held weight and purchase cost do not change.')}</div><div class="q52-gold-actions"><button type="button" data-action="gold-new-buy">${icon('plus',15)} ${gt('خرید طلا','Buy gold')}</button><button type="button" data-action="gold-new-sell" ${gold.eq18<=0?'disabled':''}>${icon('arrow',15)} ${gt('فروش طلا','Sell gold')}</button><button type="button" data-action="nav" data-page="gold">${icon('wallet',15)} ${gt('مشاهده کیف پول','Open wallet')}</button></div></section>
   <section class="q50-module q50-accounts">${q50PanelHead('11','ACCOUNT MATRIX','اکوسیستم حساب‌ها','',act('accounts','همه حساب‌ها','All accounts'))}${accounts.length?accounts.slice(0,5).map((a,i)=>`<button class="q50-account-item" data-action="nav" data-page="accounts"><span>${icon(a.type==='bank'?'bank':'wallet',18)}</span><div><b>${esc(a.name)}</b><small>${esc(localizedCurrency(a.currency))}</small></div><strong class="q50-sensitive">${money(accountBalances().get(a.id)||0,a.currency)}</strong></button>`).join(''):`<div class="q50-empty"><span>${icon('wallets',26)}</span><strong>${gt('حسابی ثبت نشده','No accounts yet')}</strong><button data-action="new-account">${gt('ایجاد حساب','Create account')}</button></div>`}</section>
   <section class="q50-module q50-goals">${q50PanelHead('12','WEALTH MILESTONES','مسیر اهداف','',act('goals','همه اهداف','All goals'))}${goals.length?goals.map((g,i)=>{const saved=goalSaved(g),target=Math.max(0,Number(g.target)||0),percent=target?Math.min(100,Math.max(0,saved/target*100)):0;return `<button data-action="nav" data-page="goals" class="q50-goal-item"><div><span>${String(i+1).padStart(2,'0')} · ${esc(g.title)}</span><b>${q50Pad(Math.round(percent))}%</b></div><div class="q50-track"><i style="width:${percent.toFixed(1)}%"></i></div><small class="q50-sensitive">${money(saved,g.currency)} / ${money(target,g.currency)} ${esc(localizedCurrency(g.currency))}</small></button>`}).join(''):`<div class="q50-empty"><span>${icon('chart',26)}</span><strong>${gt('هدف مالی ثبت نشده','No financial goals yet')}</strong><button data-action="new-goal">${gt('ساخت هدف','Set a goal')}</button></div>`}</section>
   <section class="q50-module q50-activity">${q50PanelHead('13','LEDGER ACTIVITY','جریان رویدادها','',act('transactions','همه تراکنش‌ها','All transactions'))}${flows.length?`<div class="q50-activity-grid">${flows.map(t=>`<button data-action="nav" data-page="transactions" class="q50-activity-row"><span>${icon(t.type==='income'?'income':t.type==='expense'?'expense':'transactions',17)}</span><div><b>${esc(t.party||t.category||typeLabel(t.type))}</b><small>${esc(fmtDate(t.date))} · ${esc(typeLabel(t.type))}</small></div>${q67LedgerAmount(t)}</button>`).join('')}</div>`:`<div class="q50-empty">${gt('گردشی ثبت نشده است.','No ledger entries yet.')}</div>`}</section>
   <section class="q50-module q62-asset-mix">${q50PanelHead('14','ACCOUNT COMPOSITION','ترکیب مانده حساب‌ها',gt('نقشه وزنی موجودی مثبت حساب‌های دفتر فعال','Positive account balances in the active ledger'),act('accounts','جزئیات حساب‌ها','View accounts'))}${q62AccountComposition(cur)}</section>
   <section class="q50-module q50-health">${q50PanelHead('15','SYSTEM ASSURANCE','سلامت اطلاعات','',act('audit','حسابرسی داده','Data audit'))}<div class="q50-health-mark ${audit.errors?'bad':audit.warnings?'warn':'ok'}">${icon('shield',24)}<div><strong>${audit.errors?gt('اشکال ساختاری','Data issue'):audit.warnings?gt('هشدار قابل بررسی','Review warnings'):gt('خطای بحرانی شناسایی نشد','No critical issues detected')}</strong><small>${gt('بررسی ساختار داخلی، نه تضمین حسابرسی تخصصی','Structural checks, not a financial audit')}</small></div></div><div class="q50-health-stats"><div><strong>${q50Pad(audit.errors)}</strong><span>${gt('خطا','Errors')}</span></div><div><strong>${q50Pad(audit.warnings)}</strong><span>${gt('هشدار','Warnings')}</span></div><div><strong>${backup?gt('ثبت‌شده','Logged'):gt('نامشخص','Unknown')}</strong><span>${gt('پشتیبان','Backup')}</span></div></div><div class="q50-health-disclosure">${gt('داده‌های فعلی در IndexedDB مرورگر نگهداری می‌شوند و در حالت عادی رمزگذاری محلی ندارند. برای حفاظت از اطلاعات حساس از پشتیبان رمزدار استفاده کن.','Current data lives in browser IndexedDB without at-rest encryption. Use encrypted backups for sensitive data.')}</div></section>
  </div>
  <footer class="q50-signoff"><span><i></i> QABILE / AUTO BANK 7.6</span><p>${gt('گزارش مدیریتی بر پایه داده‌های ثبت‌شده؛ نه مشاوره سرمایه‌گذاری یا حسابرسی حرفه‌ای.','Management views based on recorded entries, not investment advice or professional audit.')}</p><button data-action="nav" data-page="settings">${icon('settings',15)} ${gt('امنیت و تنظیمات','Security & settings')}</button></footer>  </div>
 </div>`;
}
function q50ExplorerItems(){const b=ws(),out=[];
 for(const a of b.accounts||[])out.push({id:a.id,kind:'accounts',type:gt('حساب','Account'),name:a.name,subtitle:localizedCurrency(a.currency)+' · '+(ACCOUNT_TYPES[a.type]||''),amount:null,date:'',page:'accounts'});
 for(const t of b.transactions||[])out.push({id:t.id,kind:'transactions',type:typeLabel(t.type),name:t.party||t.category||typeLabel(t.type),subtitle:(findAccount(t.accountId||t.fromAccountId)?.name||'')+' · '+(t.note||''),amount:Number(t.amount),currency:findAccount(t.accountId||t.fromAccountId)?.currency||b.reportCurrency,date:t.date||'',page:'transactions'});
 for(const d of b.debts||[])out.push({id:d.id,kind:'debts',type:gt('طلب/بدهی','Debt/receivable'),name:d.person,subtitle:d.note||'',amount:remaining(d),currency:d.currency,date:d.dueDate||d.date||'',page:'debts'});
 for(const c of b.checks||[])out.push({id:c.id,kind:'checks',type:gt('چک','Check'),name:c.party||c.number||gt('چک','Check'),subtitle:'#'+(c.number||'')+' · '+(CHECK_STATUSES[c.status]||c.status||''),amount:Number(c.amount),currency:c.currency,date:c.dueDate||'',page:'checks'});
 for(const g of b.goals||[])out.push({id:g.id,kind:'goals',type:gt('هدف مالی','Goal'),name:g.title,subtitle:gt('هدف پس‌انداز','Savings target'),amount:Number(g.target),currency:g.currency,date:g.dueDate||'',page:'goals'});
 for(const r of b.customReminders||[])out.push({id:r.id,kind:'reminders',type:gt('یادآور','Reminder'),name:r.title||r.text||gt('یادآور','Reminder'),subtitle:r.note||'',amount:null,date:r.dueDate||'',page:'reminders'});
 return out;}
function q50FilteredExplorer(){const q=(state.q50SearchQuery||'').trim().toLocaleLowerCase(),category=state.q50SearchKind||'all';return q50ExplorerItems().filter(x=>(category==='all'||category===x.kind)&&(!q||[x.name,x.subtitle,x.type,x.date,x.currency].join(' ').toLocaleLowerCase().includes(q))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));}
function q50ExplorerResultRows(){const rows=q50FilteredExplorer();const count=document.getElementById('q50-result-count');if(count)count.textContent=gt(`${q50Pad(rows.length)} نتیجه`,`${rows.length} results`);
 return rows.length?rows.slice(0,120).map((x,i)=>`<button type="button" data-action="q51-record-open" data-record-kind="${esc(x.kind)}" data-record-id="${esc(x.id||'')}" data-page="${esc(x.page)}" class="q50-result-row" aria-label="${esc(gt('باز کردن رکورد','Open record'))}: ${esc(x.name)}"><span class="q50-result-index">${String(i+1).padStart(2,'0')}</span><div><b>${esc(x.name)}</b><small>${esc(x.type)} · ${esc(x.subtitle)}</small></div><span class="q50-result-amount q50-sensitive">${x.amount===null?'':money(x.amount,x.currency||ws().reportCurrency)}</span><small>${x.date?esc(fmtDate(x.date)):''}</small>${icon('arrow',15)}</button>`).join('')+(rows.length>120?`<p class="q50-limit-note">${gt('برای نمایش نتایج بیشتر جست‌وجو را دقیق‌تر کن؛ خروجی CSV شامل تمام نتایج است.','Refine your search to see more; the CSV export includes all matches.')}</p>`:''):`<div class="q50-empty">${gt('موردی پیدا نشد؛ فیلترها را تغییر بده.','No matching records. Try another filter.')}</div>`;
}
function renderImperialExplorer(){const rows=q50ExplorerItems(),counts={};for(const x of rows)counts[x.kind]=(counts[x.kind]||0)+1;const kinds=[['all',gt('همه','All')],['transactions',gt('گردش‌ها','Transactions')],['accounts',gt('حساب‌ها','Accounts')],['debts',gt('بدهی/طلب','Debts')],['checks',gt('چک','Checks')],['goals',gt('اهداف','Goals')],['reminders',gt('یادآورها','Reminders')]];
 return `<div class="q50-toolpage q50-explorer"><div class="q50-tool-hero"><span>IMPERIAL / GLOBAL RECORD EXPLORER</span><h2>${gt('یک جست‌وجو، تمام دفتر.','Everything, one search.')}</h2><p>${gt('در حساب‌ها، تراکنش‌ها، چک‌ها، بدهی‌ها، اهداف و یادآورها جست‌وجو کن. نتایج فقط از دفتر فعال خوانده می‌شوند.','Search across accounts, transactions, checks, debts, goals and reminders in the active workspace.')}</p><div class="q50-search-bar">${icon('search',23)}<input data-q50-search type="search" value="${esc(state.q50SearchQuery||'')}" placeholder="${gt('نام، شماره، دسته، توضیح یا تاریخ...','Name, note, category, number or date...')}" aria-label="${gt('جست‌وجوی سراسری','Global search')}"/><kbd>ESC</kbd></div></div><div class="q50-explorer-actions"><div class="q50-explorer-filters">${kinds.map(([id,label])=>`<button data-action="q50-kind" data-kind="${id}" aria-pressed="${(state.q50SearchKind||'all')===id}">${label} <small>${q50Pad(id==='all'?rows.length:counts[id]||0)}</small></button>`).join('')}</div><button class="q50-export-button" data-action="q50-export-search">${icon('download',17)} ${gt('خروجی نتایج CSV','Export matching CSV')}</button></div><div class="q50-search-summary"><span id="q50-result-count">${q50Pad(q50FilteredExplorer().length)} ${gt('نتیجه','results')}</span><span>${gt('روی هر نتیجه بزن تا مستقیماً به رکورد بروی','Select a result to open the corresponding record')}</span></div><div class="q50-results" id="q50-results">${q50ExplorerResultRows()}</div><div class="q50-explorer-notice">${icon('shield',18)} ${gt('کاوشگر هیچ داده مالی را تغییر نمی‌دهد. خروجی CSV جایگزین پشتیبان کامل JSON نیست.','Search is read-only. CSV is not a replacement for a complete JSON backup.')}</div></div>`;
}
function q50ExportSearch(){const records=q50FilteredExplorer();if(!records.length){toast(gt('نتیجه‌ای برای خروجی وجود ندارد.','No results to export.'));return;}
 const data=[['type','name','description','amount','currency','date','section'],...records.map(r=>[r.type,r.name,r.subtitle,r.amount??'',r.currency||'',r.date,r.kind])];
 const blob=new Blob(['\uFEFF'+data.map(r=>r.map(q46CsvValue).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='qabile-'+state.workspace+'-search-'+today()+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 toast(gt('فایل نتایج آماده شد.','Search export ready.'));
}
/* Assumption-based projection, never entered into the ledger or interpreted as actual deposits. */
function q50Projected(){const s=state.q50Scenario||{initial:'0',monthly:'1000000',months:'12'};const initial=Number(faDigits(s.initial)),monthly=Number(faDigits(s.monthly)),months=Number(s.months);return {initial:Number.isFinite(initial)&&initial>=0&&initial<=1e14?initial:null,monthly:Number.isFinite(monthly)&&monthly>=0&&monthly<=1e14?monthly:null,months:Number.isInteger(months)&&months>=1&&months<=120?months:null};}
function q50ScenarioResults(){const r=q50Projected(),target=ws().reportCurrency,valid=Object.values(r).every(v=>v!==null);
 if(!valid)return `<div class="q50-hint">${gt('مبالغ مثبت و مدت ۱ تا ۱۲۰ ماه وارد کن.','Enter nonnegative amounts and a period from 1 to 120 months.')}</div>`;
 const final=r.initial+r.monthly*r.months;if(!Number.isFinite(final)||final>1e16)return `<div class="q50-hint">${gt('مبلغ خارج از محدوده محاسبه است.','Amount exceeds supported projection range.')}</div>`;
 const milestones=[1,Math.max(1,Math.round(r.months/4)),Math.max(1,Math.round(r.months/2)),Math.max(1,Math.round(r.months*3/4)),r.months];
 return `<div class="q50-sim-number"><span>${gt('موجودی فرضی پایان دوره','Projected end balance')}</span><strong class="q50-sensitive">${money(final,target)}</strong><small>${esc(CURRENCIES[target]||target)} · ${q50Pad(r.months)} ${gt('ماه','months')}</small></div><div class="q50-sim-columns">${milestones.map(m=>`<div><span style="height:${Math.max(3,((r.initial+r.monthly*m)/Math.max(1,final)*100)).toFixed(2)}%"></span><small>${q50Pad(m)}</small></div>`).join('')}</div><div class="q50-sim-summary"><div><span>${gt('سرمایه اولیه فرضی','Starting amount')}</span><b class="q50-sensitive">${money(r.initial,target)}</b></div><div><span>${gt('جمع واریزهای فرضی','Planned contributions')}</span><b class="q50-sensitive">${money(r.monthly*r.months,target)}</b></div><div><span>${gt('بازده سرمایه‌گذاری','Investment return')}</span><b>${gt('صفر (فرض نشده)','None assumed')}</b></div></div><p class="q50-sim-note">${gt('این یک جمع ساده واریزهاست؛ تورم، تغییر نرخ ارز، کارمزد و بازده سرمایه‌گذاری در نظر گرفته نشده‌اند. این اعداد تراکنش واقعی نیستند.','Simple contribution arithmetic only: no inflation, exchange-rate change, fees or investment return. Nothing is posted to your ledger.')}</p>`;
}
function renderImperialPlanner(){const s=state.q50Scenario||{initial:'0',monthly:'1000000',months:'12'},cur=ws().reportCurrency;
 return `<div class="q50-toolpage q50-planner"><div class="q50-tool-hero"><span>IMPERIAL / SCENARIO LAB</span><h2>${gt('پیش از تصمیم، سناریو بساز.','Plan before you act.')}</h2><p>${gt('مقدار اولیه، پس‌انداز ماهانه و زمان را تغییر بده؛ بدون اینکه حساب یا تراکنش واقعی تغییر کند.','Explore contribution scenarios without modifying a single transaction or account balance.')}</p></div><div class="q50-sim-grid"><section class="q50-module q50-sim-controls">${q50PanelHead('01','ASSUMPTIONS','فرض‌های محاسباتی')}<label>${gt('سرمایه اولیه فرضی','Starting amount')}<input data-q50-scenario="initial" class="field" inputmode="decimal" value="${esc(s.initial)}"/></label><label>${gt('مبلغ پس‌انداز ماهانه فرضی','Monthly contribution')}<input data-q50-scenario="monthly" class="field" inputmode="decimal" value="${esc(s.monthly)}"/></label><label>${gt('مدت برنامه (ماه)','Duration (months)')}<input data-q50-scenario="months" class="field" type="number" min="1" max="120" value="${esc(s.months)}"/></label><div class="q50-sim-preset-buttons"><button data-action="q50-preset" data-months="6">6M</button><button data-action="q50-preset" data-months="12">12M</button><button data-action="q50-preset" data-months="24">24M</button><button data-action="q50-preset" data-months="60">60M</button></div><div class="q50-sim-currency">${icon('info',16)} ${gt('واحد محاسبه:','Calculation currency:')} <b>${esc(CURRENCIES[cur]||cur)}</b> · <button data-action="nav" data-page="reports">${gt('تغییر ارز گزارش','Change reporting currency')}</button></div></section><section class="q50-module q50-sim-output">${q50PanelHead('02','SIMULATION OUTPUT','برآورد برنامه',gt('محاسبه مستقیم و بدون فرض سود','Straight arithmetic with no assumed return'))}<div id="q50-scenario-results">${q50ScenarioResults()}</div></section></div><div class="q50-planner-notice">${icon('shield',18)} ${gt('تمام اعداد این صفحه فرضی‌اند؛ هیچ برنامه واریز خودکار یا انتقال بانکی ایجاد نمی‌شود.','All numbers are hypothetical. This does not initiate transfers, recurring payments or automatic deposits.')}</div></div>`;
}

/* QABILE Bank Bridge 6.8 — no raw SMS retained; no posting before transaction form approval. */
function bankList(){if(!Array.isArray(ws().bankInbox))ws().bankInbox=[];return ws().bankInbox;}
function bankAllFingerprints(){return new Set(['personal','business'].flatMap(k=>state.data.workspaces[k]?.bankInbox||[]).map(x=>x.fingerprint));}
async function bankInsertMessage(message,origin='paste',sender='',receivedAt=null){
 const bridge=window.QabileBankBridge;if(!bridge)throw Error('موتور پیامک بانکی بارگذاری نشده.');
 const result=bridge.parse(message,{sender,receivedAt:origin==='android-local'?receivedAt:null});
 if(!result.ok)throw Error(result.reason||'پیام قابل پردازش نیست');
 const fingerprint=await bridge.fingerprint(origin==='android-local' ? message+'\n'+sender+'\n'+String(receivedAt) : message);
 if(bankAllFingerprints().has(fingerprint))throw Error('این پیام قبلاً دریافت شده است و دوباره وارد نمی‌شود.');
 const entry={id:uid(),fingerprint,...result.proposal,origin,workspace:state.workspace,createdAt:new Date().toISOString()};
 if(bankList().length>=1500)throw Error('صندوق پیامک پر است؛ ابتدا رکوردهای قدیمی را مدیریت کن.');
 bankList().unshift(entry);
 await persist();renderShell();toast('پیام بانکی بررسی شد و برای تأیید به صندوق اضافه شد.');return entry;
}
async function bankInsertParsed(proposal,{deferPersist=false,workspace=state.workspace}={}){
 // The relay sends sanitized metadata, never arbitrary account operations.
 if(!proposal||!/^([a-f0-9]{64})$/.test(String(proposal.fingerprint))||!['income','expense','review'].includes(proposal.type)||!Number.isSafeInteger(proposal.amount)||proposal.amount<=0||!['IRT','IRR',null].includes(proposal.currency)||!/^\d{4}$/.test(proposal.last4||'')&&proposal.last4!==null&&proposal.last4!==undefined)throw Error('پاسخ درگاه معتبر نیست.');
 if(bankAllFingerprints().has(proposal.fingerprint))return false;
 const inbox=state.data.workspaces[workspace]?.bankInbox; if(!Array.isArray(inbox))throw Error('دفتر مقصد صندوق بانکی معتبر نیست');
 if(inbox.length>=1500)throw Error('صندوق بانکی پر است؛ ابتدا رکوردهای قدیمی را مدیریت کن.');
 inbox.unshift({id:uid(),fingerprint:proposal.fingerprint,type:proposal.type,amount:proposal.amount,currency:proposal.currency,bank:String(proposal.bank||'نامشخص').slice(0,40),last4:proposal.last4||null,receivedAt:new Date().toISOString(),status:'pending',reason:'پیام دریافتی از درگاه؛ قبل از ثبت بررسی کن',origin:'bridge',workspace,confidence:'review',createdAt:new Date().toISOString()});
 if(!deferPersist)await persist();return true;
}
function renderBankInbox(){
 const entries=bankList(),pending=entries.filter(x=>x.status==='pending'),approved=entries.filter(x=>x.status==='imported').length;
 const cards=entries.slice(0,100).map(p=>{
 const typeLabel=p.type==='income'?'واریز':p.type==='expense'?'برداشت':'نیازمند بررسی';
 const valid=p.status==='pending'&&['income','expense'].includes(p.type)&&!!p.currency;
 return `<article class="qb-s-item"><div class="qb-s-item-top"><b>${esc(p.bank||'نامشخص')} · ${esc(typeLabel)}</b><span class="qb-s-status ${p.status==='imported'?'done':''}">${p.status==='imported'?'ثبت‌شده':p.status==='dismissed'?'ردشده':'منتظر بررسی'}</span></div><strong class="qb-s-amount" dir="ltr">${money(p.amount,p.currency||'IRT')} ${esc(CURRENCIES[p.currency]||'ارز نامشخص')}</strong><p class="qb-s-meta">کارت ${esc(p.last4?'•••• '+p.last4:'نامشخص')} · ${esc(p.origin==='bridge'?'درگاه امن':p.origin==='android-local'?'دریافت خودکار اندروید':p.origin==='demo'?'داده آزمایشی':'ورود دستی')}</p><p class="qb-s-meta">${esc(p.reason||'بررسی اطلاعات قبل از ثبت الزامی است')}</p>${p.status==='pending'?`<div class="qb-s-actions"><label class="qb-s-account-select">حساب بانکی<select class="select" data-bank-account-id="${esc(p.id)}"><option value="">انتخاب حساب</option>${ws().accounts.map(a=>`<option value="${esc(a.id)}">${esc(a.name)} · ${esc(CURRENCIES[a.currency]||a.currency)}</option>`).join('')}</select></label><button class="btn primary" data-action="bank-approve" data-id="${esc(p.id)}" ${valid?'':'disabled title="نوع تراکنش یا واحد پول مشخص نیست"'}>بررسی و ثبت</button><button class="btn secondary" data-action="bank-dismiss" data-id="${esc(p.id)}">رد پیشنهاد</button></div>`:p.status==='imported'?'<small>در دفتر حسابداری ثبت شده</small>':''}</article>`;
 }).join('');
 return `<div class="qb-s-layout"><section class="qb-s-hero"><div><p class="eyebrow">QABILE / AUTO BANK 7.6</p><h2>صندوق ورودی پیامک بانکی</h2><p>هر پیام بانکیِ معتبر به پیشنهاد در انتظار بررسی تبدیل می‌شود؛ ثبت مالی همچنان فقط با تأیید انجام می‌شود.</p></div><div class="qb-s-counts"><span><b>${pending.length}</b> منتظر بررسی</span><span><b>${approved}</b> ثبت‌شده</span></div></section>
 <section class="panel qb-s-panel q69-connect-card" id="q69-connect"><div class="q69-connect-head"><div><p class="eyebrow">AUTO BANK / ONE-TIME SETUP</p><h3>اتصال بانکی در چند قدم</h3><p class="muted">در اپلیکیشن همراه اندروید فقط یک‌بار مجوز SMS بده؛ پیام‌های بانکی جدید بدون ورود دستی به صندوق بررسی می‌آیند. در وب و آیفون، مجوز مستقیم SMS وجود ندارد.</p></div><span class="q69-state ${bankBridgeConnection.status==='connected'?'ok':bankBridgeConnection.status==='error'?'err':''}">${bankBridgeConnection.status==='connected'?'متصل به درگاه':bankBridgeConnection.status==='connecting'?'در حال اتصال':bankBridgeConnection.status==='error'?'ارتباط برقرار نشد':'آماده اتصال'}</span></div>
 <div class="q70-start-box">
 <div class="q70-start-copy"><span class="q70-kicker">QUICK CONNECT / 07.6</span><strong>${window.HesabyarLocalAndroid?'دریافت پیامک با مجوز گوشی':'اتصال پیامک بانکی، ساده و سریع'}</strong><p>${window.HesabyarLocalAndroid?'با لمس دکمه، مجوز دریافت پیامک را تأیید کن. پیام‌های جدید بانکی روی همین گوشی دریافت و هنگام بازشدن برنامه برای بررسی آماده می‌شوند.':'در مرورگر امکان دریافت مستقیم SMS نیست. در اندروید نسخه همراه حسابیار را نصب کن؛ در آیفون اتوماسیون Shortcuts لازم است.'}</p></div>
 <button class="btn primary q70-launch" type="button" data-action="bank-quick-start">${icon('bank',18)} ${window.HesabyarLocalAndroid?'فعال‌سازی مجوز پیامک':'راهنمای اتصال گوشی'}</button>
 <span class="q70-disclaimer">پس از مجوز صریح کاربر، فقط پیامک‌های مالی جدید در گوشی اندروید بررسی می‌شوند؛ رمزهای یک‌بارمصرف رد می‌شوند. برای مرورگر و آیفون دسترسی مستقیم SMS وجود ندارد.</span>
 </div>
 ${bankBridgeConnection.url?`<div class="q69-connected q70-compact-status"><div><b>اتصال به درگاه برقرار شده بود</b><p class="muted">دفتر مقصد: ${bankBridgeConnection.workspace==='business'?'کسب‌وکار':'شخصی'} · آخرین بررسی: ${bankBridgeConnection.lastPoll?esc(new Date(bankBridgeConnection.lastPoll).toLocaleTimeString(locale()==='en'?'en-US':'fa-IR')):'هنوز بررسی نشده'}</p><small>${bankBridgeConnection.status==='error'?esc(bankBridgeConnection.error||'درگاه در دسترس نیست'):'اتصال مرورگر ذخیره شده؛ دریافت SMS روی گوشی جداگانه تنظیم می‌شود.'}</small></div><div class="qb-s-actions"><button class="btn primary" data-action="bank-sync">بررسی صندوق</button><button class="btn secondary" data-action="bank-disconnect">قطع اتصال</button></div></div>`:''}
 <details class="q69-advanced q70-advanced"><summary>تنظیمات دستی و پشتیبانی</summary><p class="q69-note">این قسمت فقط برای مدیر فنی است؛ اتصال معمولی با راه‌انداز بالا انجام می‌شود.</p><label class="q69-pair-label" for="q69-pair-code">کد اتصال اختصاصی</label><div class="q69-pair-row"><input class="field" id="q69-pair-code" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="QB1. …" aria-label="کد اتصال امن مخصوص دستگاه"/><button class="btn secondary" data-action="bank-connect">اتصال دستی</button></div><div class="qb-s-relay"><label>آدرس درگاه HTTPS <input type="url" class="field" id="qb-s-relay-url" placeholder="https://bridge.example.com" autocomplete="off" /></label><label>توکن فقط‌خواندنی <input type="password" class="field" id="qb-s-relay-token" autocomplete="off" placeholder="کلید مجزای خواندن پیام‌ها"/></label></div></details>
 <p class="qb-s-meta" id="qb-s-bridge-status" role="status">${bankBridgeConnection.url?'پیوند ذخیره شده؛ دریافت خودکار هنگام بازبودن برنامه و پس از بازگشایی فعال است.':'هنوز درگاهی متصل نیست. برای آزمایش بدون اطلاعات واقعی از شبیه‌ساز پایین استفاده کن.'}</p></section>
 <section class="panel qb-s-panel"><div class="q69-simulator-head"><h3>آزمایش بدون اتصال بانکی</h3><span class="q69-demo-pill">DEMO / آفلاین</span></div><p class="muted">با یک کلیک پیام آزمایشی وارد «منتظر بررسی» می‌شود. هیچ بانک واقعی متصل نمی‌شود.</p><div class="qb-s-actions"><button class="btn primary" data-action="bank-simulate">شبیه‌سازی پیامک</button><button class="btn secondary" data-action="bank-toggle-manual">ورود متن پیامک</button></div><div id="q69-manual" hidden><label for="qb-s-message" class="form-label">متن پیامک بانکی</label><textarea class="field qb-s-textarea" id="qb-s-message" maxlength="2500" rows="4" placeholder="بانک ملت\nبرداشت از کارت ****1234\nمبلغ: ۱۲۵۰۰۰۰ ریال"></textarea><div class="qb-s-actions"><button class="btn secondary" data-action="bank-parse">تحلیل متن</button></div></div></section>
 <section class="qb-s-list"><div class="section-heading"><h3>پیشنهادهای تراکنش</h3><small>${entries.length} پیام ذخیره‌شده</small></div>${cards||'<div class="panel qb-s-panel">هنوز پیامکی ثبت نشده؛ ابتدا از شبیه‌سازی استفاده کن.</div>'}</section>
 <div class="section-note qb-s-notice">تا پیش از زدن «بررسی و ثبت»، هیچ مانده‌ای تغییر نمی‌کند. در نسخه اندروید همراه، دریافت SMS پس از مجوز کاربر در پس‌زمینه گوشی هم انجام می‌شود و هنگام بازکردن برنامه وارد صندوق بررسی می‌شود؛ در وب و آیفون مسیر جداگانه لازم است.</div></div>`;
}
/* QABILE 7.1 / Managed Connect: one-tap private inbox provisioning, device setup never misrepresented. */
let bankQuickState={platform:'',stage:'choose',message:'',phoneConfirmed:false,invite:'',inviteExpires:0,busy:false};
let bankManagedService=null;
function bankQuickPlatform(){const agent=navigator.userAgent||'';return /Android/i.test(agent)?'android':(/iPhone|iPad|iPod/i.test(agent)||(/Macintosh/i.test(agent)&&navigator.maxTouchPoints>1))?'ios':'other'}
function bankQuickDeviceLabel(){return bankQuickState.platform==='ios'?'آیفون':bankQuickState.platform==='android'?'اندروید':'گوشی'}
function bankQuickStatus(message){bankQuickState.message=String(message||'');const box=document.querySelector('.q70-wizard-status');if(box)box.textContent=bankQuickState.message}
function bankQuickRender(){
 const os=bankQuickState.platform,connected=!!bankBridgeConnection.url;
 let content='';
 if(bankQuickState.stage==='choose')content=`<p class="q70-wizard-note">گوشی را انتخاب کن؛ اگر همین دستگاه را داری، برنامه آن را تشخیص می‌دهد.</p><div class="q70-device-options"><button type="button" class="q70-device ${os==='android'?'selected':''}" data-action="bank-qc-device" data-device="android" aria-pressed="${os==='android'}">${icon('phone',23)}<strong>اندروید</strong><small>برنامه همراه</small></button><button type="button" class="q70-device ${os==='ios'?'selected':''}" data-action="bank-qc-device" data-device="ios" aria-pressed="${os==='ios'}">${icon('phone',23)}<strong>آیفون</strong><small>میانبر آماده</small></button></div><button type="button" class="btn primary q70-wide" data-action="bank-qc-next" ${os==='other'?'disabled':''}>${icon('check',18)} ساخت صندوق و ادامه</button>`;
 else if(bankQuickState.stage==='pair')content=`<div class="q70-step-line"><span>۱</span><div><strong>ساخت صندوق امن</strong><small>بدون کد و بدون تنظیم دستی سرور</small></div></div><p class="q70-wizard-note">با دکمه زیر صندوق اختصاصی تو در سرویس مشترک قبیله ساخته می‌شود؛ اگر سرویس هنوز فعال نشده باشد، هیچ اتصال ساختگی ثبت نخواهد شد.</p><button class="btn primary q70-wide" type="button" data-action="bank-qc-create" ${bankQuickState.busy?'disabled':''}>${icon('shield',18)} ساخت خودکار صندوق</button><details class="q70-fallback"><summary>قبلاً کد اتصال دارم</summary><button class="btn secondary q70-wide" type="button" data-action="bank-qc-paste">اتصال از کلیپ‌بورد</button><label>کد اتصال امن<input id="q70-code" class="field" type="password" autocomplete="off" spellcheck="false" placeholder="QB1. …" /></label><button class="btn secondary q70-wide" type="button" data-action="bank-qc-pair">اتصال با کد</button></details><button class="btn secondary q70-wide" data-action="bank-qc-demo">آزمایش بدون اتصال واقعی</button>`;
 else if(bankQuickState.stage==='offline')content=`<section class="q72-offline-panel" role="status" aria-live="polite"><div class="q72-offline-icon">${icon('shield',24)}</div><h4>ساخت صندوق آنلاین فعلاً ممکن نیست</h4><p>سرویس مرکزی قبیله هنوز راه‌اندازی نشده یا در دسترس نیست. این خطا از تنظیمات گوشی تو نیست؛ تا وقتی سرور فعال نشود اتصال خودکار SMS ممکن نیست.</p><p class="q72-offline-note">بدون نیاز به درگاه، می‌توانی همین حالا تحلیل پیام بانکی و صندوق «در انتظار بررسی» را روی همین دستگاه آزمایش کنی. این حالت <strong>پیامک‌ها را خودکار دریافت نمی‌کند</strong>.</p><button class="btn primary q70-wide" type="button" data-action="bank-qc-manual">${icon('plus',18)} ورود و بررسی پیامک در حسابداری</button><button class="btn secondary q70-wide" type="button" data-action="bank-qc-demo">${icon('check',18)} آزمایش با پیام فرضی</button><button class="btn secondary q70-wide" type="button" data-action="bank-qc-create">${icon('refresh',17)} بررسی مجدد فعال‌شدن سرویس</button></section>`;
 else if(bankQuickState.stage==='phone')content=`<div class="q70-step-line"><span>۲</span><div><strong>فعال‌سازی دریافت روی ${bankQuickDeviceLabel()}</strong><small>صندوق ${connected?'واقعاً ایجاد شده و ذخیره شده است':'هنوز متصل نیست'}</small></div></div>${os==='ios'?`<p class="q70-wizard-note">اگر لینک میانبر رسمی منتشر شده باشد، با دکمه زیر میانبر آماده در Shortcuts باز می‌شود. نصب میانبر و ساخت Automation پیامک نیازمند تأیید خودت است.</p><button class="btn primary q70-wide" data-action="bank-qc-install-shortcut">${icon('download',18)} نصب میانبر آماده آیفون</button><button class="btn secondary q70-wide" data-action="bank-qc-setup-device">${icon('check',18)} آماده‌کردن کد اتصال موقت</button><div class="q70-note-box">اگر میانبر رسمی هنوز منتشر نشده باشد، لینک نصب واقعی نداریم. می‌توانیم ویرایشگر Shortcuts را باز کنیم ولی وب‌اپ نمی‌تواند یک Automation فعال را بی‌اجازه نصب کند.</div>`:`<p class="q70-wizard-note">برنامه همراه اندروید باید نصب شده باشد. بعد از ساخت اتصال موقت، برنامه همراه باز می‌شود و فقط یک بار مجوز دریافت SMS را درخواست می‌کند.</p><button class="btn primary q70-wide" data-action="bank-qc-setup-device">${icon('check',18)} راه‌اندازی خودکار اندروید</button><button class="btn secondary q70-wide" data-action="bank-qc-install-android">${icon('download',17)} دریافت برنامه همراه (در صورت انتشار)</button>`}<button class="btn secondary q70-wide" data-action="bank-qc-verify">بررسی صندوق</button>`;
 else if(bankQuickState.stage==='done')content=`<div class="q70-finish-icon">${icon('check',28)}</div><h4>صندوق آنلاین پاسخ داد</h4><p class="q70-wizard-note">اتصال صندوق آزمایش شد؛ این نتیجه ثابت نمی‌کند مجوز SMS یا اتوماسیون پیامک روی گوشی فعال شده. برای پایان راه‌اندازی، پیام مالی آزمایشی بفرست و ورود آن را در صندوق بررسی کن.</p><button class="btn primary q70-wide" data-action="bank-qc-finish">صندوق بررسی</button>`;
 const status=`<div class="q70-wizard-status" role="status" aria-live="polite">${esc(bankQuickState.message)}</div>`;
 showModal('اتصال خودکار بانکی',`<div class="q70-wizard q71-wizard"><div class="q70-progress"><span class="${bankQuickState.stage==='choose'?'active':''}">گوشی</span><span class="${bankQuickState.stage==='pair'?'active':''}">صندوق</span><span class="${bankQuickState.stage==='phone'||bankQuickState.stage==='done'?'active':''}">فعال‌سازی</span></div>${status}${content}<p class="q70-privacy">پیام‌های واقعی فقط با مجوز گوشی به سرویس ارسال می‌شوند و تا تأیید در دفتر ثبت نمی‌شوند. هیچ کد یک‌بارمصرف نباید ارسال شود.</p></div>`);
}
function bankQuickStart(){const platform=bankQuickPlatform();bankQuickState={platform,stage:bankBridgeConnection.url?'phone':platform==='other'?'choose':'pair',message:'',phoneConfirmed:false,invite:'',inviteExpires:0,busy:false};bankQuickRender();if(!bankBridgeConnection.url&&platform!=='other')void bankQuickCreate()}
async function bankQuickPair(code){
 const connection=window.QabileBankConnection;if(!connection)throw Error('ماژول اتصال امن بارگذاری نشده');
 const config=connection.parseCode(String(code||'').trim());await bankConnectAndSave(config);
 bankQuickState.stage='phone';bankQuickState.message='درگاه پاسخ داد و اتصال رمزگذاری‌شده روی این دستگاه ذخیره شد.';bankQuickRender();
}
async function bankQuickService(){
 if(bankManagedService)return bankManagedService;
 if(!window.QabileManagedBank)throw Error('ماژول ساخت صندوق بارگذاری نشده است');
 const conf=await window.QabileManagedBank.loadService('./bank-service.json');
 if(!conf.enabled)throw Error('بانک‌سرویس منتشر نشده است: bank-service.json غیرفعال است؛ مدیر باید ابتدا درگاه HTTPS را فعال کند.');
 return bankManagedService=conf;
}
async function bankQuickCreate(){
 if(bankQuickState.busy)return;bankQuickState.busy=true;
 bankQuickStatus('در حال بررسی سرویس امن…');
 try{
  const conf=await bankQuickService();const result=await window.QabileManagedBank.bootstrap(conf,{workspace:state.workspace,device:bankQuickState.platform});
  await bankConnectAndSave({url:conf.apiBase,token:result.readToken,workspace:state.workspace});
  bankQuickState.stage='phone';bankQuickState.message='صندوق اختصاصی ساخته و روی این دستگاه ذخیره شد. حالا دریافت پیامک گوشی را فعال کن.';
 }catch(err){
  // 7.2: A disabled or unreachable shared relay is an operator-side setup issue,
  // not a failure of SMS permissions or a successfully provisioned inbox.
  bankQuickState.stage='offline';
  bankQuickState.message='درگاه مرکزی فعال نیست. دریافت خودکار SMS هنوز راه‌اندازی نشده؛ از ورود محلی یا آزمایش استفاده کن.';
  console.info('QABILE bank provisioning unavailable:',String(err?.message||err).slice(0,200));
 }finally{bankQuickState.busy=false;bankQuickRender()}
}
async function bankQuickPrepareDevice(){
 if(!bankBridgeConnection.url||!bankBridgeConnection.token)throw Error('ابتدا صندوق اختصاصی را ایجاد کن.');
 const conf=await bankQuickService();
 if(bankBridgeConnection.url!==conf.apiBase)throw Error('درگاه متصل با درگاه اشتراکی یکی نیست؛ از روش اتصال دستی استفاده کن.');
 const result=await window.QabileManagedBank.invite(conf,bankBridgeConnection.token,bankQuickState.platform);
 bankQuickState.invite=result.invite;bankQuickState.inviteExpires=Date.now()+result.expiresIn*1000;
 if(bankQuickState.platform==='android'){
  window.location.href=window.QabileManagedBank.androidPairUrl(conf,result.invite);
  bankQuickStatus('درخواست بازشدن برنامه همراه فرستاده شد. اگر نصب نیست، ابتدا نسخه رسمی را نصب کن. تا زمان تأیید مجوز SMS، دریافت فعال نیست.');
 }else{
  const handoff=window.QabileManagedBank.iosHandoff(conf,result.invite);
  if(!navigator.clipboard?.writeText)throw Error('کپی خودکار ممکن نیست؛ تنظیمات گوشی را بررسی کن.');
  await navigator.clipboard.writeText(handoff);
  bankQuickStatus('کد اتصال موقت کپی شد (۳ دقیقه). بعد از نصب میانبر رسمی، آن را یک‌بار اجرا و اجازه خواندن کلیپ‌بورد را تأیید کن. سپس Automation پیامک را فعال کن.');
 }
}
async function bankQuickInstallShortcut(){
 const conf=await bankQuickService();
 if(!conf.iosShortcutUrl){bankQuickStatus('میانبر رسمی هنوز منتشر نشده است. ابتدا مدیر سرویس باید آن را در Shortcuts ساخته و لینک معتبر iCloud را منتشر کند؛ ساخت خودکار Automation از وب مجاز نیست.');return}
 window.location.href=conf.iosShortcutUrl;
 bankQuickStatus('لینک میانبر رسمی باز شد. پس از تأیید نصب در iOS، به این صفحه برگرد و «آماده‌کردن کد اتصال موقت» را بزن.');
}
async function bankQuickInstallAndroid(){
 const conf=await bankQuickService();
 if(!conf.androidAppUrl){bankQuickStatus('فایل APK رسمی هنوز منتشر نشده. بعد از انتشار و بررسی امنیت، لینک نصب در این قسمت فعال می‌شود.');return}
 window.location.href=conf.androidAppUrl;
}
async function bankFetchItems(config){
 const c=window.QabileBankConnection.valid(config);const parsed=new URL(c.url);
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),9000);
 try{
  const response=await fetch(parsed.origin+parsed.pathname.replace(/\/$/,'')+'/v1/inbox',{headers:{Authorization:'Bearer '+c.token,Accept:'application/json'},cache:'no-store',signal:ctl.signal});
  if(!response.ok)throw Error(response.status===401?'کد اتصال اشتباه است یا غیرفعال شده':'درگاه پاسخ نامعتبر داد: '+response.status);
  const result=await response.json();if(!Array.isArray(result.items)||result.items.length>300)throw Error('ساختار پاسخ درگاه نامعتبر است');return result.items;
 }finally{clearTimeout(timeout)}
}
async function bankConsumeItems(items,workspace){
 let count=0;
 for(const item of items)if(await bankInsertParsed(item,{deferPersist:true,workspace}))count++;
 if(count)await persist();return count;
}
async function bankConnectAndSave(config){
 const c=window.QabileBankConnection.valid(config);
 if(bankSyncBusy)throw Error('در حال بررسی اتصال قبلی هستیم؛ دوباره تلاش کن');
 bankSyncBusy=true;bankBridgeConnection={...c,status:'connecting',lastPoll:0,error:''};
 try{
  const items=await bankFetchItems(c); // Do not report connected or save before the relay confirms auth.
  await window.QabileBankConnection.save(c);
  bankBridgeConnection.status='connected';bankBridgeConnection.lastPoll=Date.now();
  const count=await bankConsumeItems(items,c.workspace);
  renderShell();toast('اتصال روی این دستگاه ذخیره شد؛ '+count+' پیام تازه در صندوق بررسی قرار گرفت.');
 }catch(e){bankBridgeConnection={url:'',token:'',workspace:'personal',status:'disconnected',lastPoll:0,error:''};renderShell();throw e}
 finally{bankSyncBusy=false}
}
async function bankRestoreConnection(){
 try{
  const c=await window.QabileBankConnection?.load();if(!c)return;
  bankBridgeConnection={...c,status:'connecting',lastPoll:0,error:''};
  if(!state.locked&&!document.hidden)await bankSync({silent:true});
 }catch(e){bankBridgeConnection.status='error';bankBridgeConnection.error='اتصال ذخیره‌شده قابل بازیابی نیست؛ دوباره جفت کن.';console.warn('Bank connection restore:',e.message)}
}
async function bankSync({silent=false}={}){
 if(bankSyncBusy||!bankBridgeConnection.url||!bankBridgeConnection.token||state.locked)return 0;
 bankSyncBusy=true;const c=bankBridgeConnection;
 try{
  const items=await bankFetchItems(c);const count=await bankConsumeItems(items,c.workspace);
  bankBridgeConnection.status='connected';bankBridgeConnection.error='';bankBridgeConnection.lastPoll=Date.now();
  if(!document.hidden){if(state.page==='bank'||count)renderShell();if(!silent||count)toast(count+' پیام تازه از درگاه دریافت شد.');}
  return count;
 }catch(e){bankBridgeConnection.status='error';bankBridgeConnection.error=String(e.message).slice(0,120);bankBridgeConnection.lastPoll=Date.now();if(state.page==='bank'&&!document.hidden)renderShell();if(!silent)toast('درگاه در دسترس نیست؛ پس از اتصال مجدد تلاش کن.');throw e}
 finally{bankSyncBusy=false}
}
function bankPrepareApproval(id,selectedAccountId=''){
 const p=bankList().find(x=>x.id===id);
 if(!p||p.status!=='pending'||!['income','expense'].includes(p.type)||!p.currency)throw Error('این پیشنهاد آماده ثبت نیست.');
 if(!ws().accounts.length)throw Error('برای ثبت، ابتدا یک حساب در دفتر فعال بساز.');
 const mapped=ws().accounts.filter(a=>p.last4&&String(a.name).includes(p.last4));
 const account=selectedAccountId?ws().accounts.find(a=>a.id===selectedAccountId):mapped.length===1?mapped[0]:ws().accounts.length===1?ws().accounts[0]:null;
 if(!account){throw Error('بیش از یک حساب داری؛ نام حساب مربوط را همراه چهار رقم آخر کارت مشخص کن تا تطبیق ایمن انجام شود.');}
 const amount=window.QabileBankBridge.convert(p.amount,p.currency,account.currency);
 if(amount===null)throw Error('ارز پیام با ارز حساب سازگار نیست؛ حساب هم‌ارز بساز یا مبلغ را دستی وارد کن.');
 txModal();const form=document.getElementById('tx-form');if(!form)throw Error('فرم تراکنش باز نشد.');
 form.elements.type.value=p.type;updateTxModal();form.elements.amount.value=String(amount);form.elements.accountId.value=account.id;
 const title='پیامک '+p.bank+(p.last4?' · کارت '+p.last4:'');
 form.elements.party.value=title.slice(0,85);form.elements.note.value='ثبت پس از بررسی پیامک بانکی؛ مبلغ اصلی: '+p.amount+' '+p.currency+'.';
 const marker=document.createElement('input');marker.type='hidden';marker.name='bankProposalId';marker.value=p.id;form.appendChild(marker);
 const hint=document.createElement('p');hint.className='section-note qb-s-notice';hint.textContent='مبلغ، واحد پول و حساب را بررسی کن. فقط زدن «ثبت تراکنش» موجودی را تغییر می‌دهد.';form.querySelector('.modal-body')?.prepend(hint);
}
function renderPage(){switch(state.page){case'reminders':return renderReminders();case'intelligence':return renderImperialCommand();case'explore':return renderImperialExplorer();case'planner':return renderImperialPlanner();case'wealth':return renderWealth();case'audit':return renderAudit();case'dashboard':return renderDashboard();case'transactions':return renderTransactions();case'bank':return renderBankInbox();case'accounts':return renderAccounts();case'debts':return renderDebts();case'checks':return renderChecks();case'recurring':return renderRecurring();case'goals':return renderGoals();case'reports':return renderReports();case'settings':return renderSettings();case'fx-market':return renderFxMarket();case'gold':return renderGoldWallet();case'help':return renderHelp();default:return renderDashboard()}}
function stat(title,n,cur,ic,color,foot){const hasNumber=n!==null&&Number.isFinite(n);return `<div class="stat-card"><div class="stat-top"><span class="stat-caption">${title}</span><span class="stat-icon">${icon(ic,20)}</span></div><div class="stat-value ${color||''}">${hasNumber?`<b data-hy-count="${Number(n)}" data-hy-currency="${esc(cur)}">${money(n,cur)}</b> <span class="stat-unit">${CURRENCIES[cur]}</span>`:`<b class="fx-unavailable">—</b>`}</div><div class="stat-foot">${hasNumber?(foot||''):'نرخ تبدیل برای تمام ارزها ثبت نشده است'}</div></div>`}
function chartMonths(cur){const months=recentMonths(6),summaries=months.map(m=>monthSummaryView(m,cur)),max=Math.max(1,...summaries.flatMap(m=>[m.income,m.expense]));const hasData=summaries.some(m=>m.income||m.expense);if(summaries.some(x=>x.incomplete))return fxHint(summaries.flatMap(x=>x.missing));return `<div class="chart-stage ${hasData?'':'chart-is-empty'}"><div class="chart-grid"><div></div><div></div><div></div><div></div></div><div class="simple-chart" aria-label="نمودار درآمد و هزینه ۶ ماه اخیر">${months.map((m,i)=>`<div class="chart-group"><div class="chart-bars"><div class="chart-bar income" title="درآمد: ${money(summaries[i].income,cur)}" style="height:${summaries[i].income?Math.max(3,summaries[i].income/max*100):0}%"></div><div class="chart-bar expense" title="هزینه: ${money(summaries[i].expense,cur)}" style="height:${summaries[i].expense?Math.max(3,summaries[i].expense/max*100):0}%"></div></div><div class="chart-label">${esc(calendarMonthName(Number(m.slice(0,4)),Number(m.slice(5))))}</div></div>`).join('')}</div>${!hasData?`<div class="chart-empty"><span>${icon('chart',26)}</span><b>نمودار شما از اولین ثبت ساخته می‌شود</b><small>هنوز درآمد یا هزینه‌ای ثبت نشده است.</small></div>`:''}</div><div class="legend"><span><i class="dot income"></i> درآمد</span><span><i class="dot expense"></i> هزینه</span></div>`}
function wealthPortfolio(){
 const book=ws(), balances=accountBalances(),gold=goldHoldings(),debts=[];
 for(const d of book.debts||[]){const qty=remaining(d);if(qty>0)debts.push({id:d.id,direction:d.direction,remaining:qty,currency:d.currency})}
 return window.QabileWealth.buildPortfolio({
  accounts:(book.accounts||[]).map(a=>({id:a.id,name:a.name,currency:a.currency,balance:balances.get(a.id)})),
  debts,gold:{valueIRT:gold.valueIRT,equivalent18:gold.eq18},base:book.reportCurrency,convert:fxConvert
 });
}
function wealthNumber(value,currency=ws().reportCurrency){return value===null||!Number.isFinite(value)?'—':money(value,currency);}
function wealthMini(title,value,foot,color='cash'){
 return `<div class="w3-mini"><span class="w3-mini-label"><i class="dot ${color}"></i>${esc(title)}</span><strong>${wealthNumber(value)}</strong></div>`;
}
function renderWealth(){
 const cur=ws().reportCurrency,p=wealthPortfolio(),sum=monthSummaryView(monthNow(),cur),gold=goldHoldings(),audit=window.QabileWealth.auditLedger(ws(),state.data.settings),goldState=goldRateStatus();
 const fmt=v=>wealthNumber(v,cur),complete=p.complete,emptyBook=!(ws().accounts||[]).length&&!(ws().transactions||[]).length&&!(ws().debts||[]).length&&!(ws().goldWallet?.trades||[]).length,parts=[{label:gt('نقدینگی','Cash'),val:p.liquid,color:'var(--accent)'},{label:gt('طلا','Gold'),val:p.goldValue,color:'var(--yellow)'},{label:gt('طلب‌ها','Receivables'),val:p.receivable,color:'var(--green)'}];
 const total=parts.reduce((n,x)=>n+Math.max(0,Number(x.val)||0),0),valid=complete&&total>0;
 let from=0;const segments=parts.map(x=>{const pct=valid?Math.max(0,Number(x.val)||0)*100/total:0;const old=from;from+=pct;return `${x.color} ${old.toFixed(3)}% ${from.toFixed(3)}%`;});
 const donut=valid?`conic-gradient(${segments.join(',')})`:'conic-gradient(var(--line) 0% 100%)';
 const moneyCard=(label,value,description,kind)=>`<article class="v4-kpi v4-kpi-${kind}"><div class="v4-kpi-line"><span class="v4-kpi-pin"></span><span>${label}</span></div><b>${fmt(value)}</b><small>${description}</small></article>`;
 const errWarn=audit.errors>0?gt('نیازمند اصلاح','Needs correction'):audit.warnings>0?gt('هشدارهای قابل بررسی','Warnings found'):gt('خطای بحرانی شناسایی نشد','No critical errors detected');
 const movement=activityRows().slice(0,4);
 return `<div class="v4-wealth-page">
  ${p.missing.length?`<div class="v4-warning" role="note">${icon('info',19)} ${gt('نرخ بعضی ارزها در دسترس نیست؛ ارزش خالص عمداً مخفی است تا مجموع ناقص نمایش داده نشود.','Some exchange rates are missing; incomplete net worth is intentionally hidden.')} <button data-action="nav" data-page="fx-market">${gt('بررسی بازار','Review rates')}</button></div>`:''}
  ${gold.eq18>0&&goldState.stale?`<div class="v4-warning" role="note">${icon('info',17)} ${gt('نرخ طلای ثبت‌شده قدیمی است؛ قبل از تصمیم مالی نرخ را بررسی کنید.','Gold price may be stale; verify before relying on valuation.')}</div>`:''}
  <div class="v4-wealth-top">
   <section class="v4-master-card"><div class="v4-master-details"><div class="v4-master-tag"><span></span> ${state.workspace==='personal'?'PERSONAL PORTFOLIO':'BUSINESS PORTFOLIO'}</div><div class="v4-master-title">${gt('ارزش خالص ثروت','Estimated net worth')}</div><div class="v4-master-number ${complete?'':'unavailable'}">${complete&&!emptyBook?fmt(p.net):'—'}</div><div class="v4-master-unit">${emptyBook?gt('هنوز دارایی ثبت نشده','No assets recorded yet'):esc(CURRENCIES[cur])}</div><div class="v4-master-foot"><span>${emptyBook?gt('برای شروع، اولین حساب مالی را ثبت کنید.','Start by adding your first account.'):gt('ارزیابی دارایی‌های ثبت‌شده، نه پیش‌بینی بازار','Valuation of recorded assets; not a market forecast')}</span><label>${gt('ارز نمایش','Base currency')} <select class="select" data-action-change="currency">${currencyOptions(cur)}</select></label></div></div><div class="v4-master-ornament" aria-hidden="true"><div class="v4-orbit orbit-a"></div><div class="v4-orbit orbit-b"></div><div class="v4-orbit orbit-c"></div><span>Q</span></div></section>
   <aside class="v4-master-aside"><div class="v4-asset-mini"><span class="v4-minilabel">${gt('موجودی نقدی','Cash balance')}</span><b>${fmt(p.liquid)}</b><span>${gt('در حساب‌های مثبت','Positive bank accounts')}</span><button data-action="nav" data-page="accounts">${gt('مشاهده حساب‌ها','View accounts')} ${icon('arrow',15)}</button></div><div class="v4-asset-mini v4-asset-gold"><span class="v4-minilabel">${gt('دارایی طلا','Gold holdings')}</span><b>${fmt(p.goldValue)}</b><span>${goldGramLabel(gold.eq18,5)} ${gt('گرم معادل ۱۸ عیار','grams 18K equivalent')}</span><button data-action="nav" data-page="gold">${gt('مشاهده کیف طلا','View gold wallet')} ${icon('arrow',15)}</button></div></aside>
  </div>
  <div class="v4-kpis">${moneyCard(gt('کل دارایی‌ها','Total assets'),p.assets,gt('نقد + طلا + طلب','Cash + gold + receivables'),'asset')}${moneyCard(gt('کل تعهدات','Liabilities'),p.liabilities,gt('بدهی و اضافه‌برداشت','Debts and overdrafts'),'debt')}${moneyCard(gt('درآمد ماه','Monthly income'),sum.incomplete?null:sum.income,gt('جریان درآمد واقعی','Recorded income'),'income')}${moneyCard(gt('هزینه ماه','Monthly expense'),sum.incomplete?null:sum.expense,gt('جریان هزینه واقعی','Recorded expense'),'expense')}</div>
  <div class="v4-insights-grid"><section class="v4-surface v4-allocation"><div class="v4-surface-head"><div><span>ASSET ALLOCATION</span><h3>${gt('ترکیب دارایی‌ها','Asset allocation')}</h3></div>${icon('chart',21)}</div><div class="v4-allocation-body"><div class="v4-donut" style="background:${donut}"><div class="v4-donut-core"><b>${valid?'100٪':'—'}</b><span>${gt('دارایی‌های مثبت','Positive assets')}</span></div></div><div class="v4-allocation-legend">${parts.map(x=>`<div class="v4-legend-entry"><span><i style="background:${x.color}"></i>${x.label}</span><b>${valid?money(Math.max(0,Number(x.val)||0)/total*100,'IRT')+'٪':'—'}</b></div>`).join('')}</div></div><p class="v4-note">${gt('بدهی‌ها جداگانه از ثروت خالص کسر می‌شوند؛ طلا و موجودی بانکی دوباره‌شماری نمی‌شوند.','Liabilities are deducted from net worth. Cash and gold are not double-counted.')}</p></section>
   <section class="v4-surface v4-health"><div class="v4-surface-head"><div><span>DATA INTEGRITY</span><h3>${gt('سلامت دفتر مالی','Ledger health')}</h3></div>${icon('shield',21)}</div><div class="v4-health-line"><span class="v4-health-led ${audit.errors?'has-errors':''}">${icon(audit.errors?'info':'check',21)}</span><div><strong>${errWarn}</strong><small>${audit.errors} ${gt('خطا','errors')} · ${audit.warnings} ${gt('هشدار','warnings')}</small></div></div><div class="v4-health-bar"><span style="width:${audit.errors?25:audit.warnings?66:100}%"></span></div><p class="v4-note">${gt('گزارش ساختاری، جایگزین حسابرسی تخصصی یا پشتیبان نیست.','Structural diagnostics do not replace professional audit or backups.')}</p><button class="v4-inline-link" data-action="nav" data-page="audit">${gt('مشاهده نتیجه بررسی','Open diagnostics')} ${icon('arrow',16)}</button></section></div>
  <div class="v4-insights-grid v4-lower-grid"><section class="v4-surface"><div class="v4-surface-head"><div><span>CASH FLOW / 6 MONTHS</span><h3>${gt('حرکت درآمد و هزینه','Income & expenses')}</h3></div>${icon('reports',21)}</div>${chartMonths(cur)}</section><section class="v4-surface"><div class="v4-surface-head"><div><span>RECENT ACTIVITY</span><h3>${gt('آخرین رویدادها','Latest activity')}</h3></div><button data-action="nav" data-page="transactions">${gt('همه','All')} ${icon('arrow',15)}</button></div><div class="v4-activity">${movement.length?movement.map(rowRecent).join(''):empty(gt('هنوز فعالیتی نیست','No activity'),gt('اولین تراکنش رو ثبت کن','Record your first transaction'),'new-tx',gt('ثبت تراکنش','New transaction'))}</div></section></div>
  <div class="v4-shortcuts"><button data-action="new-tx">${icon('plus',19)} ${gt('ثبت تراکنش','New transaction')}</button><button data-action="gold-new-buy">${icon('gold',19)} ${gt('خرید طلا','Buy gold')}</button><button data-action="nav" data-page="debts">${icon('debts',19)} ${gt('تعهدات مالی','Liabilities')}</button><button data-action="new-custom-reminder">${icon('bell',19)} ${gt('یادآور جدید','New reminder')}</button></div>
 </div>`;
}
function renderAudit(){
 const audit=window.QabileWealth.auditLedger(ws(),state.data.settings);
 return `<div class="w3-center"><section class="w3-hero" style="min-height:235px"><div class="w3-hero-id">QABILE / DATA INTEGRITY</div><div><h2 style="font-size:clamp(23px,3vw,34px);line-height:1.55">${gt('مرکز سلامت اطلاعات','Data integrity center')}</h2><p class="w3-hero-qual" style="max-width:560px">${gt('کنترل محلی ساختار حساب‌ها و گردش‌ها. هیچ داده‌ای به سرور ارسال نمی‌شود.','Local record checks; nothing is sent to a server.')}</p></div><div class="w3-hero-bottom"><span>${gt('خطا','Errors')}: ${audit.errors}</span><span>${gt('هشدار','Warnings')}: ${audit.warnings}</span><button class="w3-tool" data-action="nav" data-page="settings">${gt('پشتیبان و تنظیمات','Backup and settings')}</button></div></section>
  <div class="w3-stats"><div class="w3-stat"><div class="w3-stat-label">${gt('حساب‌ها','Accounts')}</div><div class="w3-stat-amount">${ws().accounts.length}</div></div><div class="w3-stat"><div class="w3-stat-label">${gt('تراکنش‌ها','Transactions')}</div><div class="w3-stat-amount">${ws().transactions.length}</div></div><div class="w3-stat"><div class="w3-stat-label">${gt('چک‌ها','Checks')}</div><div class="w3-stat-amount">${(ws().checks||[]).length}</div></div><div class="w3-stat"><div class="w3-stat-label">${gt('معاملات طلا','Gold trades')}</div><div class="w3-stat-amount">${(ws().goldWallet?.trades||[]).length}</div></div></div>
  <section class="w3-board"><div class="w3-board-head"><h3>${gt('نتایج بررسی','Diagnostics')}</h3><span class="w3-board-icon">${icon('shield',19)}</span></div><div class="w3-audit-list">${audit.problems.length?audit.problems.slice(0,35).map(z=>`<div class="w3-audit-row ${z.level==='error'?'critical':''}">${icon('info',18)}<div><strong>${z.level==='error'?gt('نیازمند اصلاح','Error'):gt('نیازمند بررسی','Warning')}</strong><p>${esc(z.message)} <small>(${esc(z.code)})</small></p></div></div>`).join(''):`<div class="w3-audit-row">${icon('check',20)}<div><strong>${gt('مورد ساختاری مهمی پیدا نشد','No significant structural issues found')}</strong><p>${gt('این بررسی، صحت تمام مبالغ و اسناد را تضمین نمی‌کند.','This does not guarantee every transaction is correct.')}</p></div></div>`}</div></section>
  <div class="w3-alert">${icon('info',20)}<span>${gt('پشتیبان خودکار ابری در این نسخه فعال نشده است. برای امنیت، از تنظیمات فایل پشتیبان رمزگذاری‌شده تهیه کنید و آن را در محل امن نگه دارید.','Cloud sync is not enabled. Export an encrypted backup in Settings and store it safely.')}</span></div>
 </div>`;
}
function renderDashboard(){
 const cur=ws().reportCurrency,bals=accountBalances(),summary=fxBalancesSummary(cur,bals),month=monthSummaryView(monthNow(),cur),recent=activityRows().slice(0,5),personal=state.workspace==='personal';
 const wealth=wealthPortfolio(),valid=!month.incomplete;const fmt=x=>x===null?'—':money(x,cur);
 const accounts=ws().accounts||[],income=valid?Number(month.income)||0:0,expense=valid?Number(month.expense)||0:0,max=Math.max(1,income,expense);
 const percent=x=>(x/max*100).toFixed(2)+'%';
 return `<div class="v4-dashboard-page">
  <div class="v4-dash-hero">
   <section class="v4-dash-portfolio"><div class="v4-dash-section-kicker"><span></span>${personal?'PERSONAL FINANCE':'BUSINESS FINANCE'}</div><h2>${gt('نمای مالی امروز','Your financial snapshot')}</h2><p>${gt('همه حساب‌ها، هرکدام با ارز اصلی خود؛ ارزش معادل برای گزارش فقط یک برآورد است.','Original account currencies stay unchanged. Display conversion is only an estimate.')}</p><div class="v4-dash-balance-label">${gt('ارزش موجودی نقدی','Liquid balance')}</div><div class="v4-dash-balance">${summary.total===null?'—':fmt(summary.total)}<small>${esc(CURRENCIES[cur])}</small></div><div class="v4-dash-foot"><label>${gt('ارز نمایش','Display currency')} <select class="select" data-action-change="currency">${currencyOptions(cur)}</select></label><button data-action="nav" data-page="accounts">${gt('حساب‌های من','My accounts')} ${icon('arrow',17)}</button></div></section>
   <section class="v4-dash-month"><div class="v4-dash-month-head"><span>MONTHLY PULSE</span><strong>${fmtMonth(monthNow())}</strong></div><h3>${gt('جریان درآمد و هزینه','Income and expenses')}</h3><div class="v4-dash-net-label">${gt('خالص ماه','Monthly net')}</div><div class="v4-dash-net ${valid&&month.net<0?'negative':''}">${valid?fmt(month.net):'—'} <small>${esc(CURRENCIES[cur])}</small></div><div class="v4-dash-progress"><div><label>${gt('درآمد','Income')} <b>${valid?fmt(month.income):'—'}</b></label><span><i class="income" style="width:${percent(income)}"></i></span></div><div><label>${gt('هزینه','Expense')} <b>${valid?fmt(month.expense):'—'}</b></label><span><i class="expense" style="width:${percent(expense)}"></i></span></div></div><button data-action="nav" data-page="reports">${gt('تحلیل بیشتر','View analysis')} ${icon('arrow',16)}</button></section>
  </div>
  ${summary.missing.length?fxHint(summary.missing):fxRateNotice()}
  ${q53PinnedCurrenciesStrip(cur,{compact:true})}
  ${accounts.length?'':`<div class="v4-first-account"><span>${icon('wallets',22)}</span><div><strong>${gt('اولین حساب را ایجاد کنید','Create your first account')}</strong><p>${gt('از ثبت یک حساب بانکی، پول نقد یا کیف پول شروع کنید.','Start with a bank, cash or wallet account.')}</p></div><button data-action="new-account" class="v4-button v4-button-primary">${gt('ساخت حساب','Create account')}</button></div>`}
  <div class="v4-dash-shortcut-title"><div><span>YOUR EVERYDAY FINANCE</span><h3>${gt('عملیات روزانه','Daily actions')}</h3></div><small>${gt('مستقیم و بدون مسیرهای اضافه','Direct and straightforward')}</small></div>
  <div class="v4-dash-actions"><button data-action="new-tx">${icon('plus',22)}<b>${gt('ثبت تراکنش','New transaction')}</b><small>${gt('درآمد، هزینه یا انتقال','Income, expense, transfer')}</small></button><button data-action="new-account">${icon('wallets',22)}<b>${gt('حساب جدید','New account')}</b><small>${gt('بانکی، نقدی یا کیف پول','Bank, cash or wallet')}</small></button><button data-action="gold-new-buy">${icon('gold',22)}<b>${gt('خرید طلا','Buy gold')}</b><small>${gt('افزودن به کیف طلا','Add a gold trade')}</small></button><button data-action="new-custom-reminder">${icon('bell',22)}<b>${gt('یادآور جدید','New reminder')}</b><small>${gt('پیگیری کارها و سررسیدها','Plan and track deadlines')}</small></button></div>
  <div class="v4-dash-indicators">${stat(gt('درآمد ماه','Monthly income'),valid?month.income:null,cur,'income','color-green',gt('بدون انتقال','Excluding transfers'))}${stat(gt('هزینه ماه','Monthly expenses'),valid?month.expense:null,cur,'expense','color-red',gt('هزینه ثبت‌شده','Recorded expenses'))}${stat(gt('خالص ماه','Net this month'),valid?month.net:null,cur,'reports',month.net>=0?'color-green':'color-red',gt('درآمد منهای هزینه','Income minus expenses'))}${stat(gt('تغییر نقدینگی','Cash flow'),valid?month.cashFlow:null,cur,'transfer','',gt('شامل تسویه‌ها','Including settlements'))}</div>
  <div class="v4-dash-lower"><section class="v4-surface"><div class="v4-surface-head"><div><span>MONTHLY CHART</span><h3>${gt('درآمد و هزینه شش ماه اخیر','Six-month activity')}</h3></div>${icon('chart',21)}</div>${chartMonths(cur)}</section><section class="v4-surface"><div class="v4-surface-head"><div><span>LIQUID ASSETS</span><h3>${gt('حساب‌های من','My accounts')}</h3></div><button data-action="nav" data-page="accounts">${gt('تمام حساب‌ها','All accounts')} ${icon('arrow',15)}</button></div><div class="v4-dash-account-list">${accounts.length?accounts.slice(0,4).map(a=>accountRow(a,bals.get(a.id)||0)).join(''):empty(gt('هنوز حسابی نیست','No accounts yet'),gt('اولین حساب خود را بسازید','Add your first account'),'new-account',gt('حساب جدید','New account'))}</div></section></div>
  <section class="v4-surface v4-dash-activity"><div class="v4-surface-head"><div><span>ACTIVITY JOURNAL</span><h3>${gt('آخرین تراکنش‌ها','Latest transactions')}</h3></div><button data-action="nav" data-page="transactions">${gt('دفتر کامل','Full ledger')} ${icon('arrow',16)}</button></div><div class="v4-dash-activity-list">${recent.length?recent.map(rowRecent).join(''):empty(gt('هنوز گردش مالی ثبت نشده','No activity yet'),gt('با اولین تراکنش، گزارش این بخش شکل می‌گیرد.','Your activity appears after the first transaction'),'new-tx',gt('ثبت تراکنش','Add transaction'))}</div></section>
 </div>`;
}
function accountRow(a,b){const ic=a.type==='bank'?'bank':a.type==='cash'?'cash':'wallet';return `<div class="account-row"><span class="item-icon">${icon(ic)}</span><div class="item-info"><div class="item-title">${esc(a.name)}</div><div class="item-meta">${ACCOUNT_TYPES[a.type]||'حساب'} · ${a.currency}</div></div><div class="item-amount"><div>${fxBalanceLabel(b,a.currency,ws().reportCurrency)}</div><small class="fx-original-balance">اصل حساب: ${amountLabel(b,a.currency)}</small></div></div>`}
function rowRecent(t){let cur=t.type==='transfer'?findAccount(t.fromAccountId)?.currency:findAccount(t.accountId)?.currency;cur=cur||'IRT';const account=t.type==='transfer'?`${accountName(t.fromAccountId)} ← ${accountName(t.toAccountId)}`:accountName(t.accountId);const label=t.type==='transfer'?`انتقال · ${esc(account)}`:esc(t.category||t.party||typeLabel(t.type));return `<div class="tx-row"><span class="item-icon">${icon(t.type==='transfer'?'transfer':(['income','capital_in','settle_in'].includes(t.type)?'income':'expense'))}</span><div class="item-info"><div class="item-title">${label}</div><div class="item-meta">${fmtDate(t.date)}${t.time?' · '+esc(t.time):''} · ${esc(t.party||account)}</div></div><div class="item-amount ${typeColor(t.type)}">${['income','capital_in','settle_in'].includes(t.type)?'+':['expense','capital_out','settle_out'].includes(t.type)?'−':''}${amountLabel(t.amount,cur)}</div></div>`}
function renderAccounts(){const bals=accountBalances();return `<div class="section-heading"><div><h3>حساب‌ها و موجودی‌ها</h3><p>هر حساب با ارز اختصاصی و مانده محاسبه‌شده از گردش‌ها و ارزش معادل آن.</p></div><button class="btn primary" data-action="new-account">${icon('plus')} حساب جدید</button></div><div class="section-note">${icon('info')} مانده واقعی هر حساب با ارز اصلی خودش حفظ می‌شود؛ معادل آن با نرخ آنلاین یا نرخ دستی محاسبه می‌شود.</div><div class="fx-currency-picker"><label>ارز نمایشی موجودی‌ها <select class="select" data-action-change="currency">${currencyOptions(ws().reportCurrency)}</select></label></div>${q53PinnedCurrenciesStrip(ws().reportCurrency,{compact:true})}${fxBalancesSummary(ws().reportCurrency,bals).missing.length?fxHint(fxBalancesSummary(ws().reportCurrency,bals).missing):fxRateNotice()}<div class="grid-stats spaced" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${ws().accounts.length?ws().accounts.map(a=>`<section class="account-tile"><div class="account-tile-head"><span class="item-icon">${icon(a.type==='bank'?'bank':a.type==='cash'?'cash':'wallet')}</span><div class="item-info"><div class="item-title">${esc(a.name)}</div><div class="item-meta">${ACCOUNT_TYPES[a.type]} · ${CURRENCIES[a.currency]}</div></div></div><div class="amount fx-account-amount">${fxBalanceLabel(bals.get(a.id)||0,a.currency,ws().reportCurrency)}</div><p class="fx-original-balance">ارز اصلی حساب: ${amountLabel(bals.get(a.id)||0,a.currency)}</p><div class="flex-between"><span class="tag">موجودی اولیه: ${money(a.openingBalance,a.currency)}</span><div class="inline-actions"><button class="view-btn" data-action="account-ledger" data-id="${esc(a.id)}">ریزگردش</button><button class="view-btn" data-action="edit-account" data-id="${esc(a.id)}">ویرایش</button><button class="view-btn" data-action="delete-account" data-id="${esc(a.id)}">حذف</button></div></div></section>`).join(''):empty('حسابی موجود نیست','برای شروع، حداقل یک حساب اضافه کن.','new-account','افزودن حساب')}</div>`}
function filterActivities(){return activityRows().filter(t=>{const f=state.filter;const q=f.q.trim().toLocaleLowerCase('fa');let accountMatch=f.account==='all'||t.accountId===f.account||t.fromAccountId===f.account||t.toAccountId===f.account;let text=[t.party,t.category,t.note,t.description,accountName(t.accountId),accountName(t.fromAccountId),accountName(t.toAccountId),typeLabel(t.type)].join(' ').toLocaleLowerCase('fa');return (!q||text.includes(q))&&(f.type==='all'||(f.type==='settlements'?t.kind==='settlement':t.type===f.type))&&accountMatch&&(!f.from||t.date>=f.from)&&(!f.to||t.date<=f.to)})}
function renderTransactions(){const rows=filterActivities(),limit=Math.max(100,Number(state.txVisibleLimit)||100),visible=rows.slice(0,limit);return `<div class="section-heading"><div><h3>دفتر کامل تراکنش‌ها</h3><p>تمام دریافتی‌ها، پرداخت‌ها، انتقال‌ها و تسویه‌ها.</p></div><button class="btn primary" data-action="new-tx">${icon('plus')} ثبت تراکنش</button></div><section class="panel"><div class="flex-between"><span class="pill accent">${money(rows.length)} رویداد</span><button class="btn sm" data-action="csv">${icon('download',15)} خروجی CSV از فیلتر فعلی</button></div><div class="table-tools"><input class="field" data-filter="q" value="${esc(state.filter.q)}" placeholder="جست‌وجوی توضیح، شخص، دسته..."/><select class="select" data-filter="type"><option value="all">همه نوع تراکنش‌ها</option>${Object.entries(TX_TYPES).map(([k,v])=>`<option value="${k}" ${state.filter.type===k?'selected':''}>${v}</option>`).join('')}<option value="settlements" ${state.filter.type==='settlements'?'selected':''}>تسویه بدهی و طلب</option></select><select class="select" data-filter="account"><option value="all">تمام حساب‌ها</option>${ws().accounts.map(a=>`<option value="${a.id}" ${state.filter.account===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select><label class="form-group"><span class="form-label">${gt('از تاریخ ('+calendarLabel()+')','From date ('+calendarLabel()+')')}</span><input type="date" class="field" data-filter="from" value="${esc(state.filter.from)}"/></label><label class="form-group"><span class="form-label">${gt('تا تاریخ ('+calendarLabel()+')','To date ('+calendarLabel()+')')}</span><input type="date" class="field" data-filter="to" value="${esc(state.filter.to)}"/></label></div>${rows.length?`<div class="table-wrap"><table><thead><tr><th>تاریخ (${calendarLabel()})</th><th>نوع</th><th>دسته / مخاطب</th><th>حساب</th><th>مبلغ</th><th>جزئیات</th><th>عملیات</th></tr></thead><tbody>${visible.map(t=>{const curr=t.type==='transfer'?findAccount(t.fromAccountId)?.currency:findAccount(t.accountId)?.currency;const cur=curr||'IRT';return `<tr><td>${fmtDate(t.date)}${t.time?`<div class="tiny muted" dir="ltr">${esc(t.time)}</div>`:''}</td><td><span class="type-indicator ${typeColor(t.type)}">${typeLabel(t.type)}</span></td><td>${esc(t.category||t.party||'—')} ${t.receipt?icon('receipt',13):''}</td><td>${esc(t.type==='transfer'?accountName(t.fromAccountId)+' ← '+accountName(t.toAccountId):accountName(t.accountId))}</td><td class="${typeColor(t.type)}" dir="ltr" style="text-align:right">${money(t.amount,cur)} ${CURRENCIES[cur]}${t.type==='transfer'&&(t.receivedAmount!==t.amount||cur!==findAccount(t.toAccountId)?.currency)?` ⇐ ${money(t.receivedAmount,findAccount(t.toAccountId)?.currency)} ${esc(CURRENCIES[findAccount(t.toAccountId)?.currency]||'')}`:''}</td><td title="${esc(t.note||'')}">${esc((t.party||t.note||'—').slice(0,42))}</td><td><div class="table-actions">${t.receipt?`<button class="view-btn" data-action="receipt" data-id="${t.id}" title="رسید">رسید</button>`:''}${t.kind==='settlement'?`<button class="view-btn" data-action="nav" data-page="debts">بدهی‌ها</button>`:t.kind==='check'?`<button class="view-btn" data-action="nav" data-page="checks">چک‌ها</button>`:t.sourceDebtId?`<button class="view-btn" data-action="nav" data-page="debts">بدهی مربوط</button>`:`<button class="view-btn" data-action="edit-tx" data-id="${t.id}">ویرایش</button><button class="view-btn" data-action="delete-tx" data-id="${t.id}">حذف</button>`}</div></td></tr>`}).join('')}</tbody></table></div>${visible.length<rows.length?`<div class="q65-load-more"><span>${money(visible.length)} / ${money(rows.length)} ${gt('رویداد','records')}</span><button type="button" class="btn secondary" data-action="tx-show-more">${icon('plus',15)} ${gt('نمایش ۱۰۰ مورد بعدی','Load next 100')}</button></div>`:''}`:empty('موردی پیدا نشد','اگر فیلتر گذاشتی، آن را تغییر بده یا تراکنش جدیدی ثبت کن.','new-tx','تراکنش جدید')}</section>`}
function renderDebts(){const list=ws().debts.filter(d=>state.debtFilter==='all'||d.direction===state.debtFilter);const isPast=d=>d.dueDate&&d.dueDate<today()&&remaining(d)>0;return `<div class="section-heading"><div><h3>مدیریت طلب‌ها و بدهی‌ها</h3><p>مانده، سررسید و تسویه هر شخص، مستقل از درآمد و هزینه.</p></div><button class="btn primary" data-action="new-debt">${icon('plus')} ثبت مورد</button></div><div class="section-note">${icon('info')}برای طلب یا بدهی تازه، حسابِ گردش اولیه را (در صورت وجود) انتخاب کن. هر پرداخت یا وصول ثبت‌شده بلافاصله در موجودی حساب و گردش مالی اعمال می‌شود، نه در سود و زیان. چک‌های مرتبط هنگام پاس‌شدن فقط یک‌بار تسویه می‌شوند.</div><div class="section-heading"><div class="pills"><button class="btn sm ${state.debtFilter==='all'?'primary':''}" data-action="debt-filter" data-value="all">همه</button><button class="btn sm ${state.debtFilter==='receivable'?'primary':''}" data-action="debt-filter" data-value="receivable">طلب‌ها</button><button class="btn sm ${state.debtFilter==='payable'?'primary':''}" data-action="debt-filter" data-value="payable">بدهی‌ها</button></div><span class="muted tiny">${money(list.length)} مورد</span></div><div class="grid-stats" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${list.length?list.map(d=>`<section class="debt-card"><div class="flex-between"><div class="item-title">${esc(d.person)}</div><span class="pill ${d.direction==='receivable'?'accent':''}">${d.direction==='receivable'?'طلب از شخص':'بدهی به شخص'}</span></div><div class="muted tiny">مبلغ اولیه: ${money(d.amount,d.currency)} ${CURRENCIES[d.currency]}</div><div class="debt-amount ${d.direction==='receivable'?'color-green':'color-red'}">${money(remaining(d),d.currency)} <span class="muted tiny">${CURRENCIES[d.currency]} مانده</span></div><div class="muted tiny debt-due ${isPast(d)?'overdue':''}">${d.dueDate?'سررسید: '+fmtDate(d.dueDate):'بدون سررسید'} ${isPast(d)?' · سررسید گذشته':''}</div><div class="muted tiny">تسویه‌شده: ${money(debtPaid(d),d.currency)} ${CURRENCIES[d.currency]}</div>${installmentSchedule(d).length?`<details class="v24-installments"><summary>برنامه اقساط (${installmentSchedule(d).filter(q=>q.remaining===0).length} از ${installmentSchedule(d).length} پرداخت‌شده)</summary>${installmentSchedule(d).map(q=>`<div class="v24-installment"><span>قسط ${q.number} · ${fmtDate(q.date)}</span><span class="${q.remaining&&q.date<today()?'color-red':''}">${money(q.remaining,d.currency)} ${CURRENCIES[d.currency]} مانده</span></div>`).join('')}</details>`:''}${d.note?`<div class="subtle tiny" style="margin-top:6px">${esc(d.note)}</div>`:''}<div class="debt-actions">${remaining(d)>0?`<button class="btn sm primary" data-action="settle" data-id="${d.id}">${icon('check',13)} ثبت تسویه</button>`:''}<button class="btn sm ghost" data-action="edit-debt" data-id="${d.id}">ویرایش</button><button class="btn sm ghost danger" data-action="delete-debt" data-id="${d.id}">حذف</button></div>${(d.settlements||[]).length?`<details style="margin-top:11px"><summary class="tiny muted" style="cursor:pointer">سوابق ${d.settlements.length} پرداخت</summary>${d.settlements.map(s=>`<div class="category-row"><div class="item-info tiny">${fmtDate(s.date)} · ${esc(accountName(s.accountId))}</div><div class="tiny">${money(s.amount,d.currency)}</div><button class="view-btn" data-action="delete-settlement" data-id="${d.id}" data-sub="${s.id}">حذف</button></div>`).join('')}</details>`:''}</section>`).join(''):empty('هنوز بدهی یا طلبی ثبت نشده','افراد، مبالغ، سررسیدها و تسویه‌ها را اینجا مدیریت کن.','new-debt','ثبت بدهی یا طلب')}</div>`}
function spendByCategory(month,cur){const obj={};for(const t of ws().transactions){const a=findAccount(t.accountId);if(t.type==='expense'&&calendarMonthKey(t.date)===month&&a?.currency===cur){const cat=t.category||'بدون دسته';obj[cat]=(obj[cat]||0)+t.amount}}return Object.entries(obj).sort((a,b)=>b[1]-a[1])}
function renderReports(){const cur=ws().reportCurrency,month=state.reportMonth,s=monthSummaryView(month,cur),cats=spendByCategoryView(month,cur),spends=cats.rows,max=Math.max(1,...spends.map(x=>x[1]));return `<div class="section-heading"><div><h3>تحلیل مالی و بودجه‌بندی</h3><p>گزارش درآمد، هزینه و گردش نقدی با امکان چاپ.</p></div><div class="toolbar"><button class="btn sm" data-action="print">${icon('print',15)} چاپ / PDF</button></div></div><div class="panel"><div class="form-grid"><label class="form-group"><span class="form-label">${gt('ماه گزارش ('+calendarLabel()+')','Report month ('+calendarLabel()+')')}</span><select class="select" data-action-change="report-month">${recentMonths(120).reverse().map(m=>`<option value="${m}" ${month===m?'selected':''}>${fmtMonth(m)}</option>`).join('')}</select></label><label class="form-group"><span class="form-label">ارز گزارش</span><select class="select" data-action-change="currency">${currencyOptions(cur)}</select></label></div><p class="muted tiny" style="margin-top:10px">ماه انتخاب‌شده: ${esc(fmtMonth(month))} · همه ارزها با نرخ نمایشی فعلی معادل‌سازی می‌شوند؛ گزارش نرخ تاریخی نیست.</p></div>${s.incomplete||cats.missing.length?fxHint([...s.missing,...cats.missing]):fxRateNotice()}<div class="grid-stats spaced">${stat('درآمد ماه',s.incomplete?null:s.income,cur,'income','color-green')}${stat('هزینه ماه',s.incomplete?null:s.expense,cur,'expense','color-red')}${stat('سود / مازاد ماه',s.incomplete?null:s.net,cur,'reports',s.net>=0?'color-green':'color-red')}${stat('تغییر جریان نقدی',s.incomplete?null:s.cashFlow,cur,'wallets',s.cashFlow>=0?'color-accent':'color-red','شامل گردش سرمایه و تسویه‌ها، بدون انتقال')}</div><div class="columns-even spaced"><section class="panel"><div class="split-title"><h3>هزینه‌ها به تفکیک دسته</h3><span class="pill">${CURRENCIES[cur]}</span></div>${cats.missing.length?fxHint(cats.missing):spends.length?spends.map(([c,n])=>`<div class="budget-row"><div class="flex-between"><span>${esc(c)}</span><b>${money(n,cur)}</b></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(1,n/max*100)}%"></div></div></div>`).join(''):empty('هزینه‌ای برای این ماه نیست','برای نمایش تحلیل هزینه، تراکنش هزینه ثبت کن.')}</section><section class="panel"><div class="split-title"><div><h3>بودجه‌های ماهانه</h3><p class="panel-sub">سقف هزینه برای هر دسته</p></div><button class="btn sm" data-action="new-budget">${icon('plus',14)} افزودن</button></div>${ws().budgets.filter(b=>b.currency===cur).length?ws().budgets.filter(b=>b.currency===cur).map(b=>{const used=spends.find(x=>x[0]===b.category)?.[1]||0,rate=Math.min(100,used/b.limit*100);return `<div class="budget-row"><div class="flex-between"><b>${esc(b.category)}</b><div class="inline-actions"><span class="muted tiny">${money(used,cur)} / ${money(b.limit,cur)}</span><button class="view-btn" data-action="edit-budget" data-id="${b.id}">ویرایش</button><button class="view-btn" data-action="delete-budget" data-id="${b.id}">حذف</button></div></div><div class="progress-track"><div class="progress-fill ${used>b.limit?'over':''}" style="width:${Math.max(1,rate)}%"></div></div><p class="tiny ${used>b.limit?'color-red':'muted'}">${used>b.limit?'بیش از سقف تعیین‌شده':`${money(Math.max(0,b.limit-used),cur)} ${CURRENCIES[cur]} باقی‌مانده`}</p></div>`}).join(''):empty('بودجه‌ای تعیین نشده','برای دسته‌های هزینه سقف ماهانه تعریف کن.','new-budget','تعیین بودجه')}</section></div><section class="panel spaced"><div class="split-title"><h3>نمودار شش‌ماهه</h3><span class="panel-sub">${CURRENCIES[cur]}</span></div>${chartMonths(cur)}</section>${renderV24Insights(cur,month,s)}`}
/* Hesabyar 2.4: check settlement, linked receivables, installments, recurring items, savings goals. */
function pageIntro(title,description,button,action){return `<div class="section-heading"><div><h3>${title}</h3><p>${description}</p></div><button class="btn primary" data-action="${action}">${icon('plus',17)} ${button}</button></div>`;}
function accountLedgerModal(id){const a=findAccount(id);if(!a)return;const movements=accountMovements(id),balance=accountBalances().get(id)||0;const body=`<div class="v24-overview"><div>موجودی محاسبه‌شده</div><strong>${money(balance,a.currency)} ${CURRENCIES[a.currency]}</strong><small>موجودی اولیه: ${money(a.openingBalance,a.currency)} + خالص گردش‌ها</small></div><div class="v24-list"><div class="v24-row"><span>موجودی اولیه</span><b>${money(a.openingBalance,a.currency)}</b></div>${movements.length?movements.slice(0,150).map(m=>`<div class="v24-row"><div><b>${esc(m.label)}</b><small>${fmtDate(m.date)}</small></div><b class="${m.amount<0?'color-red':'color-green'}" dir="ltr">${m.amount<0?'−':'+'}${money(Math.abs(m.amount),a.currency)}</b></div>`).join(''):`<p class="muted">گردشی ثبت نشده است.</p>`}</div><p class="form-help">تمام وصول و پرداخت‌های طلب و بدهی، و چک‌هایی که پاس شده‌اند، در این گردش نمایش داده می‌شوند.</p>`;showModal('ریزگردش · '+a.name,body);}
function renderDashboardV24(){const cur=ws().reportCurrency,upcoming=(ws().checks||[]).filter(c=>c.status==='pending'&&c.dueDate<=addDays(today(),10)).length,due=(ws().debts||[]).filter(d=>remaining(d)>0&&d.dueDate&&d.dueDate<today()).length;return `<div class="v24-quick-grid spaced"><button class="v24-quick" data-action="nav" data-page="checks"><span>${icon('receipt',22)}</span><strong>${upcoming} چک نیازمند پیگیری</strong><small>سررسید گذشته یا تا ۱۰ روز آینده</small></button><button class="v24-quick" data-action="nav" data-page="debts"><span>${icon('debts',22)}</span><strong>${due} بدهی/طلب سررسیدگذشته</strong><small>تسویه‌ها مستقیماً در موجودی حساب محاسبه می‌شوند</small></button><button class="v24-quick" data-action="nav" data-page="goals"><span>${icon('chart',22)}</span><strong>${(ws().goals||[]).length} هدف پس‌انداز</strong><small>پیشرفت برنامه‌های پس‌انداز</small></button></div>`;}
const addDays=(date,days)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
function renderChecks(){const all=ws().checks||[],items=all.filter(c=>state.checkFilter==='all'||c.status===state.checkFilter),due=all.filter(c=>c.status==='pending'&&c.dueDate<=today());return `${pageIntro('مدیریت چک‌ها','چک‌های دریافتی و پرداختی را پیگیری کن؛ موجودی فقط هنگام وصول یا پاس‌شدن تغییر می‌کند.','ثبت چک','new-check')}<div class="section-note">${icon('info')} چک «در انتظار» اثری روی موجودی ندارد. چک وصول‌شده، فقط یک بار در حساب ثبت می‌شود؛ اگر به طلب یا بدهی متصل باشد، تسویه همان مورد هم خودکار انجام می‌شود.</div><div class="v24-summary"><div><small>کل چک‌ها</small><b>${all.length}</b></div><div><small>در انتظار</small><b>${all.filter(c=>c.status==='pending').length}</b></div><div><small>سررسیدرسیده</small><b class="${due.length?'color-red':''}">${due.length}</b></div><div><small>وصول/پاس‌شده</small><b>${all.filter(c=>c.status==='cleared').length}</b></div></div><div class="pills spaced">${[['all','همه'],['pending','در انتظار'],['cleared','پاس‌شده'],['bounced','برگشتی'],['cancelled','باطل‌شده']].map(([k,l])=>`<button class="btn sm ${state.checkFilter===k?'primary':''}" data-action="check-filter" data-value="${k}">${l}</button>`).join('')}</div><div class="v24-cards">${items.length?items.slice().sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).map(c=>{const linked=ws().debts.find(d=>d.id===c.debtId);const canEdit=c.status!=='cleared';return `<section class="panel v24-item"><div class="flex-between"><span class="pill ${c.status==='cleared'?'accent':''}">${CHECK_STATUSES[c.status]||'در انتظار'}</span><strong>${c.direction==='incoming'?'چک دریافتی':'چک پرداختی'}</strong></div><div class="v24-main-amount ${c.direction==='incoming'?'color-green':'color-red'}">${money(c.amount,c.currency)} <small>${CURRENCIES[c.currency]}</small></div><h4>${esc(c.party)} <span class="muted">· ${esc(c.number)}</span></h4><div class="v24-meta"><span>بانک: ${esc(c.bank||'—')}</span><span>صدور: ${fmtDate(c.issueDate)}</span><span>سررسید: ${fmtDate(c.dueDate)}</span><span>حساب: ${esc(accountName(c.accountId))}</span>${linked?`<span>متصل به ${linked.direction==='receivable'?'طلب':'بدهی'}: ${esc(linked.person)}</span>`:''}</div>${(c.imageFront||c.imageBack)?`<div class="check-image-badges">${c.imageFront?`<button type="button" class="btn sm secondary" data-action="check-image-preview" data-id="${c.id}" data-side="front">${icon('image',15)} تصویر روی چک</button>`:''}${c.imageBack?`<button type="button" class="btn sm secondary" data-action="check-image-preview" data-id="${c.id}" data-side="back">${icon('image',15)} تصویر پشت چک</button>`:''}</div>`:''}${c.notes?`<p class="muted tiny">${esc(c.notes)}</p>`:''}${c.status==='cleared'?`<p class="tiny color-green">${icon('check',14)} تاریخ پاس‌شدن: ${fmtDate(c.clearedDate)} · ثبت مالی انجام شده</p>`:''}${c.status==='pending'&&c.dueDate<today()?`<p class="tiny color-red">سررسید گذشته است</p>`:''}<div class="v24-actions">${canEdit?`<button class="btn sm primary" data-action="clear-check" data-id="${c.id}">${icon('check',14)} ${c.direction==='incoming'?'ثبت وصول':'ثبت پاس‌شدن'}</button>`:''}${canEdit?`<button class="btn sm" data-action="edit-check" data-id="${c.id}">ویرایش</button>`:''}${c.status==='pending'?`<button class="btn sm" data-action="check-status" data-id="${c.id}" data-status="bounced">برگشتی</button><button class="btn sm" data-action="check-status" data-id="${c.id}" data-status="cancelled">ابطال</button>`:''}${c.status!=='pending'?`<button class="btn sm" data-action="check-status" data-id="${c.id}" data-status="pending">بازگشت به انتظار</button>`:''}${canEdit?`<button class="btn sm ghost danger" data-action="delete-check" data-id="${c.id}">حذف</button>`:''}</div></section>`;}).join(''):empty('چکی وجود ندارد','چک‌های دریافتی یا پرداختی را از این بخش ثبت کن.','new-check','ثبت چک')}</div>`;}

function safeCheckImage(img){return img?.data&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(img.data);}
function checkImageField(c,side){const img=side==='front'?c?.imageFront:c?.imageBack;const name=side==='front'?'روی چک':'پشت چک';return `<div class="form-group wide check-image-field" data-check-side="${side}"><span class="form-label">تصویر ${name} (اختیاری؛ JPEG / PNG / WebP تا ۲ مگابایت)</span><input class="field" type="file" accept="image/jpeg,image/png,image/webp" name="${side==='front'?'checkFrontFile':'checkBackFile'}" aria-label="انتخاب تصویر ${name}"/><small class="muted check-image-filename"></small>${safeCheckImage(img)?`<div class="check-image-existing"><img src="${esc(img.data)}" alt="تصویر ${name}" loading="lazy"/><span>${esc(img.name||name)}</span><button class="btn sm secondary" type="button" data-action="remove-check-image" data-side="${side}">حذف تصویر قبلی</button></div>`:''}</div>`;}
async function processCheckImage(file){if(!file)return null;if(file.size>2*1024*1024)throw Error('اندازه هر تصویر چک باید حداکثر ۲ مگابایت باشد.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('برای تصویر چک فقط JPEG، PNG و WebP مجاز است.');return await processReceipt(file);}
function previewCheckImage(id,side){const c=ws().checks.find(x=>x.id===id),img=side==='back'?c?.imageBack:c?.imageFront;if(!safeCheckImage(img))throw Error('تصویر معتبری برای این چک وجود ندارد.');const root=document.getElementById('check-image-root');root.innerHTML=`<div class="check-image-overlay" role="dialog" aria-modal="true" aria-label="تصویر چک"><div class="check-image-dialog"><div class="flex-between"><b>${side==='back'?'تصویر پشت چک':'تصویر روی چک'} · ${esc(c.number)}</b><button type="button" class="btn sm secondary" data-action="close-check-image">بستن</button></div><img src="${esc(img.data)}" alt="تصویر چک ${esc(c.number)}"/><p class="muted tiny">این تصویر تنها در مرورگر و فایل پشتیبان شما نگهداری می‌شود.</p></div></div>`;}

function checkModal(id){state.checkImagesRemoved={front:false,back:false};const c=(ws().checks||[]).find(x=>x.id===id);if(c?.status==='cleared')throw Error('برای ویرایش چک وصول‌شده ابتدا آن را به انتظار برگردان.');if(!ws().accounts.length){toast('ابتدا حساب بانکی/کیف پول بساز.');accountModal();return;}const accountId=c?.accountId||ws().accounts[0].id;const debtOptions=ws().debts.filter(d=>remaining(d)>0||d.id===c?.debtId).map(d=>`<option value="${d.id}" ${d.id===c?.debtId?'selected':''}>${d.direction==='receivable'?'طلب':'بدهی'} · ${esc(d.person)} · ${money(remaining(d),d.currency)} ${CURRENCIES[d.currency]}</option>`).join('');const body=`<input type="hidden" name="id" value="${c?.id||''}"/><div class="form-grid">${f('نوع چک','direction',`<select class="select" name="direction"><option value="incoming" ${c?.direction==='incoming'?'selected':''}>دریافتی</option><option value="outgoing" ${c?.direction==='outgoing'?'selected':''}>پرداختی</option></select>`)}${f('شماره چک','number',`<input class="field" name="number" required maxlength="70" value="${esc(c?.number||'')}"/>`)}${f('بانک صادرکننده','bank',`<input class="field" name="bank" maxlength="80" value="${esc(c?.bank||'')}"/>`)}${f('صادرکننده / دریافت‌کننده','party',`<input class="field" name="party" maxlength="100" required value="${esc(c?.party||'')}"/>`)}${f('حساب مالی','accountId',`<select class="select" name="accountId">${baseSelectAccounts(accountId)}</select>`,true,'بعد از وصول/پاس‌شدن، موجودی همین حساب تغییر می‌کند. ارز چک از ارز حساب گرفته می‌شود.')}${f('مبلغ','amount',`<input class="field" name="amount" required inputmode="decimal" value="${c?.amount||''}"/>`)}${checkJalaliField('issueDate',gt('تاریخ صدور ('+calendarLabel()+')','Issue date ('+calendarLabel()+')'),c?.issueDate||today())}${checkJalaliField('dueDate',gt('تاریخ سررسید ('+calendarLabel()+')','Due date ('+calendarLabel()+')'),c?.dueDate||today())}${f('اتصال به طلب/بدهی (اختیاری)','debtId',`<select class="select" name="debtId"><option value="">بدون اتصال</option>${debtOptions}</select>`,true,'نوع و ارز بدهی باید با چک سازگار باشد. تسویه هنگام پاس‌شدن به شکل خودکار ثبت می‌شود.')}${f('طبقه‌بندی مالی برای چکِ بدون بدهی','treatment',`<select class="select" name="treatment"><option value="capital" ${(!c||c.treatment==='capital')?'selected':''}>گردش سرمایه (بدون سود و زیان)</option><option value="income" ${c?.treatment==='income'?'selected':''}>درآمد (برای چک دریافتی)</option><option value="expense" ${c?.treatment==='expense'?'selected':''}>هزینه (برای چک پرداختی)</option></select>`,true,'اگر چک به طلب یا بدهی مرتبط باشد، درآمد/هزینه دوباره ثبت نمی‌شود.')}${f('توضیحات','notes',`<textarea class="field" name="notes" maxlength="400">${esc(c?.notes||'')}</textarea>`,true)}${checkImageField(c,'front')}${checkImageField(c,'back')}</div>`;showModal(c?'ویرایش چک':'ثبت چک جدید',body,'check-form');}
function checkClearModal(id){const c=ws().checks.find(x=>x.id===id);if(!c||c.status==='cleared')return;const body=`<input type="hidden" name="id" value="${c.id}"/><div class="v24-overview"><div>${c.direction==='incoming'?'مبلغ وصولی':'مبلغ پرداختی'} · ${esc(c.party)}</div><strong>${money(c.amount,c.currency)} ${CURRENCIES[c.currency]}</strong><small>حساب: ${esc(accountName(c.accountId))}${c.debtId?' · تسویه بدهی/طلب مرتبط':''}</small></div><div class="form-grid">${checkJalaliField('clearedDate',gt('تاریخ وصول / پاس‌شدن ('+calendarLabel()+')','Clearing date ('+calendarLabel()+')'),today())}</div><div class="section-note">${icon('info')} با ثبت این عملیات، موجودی حساب فوراً تغییر می‌کند. برای اصلاح، می‌توانی از مدیریت چک وضعیت را به «در انتظار» بازگردانی.</div>`;showModal(c.direction==='incoming'?'تأیید وصول چک':'تأیید پاس‌شدن چک',body,'check-clear-form','ثبت اثر مالی و تسویه');}
async function changeCheckStatus(id,status){const c=ws().checks.find(x=>x.id===id);if(!c||!['pending','bounced','cancelled'].includes(status)||c.status===status)return;if(c.status==='cleared'){if(!ask('بازگرداندن چک پاس‌شده، گردش مالی و تسویه مرتبط را معکوس می‌کند. ادامه می‌دهی؟'))return;if(c.debtId){const d=ws().debts.find(x=>x.id===c.debtId);if(d)d.settlements=d.settlements.filter(s=>s.checkId!==c.id);}}c.status=status;c.clearedDate='';await persist();renderShell();toast('وضعیت چک و مانده حساب به‌روزرسانی شد.');}
function renderRecurring(){const all=ws().recurring||[],due=all.filter(r=>r.nextDate<=today()).length;return `${pageIntro('تراکنش‌های دوره‌ای','حقوق، اجاره، اشتراک و پرداخت‌های ماهانه را یک‌بار تعریف کن و در سررسید ثبت کن.','برنامه دوره‌ای','new-recurring')}<div class="section-note">${icon('info')} برای جلوگیری از ثبت اشتباه، تراکنش‌ها خودکار از حساب کسر یا به آن اضافه نمی‌شوند. در هر سررسید روی «ثبت این دوره» بزن؛ هر دوره فقط یک بار قابل ثبت است.</div><div class="v24-summary"><div><small>برنامه‌های فعال</small><b>${all.length}</b></div><div><small>نیازمند ثبت</small><b class="${due?'color-red':''}">${due}</b></div></div><div class="v24-cards">${all.length?all.slice().sort((a,b)=>a.nextDate.localeCompare(b.nextDate)).map(r=>`<section class="panel v24-item"><div class="flex-between"><span class="pill ${r.nextDate<=today()?'':'accent'}">${r.nextDate<=today()?'آماده ثبت':'در انتظار سررسید'}</span><span>${r.type==='income'?'درآمد دوره‌ای':'هزینه دوره‌ای'}</span></div><div class="v24-main-amount">${money(r.amount,r.currency)} <small>${CURRENCIES[r.currency]}</small></div><h4>${esc(r.title)}</h4><div class="v24-meta"><span>تکرار: ماهانه</span><span>نوبت بعدی: ${fmtDate(r.nextDate)}</span><span>حساب: ${esc(accountName(r.accountId))}</span></div><div class="v24-actions"><button class="btn sm primary" data-action="post-recurring" data-id="${r.id}" ${r.nextDate>today()?'disabled':''}>${icon('check',14)} ثبت این دوره</button><button class="btn sm" data-action="edit-recurring" data-id="${r.id}">ویرایش</button><button class="btn sm ghost danger" data-action="delete-recurring" data-id="${r.id}">حذف</button></div></section>`).join(''):empty('برنامه دوره‌ای نداری','برای پرداخت‌ها و درآمدهای تکراری یک برنامه بساز.','new-recurring','برنامه جدید')}</div>`;}
function recurringModal(id){const r=(ws().recurring||[]).find(x=>x.id===id);if(!ws().accounts.length){toast('ابتدا حساب ایجاد کن.');accountModal();return;}const type=r?.type||'expense';const cats=ws().categories[type]||[];const body=`<input type="hidden" name="id" value="${r?.id||''}"/><div class="form-grid">${f('نام برنامه','title',`<input class="field" name="title" maxlength="80" required value="${esc(r?.title||'')}" placeholder="مثلاً اجاره ماهانه"/>`)}${f('نوع','type',`<select class="select" name="type" id="recurring-type"><option value="expense" ${type==='expense'?'selected':''}>هزینه</option><option value="income" ${type==='income'?'selected':''}>درآمد</option></select>`)}${f('حساب','accountId',`<select class="select" name="accountId">${baseSelectAccounts(r?.accountId||ws().accounts[0].id)}</select>`)}${f('مبلغ ثابت','amount',`<input class="field" name="amount" inputmode="decimal" required value="${r?.amount||''}"/>`)}${f('تاریخ اولین/بعدی ثبت','nextDate',`<input class="field" name="nextDate" type="date" required value="${r?.nextDate||today()}"/>`,false,'ماهانه تکرار می‌شود؛ ثبت فقط با تأیید شما انجام خواهد شد.')}${f('دسته‌بندی','category',`<select class="select" name="category" id="recurring-category">${cats.map(x=>`<option value="${esc(x)}" ${r?.category===x?'selected':''}>${esc(x)}</option>`).join('')}</select>`)}${f('توضیحات','note',`<textarea class="field" name="note" maxlength="300">${esc(r?.note||'')}</textarea>`,true)}</div>`;showModal(r?'ویرایش برنامه ماهانه':'تعریف تراکنش دوره‌ای',body,'recurring-form');}
async function postRecurring(id){const r=ws().recurring.find(x=>x.id===id);if(!r)return;if(!['income','expense'].includes(r.type)||!Number.isFinite(r.amount)||r.amount<=0||!isISODate(r.nextDate))throw Error('برنامه دوره‌ای معتبر نیست؛ مبلغ، نوع یا تاریخ را اصلاح کن.');if(r.nextDate>today())throw Error('سررسید این دوره هنوز نرسیده است.');const a=findAccount(r.accountId);if(!a||a.currency!==r.currency)throw Error('حساب برنامه حذف شده یا ارز آن تغییر کرده است.');if(ws().transactions.some(t=>t.recurringId===r.id&&t.cycleDate===r.nextDate))throw Error('این نوبت قبلاً ثبت شده؛ تاریخ دوره بعدی را بررسی کن.');const cycle=r.nextDate;ws().transactions.push({id:uid(),recurringId:r.id,cycleDate:cycle,type:r.type,amount:r.amount,accountId:r.accountId,date:cycle,time:currentTime(),category:r.category||'',note:r.note||'تراکنش دوره‌ای',party:r.title,createdAt:new Date().toISOString()});r.nextDate=addMonthsAnchored(cycle,r.anchorDay||Number(cycle.slice(-2)));await persist();renderShell();toast('تراکنش این ماه فقط یک‌بار ثبت شد و موجودی حساب تغییر کرد.');}
/* Savings goals 2.4.3: explicit journal + opt-in real account transfers + charts.
   Old g.saved is retained as the legacy opening amount and is never discarded. */
function goalHistory(g){const manual=(g.movements||[]).map(m=>({id:m.id,date:m.date,amount:Number(m.amount)||0,method:'manual',note:m.note||''}));const bank=ws().transactions.filter(t=>t.goalId===g.id&&t.type==='transfer').map(t=>({id:t.id,date:t.date,amount:t.goalDirection==='withdraw'?-Number(t.amount):Number(t.receivedAmount??t.amount),method:'transfer',note:t.note||'',fromAccountId:t.fromAccountId,toAccountId:t.toAccountId}));return [...manual,...bank].sort((a,b)=>(b.date||'').localeCompare(a.date||''));}
function goalSaved(g){const opening=Number(g.saved)||0;return roundCur(opening+goalHistory(g).reduce((s,m)=>s+(Number(m.amount)||0),0),g.currency);}
function goalAccounts(g){return ws().accounts.filter(a=>a.currency===g.currency);}
function goalTimeline(g){const history=goalHistory(g).slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.id||'').localeCompare(b.id||''));const startDate=g.createdAt?.slice?.(0,10)||history[0]?.date||today();let total=roundCur(Number(g.saved)||0,g.currency);const points=[{date:startDate,value:Math.max(0,total),delta:0}];for(const h of history){total=roundCur(total+(Number(h.amount)||0),g.currency);points.push({date:h.date||startDate,value:Math.max(0,total),delta:Number(h.amount)||0});}return points;}
function goalTrendChart(g){const points=goalTimeline(g),target=Math.max(0,Number(g.target)||0),current=Math.max(0,goalSaved(g)),peak=Math.max(1,target,current,...points.map(p=>p.value));const w=320,h=118,p=12,iw=w-p*2,ih=h-p*2;const linePts=points.map((pt,i)=>{const x=p+(points.length===1?iw/2:(i/(points.length-1))*iw);const y=h-p-(pt.value/peak)*ih;return [x,y];});const path=linePts.map((q,i)=>`${i?'L':'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');const area=`M${linePts[0][0].toFixed(1)},${(h-p).toFixed(1)} `+linePts.map(q=>`L${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')+` L${linePts[linePts.length-1][0].toFixed(1)},${(h-p).toFixed(1)} Z`;const targetY=target>0?(h-p-(Math.min(target,peak)/peak)*ih):null;const grid=[0.25,0.5,0.75].map(r=>{const y=(h-p-r*ih).toFixed(1);return `<line x1="${p}" y1="${y}" x2="${w-p}" y2="${y}" class="goal-chart-grid"/>`;}).join('');const dots=linePts.map((q,i)=>`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${i===linePts.length-1?3.9:2.6}" class="goal-chart-dot ${i===linePts.length-1?'current':''}"/>`).join('');return `<div class="goal-chart-box"><div class="goal-chart-top"><b>نمودار روند پس‌انداز</b><span>${points.length-1?`${points.length-1} ثبت`:'بدون سابقه'}</span></div><svg class="goal-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="نمودار روند هدف">${grid}${targetY!==null?`<line x1="${p}" y1="${targetY.toFixed(1)}" x2="${w-p}" y2="${targetY.toFixed(1)}" class="goal-chart-target"/>`:''}<path d="${area}" class="goal-chart-area"/><path d="${path}" class="goal-chart-line"/>${dots}</svg><div class="goal-chart-meta"><span><i class="goal-swatch trend"></i>مانده فعلی</span><span>${target>0?'<i class="goal-swatch target"></i>خط هدف':'بدون مبلغ هدف'}</span></div></div>`;}
function goalsOverview(goals){const rows=goals.map(g=>{const amount=goalSaved(g),target=Math.max(0,Number(g.target)||0),percent=target>0?Math.max(0,Math.min(100,amount/target*100)):0;return {id:g.id,title:g.title,currency:g.currency,target,amount,percent,dueDate:g.dueDate||''};});const completed=rows.filter(r=>r.target>0&&r.amount>=r.target).length,upcoming=rows.filter(r=>r.target>0&&r.amount<r.target&&r.dueDate&&r.dueDate<=addDays(today(),30)).length;return `<section class="panel goal-overview-panel"><div class="split-title"><div><p class="eyebrow">نمای کلی هدف‌ها</p><h3>وضعیت کلی پس‌اندازها</h3><p class="panel-sub">با یک نگاه ببین چند هدف تکمیل شده و هر هدف چقدر تا مقصد فاصله دارد.</p></div>${icon('chart',20)}</div><div class="goal-overview-stats"><div><small>کل هدف‌ها</small><b>${rows.length}</b></div><div><small>تکمیل‌شده</small><b class="color-green">${completed}</b></div><div><small>نزدیک سررسید</small><b class="${upcoming?'color-red':''}">${upcoming}</b></div></div><div class="goal-overview-bars">${rows.sort((a,b)=>b.percent-a.percent).slice(0,8).map(r=>`<div class="goal-overview-row"><div class="goal-overview-title"><b>${esc(r.title)}</b><span>${new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:1}).format(r.percent)}٪</span></div><div class="progress-track"><div class="progress-fill" style="width:${r.percent}%"></div></div><div class="goal-overview-caption"><span>${money(r.amount,r.currency)} ${esc(CURRENCIES[r.currency]||r.currency)}</span><span>از ${money(r.target,r.currency)} ${esc(CURRENCIES[r.currency]||r.currency)}</span></div></div>`).join('')}</div></section>`;}
function goalProgressRing(percent,complete){const p=Math.max(0,Math.min(100,Number(percent)||0));const len=276.46;return `<div class="goal-ring ${complete?'goal-ring-complete':''}" role="progressbar" aria-label="درصد پیشرفت پس‌انداز" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.toFixed(1)}"><svg viewBox="0 0 112 112" aria-hidden="true"><circle class="goal-ring-track" cx="56" cy="56" r="44"/><circle class="goal-ring-value" cx="56" cy="56" r="44" style="--hy-ring-offset:${(len*(1-p/100)).toFixed(3)};stroke-dasharray:${len};stroke-dashoffset:${(len*(1-p/100)).toFixed(3)}"/></svg><div class="goal-ring-label"><b>${new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:0}).format(p)}٪</b><small>${complete?'تکمیل شد':'پیشرفت'}</small></div></div>`;}
function renderGoals(){const goals=ws().goals||[];return `${pageIntro('اهداف پس‌انداز','ثبت هدف، افزودن پس‌انداز، برداشت و نمودار روند رشد هر هدف.','هدف جدید','new-goal')}<div class="section-note">${icon('info')} ثبت دستی، فقط پیشرفت هدف را تغییر می‌دهد و روی مانده حساب بانکی اثری ندارد. برای جابه‌جایی واقعی، هنگام ثبت پس‌انداز گزینه «انتقال واقعی بین دو حساب» را انتخاب کن؛ موجودی دو حساب تغییر می‌کند اما درآمد یا هزینه محسوب نمی‌شود.</div>${goals.length?goalsOverview(goals):''}<div class="v24-cards">${goals.length?goals.map(g=>{const amount=goalSaved(g),target=Number(g.target)||0,percent=target>0?Math.max(0,Math.min(100,amount/target*100)):0,history=goalHistory(g);return `<section class="panel v24-item goal-card ${amount>=target&&target>0?'goal-achieved':''}"><div class="goal-head"><span class="pill accent">${amount>=target&&target>0?'هدف تکمیل شده':'هدف پس‌انداز'}</span><span class="muted tiny">${g.dueDate?'تاریخ هدف: '+fmtDate(g.dueDate):'بدون سررسید'}</span></div><h4>${esc(g.title)}</h4><div class="goal-balance-visual"><div><div class="v24-main-amount">${money(amount,g.currency)} <small>${esc(CURRENCIES[g.currency]||g.currency)}</small></div><div class="muted tiny">هدف: ${money(target,g.currency)} ${esc(CURRENCIES[g.currency]||g.currency)}</div></div>${goalProgressRing(percent,amount>=target&&target>0)}</div><div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent.toFixed(1)}"><div class="progress-fill" style="width:${percent}%"></div></div><div class="v24-meta"><span>${new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{maximumFractionDigits:1}).format(percent)}٪ تکمیل</span><span>${amount>=target&&target>0?'مبلغ هدف تأمین شده':money(Math.max(0,target-amount),g.currency)+' '+esc(CURRENCIES[g.currency]||g.currency)+' باقی‌مانده'}</span></div>${goalTrendChart(g)}<div class="v24-actions"><button class="btn sm primary" data-action="goal-adjust" data-kind="deposit" data-id="${esc(g.id)}">${icon('plus',14)} افزودن</button><button class="btn sm secondary" data-action="goal-adjust" data-kind="withdraw" data-id="${esc(g.id)}" ${amount<=0?'disabled':''}>${icon('minus',14)} برداشت</button><button class="btn sm ghost" data-action="edit-goal" data-id="${esc(g.id)}">ویرایش هدف</button><button class="btn sm ghost danger" data-action="delete-goal" data-id="${esc(g.id)}">حذف</button></div><details class="goal-history"><summary>تاریخچه پس‌انداز (${history.length} مورد)</summary>${Number(g.saved)>0?`<div class="v24-row"><div><b>مانده اولیه هدف</b><small>ثبت‌شده در نسخه قبلی / هنگام ایجاد</small></div><b class="color-green">+${money(g.saved,g.currency)}</b></div>`:''}${history.length?history.slice(0,80).map(h=>`<div class="v24-row"><div><b>${h.amount>=0?'افزودن پس‌انداز':'برداشت از پس‌انداز'}</b><small>${fmtDate(h.date)} · ${h.method==='transfer'?'انتقال بانکی':'ثبت دستی'}${h.note?' · '+esc(h.note):''}</small>${h.method==='transfer'?`<small>${esc(accountName(h.fromAccountId))} ← ${esc(accountName(h.toAccountId))}</small>`:''}</div><div class="goal-movement-side"><b class="${h.amount<0?'color-red':'color-green'}">${h.amount<0?'−':'+'}${money(Math.abs(h.amount),g.currency)}</b><button class="view-btn" data-action="goal-remove-move" data-id="${esc(g.id)}" data-sub="${esc(h.id)}" data-method="${h.method}">برگرداندن</button></div></div>`).join(''):'<p class="muted tiny">هنوز حرکتی ثبت نشده است.</p>'}</details></section>`;}).join(''):empty('هدفی ثبت نشده','یک هدف مالی مشخص کن؛ سپس با دکمه افزودن یا برداشت، پیشرفت آن را به‌روز کن.','new-goal','ساخت هدف')}</div>`;}
function goalModal(id){const g=(ws().goals||[]).find(x=>x.id===id);const used=!!g&&(goalSaved(g)!==0||(g.movements||[]).length>0||ws().transactions.some(t=>t.goalId===g.id));const body=`<input type="hidden" name="id" value="${esc(g?.id||'')}"/><div class="form-grid">${f('عنوان هدف','title',`<input class="field" name="title" required maxlength="80" value="${esc(g?.title||'')}" placeholder="مثلاً سرمایه خرید لپ‌تاپ"/>`,true)}${f('ارز','currency',`<select class="select" name="currency" ${used?'disabled':''}>${currencyOptions(g?.currency||ws().reportCurrency)}</select>${used?`<input type="hidden" name="currency" value="${esc(g.currency)}"/>`:''}`)}${f('مبلغ هدف','target',`<input class="field" name="target" inputmode="decimal" required value="${g?.target??''}"/>`)}${g?`<div class="form-group wide"><span class="form-label">پس‌انداز فعلی</span><strong>${money(goalSaved(g),g.currency)} ${esc(CURRENCIES[g.currency]||g.currency)}</strong><div class="form-help">برای افزودن یا برداشت مبلغ از دکمه‌های خود هدف استفاده کن. موجودی قبلی حفظ شده است.</div></div>`:f('موجودی اولیه پس‌انداز (اختیاری)','saved',`<input class="field" name="saved" inputmode="decimal" value="0"/>`,true,'این عدد فقط موجودی اولیه هدف است و از حساب بانکی کسر نمی‌شود.')}${f('تاریخ هدف (اختیاری)','dueDate',`<input class="field" name="dueDate" type="date" value="${esc(g?.dueDate||'')}"/>`)}</div>`;showModal(g?'ویرایش هدف پس‌انداز':'هدف مالی جدید',body,'goal-form');}
function goalMoveModal(id,kind){const g=(ws().goals||[]).find(x=>x.id===id);if(!g)return;const current=goalSaved(g),accounts=goalAccounts(g),hasTwo=accounts.length>=2,fromDefault=accounts[kind==='withdraw'?1:0]?.id,toDefault=accounts[kind==='withdraw'?0:1]?.id;const accountOptions=selected=>accounts.map(a=>`<option value="${esc(a.id)}" ${a.id===selected?'selected':''}>${esc(a.name)} · ${money(accountBalances().get(a.id)||0,a.currency)} ${esc(CURRENCIES[a.currency])}</option>`).join('');const body=`<input type="hidden" name="goalId" value="${esc(g.id)}"/><input type="hidden" name="kind" value="${kind}"/><div class="v24-overview"><small>${esc(g.title)} · موجودی هدف</small><strong>${money(current,g.currency)} ${esc(CURRENCIES[g.currency])}</strong></div><div class="form-grid">${f('مبلغ '+(kind==='deposit'?'افزودن':'برداشت'),'amount',`<input class="field" name="amount" inputmode="decimal" required placeholder="مبلغ را وارد کن"/>`)}${f('تاریخ','date',`<input class="field" name="date" type="date" required value="${today()}"/>`)}${f('روش ثبت','booking',`<select class="select" name="booking" id="goal-booking"><option value="manual">ثبت دستی (بدون تغییر حساب)</option>${hasTwo?'<option value="transfer">انتقال واقعی بین دو حساب</option>':''}</select>`,true,'انتقال واقعی فقط با دو حساب هم‌ارز انجام می‌شود. پس‌انداز، درآمد یا هزینه جدید نیست.')}${hasTwo?`<div class="goal-transfer-fields form-group wide" id="goal-transfer-fields" hidden><div class="form-grid">${f('حساب مبدأ','fromAccountId',`<select class="select" name="fromAccountId">${accountOptions(fromDefault)}</select>`)}${f('حساب مقصد','toAccountId',`<select class="select" name="toAccountId">${accountOptions(toDefault)}</select>`)}</div><p class="form-help">${kind==='deposit'?'پول از حساب مبدأ به حساب پس‌انداز منتقل می‌شود.':'پول از حساب پس‌انداز به حساب مقصد برمی‌گردد.'} هر دو حساب باید ارز ${esc(CURRENCIES[g.currency])} داشته باشند.</p></div>`:''}${f('توضیحات (اختیاری)','note',`<textarea class="field" name="note" maxlength="180"></textarea>`,true)}</div>`;showModal(kind==='deposit'?'افزودن به پس‌انداز':'برداشت از پس‌انداز',body,'goal-move-form',kind==='deposit'?'ثبت پس‌انداز':'ثبت برداشت');}
async function removeGoalMovement(goalId,entryId,method){const w=ws(),g=w.goals.find(x=>x.id===goalId);if(!g)return;const entry=goalHistory(g).find(x=>x.id===entryId&&x.method===method);if(!entry)return;const amountAfter=roundCur(goalSaved(g)-entry.amount,g.currency);if(amountAfter<0)throw Error('این حذف، مانده پس‌انداز را منفی می‌کند. ابتدا برداشت‌های بعدی را برگردان.');if(!ask(method==='transfer'?'انتقال واقعی حذف شود؟ اثر آن از گردش حساب مبدأ و مقصد هم برگردانده می‌شود.':'ثبت دستی پس‌انداز حذف شود؟'))return;if(method==='transfer')w.transactions=w.transactions.filter(t=>t.id!==entryId);else g.movements=(g.movements||[]).filter(m=>m.id!==entryId);await persist();renderShell();toast('ثبت پس‌انداز و اثر مالی مرتبط برگردانده شد.');}
function renderV24Insights(cur,month,s){
 const dueList=[],missing=[];
 const addDue=(date,label,amount,currency)=>{const n=fxConvert(amount,currency,cur);if(n===null)missing.push(currency);else dueList.push({date,label,amount:n});};
 for(const c of ws().checks||[])if(c.status==='pending'&&c.dueDate<=addDays(today(),45))addDue(c.dueDate,'چک '+c.number+' · '+c.party,c.amount,c.currency);
 for(const d of ws().debts){const schedule=installmentSchedule(d);if(schedule.length){for(const q of schedule)if(q.remaining>0&&q.date<=addDays(today(),45))addDue(q.date,'قسط '+q.number+' · '+d.person,q.remaining,d.currency);}else if(remaining(d)>0&&d.dueDate&&d.dueDate<=addDays(today(),45))addDue(d.dueDate,(d.direction==='receivable'?'طلب':'بدهی')+' · '+d.person,remaining(d),d.currency);}
 dueList.sort((a,b)=>a.date.localeCompare(b.date));
 let inChecks=0,outChecks=0;
 for(const c of ws().checks||[])if(c.status==='cleared'&&!c.debtId&&calendarMonthKey(c.clearedDate||c.dueDate)===month){const n=fxConvert(c.amount,c.currency,cur);if(n===null){missing.push(c.currency);continue;}if(c.direction==='incoming')inChecks+=n;else outChecks+=n;}
 const incomplete=s.incomplete||missing.length>0;
 return `${incomplete?fxHint([...s.missing,...missing]):''}<div class="columns-even spaced"><section class="panel"><div class="split-title"><h3>جزئیات تسویه‌ها و چک‌ها</h3><span class="pill">${CURRENCIES[cur]}</span></div><div class="v24-row"><span>وصول طلب</span><b class="color-green">${s.incomplete?'—':'+'+money(s.settleIn,cur)}</b></div><div class="v24-row"><span>پرداخت بدهی</span><b class="color-red">${s.incomplete?'—':'−'+money(s.settleOut,cur)}</b></div><div class="v24-row"><span>چک دریافتی پاس‌شده (مستقل)</span><b class="color-green">${missing.length?'—':'+'+money(inChecks,cur)}</b></div><div class="v24-row"><span>چک پرداختی پاس‌شده (مستقل)</span><b class="color-red">${missing.length?'—':'−'+money(outChecks,cur)}</b></div><p class="form-help">مبالغ این بخش با نرخ‌های ثبت‌شده به ارز نمایشی تبدیل شده‌اند. چک متصل به بدهی فقط در ردیف تسویه شمرده می‌شود.</p></section><section class="panel"><div class="split-title"><h3>سررسیدهای نزدیک و گذشته</h3><span class="pill">۴۵ روز آینده</span></div>${missing.length?'<p class="muted">برای نمایش ارزش مجموع سررسیدها، نرخ تبدیل همه ارزها را وارد کن.</p>':dueList.length?dueList.slice(0,9).map(q=>`<div class="v24-row"><div><b>${esc(q.label)}</b><small class="${q.date<today()?'color-red':''}">${fmtDate(q.date)} ${q.date<today()?' · گذشته':''}</small></div><b>${money(q.amount,cur)}</b></div>`).join(''):'<p class="muted">سررسید بازی در این بازه نیست.</p>'}</section></div>`;
}
function encryptedBackupModal(){const body=`<p class="section-note">فایل پشتیبان با AES-GCM و گذرواژه‌ای که انتخاب می‌کنی رمزگذاری می‌شود. بدون این گذرواژه بازیابی ممکن نیست. داده‌های داخل خود مرورگر رمزگذاری نمی‌شوند.</p><div class="form-grid">${f('گذرواژه فایل (حداقل ۱۲ کاراکتر)','password',`<input class="field" type="password" autocomplete="new-password" required minlength="12" name="password"/>`,true)}${f('تکرار گذرواژه','repeat',`<input class="field" type="password" autocomplete="new-password" required minlength="12" name="repeat"/>`,true)}</div>`;showModal('پشتیبان رمزدار',body,'encrypted-backup-form','ساخت فایل رمزدار');}
const bytesToB64=bytes=>{let out='';for(let i=0;i<bytes.length;i+=16384)out+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(out);};
const b64ToBytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function encryptionKey(password,salt,usage){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,usage);}
async function encryptedBackup(password){if(!globalThis.crypto?.subtle)throw Error('پشتیبان رمزدار فقط روی HTTPS و مرورگر سازگار قابل ساخت است.');const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await encryptionKey(password,salt,['encrypt']);const raw=new TextEncoder().encode(JSON.stringify(state.data));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,raw);const payload={format:'hesabyar-encrypted-v1',algorithm:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:210000,salt:bytesToB64(salt),iv:bytesToB64(iv),payload:bytesToB64(new Uint8Array(encrypted))};download(JSON.stringify(payload),`hesabyar-encrypted-backup-${today()}.json`,'application/json;charset=utf-8');if(ask('آیا فایل رمزدار را در دستگاه ذخیره کردی؟ فقط پس از تأیید تو تاریخ آخرین پشتیبان ثبت می‌شود.')){state.data.settings.lastBackup=new Date().toISOString();await persist();}toast('درخواست دانلود فایل رمزدار انجام شد. از ذخیره و نگهداری امن آن مطمئن شو.');}
async function decryptBackup(payload,password){if(!globalThis.crypto?.subtle)throw Error('مرورگر از رمزگشایی پشتیبانی نمی‌کند.');try{if(payload.algorithm!=='AES-256-GCM'||payload.kdf!=='PBKDF2-SHA256'||payload.iterations!==210000)throw Error('فرمت رمزگذاری نامعتبر است.');const key=await encryptionKey(password,b64ToBytes(payload.salt),['decrypt']);const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64ToBytes(payload.iv)},key,b64ToBytes(payload.payload));return JSON.parse(new TextDecoder().decode(raw));}catch(e){throw Error('گذرواژه اشتباه است یا فایل آسیب دیده است.');}}


// Reminders are device-local. Browser alerts are best-effort while the application is open.
const REMINDER_CHOICES=[1,3,7,14,30];
const CUSTOM_REMINDER_LEADS=[0,1,3,7,14,30];
const CUSTOM_REMINDER_REPEAT=['once','daily','weekly','monthly'];
const reminderRepeatLabel={once:'بدون تکرار',daily:'روزانه',weekly:'هفتگی',monthly:'ماهانه'};
function customReminderKey(id,scope=state.workspace){return scope+':custom:'+id;}
function customReminderRecords(workspace=ws()){return (workspace.customReminders||[]).filter(r=>r&&typeof r==='object'&&typeof r.id==='string'&&isISODate(r.dueDate));}
function reminderItems(workspace=ws(),scope=state.workspace){
 const days=REMINDER_CHOICES.includes(Number(state.data?.settings?.reminderDays))?Number(state.data.settings.reminderDays):7;
 const max=addDays(today(),days),all=[];
 for(const c of workspace.checks||[]){if(c.status!=='pending'||!isISODate(c.dueDate)||c.dueDate>max)continue;
  all.push({key:scope+':check:'+c.id,type:'check',date:c.dueDate,id:c.id,label:'چک '+c.number+' · '+c.party,amount:c.amount,currency:c.currency,extra:c.direction==='incoming'?'دریافتی':'پرداختی'});
 }
 for(const d of workspace.debts||[]){if(remaining(d)<=0)continue;const schedule=installmentSchedule(d);
  if(schedule.length){for(const q of schedule){if(q.remaining<=0||!isISODate(q.date)||q.date>max)continue;all.push({key:scope+':installment:'+d.id+':'+q.number,type:'installment',date:q.date,id:d.id,label:'قسط '+q.number+' · '+d.person,amount:q.remaining,currency:d.currency,extra:d.direction==='payable'?'پرداختنی':'دریافتنی'});}}
  else if(d.dueDate&&isISODate(d.dueDate)&&d.dueDate<=max){all.push({key:scope+':debt:'+d.id,type:'debt',date:d.dueDate,id:d.id,label:(d.direction==='payable'?'بدهی':'طلب')+' · '+d.person,amount:remaining(d),currency:d.currency,extra:d.direction==='payable'?'پرداختنی':'دریافتنی'});}
 }
 for(const r of customReminderRecords(workspace)){
  if(r.completed)continue;
  const lead=CUSTOM_REMINDER_LEADS.includes(Number(r.remindBefore))?Number(r.remindBefore):0;
  if(r.dueDate>addDays(today(),lead))continue;
  all.push({key:customReminderKey(r.id,scope),type:'custom',date:r.dueDate,id:r.id,label:r.title,time:r.time||'',extra:'دلخواه'});
 }
 return all.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')||String(a.label).localeCompare(String(b.label)));
}
function liveReminders(){const all=reminderItems();return state.reminderAll?all:all.filter(r=>state.data.settings.reminderSnoozed?.[r.key]!==today());}
function reminderBadge(){return liveReminders().length;}
function reminderTimeLabel(t){return /^([01]\d|2[0-3]):[0-5]\d$/.test(t||'')?' · '+t:'';}
function reminderModal(id){
 const r=customReminderRecords().find(x=>x.id===id),repeat=r?.repeat||'once',lead=String(r?.remindBefore??1);
 const body=`<input type="hidden" name="id" value="${esc(r?.id||'')}"/><div class="form-grid">
 ${f(gt('عنوان یادآور','Reminder title'),'title',`<input class="field" name="title" maxlength="100" required value="${esc(r?.title||'')}" placeholder="${gt('مثلاً تمدید بیمه یا جلسه مهم','E.g. insurance renewal or meeting')}"/>`,true)}
 ${f(gt('تاریخ یادآور','Reminder date'),'dueDate',`<input class="field" type="date" name="dueDate" required value="${esc(r?.dueDate||today())}"/>`)}
 ${f(gt('ساعت (اختیاری)','Time (optional)'),'time',`<input class="field" type="time" name="time" value="${esc(r?.time||'')}"/>`)}
 ${f(gt('تکرار یادآور','Repeat'),'repeat',`<select class="select" name="repeat">${CUSTOM_REMINDER_REPEAT.map(x=>`<option value="${x}" ${repeat===x?'selected':''}>${gt(reminderRepeatLabel[x],({once:'No repeat',daily:'Daily',weekly:'Weekly',monthly:'Monthly'})[x])}</option>`).join('')}</select>`)}
 ${f(gt('چند روز قبل هشدار بده؟','Notify in advance'),'remindBefore',`<select class="select" name="remindBefore">${CUSTOM_REMINDER_LEADS.map(d=>`<option value="${d}" ${lead===String(d)?'selected':''}>${d?gt(d+' روز قبل',d+' days before'):gt('روز موعد','On due date')}</option>`).join('')}</select>`)}
 ${f(gt('توضیحات (اختیاری)','Notes (optional)'),'note',`<textarea class="field" name="note" maxlength="500" rows="3" placeholder="${gt('جزئیات دلخواه این یادآور','Optional details')}" >${esc(r?.note||'')}</textarea>`,true)}
 </div><p class="form-help">${gt('این یادآور فقط برای اطلاع‌رسانی است و هیچ تغییری در موجودی حساب‌ها ایجاد نمی‌کند. اعلان مرورگر فقط در زمان باز بودن برنامه قابل‌ارائه است.','This reminder does not change account balances. Browser notifications are available only while the app is open.')}</p>`;
 showModal(r?gt('ویرایش یادآور','Edit reminder'):gt('یادآور دلخواه جدید','New custom reminder'),body,'custom-reminder-form',gt('ذخیره یادآور','Save reminder'));
}
function nextCustomReminderDate(r){
 const current=r.dueDate,anchor=Number(r.anchorDay)||Number(current.slice(-2));
 if(r.repeat==='daily'||r.repeat==='weekly'){
  const step=r.repeat==='daily'?1:7;
  const diff=Math.floor((Date.parse(today()+'T00:00:00Z')-Date.parse(current+'T00:00:00Z'))/86400000);
  return addDays(current,step*Math.max(1,Math.floor(diff/step)+1));
 }
 if(r.repeat==='monthly'){
  // Keep the calendar chosen when this reminder was created, even if display settings later change.
  const id=CALENDAR_IDS.includes(r.repeatCalendar)?r.repeatCalendar:'gregorian';
  const part=calendarParts(current,id);if(!part)return addMonthsAnchored(current,anchor);
  let year=part.year,month=part.month,guard=0;
  while(guard++<1200){
   month++;if(month>12){month=1;year++;}
   const length=calendarMonthLength(year,month,id);
   const next=length?calendarToISO(year,month,Math.min(Number(r.anchorDay)||part.day,length),id):'';
   if(next&&next>today())return next;
  }
  return addMonthsAnchored(current,anchor);
 }
 return '';
}
async function completeCustomReminder(id){
 const r=customReminderRecords().find(x=>x.id===id);if(!r||r.completed)return;
 const completedAt=new Date().toISOString();
 if(r.repeat&&r.repeat!=='once'){
  r.lastCompletedAt=completedAt;r.dueDate=nextCustomReminderDate(r);
 }else {r.completed=true;r.completedAt=completedAt;}
 delete state.data.settings.reminderSnoozed?.[customReminderKey(id)];
 await persist();renderShell();toast(r.completed?gt('یادآور تکمیل شد.','Reminder completed.'):gt('انجام شد؛ موعد بعدی تنظیم شد.','Done; next occurrence scheduled.'));
}
async function reactivateCustomReminder(id){const r=customReminderRecords().find(x=>x.id===id);if(!r||!r.completed)return;r.completed=false;delete r.completedAt;await persist();renderShell();toast(gt('یادآور دوباره فعال شد.','Reminder reactivated.'));}
async function removeCustomReminder(id){const w=ws(),r=customReminderRecords().find(x=>x.id===id);if(!r)return;if(!ask(gt('یادآور «'+r.title+'» حذف شود؟','Delete reminder "'+r.title+'"?')))return;w.customReminders=w.customReminders.filter(x=>x.id!==id);delete state.data.settings.reminderSnoozed?.[customReminderKey(id)];await persist();renderShell();toast(gt('یادآور حذف شد.','Reminder deleted.'));}
function renderReminders(){
 const auto=reminderItems().filter(r=>r.type!=='custom'),active=customReminderRecords().filter(r=>!r.completed).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||(a.time||'').localeCompare(b.time||'')),completed=customReminderRecords().filter(r=>r.completed).sort((a,b)=>(b.completedAt||'').localeCompare(a.completedAt||''));
 const all=reminderItems(),due=all.filter(r=>r.date<=today()).length,near=all.filter(r=>r.date>today()).length;
 return `<div class="section-heading"><div><p class="eyebrow">QABILE REMINDER CENTER</p><h3>${gt('مرکز یادآورها','Reminder center')}</h3><p>${gt('یادآورهای دلخواه شما، چک‌ها، اقساط و تعهدات مالی در یک صفحه.','Custom reminders, checks, installments and financial obligations in one place.')}</p></div><button class="btn primary" data-action="new-custom-reminder">${icon('plus',17)} ${gt('یادآور جدید','New reminder')}</button></div>
 <div class="section-note">${icon('info',18)} ${gt('یادآورها روی همین دستگاه ذخیره می‌شوند. اعلان مرورگر فقط با مجوز و هنگام باز بودن حساب‌یار ممکن است؛ در زمان بسته بودن برنامه اعلان خودکار تضمین نمی‌شود.','Reminders are stored on this device. Browser notifications require permission and the app to be open.')}</div>
 <div class="v24-summary"><div><small>${gt('یادآورهای دلخواه فعال','Active custom reminders')}</small><b>${active.length}</b></div><div><small>${gt('موارد دارای هشدار','Due alerts')}</small><b class="${due?'color-red':''}">${due}</b></div><div><small>${gt('هشدارهای پیش رو','Upcoming alerts')}</small><b>${near}</b></div></div>
 <section class="reminder-personal-section"><div class="reminder-section-heading"><div><h3>${gt('یادآورهای دلخواه من','My custom reminders')}</h3><p>${gt('موعدها، کارها و رویدادهای شخصی یا کاری را خودت ثبت کن.','Add your own events, tasks and important dates.')}</p></div><button class="btn secondary" data-action="reminder-show-completed">${state.reminderShowCompleted?gt('پنهان کردن تکمیل‌شده‌ها','Hide completed'):gt('تکمیل‌شده‌ها','Completed')} (${completed.length})</button></div>
 <div class="reminder-custom-grid">${active.length?active.map(r=>{const snoozed=state.data.settings.reminderSnoozed?.[customReminderKey(r.id)]===today(),overdue=r.dueDate<today(),dueToday=r.dueDate===today(),lead=CUSTOM_REMINDER_LEADS.includes(Number(r.remindBefore))?Number(r.remindBefore):0,alertActive=r.dueDate<=addDays(today(),lead);return `<article class="panel reminder-custom-card ${overdue?'reminder-custom-overdue':''}"><div class="reminder-custom-head"><span class="pill ${overdue?'due-over':'accent'}">${overdue?gt('عقب‌افتاده','Overdue'):dueToday?gt('امروز','Today'):gt('برنامه‌ریزی‌شده','Scheduled')}</span><span class="reminder-custom-date">${fmtDate(r.dueDate)}${reminderTimeLabel(r.time)}</span></div><h4>${esc(r.title)}</h4>${r.note?`<p class="reminder-custom-note">${esc(r.note)}</p>`:''}<div class="reminder-custom-foot"><span>${gt('تکرار: ','Repeat: ')}${gt(reminderRepeatLabel[r.repeat]||'بدون تکرار',({once:'No repeat',daily:'Daily',weekly:'Weekly',monthly:'Monthly'})[r.repeat]||'No repeat')}</span><span>${lead?gt(lead+' روز قبل',lead+' days in advance'):gt('روز موعد','On due date')}${alertActive&&snoozed?' · '+gt('تا فردا پنهان','Snoozed until tomorrow'):''}</span></div><div class="v24-actions"><button class="btn sm primary" data-action="reminder-complete-custom" data-id="${esc(r.id)}">${icon('check',14)} ${gt('انجام شد','Done')}</button><button class="btn sm secondary" data-action="edit-custom-reminder" data-id="${esc(r.id)}">${gt('ویرایش','Edit')}</button><button class="btn sm ghost" data-action="reminder-snooze" data-key="${esc(customReminderKey(r.id))}">${gt('یادآوری فردا','Remind tomorrow')}</button><button class="btn sm ghost danger" data-action="remove-custom-reminder" data-id="${esc(r.id)}">${gt('حذف','Delete')}</button></div></article>`;}).join(''):`<div class="reminder-custom-empty">${icon('calendar',30)}<b>${gt('هنوز یادآور دلخواه نداری.','No custom reminders yet.')}</b><p>${gt('برای ثبت اولین یادآور، روی «یادآور جدید» بزن.','Tap New reminder to add your first one.')}</p><button class="btn primary" data-action="new-custom-reminder">${icon('plus',16)} ${gt('ساخت یادآور','Create reminder')}</button></div>`}</div>
 ${state.reminderShowCompleted?`<div class="reminder-completed-list"><h4>${gt('یادآورهای تکمیل‌شده','Completed reminders')}</h4>${completed.length?completed.map(r=>`<div class="reminder-completed-row"><div><strong>${esc(r.title)}</strong><small>${fmtDate(r.dueDate)}</small></div><div class="v24-actions"><button class="btn sm secondary" data-action="reminder-reactivate-custom" data-id="${esc(r.id)}">${gt('فعال‌سازی مجدد','Reactivate')}</button><button class="btn sm ghost danger" data-action="remove-custom-reminder" data-id="${esc(r.id)}">${gt('حذف','Delete')}</button></div></div>`).join(''):`<p class="muted tiny">${gt('هنوز مورد تکمیل‌شده‌ای ثبت نشده.','No completed reminders yet.')}</p>`}</div>`:''}</section>
 <section class="reminder-financial-section"><div class="reminder-section-heading"><div><h3>${gt('هشدارهای مالی خودکار','Automatic financial alerts')}</h3><p>${gt('چک‌های باز، اقساط و طلب/بدهی‌های سررسیددار به‌صورت خودکار نمایش داده می‌شوند.','Checks, installments and due debts appear automatically.')}</p></div><div class="reminder-actions"><button class="btn secondary" data-action="reminder-toggle-all">${state.reminderAll?gt('پنهان کردن موارد تعویق‌خورده','Hide snoozed alerts'):gt('نمایش موارد تعویق‌خورده','Show snoozed alerts')}</button><button class="btn secondary" data-action="nav" data-page="settings">${gt('تنظیم فاصله هشدار','Alert settings')}</button></div></div>
 <div class="v24-cards">${(state.reminderAll?auto:auto.filter(r=>state.data.settings.reminderSnoozed?.[r.key]!==today())).length?(state.reminderAll?auto:auto.filter(r=>state.data.settings.reminderSnoozed?.[r.key]!==today())).map(r=>`<article class="panel v24-item reminder-item"><div class="flex-between"><span class="pill ${r.date<today()?'due-over':''}">${r.date<today()?gt('عقب‌افتاده','Overdue'):r.date===today()?gt('امروز','Today'):gt('نزدیک','Upcoming')}</span><span class="muted tiny">${r.type==='check'?gt('چک','Check'):r.type==='installment'?gt('قسط','Installment'):gt('بدهی/طلب','Debt/Receivable')} · ${esc(r.extra)}</span></div><h4>${esc(r.label)}</h4><div class="v24-main-amount">${amountLabel(r.amount,r.currency)}</div><p class="muted">${gt('سررسید: ','Due: ')}${fmtDate(r.date)}</p><div class="v24-actions"><button class="btn sm primary" data-action="reminder-open" data-type="${r.type}" data-id="${esc(r.id)}">${r.type==='check'?gt('مشاهده چک','View check'):gt('مشاهده بدهی / اقساط','View debt / installments')}</button><button class="btn sm secondary" data-action="reminder-snooze" data-key="${esc(r.key)}">${gt('یادآوری فردا','Remind tomorrow')}</button></div></article>`).join(''):`<div class="reminder-custom-empty"><b>${gt('هشدار مالی فعالی در این بازه نیست.','No financial alerts in this window.')}</b></div>`}</div></section>`;
}
async function browserReminder(){
 if(state.locked||!state.data?.settings?.browserReminders||typeof Notification==='undefined'||Notification.permission!=='granted')return;
 const due=reminderItems().filter(x=>state.data.settings.reminderSnoozed?.[x.key]!==today()&&(x.type!=='custom'||!x.time||x.date!==today()||x.time<=currentTime()));
 if(!due.length)return;
 const key=today()+':'+state.workspace+':'+due.map(r=>r.key).sort().join('|');
 if(state.data.settings.lastBrowserReminder===key)return;
 try{new Notification('حساب‌یار | یادآورها',{body:`${due.length} یادآور دلخواه یا تعهد مالی نیازمند بررسی است.`,tag:'hesabyar-finance-due'});
 state.data.settings.lastBrowserReminder=key;await persist();}catch(e){console.warn('Browser reminder unavailable',e);}
}
async function enableBrowserReminders(){if(typeof Notification==='undefined'||!globalThis.isSecureContext)throw Error('اعلان مرورگر فقط روی HTTPS و مرورگر سازگار پشتیبانی می‌شود.');
 const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('مجوز اعلان داده نشد؛ یادآورهای داخل برنامه همچنان فعال هستند.');state.data.settings.browserReminders=true;await persist();await browserReminder();renderShell();toast('اعلان مرورگر هنگام باز بودن برنامه فعال شد.');}

// Optional local UI lock: PIN is PBKDF2-verified, but the IndexedDB data itself is NOT encrypted.
const PIN_ITERATIONS=230000;
async function pinHash(pin,salt,iterations=PIN_ITERATIONS){if(!crypto?.subtle)throw Error('قفل PIN در این مرورگر یا اتصال قابل استفاده نیست.');
 const imported=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations,hash:'SHA-256'},imported,256));}
async function makePinRecord(pin){if(!/^\d{6,12}$/.test(pin))throw Error('PIN باید شامل ۶ تا ۱۲ رقم انگلیسی باشد.');const salt=crypto.getRandomValues(new Uint8Array(16));const hash=await pinHash(pin,salt);return {version:1,salt:bytesToB64(salt),hash:bytesToB64(hash),iterations:PIN_ITERATIONS};}
async function verifyPin(pin){const cfg=state.data?.settings?.pinLock;if(!cfg||!/^\d{6,12}$/.test(pin))return false;
 try{if(cfg.version!==1||!Number.isInteger(cfg.iterations)||cfg.iterations<100000||cfg.iterations>500000)return false;
 const got=await pinHash(pin,b64ToBytes(cfg.salt),cfg.iterations),wanted=b64ToBytes(cfg.hash);let diff=got.length^wanted.length;for(let i=0;i<got.length;i++)diff|=got[i]^(wanted[i]||0);return diff===0;}catch(e){return false;}}
function pinModal(mode='set'){const has=!!state.data.settings.pinLock;
 const body=`<div class="section-note">${icon('shield',18)} این قفل دسترسی معمول به صفحه برنامه را محدود می‌کند؛ داده‌های داخل مرورگر را رمزگذاری نمی‌کند. PIN را فراموش نکن و حتماً پشتیبان رمزدار تهیه کن.</div><div class="form-grid">
 ${has?f('PIN فعلی','oldPin',`<input class="field" name="oldPin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required/>`,true):''}
 ${mode!=='disable'?f('PIN جدید (۶ تا ۱۲ رقم)','pin',`<input class="field" name="pin" type="password" inputmode="numeric" autocomplete="new-password" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required/>`,true)+f('تکرار PIN','repeatPin',`<input class="field" name="repeatPin" type="password" inputmode="numeric" autocomplete="new-password" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required/>`,true):''}
 </div>`;
 showModal(mode==='disable'?'غیرفعال‌کردن قفل PIN':has?'تغییر PIN برنامه':'فعال‌سازی قفل PIN',body,mode==='disable'?'pin-disable-form':'pin-set-form',mode==='disable'?'غیرفعال‌سازی قفل':'ذخیره PIN');}
function pinLockScreen(message=''){const root=document.getElementById('pin-lock-root');if(!root)return;document.body.classList.add('hy-pin-locked');
 root.innerHTML=`<div class="pin-lock-overlay"><div class="pin-lock-card" role="dialog" aria-modal="true" aria-labelledby="pin-lock-heading"><span class="pin-lock-icon">${icon('lock',34)}</span><span class="eyebrow">HESABYAR / PRIVACY LOCK</span><h2 id="pin-lock-heading">${gt('حساب‌یار قفل است','Hesabyar is locked')}</h2><p>${gt('برای مشاهده اطلاعات مالی PIN شخصی خودت را وارد کن.','Enter your PIN to view your finances.')}</p><form id="pin-unlock-form"><label class="form-group"><span class="form-label">${gt('PIN برنامه','App PIN')}</span><input class="field pin-unlock-input" name="pin" type="password" inputmode="numeric" autocomplete="off" pattern="[0-9]{6,12}" minlength="6" maxlength="12" required/></label><p class="pin-lock-error" role="status">${esc(message)}</p><button class="btn primary pin-unlock-btn" type="submit">${icon('check',17)} ${gt('باز کردن حساب‌یار','Unlock Hesabyar')}</button></form><p class="pin-lock-note">${gt('این قفل رابط کاربری است، نه رمزگذاری داده‌ها. اگر PIN را فراموش کنی، بدون پشتیبان ممکن است اطلاعاتت از دست برود.','This PIN locks the interface but does not encrypt your data. Losing the PIN without a backup may mean losing access to your records.')}</p></div></div>`;
 root.querySelector('input[name=pin]')?.focus({preventScroll:true});
}
function engagePinLock(){if(!state.data?.settings?.pinLock||state.locked)return;state.locked=true;pinLockScreen();}
async function unlockPinFromForm(form){if(Date.now()<state.pinBlockedUntil){pinLockScreen('ورود موقتاً محدود شده است؛ کمی بعد دوباره تلاش کن.');return;}
 const pin=value(form,'pin'),ok=await verifyPin(pin);if(!ok){state.pinAttempts++;
 if(state.pinAttempts>=5){state.pinBlockedUntil=Date.now()+Math.min(300000,30000*Math.pow(2,Math.floor((state.pinAttempts-5)/5)));}
 pinLockScreen(state.pinBlockedUntil>Date.now()?'تلاش‌های ناموفق زیاد است. ورود موقتاً محدود شد.':'PIN اشتباه است. دوباره تلاش کن.');return;}
 state.pinAttempts=0;state.pinBlockedUntil=0;state.locked=false;document.body.classList.remove('hy-pin-locked');document.getElementById('pin-lock-root').innerHTML='';if(migrationBackupPending)openMigrationBackup();
 browserReminder().catch(()=>{});
 if(fxMode()==='auto')refreshFxRates({silent:true}).catch(()=>{});refreshGoldRates({silent:true}).catch(()=>{});
}

/* Qabile 6.6 Update Center: network-only version probe; no ledger writes. */
function q66CompareVersion(a,b){
 const pa=String(a||'').split('.').map(Number),pb=String(b||'').split('.').map(Number);
 if(!/^\d+\.\d+(?:\.\d+)?$/.test(String(a))||!/^\d+\.\d+(?:\.\d+)?$/.test(String(b)))return 0;
 for(let i=0;i<3;i++){const delta=(pa[i]||0)-(pb[i]||0);if(delta)return Math.sign(delta)}
 return 0;
}
function q66SetUpdateStatus(message,{busy=false,available=false,error=false}={}){
 appUpdateState.message=message;appUpdateState.status=busy?'checking':error?'error':available?'available':'checked';
 const label=document.getElementById('q66-update-status');if(label){label.textContent=message;label.dataset.status=appUpdateState.status}
 const latest=document.getElementById('q66-update-latest');if(latest)latest.textContent=appUpdateState.latest||'—';
 const apply=document.getElementById('q66-update-apply');if(apply)apply.hidden=!available||busy;
 const check=document.querySelector('[data-action="check-app-update"]');if(check)check.disabled=busy;
}
async function q66CheckUpdate(){
 if(appUpdateState.status==='checking')return;
 q66SetUpdateStatus(gt('در حال بررسی نسخه منتشرشده…','Checking the published version…'),{busy:true});
 try{
  const url=new URL('version.json',location.href);url.searchParams.set('check',String(Date.now()));
  const response=await fetch(url.href,{cache:'no-store',headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.json();const latest=String(data?.version||'');
  if(!/^\d+\.\d+(?:\.\d+)?$/.test(latest))throw Error('Invalid release manifest');
  appUpdateState.latest=latest;appUpdateState.checkedAt=Date.now();
  if(q66CompareVersion(latest,APP_VERSION)>0){q66SetUpdateStatus(gt('نسخه '+latest+' آماده دریافت است. قبل از نصب، پشتیبان رمزدار بگیر.','Version '+latest+' is available. Back up your ledger before installing.'),{available:true});}
  else q66SetUpdateStatus(gt('برنامه به‌روز است؛ نسخه '+APP_VERSION+' نصب است.','Up to date — version '+APP_VERSION+' is installed.'));
 }catch(err){appUpdateState.latest=null;q66SetUpdateStatus(gt('بررسی نسخه انجام نشد. اتصال اینترنت را بررسی کن و دوباره تلاش کن.','Could not check for updates. Check your connection and retry.'),{error:true});}
}
async function q66ApplyUpdate(){
 if(appUpdateState.status==='checking')return;
 if(!appUpdateState.latest||q66CompareVersion(appUpdateState.latest,APP_VERSION)<=0){await q66CheckUpdate();return;}
 if(!navigator.onLine){q66SetUpdateStatus(gt('برای نصب به اینترنت نیاز است.','Internet is required for installation.'),{error:true});return;}
 q66SetUpdateStatus(gt('در حال دریافت فایل‌های برنامه…','Downloading app files…'),{busy:true});
 try{
  if('serviceWorker'in navigator){
    const reg=(await navigator.serviceWorker.getRegistration('./'))||await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    // The activation event below is the preferred reload signal on installed PWAs.
    let changed=false;
    const changedPromise=new Promise(resolve=>{
      const onChange=()=>{changed=true;resolve(true)};
      navigator.serviceWorker.addEventListener('controllerchange',onChange,{once:true});
      setTimeout(()=>resolve(false),5000);
    });
    await reg.update();
    if(reg.waiting)reg.waiting.postMessage({type:'SKIP_WAITING'});
    await changedPromise;
  }
  // Network-first service worker revalidates the HTML and JS on reload.
  location.reload();
 }catch(err){q66SetUpdateStatus(gt('آپدیت کامل نشد. نسخه فعلی و اطلاعاتت حفظ شد؛ دوباره تلاش کن.','Update was not completed. Your current app and data remain unchanged; please retry.'),{error:true});}
}
function renderSettings(){const cats=ws().categories;const backupAge=state.data.settings.lastBackup?Math.floor((Date.now()-Date.parse(state.data.settings.lastBackup))/864e5):999;return `${backupAge>7?`<div class="section-note v24-attention">${icon('shield',18)} بیش از یک هفته از آخرین پشتیبان گذشته است؛ بهتر است نسخه رمزدار تازه بگیری.</div>`:''}<div class="section-heading"><div><p class="eyebrow">کنترل و شخصی‌سازی</p><h3>تنظیمات برنامه</h3><p>نمایش، خروجی و دسته‌بندی‌های مالی خود را مدیریت کن.</p></div></div>
 <section class="panel spaced qb-s-settings"><div class="split-title"><div><p class="eyebrow">QABILE / BANK INTELLIGENCE</p><h3>پیامک‌های بانکی</h3><p>صندوق امن پردازش پیامک، شناسایی تکراری‌ها و تأیید دستی قبل از ثبت در دفتر.</p></div><button class="btn primary" data-action="nav" data-page="bank">بازکردن صندوق بانکی</button></div><p class="muted">اتصال یک‌باره و ذخیره‌شده روی همین دستگاه؛ برای دریافت در زمان بسته‌بودن برنامه، درگاه امن و تنظیم Android/Shortcuts لازم است.</p></section>
 <section class="panel spaced q70-settings-connect"><div><p class="eyebrow">QABILE / BANK QUICK CONNECT</p><h3>اتصال هوشمند پیامک بانکی</h3><p class="muted">بدون تنظیمات پیچیده، راه‌انداز گوشی را باز کن؛ پیام‌ها پس از رسیدن در صف تأیید قرار می‌گیرند.</p></div><div class="q70-settings-actions"><span class="q69-state ${bankBridgeConnection.url?'ok':''}">${bankBridgeConnection.url?'درگاه ذخیره شده':'دریافت خودکار فعال نیست'}</span><button class="btn primary" type="button" data-action="bank-quick-start">${icon('bank',17)} شروع اتصال</button><button class="btn secondary" type="button" data-action="nav" data-page="bank">صندوق پیامک</button></div></section>
 <section class="panel spaced q66-update-panel" aria-labelledby="q66-update-title"><div class="split-title"><div><p class="eyebrow">QABILE / RELEASE CONTROL</p><h3 id="q66-update-title">${gt('به‌روزرسانی برنامه','App updates')}</h3><p class="panel-sub">${gt('نسخه تازه را بررسی کن و بدون تغییر دفترهای مالی، فایل‌های برنامه را نوسازی کن.','Check for a newer release and refresh the app files without changing your ledger.')}</p></div><span class="q66-update-glyph" aria-hidden="true">${icon('refresh',23)}</span></div><div class="q66-update-versions"><div><small>${gt('نسخه نصب‌شده','Installed version')}</small><strong dir="ltr">${APP_VERSION}</strong></div><div><small>${gt('آخرین نسخه منتشرشده','Latest published version')}</small><strong id="q66-update-latest" dir="ltr">${appUpdateState.latest?esc(appUpdateState.latest):'—'}</strong></div></div><div id="q66-update-status" class="q66-update-status" role="status" aria-live="polite">${esc(appUpdateState.message||gt('برای بررسی نسخه تازه به اینترنت متصل باش و «بررسی آپدیت» را بزن.','Connect to the internet and choose Check for updates.'))}</div><div class="settings-actions q66-update-actions"><button class="btn primary" type="button" data-action="check-app-update">${icon('refresh',17)} ${gt('بررسی به‌روزرسانی','Check for updates')}</button><button class="btn secondary" id="q66-update-apply" type="button" data-action="apply-app-update" ${appUpdateState.latest&&q66CompareVersion(appUpdateState.latest,APP_VERSION)>0?'':'hidden'}>${icon('download',17)} ${gt('دریافت و نصب نسخه جدید','Install available update')}</button></div><p class="setting-caption">${gt('اطلاعات مالی در مرورگر همین دستگاه نگهداری می‌شود؛ پیش از هر آپدیت از تنظیمات، پشتیبان رمزدار بگیر. اگر آفلاین باشی، بررسی نسخه ممکن نیست.','Your financial data is stored in this browser. Create an encrypted backup first; checking for updates requires internet access.')}</p></section>
 <section class="panel spaced security-panel"><div class="split-title"><div><p class="eyebrow">حریم خصوصی</p><h3>قفل PIN برنامه</h3><p class="panel-sub">قفل اختیاری برای جلوگیری از دسترسی معمول به محیط حساب‌یار</p></div>${icon('lock',23)}</div><div class="settings-actions">${state.data.settings.pinLock?`<button class="btn primary" data-action="pin-lock">${icon('lock',16)} قفل‌کردن الان</button><button class="btn secondary" data-action="pin-setup">تغییر PIN</button><button class="btn secondary" data-action="pin-disable">غیرفعال‌کردن قفل</button>`:`<button class="btn primary" data-action="pin-setup">${icon('lock',16)} فعال‌سازی قفل PIN</button>`}</div><p class="setting-caption">PIN شامل ۶ تا ۱۲ رقم است. این قابلیت رمزگذاری داده‌های موجود در IndexedDB نیست؛ برای حفاظت از فایل پشتیبان از گزینه پشتیبان رمزدار استفاده کن.</p></section>
 <section class="panel spaced security-panel"><div class="split-title"><div><p class="eyebrow">اطلاع‌رسانی</p><h3>مرکز یادآورها</h3><p class="panel-sub">هشدار چک‌ها، اقساط و یادآورهای دلخواه داخل برنامه</p></div>${icon('bell',23)}</div><div class="setting-row"><div><b>از چند روز قبل یادآوری شود؟</b><p>موارد سررسیدگذشته همیشه نمایش داده می‌شوند.</p></div><select class="select" data-action-change="reminder-days">${REMINDER_CHOICES.map(d=>`<option value="${d}" ${Number(state.data.settings.reminderDays||7)===d?'selected':''}>${d} روز</option>`).join('')}</select></div><div class="settings-actions"><button class="btn secondary" data-action="nav" data-page="reminders">${icon('bell',16)} مشاهده یادآورها</button>${state.data.settings.browserReminders?`<button class="btn secondary" data-action="reminder-browser-disable">غیرفعال‌کردن اعلان مرورگر</button>`:`<button class="btn secondary" data-action="reminder-browser-enable">درخواست مجوز اعلان مرورگر</button>`}</div><p class="setting-caption">اعلان مرورگر تنها زمانی ممکن است که برنامه باز باشد؛ این برنامه سرویس اعلان پس‌زمینه ندارد.</p></section>
 <section class="panel spaced hy-calendar-settings" aria-label="${gt('تنظیمات تقویم','Calendar preferences')}"><div class="split-title"><div><p class="eyebrow">${gt('تاریخ و تقویم','DATES & CALENDAR')}</p><h3>${gt('نوع تقویم برنامه','App calendar')}</h3><p class="panel-sub">${gt('انتخاب شما در حساب‌ها، تراکنش‌ها، چک‌ها، اقساط، گزارش‌ها و فرم‌ها اعمال می‌شود.','Your choice applies to accounts, transactions, checks, installments, reports and date fields.')}</p></div>${icon('calendar',23)}</div><div class="hy-calendar-options" role="group" aria-label="${gt('انتخاب نوع تقویم','Choose calendar')}">${[['persian',gt('شمسی','Solar Hijri')],['gregorian',gt('میلادی','Gregorian')],['islamic',gt('قمری','Hijri')]].map(([id,label])=>`<button type="button" class="hy-calendar-option ${selectedCalendar()===id?'is-selected':''}" data-action="choose-calendar" data-calendar="${id}" aria-pressed="${selectedCalendar()===id}"><strong>${label}</strong><small>${formatCalendarDate(today(),id)}</small>${selectedCalendar()===id?icon('check',17):''}</button>`).join('')}</div><p class="setting-caption">${gt('تمام تاریخ‌های قبلی محفوظ می‌مانند. تاریخ قمری بر پایه تقویم محاسباتی ام‌القری است و ممکن است با رؤیت محلی هلال یک روز اختلاف داشته باشد.','Existing dates remain unchanged. Hijri dates use the computed Umm al-Qura calendar and may differ from local moon sightings by one day.')}</p></section>
<section class="panel spaced hy-visual-settings" aria-label="تنظیمات جلوه‌های ویژه"><div class="split-title"><div><p class="eyebrow">${gt('تجربه بصری','VISUAL EXPERIENCE')}</p><h3>${gt('جلوه‌های ویژه حساب‌یار','Hesabyar visual effects')}</h3><p class="panel-sub">${gt('حرکت‌ها و نورپردازی ظریف؛ بدون تغییر محاسبات یا اطلاعات مالی','Subtle motion and lighting without changing financial data or calculations')}</p></div>${icon('theme',23)}</div><div class="hy-fx-selector" role="group" aria-label="${gt('میزان جلوه‌های ویژه','Visual effects intensity')}">${[['full',gt('کامل','Full'),gt('جلوه‌های نرم و کامل','Enhanced motion and glow')],['subtle',gt('ملایم','Subtle'),gt('حرکت‌های کوتاه و سبک','Quick, refined motion')],['off',gt('خاموش','Off'),gt('بدون انیمیشن اضافی','No additional animation')]].map(([id,label,info])=>`<button class="hy-fx-choice ${requestedFx()===id?'selected':''}" data-action="choose-visual-effects" data-effects="${id}" aria-pressed="${requestedFx()===id}"><strong>${label}</strong><small>${info}</small>${requestedFx()===id?icon('check',17):''}</button>`).join('')}</div><div class="fx43-preview" aria-label="${gt('پیش‌نمایش جلوه‌های انتخاب‌شده','Selected effects preview')}"><div class="fx43-preview-glow" aria-hidden="true"><i></i><i></i><i></i></div><div class="fx43-preview-caption"><span class="fx43-preview-kicker">QABILE / MOTION STUDIO</span><strong>${gt('پیش‌نمایش زنده جلوه‌ها','Live effects preview')}</strong><small>${gt('نورپردازی و حرکت هماهنگ با تم','Lighting and motion matched to your theme')}</small></div><div class="fx43-preview-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div></div><p class="setting-caption">${gt('اگر کاهش حرکت در تنظیمات دستگاه فعال باشد، انیمیشن‌ها به احترام آن خاموش می‌شوند.','If Reduce Motion is enabled on your device, animations are disabled automatically.')}</p></section>
<div class="panel theme-panel"><div class="split-title"><div><p class="eyebrow">ظاهر برنامه</p><h3>فضایی که چشم را خسته نکند</h3><p class="panel-sub">۱۲ تم دو‌رنگ واقعی، عمیق و ماکسیمالیست؛ با خوانایی بالا و فشار بصری کنترل‌شده</p></div>${icon('theme',22)}</div><div class="theme-grid">${THEME_OPTIONS.map(([id,title,desc])=>`<button type="button" class="theme-option theme-${id} ${state.data.settings.theme===id?'is-selected':''}" data-action="choose-theme" data-theme="${id}" aria-pressed="${state.data.settings.theme===id}"><span class="theme-preview"><span class="preview-sidebar"></span><span class="preview-card big"></span><span class="preview-card one"></span><span class="preview-card two"></span><span class="preview-accent"></span></span><span class="theme-title">${title} ${state.data.settings.theme===id?icon('check',16):''}</span><span class="q60-theme-swatches" aria-hidden="true"><i></i><i></i></span><span class="theme-desc">${desc}</span></button>`).join('')}</div></div>
 <section class="panel spaced language-panel"><div class="split-title"><div><p class="eyebrow">زبان برنامه</p><h3>زبان رابط کاربری</h3><p class="panel-sub">زبان را در هر زمان تغییر بده؛ اطلاعات مالی شما تغییر نمی‌کند.</p></div>${icon('file',21)}</div><div class="language-options"><button class="language-option ${locale()==='fa'?'is-selected':''}" data-action="choose-language" data-language="fa" aria-pressed="${locale()==='fa'}"><strong>فارسی</strong><small>راست‌به‌چپ · RTL</small>${locale()==='fa'?icon('check',18):''}</button><button class="language-option ${locale()==='en'?'is-selected':''}" data-action="choose-language" data-language="en" aria-pressed="${locale()==='en'}"><strong>English</strong><small>Left to right · LTR</small>${locale()==='en'?icon('check',18):''}</button></div></section>
 <div class="columns-even spaced"><section class="panel"><div class="split-title"><div><p class="eyebrow">پشتیبان‌گیری</p><h3>امنیت اطلاعات و خروجی</h3></div><span class="panel-corner-icon">${icon('shield',22)}</span></div><p class="setting-description">از هر دو دفتر به همراه تراکنش‌ها و پیوست‌ها، یک نسخه قابل بازیابی نگه دار.</p><div class="settings-actions"><button class="btn primary" data-action="encrypted-backup">${icon('lock',17)} پشتیبان رمزدار (پیشنهادی)</button><button class="btn secondary" data-action="backup">${icon('download',17)} پشتیبان بدون رمز</button><button class="btn secondary" data-action="import">${icon('upload',17)} بازیابی اطلاعات</button><input id="backup-file" type="file" accept="application/json,.json" hidden /></div><p class="setting-caption">آخرین پشتیبان: ${state.data.settings.lastBackup?fmtDate(state.data.settings.lastBackup.slice(0,10)):'هنوز تهیه نشده'}</p></section>
 <section class="panel"><div class="split-title"><div><p class="eyebrow">گزارش‌های مالی</p><h3>ارز پیش‌فرض</h3></div><span class="panel-corner-icon">${icon('wallets',22)}</span></div><p class="setting-description">موجودی همه حساب‌ها با نرخ آنلاین یا دستی به ارز انتخابی تبدیل می‌شود. ارز اصلی حساب‌ها تغییر نمی‌کند.</p><div class="setting-row"><div><b>ارز اصلی گزارش‌ها</b><p>در هر دفتر جداگانه</p></div><select class="select" data-action-change="currency">${currencyOptions(ws().reportCurrency)}</select></div></section></div>
 ${q53PinnedManager()}
 ${renderFxSettings()}
 <section class="panel spaced"><div class="split-title"><div><p class="eyebrow">سازمان‌دهی</p><h3>دسته‌بندی‌های دفتر ${state.workspace==='personal'?'شخصی':'کسب‌وکار'}</h3><p class="panel-sub">هر دسته‌ای که برای زندگی یا کار نیاز داری تعریف کن.</p></div><button class="btn secondary" data-action="new-category">${icon('plus',16)} دسته جدید</button></div><div class="columns-even"><div class="category-block"><h4 class="category-heading">${icon('income',17)} دسته‌های درآمد</h4>${cats.income.map(c=>categoryRow(c,'income')).join('')}</div><div class="category-block"><h4 class="category-heading">${icon('expense',17)} دسته‌های هزینه</h4>${cats.expense.map(c=>categoryRow(c,'expense')).join('')}</div></div></section>
 <section class="panel spaced privacy-panel"><span class="privacy-icon">${icon('lock',19)}</span><div><b>اطلاعات فقط روی همین مرورگر ذخیره می‌شود</b><p>داده‌های داخل مرورگر رمزگذاری اختصاصی ندارند و PIN فقط نمایش رابط را محدود می‌کند. فقط فایل پشتیبانِ رمزدار با گذرواژه محافظت می‌شود. حساب کاربری و همگام‌سازی ابری وجود ندارد. حذف داده‌های مرورگر می‌تواند سوابق را پاک کند. فایل پشتیبان را در مکانی امن نگهداری کن.</p></div></section>`}
function categoryRow(c,type){return `<div class="category-row"><div class="item-info item-title">${esc(c)}</div><button class="view-btn" data-action="delete-category" data-cat="${esc(c)}" data-type="${type}">حذف</button></div>`}
let focusBeforeModal=null;
function showModal(title,body,formId='',submit='ذخیره'){
 if(!state.modal)focusBeforeModal=document.activeElement;
 state.modal={title,formId};
 document.getElementById('toast-root').innerHTML='';
 const sub=formId==='tx-form'?'نوع عملیات را انتخاب کن و جزئیات را وارد کن.':formId==='account-form'?'موجودی اولیه، نوع حساب و ارز را با دقت مشخص کن.':formId==='debt-form'?'طرف حساب، مبلغ و سررسید را ثبت کن.':'اطلاعات را بررسی و ذخیره کن.';
 document.getElementById('modal-root').innerHTML=`<div class="modal-backdrop" data-dismiss="true"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><p class="eyebrow">${state.workspace==='personal'?'دفتر شخصی':'دفتر کسب‌وکار'}</p><h3 id="modal-title">${esc(title)}</h3><p>${sub}</p></div><button class="modal-close" data-action="close-modal" aria-label="بستن">${icon('plus',21)}</button></div>${formId?`<form id="${formId}" data-form="${formId}"><div class="modal-body">${body}</div><div class="modal-footer"><button type="button" class="btn secondary" data-action="close-modal">انصراف</button><button type="submit" class="btn primary">${icon('check',17)} ${submit}</button></div></form>`:`<div class="modal-body">${body}</div><div class="modal-footer"><button class="btn secondary" data-action="close-modal">بستن</button></div>`}</div></div>`;
 localize(document.getElementById('modal-root'));
 upgradeCalendarInputs(document.getElementById('modal-root'));
 document.querySelector('.modal .field:not([type="hidden"]),.modal .select')?.focus({preventScroll:true});
}
function closeModal(){state.modal=null;document.getElementById('modal-root').innerHTML='';const target=focusBeforeModal;focusBeforeModal=null;if(target?.isConnected&&typeof target.focus==='function')target.focus({preventScroll:true});}
function f(label,name,control,wide=false,help=''){return `<label class="form-group ${wide?'wide':''}"><span class="form-label">${label}</span>${control}${help?`<div class="form-help">${help}</div>`:''}</label>`}
function txModal(id){if(!ws().accounts.length){toast('ابتدا یک حساب بساز.');accountModal();return}const t=ws().transactions.find(x=>x.id===id)||null;if(t?.sourceDebtId)throw Error('تراکنش اصلی وام از بخش طلب‌ها و بدهی‌ها قابل مدیریت است.');if(t?.goalId)throw Error('انتقال این هدف را از بخش پس‌انداز اصلاح کن.');if(t?.goldTradeId)throw Error('گردش متصل به کیف پول طلا را از بخش طلا مدیریت کن.');state.receiptRemoved=false;const typ=t?.type||'expense';const a=t?.accountId||ws().accounts[0].id;const first=ws().accounts[0].id;
 const body=`<input type="hidden" name="id" value="${t?.id||''}"/><div class="type-picker-label">نوع عملیات</div><div class="type-picker">${[['expense','هزینه','expense'],['income','درآمد','income'],['transfer','انتقال','transfer'],['capital_in','ورودی سرمایه','wallets'],['capital_out','خروجی سرمایه','wallets']].map(([code,label,ic])=>`<button type="button" class="type-choice ${typ===code?'selected':''}" data-action="tx-kind" data-kind="${code}">${icon(ic,17)} ${label}</button>`).join('')}</div><div class="form-grid">${f('نوع تراکنش','type',`<select class="select" name="type" id="tx-type">${Object.entries(TX_TYPES).map(([k,v])=>`<option value="${k}" ${typ===k?'selected':''}>${v}</option>`).join('')}</select>`)}${f('مبلغ','amount',`<input class="field" name="amount" inputmode="decimal" placeholder="مثلاً ۲۵۰۰۰۰" required value="${t?.amount??''}" />`)}<div class="form-group" id="tx-field-account">${f('حساب','accountId',`<select class="select" name="accountId" id="tx-account">${baseSelectAccounts(a)}</select>`)}</div><div class="form-group" id="tx-field-from" hidden>${f('حساب مبدأ','fromAccountId',`<select class="select" name="fromAccountId" id="tx-from">${baseSelectAccounts(t?.fromAccountId||first)}</select>`)}</div><div class="form-group" id="tx-field-to" hidden>${f('حساب مقصد','toAccountId',`<select class="select" name="toAccountId" id="tx-to">${baseSelectAccounts(t?.toAccountId||ws().accounts[1]?.id||first)}</select>`)}</div><div class="form-group" id="tx-field-received" hidden>${f('مبلغ دریافتی مقصد','receivedAmount',`<input class="field" name="receivedAmount" inputmode="decimal" value="${t?.receivedAmount??''}" placeholder="مبلغ واقعی واریزشده"/>`,false,'برای انتقال بین دو ارز متفاوت، مبلغ مقصد را هم وارد کن.')}</div><div class="form-group" id="tx-field-category">${f('دسته‌بندی','category',`<select class="select" name="category" id="tx-category" data-selected="${esc(t?.category||'')}"></select>`)}</div>${f('تاریخ تراکنش','date',`<input class="field" type="date" name="date" required value="${t?.date||today()}"/>`,false,`تاریخ (${calendarLabel()}): <strong class="date-persian">${fmtDate(t?.date||today())}</strong>`)}${f('ساعت ثبت تراکنش','time',`<input class="field" type="time" name="time" required value="${t?.time||currentTime()}"/>`)}${f('طرف حساب / عنوان','party',`<input class="field" name="party" maxlength="90" placeholder="مثلاً مشتری، فروشگاه یا شخص" value="${esc(t?.party||'')}"/>`)}${f('توضیحات','note',`<textarea class="field" name="note" maxlength="600" placeholder="شرح کامل این تراکنش">${esc(t?.note||'')}</textarea>`,true)}${f('رسید اختیاری (عکس یا PDF تا ۲ مگابایت)','receipt',`<div class="file-dropzone"><input type="file" name="receiptFile" aria-label="انتخاب رسید یا فاکتور" accept="image/*,application/pdf"/><span class="file-glyph">${icon('receipt',19)}</span><span class="file-label">برای پیوست تصویر رسید یا PDF اینجا بزن</span><span class="file-browse">انتخاب فایل</span></div>${t?.receipt?`<div class="receipt-preview">${icon('receipt',19)} <span>${esc(t.receipt.name)}</span><button class="btn sm danger" type="button" data-action="remove-receipt">حذف رسید</button></div>`:''}`,true)}</div><p class="form-help" style="margin-top:13px">برای ورودی یا خروجی سرمایه‌ای که درآمد یا هزینه نیست، گزینه «غیر درآمدی / غیر هزینه‌ای» را انتخاب کن.</p>`;
 showModal(t?'ویرایش تراکنش':'ثبت تراکنش جدید',body,'tx-form',t?'ذخیره تغییرات':'ثبت تراکنش');updateTxModal();}
function updateTxModal(){const form=document.getElementById('tx-form');if(!form)return;const type=form.elements.type.value,isTransfer=type==='transfer',hasCat=type==='income'||type==='expense';document.getElementById('tx-field-account').hidden=isTransfer;document.getElementById('tx-field-from').hidden=!isTransfer;document.getElementById('tx-field-to').hidden=!isTransfer;document.getElementById('tx-field-category').hidden=!hasCat;
 document.querySelectorAll('.type-choice').forEach(el=>{el.classList.toggle('selected',el.dataset.kind===type);el.setAttribute('aria-pressed',String(el.dataset.kind===type))});const cat=form.elements.category,prev=cat.value||cat.dataset.selected;cat.innerHTML=(ws().categories[type]||[]).map(c=>`<option value="${esc(c)}" ${c===prev?'selected':''}>${esc(c)}</option>`).join('');window.HY_I18N?.apply(cat,locale());const source=findAccount(form.elements.fromAccountId.value),dest=findAccount(form.elements.toAccountId.value),diff=isTransfer&&source&&dest&&source.currency!==dest.currency;document.getElementById('tx-field-received').hidden=!diff;if(!diff)form.elements.receivedAmount.value='';}
function accountModal(id){const a=ws().accounts.find(x=>x.id===id);const referenced=a&&accountUsed(a.id);const body=`<input type="hidden" name="id" value="${a?.id||''}"/><div class="form-grid">${f('نام حساب','name',`<input class="field" name="name" required maxlength="65" placeholder="مثلاً بانک ملت یا کیف پول تتر" value="${esc(a?.name||'')}"/>`,true)}${f('نوع حساب','type',`<select class="select" name="type">${Object.entries(ACCOUNT_TYPES).map(([k,v])=>`<option value="${k}" ${a?.type===k?'selected':''}>${v}</option>`).join('')}</select>`)}${f('ارز حساب','currency',`<select class="select" name="currency" ${referenced?'disabled':''}>${currencyOptions(a?.currency||'IRT')}</select>${referenced?`<input type="hidden" name="currency" value="${a.currency}"/>`:''}`,false,referenced?'ارز حساب دارای گردش مالی قابل تغییر نیست.':'تبدیل ارز خودکار نیست.')}${f('موجودی اولیه','openingBalance',`<input class="field" name="openingBalance" inputmode="decimal" required value="${a?.openingBalance??0}"/>`,true,'موجودی پیش از اولین تراکنشی که در برنامه وارد می‌کنی.')}</div>`;showModal(a?'ویرایش حساب':'افزودن حساب',body,'account-form');}
function debtModal(id){const d=ws().debts.find(x=>x.id===id),hasSettlements=!!d?.settlements?.length;const body=`<input type="hidden" name="id" value="${d?.id||''}"/><div class="form-grid">${f('نوع','direction',`<select class="select" name="direction" ${hasSettlements?'disabled':''}><option value="receivable" ${d?.direction==='receivable'?'selected':''}>من از این شخص طلبکارم</option><option value="payable" ${d?.direction==='payable'?'selected':''}>من به این شخص بدهکارم</option></select>${hasSettlements?`<input type="hidden" name="direction" value="${d.direction}"/>`:''}`,true)}${f('نام شخص یا مجموعه','person',`<input class="field" name="person" required maxlength="80" value="${esc(d?.person||'')}"/>`,true)}${f('مبلغ کل','amount',`<input class="field" name="amount" required inputmode="decimal" value="${d?.amount??''}"/>`)}${f('ارز','currency',`<select class="select" name="currency" ${hasSettlements?'disabled':''}>${currencyOptions(d?.currency||'IRT')}</select>${hasSettlements?`<input type="hidden" name="currency" value="${d.currency}"/>`:''}`)}${f('تعداد اقساط ماهانه (اختیاری)','installmentCount',`<input class="field" name="installmentCount" type="number" min="1" max="120" value="${d?.installmentCount||''}" placeholder="مثلاً ۱۲"/>`)}${f('تاریخ اولین قسط ('+calendarLabel()+')','installmentStart',`<input class="field" name="installmentStart" type="date" value="${d?.installmentStart||''}"/>`)}${!d?f('ثبت جریان اولیه پول (اختیاری)','initialAccountId',`<select class="select" name="initialAccountId">${baseSelectAccounts()}</select>`,true,'اگر بابت این طلب پول قرض داده‌ای، از حساب کسر می‌شود؛ اگر بابت این بدهی وام گرفته‌ای، به حساب اضافه می‌شود. اگر گردش اولیه را قبلاً ثبت کرده‌ای، این گزینه را خالی بگذار.'):''}${f('سررسید (اختیاری)','dueDate',`<input class="field" type="date" name="dueDate" value="${d?.dueDate||''}"/>`)}${f('تاریخ ثبت','date',`<input class="field" type="date" name="date" required value="${d?.date||today()}"/>`)}${f('توضیحات','note',`<textarea class="field" name="note" maxlength="500">${esc(d?.note||'')}</textarea>`,true)}</div>`;showModal(d?'ویرایش بدهی / طلب':'ثبت بدهی یا طلب',body,'debt-form')}
function settlementModal(id){const d=ws().debts.find(x=>x.id===id);if(!d)return;const accounts=ws().accounts.filter(a=>a.currency===d.currency);if(!accounts.length){toast('برای ثبت تسویه، ابتدا حسابی با ارز '+CURRENCIES[d.currency]+' بساز.');return;}const body=`<input type="hidden" name="debtId" value="${d.id}"/><div class="section-note" style="margin-bottom:17px">${icon('info')}مانده فعلی: ${money(remaining(d),d.currency)} ${CURRENCIES[d.currency]} · ${esc(d.person)}</div><div class="form-grid">${f('مبلغ تسویه','amount',`<input class="field" name="amount" required inputmode="decimal" value="${remaining(d)}"/>`)}${f(`حساب ${d.direction==='receivable'?'دریافت‌کننده':'پرداخت‌کننده'}`,'accountId',`<select class="select" name="accountId">${baseSelectAccounts(accounts[0].id,d.currency)}</select>`)}${f('تاریخ','date',`<input type="date" class="field" name="date" required value="${today()}"/>`)}${f('توضیح','note',`<input class="field" name="note" maxlength="150" placeholder="مثلاً پرداخت قسط اول"/>`)}</div>`;showModal('ثبت تسویه',body,'settlement-form','ثبت تسویه و اعمال روی حساب')}
function budgetModal(id){const b=ws().budgets.find(x=>x.id===id);const cur=b?.currency||ws().reportCurrency;const body=`<input type="hidden" name="id" value="${b?.id||''}"/><div class="form-grid">${f('دسته هزینه','category',`<select class="select" name="category">${ws().categories.expense.map(c=>`<option value="${esc(c)}" ${c===b?.category?'selected':''}>${esc(c)}</option>`).join('')}</select>`)}${f('ارز','currency',`<select class="select" name="currency">${currencyOptions(cur)}</select>`)}${f('سقف ماهانه','limit',`<input class="field" name="limit" inputmode="decimal" required value="${b?.limit??''}"/>`,true)}</div>`;showModal(b?'ویرایش بودجه':'بودجه جدید',body,'budget-form')}
function categoryModal(){const body=`<div class="form-grid">${f('نوع دسته','type',`<select class="select" name="type"><option value="expense">هزینه</option><option value="income">درآمد</option></select>`)}${f('نام دسته','name',`<input class="field" maxlength="45" name="name" required placeholder="مثلاً اشتراک نرم‌افزار"/>`)}</div>`;showModal('دسته‌بندی جدید',body,'category-form')}
function accountUsed(id){return ws().transactions.some(t=>t.accountId===id||t.fromAccountId===id||t.toAccountId===id)||ws().debts.some(d=>(d.settlements||[]).some(s=>s.accountId===id))||(ws().checks||[]).some(c=>c.accountId===id)||(ws().recurring||[]).some(r=>r.accountId===id)}
function download(content,name,type){const blob=content instanceof Blob?content:new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500)}}
function csvExport(){const rows=filterActivities();const cols=(locale()==='en'?['Gregorian date',calendarLabel()+' date','Time','Type','Category','Contact','Account','Destination account','Source amount','Source currency','Destination amount','Destination currency','Notes']:['تاریخ میلادی','تاریخ '+calendarLabel(),'ساعت','نوع','دسته','طرف حساب','حساب','حساب مقصد','مبلغ مبدأ','ارز مبدأ','مبلغ مقصد','ارز مقصد','توضیحات']);const clean=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};let data=[cols,...rows.map(t=>{const a=findAccount(t.accountId||t.fromAccountId),to=findAccount(t.toAccountId);return[t.date,fmtDate(t.date),t.time||'',typeLabel(t.type),(locale()==='en'?window.HY_I18N?.translate(t.category||''):t.category)||'',t.party||'',t.type==='transfer'?accountName(t.fromAccountId):accountName(t.accountId),to?.name||'',t.amount,a?.currency||'',t.type==='transfer'?t.receivedAmount:'',to?.currency||'',t.note||'']})];download('\ufeff'+data.map(row=>row.map(clean).join(',')).join('\r\n'),`hesabyar-${state.workspace}-${today()}.csv`,'text/csv;charset=utf-8');toast('خروجی CSV آماده شد.')}
async function jsonBackup(){if(!ask(gt('این فایل شامل تمام اطلاعات مالی و پیوست‌هاست و رمزگذاری نشده است. پشتیبان رمزدار امن‌تر است. آیا می‌خواهی فایل بدون رمز را دانلود کنی؟','This file contains all financial records and attachments without encryption. An encrypted backup is safer. Download the unencrypted file?')))return;const json=JSON.stringify(state.data,null,2);download(json,`hesabyar-full-backup-${today()}.json`,'application/json;charset=utf-8');if(ask('آیا فایل پشتیبان روی دستگاه ذخیره شد؟ فقط با تأیید تو زمان آخرین پشتیبان ثبت می‌شود.')){state.data.settings.lastBackup=new Date().toISOString();await persist();}toast('درخواست دانلود پشتیبان انجام شد؛ ذخیره فایل را بررسی کن.');renderShell()}
function validateBackup(obj){return window.QabileSafety?.inspectBackup(obj)||{ok:false,errors:['سامانه کنترل فایل پشتیبان بارگذاری نشده است'],warnings:[]};}
async function restoreFile(file){
 if(!file)return;
 if(file.size>55*1024*1024)throw Error('فایل بزرگ‌تر از حد مجاز است.');
 let obj;try{obj=JSON.parse(await file.text())}catch(_error){throw Error('فایل JSON خراب یا ناقص است.');}
 if(obj?.format==='hesabyar-encrypted-v1'){
  const pwd=window.prompt('گذرواژه فایل پشتیبان رمزدار را وارد کنید:');if(!pwd)return;obj=await decryptBackup(obj,pwd);
 }
 const audit=validateBackup(obj);
 if(!audit.ok)throw Error('بازیابی متوقف شد: '+audit.errors.slice(0,3).join('؛ '));
 const warningText=audit.warnings.length?'\nهشدار: '+audit.warnings.slice(0,3).join('؛ '):'';
 const prev=state.data,previousLanguage=locale();
 const counts=audit.stats||{};
 const amount=(counts.personal?.transactions||0)+(counts.business?.transactions||0);
 if(!ask(`این فایل ${amount} تراکنش در دو دفتر دارد. بازیابی تمام اطلاعات فعلی را جایگزین می‌کند. ابتدا از داده‌های فعلی یک فایل پشتیبان داشته باش. ادامه می‌دهی؟${warningText}`))return;
 const next=ensureDataDefaults(JSON.parse(JSON.stringify(obj)));
 for(const w of Object.values(next.workspaces)){
  for(const key of ['checks','recurring','goals','customReminders'])if(!Array.isArray(w[key]))w[key]=[];
  if(!w.goldWallet||typeof w.goldWallet!=='object')w.goldWallet={lots:[],trades:[]};
  for(const k of ['lots','trades'])if(!Array.isArray(w.goldWallet[k]))w.goldWallet[k]=[];
 }
 next.settings={...(next.settings||{}),theme:({dark:'night',light:'studio',burgundy:'sage'}[next.settings?.theme]||next.settings?.theme)};
 next.settings.theme=THEME_OPTIONS.map(t=>t[0]).includes(next.settings.theme)?next.settings.theme:'studio';
 next.settings.language=['en','fa'].includes(next.settings.language)?next.settings.language:previousLanguage;
 try{
  await saveQueue.catch(()=>{}); // Finish outstanding writes before replacing the ledger.
  await dbSet(next);
 }catch(error){state.data=prev;throw Error(error?.code==='LEDGER_CONFLICT'?error.message:'نوشتن فایل بازیابی‌شده شکست خورد. اطلاعات قبلی محفوظ ماند.');}
 state.data=next;normalizePinnedCurrencies();lastConfirmedJSON=JSON.stringify(next);state.workspace='personal';state.page='dashboard';state.locked=!!next.settings.pinLock;
 renderShell();if(state.locked)pinLockScreen();toast('پشتیبان با موفقیت بازیابی شد.');
}
function receiptOpen(id){const t=ws().transactions.find(x=>x.id===id);if(!t?.receipt?.data)return;if(!/^data:(?:image\/(?:png|jpeg|webp)|application\/pdf);base64,[A-Za-z0-9+/]+={0,2}$/.test(t.receipt.data)||t.receipt.data.length>3_000_000)throw Error('پیوست موجود معتبر یا ایمن نیست.');const a=document.createElement('a');a.href=t.receipt.data;a.download=t.receipt.name||'receipt';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}
function processReceipt(file){return new Promise((resolve,reject)=>{if(!file)return resolve(null);if(file.size>2*1024*1024)return reject(Error('حجم رسید باید کمتر از ۲ مگابایت باشد.'));if(!file.type.startsWith('image/')&&file.type!=='application/pdf')return reject(Error('فقط تصویر یا PDF پذیرفته می‌شود.'));const r=new FileReader();r.onload=()=>resolve({name:file.name.slice(0,120),data:r.result,type:file.type});r.onerror=()=>reject(Error('فایل خوانده نشد.'));r.readAsDataURL(file)})}
function value(form,key){return Array.from(form.elements).find(el=>el.name===key&&!el.disabled)?.value?.trim()||''}
async function saveForm(form){const formId=form.dataset.form;const w=ws();if(formId==='gold-trade-form'){goldTradeSave(form);await persist();closeModal();renderShell();toast('عملیات طلا با موفقیت ثبت شد.');return;}if(formId==='gold-rates-form'){goldSaveRates(form);await persist();renderShell();toast('تنظیمات نرخ طلا ذخیره شد.');if(state.data.settings.goldMode==='auto')refreshGoldRates({force:true,silent:true}).catch(()=>{});return;}if(formId==='fx-rates-form'){const next={};for(const cur of FX_EDITABLE){const raw=value(form,'fx_'+cur);if(!raw)continue;const parsed=num(raw);if(!Number.isFinite(parsed)||parsed<=0||parsed>=1e15||!/^[0-9۰-۹٠-٩,٬٫.\s]+$/.test(raw))throw Error('نرخ '+CURRENCIES[cur]+' معتبر نیست. عدد مثبت وارد کن.');next[cur]=parsed;}state.data.settings.fxToIRT=next;state.data.settings.fxRatesUpdatedAt=new Date().toISOString();await persist();renderShell();toast('نرخ‌های تبدیل ذخیره شدند. موجودی‌ها با نرخ‌های جدید نمایش داده می‌شوند.');return;}if(formId==='custom-reminder-form'){
 const id=value(form,'id'),title=value(form,'title'),dueDate=value(form,'dueDate'),time=value(form,'time'),repeat=value(form,'repeat'),remindBefore=Number(value(form,'remindBefore')),note=value(form,'note');
 if(title.length<2||title.length>100||!isISODate(dueDate)||(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))||!CUSTOM_REMINDER_REPEAT.includes(repeat)||!CUSTOM_REMINDER_LEADS.includes(remindBefore)||note.length>500)throw Error(gt('عنوان، تاریخ یا تنظیمات یادآور معتبر نیست.','Please check the reminder title, date and settings.'));
 const old=w.customReminders.find(r=>r.id===id),repeatCalendar=selectedCalendar(),dateParts=calendarParts(dueDate,repeatCalendar);const payload={title,dueDate,time,repeat,remindBefore,note,repeatCalendar,anchorDay:dateParts?.day||Number(dueDate.slice(-2)),completed:false,updatedAt:new Date().toISOString()};
 if(old){Object.assign(old,payload);delete old.completedAt;}else w.customReminders.push({id:uid(),...payload,createdAt:new Date().toISOString()});
 if(old)delete state.data.settings.reminderSnoozed?.[customReminderKey(old.id)];
 await persist();closeModal();renderShell();toast('یادآور ذخیره شد.');return;
 }
 else if(formId==='check-form'||formId==='check-clear-form'){for(const input of form.querySelectorAll('[data-jalali-input]'))if(!checkJalaliSync(input,true))throw Error(checkText('تاریخ شمسی معتبر وارد کن.','Enter a valid Jalali date.'));}
 for(const input of form.querySelectorAll('[data-calendar-display]'))if(!syncCalendarField(input)){input.reportValidity();throw Error('تاریخ واردشده معتبر نیست.');}
 if(formId==='account-form'){const id=value(form,'id'),name=value(form,'name'),type=value(form,'type'),currency=value(form,'currency'),openingBalance=num(value(form,'openingBalance'));if(!name||!ACCOUNT_TYPES[type]||!CURRENCIES[currency]||!validCurrencyAmount(openingBalance,currency,true))throw Error('اطلاعات حساب معتبر نیست.');const old=w.accounts.find(a=>a.id===id);if(old){if(old.currency!==currency&&accountUsed(id))throw Error('ارز حساب دارای گردش قابل تغییر نیست.');Object.assign(old,{name,type,currency,openingBalance})}else w.accounts.push({id:uid(),name,type,currency,openingBalance,createdAt:new Date().toISOString()})}
 else if(formId==='tx-form'){const id=value(form,'id'),type=value(form,'type'),amount=num(value(form,'amount')),date=value(form,'date'),time=value(form,'time'),party=value(form,'party'),note=value(form,'note'),category=value(form,'category');if(!TX_TYPES[type]||!validAmount(amount)||!isISODate(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('مبلغ، نوع، تاریخ یا ساعت معتبر نیست.');let t={id:id||uid(),type,amount,date,time,party,note,category:((type==='income'||type==='expense')?category:''),createdAt:new Date().toISOString()};if(type==='transfer'){const fromAccountId=value(form,'fromAccountId'),toAccountId=value(form,'toAccountId'),from=findAccount(fromAccountId),to=findAccount(toAccountId);if(!from||!to||from.id===to.id)throw Error('مبدأ و مقصد معتبر و متفاوت انتخاب کن.');const receivedAmount=from.currency===to.currency?amount:num(value(form,'receivedAmount'));if(!validCurrencyAmount(amount,from.currency)||!validCurrencyAmount(receivedAmount,to.currency))throw Error('مبلغ انتقال یا دقت اعشار ارز انتخابی معتبر نیست.');Object.assign(t,{fromAccountId,toAccountId,receivedAmount,category:''})}else{const accountId=value(form,'accountId');const account=findAccount(accountId);if(!account)throw Error('یک حساب معتبر انتخاب کن.');if(!validCurrencyAmount(amount,account.currency))throw Error('مبلغ یا تعداد رقم‌های اعشار این ارز معتبر نیست.');t.accountId=accountId}
 const proposalId=value(form,'bankProposalId');if(proposalId){
  const proposal=bankList().find(x=>x.id===proposalId);
  if(!proposal||proposal.status!=='pending'||!['income','expense'].includes(proposal.type)||proposal.type!==type)throw Error('وضعیت پیامک بانکی تغییر کرده یا معتبر نیست.');
  const acc=findAccount(t.accountId),conv=window.QabileBankBridge.convert(proposal.amount,proposal.currency,acc?.currency);
  if(conv===null||conv!==amount)throw Error('برای تغییر حساب یا مبلغ پیشنهاد بانکی، ابتدا پیشنهاد را رد کن و دستی ثبت کن.');
  if(w.transactions.some(x=>x.bankFingerprint===proposal.fingerprint))throw Error('این پیام بانکی قبلاً ثبت شده.');
  t.bankFingerprint=proposal.fingerprint;
  proposal.status='imported';proposal.linkedTxId=t.id;proposal.reason='پس از تأیید دستی ثبت شده است';
 }
 const existing=w.transactions.find(x=>x.id===id);if(existing?.sourceDebtId)throw Error('گردش اولیه خودکار را از بخش ویرایش بدهی/طلب اصلاح کن.');if(existing?.goalId)throw Error('گردش وابسته به هدف را از بخش پس‌انداز مدیریت کن.');if(existing?.goldTradeId)throw Error('تراکنش متصل به طلا را فقط از بخش کیف پول طلا مدیریت کن.');const file=form.elements.receiptFile.files?.[0];t.receipt=file?await processReceipt(file):(state.receiptRemoved?null:(existing?.receipt||null));if(existing){t.createdAt=existing.createdAt;Object.assign(existing,t)}else w.transactions.push(t)}
 else if(formId==='debt-form'){const id=value(form,'id'),direction=value(form,'direction'),person=value(form,'person'),currency=value(form,'currency'),amount=num(value(form,'amount')),date=value(form,'date'),dueDate=value(form,'dueDate'),note=value(form,'note'),installmentCount=Number(value(form,'installmentCount')||0),installmentStart=value(form,'installmentStart'),initialAccountId=value(form,'initialAccountId');if(!['receivable','payable'].includes(direction)||!person||!CURRENCIES[currency]||!validCurrencyAmount(amount,currency)||!isISODate(date)||(!isISODate(dueDate)&&dueDate))throw Error('اطلاعات بدهی / طلب کامل نیست.');if((installmentCount>0||installmentStart)&&(!Number.isInteger(installmentCount)||installmentCount<1||installmentCount>120||!isISODate(installmentStart)))throw Error('برای اقساط، تعداد ۱ تا ۱۲۰ و تاریخ اولین قسط را وارد کن.');const old=w.debts.find(d=>d.id===id);if(old){if((old.settlements||[]).length&&(direction!==old.direction||currency!==old.currency))throw Error('نوع یا ارز بدهی تسویه‌شده قابل تغییر نیست.');if(amount+1e-7<debtPaid(old))throw Error('مبلغ کل نمی‌تواند کمتر از مبالغ تسویه‌شده باشد.');if(debtPaid(old)>0&&(installmentCount!==(old.installmentCount||0)||installmentStart!==(old.installmentStart||'')))throw Error('برنامه اقساط پس از ثبت تسویه قابل تغییر نیست.');if((w.checks||[]).some(c=>c.debtId===id&&(c.currency!==currency||(c.direction==='incoming')!==(direction==='receivable'))))throw Error('نوع/ارز بدهی متصل به چک قابل تغییر نیست.');
 const linked=w.transactions.filter(t=>t.sourceDebtId===id);
 if(linked.length>1)throw Error('بیش از یک گردش اولیه برای این بدهی پیدا شد. قبل از ویرایش، سلامت اطلاعات را بررسی کن.');
 if(linked.length){
  const t=linked[0],linkedAccount=findAccount(t.accountId);
  if(!linkedAccount||linkedAccount.currency!==currency)throw Error('ارز بدهی با ارز حساب گردش اولیه متفاوت است. برای اصلاح، ابتدا از اطلاعات پشتیبان بگیر و حساب وابسته را بررسی کن.');
  if(!['capital_in','capital_out'].includes(t.type))throw Error('نوع گردش اولیه مرتبط نامعتبر است؛ ویرایش تا رفع مغایرت متوقف شد.');
  // There is no independent amount ledger entry: the linked transaction is an automatic mirror of the debt principal.
  Object.assign(t,{type:direction==='receivable'?'capital_out':'capital_in',amount,date,party:person,note:'گردش اولیه خودکار بابت '+(direction==='receivable'?'طلب':'بدهی')});
 }
 Object.assign(old,{direction,person,currency,amount,date,dueDate,note,installmentCount,installmentStart})}else{if(initialAccountId&&findAccount(initialAccountId)?.currency!==currency)throw Error('ارز حساب گردش اولیه باید با ارز بدهی یکسان باشد.');const newId=uid();w.debts.push({id:newId,direction,person,currency,amount,date,dueDate,note,installmentCount,installmentStart,settlements:[]});if(initialAccountId){w.transactions.push({id:uid(),sourceDebtId:newId,type:direction==='receivable'?'capital_out':'capital_in',amount,accountId:initialAccountId,date,time:currentTime(),party:person,note:'گردش اولیه خودکار بابت '+(direction==='receivable'?'طلب':'بدهی'),category:'',createdAt:new Date().toISOString()});}}}
 else if(formId==='settlement-form'){const debtId=value(form,'debtId'),d=w.debts.find(d=>d.id===debtId),amount=num(value(form,'amount')),date=value(form,'date'),accountId=value(form,'accountId'),note=value(form,'note');if(!d||!validCurrencyAmount(amount,d?.currency)||amount>remaining(d)+1e-7)throw Error('مبلغ تسویه از مانده بدهی بیشتر است یا معتبر نیست.');if(findAccount(accountId)?.currency!==d.currency)throw Error('ارز حساب تسویه باید با ارز بدهی یکسان باشد.');if(!isISODate(date))throw Error('تاریخ تسویه معتبر نیست.');d.settlements.push({id:uid(),amount,date,accountId,note})}
 else if(formId==='check-form'){const id=value(form,'id'),direction=value(form,'direction'),number=value(form,'number'),bank=value(form,'bank'),party=value(form,'party'),accountId=value(form,'accountId'),amount=num(value(form,'amount')),issueDate=value(form,'issueDate'),dueDate=value(form,'dueDate'),debtId=value(form,'debtId'),treatment=value(form,'treatment'),notes=value(form,'notes');const account=findAccount(accountId);if(!['incoming','outgoing'].includes(direction)||!number||!party||!account||!validCurrencyAmount(amount,account.currency)||!isISODate(issueDate)||!isISODate(dueDate)||dueDate<issueDate)throw Error('شماره، مبلغ، تاریخ و حساب چک را بررسی کن.');if(!['income','expense','capital'].includes(treatment)||((direction==='incoming'&&treatment==='expense')||(direction==='outgoing'&&treatment==='income')))throw Error('نوع ثبت مالی چک معتبر نیست.');if(debtId){const debt=w.debts.find(d=>d.id===debtId);if(!debt||debt.currency!==account.currency||(debt.direction==='receivable')!==(direction==='incoming')||amount>remaining(debt)+1e-7)throw Error('طلب/بدهی متصل به چک باید هم‌نوع، هم‌ارز و دارای مانده کافی باشد.');}
const old=w.checks.find(c=>c.id===id);const frontFile=form.elements.checkFrontFile?.files?.[0],backFile=form.elements.checkBackFile?.files?.[0];const imageFront=frontFile?await processCheckImage(frontFile):(state.checkImagesRemoved.front?null:(old?.imageFront||null)),imageBack=backFile?await processCheckImage(backFile):(state.checkImagesRemoved.back?null:(old?.imageBack||null));if(old){if(old.status==='cleared')throw Error('چک وصول‌شده را ابتدا به وضعیت در انتظار برگردان.');Object.assign(old,{direction,number,bank,party,accountId,currency:account.currency,amount,issueDate,dueDate,debtId,treatment,notes,imageFront,imageBack});}else w.checks.push({id:uid(),direction,number,bank,party,accountId,currency:account.currency,amount,issueDate,dueDate,debtId,treatment,notes,imageFront,imageBack,status:'pending',createdAt:new Date().toISOString()});}
 else if(formId==='check-clear-form'){const c=w.checks.find(x=>x.id===value(form,'id'));const date=value(form,'clearedDate');if(!c||c.status==='cleared'||!isISODate(date)||date<c.issueDate)throw Error('چک یا تاریخ پاس‌شدن نامعتبر است.');if(c.debtId){const debt=w.debts.find(d=>d.id===c.debtId);if(!debt||debt.currency!==c.currency||remaining(debt)+1e-7<c.amount)throw Error('مانده بدهی/طلب برای وصول این چک کافی نیست.');debt.settlements.push({id:uid(),checkId:c.id,amount:c.amount,date,accountId:c.accountId,note:'تسویه با چک شماره '+c.number});}c.status='cleared';c.clearedDate=date;}
 else if(formId==='recurring-form'){const id=value(form,'id'),title=value(form,'title'),type=value(form,'type'),accountId=value(form,'accountId'),amount=num(value(form,'amount')),nextDate=value(form,'nextDate'),category=value(form,'category'),note=value(form,'note');const ac=findAccount(accountId);if(!title||!['income','expense'].includes(type)||!ac||!validCurrencyAmount(amount,ac.currency)||!isISODate(nextDate))throw Error('اطلاعات تراکنش تکراری معتبر نیست.');const old=w.recurring.find(x=>x.id===id);const payload={title,type,accountId,amount,currency:ac.currency,nextDate,anchorDay:Number(nextDate.slice(-2)),category:((type==='income'||type==='expense')?category:''),note};if(old)Object.assign(old,payload);else w.recurring.push({id:uid(),...payload});}
 else if(formId==='goal-form'){const id=value(form,'id'),title=value(form,'title'),currency=value(form,'currency'),target=num(value(form,'target')),dueDate=value(form,'dueDate'),old=w.goals.find(g=>g.id===id),saved=old?Number(old.saved)||0:num(value(form,'saved')||'0');if(!title||!CURRENCIES[currency]||!validCurrencyAmount(target,currency)||saved<0||!validCurrencyAmount(saved,currency,true)||(dueDate&&!isISODate(dueDate)))throw Error('اطلاعات هدف پس‌انداز معتبر نیست.');if(old){if(old.currency!==currency&&goalSaved(old)!==0)throw Error('ارز هدف دارای پس‌انداز قابل تغییر نیست.');Object.assign(old,{title,currency,target,dueDate});}else w.goals.push({id:uid(),title,currency,target,saved,dueDate,movements:[]});}
 else if(formId==='goal-move-form'){const g=w.goals.find(x=>x.id===value(form,'goalId')),kind=value(form,'kind'),amount=num(value(form,'amount')),date=value(form,'date'),note=value(form,'note'),booking=value(form,'booking');if(!g||!['deposit','withdraw'].includes(kind)||!validCurrencyAmount(amount,g.currency)||!isISODate(date)||!['manual','transfer'].includes(booking))throw Error('مبلغ، تاریخ یا روش ثبت پس‌انداز معتبر نیست.');if(kind==='withdraw'&&amount>goalSaved(g)+1e-7)throw Error('برداشت نمی‌تواند از مانده پس‌انداز بیشتر باشد.');if(booking==='manual'){if(!Array.isArray(g.movements))g.movements=[];g.movements.push({id:uid(),date,amount:kind==='deposit'?amount:-amount,note,createdAt:new Date().toISOString()});}else{const fromAccountId=value(form,'fromAccountId'),toAccountId=value(form,'toAccountId'),from=findAccount(fromAccountId),to=findAccount(toAccountId);if(!from||!to||from.id===to.id||from.currency!==g.currency||to.currency!==g.currency)throw Error('دو حساب متفاوت با ارز یکسان هدف انتخاب کن.');if((accountBalances().get(fromAccountId)||0)+1e-7<amount)throw Error('موجودی حساب مبدأ برای این انتقال کافی نیست.');w.transactions.push({id:uid(),type:'transfer',goalId:g.id,goalDirection:kind,amount,receivedAmount:amount,fromAccountId,toAccountId,date,time:currentTime(),party:g.title,note:note||'انتقال مرتبط با هدف پس‌انداز',category:'',createdAt:new Date().toISOString()});}}
 else if(formId==='pin-set-form'){const pin=value(form,'pin'),repeat=value(form,'repeatPin');if(pin!==repeat)throw Error('PIN جدید و تکرار آن یکسان نیستند.');if(state.data.settings.pinLock&&!await verifyPin(value(form,'oldPin')))throw Error('PIN قبلی نادرست است.');state.data.settings.pinLock=await makePinRecord(pin);state.pinAttempts=0;state.pinBlockedUntil=0;await persist();closeModal();renderShell();toast('قفل PIN فعال شد. در ورود بعدی باید PIN را وارد کنی.');return;}
 else if(formId==='pin-disable-form'){if(!await verifyPin(value(form,'oldPin')))throw Error('PIN فعلی نادرست است.');delete state.data.settings.pinLock;await persist();closeModal();renderShell();toast('قفل PIN غیرفعال شد.');return;}
 else if(formId==='encrypted-backup-form'){const pwd=value(form,'password'),repeat=value(form,'repeat');if(pwd.length<12||pwd!==repeat)throw Error('گذرواژه باید حداقل ۱۲ کاراکتر باشد و در هر دو کادر یکسان وارد شود.');await encryptedBackup(pwd);closeModal();return;}
 else if(formId==='budget-form'){const id=value(form,'id'),category=value(form,'category'),currency=value(form,'currency'),limit=num(value(form,'limit'));if(!w.categories.expense.includes(category)||!CURRENCIES[currency]||!validCurrencyAmount(limit,currency))throw Error('اطلاعات بودجه معتبر نیست.');if(w.budgets.some(b=>b.id!==id&&b.category===category&&b.currency===currency))throw Error('برای این دسته و ارز قبلاً بودجه ثبت شده.');const old=w.budgets.find(x=>x.id===id);if(old)Object.assign(old,{category,currency,limit});else w.budgets.push({id:uid(),category,currency,limit})}
 else if(formId==='category-form'){const type=value(form,'type'),name=value(form,'name');if(!['income','expense'].includes(type)||!name)throw Error('نام و نوع دسته را مشخص کن.');if(w.categories[type].some(c=>c.toLocaleLowerCase('fa')===name.toLocaleLowerCase('fa')))throw Error('این دسته قبلاً وجود دارد.');w.categories[type].push(name)}else return;
 await persist();closeModal();renderShell();toast('اطلاعات با موفقیت ثبت شد.')}
async function deleteAction(a){const w=ws(),id=a.dataset.id;if(a.dataset.action==='delete-tx'){if(w.transactions.some(t=>t.id===id&&t.sourceDebtId))throw Error('برای حذف گردش اولیه، رکورد طلب/بدهی مربوط را حذف کن.');if(w.transactions.some(t=>t.id===id&&t.goalId))throw Error('انتقال مرتبط با هدف پس‌انداز را از بخش اهداف پس‌انداز برگردان.');if(w.transactions.some(t=>t.id===id&&t.goldTradeId))throw Error('این تراکنش به کیف پول طلا مرتبط است؛ از بخش طلا حذف کن.');if(!ask('این تراکنش حذف شود؟'))return;w.transactions=w.transactions.filter(t=>t.id!==id)}
 else if(a.dataset.action==='delete-account'){if(accountUsed(id)){toast('برای حذف حساب، ابتدا تراکنش‌ها و تسویه‌های وابسته را حذف کن.');return}if(!ask('این حساب حذف شود؟'))return;w.accounts=w.accounts.filter(x=>x.id!==id)}
 else if(a.dataset.action==='delete-debt'){if((w.checks||[]).some(c=>c.debtId===id))throw Error('ابتدا چک‌های مرتبط با این بدهی/طلب را حذف یا جدا کن.');if(!ask('این طلب/بدهی و تمام سوابق تسویه آن حذف شود؟ موجودی حساب‌ها نیز دوباره محاسبه می‌شود.'))return;w.debts=w.debts.filter(x=>x.id!==id);w.transactions=w.transactions.filter(t=>t.sourceDebtId!==id)}
 else if(a.dataset.action==='delete-settlement'){const d=w.debts.find(x=>x.id===id);if(!d)return;if(d.settlements.some(s=>s.id===a.dataset.sub&&s.checkId))throw Error('تسویه چکی را از بخش مدیریت چک برگردان.');if(!ask('تسویه حذف شود؟ مانده حساب مرتبط هم تغییر می‌کند.'))return;d.settlements=d.settlements.filter(s=>s.id!==a.dataset.sub)}
 else if(a.dataset.action==='delete-check'){const c=w.checks.find(x=>x.id===id);if(!c)return;if(c.status==='cleared')throw Error('چک پاس‌شده را ابتدا به حالت در انتظار برگردان.');if(!ask('این چک حذف شود؟'))return;w.checks=w.checks.filter(x=>x.id!==id);}
 else if(a.dataset.action==='delete-recurring'){if(!ask('برنامه تکرار حذف شود؟ تراکنش‌های قبلی باقی می‌مانند.'))return;w.recurring=w.recurring.filter(x=>x.id!==id);}
 else if(a.dataset.action==='delete-goal'){const linked=w.transactions.filter(t=>t.goalId===id);if(!ask(linked.length?'هدف پس‌انداز حذف شود؟ انتقال‌های بانکی مرتبط در گردش حساب‌ها باقی می‌مانند ولی اتصالشان به هدف برداشته می‌شود.':'هدف پس‌انداز و سوابق دستی آن حذف شود؟'))return;for(const t of linked){delete t.goalId;delete t.goalDirection;}w.goals=w.goals.filter(x=>x.id!==id);}
 else if(a.dataset.action==='delete-budget'){if(!ask('این بودجه حذف شود؟'))return;w.budgets=w.budgets.filter(x=>x.id!==id)}
 else if(a.dataset.action==='delete-category'){const type=a.dataset.type,name=a.dataset.cat;if(w.transactions.some(t=>t.category===name&&t.type===type)||w.budgets.some(b=>b.category===name)){toast('این دسته در تراکنش یا بودجه استفاده شده و قابل حذف نیست.');return}if(!ask('دسته «'+name+'» حذف شود؟'))return;w.categories[type]=w.categories[type].filter(c=>c!==name)}
 await persist();renderShell();toast('حذف انجام شد.')}
async function handleClick(ev){if(state.locked)return;if(ev.target.matches('[data-dismiss]')){closeModal();return}const a=ev.target.closest('[data-action]');if(!a)return;const action=a.dataset.action,id=a.dataset.id;
 try{if(action==='bank-parse'){
   const input=document.getElementById('qb-s-message');await bankInsertMessage(input?.value||'','paste');return;
 }
 if(action==='bank-simulate'){await bankInsertMessage('بانک ملت\nبرداشت از کارت ****1234\nمبلغ: ۱٬۲۵۰٬۰۰۰ ریال\nمانده: ۸٬۰۰۰٬۰۰۰ ریال\nشناسه: '+Date.now(),'demo','BANKMELLAT');return;}
 if(action==='bank-approve'){const select=[...document.querySelectorAll('[data-bank-account-id]')].find(x=>x.dataset.bankAccountId===id);bankPrepareApproval(id,select?.value||'');return;}
 if(action==='bank-dismiss'){const p=bankList().find(x=>x.id===id);if(!p||p.status!=='pending')return;p.status='dismissed';await persist();renderShell();return;}
 if(action==='bank-quick-start'){if(window.HesabyarLocalAndroid){window.HesabyarLocalAndroid.start();return;}bankQuickStart();return;}
 if(action==='bank-qc-device'){if(!['android','ios'].includes(a.dataset.device))return;bankQuickState.platform=a.dataset.device;bankQuickState.message='';bankQuickRender();return;}
 if(action==='bank-qc-next'){if(!['android','ios'].includes(bankQuickState.platform))return;bankQuickState.stage=bankBridgeConnection.url?'phone':'pair';bankQuickState.message='';bankQuickRender();return;}
 if(action==='bank-qc-create'){await bankQuickCreate();return;}
 if(action==='bank-qc-setup-device'){try{await bankQuickPrepareDevice()}catch(e){bankQuickStatus(String(e.message).slice(0,220))}return;}
 if(action==='bank-qc-install-shortcut'){try{await bankQuickInstallShortcut()}catch(e){bankQuickStatus(String(e.message).slice(0,220))}return;}
 if(action==='bank-qc-install-android'){try{await bankQuickInstallAndroid()}catch(e){bankQuickStatus(String(e.message).slice(0,220))}return;}
 if(action==='bank-qc-paste'){try{if(!navigator.clipboard?.readText)throw Error('مرورگر اجازه خواندن کلیپ‌بورد نمی‌دهد؛ از ورود دستی زیر استفاده کن.');const code=(await navigator.clipboard.readText()).trim();await bankQuickPair(code);}catch(e){bankQuickState.message=String(e.message).slice(0,200);bankQuickRender();}return;}
 if(action==='bank-qc-pair'){const code=document.getElementById('q70-code')?.value?.trim();try{await bankQuickPair(code)}catch(e){bankQuickState.message=String(e.message).slice(0,200);bankQuickRender()}return;}
 if(action==='bank-qc-manual'){
  closeModal();state.page='bank';renderShell();
  const section=document.getElementById('q69-manual');if(section)section.hidden=false;
  const field=document.getElementById('qb-s-message');
  if(field){field.scrollIntoView({block:'center',behavior:'smooth'});field.focus({preventScroll:true});}
  return;
 }
 if(action==='bank-qc-demo'){closeModal();await bankInsertMessage('بانک ملت\nبرداشت از کارت ****1234\nمبلغ: ۱٬۲۵۰٬۰۰۰ ریال\nشناسه آزمایشی: '+Date.now(),'demo','BANKMELLAT').catch(e=>toast(e.message));return;}
 if(action==='bank-qc-back'){bankQuickState.stage='pair';bankQuickState.message='';bankQuickRender();return;}
 if(action==='bank-qc-verify'){try{const count=await bankSync({silent:true});if(bankBridgeConnection.status!=='connected')throw Error('درگاه پاسخ نداده است');bankQuickState.stage='done';bankQuickState.message=count?`${count} پیام تازه در صندوق بررسی قرار گرفت.`:'صندوق درگاه پاسخ داد؛ هنوز پیام جدیدی وجود ندارد.';}catch(e){bankQuickState.message='بررسی درگاه ناموفق: '+String(e.message).slice(0,120)}bankQuickRender();return;}
 if(action==='bank-qc-finish'){closeModal();state.page='bank';renderShell();return;}
 if(action==='bank-connect'){const conn=window.QabileBankConnection;if(!conn)throw Error('ماژول اتصال امن بارگذاری نشده.');const code=document.getElementById('q69-pair-code')?.value?.trim()||'';const config=code?conn.parseCode(code):conn.valid({url:document.getElementById('qb-s-relay-url')?.value?.trim()||'',token:document.getElementById('qb-s-relay-token')?.value?.trim()||'',workspace:state.workspace});await bankConnectAndSave(config);return;}
 if(action==='bank-disconnect'){await window.QabileBankConnection.clear();bankBridgeConnection={url:'',token:'',workspace:'personal',status:'disconnected',lastPoll:0,error:''};renderShell();toast('اتصال این مرورگر قطع و کلید دستگاه پاک شد.');return;}
 if(action==='bank-sync'){await bankSync();return;}
 if(action==='bank-toggle-manual'){const el=document.getElementById('q69-manual');if(el)el.hidden=!el.hidden;return;}
 if(action==='check-app-update'){await q66CheckUpdate();return;}
 if(action==='apply-app-update'){await q66ApplyUpdate();return;}
 if(action==='tx-show-more'){const current=window.scrollY;state.txVisibleLimit=(Number(state.txVisibleLimit)||100)+100;renderShell();window.scrollTo(0,current);return;}
 if(action.startsWith('jalali-')){checkJalaliAction(a);return;}
  if(action.startsWith('calendar-')){calendarPickerAction(a);return;}
 if(action==='guide-intro-dismiss')await dismissGuideWelcome();
 else if(action==='guide-intro-start'){await dismissGuideWelcome();showTourStep(0)}
 else if(action==='fx-market-filter'){if(!FX_MARKET_FILTERS.includes(a.dataset.value))return;state.fxMarketFilter=a.dataset.value;updateFxMarketResults()}
 else if(action==='open-command'){openCommandPalette()}
 else if(action==='close-command'){if(ev.target===a||a.classList.contains('q31-escape'))closeCommandPalette()}
 else if(action==='command-nav'){closeCommandPalette();state.page=a.dataset.page;state.menu=false;renderShell();window.scrollTo(0,0)}
 else if(action==='command-new-tx'){closeCommandPalette();txModal()}
 else if(action==='guide-tour-start')showTourStep(0);
 else if(action==='guide-tour-next')showTourStep(state.tourStep+1);
 else if(action==='guide-tour-prev')showTourStep(state.tourStep-1);
 else if(action==='guide-tour-close')endTour();
 else if(action==='guide-detail')openGuideDetail(id);
 else if(action==='guide-filter'){state.guideGroup=a.dataset.group;updateGuideResults()}
 else if(action==='guide-open'){const t=guideTopic(id);closeModal();state.page=t.page;state.menu=false;renderShell();window.scrollTo(0,0)}
 else if(action==='help-context'&&state.page==='fx-market'){state.page='settings';renderShell();toast('برای جزئیات و تنظیم منابع نرخ‌ها به تنظیمات مراجعه کن.')}
 else if(action==='help-context')openGuideDetail(({intelligence:'command',dashboard:'overview',wealth:'wealth',audit:'audit',explore:'explore',planner:'planner',gold:'gold','fx-market':'fx',reminders:'reminders',bank:'bank',accounts:'accounts',transactions:'transactions',debts:'debts',checks:'checks',recurring:'recurring',goals:'goals',reports:'reports',settings:'updates'})[state.page]||'overview');
 else if(action==='switch-language'||action==='choose-language'){state.data.settings.language=action==='switch-language'?(locale()==='en'?'fa':'en'):(a.dataset.language==='en'?'en':'fa');await persist();closeModal();renderShell()}else if(action==='choose-theme'){state.data.settings.theme=a.dataset.theme;await persist();renderShell()} else if(action==='choose-calendar'){const choice=a.dataset.calendar;if(!CALENDAR_IDS.includes(choice))return;state.data.settings.calendar=choice;state.reportMonth=monthNow();await persist();closeModal();renderShell();toast(gt('تقویم برنامه تغییر کرد.','Calendar preference updated.'));} else if(action==='choose-visual-effects'){const mode=a.dataset.effects;if(!FX_MODES.includes(mode))return;state.data.settings.visualEffects=mode;await persist();renderShell()} else if(action==='tx-kind'){const el=document.getElementById('tx-type');if(el){el.value=a.dataset.kind;updateTxModal()}} else if(action==='nav'){if(state.modal)closeModal();state.page=a.dataset.page;state.menu=false;renderShell();window.scrollTo(0,0)}
 else if(action==='workspace'){state.workspace=a.dataset.workspace;state.page='intelligence';state.filter={q:'',type:'all',account:'all',from:'',to:''};state.menu=false;renderShell()}
 else if(action==='q50-fx'){const current=state.data.settings.visualEffects;state.data.settings.visualEffects=current==='full'?'subtle':current==='subtle'?'off':'full';await persist();renderShell();}
 else if(action==='q51-record-open'){
  const kind=a.dataset.recordKind,ref=a.dataset.recordId,target=a.dataset.page;
  const valid={accounts:'accounts',transactions:'transactions',debts:'debts',checks:'checks',goals:'goals',reminders:'reminders'};
  if(!Object.prototype.hasOwnProperty.call(valid,kind)||valid[kind]!==target)return;
  const collections={accounts:'accounts',transactions:'transactions',debts:'debts',checks:'checks',goals:'goals',reminders:'customReminders'};
  const record=(ws()[collections[kind]]||[]).find(x=>x.id===ref);if(!record){toast(gt('رکورد پیدا نشد.','Record not found.'));return;}
  state.page=target;state.menu=false;renderShell();window.scrollTo(0,0);
  if(kind==='accounts')accountLedgerModal(ref);
  else if(kind==='transactions'){
   if(record.sourceDebtId||record.goalId||record.goldTradeId)toast(gt('برای ویرایش این گردش، بخش مبدأ آن را باز کن.','Edit this linked transaction from its source section.'));
   else txModal(ref);
  }else if(kind==='debts')debtModal(ref);
  else if(kind==='checks'){
   if(record.status==='cleared')toast(gt('برای ویرایش چک وصول‌شده، ابتدا وضعیت آن را در صفحه چک‌ها تغییر بده.','Change the cleared check status before editing.'));
   else checkModal(ref);
  }else if(kind==='goals')goalModal(ref);
  else if(kind==='reminders')reminderModal(ref);
 }
 else if(action==='q50-kind'){state.q50SearchKind=a.dataset.kind;renderShell();}
 else if(action==='q50-export-search'){q50ExportSearch();}
 else if(action==='q50-preset'){const n=Number(a.dataset.months);if([6,12,24,60].includes(n)){state.q50Scenario.months=String(n);renderShell();}}
 else if(action==='currency-pin-toggle'){const pendingSave=togglePinnedCurrency(a.dataset.currency);q54RefreshFavoritesUI();await pendingSave;q52UpdateCurrencyDisplay();q54RefreshFavoritesUI();toast(isPinnedCurrency(a.dataset.currency)?gt('ارز به پین‌ها اضافه شد.','Currency pinned.'):gt('ارز از پین‌ها برداشته شد.','Currency unpinned.'));}
else if(action==='q62-pin-scroll'){
 const scroller=a.closest('.q60-top-pins')?.querySelector('.q53-currency-pills');
 if(scroller){const delta=(a.dataset.direction==='next'?-1:1)*Math.max(180,scroller.clientWidth*.6);scroller.scrollBy({left:delta,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
}
else if(action==='currency-pick'){await q53SetDisplayCurrency(a.dataset.currency);}
else if(action==='q46-density'){state.data.settings.q46Density=state.data.settings.q46Density==='compact'?'comfortable':'compact';await persist();renderShell();}
 else if(action==='q46-export'){q46ExportLedger();}
 else if(action==='q45-range'){const n=Number(a.dataset.range);if(n===6||n===12){state.intelligenceRange=n;renderShell();}}
 else if(action==='q45-privacy'){state.privacy=!state.privacy;renderShell();}
 else if(action==='toggle-menu'){state.menu=!state.menu;renderShell()}
 else if(action==='close-menu'){state.menu=false;renderShell()}
 else if(action==='gold-new-buy')goldTradeModal('buy');
  else if(action==='gold-new-sell')goldTradeModal('sell');
  else if(action==='gold-new-opening')goldTradeModal('opening');
  else if(action==='gold-refresh')await refreshGoldRates({force:true,silent:false});
  else if(action==='gold-delete-trade'){if(goldDeleteTrade(id)){await persist();renderShell();toast('عملیات طلا و گردش مرتبط حذف شد.')}}
  else if(action==='new-custom-reminder')reminderModal();
 else if(action==='edit-custom-reminder')reminderModal(id);
 else if(action==='reminder-complete-custom')await completeCustomReminder(id);
 else if(action==='reminder-reactivate-custom')await reactivateCustomReminder(id);
 else if(action==='remove-custom-reminder')await removeCustomReminder(id);
 else if(action==='reminder-show-completed'){state.reminderShowCompleted=!state.reminderShowCompleted;renderShell();}
 else if(action==='reminder-toggle-all'){state.reminderAll=!state.reminderAll;renderShell();}
 else if(action==='reminder-snooze'){state.data.settings.reminderSnoozed=state.data.settings.reminderSnoozed||{};state.data.settings.reminderSnoozed[a.dataset.key]=today();await persist();renderShell();toast('تا فردا پنهان شد.');}
 else if(action==='reminder-open'){state.page=a.dataset.type==='check'?'checks':'debts';renderShell();window.scrollTo(0,0);}
 else if(action==='reminder-browser-enable'){await enableBrowserReminders();}
 else if(action==='reminder-browser-disable'){state.data.settings.browserReminders=false;await persist();renderShell();toast('اعلان مرورگر خاموش شد؛ یادآورهای داخل برنامه فعال هستند.');}
 else if(action==='pin-lock')engagePinLock();
 else if(action==='pin-setup')pinModal('set');
 else if(action==='pin-disable')pinModal('disable');
 else if(action==='check-image-preview')previewCheckImage(id,a.dataset.side);
 else if(action==='close-check-image')document.getElementById('check-image-root').innerHTML='';
 else if(action==='remove-check-image'){const side=a.dataset.side;if(!['front','back'].includes(side))return;state.checkImagesRemoved[side]=true;a.closest('.check-image-field')?.querySelector('.check-image-existing')?.remove();toast('تصویر هنگام ذخیره چک حذف می‌شود.');}
 else if(action==='account-ledger')accountLedgerModal(id);
  else if(action==='new-check')checkModal();else if(action==='edit-check')checkModal(id);else if(action==='clear-check')checkClearModal(id);else if(action==='check-filter'){state.checkFilter=a.dataset.value;renderShell();}else if(action==='check-status'){await changeCheckStatus(id,a.dataset.status);}else if(action==='new-recurring')recurringModal();else if(action==='edit-recurring')recurringModal(id);else if(action==='post-recurring')await postRecurring(id);else if(action==='new-goal')goalModal();else if(action==='edit-goal')goalModal(id);else if(action==='goal-adjust')goalMoveModal(id,a.dataset.kind);else if(action==='goal-remove-move'){await removeGoalMovement(id,a.dataset.sub,a.dataset.method);}else if(action==='encrypted-backup')encryptedBackupModal();
  else if(action==='fx-refresh'){await refreshFxRates({force:true,silent:false});}
  else if(action==='new-tx')txModal();else if(action==='edit-tx'){const t=ws().transactions.find(x=>x.id===id);if(t?.sourceDebtId)throw Error('گردش اولیه از بخش طلب‌ها و بدهی‌ها مدیریت می‌شود.');if(t?.goalId)throw Error('انتقال مرتبط با پس‌انداز را از بخش اهداف پس‌انداز مدیریت کن.');if(t?.goldTradeId)throw Error('تراکنش کیف پول طلا را از همان بخش مدیریت کن.');txModal(id);}else if(action==='new-account')accountModal();else if(action==='edit-account')accountModal(id);else if(action==='new-debt')debtModal();else if(action==='edit-debt')debtModal(id);else if(action==='settle')settlementModal(id);else if(action==='new-budget')budgetModal();else if(action==='edit-budget')budgetModal(id);else if(action==='new-category')categoryModal();else if(action==='close-modal')closeModal();else if(action==='remove-receipt'){state.receiptRemoved=true;const preview=a.closest('.receipt-preview');preview.innerHTML='رسید فعلی حذف خواهد شد.'}
 else if(action==='debt-filter'){state.debtFilter=a.dataset.value;renderShell()}
 else if(action.startsWith('delete-'))await deleteAction(a);
 else if(action==='csv')csvExport();else if(action==='backup')await jsonBackup();else if(action==='import')document.getElementById('backup-file')?.click();else if(action==='receipt')receiptOpen(id);else if(action==='print')window.print();
 }catch(e){console.error(e);toast(e.message||'خطایی رخ داد.')}}
/* 5.2 — currency updates are local DOM patches, not a complete shell rebuild.
 * The new presentation is still built by the existing finance renderers. Only the
 * visible text/attributes are reconciled; original ledger amounts are untouched. */
let q52CurrencyRevision=0;
const q52MoneyParents='.q50-sensitive,.q50-vp-value,.q50-gold-stat b,.q50-metric strong,.v4-master-number,.v4-asset-mini b,.v4-kpi b,.v4-dash-balance,.v24-main-amount,.w3-stat-amount,.w3-stat-value,.report-value,.account-tile strong,.fx-currency-picker strong,[data-hy-count]';
function q52Numeric(source){
 const clean=String(source).trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[٬,\s\u00a0]/g,'').replace(/٫/g,'.').replace(/[−﹣]/g,'-');
 if(!/^[+-]?\d+(?:\.\d+)?$/.test(clean))return null;
 const n=Number(clean);return Number.isFinite(n)&&Math.abs(n)<1e17?{value:n,decimals:Math.min(6,(clean.split('.')[1]||'').length)}:null;
}
function q52AnimateNumericText(node, oldText, newText, revision){
 const a=q52Numeric(oldText),b=q52Numeric(newText);
 if(!a||!b||a.value===b.value||effectiveFx()==='off'||document.visibilityState==='hidden'){
  node.nodeValue=newText;return;
 }
 const format=new Intl.NumberFormat(locale()==='en'?'en-US':'fa-IR',{minimumFractionDigits:b.decimals,maximumFractionDigits:b.decimals});
 const duration=effectiveFx()==='full'?650:410;
 let start=null;
 const frame=t=>{
  if(!node.parentNode||revision!==q52CurrencyRevision){return;}
  if(start===null)start=t;
  const progress=Math.min(1,(t-start)/duration),ease=1-Math.pow(1-progress,3);
  node.nodeValue=progress>=1?newText:format.format(a.value+(b.value-a.value)*ease);
  if(progress<1)requestAnimationFrame(frame);
 };
 requestAnimationFrame(frame);
}
function q52Reconcile(oldNode,newNode,revision){
 if(!oldNode||!newNode)return;
 if(oldNode.nodeType!==newNode.nodeType||oldNode.nodeName!==newNode.nodeName){oldNode.replaceWith(newNode.cloneNode(true));return;}
 if(oldNode.nodeType===3){
  if(oldNode.nodeValue!==newNode.nodeValue){
   const parent=oldNode.parentElement;
   if(parent?.closest(q52MoneyParents))q52AnimateNumericText(oldNode,oldNode.nodeValue,newNode.nodeValue,revision);
   else oldNode.nodeValue=newNode.nodeValue;
  }
  return;
 }
 if(oldNode.nodeType!==1)return;
 // A targeted tree morph preserves existing focused selects, header, navigation and scroll.
 for(const a of [...oldNode.attributes])if(!newNode.hasAttribute(a.name))oldNode.removeAttribute(a.name);
 for(const a of [...newNode.attributes])if(oldNode.getAttribute(a.name)!==a.value)oldNode.setAttribute(a.name,a.value);
 if(oldNode instanceof HTMLInputElement){
  if(oldNode!==document.activeElement&&oldNode.type!=='file')oldNode.value=newNode.value;
  if(oldNode.type==='checkbox'||oldNode.type==='radio')oldNode.checked=newNode.checked;
 }
 if(oldNode instanceof HTMLTextAreaElement&&oldNode!==document.activeElement)oldNode.value=newNode.value;
 if(oldNode instanceof HTMLSelectElement)oldNode.value=newNode.value;
 const next=[...newNode.childNodes],before=[...oldNode.childNodes];
 const n=Math.max(before.length,next.length);
 for(let i=0;i<n;i++){
  if(before[i]&&next[i])q52Reconcile(before[i],next[i],revision);
  else if(next[i])oldNode.appendChild(next[i].cloneNode(true));
  else if(before[i])before[i].remove();
 }
}
function q52UpdateCurrencyDisplay(){
 const target=document.querySelector('.v4-content');if(!target)return renderShell();
 const originalScroll=window.scrollY;
 const template=document.createElement('template');template.innerHTML=q65Scoped(()=>renderPage());
 const revision=++q52CurrencyRevision;
 const oldChildren=[...target.childNodes],newChildren=[...template.content.childNodes];
 const count=Math.max(oldChildren.length,newChildren.length);
 for(let i=0;i<count;i++){
  if(oldChildren[i]&&newChildren[i])q52Reconcile(oldChildren[i],newChildren[i],revision);
  else if(newChildren[i])target.appendChild(newChildren[i].cloneNode(true));
  else if(oldChildren[i])oldChildren[i].remove();
 }
 // All currency selectors refer to the same display currency, including Settings.
 for(const picker of document.querySelectorAll('select[data-action-change="currency"]'))picker.value=ws().reportCurrency;
 target.classList.remove('q52-currency-shift');void target.offsetWidth;
 if(effectiveFx()!=='off')target.classList.add('q52-currency-shift');
 // Keep the viewport steady unless the new content is shorter than its old scroll extent.
 const doc=document.documentElement,priorBehavior=doc.style.scrollBehavior;doc.style.scrollBehavior='auto';window.scrollTo(0,Math.min(originalScroll,Math.max(0,doc.scrollHeight-window.innerHeight)));doc.style.scrollBehavior=priorBehavior;
}

async function handleChange(ev){if(state.locked)return;const el=ev.target;
 if(el.id==='gold-trade-currency'){const select=document.getElementById('gold-trade-account');if(select)select.innerHTML=goldAccountSelector(el.value);return;}if(el.id==='tx-type'||el.id==='tx-from'||el.id==='tx-to'){updateTxModal();return}
  if(el.id==='goal-booking'){const fields=document.getElementById('goal-transfer-fields');if(fields)fields.hidden=el.value!=='transfer';return;}
  if(el.id==='recurring-type'){const select=document.getElementById('recurring-category');if(select)select.innerHTML=(ws().categories[el.value]||[]).map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('');return;}
 if(el.name==='date'&&el.closest('#tx-form')){const target=document.querySelector('#tx-form .date-persian');if(target)target.textContent=fmtDate(el.value)}
 if(['checkFrontFile','checkBackFile'].includes(el.name)&&el.closest('#check-form')){const label=el.closest('.check-image-field')?.querySelector('.check-image-filename');if(label)label.textContent=el.files?.[0]?.name||'';return;}
 if(el.name==='receiptFile'&&el.closest('#tx-form')){const lab=document.querySelector('#tx-form .file-label');if(lab)lab.textContent=el.files?.[0]?.name||'برای پیوست تصویر رسید یا PDF اینجا بزن'}
 if(el.id==='backup-file'){const selected=el.files?.[0];el.value='';try{await restoreFile(selected)}catch(e){console.error(e);toast('بازیابی انجام نشد: '+e.message)}return}
 if(el.dataset.actionChange==='theme'){state.data.settings.theme=el.value;await persist();renderShell()}
 if(el.dataset.actionChange==='reminder-days'){state.data.settings.reminderDays=REMINDER_CHOICES.includes(Number(el.value))?Number(el.value):7;await persist();renderShell();return;}
 if(el.dataset.actionChange==='fx-mode'){if(!['auto','manual'].includes(el.value))return;state.data.settings.fxMode=el.value;await persist();renderShell();if(el.value==='auto')refreshFxRates({force:true,silent:false}).catch(()=>{});return;}
 if(el.dataset.actionChange==='currency'){if(!Object.prototype.hasOwnProperty.call(CURRENCIES,el.value))return;await q53SetDisplayCurrency(el.value);return;}
  if(el.dataset.actionChange==='fx-market-base'){if(!CURRENCIES[el.value])return;state.data.settings.fxMarketBase=el.value;await persist();q52UpdateCurrencyDisplay();return;}
 if(el.dataset.actionChange==='report-month'){if(/^\d{4}-\d{2}$/.test(el.value)){state.reportMonth=el.value;renderShell()}}
 if(el.dataset.filter){state.filter[el.dataset.filter]=el.value;state.txVisibleLimit=100;renderShell()}}
let filterTimer;
function handleInput(ev){if(state.locked)return;const el=ev.target;if(el.hasAttribute('data-q50-search')){state.q50SearchQuery=el.value;const result=document.getElementById('q50-results');if(result)result.innerHTML=q50ExplorerResultRows();return;}if(el.hasAttribute('data-q50-scenario')){const name=el.dataset.q50Scenario;if(['initial','monthly','months'].includes(name)){state.q50Scenario[name]=el.value;const target=document.getElementById('q50-scenario-results');if(target)target.innerHTML=q50ScenarioResults();}return;}if(el.hasAttribute('data-command-search')){updateCommandResults(el.value);return;}if(el.dataset.fxMarketSearch!==undefined){state.fxMarketQuery=el.value;updateFxMarketResults();return;}if(el.dataset.jalaliInput){checkJalaliSync(el);return;} if(el.dataset.calendarDisplay){syncCalendarField(el);return;} if(el.hasAttribute('data-guide-search')){state.guideQuery=el.value;updateGuideResults();return}if(el.dataset.filter==='q'){state.filter.q=el.value;state.txVisibleLimit=100;clearTimeout(filterTimer);filterTimer=setTimeout(()=>{const focused=document.activeElement===el,sel=focused?el.selectionStart:null;renderShell();if(focused){const input=document.querySelector('[data-filter=q]');input?.focus();if(sel!==null)input?.setSelectionRange(sel,sel)}},230)}}
window.QabileBankDemo={receive:bankInsertMessage,version:APP_VERSION};
/* Hesabyar 7.6: Android native bridge in the same closure as ledger state. */
const nativeSmsInFlight=new Set();
window.HesabyarLocalAndroid = /HesabyarAndroid\/1\.0/.test(navigator.userAgent) ? Object.freeze({
 start(){prompt('HESABYAR_PERMISSION','');},
 async receive(payload){
  const id=String(payload?.id||'');
  if(!/^[a-f0-9]{64}$/.test(id)||state.locked||!state.data||nativeSmsInFlight.has(id))return;
  if(typeof payload.message!=='string'||payload.message.length>2500||typeof payload.sender!=='string'||payload.sender.length>80||!Number.isSafeInteger(payload.receivedAt)||payload.receivedAt<1577836800000||payload.receivedAt>Date.now()+86400000)return;
  nativeSmsInFlight.add(id);
  try{
   try{
    await bankInsertMessage(payload.message,'android-local',payload.sender,payload.receivedAt);
   }catch(e){
    const reason=String(e?.message||'');
    // Only permanently unprocessable/duplicate messages are acknowledged.
    // Storage or unexpected errors must remain encrypted in Android's queue.
    if(!/قبلاً دریافت شده|پیام کوتاه|عملیات مالی قابل تشخیص نیست|مبلغ تراکنش مشخص نیست|پیام امنیتی|طولانی است/.test(reason))throw e;
   }
   prompt('HESABYAR_ACK',id);
  }catch(e){console.warn('Hesabyar: SMS remains queued for retry',String(e?.message||'').slice(0,100));}
  finally{nativeSmsInFlight.delete(id);}
 }
}) : null;

async function init(){try{idb=await dbOpen();const storedData=await dbGet();lastSeenRevision=Number.isSafeInteger(storedData?.__qabile_revision)?storedData.__qabile_revision:0;const isFirstVisit=!storedData;lastConfirmedJSON=storedData?JSON.stringify(storedData):null;state.data=ensureDataDefaults(storedData||newData());if(!state.data?.workspaces?.personal||!state.data.workspaces.business)throw Error('ساختار داده معتبر نیست.');if(!state.data.settings)state.data.settings={theme:'dark'};if(!state.data.workspaces.personal.budgets)state.data.workspaces.personal.budgets=[];if(!state.data.workspaces.business.budgets)state.data.workspaces.business.budgets=[];for(const w of Object.values(state.data.workspaces)){for(const key of ['checks','recurring','goals','customReminders'])if(!Array.isArray(w[key]))w[key]=[];if(!w.goldWallet||typeof w.goldWallet!=='object'||Array.isArray(w.goldWallet))w.goldWallet={lots:[],trades:[]};for(const k of ['lots','trades'])if(!Array.isArray(w.goldWallet[k]))w.goldWallet[k]=[];if(!Array.isArray(w.bankInbox))w.bankInbox=[];}state.data.settings.theme=({dark:'night',light:'studio',burgundy:'sage'}[state.data.settings.theme]||state.data.settings.theme);state.data.settings.theme=THEME_OPTIONS.map(t=>t[0]).includes(state.data.settings.theme)?state.data.settings.theme:'studio';state.data.settings.language=state.data.settings.language==='en'?'en':'fa';state.data.settings.calendar=CALENDAR_IDS.includes(state.data.settings.calendar)?state.data.settings.calendar:(state.data.settings.language==='en'?'gregorian':'persian');state.reportMonth=monthNow();state.data.settings.visualEffects=FX_MODES.includes(state.data.settings.visualEffects)?state.data.settings.visualEffects:'subtle';state.data.settings.fxToIRT=state.data.settings.fxToIRT&&typeof state.data.settings.fxToIRT==='object'&&!Array.isArray(state.data.settings.fxToIRT)?state.data.settings.fxToIRT:{};state.data.settings.fxMode=state.data.settings.fxMode==='manual'?'manual':'auto';state.data.settings.fxMarketBase=CURRENCIES[state.data.settings.fxMarketBase]?state.data.settings.fxMarketBase:'IRT';state.data.settings.goldMode=state.data.settings.goldMode==='manual'?'manual':'auto';if(!state.data.settings.goldRates||typeof state.data.settings.goldRates!=='object'||Array.isArray(state.data.settings.goldRates))state.data.settings.goldRates={};for(const key of ['fxAutoToIRT','fxAutoTimes','fxAutoStale','fxAutoChanges','fxGlobalUsdRates'])if(!state.data.settings[key]||typeof state.data.settings[key]!=='object'||Array.isArray(state.data.settings[key]))state.data.settings[key]={};state.data.settings.reminderDays=REMINDER_CHOICES.includes(Number(state.data.settings.reminderDays))?Number(state.data.settings.reminderDays):7;const invalidPIN=!!state.data.settings.pinLock&&!window.QabileSafety?.validPINRecord(state.data.settings.pinLock);if(invalidPIN)state.data.settings.pinLock=null;state.locked=!!state.data.settings.pinLock;if(state.locked)pinLockScreen();await persist();renderShell();if(invalidPIN)toast('PIN ذخیره‌شده آسیب دیده بود و برای جلوگیری از قفل دائمی غیرفعال شد. از اطلاعاتت پشتیبان بگیر و PIN جدید تنظیم کن.');document.addEventListener('click',handleClick);document.addEventListener('change',handleChange);document.addEventListener('input',handleInput);document.addEventListener('submit',async e=>{if(e.target.id==='pin-unlock-form'){e.preventDefault();const btn=e.target.querySelector('button[type=submit]');if(btn)btn.disabled=true;try{await unlockPinFromForm(e.target)}catch(error){pinLockScreen(error.message||'خطا در بررسی PIN')}finally{if(btn?.isConnected)btn.disabled=false}return;}if(state.locked){e.preventDefault();return;}const form=e.target.closest('[data-form]');if(!form)return;e.preventDefault();const submit=form.querySelector('button[type=submit]');submit.disabled=true;const original=JSON.stringify(state.data);try{await saveForm(form)}catch(error){state.data=JSON.parse(original);toast(error.message||'ثبت انجام نشد.');console.error(error);if(submit.isConnected)submit.disabled=false}});document.addEventListener('keydown',e=>{if(state.locked)return;if(e.key==='Tab'&&state.modal){
  const root=document.querySelector('#modal-root .modal');if(root){const available=[...root.querySelectorAll('button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length&&el.getAttribute('aria-hidden')!=='true');
   if(available.length){const first=available[0],last=available[available.length-1];if(e.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){e.preventDefault();first.focus();}}}
  return;
 }if(e.key==='Escape'&&document.activeElement?.hasAttribute('data-q50-search')){e.preventDefault();document.activeElement.value='';state.q50SearchQuery='';const results=document.getElementById('q50-results');if(results)results.innerHTML=q50ExplorerResultRows();return;}if(e.key==='Escape'){if(state.tourActive)endTour();else if(document.getElementById('guide-welcome-root')?.innerHTML)dismissGuideWelcome();else if(state.modal)closeModal();else if(state.menu){state.menu=false;renderShell()}}if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='p'){e.preventDefault();state.privacy=!state.privacy;renderShell();}if(e.ctrlKey&&e.key==='Enter'&&state.modal){const form=document.querySelector('#modal-root form');form?.requestSubmit()}});if(window.matchMedia){const mq=window.matchMedia('(prefers-reduced-motion: reduce)');mq.addEventListener?.('change',syncVisualEffects);}if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});if(isFirstVisit&&!state.data.settings.guideIntroSeen&&!state.locked)showGuideWelcome();document.addEventListener('hesabyar:migration-backup',openMigrationBackup);document.dispatchEvent(new Event('hesabyar:migration-ready'));bankRestoreConnection().catch(e=>console.warn('Bank pairing:',e.message));if(!state.locked)browserReminder().catch(()=>{});if(!state.locked)refreshFxRates({silent:true}).catch(()=>{});if(!state.locked)refreshGoldRates({silent:true}).catch(()=>{});setInterval(()=>{if(!document.hidden&&!state.locked&&fxMode()==='auto')refreshFxRates({silent:true}).catch(()=>{});},FX_INTERVAL_MS);setInterval(()=>{if(!document.hidden&&!state.locked)refreshGoldRates({silent:true}).catch(()=>{});},GOLD_REFRESH_MS);setInterval(()=>{if(!document.hidden&&!state.locked)browserReminder().catch(()=>{});},60*1000);setInterval(()=>{if(!document.hidden&&!state.locked&&bankBridgeConnection.url&&Date.now()-bankBridgeConnection.lastPoll>45000)bankSync().catch(()=>{});},45000);document.addEventListener('visibilitychange',()=>{if(document.hidden){state.backgroundAt=Date.now();return;}if(state.data.settings.pinLock&&state.backgroundAt&&Date.now()-state.backgroundAt>2*60*1000){engagePinLock();}else if(!state.locked){browserReminder().catch(()=>{});if(fxMode()==='auto')refreshFxRates({silent:true}).catch(()=>{});refreshGoldRates({silent:true}).catch(()=>{});if(bankBridgeConnection.url)bankSync({silent:true}).catch(()=>{});}});window.addEventListener('online',()=>{if(bankBridgeConnection.url&&!state.locked)bankSync({silent:true}).catch(()=>{})});window.addEventListener('resize',()=>{if(state.tourActive)requestAnimationFrame(updateTourOverlay)});window.addEventListener('scroll',()=>{if(state.tourActive)requestAnimationFrame(updateTourOverlay)},{passive:true});
 }catch(e){console.error(e);document.getElementById('app').innerHTML=`<div class="loading-screen" style="padding:30px"><h1>خطا در دسترسی به فضای ذخیره‌سازی</h1><p style="margin-top:12px;color:var(--muted)">لطفاً برنامه را در یک مرورگر معمولی، خارج از حالت خصوصی، و ترجیحاً از طریق یک وب‌سایت HTTPS باز کن. ${esc(e.message)}</p></div>`}}
init();
})();
