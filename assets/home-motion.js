/* Angelina Portfolio — v10 motion on HOME ONLY.
   Reference: Lui Vencato homepage (visual direction, not copied source).
   Skills retain the exact original random order/timings and transitions from v7. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('#site-header');
  const hero = document.querySelector('#hero-scroll-content');
  const featured = [...document.querySelectorAll('.featured-project')];
  const projectRows = [...document.querySelectorAll('.other-row')];
  const contact = document.querySelector('.contact-headline');
  const footer = document.querySelector('.site-footer');
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => { const x = clamp(v); return x*x*(3-2*x); };

  // HERO — restore original v7 letter-by-letter reveal without changing typography.
  // The skill pills below are intentionally untouched (same timings & random order).
  function splitLetters(root) {
    if (!root) return [];
    const letters = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    for (const node of textNodes) {
      const frag = document.createDocumentFragment();
      for (const char of Array.from(node.textContent || '')) {
        if (/\s/.test(char)) {
          frag.appendChild(document.createTextNode(char));
        } else {
          const span = document.createElement('span');
          span.className = 'reveal-letter';
          span.textContent = char;
          frag.appendChild(span);
          letters.push(span);
        }
      }
      node.replaceWith(frag);
    }
    return letters;
  }
  const letters = splitLetters(document.querySelector('.hero-title.letter-animate'));
  if (reduced) letters.forEach(s => s.classList.add('is-visible'));
  else letters.forEach((s,i) => setTimeout(() => s.classList.add('is-visible'), 120+i*56));
  // Measure the actual glyph, so the ENTIRE dot is red and no black strip
  // remains below it. The split goes through the blank row between the dot
  // and stem rather than through an approximate percentage of the letter.
  function alignAccentDot() {
    const letter = document.querySelector('.hero-i .reveal-letter');
    if (!letter) return;
    const rect = letter.getBoundingClientRect();
    const style = getComputedStyle(letter);
    const fontSize = parseFloat(style.fontSize);
    if (!(rect.height > 0) || !(fontSize > 0)) return;

    // A temporary zero-size inline element gives us the precise text baseline.
    const marker = document.createElement('span');
    marker.style.cssText = 'display:inline-block;width:0;height:0;line-height:0;padding:0;border:0;vertical-align:baseline';
    letter.after(marker);
    const baseline = marker.getBoundingClientRect().top;
    marker.remove();

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(fontSize * 1.25);
    canvas.height = Math.ceil(fontSize * 3);
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) return;
    const canvasBaseline = Math.ceil(fontSize * 1.8);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('i', Math.round(fontSize * .16), canvasBaseline);

    // The dot and the stem are two separate horizontal runs of ink.
    const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const runs = [];
    for (let y=0; y<canvas.height; y++) {
      let coverage = 0;
      for (let x=0; x<canvas.width; x++) coverage += pixels[(y*canvas.width+x)*4+3];
      if (coverage <= 400) continue;
      const last = runs[runs.length-1];
      if (last && y-last[1] <= 2) last[1] = y;
      else runs.push([y,y]);
    }
    if (runs.length < 2 || runs[1][0] <= runs[0][1]+1) return;
    const emptyGapCenter = (runs[0][1] + runs[1][0]) / 2;
    const splitPixels = baseline - rect.top + emptyGapCenter - canvasBaseline;
    const splitPercent = (splitPixels / rect.height) * 100;
    if (splitPercent > 12 && splitPercent < 48) {
      letter.style.setProperty('--i-dot-stop', splitPercent.toFixed(3) + '%');
    }
  }
  alignAccentDot();
  document.fonts?.ready?.then(alignAccentDot).catch(()=>{});
  document.fonts?.addEventListener?.('loadingdone', alignAccentDot);
  window.addEventListener('resize', ()=>requestAnimationFrame(alignAccentDot), {passive:true});

  // PRESERVED v7 SKILLS — same random shuffle, delay from old 56ms-per-letter
  // headline sequence, 135ms stagger and original CSS class/transition.
  const skills = Array.from(document.querySelectorAll('.skill-pill'));
  const visibleLetters = Array.from('From ideas to final frame.').filter(c => !/\s/.test(c)).length;
  const total = 120 + visibleLetters*56 + 520;
  const order = skills.map((_,i)=>i);
  for (let i=order.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  order.forEach((index,i)=>setTimeout(()=>skills[index].classList.add('is-visible'), reduced ? 0 : total + 90 + i*135));

  // ABOUT now starts together with the first HERO letters (120 ms after load).
  // Years and paragraph reveal as whole text blocks — no typing effect.
  // Skill-pill random order, timings and easing remain completely untouched.
  const about = document.querySelector('.home-about');
  if (about) {
    if (reduced) about.classList.add('about-visible');
    else setTimeout(() => about.classList.add('about-visible'), 120);
  }

  // Scroll-linked cover alpha reaches full visibility without changing its fill.
  // The section, placeholders, labels and text are NOT faded as a whole.
  // The easing is symmetric, so returning upward restores the content smoothly.
  function exposure(rect, vh, enterTop=.88, enterDistance=.38) {
    const enter = smooth((vh*enterTop - rect.top) / (vh*enterDistance));
    const leave = smooth((rect.bottom + vh*.04) / (vh*.31));
    return clamp(enter * leave);
  }
  // How much of an Img frame is truly visible below the fixed header.
  // 60% alpha on first exposure, 100% when ~90% of the available frame
  // is visible. Capped for images taller than the browser viewport.
  function revealForMedia(el, vh) {
    const r = el.getBoundingClientRect();
    const headerH = header?.getBoundingClientRect().height || 40;
    const viewportTop = Math.min(headerH, vh);
    const usableHeight = Math.max(1, vh - viewportTop);
    const visiblePx = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, viewportTop));
    const possibleVisiblePx = Math.max(1, Math.min(r.height, usableHeight));
    const fraction = clamp(visiblePx / possibleVisiblePx);
    return .60 + .40*smooth((fraction - .02)/.88);
  }
  // Get geometry from untransformed parent frames, not animated child rectangles.
  // This prevents scroll-edge jitter and keeps hover controls centered.
  function stableChildRect(parent, child) {
    const r=parent.getBoundingClientRect();
    const top=r.top+child.offsetTop;
    return {top, bottom:top+child.offsetHeight};
  }
  function paint() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    header?.classList.toggle('is-scrolled', y > 0);
    if (reduced) return;
    const vh = Math.max(window.innerHeight, 1);
    if (hero) {
      const t = smooth((y-35)/540);
      hero.style.opacity = String(1-t);
      hero.style.transform = `translate3d(0,${(-22*t).toFixed(1)}px,0)`;
    }
    // Every Img cover uses the same 60% → 100% scroll-linked veil.
    // Text, labels, placeholders and geometry keep their original Figma styling.
    for (const section of featured) {
      const media = section.querySelector('.featured-visual');
      const copy = section.querySelector('.featured-copy');
      const kicker = section.querySelector('.section-kicker');
      if (media) {
        media.style.setProperty('--cover-opacity', revealForMedia(media,vh).toFixed(3));
      }
      if (copy) {
        const a = exposure(stableChildRect(section,copy),vh,.91,.29);
        copy.style.setProperty('--motion-copy-opacity',a.toFixed(3));
        copy.style.setProperty('--motion-copy-y',`${(15*(1-a)).toFixed(1)}px`);
      }
      if (kicker) {
        const a = exposure(stableChildRect(section,kicker),vh,.95,.23);
        kicker.style.setProperty('--motion-copy-opacity',a.toFixed(3));
        kicker.style.setProperty('--motion-copy-y',`${(10*(1-a)).toFixed(1)}px`);
      }
    }
    for (const row of projectRows) {
      const cards=[...row.querySelectorAll('.grid-project')];
      for (let i=0;i<cards.length;i++) {
        const c=cards[i];
        const media=c.querySelector('.grid-media');
        if (media) media.style.setProperty('--cover-opacity',revealForMedia(media,vh).toFixed(3));
        // Grid cards are not positioned relative to their row; offsetTop is document-relative.
        // Use the actual viewport rect to avoid hiding metadata with a mistaken 0% opacity.
        const a=exposure(c.getBoundingClientRect(),vh,.91-i*.055,.40);
        c.style.setProperty('--motion-copy-opacity',a.toFixed(3));
        c.style.setProperty('--motion-copy-y',`${(12*(1-a)).toFixed(1)}px`);
      }
    }
    if (footer) {
      const a=exposure(footer.getBoundingClientRect(),vh,1,.22);
      footer.style.setProperty('--footer-opacity',a.toFixed(3));
      footer.style.setProperty('--footer-y',`${(22*(1-a)).toFixed(1)}px`);
    }
  }
  let scheduled=false;
  function schedule() {
    if (scheduled) return;
    scheduled=true;
    requestAnimationFrame(()=>{ scheduled=false; paint(); });
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  addEventListener('pageshow',schedule);
  // Recalculate when fonts load to keep Figma geometry and triggers aligned.
  document.fonts?.ready?.then(schedule).catch(()=>{});
  paint();

  // CONTACT — staged word reveal when section enters view, reset on exit.
  if (contact) {
    if (reduced) contact.classList.add('motion-in');
    else if ('IntersectionObserver' in window) {
      const io=new IntersectionObserver(entries=>{
        entries.forEach(e=>contact.classList.toggle('motion-in', e.isIntersecting));
      }, {threshold:0,rootMargin:'0px 0px -14% 0px'});
      io.observe(contact);
    } else contact.classList.add('motion-in');
  }

  // Draft case routes intentionally remain non-navigating, as in v7.
  let toastTimer;
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-upcoming]');
    if(!link)return;
    event.preventDefault();
    const toast=document.querySelector('#upcoming-toast');if(!toast)return;
    toast.textContent=`${link.dataset.upcoming} — project page coming soon`;
    toast.classList.add('is-visible');clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.classList.remove('is-visible'),2200);
  });
})();
