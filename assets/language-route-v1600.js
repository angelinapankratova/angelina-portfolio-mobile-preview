/* ANGELINA v1.6.5 — URL-based locale routing. English is the default. Mobile EN remains unchanged. */
(() => {
  'use strict';
  const script=document.currentScript;
  if (!script) return;
  const root=new URL('../',script.src);
  const desktop=matchMedia('(min-width: 761px)');
  function sync() {
    const here=new URL(location.href);
    if (here.origin!==root.origin || !here.pathname.startsWith(root.pathname)) return;
    const rel=here.pathname.slice(root.pathname.length).replace(/index\.html$/,'');
    const isRu=rel==='ru' || rel.startsWith('ru/');
    const page=(isRu?rel.replace(/^ru\/?/,''):rel).replace(/^\/+/, '');
    // Preserve the agreed English-only mobile version.
    if (!desktop.matches) {
      if (isRu) {const to=new URL(page,root);to.search=here.search;to.searchParams.delete('lang');to.hash=here.hash;location.replace(to.href);}
      return;
    }
    const requested=here.searchParams.get('lang');
    // The URL, not a remembered browser preference, determines the locale.
    // Opening any English URL always defaults to EN. Explicit RU URLs stay RU.
    const target=(requested==='en'||requested==='ru')?requested:(isRu?'ru':'en');
    const shouldRu=target==='ru';
    if (shouldRu!==isRu) {
      const to=new URL((shouldRu?'ru/':'')+page,root);to.search=here.search;to.searchParams.delete('lang');to.hash=here.hash;
      location.replace(to.href);return;
    }
    if (requested==='en'||requested==='ru') {
      here.searchParams.delete('lang');try{history.replaceState(history.state,'',here.href);}catch(_){}
    }
  }
  sync();
  if (desktop.addEventListener) desktop.addEventListener('change',sync);else desktop.addListener(sync);
  addEventListener('pageshow',sync);
})();
