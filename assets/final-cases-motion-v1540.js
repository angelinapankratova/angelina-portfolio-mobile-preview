/* Angelina Pankratova / Portfolio v6 — mobile media loading update v1.5.3. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('#site-header');
  const hero = document.querySelector('#hero-scroll-content');
  const fadeSections = Array.from(document.querySelectorAll('.scroll-fade'));
  const viewport = matchMedia('(max-width:760px)');
  const mobileViewport = viewport.matches;
  const responsive = document.currentScript?.hasAttribute('data-responsive-gallery');
  const isNewMobileCase = mobileViewport &&
    document.body.matches('.page-21vek, .page-jecole, .page-ryki, .page-bonfesto, .page-paritetbank, .page-final-mobile');
  const mobileCase = mobileViewport &&
    document.body.matches('.page-chuh, .page-novabev, .page-21vek, .page-jecole, .page-ryki, .page-bonfesto, .page-paritetbank, .page-final-mobile');
  const loopVideos = Array.from(document.querySelectorAll('.loop-video')).filter(video =>
    isNewMobileCase ? Boolean(video.closest('.mobile-case')) : !video.closest('.mobile-case')
  );

  // Start fetching and decoding lossless mobile case images before they enter the viewport.
  // The original 3x WebP files remain untouched; this only changes loading priority.
  if ((mobileCase || responsive) && 'IntersectionObserver' in window) {
    const caseImages = Array.from(document.querySelectorAll('.mobile-case img[loading="lazy"]'));
    if (caseImages.length) {
      const imagePrefetchObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const image = entry.target;
          image.fetchPriority = 'low';
          image.loading = 'eager';
          if (typeof image.decode === 'function') image.decode().catch(() => {});
          imagePrefetchObserver.unobserve(image);
        }
      }, { rootMargin: '900px 0px', threshold: 0.01 });
      caseImages.forEach(image => imagePrefetchObserver.observe(image));
    }
  }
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
  if (mainVideo) mainVideo.preload = mobileCase ? 'none' : 'metadata';
  if (mainVideo && playButton) {
    const hideLaunch = () => {playButton.hidden=true;};
    mainVideo.addEventListener('play', hideLaunch);
    mainVideo.addEventListener('playing', hideLaunch);
    mainVideo.addEventListener('ended',()=>{playButton.hidden=false;});
    playButton.addEventListener('click',async()=>{
      try {
        if (mainVideo.readyState === 0) mainVideo.load();
        await mainVideo.play();
        hideLaunch();
      }
      catch(e) { hideLaunch(); mainVideo.controls = true; console.warn('Use the video controls to play.',e); }
    });
  }

  // Short gallery films. Desktop playback is unchanged. On mobile case pages,
  // only the most visible loop plays; one following loop may load metadata ahead.
  if ('IntersectionObserver' in window) {
    function observeMobile(loopVideos) {
      let activeMobileVideo = null;
      let mobileVideoFrame = 0;
      const prepareMobileVideo = (video, preload = 'auto') => {
        const source = video && (video.dataset.mobileSrc || video.dataset.src);
        if (!video || video.dataset.mobileLoaded === 'true' || !source) return;
        video.preload = preload;
        video.muted = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.src = source;
        video.dataset.mobileLoaded = 'true';
        video.load();
      };
      const syncMobileVideos = () => {
        mobileVideoFrame = 0;
        if (responsive && !viewport.matches) return;
        if (window.__ANGELINA_MANUAL_VIDEO_ACTIVE === true) {
          loopVideos.forEach(video => video.pause());
          activeMobileVideo = null;
          return;
        }
        if (document.hidden) {
          loopVideos.forEach(video => video.pause());
          activeMobileVideo = null;
          return;
        }
        const vh = window.innerHeight || document.documentElement.clientHeight;
        const visible = loopVideos.map(video => {
          const rect = video.getBoundingClientRect();
          const visibleHeight = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
          const ratio = visibleHeight / Math.max(1, rect.height);
          const centerDistance = Math.abs((rect.top + rect.bottom) / 2 - vh * 0.52);
          return { video, rect, ratio, centerDistance };
        }).filter(item => item.ratio >= 0.18)
          .sort((a, b) => b.ratio - a.ratio || a.centerDistance - b.centerDistance);

        // On tall phones the penultimate CHUH loop can stay nearer the
        // centre even at the end of the document. Let the last loop play then.
        const atEnd = responsive && document.body.classList.contains('page-chuh') &&
          window.scrollY + vh >= document.documentElement.scrollHeight - 1;
        const last = loopVideos[loopVideos.length - 1];
        const nextActive = atEnd && visible.some(item => item.video === last)
          ? last : (visible.length ? visible[0].video : null);
        if (activeMobileVideo && activeMobileVideo !== nextActive) activeMobileVideo.pause();
        activeMobileVideo = nextActive;

        loopVideos.forEach(video => {
          if (video !== activeMobileVideo && !video.paused) video.pause();
        });

        if (activeMobileVideo) {
          prepareMobileVideo(activeMobileVideo, 'auto');
          const requestedVideo = activeMobileVideo;
          const playPromise = requestedVideo.play();
          if (playPromise && playPromise.catch) {
            playPromise.catch(error => {
              if (activeMobileVideo === requestedVideo && (!error || error.name !== 'AbortError')) requestedVideo.controls = true;
            });
          }
        }

        // Prepare animation loops well before they enter the viewport.
        // Two upcoming animations may download in advance; only the visible loop plays.
        const activeIndex = activeMobileVideo ? loopVideos.indexOf(activeMobileVideo) : -1;
        const upcomingVideos = loopVideos.slice(activeIndex + 1).filter(video => {
          if (video.dataset.mobileLoaded === 'true') return false;
          const rect = video.getBoundingClientRect();
          return rect.bottom > -vh && rect.top < vh * 4.5;
        });
        const upcomingAnimations = upcomingVideos
          .filter(video => video.classList.contains('mc-gif-video'))
          .slice(0, 2);
        upcomingAnimations.forEach(video => prepareMobileVideo(video, 'auto'));

        const upcomingFilm = upcomingVideos.find(video =>
          !video.classList.contains('mc-gif-video')
        );
        if (upcomingFilm) prepareMobileVideo(upcomingFilm, 'metadata');
      };
      const scheduleMobileVideoSync = () => {
        if (mobileVideoFrame) return;
        mobileVideoFrame = requestAnimationFrame(syncMobileVideos);
      };
      document.addEventListener('angelina:manual-video-state', scheduleMobileVideoSync);
      const mobileVideoObserver = new IntersectionObserver(scheduleMobileVideoSync, {
        rootMargin: '220px 0px',
        threshold: [0, .18, .35, .65]
      });
      loopVideos.forEach(video => {
        video.preload = 'none';
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        mobileVideoObserver.observe(video);
      });
      window.addEventListener('scroll', scheduleMobileVideoSync, { passive: true });
      window.addEventListener('resize', scheduleMobileVideoSync, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (responsive && !viewport.matches) return;
        if (document.hidden) {
          loopVideos.forEach(video => video.pause());
          activeMobileVideo = null;
        } else {
          scheduleMobileVideoSync();
        }
      });
      scheduleMobileVideoSync();
      return scheduleMobileVideoSync;
    }
    function observeDesktop(loopVideos) {
      // Original desktop behavior: all short films start near the viewport and pause offscreen.
      const videos = new IntersectionObserver(entries=>{
        for (const e of entries) {
          const video=e.target;
          if (responsive && viewport.matches) continue;
          if (e.isIntersecting) {
            if (video.dataset.src && !video.src) {video.src=video.dataset.src; video.load();}
            const playing=video.play();if (playing?.catch) playing.catch(()=>{});
          } else video.pause();
        }
      }, {rootMargin:'180px 0px 180px 0px',threshold:0});
      loopVideos.forEach(v=>videos.observe(v));
      return videos;
    }
    if (responsive) {
      // Only the new RU pages opt in. CHUH has one shared gallery, the
      // other projects use a separate set of mobile frames.
      const all = Array.from(document.querySelectorAll('video.loop-video'));
      const desktopLoops = all.filter(v => !v.closest('.mobile-case'));
      const mobileLoops = document.querySelector('.mobile-case')
        ? all.filter(v => v.closest('.mobile-case')) : desktopLoops;
      let syncMobile, desktopObserver;
      function watchLayout() {
        desktopObserver?.disconnect();
        for (const video of document.querySelectorAll('video')) {
          if (!video.paused && !video.getClientRects().length) video.pause();
        }
        if (viewport.matches) {
          if (syncMobile) syncMobile();
          else syncMobile = observeMobile(mobileLoops);
        } else {
          desktopObserver = observeDesktop(desktopLoops);
        }
      }
      viewport.addEventListener('change', watchLayout);
      watchLayout();
    } else if (mobileCase) observeMobile(loopVideos);
    else observeDesktop(loopVideos);
  } else {
    if (mobileCase) {
      let activeMobileVideo = null;
      const syncMobileFallback = () => {
        if (window.__ANGELINA_MANUAL_VIDEO_ACTIVE === true) {
          loopVideos.forEach(video => video.pause());
          activeMobileVideo = null;
          return;
        }
        const vh = window.innerHeight || document.documentElement.clientHeight;
        const candidates = loopVideos.map(video => {
          const rect = video.getBoundingClientRect();
          const visibleHeight = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
          return { video, ratio: visibleHeight / Math.max(1, rect.height), distance: Math.abs((rect.top + rect.bottom) / 2 - vh * .52) };
        }).filter(item => item.ratio >= .18).sort((a,b)=>b.ratio-a.ratio || a.distance-b.distance);
        const next = candidates[0]?.video || null;
        if (activeMobileVideo && activeMobileVideo !== next) activeMobileVideo.pause();
        activeMobileVideo = next;
        loopVideos.forEach(video => { if (video !== next) video.pause(); });
        if (next) {
          const source = next.dataset.mobileSrc || next.dataset.src;
          if (source && !next.src) { next.src = source; next.load(); }
          next.muted = true;
          next.loop = true;
          next.playsInline = true;
          const playing = next.play(); if (playing?.catch) playing.catch(()=>{next.controls = true;});
        }
      };
      window.addEventListener('scroll', syncMobileFallback, {passive:true});
      window.addEventListener('resize', syncMobileFallback, {passive:true});
      syncMobileFallback();
    } else {
      loopVideos.forEach(v=>{if(v.dataset.src)v.src=v.dataset.src;v.muted=true;v.loop=true;v.play().catch(()=>{});});
    }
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
