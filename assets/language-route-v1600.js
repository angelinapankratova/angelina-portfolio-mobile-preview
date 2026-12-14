/* ANGELINA v1.6.0 — desktop locale routing. Mobile EN remains unchanged. */
(() => {
  'use strict';
  const script=document.currentScript;
  if (!script) return;
  const root=new URL('../',script.src);
  const desktop=matchMedia('(min-width: 761px)');
  const key='angelina-desktop-language-v1';
  const pref=()=>{try{return localStorage.getItem(key);}catch(_){return null;}};
  const save=v=>{try{localStorage.setItem(key,v);}catch(_){}};
  function sync() {
    const here=new URL(location.href);
    if (here.origin!==root.origin || !here.pathname.startsWith(root.pathname)) return;
    const rel=here.pathname.slice(root.pathname.length).replace(/index\.html$/,'');
    const isRu=rel==='ru' || rel.startsWith('ru/');
    const page=(isRu?rel.replace(/^ru\/?/,''):rel).replace(/^\/+/, '');
    // Never change the current language preference or any agreed EN content on mobile.
    if (!desktop.matches) {
      if (isRu) {const to=new URL(page,root);to.search=here.search;to.searchParams.delete('lang');to.hash=here.hash;location.replace(to.href);}
      return;
    }
    const requested=here.searchParams.get('lang');
    let target;
    if (requested==='en'||requested==='ru') {target=requested;save(target);}
    else if (isRu) {target='ru';save(target);}
    else {target=pref()==='ru'?'ru':'en';}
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
