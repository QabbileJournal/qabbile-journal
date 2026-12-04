/* QABBILE JOURNAL · Evidence engine (pure, deterministic, no network / no user data logging)
   The bootstrap is a descriptive re-sampling exercise, NOT a forecast. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.QabbileEdge=api;
})(typeof window!=='undefined'?window:null,function(){'use strict';
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
 function percentile(arr,p){if(!arr.length)return null;const xs=arr.slice().sort((a,b)=>a-b),k=(xs.length-1)*Math.max(0,Math.min(1,p)),lo=Math.floor(k),hi=Math.ceil(k);return xs[lo]+(xs[hi]-xs[lo])*(k-lo)}
 function wilson(wins,count){if(!count)return null;const z=1.959963984540054,ph=wins/count,z2=z*z,den=1+z2/count,c=(ph+z2/(2*count))/den,h=z*Math.sqrt((ph*(1-ph)+z2/(4*count))/count)/den;return [Math.max(0,c-h),Math.min(1,c+h)]}
 function maxDrawdown(xs){let sum=0,peak=0,maximum=0;for(const x of xs){sum+=x;peak=Math.max(peak,sum);maximum=Math.max(maximum,peak-sum)}return maximum}
 function countLosingStreak(xs){let current=0,worst=0;for(const x of xs){current=x<0?current+1:0;worst=Math.max(worst,current)}return worst}
 function seedFor(xs){let h=2166136261>>>0;for(const x of xs){const value=Math.round(x*100000);h=Math.imul(h^value,16777619)>>>0;}return h||0x12345678}
 function rng(seed){let s=seed>>>0;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}}
 function simulate(multiples,options={}){
  const horizon=Math.min(100,Math.max(10,Number(options.horizon)||30)),count=Math.min(1000,Math.max(100,Number(options.paths)||400));
  if(multiples.length<30)return null;
  const source=multiples.slice(-5000),random=rng(seedFor(source)),ends=[],dds=[],losing=[];
  for(let i=0;i<count;i++){
   let total=0,peak=0,drawdown=0,streak=0,worst=0;
   for(let j=0;j<horizon;j++){
    const r=source[Math.floor(random()*source.length)];total+=r;peak=Math.max(peak,total);drawdown=Math.max(drawdown,peak-total);streak=r<0?streak+1:0;worst=Math.max(worst,streak)
   }
   ends.push(total);dds.push(drawdown);losing.push(worst)
  }
  return {method:'historical-R-resampling',horizon,paths:count,sampleSize:source.length,sourceTruncated:multiples.length>source.length,
   ending:{p10:percentile(ends,.10),p50:percentile(ends,.50),p90:percentile(ends,.90)},
   drawdown:{median:percentile(dds,.50),p90:percentile(dds,.90)},
   lossStreak:{median:percentile(losing,.50),p90:percentile(losing,.90)},
   negativePaths:ends.filter(x=>x<0).length/count,
   histogram:histogram(ends,18)}
 }
 function histogram(values,bins){if(!values.length)return [];
  let min=Math.min(...values),max=Math.max(...values);if(min===max){min-=1;max+=1}
  const step=(max-min)/bins,heights=Array(bins).fill(0);
  for(const x of values)heights[Math.min(bins-1,Math.floor((x-min)/step))]++;
  return heights.map((count,i)=>({from:min+i*step,to:min+(i+1)*step,count}));
 }
 function analyze(trades){
  const all=Array.isArray(trades)?trades:[],closed=all.filter(t=>t&&t.status==='closed'&&finite(t.netPnl));
  const chronological=closed.slice().sort((a,b)=>String(a.exitTime||a.entryTime||'').localeCompare(String(b.exitTime||b.entryTime||'')));
  const withRisk=chronological.filter(t=>finite(t.risk)&&t.risk>0);
  const rs=withRisk.map(t=>t.netPnl/t.risk).filter(finite);
  const missed=withRisk.filter(t=>t.netPnl<(-1.25*t.risk)),wins=closed.filter(t=>t.netPnl>0).length;
  const yes=chronological.filter(t=>t.discipline==='yes'),no=chronological.filter(t=>t.discipline==='no');
  const byGroup=xs=>({count:xs.length,meanR:mean(xs.filter(t=>finite(t.risk)&&t.risk>0).map(t=>t.netPnl/t.risk)),net:xs.reduce((s,t)=>s+t.netPnl,0)});
  const actions=[];
  if(!closed.length)actions.push({kind:'data',title:'اولین نتیجه واقعی',evidence:'هنوز معامله بسته‌شده با سود/زیان ثبت نشده است.',action:'یک معامله واقعی ثبت کن؛ اعداد نمایشی در آمار وارد نمی‌شوند.'});
  if(closed.length&&withRisk.length<closed.length)actions.push({kind:'data',title:'ریسک اولیه ناقص',evidence:`${closed.length-withRisk.length} معامله از ${closed.length} معامله بسته‌شده، ریسک اولیه معتبر ندارند.`,action:'در پرونده معاملات، ریسک اولیه دلاری را تکمیل کن تا مقایسه بر حسب R معتبر شود.'});
  if(missed.length)actions.push({kind:'risk',title:'زیان فراتر از ریسک اولیه',evidence:`${missed.length} مورد با زیان بیشتر از ۱٫۲۵ برابر ریسک برنامه‌ریزی‌شده ثبت شده است.`,action:'حد ضرر، لغزش قیمت و اندازه پوزیشن این معاملات را در میز بازبینی بررسی کن.'});
  const unreviewed=chronological.filter(t=>t.reviewStatus!=='reviewed');
  if(unreviewed.length)actions.push({kind:'review',title:'پرونده‌های بدون بازبینی',evidence:`${unreviewed.length} معامله بسته‌شده هنوز درس و اقدام اصلاحی ثبت‌شده ندارند.`,action:'هر معامله را از صف بازبینی کامل کن؛ نتیجه مثبت هم به بازبینی نیاز دارد.'});
  if(no.length>=5)actions.push({kind:'discipline',title:'معاملات خارج از پلن',evidence:`${no.length} معامله با برچسب «خارج از پلن» وجود دارد؛ مجموع نتیجه آن‌ها ${Number(byGroup(no).net.toFixed(2))} دلار است.`,action:'شرایط مشترک این معاملات را با معاملات طبق پلن مقایسه کن؛ ارتباط آماری الزاماً علت نیست.'});
  if(closed.length<30)actions.push({kind:'sample',title:'اندازه نمونه محدود',evidence:`فقط ${closed.length} معامله دارای نتیجه ثبت شده است.`,action:'از نتیجه‌گیری قطعی و شبیه‌سازی مسیرهای آینده با نمونه کم خودداری کن.'});
  if(!actions.length)actions.push({kind:'review',title:'بازبینی منظم داده‌ها',evidence:`${closed.length} معامله بسته‌شده در مجموعه انتخابی ثبت شده است.`,action:'برنامه و خروج از پلن را هر هفته با نتایج تازه بررسی کن.'});
  return {totalTrades:all.length,closedCount:closed.length,validRiskCount:rs.length,missingRiskCount:closed.length-rs.length,
   winRate:closed.length?wins/closed.length:null,wilson95:wilson(wins,closed.length),
   averageR:mean(rs),medianR:percentile(rs,.50),p10R:percentile(rs,.10),p90R:percentile(rs,.90),
   maxDrawdownR:maxDrawdown(rs),longestLossStreak:countLosingStreak(rs),riskBreaches:missed.length,
   discipline:{yes:byGroup(yes),no:byGroup(no),unmarked:closed.length-yes.length-no.length},
   reviewed:closed.length-unreviewed.length,actions,scenario:simulate(rs),statisticalNote:'بازه ویلسون ۹۵٪ فقط عدم قطعیت آماری نرخ برد را نشان می‌دهد؛ معاملات مستقل و نماینده فرض می‌شوند. شبیه‌سازی، بازنمونه‌گیری از داده تاریخی است و پیش‌بینی نیست.'};
 }
 return Object.freeze({analyze,simulate,percentile,wilson,maxDrawdown,countLosingStreak});
});
