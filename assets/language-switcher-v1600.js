/* Only the homepage has the desktop Language Switcher. */
(() => {
  'use strict';
  const bar=document.querySelector('[data-desktop-language-switcher]');
  const hero=document.querySelector('.hero');
  const footer=document.querySelector('.site-footer');
  if (!bar||!hero||!footer) return;
  const desktop=matchMedia('(min-width: 761px)');
  const links=[...bar.querySelectorAll('a[data-language-choice]')];
  const restoreKey='angelina-desktop-language-scroll-v1';
  const current=document.documentElement.lang==='ru'?'ru':'en';
  let raf=0;
  function paint() {
    raf=0;
    const vh=innerHeight;
    const headerH=document.querySelector('.site-header')?.getBoundingClientRect().height||40;
    const visible=desktop.matches&&(hero.getBoundingClientRect().bottom>headerH||footer.getBoundingClientRect().top<vh-24||scrollY<2);
    bar.classList.toggle('is-hidden',!visible);
    bar.setAttribute('aria-hidden',String(!visible));
    for (const a of links) {if(visible)a.removeAttribute('tabindex');else a.tabIndex=-1;}
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(paint);}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('pageshow',schedule);
  document.fonts?.ready?.then(schedule).catch(()=>{});
  for (const a of links) a.addEventListener('click',e=>{
    if(!desktop.matches||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(a.dataset.languageChoice===current){e.preventDefault();return;}
    const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    const footerVisible=footer.getBoundingClientRect().top<innerHeight-24;
    try {sessionStorage.setItem(restoreKey,JSON.stringify({lang:a.dataset.languageChoice,ratio:max>0?scrollY/max:0,atFooter:footerVisible}));} catch(_){}
  });
  // Language choice reloads the localized home, not its media. Preserve the viewed section.
  try {
    const pending=JSON.parse(sessionStorage.getItem(restoreKey)||'null');
    if(pending&&pending.lang===current&&desktop.matches){
      sessionStorage.removeItem(restoreKey);
      const restore=()=>{const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);window.scrollTo({top:pending.atFooter?max:Math.round(max*Math.max(0,Math.min(1,pending.ratio||0))),behavior:'instant'});paint();};
      requestAnimationFrame(restore);
    }
  }catch(_){}
  paint();
})();
