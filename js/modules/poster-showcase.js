/**
 * Hybrid 3D poster marquee — auto-scroll + drag/swipe.
 * Social-media art only. Cover Image stays 3rd so it opens in view.
 */

const POSTER_ROOT = new URL('../../assets/images/projects/graphic-design', import.meta.url).href;

const posters = [
  { file: 'coverpage.jpg', alt: 'Coverpage — Social Media' },
  { file: 'highn.jpg', alt: 'Happy Birthday Highness — Social Media' },
  { file: 'cover-image.jpg', alt: 'Cover Image — Social Media' },
  { file: 'meleji.jpg', alt: 'Meleji Homestays — Songota Waterfall' },
  { file: 'seminar-neno.jpg', folder: 'church-flyers', alt: 'Semina ya Neno la Mungu — Church' },
  { file: 'new-month.jpg', alt: 'New Month — Social Media' },
  { file: 'frontpage-final.jpg', alt: 'Frontpage Final — Social Media' },
  { file: 'charity3.jpg', alt: 'Charity3 — Social Media' },
  { file: 'monday.jpg', alt: 'Monday — Social Media' },
  { file: 'charity.jpg', alt: 'Charity — Social Media' },
  { file: 'moinfo.jpg', alt: 'Moinfo — Social Media' },
  { file: 'gracious.jpg', alt: 'Gracious — Social Media' },
  { file: 'any.png', alt: 'Any — Social Media' },
  { file: 'chino.png', alt: 'Chino — Social Media' },
  { file: 'farm.png', alt: 'Farm — Social Media' },
  { file: 'rey.jpg', alt: 'Rey — Social Media' },
  { file: 'ngwair.jpg', alt: 'Ngwair — Social Media' },
  { file: 'gracious2.jpg', alt: 'Gracious 2 — Social Media' },
  { file: 'indepen.png', alt: 'Independence — Social Media' },
  { file: 'bonanza-f.jpg', alt: 'Bonanza — Social Media' },
  { file: 'week.jpg', alt: 'Week — Social Media' },
  { file: 'charity-thanks.jpg', alt: 'Charity Thanks — Social Media' },
  { file: 'cover2.jpg', alt: 'Cover 2 — Social Media' },
  { file: 'fashionweek.jpg', alt: 'Fashion Week — Social Media' },
  { file: 'fathers.jpg', alt: 'Fathers — Social Media' },
  { file: 'wedne.png', alt: 'Wednesday — Social Media' },
  { file: 'gracious-n.jpg', alt: 'Gracious N — Social Media' },
  { file: 'song-cover.jpg', alt: 'Song Cover — Social Media' },
  { file: 'song-cover6.jpg', alt: 'Song Cover 6 — Social Media' },
  { file: 'rahma.png', alt: 'Rahma — Social Media' },
  { file: 'glory.jpg', alt: 'Glory — Social Media' },
  { file: 'influence.jpg', alt: 'Influence — Social Media' },
  { file: 'keisha.jpg', alt: 'Keisha — Social Media' },
  { file: 'pie.jpg', alt: 'Pie — Social Media' },
  { file: 'summer.jpg', alt: 'Summer — Social Media' },
  { file: 'new-week.jpg', alt: 'New Week — Social Media' },
  { file: 'fashion-week.jpg', alt: 'Fashion Week alt — Social Media' },
  { file: 'ben-pol.jpg', alt: 'Ben Pol — Social Media' },
  { file: 'fun.jpg', alt: 'FUN — Social Media' },
  { file: 'partners.jpg', alt: 'Partners — Social Media' },
  { file: 'muhas-week.jpg', alt: 'MUHAS Week — Social Media' },
  { file: 'shortcourse.jpg', alt: 'Short Course — Social Media' },
];

function createCard(poster, index) {
  const card = document.createElement('article');
  card.className = 'poster-showcase__card';

  const img = document.createElement('img');
  const folder = poster.folder || 'social-media';
  img.src = `${POSTER_ROOT}/${folder}/${poster.file}`;
  img.alt = poster.alt;
  img.width = 1080;
  img.height = 1350;
  img.loading = index < 6 ? 'eager' : 'lazy';
  img.decoding = 'async';
  img.draggable = false;

  card.append(img);
  return card;
}

