// Shared progressive-enhancement UI behaviors for project detail pages:
// 1. Native <dialog closedby="any"> image lightbox with Prev/Next + keyboard navigation
// 2. Scrollspy aria-current sync for native scroll-target-group + IntersectionObserver fallback
// 3. Lazy video IntersectionObserver fallback for browsers without native loading="lazy" on <video>

function initLightbox() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-proj-lightbox]');
  if (!dialog) return;

  const img = dialog.querySelector<HTMLImageElement>('[data-lightbox-img]');
  const titleEl = dialog.querySelector<HTMLElement>('[data-lightbox-title]');
  const captionEl = dialog.querySelector<HTMLElement>('[data-lightbox-caption]');
  const counterEl = dialog.querySelector<HTMLElement>('[data-lightbox-counter]');
  const prevBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-prev]');
  const nextBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-next]');
  const triggers = [...document.querySelectorAll<HTMLButtonElement>('.lightbox-trigger')];

  if (!img || triggers.length === 0) return;

  let currentIndex = 0;

  const showItem = (index: number) => {
    currentIndex = (index + triggers.length) % triggers.length;
    const trigger = triggers[currentIndex];
    const src = trigger.dataset.lightboxSrc ?? '';
    const alt = trigger.dataset.lightboxAlt ?? '';
    const title = trigger.dataset.lightboxTitle ?? alt;
    const caption = trigger.dataset.lightboxCaption ?? '';
    const bg = trigger.dataset.lightboxBg ?? '#020203';

    img.src = src;
    img.alt = alt;
    img.style.background = bg;
    if (titleEl) titleEl.textContent = title;
    if (captionEl) {
      captionEl.textContent = caption;
      captionEl.hidden = !caption;
    }
    if (counterEl) {
      counterEl.textContent = triggers.length > 1 ? `${currentIndex + 1} / ${triggers.length}` : '';
      counterEl.hidden = triggers.length <= 1;
    }
    if (prevBtn) prevBtn.hidden = triggers.length <= 1;
    if (nextBtn) nextBtn.hidden = triggers.length <= 1;
  };

  triggers.forEach((trigger, index) => {
    trigger.addEventListener('click', () => {
      showItem(index);
      dialog.showModal();
    });
  });

  prevBtn?.addEventListener('click', () => showItem(currentIndex - 1));
  nextBtn?.addEventListener('click', () => showItem(currentIndex + 1));

  dialog.addEventListener('keydown', (event) => {
    if (triggers.length <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showItem(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showItem(currentIndex + 1);
    }
  });

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  // Light-dismiss fallback for browsers without <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (event) => {
      pressedOutside = isOutside(event);
    });
    dialog.addEventListener('pointerup', (event) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  }
}

function initScrollspy() {
  const nav = document.querySelector<HTMLElement>('.project-subnav');
  if (!nav) return;

  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  if (links.length === 0) return;

  const supportsNative = typeof CSS !== 'undefined' && CSS.supports('scroll-target-group: auto');

  if (supportsNative) {
    const syncAria = () => {
      const current = nav.querySelector<HTMLAnchorElement>('a:target-current');
      links.forEach((link) => {
        if (link === current) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };
    syncAria();
    document.addEventListener('scrollend', syncAria, { passive: true });
    return;
  }

  const sections = links
    .map((link) => document.getElementById(link.getAttribute('href')!.slice(1)))
    .filter((el): el is HTMLElement => Boolean(el));

  if (sections.length === 0) return;

  const setActive = (id: string) => {
    links.forEach((link) => {
      const active = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('target-current', active);
      if (active) {
        link.setAttribute('aria-current', 'true');
        link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  setActive(sections[0].id);

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.find((entry) => entry.isIntersecting);
      if (visible?.target.id) setActive(visible.target.id);
    },
    { rootMargin: '-25% 0px -60% 0px', threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));
}

function initLazyVideos() {
  if ('loading' in HTMLMediaElement.prototype) return;

  const lazyVideos = [...document.querySelectorAll<HTMLVideoElement>('video[loading="lazy"]')];
  if (lazyVideos.length === 0) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const video = entry.target as HTMLVideoElement;
        if (video.dataset.poster) {
          video.poster = video.dataset.poster;
          delete video.dataset.poster;
        }
        if (video.dataset.preload) {
          video.preload = video.dataset.preload;
          delete video.dataset.preload;
        }
        if (video.dataset.src) {
          video.src = video.dataset.src;
          delete video.dataset.src;
        }
        for (const source of video.querySelectorAll<HTMLSourceElement>('source[data-src]')) {
          source.src = source.dataset.src!;
          delete source.dataset.src;
        }
        video.load();
        obs.unobserve(video);
      }
    },
    { rootMargin: '200px 0px' },
  );

  for (const video of lazyVideos) {
    if (video.hasAttribute('poster')) {
      video.dataset.poster = video.getAttribute('poster')!;
      video.removeAttribute('poster');
    }
    if (video.hasAttribute('preload') && video.getAttribute('preload') !== 'none') {
      video.dataset.preload = video.getAttribute('preload')!;
    }
    video.preload = 'none';
    observer.observe(video);
  }
}

initLightbox();
initScrollspy();
initLazyVideos();
