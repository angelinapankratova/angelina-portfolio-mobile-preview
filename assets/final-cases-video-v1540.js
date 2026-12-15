/* ANGELINA mobile case manual video controller — v1.5.2-preview */
(() => {
  'use strict';

  const viewport = matchMedia('(max-width:760px)');
  const responsive = document.currentScript?.hasAttribute('data-responsive-gallery');
  if (!responsive && !document.body.matches('.page-final-mobile')) return;
  if (!viewport.matches) {
    // Bind once, on first entry to the mobile layout after loading in landscape.
    if (responsive) viewport.addEventListener('change', enterMobile);
    return;
  }
  bindControls();

  function enterMobile() {
    if (!viewport.matches) return;
    viewport.removeEventListener('change', enterMobile);
    bindControls();
  }

  function bindControls() {
    const mobileCase = document.querySelector('.mobile-case');
    if (!mobileCase) return;

    const manualVideos = Array.from(
      mobileCase.querySelectorAll('video[data-mobile-manual="true"]')
    );
    const loopVideos = Array.from(mobileCase.querySelectorAll('video.loop-video'));

    window.__ANGELINA_MANUAL_VIDEO_ACTIVE = false;

    const notifyLoopManager = active => {
      window.__ANGELINA_MANUAL_VIDEO_ACTIVE = active;
      document.dispatchEvent(new CustomEvent('angelina:manual-video-state', {
        detail: { active }
      }));
    };

    const pauseLoops = () => {
      loopVideos.forEach(video => {
        if (!video.paused) video.pause();
      });
    };

    const getMobileSource = video => video.dataset.mobileSrc || video.dataset.src || '';

    const loadOnDemand = video => {
      const source = getMobileSource(video);
      if (!source) return false;

      if (video.dataset.mobileLoaded !== 'true') {
        video.preload = 'auto';
        video.src = source;
        video.dataset.mobileLoaded = 'true';
        video.load();
      }
      return true;
    };

    const pauseOtherManualVideos = current => {
      manualVideos.forEach(video => {
        if (video !== current && !video.paused) video.pause();
      });
    };

    manualVideos.forEach(video => {
      const frame = video.closest('.mc-media') || video.parentElement;
      const button = frame ? frame.querySelector('.main-film-play') : null;

      video.preload = 'none';
      video.controls = false;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');

      const showButton = () => {
        if (button) button.hidden = false;
      };
      const hideButton = () => {
        if (button) button.hidden = true;
      };

      const startPlayback = () => {
        pauseOtherManualVideos(video);
        pauseLoops();
        notifyLoopManager(true);

        if (!loadOnDemand(video)) {
          showButton();
          notifyLoopManager(false);
          return;
        }

        video.controls = true;
        if (video.dataset.mobileUnmuteOnPlay === 'true') {
          video.muted = false;
          video.volume = 1;
        }

        // Called directly from the user's tap so Safari receives a real play gesture.
        const playPromise = video.play();
        if (playPromise && playPromise.catch) {
          playPromise.catch(() => {
            showButton();
            video.controls = true;
            notifyLoopManager(false);
          });
        }
      };

      if (button) {
        button.hidden = false;
        button.addEventListener('click', event => {
          event.preventDefault();
          startPlayback();
        });
      }

      video.addEventListener('play', () => {
        hideButton();
        pauseLoops();
        notifyLoopManager(true);
      });

      video.addEventListener('playing', () => {
        hideButton();
        notifyLoopManager(true);
      });

      video.addEventListener('pause', () => {
        if (!video.ended && video.dataset.mobileShowButtonOnPause === 'true') {
          showButton();
        }
        notifyLoopManager(false);
      });

      video.addEventListener('ended', () => {
        showButton();
        if (video.dataset.mobileResetControlsOnEnded === 'true') {
          video.controls = false;
        }
        notifyLoopManager(false);
      });

      video.addEventListener('error', () => {
        showButton();
        video.controls = true;
        notifyLoopManager(false);
      });
    });

    if ('IntersectionObserver' in window) {
      const manualObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          const video = entry.target;
          if (!entry.isIntersecting && !video.paused) {
            video.pause();
          }
        });
      }, { rootMargin: '80px 0px', threshold: 0.05 });

      manualVideos.forEach(video => manualObserver.observe(video));
    } else {
      const pauseManualVideosOutsideViewport = () => {
        manualVideos.forEach(video => {
          const rect = video.getBoundingClientRect();
          const visible = rect.bottom > 0 && rect.top < window.innerHeight;
          if (!visible && !video.paused) video.pause();
        });
      };
      window.addEventListener('scroll', pauseManualVideosOutsideViewport, { passive: true });
      window.addEventListener('resize', pauseManualVideosOutsideViewport, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        manualVideos.forEach(video => {
          if (!video.paused) video.pause();
        });
        notifyLoopManager(false);
      }
    });
  }
})();
