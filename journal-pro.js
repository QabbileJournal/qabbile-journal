/* QABBILE JOURNAL PRO 3.4 · navigation, command search and dashboard calendar.
   No storage writes, external requests or changes to trading calculations. */
(() => {
  'use strict';
  const PAGE_INFO = [
    ['home','نمای کلی','نمایی روشن از عملکرد و تصمیم‌های معاملاتی','خانه داشبورد عملکرد'],
    ['entry','ثبت معامله','ثبت ورود، خروج، دلیل تصمیم و نتیجه','ورود معامله جدید ثبت'],
    ['ledger','دفتر معاملات','جستجو، فیلتر و پرونده معاملات','آرشیو معاملات تاریخچه'],
    ['calendar','تقویم عملکرد','نتیجه معاملات در روزهای مختلف','تقویم عملکرد روزانه'],
    ['analytics','گزارش عملکرد','آمار سود و زیان و تحلیل نتایج','تحلیل آمار گزارش'],
    ['edge3dashboard','داشبورد پیشرفته','روند سرمایه، کیفیت معاملات و بازده','داشبورد نمودار پیشرفته'],
    ['edge2','تحلیل الگوها','شناسایی الگوهای تکرارشونده معاملات','رادار الگو تحلیل'],
    ['edge3strategy','استراتژی‌ها','مقایسه ستاپ‌ها و مدیریت قوانین','استراتژی ستاپ'],
    ['edge3coach','مربی معاملاتی','مرور رفتار و پایبندی به برنامه','مربی هوشمند بازبینی'],
    ['liveMarket','بازار زنده','واچ‌لیست و نمایش قیمت مرجع','بازار قیمت زنده طلا فارکس کریپتو'],
    ['edge2risk','مدیریت ریسک','ماشین‌حساب اندازه موقعیت و حد ضرر','ریسک مدیریت سرمایه'],
    ['mind','ذهنیت و انضباط','چک‌لیست و یادداشت‌های معامله‌گری','ذهنیت دیسیپلین'],
    ['edge2import','ورود گزارش معاملات','انتقال معاملات از فایل‌های سازگار','ایمپورت csv mt5 انتقال'],
    ['vault','حساب‌ها و پشتیبان','مدیریت حساب، ذخیره و بازیابی داده‌ها','گاوصندوق تم حساب پشتیبان']
  ];
  const byId = id => document.getElementById(id);
  const pageIds = new Set(PAGE_INFO.map(x => x[0]));
  const rail = document.querySelector('.journal-rail');
  const overlay = byId('journalSearchOverlay');
  const input = byId('journalSearchInput');
  const drawerBackdrop = byId('journalDrawerBackdrop');
  const more = byId('journalMobileMore');
  const menu = byId('openJournalMenu');
  let originalShowPage = typeof showPage === 'function' ? showPage : null;
  let navigatingHistory = false;

  function activePage() { return document.querySelector('.screen.active')?.id || 'home'; }
  function updateBreadcrumb(page) {
    const info = PAGE_INFO.find(x => x[0] === page);
    if (!info) return;
    if (byId('currentPageLabel')) byId('currentPageLabel').textContent = info[1];
    if (byId('currentPageHint')) byId('currentPageHint').textContent = info[2];
    document.title = 'ژورنال قبیله | ' + info[1] + ' — EDGE LAB 3.4';
    const section = byId(page);
    for (const item of document.querySelectorAll('.journal-nav-item')) {
      const selected = item.dataset.page === page;
      item.classList.toggle('active', selected);
      if (selected) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
  }
  function openDrawer() {
    rail?.classList.add('is-open');
    if (drawerBackdrop) drawerBackdrop.hidden = false;
    menu?.setAttribute('aria-expanded', 'true');
    more?.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    rail?.classList.remove('is-open');
    if (drawerBackdrop) drawerBackdrop.hidden = true;
    menu?.setAttribute('aria-expanded', 'false');
    more?.setAttribute('aria-expanded', 'false');
  }
  function openSearch() {
    closeDrawer();
    if (!overlay) return;
    overlay.hidden = false;
    input.value = '';
    drawSearchResults('');
    window.requestAnimationFrame(() => input.focus());
  }
  function closeSearch() {
    if (overlay) overlay.hidden = true;
    if (input) input.value = '';
  }
  function drawSearchResults(text) {
    const target = byId('journalSearchResults');
    if (!target) return;
    const q = String(text || '').trim().toLocaleLowerCase('fa');
    const found = PAGE_INFO.filter(x => (x[1] + ' ' + x[2] + ' ' + x[3]).toLocaleLowerCase('fa').includes(q));
    target.replaceChildren();
    if (!found.length) {
      const message = document.createElement('p');
      message.className = 'journal-search-empty';
      message.textContent = 'بخشی با این عنوان پیدا نشد.';
      target.append(message);
      return;
    }
    for (const [page, title, detail] of found) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.page = page;
      const label = document.createElement('span');
      const strong = document.createElement('strong');
      const small = document.createElement('small');
      strong.textContent = title;
      small.textContent = detail;
      label.append(strong, small);
      const arrow = document.createElement('span'); arrow.textContent = '↖';
      button.append(label, arrow);
      target.append(button);
    }
  }

  if (originalShowPage) {
    showPage = function (page) {
      if (!byId(page)?.classList.contains('screen')) return;
      originalShowPage(page);
      if (activePage() !== page) return; // respect unsaved-form protection
      updateBreadcrumb(page);
      closeDrawer();
      closeSearch();
      if (!navigatingHistory) {
        const fragment = '#/journal/' + page;
        if (location.hash !== fragment) history.pushState({journalPage:page},'',fragment);
      }
    };
  }
  function getHashPage() {
    const m = location.hash.match(/^#\/journal\/([A-Za-z0-9]+)$/);
    return m && pageIds.has(m[1]) ? m[1] : null;
  }
  window.addEventListener('popstate', () => {
    const page = getHashPage() || 'home';
    navigatingHistory = true;
    try { if (typeof showPage === 'function') showPage(page); }
    finally { navigatingHistory = false; }
  });

  function miniCalendar() {
    const root = byId('journalMonthGrid');
    if (!root) return;
    const now = new Date();
    // Persian calendar days align with the user's displayed Persian month.
    // Convert its first day to a Gregorian Date only to look up ISO trade dates.
    const persianParts = date => {
      const p = new Intl.DateTimeFormat('en-US-u-ca-persian', {year:'numeric', month:'numeric', day:'numeric'}).formatToParts(date);
      return Object.fromEntries(p.filter(x => ['year','month','day'].includes(x.type)).map(x => [x.type, Number(x.value)]));
    };
    const todayJ = persianParts(now);
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (todayJ.day - 1),12);
    const dateFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {month:'long',year:'numeric'});
    const monthName = byId('journalMonthName');
    if (monthName) monthName.textContent = 'خلاصه معاملات در ' + dateFormatter.format(now);
    const pnl = new Map(), count = new Map();
    try {
      const all = (typeof data !== 'undefined' && Array.isArray(data.trades)) ? data.trades : [];
      all.forEach(trade => {
        if (!trade || typeof trade.entryTime !== 'string' || trade.status !== 'closed') return;
        const date = trade.entryTime.slice(0,10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
        const value = Number(trade.netPnl);
        if (!Number.isFinite(value)) return;
        pnl.set(date, (pnl.get(date)||0) + value);
        count.set(date, (count.get(date)||0) + 1);
      });
    } catch (e) { /* journal has not loaded its stored data yet */ }
    root.replaceChildren();
    const weekdays = ['ش','ی','د','س','چ','پ','ج'];
    for (const wd of weekdays) {const tag=document.createElement('span'); tag.className='jp-dayname';tag.textContent=wd;root.append(tag);}
    const first = firstOfMonth.getDay();
    for(let i=0;i<((first+1)%7);i++){const empty=document.createElement('div');empty.className='jp-day jp-empty';root.append(empty);}
    let end = 0;
    for(let d=1;d<=31;d++){
      const greg = new Date(firstOfMonth.getFullYear(),firstOfMonth.getMonth(),firstOfMonth.getDate() + d - 1,12);
      if(persianParts(greg).month!==todayJ.month) break;
      end=d;
      const key=`${greg.getFullYear()}-${String(greg.getMonth()+1).padStart(2,'0')}-${String(greg.getDate()).padStart(2,'0')}`;
      const amount=pnl.get(key)||0;
      const cell=document.createElement('button');cell.type='button';cell.dataset.page='calendar';
      cell.className='jp-day'+(count.has(key)?(amount>0?' is-win':amount<0?' is-loss':''):'')+(d===todayJ.day?' is-today':'');
      const number=document.createElement('strong');number.textContent=new Intl.NumberFormat('fa-IR').format(d);
      cell.append(number);
      if(count.has(key)){
        const price=document.createElement('span');
        price.textContent=(amount>0?'+':'')+amount.toLocaleString('en-US',{maximumFractionDigits:0})+'$';
        cell.append(price);
        cell.title=`${key} · ${count.get(key)} معامله بسته‌شده، ${amount.toFixed(2)} دلار`;
      } else cell.title=key+' · بدون معامله بسته‌شده';
      root.append(cell);
    }
  }

  menu?.addEventListener('click',()=>rail?.classList.contains('is-open')?closeDrawer():openDrawer());
  more?.addEventListener('click',()=>rail?.classList.contains('is-open')?closeDrawer():openDrawer());
  drawerBackdrop?.addEventListener('click',closeDrawer);
  byId('journalSearchToggle')?.addEventListener('click',openSearch);
  byId('journalSearchClose')?.addEventListener('click',closeSearch);
  overlay?.addEventListener('click',e=>{if(e.target===overlay)closeSearch();});
  input?.addEventListener('input',()=>drawSearchResults(input.value));
  document.addEventListener('click',e=>{
    const route = e.target.closest('[data-page],[data-new]');
    if(route && !overlay?.hidden && overlay?.contains(route)) closeSearch();
    if(route && rail?.contains(route)) closeDrawer();
    if(route?.hasAttribute('data-new')) closeDrawer();
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k') {e.preventDefault();overlay.hidden?openSearch():closeSearch();}
    if(e.key==='Escape'){closeSearch();closeDrawer();}
    if(!overlay.hidden && e.key==='Enter' && document.activeElement===input){const first=byId('journalSearchResults')?.querySelector('[data-page]');if(first){e.preventDefault();first.click();}}
  });

  // Make the daily grid follow journal edits/restores without touching the data store.
  const kpis=byId('homeStats');
  if(kpis){let scheduled=false;const obs=new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;miniCalendar();});});obs.observe(kpis,{childList:true});}
  miniCalendar();
  const requested=getHashPage();
  if(requested && requested!=='home' && typeof showPage==='function') {
    navigatingHistory=true;
    try { showPage(requested); } finally { navigatingHistory=false; }
  } else {
    updateBreadcrumb('home');
    if(!location.hash) history.replaceState({journalPage:'home'},'', '#/journal/home');
  }
})();
