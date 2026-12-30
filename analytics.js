// Basic consent mode. Nothing is queued or downloaded from Google before opt-in.
(() => {
  'use strict';
  const id = 'G-S0HQLYZSD8';
  const key = 'lazycat.analytics.v1';
  const lifetime = 180 * 86400;
  const canonical = new URL(document.querySelector('link[rel="canonical"]').href);
  const live = location.origin === 'https://lazycatinteractive.com' && canonical.origin === location.origin;
  const eligible = !canonical.pathname.includes('/embers-of-war/');
  const language = document.documentElement.lang;
  const group = canonical.pathname.includes('/small-world-big-grudges/') ? 'jianghu' : 'studio';
  const notice = document.querySelector('#consent');
  const panel = document.querySelector('#privacy');
  const status = panel.querySelector('[role="status"]');
  const initial = status.textContent;
  const disable = 'ga-disable-' + id;
  let enabled = false;
  let expiryTimer;
  function read() {
    try {
      const item = JSON.parse(localStorage.getItem(key));
      if (item && ['yes','no'].includes(item.value) && item.until > Date.now()) return item;
      if (item) localStorage.removeItem(key);
    } catch {}
    return null;
  }
  function erase() {
    if (!live) return;
    for (const name of ['_ga','_ga_' + id.slice(2)]) {
      for (const domain of ['', '; Domain=lazycatinteractive.com']) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + domain;
      }
    }
  }
  function gtag() { window.dataLayer.push(arguments); }
  function track(name, attributes = {}) {
    if (enabled) gtag('event', name, {site_language:language,content_group:group,...attributes});
  }
  function start() {
    if (!live || !eligible || enabled || window[disable] === true) return;
    enabled = true;
    const query = new URLSearchParams(location.search);
    for (const k of ['utm_source','utm_medium','utm_campaign','utm_content']) {
      const v = query.get(k);
      if (v && /^[a-z0-9_-]{1,64}$/i.test(v)) canonical.searchParams.set(k,v);
    }
    // A container can read the browser URL independently of the config command.
    if (location.search !== canonical.search) {
      try { history.replaceState(history.state,'',location.pathname+canonical.search+location.hash); }
      catch { enabled=false; status.textContent=status.dataset.error; return; }
    }
    let ref = '';
    try {
      const base = new URL(document.referrer);
      if (/^https?:$/.test(base.protocol)) ref = base.origin + '/';
    } catch {}
    window.dataLayer = window.dataLayer || [];
    gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
    gtag('consent','update',{analytics_storage:'granted'});
    gtag('js',new Date());
    // Use only the tag's automatic page view. Explicit parameters on interactions
    // ensure that language is available even if the tag ignores global defaults.
    gtag('set',{site_language:language,content_group:group,page_location:canonical.href,page_referrer:ref});
    gtag('config',id,{
      page_location:canonical.href, page_referrer:ref,
      allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_expires:lifetime, cookie_update:false, cookie_flags:'SameSite=Lax;Secure'
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    script.onerror = () => { if (enabled) status.textContent = status.dataset.error; };
    document.head.append(script);
  }
  function apply(item) {
    clearTimeout(expiryTimer);
    notice.hidden = !!item || !eligible || location.protocol === 'file:';
    status.textContent = item ? status.dataset[item.value] : initial;
    if (item) {
      const check = () => {
        const remaining = item.until - Date.now();
        if (remaining <= 0) apply(read());
        else expiryTimer = setTimeout(check,Math.min(remaining,2e9));
      };
      check();
    }
    if (item?.value === 'yes') start();
    else {
      const wasEnabled = enabled;
      enabled = false;
      if (wasEnabled) window[disable] = true;
      erase();
      // Remove the loaded analytics library and pending UI listeners completely.
      if (wasEnabled) location.reload();
    }
  }
  for (const button of document.querySelectorAll('.privacy-open')) {
    button.addEventListener('click',()=>panel.showModal());
  }
  panel.querySelector('.privacy-head button').addEventListener('click',()=>panel.close());
  for (const button of document.querySelectorAll('[data-choice]')) {
    button.addEventListener('click',()=>{
      const item = {value:button.dataset.choice, until:Date.now()+lifetime*1000};
      try { localStorage.setItem(key,JSON.stringify(item)); }
      catch { try { localStorage.removeItem(key); } catch {} }
      if (panel.open) panel.close();
      apply(item);
    });
  }
  window.addEventListener('storage',e=>{ if (!e.key || e.key===key) apply(read()); });
  window.addEventListener('pageshow',e=>{ if (e.persisted) apply(read()); });
  apply(read());
  if (!eligible || !live) return;

  function steam(e) {
    if (e.defaultPrevented || (e.type==='auxclick' && e.button!==1)) return;
    const a = e.target.closest('a[href]');
    if (!a || a.origin!=='https://store.steampowered.com' || a.pathname!=='/app/5899560/') return;
    track('steam_click',{link_position:a.closest('.hero')?'hero':a.closest('#faq')?'faq':'details'});
  }
  document.addEventListener('click',steam);
  document.addEventListener('auxclick',steam);
  for (const el of document.querySelectorAll('.questions details')) {
    el.addEventListener('toggle',()=>{ if (el.open) track('faq_open',{content_id:el.id}); });
  }
  const screenshot = document.querySelector('figure img');
  screenshot?.addEventListener('load',()=>{
    const number = screenshot.src.match(/-(\d+)\.webp$/);
    if (number && screenshot.closest('dialog')?.open && !screenshot.closest('figure').hidden)
      track('screenshot_view',{content_id:'shot_'+number[1]});
  });
  const video = document.querySelector('video');
  if (!video) return;
  let started = false, last = 0;
  const seen = new Set();
  function reset() { started=false; last=0; seen.clear(); }
  video.addEventListener('emptied',reset);
  video.addEventListener('playing',()=>{
    if (started || !enabled) return;
    started=true;
    last=video.currentTime;
    track('trailer_start');
  });
  video.addEventListener('seeked',()=>{ last=video.currentTime; });
  video.addEventListener('timeupdate',()=>{
    if (!started || video.seeking || !video.duration) return;
    const now = video.currentTime;
    for (const n of [25,50,75]) {
      const threshold = video.duration*n/100;
      if (last<threshold && now>=threshold && !seen.has(n)) {
        seen.add(n);
        track('trailer_'+n);
      }
    }
    last=now;
  });
  video.addEventListener('ended',()=>{ if (started) track('trailer_complete'); reset(); });
})();
