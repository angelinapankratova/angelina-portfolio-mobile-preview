/* Mobile homepage controls. Existing desktop markup, links and motion stay intact. */
(() => {
  'use strict';
  if (!document.body.classList.contains('page-home')) return;

  const mobile = window.matchMedia('(max-width: 760px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const menuButton = document.getElementById('mobile-menu-toggle');
  const menu = document.getElementById('mobile-menu');
  const closeButton = menu?.querySelector('[data-menu-close]');
  const language = document.getElementById('mobile-language');
  const languageButton = document.getElementById('mobile-language-toggle');
  const languageOptions = document.getElementById('mobile-language-options');
  const header = document.getElementById('site-header');
  if (!menuButton || !menu || !closeButton || !language || !languageButton || !languageOptions) return;

  let languageOpen = false;
  let languageFrame = 0;
  let languageTimer = 0;
  let menuFrame = 0;
  let menuTimer = 0;
  let menuClosing = null;
  let finishMenuClosing = null;
  let previousFocus = null;
  let scrollLock = null;

  const focus = element => {
    if (element?.isConnected && !element.disabled) element.focus({preventScroll: true});
  };

  // Preserve keyboard focus cues without drawing them after a finger tap.
  document.body.dataset.mobileInput = 'pointer';
  document.addEventListener('pointerdown', () => {
    document.body.dataset.mobileInput = 'pointer';
  }, {capture: true, passive: true});
  document.addEventListener('keydown', event => {
    if (!event.metaKey && !event.ctrlKey && !event.altKey &&
        ['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' ','Escape'].includes(event.key)) {
      document.body.dataset.mobileInput = 'keyboard';
    }
  }, {capture: true});

  // Keep the mobile "fi" in one shaping/reveal span so the font supplies its
  // native ligature. Preserve both original elements for desktop and timers.
  (() => {
    const line = document.querySelector('.hero-second-line');
    if (!line) return;
    const letters = Array.from(line.querySelectorAll('.reveal-letter'));
    const index = letters.findIndex((letter, position) =>
      letter.textContent === 'f' &&
      letters.slice(position, position + 5).map(node => node.textContent).join('') === 'final');
    if (index < 0) return;
    const first = letters[index];
    const second = letters[index + 1];
    if (first.nextSibling !== second) return;
    let joined = false;

    function syncLigature() {
      if (mobile.matches === joined) return;
      if (mobile.matches) {
        first.textContent = 'fi';
        first.classList.add('mobile-fi-ligature');
        second.remove();
      } else {
        first.textContent = 'f';
        first.classList.remove('mobile-fi-ligature');
        first.after(second);
      }
      joined = mobile.matches;
    }
    mobile.addEventListener('change', syncLigature);
    window.addEventListener('pageshow', syncLigature);
    syncLigature();
  })();

  // The font's dot bounds are x=.055..215em, baseline-.740..-.578em.
  // Measure the live baseline so this works with inline spans and resized type.
  function alignMobileAccentDot() {
    if (!mobile.matches) return;
    const letter = document.querySelector('.hero-i .reveal-letter');
    if (!letter) return;
    const size = parseFloat(window.getComputedStyle(letter).fontSize);
    if (!(size > 0)) return;
    const marker = document.createElement('span');
    marker.style.cssText = 'display:inline-block;width:0;height:0;line-height:0;padding:0;border:0;vertical-align:baseline';
    letter.after(marker);
    const top = marker.getBoundingClientRect().top - letter.getBoundingClientRect().top - size * .740;
    marker.remove();
    letter.style.setProperty('--mobile-i-dot-top', `${top}px`);
  }
  alignMobileAccentDot();
  document.fonts?.ready?.then(alignMobileAccentDot).catch(() => {});
  document.fonts?.addEventListener?.('loadingdone', alignMobileAccentDot);
  window.addEventListener('resize', () => window.requestAnimationFrame(alignMobileAccentDot), {passive: true});

  // On mobile, keep the headline and skill groups fully opaque as they scroll.
  // Preserve the existing scroll translation and individual entrance animations.
  const heroContent = document.getElementById('hero-scroll-content');
  const heroTitle = document.querySelector('.hero-title');
  const heroSkills = document.querySelector('.skill-lines');
  let mobileHeroApplied = false;
  let heroFrame = 0;
  function paintMobileHero() {
    heroFrame = 0;
    if (!heroContent || !heroTitle || !heroSkills) return;
    if (!mobile.matches) {
      if (mobileHeroApplied) {
        [heroTitle, heroSkills].forEach(part => {
          part.style.removeProperty('opacity');
          part.style.removeProperty('transform');
        });
        mobileHeroApplied = false;
      }
      return;
    }
    mobileHeroApplied = true;
    heroContent.style.opacity = '1';
    heroContent.style.transform = 'none';
    const headerHeight = header?.getBoundingClientRect().height || 56;
    [heroTitle, heroSkills].forEach(part => {
      const progress = reducedMotion.matches ? 0 : Math.max(0, Math.min(1,
        (window.scrollY - (part.offsetTop - headerHeight)) / Math.max(1,part.offsetHeight)));
      const eased = progress * progress * (3 - 2 * progress);
      part.style.opacity = '1';
      part.style.transform = `translate3d(0,${-22 * eased}px,0)`;
    });
  }
  function scheduleMobileHero() {
    if (!heroFrame) heroFrame = window.requestAnimationFrame(paintMobileHero);
  }
  window.addEventListener('scroll', scheduleMobileHero, {passive: true});
  window.addEventListener('resize', scheduleMobileHero, {passive: true});
  window.addEventListener('pageshow', scheduleMobileHero);
  document.fonts?.ready?.then(scheduleMobileHero).catch(() => {});
  paintMobileHero();

  // Once-only mobile entrance on existing content layers. Never move a section
  // ancestor, header or dialog: layout, anchors and native scrolling stay intact.
  (() => {
    if (!('IntersectionObserver' in window)) return;
    const targets = Array.from(document.querySelectorAll([
      '.home-about .about-years',
      '.home-about .about-description',
      '.featured-project .section-kicker',
      '.featured-project .featured-copy',
      '.featured-project .featured-visual',
      '.other-projects .grid-meta',
      '.other-projects .grid-media',
      '.contact-title .motion-word',
      '.site-footer .footer-info',
      '.site-footer .footer-social-links',
      '.site-footer .back-top'
    ].join(',')));
    if (!targets.length) return;

    const seen = new WeakSet();
    const order = new Map(targets.map((target, index) => [target, index]));
    let observer = null;
    let generation = 0;
    let initialized = false;

    function reveal(target, delay = 0) {
      if (seen.has(target)) return;
      seen.add(target);
      target.style.setProperty('--mobile-reveal-delay', `${delay}ms`);
      target.classList.add('is-mobile-revealed');
      observer?.unobserve(target);
    }

    function clearRevealState() {
      observer?.disconnect();
      observer = null;
      document.body.classList.remove('mobile-scroll-active');
      targets.forEach(target => {
        target.classList.remove('mobile-scroll-item', 'is-mobile-revealed');
        target.style.removeProperty('--mobile-reveal-delay');
      });
    }

    function configureReveal(preserveVisible = initialized || window.scrollY > 0 || Boolean(window.location.hash)) {
      const currentGeneration = ++generation;
      clearRevealState();
      initialized = true;
      if (!mobile.matches || reducedMotion.matches) return;

      try {
        observer = new window.IntersectionObserver(entries => {
          if (currentGeneration !== generation || !mobile.matches || reducedMotion.matches) return;
          const incoming = entries.filter(entry => entry.isIntersecting && !seen.has(entry.target));
          incoming.sort((a, b) => order.get(a.target) - order.get(b.target));
          incoming.forEach((entry, index) => reveal(entry.target, Math.min(index * 65, 130)));
        }, {threshold: 0.01, rootMargin: '0px 0px -32px 0px'});

        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const headerHeight = header?.getBoundingClientRect().height || 56;
        targets.forEach(target => {
          target.classList.add('mobile-scroll-item');
          const rect = target.getBoundingClientRect();
          // Restored scroll, hash navigation and breakpoint changes must not
          // suddenly hide content the visitor is already reading.
          const alreadyPassed = rect.bottom <= headerHeight;
          const currentlyVisible = preserveVisible && rect.top < viewportHeight;
          if (seen.has(target) || alreadyPassed || currentlyVisible) {
            seen.add(target);
            target.classList.add('is-mobile-revealed');
          } else observer.observe(target);
        });
        // Hide pending targets only after the observer is successfully installed.
        document.body.classList.add('mobile-scroll-active');
        document.body.getBoundingClientRect();
      } catch (_) {
        // Progressive enhancement: failed observation must never hide content.
        ++generation;
        clearRevealState();
      }
    }

    // If an embedded browser delays IntersectionObserver, do not leave a
    // photograph or its label invisible. Reuse the same animation and order.
    let backup = 0;
    function checkMobileReveal() {
      backup = 0;
      if (!mobile.matches || reducedMotion.matches || document.hidden ||
          !document.body.classList.contains('mobile-scroll-active')) return;
      const inView = targets.filter(el => {
        if (seen.has(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width && Math.min(innerHeight - 32, r.bottom) - Math.max(0, r.top) >= r.height * .01;
      });
      inView.forEach((el,i) => reveal(el,Math.min(i*65,130)));
    }
    function ensureMobileReveal() {
      if (mobile.matches && !backup) backup = setTimeout(checkMobileReveal,120);
    }
    window.addEventListener('scroll', ensureMobileReveal, {passive:true});
    window.addEventListener('resize', ensureMobileReveal, {passive:true});
    window.addEventListener('pageshow', ensureMobileReveal);
    document.addEventListener('visibilitychange', ensureMobileReveal);

    document.addEventListener('focusin', event => {
      if (!document.body.classList.contains('mobile-scroll-active')) return;
      const target = event.target.closest?.('.mobile-scroll-item');
      if (target && order.has(target)) reveal(target);
    });
    mobile.addEventListener('change', () => configureReveal(true));
    reducedMotion.addEventListener('change', () => configureReveal(true));
    window.addEventListener('pagehide', () => {
      ++generation;
      clearRevealState();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) configureReveal(true);
    });
    configureReveal();
  })();

  function setLanguageOpen(open, returnFocus = false) {
    open = Boolean(open && mobile.matches && !menu.open);
    window.cancelAnimationFrame(languageFrame);
    window.clearTimeout(languageTimer);
    languageOpen = open;
    languageButton.setAttribute('aria-expanded', String(open));
    if (open) {
      languageOptions.hidden = false;
      languageOptions.inert = false;
      // Resolve the visible-but-collapsed state before changing the class. A
      // single rAF without this read can combine both states and skip animation.
      languageOptions.getBoundingClientRect();
      languageFrame = window.requestAnimationFrame(() => {
        if (languageOpen) language.classList.add('is-open');
      });
    } else {
      language.classList.remove('is-open');
      languageOptions.inert = true;
      const hide = () => { if (!languageOpen) languageOptions.hidden = true; };
      if (reducedMotion.matches || !mobile.matches || menu.open || languageOptions.hidden) hide();
      else languageTimer = window.setTimeout(hide, 180);
      if (returnFocus) focus(languageButton);
    }
  }

  function lockPageScroll() {
    if (scrollLock) return;
    const body = document.body;
    const html = document.documentElement;
    const properties = ['position', 'top', 'left', 'right', 'width', 'overflow'];
    scrollLock = {
      x: window.scrollX,
      y: window.scrollY,
      body: Object.fromEntries(properties.map(property => [property, body.style[property]])),
      htmlOverflow: html.style.overflow
    };
    // Fixed body also preserves the scroll position in mobile Safari.
    html.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `${-scrollLock.y}px`;
    body.style.left = `${-scrollLock.x}px`;
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';
  }

  function unlockPageScroll(keepOverflowLocked = false) {
    if (!scrollLock) return;
    const saved = scrollLock;
    if (!saved.positionRestored) {
      Object.entries(saved.body).forEach(([property, value]) => { document.body.style[property] = value; });
      saved.positionRestored = true;
      // Restore instantly even though ordinary anchor links scroll smoothly.
      window.scrollTo({left: saved.x, top: saved.y, behavior: 'instant'});
    }
    // During the fade-out, restore page geometry for the existing motion script
    // while continuing to prevent background scrolling until the dialog closes.
    document.documentElement.style.overflow = keepOverflowLocked ? 'hidden' : saved.htmlOverflow;
    if (!keepOverflowLocked) scrollLock = null;
  }

  function openMenu() {
    if (!mobile.matches || menu.open || menuClosing) return;
    setLanguageOpen(false);
    previousFocus = document.activeElement;
    lockPageScroll();
    menu.classList.remove('is-closing');
    menu.showModal();
    menuButton.setAttribute('aria-expanded', 'true');
    focus(closeButton);
    menu.getBoundingClientRect();
    menuFrame = window.requestAnimationFrame(() => {
      if (menu.open && !menuClosing) menu.classList.add('is-open');
    });
  }

  function closeMenu({returnFocus = true, immediate = false} = {}) {
    if (menuClosing) {
      if (immediate) finishMenuClosing?.();
      return menuClosing || Promise.resolve();
    }
    if (!menu.open) {
      unlockPageScroll();
      return Promise.resolve();
    }
    window.cancelAnimationFrame(menuFrame);
    let resolveClose;
    const completion = new Promise(resolve => { resolveClose = resolve; });
    menuClosing = completion;
    finishMenuClosing = () => {
      window.cancelAnimationFrame(menuFrame);
      window.clearTimeout(menuTimer);
      menu.removeEventListener('transitionend', onClosedTransition);
      menu.classList.remove('is-open', 'is-closing');
      menuButton.setAttribute('aria-expanded', 'false');
      if (menu.open) menu.close();
      unlockPageScroll();
      menuClosing = null;
      finishMenuClosing = null;
      if (returnFocus && mobile.matches) focus(previousFocus?.isConnected ? previousFocus : menuButton);
      resolveClose();
    };
    function onClosedTransition(event) {
      if (event.target === menu && (event.propertyName === 'transform' || event.propertyName === 'opacity')) {
        finishMenuClosing?.();
      }
    }
    // Restore the underlying page before revealing it. Its existing motion script
    // receives the scroll event while the opaque, modal menu still covers it.
    unlockPageScroll(true);
    if (immediate || reducedMotion.matches || !menu.classList.contains('is-open')) finishMenuClosing();
    else {
      menuFrame = window.requestAnimationFrame(() => {
        menu.classList.add('is-closing');
        menu.classList.remove('is-open');
        menu.addEventListener('transitionend', onClosedTransition);
        menuTimer = window.setTimeout(() => finishMenuClosing?.(), 470);
      });
    }
    return completion;
  }

  languageButton.addEventListener('click', () => setLanguageOpen(!languageOpen));
  languageButton.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' || !mobile.matches) return;
    event.preventDefault();
    setLanguageOpen(true);
    focus(languageOptions.querySelector('[data-language="en"]'));
  });
  // Follow the other language's real link. Choosing the current one just closes the list.
  // Keep the visible section for this single navigation, without remembering a locale.
  const scrollKey = 'angelina-mobile-switch-scroll';
  languageOptions.addEventListener('click', event => {
    const option = event.target.closest('[data-language]');
    if (!option || !mobile.matches) return;
    if (option.hasAttribute('aria-current')) {
      setLanguageOpen(false, true);
      return;
    }
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || (window.scrollY < 2 && !reducedMotion.matches)) return;
    const top = header.offsetHeight;
    const section = [...document.querySelectorAll('main > section[id]')].reverse()
      .find(el => el.getBoundingClientRect().top <= top + 1);
    const rect = section?.getBoundingClientRect();
    const position = {
      path: option.pathname, time: Date.now(), id: section?.id,
      offset: rect ? (top - rect.top) / rect.height : window.scrollY,
      end: window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
    };
    try { sessionStorage.setItem(scrollKey, JSON.stringify(position)); } catch (_) {}
  });
  try {
    const saved = JSON.parse(sessionStorage.getItem(scrollKey) || 'null');
    if (saved) sessionStorage.removeItem(scrollKey);
    if (saved && mobile.matches && location.pathname === saved.path && !location.hash &&
        Date.now() - saved.time < 30000) {
      // During a switch back to EN, the reduced-motion wildcard can transition
      // font-size for a fraction of a frame and give the fit routine a stale width.
      const fitTitle = reducedMotion.matches && document.documentElement.lang === 'en'
        ? document.querySelector('.contact-title') : null;
      if (fitTitle) {
        for (const part of [fitTitle, ...fitTitle.querySelectorAll('.motion-word-mask,.dot')])
          part.style.setProperty('transition', 'none', 'important');
      }
      const restore = () => {
        if (!mobile.matches) return;
        const section = saved.id && document.getElementById(saved.id);
        const rect = section && section.getBoundingClientRect();
        const top = saved.end ? document.documentElement.scrollHeight : rect ?
          window.scrollY + rect.top - header.offsetHeight + rect.height * saved.offset : saved.offset;
        window.scrollTo({top, behavior:'instant'});
      };
      restore();
      // Wait until local fonts and the headline fit have settled. Never override
      // a gesture the visitor has already started on the destination page.
      const inputs = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
      let moved = false;
      const cancel = () => { moved = true; };
      for (const type of inputs) window.addEventListener(type, cancel, {passive:true});
      const finish = () => requestAnimationFrame(() => requestAnimationFrame(() => {
        for (const type of inputs) window.removeEventListener(type, cancel);
        if (!moved && !location.hash) restore();
      }));
      if (document.fonts) document.fonts.ready.then(finish, finish);
      else finish();
    }
  } catch (_) {}
  document.addEventListener('pointerdown', event => {
    if (languageOpen && !language.contains(event.target)) setLanguageOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (languageOpen && !language.contains(event.target)) setLanguageOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && languageOpen) {
      event.preventDefault();
      setLanguageOpen(false, true);
    }
  });

  menuButton.addEventListener('click', openMenu);
  closeButton.addEventListener('click', () => closeMenu());
  menu.addEventListener('cancel', event => {
    event.preventDefault();
    closeMenu();
  });
  menu.addEventListener('close', () => {
    // A native close event may arrive after a very fast reopen.
    if (menu.open) return;
    // Also cover an external/native close so scrolling cannot remain locked.
    unlockPageScroll();
    menuButton.setAttribute('aria-expanded', 'false');
  });
  menu.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    closeMenu({returnFocus: false}).then(() => {
      // Native anchors elsewhere (logo / Back to top) retain desktop behavior.
      if (window.location.hash !== link.hash) window.history.pushState(null, '', link.hash);
      const headerHeight = header?.getBoundingClientRect().height || 56;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight);
      // Move keyboard focus to the selected section without triggering a second scroll.
      const hadTabIndex = target.hasAttribute('tabindex');
      if (!hadTabIndex) target.setAttribute('tabindex', '-1');
      focus(target);
      if (!hadTabIndex) target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once: true});
      window.scrollTo({top, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    });
  });

  mobile.addEventListener('change', () => {
    if (!mobile.matches) {
      setLanguageOpen(false);
      closeMenu({returnFocus: false, immediate: true});
    }
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && menuClosing) finishMenuClosing?.();
    scheduleMobileHero();
  });
  window.addEventListener('pagehide', () => {
    setLanguageOpen(false);
    closeMenu({returnFocus: false, immediate: true});
  });

  languageOptions.hidden = true;
  languageOptions.inert = true;
  languageButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-expanded', 'false');
})();

