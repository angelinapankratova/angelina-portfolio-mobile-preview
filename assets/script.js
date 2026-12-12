/* Angelina Pankratova / Portfolio v6 — reversible, scroll-linked motion. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('#site-header');
  const hero = document.querySelector('#hero-scroll-content');
  const fadeSections = Array.from(document.querySelectorAll('.scroll-fade'));
  const loopVideos = Array.from(document.querySelectorAll('.loop-video'));
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const t = clamp(v); return t*t*(3-2*t); };

  // Directly tied to scroll position, so the movement is reversible in both directions.
  // The visual fades before it exits above and while it enters from below.
  function visibility(rect, vh) {
    const enter = ease((vh * .97 - rect.top) / (vh * .38));
    const exit = ease((rect.bottom - vh * .025) / (vh * .28));
    return enter * exit;
  }
  function updateScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    header?.classList.toggle('is-scrolled', y > 0);
    if (hero) {
      // The entire first screen slowly fades away; scrolling up restores it.
      const alpha = reduced ? 1 : 1 - ease((y - 5) / 460);
      hero.style.opacity = String(alpha);
      hero.style.transform = reduced ? 'none' : `translate3d(0,${(-20 * (1-alpha)).toFixed(2)}px,0)`;
    }
    if (!reduced) {
      const vh = window.innerHeight;
      for (const el of fadeSections) {
        const alpha = visibility(el.getBoundingClientRect(), vh);
        el.style.setProperty('--scroll-opacity', alpha.toFixed(3));
      }
    }
  }
  let scheduled = false;
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; updateScroll(); });
  }
  window.addEventListener('scroll', scheduleUpdate, {passive:true});
  window.addEventListener('resize', scheduleUpdate, {passive:true});
  window.addEventListener('pageshow', scheduleUpdate);
  updateScroll();

  // Letter-by-letter entrance for hero and contact; stays typographically identical to Figma.
  function splitLetters(root) {
    if (!root) return [];
    const letters = [];
    const textNodes = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    for (const textNode of textNodes) {
      const fragment = document.createDocumentFragment();
      for (const char of Array.from(textNode.textContent || '')) {
        if (/\s/.test(char)) { fragment.appendChild(document.createTextNode(char)); continue; }
        const span = document.createElement('span');
        span.className = 'reveal-letter';
        span.textContent = char;
        fragment.appendChild(span);
        letters.push(span);
      }
      textNode.replaceWith(fragment);
    }
    return letters;
  }
  function revealLetters(letters, delay = 0, stagger = 53) {
    if (reduced) { letters.forEach(s => s.classList.add('is-visible')); return 0; }
    letters.forEach((s,i) => setTimeout(() => s.classList.add('is-visible'), delay + i*stagger));
    return delay + letters.length*stagger + 520;
  }
  const heroTitle = document.querySelector('.hero-title.letter-animate');
  if (heroTitle) {
    const letters = splitLetters(heroTitle);
    const total = revealLetters(letters,120,56);
    const redIDot = heroTitle.querySelector('.red-i-dot');
    if (redIDot) setTimeout(() => redIDot.classList.add('is-visible'), reduced ? 0 : 350);
    const skills = Array.from(document.querySelectorAll('.skill-pill'));
    const order = skills.map((_,i)=>i);
    for (let i=order.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    order.forEach((index,i)=>setTimeout(()=>skills[index].classList.add('is-visible'), reduced ? 0 : total + 90 + i*135));
  }

  // Contact title is letter-animated once it appears; position-linked alpha handles reverse fade.
  const contact = document.querySelector('.contact-title.letter-animate');
  if (contact) {
    const letters = splitLetters(contact);
    let timers = [];
    let active = false;
    const setActive = visible => {
      if (active === visible) return;
      active = visible;
      timers.forEach(clearTimeout); timers=[];
      if (!visible) letters.forEach(s=>s.classList.remove('is-visible'));
      else if (reduced) letters.forEach(s=>s.classList.add('is-visible'));
      else letters.forEach((s,i)=>timers.push(setTimeout(()=>s.classList.add('is-visible'),i*55)));
    };
    if ('IntersectionObserver' in window && !reduced) {
      const observer = new IntersectionObserver(entries=>entries.forEach(e=>setActive(e.isIntersecting)), {threshold:.10});
      observer.observe(contact);
    } else setActive(true);
  }

  // CHUH main player: original MP4 is hosted with the site. Native controls remain
  // available for pause, volume, time scrubbing, replay and fullscreen.
  const mainVideo = document.querySelector('#chuh-main-video');
  const playButton = document.querySelector('.main-film-play');
  if (mainVideo && playButton) {
    const hideLaunch = () => {playButton.hidden=true;};
    mainVideo.addEventListener('play', hideLaunch);
    mainVideo.addEventListener('playing', hideLaunch);
    mainVideo.addEventListener('ended',()=>{playButton.hidden=false;});
    playButton.addEventListener('click',async()=>{
      try { await mainVideo.play(); hideLaunch(); }
      catch(e) { hideLaunch(); mainVideo.controls = true; console.warn('Use the video controls to play.',e); }
    });
  }

  // Short gallery films: no sound, start when near the viewport, pause when far away.
  if ('IntersectionObserver' in window) {
    const videos = new IntersectionObserver(entries=>{
      for (const e of entries) {
        const video=e.target;
        if (e.isIntersecting) {
          if (video.dataset.src && !video.src) {video.src=video.dataset.src; video.load();}
          const playing=video.play();if (playing?.catch)playing.catch(()=>{});
        } else video.pause();
      }
    }, {rootMargin:'180px 0px 180px 0px',threshold:0});
    loopVideos.forEach(v=>videos.observe(v));
  } else {
    loopVideos.forEach(v=>{if(v.dataset.src)v.src=v.dataset.src;v.muted=true;v.loop=true;v.play().catch(()=>{});});
  }

  // Draft case routes do not open a broken page.
  let toastTimer;
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-upcoming]');
    if(!link)return;
    event.preventDefault();
    const toast=document.querySelector('#upcoming-toast');if(!toast)return;
    toast.textContent=`${link.dataset.upcoming} — project page coming soon`;
    toast.classList.add('is-visible'); clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.classList.remove('is-visible'),2200);
  });
})();