function renderSets(track) {
  const fragment = document.createDocumentFragment();

  for (let copy = 0; copy < 2; copy += 1) {
    const set = document.createElement('div');
    set.className = 'poster-showcase__set';
    set.setAttribute('aria-hidden', copy === 1 ? 'true' : 'false');
    posters.forEach((poster, index) => set.append(createCard(poster, index)));
    fragment.append(set);
  }

  track.replaceChildren(fragment);
}

function initPosterCarousel(viewport) {
  const track = viewport.querySelector('[data-poster-track]');
  if (!track) return;

  renderSets(track);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const autoSpeed = reducedMotion ? 0 : 1.65;

  let offset = 0;
  let loopWidth = 0;
  let started = false;
  let dragging = false;
  let pointerId = null;
  let dragStartX = 0;
  let dragStartOffset = 0;
  let lastX = 0;
  let lastT = 0;
  let velocity = 0;
  let rafId = 0;

  const measure = () => {
    const set = track.querySelector('.poster-showcase__set');
    loopWidth = set ? set.offsetWidth : 0;
    if (loopWidth > 0) {
      while (offset <= -loopWidth) offset += loopWidth;
      while (offset > 0) offset -= loopWidth;
    }
    if (!started && loopWidth > 0 && set) {
      const cardW = set.querySelector('.poster-showcase__card')?.offsetWidth || 0;
      const viewW = viewport.clientWidth;
      const stride = loopWidth / posters.length;
      if (cardW > 0 && stride > 0) {
        offset = -(2 * stride) + (viewW - cardW) / 2;
      }
      started = true;
    }
  };

  const applyTransform = () => {
    track.style.transform = `translate3d(${offset}px, 0, 0)`;
  };

  const normalizeOffset = () => {
    if (loopWidth <= 0) return;
    while (offset <= -loopWidth) offset += loopWidth;
    while (offset > 0) offset -= loopWidth;
  };

  const tick = () => {
    if (!dragging) {
      if (Math.abs(velocity) > 0.05) {
        offset += velocity * 16;
        velocity *= 0.94;
        if (Math.abs(velocity) < 0.05) velocity = 0;
        normalizeOffset();
      } else if (autoSpeed > 0) {
        offset -= autoSpeed;
        normalizeOffset();
      }
    }
    applyTransform();
    rafId = requestAnimationFrame(tick);
  };

  const onPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragging = true;
    velocity = 0;
    pointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartOffset = offset;
    lastX = event.clientX;
    lastT = performance.now();
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  };

  const onPointerMove = (event) => {
    if (!dragging || event.pointerId !== pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    offset = dragStartOffset + (event.clientX - dragStartX);
    velocity = (event.clientX - lastX) / dt;
    lastX = event.clientX;
    lastT = now;
    normalizeOffset();
    applyTransform();
  };

  const endDrag = (event) => {
    if (!dragging || (event.pointerId !== pointerId && event.type !== 'pointercancel')) return;
    dragging = false;
    pointerId = null;
    viewport.classList.remove('is-dragging');
    try {
      viewport.releasePointerCapture(event.pointerId);
    } catch (_) {
      /* already released */
    }
  };

  const onWheel = (event) => {
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!horizontal && !event.shiftKey) return;
    event.preventDefault();
    offset -= horizontal ? event.deltaX : event.deltaY;
    velocity = 0;
    normalizeOffset();
    applyTransform();
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      offset -= 72;
      normalizeOffset();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      offset += 72;
      normalizeOffset();
    }
  };

  viewport.addEventListener('pointerdown', onPointerDown);
  viewport.addEventListener('pointermove', onPointerMove);
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('wheel', onWheel, { passive: false });
  viewport.addEventListener('keydown', onKeyDown);

  const ro = new ResizeObserver(() => {
    const keep = started;
    started = false;
    measure();
    if (keep) started = true;
    applyTransform();
  });
  ro.observe(track);

  if (document.fonts?.ready) {
    document.fonts.ready.then(measure).catch(measure);
  } else {
    window.addEventListener('load', measure, { once: true });
  }

  measure();
  applyTransform();
  rafId = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(rafId);
    ro.disconnect();
  };
}

export function initPosterShowcase() {
  document.querySelectorAll('[data-poster-carousel]').forEach((viewport) => {
    initPosterCarousel(viewport);
  });
}