/* Mobile contact fitting: append after the existing homepage controls.
   Keep the real font and word animation; never scale/stretch the glyphs. */
(() => {
  'use strict';
  const title = document.querySelector('.page-home .contact-title');
  // The shorter Russian words use fluid type from ru-mobile-v1700.css.
  if (!title || document.documentElement.lang === 'ru') return;
  const words = [...title.querySelectorAll('.motion-word')];
  if (!words.length) return;
  const mobile = window.matchMedia('(max-width: 760px)');
  const baseSize = 88;
  const edgeSpace = 16;
  const roundingRoom = 1;
  const context = document.createElement('canvas').getContext('2d');
  let frame = 0;
  let observedWidth = -1;

  function requiredWidth() {
    return Math.max(...words.map(word => {
      const style = window.getComputedStyle(word);
      const tracking = parseFloat(style.letterSpacing) || 0;
      // DOM measurement preserves this browser's shaping across span.dot.
      // Canvas only supplies the final ink/advance difference, not line width:
      // the latter must remain the real DOM width, including span boundaries.
      let endOverhang = Math.max(0, -tracking);
      if (context) {
        context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        context.textAlign = 'left';
        context.direction = 'ltr';
        if ('letterSpacing' in context) context.letterSpacing = '0px';
        if ('fontKerning' in context) context.fontKerning = style.fontKerning;
        const metrics = context.measureText(word.textContent);
        if (Number.isFinite(metrics.actualBoundingBoxRight)) {
          // Negative trailing tracking can put the final s/k outside the
          // inline-block advance. The red period's actual ink is included.
          endOverhang = Math.max(0, metrics.actualBoundingBoxRight - metrics.width - tracking);
        }
      }
      return word.getBoundingClientRect().width + endOverhang;
    }));
  }

  function fit() {
    frame = 0;
    if (!mobile.matches) {
      title.style.removeProperty('--mobile-contact-size');
      title.style.removeProperty('--mobile-contact-max-width');
      return;
    }
    const viewport = document.documentElement.clientWidth;
    if (!(viewport > edgeSpace * 2)) return;
    // clientWidth excludes an ordinary iframe scrollbar. This cap also keeps
    // the title inside the viewport if the old body's min-width is wider.
    title.style.setProperty('--mobile-contact-max-width', `${viewport - edgeSpace * 2}px`);
    title.style.setProperty('--mobile-contact-size', `${baseSize}px`);
    const available = title.getBoundingClientRect().width - roundingRoom;
    const required = requiredWidth();
    if (!(available > 0) || !(required > 0)) return;
    let size = Math.min(baseSize, baseSize * available / required);
    title.style.setProperty('--mobile-contact-size', `${size}px`);
    // A downward-only second pass absorbs font/engine subpixel rounding.
    const actualRequired = requiredWidth();
    if (actualRequired > available) {
      size *= available / actualRequired;
      title.style.setProperty('--mobile-contact-size', `${size}px`);
    }
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(fit);
  }

  window.addEventListener('resize', schedule, {passive: true});
  window.addEventListener('pageshow', schedule);
  if (mobile.addEventListener) mobile.addEventListener('change', schedule);
  else mobile.addListener?.(schedule);
  document.fonts?.ready?.then(schedule).catch(() => {});
  document.fonts?.addEventListener?.('loadingdone', schedule);
  if ('ResizeObserver' in window) {
    new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width;
      // Font fitting changes height; only a width change needs another fit.
      if (typeof width === 'number' && Math.abs(width - observedWidth) > .01) {
        observedWidth = width;
        schedule();
      }
    }).observe(title.parentElement);
  }
  fit();
})();
