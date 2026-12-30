(() => {
  'use strict';

  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  /* ------------------------------------------------------------------------
     Sticky header scroll elevation
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  if (header) {
    let ticking = false;

    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    };

    updateHeader();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ------------------------------------------------------------------------
     GPU-friendly IntersectionObserver scroll reveals (unobserve after reveal)
     ------------------------------------------------------------------------ */
  const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));

  const revealImmediately = (el) => {
    el.classList.add('is-visible');
    el.classList.remove('is-animating');
  };

  let revealObserver = null;

  if (revealItems.length > 0) {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      revealItems.forEach(revealImmediately);
    } else {
      const cleanupWillChange = (el) => {
        const done = (event) => {
          if (event && event.target !== el) return;
          el.classList.remove('is-animating');
          el.removeEventListener('transitionend', done);
        };
        el.addEventListener('transitionend', done);
        window.setTimeout(() => {
          el.classList.remove('is-animating');
          el.removeEventListener('transitionend', done);
        }, 900);
      };

      revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.classList.add('is-animating');
            window.requestAnimationFrame(() => {
              el.classList.add('is-visible');
            });
            cleanupWillChange(el);
            obs.unobserve(el);
          });
        },
        {
          threshold: 0.1,
          rootMargin: '0px 0px -32px 0px',
        }
      );

      revealItems.forEach((el) => revealObserver.observe(el));

      if (typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', (event) => {
          if (!event.matches) return;
          revealObserver.disconnect();
          revealItems.forEach(revealImmediately);
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     Filterable 12-card client grid
     ------------------------------------------------------------------------ */
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('#project-grid .project-card'));
  const filterStatus = document.getElementById('filter-status');

  const categoryLabels = {
    all: 'all industries',
    business: 'Business',
    'home-engineering': 'Home & Engineering',
    'trades-services': 'Trades & Services',
  };

  if (filterButtons.length > 0 && projectCards.length > 0) {
    const applyFilter = (filterKey) => {
      let visibleIndex = 0;

      filterButtons.forEach((btn) => {
        const isActive = btn.dataset.filter === filterKey;
        btn.setAttribute('aria-pressed', String(isActive));
      });

      projectCards.forEach((card) => {
        const matches = filterKey === 'all' || card.dataset.category === filterKey;
        card.hidden = !matches;
        card.classList.remove('is-filter-in');

        if (!matches) return;

        // Ensure a card revealed via filter is never stuck at opacity: 0
        if (revealObserver) {
          revealObserver.unobserve(card);
        }
        revealImmediately(card);

        if (!prefersReducedMotion()) {
          const delay = Math.min(visibleIndex * 35, 210);
          card.style.setProperty('--filter-delay', `${delay}ms`);
          void card.offsetWidth;
          card.classList.add('is-filter-in');
          card.addEventListener(
            'animationend',
            () => card.classList.remove('is-filter-in'),
            { once: true }
          );
        }

        visibleIndex += 1;
      });

      if (filterStatus) {
        if (filterKey === 'all') {
          filterStatus.textContent = `Showing all ${visibleIndex} selected client sites`;
        } else {
          const label = categoryLabels[filterKey] || filterKey;
          filterStatus.textContent = `Showing ${visibleIndex} of ${projectCards.length} sites in ${label}`;
        }
      }
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFilter = btn.dataset.filter || 'all';
        if (btn.getAttribute('aria-pressed') === 'true') return;
        applyFilter(nextFilter);
      });
    });
  }
})();
