/* ============================================================
   AUREA STUDIO — main.js
   Full-page curtain scroll: each section slides up over the last
   ============================================================ */

// --- Copyright year ---
const yr = document.getElementById('year');
if (yr) yr.textContent = new Date().getFullYear();

// --- Config ---
// Light pages need the dark header treatment so text and dots stay readable
const LIGHT_SECTIONS = new Set(['philosophy', 'portfolio']);
const TRANSITION_MS  = 900; // must match CSS --slide-duration

// --- Elements ---
const header    = document.getElementById('siteHeader');
const brandLogo = document.querySelector('.brand-logo');
const dotsNav   = document.getElementById('scrollDots');
const dotBtns   = document.querySelectorAll('.scroll-dots button');
const sections  = Array.from(document.querySelectorAll('.snap-section'));
const isCompact = () => window.matchMedia('(max-width: 820px)').matches;

// A target can be a section id or an element inside a merged section (e.g. #contact)
function findSectionIndex(id) {
  const direct = sections.findIndex(s => s.id === id);
  if (direct !== -1) return direct;
  const target = document.getElementById(id);
  return target ? sections.findIndex(s => s.contains(target)) : -1;
}

const portfolioSection = document.getElementById('portfolio');
const portfolioTrack   = portfolioSection ? portfolioSection.querySelector('.portfolio-track') : null;
const portfolioProjects = portfolioSection
  ? Array.from(portfolioSection.querySelectorAll('.portfolio-project'))
  : [];

// --- State ---
let current   = 0;
let animating = false;

const PORTFOLIO_MS = 900;
let portfolioIndex   = 0;
let portfolioLocked  = false;
let portfolioBuffer  = 0;

// --- Stack sections in fixed position ---
function initSections() {
  if (isCompact()) {
    document.documentElement.classList.remove('js-scroll');
    // Phones use normal document scrolling so content can breathe
    document.body.style.height = 'auto';
    document.body.style.overflow = '';
    sections.forEach(sec => {
      sec.style.position = '';
      sec.style.inset = '';
      sec.style.zIndex = '';
      sec.style.transform = '';
      sec.style.transition = '';
      sec.style.height = '';
      sec.style.overflow = '';
      sec.classList.add('in-view');
    });
    // The portfolio becomes a normal vertical gallery on phones
    if (portfolioTrack) {
      portfolioTrack.style.transition = '';
      portfolioTrack.style.transform = '';
    }
    portfolioIndex = 0;
    portfolioProjects.forEach(project => project.classList.add('is-active'));

    const pastHero = window.scrollY > 24;
    header.classList.remove('light-section');
    header.classList.toggle('scrolled', pastHero);
    header.classList.toggle('on-hero', !pastHero);
    if (brandLogo) brandLogo.classList.toggle('logo-hidden', !pastHero);
    return;
  }
  document.documentElement.classList.add('js-scroll');
  sections.forEach((sec, i) => {
    sec.style.position  = 'fixed';
    sec.style.inset     = '0';
    sec.style.height    = '100vh';
    sec.style.overflow  = 'hidden';
    sec.style.zIndex    = i + 1;          // higher index = on top
    sec.style.transform = i === 0
      ? 'translateY(0%)'
      : 'translateY(100%)';              // everything below starts off-screen
    sec.style.transition = 'none';
  });
  // Document needs height so the browser doesn't collapse
  document.body.style.height = '100vh';
  document.body.style.overflow = 'hidden';
}

// --- Go to a specific section ---
function goTo(index, direction) {
  if (isCompact()) return;
  if (animating || index === current) return;
  if (index < 0 || index >= sections.length) return;

  animating = true;
  const entering = sections[index];
  const leaving  = sections[current];

  // Place the entering section just off-screen in the right direction
  entering.style.transition = 'none';
  entering.style.transform  = direction === 'down' ? 'translateY(100%)' : 'translateY(-100%)';

  // Force reflow so the initial position registers before we animate
  entering.getBoundingClientRect();

  const dur = `${TRANSITION_MS}ms cubic-bezier(0.76, 0, 0.24, 1)`;
  entering.style.transition = `transform ${dur}`;
  leaving.style.transition  = `transform ${dur}`;

  if (direction === 'down') {
    // New section slides UP to cover the current one
    entering.style.transform = 'translateY(0%)';
    leaving.style.transform  = 'translateY(-8%)'; // slight push back for depth
  } else {
    // Going back — current slides down, previous reveals from above
    entering.style.transform = 'translateY(0%)';
    leaving.style.transform  = 'translateY(100%)';
  }

  // Raise entering z-index above leaving
  entering.style.zIndex = 100;
  leaving.style.zIndex  = 99;

  current = index;
  updateUI();

  if (entering.id === 'portfolio') setPortfolioProject(0, false);

  // Reset panels on the section we're leaving
  const leavingId = leaving.id;
  setTimeout(() => {
    resetPanels(leavingId);
    // Reset z-indices back to stacking order
    sections.forEach((s, i) => { s.style.zIndex = i + 1; });
    animating = false;
  }, TRANSITION_MS);
}

function next() { goTo(current + 1, 'down'); }
function prev() { goTo(current - 1, 'up'); }

// --- Portfolio: one project per scroll step ---
function setPortfolioProject(index, animate = true) {
  if (!portfolioTrack || !portfolioProjects.length) return;
  if (index < 0) index = 0;
  if (index >= portfolioProjects.length) index = portfolioProjects.length - 1;

  portfolioIndex = index;
  portfolioProjects.forEach((project, i) => {
    project.classList.toggle('is-active', i === index);
  });

  portfolioTrack.style.transition = animate
    ? `transform ${PORTFOLIO_MS}ms cubic-bezier(0.76, 0, 0.24, 1)`
    : 'none';
  portfolioTrack.style.transform = `translateY(-${index * 100}%)`;

  if (!animate) {
    portfolioTrack.getBoundingClientRect();
    portfolioTrack.style.transition = '';
  }

  portfolioBuffer = 0;
}

function advancePortfolio(direction) {
  if (sections[current].id !== 'portfolio' || !portfolioProjects.length) return false;
  if (portfolioLocked) return true;

  const target = portfolioIndex + direction;
  if (target < 0 || target >= portfolioProjects.length) return false;

  portfolioLocked = true;
  setPortfolioProject(target, true);
  setTimeout(() => { portfolioLocked = false; }, PORTFOLIO_MS);
  return true;
}

// --- Update header, dots, logo ---
function updateUI() {
  const id      = sections[current].id;
  const isLight = LIGHT_SECTIONS.has(id);

  // Dots
  dotBtns.forEach(d => d.classList.toggle('active', d.dataset.target === id));
  dotsNav.classList.toggle('on-light', isLight);

  // Header
  header.classList.toggle('scrolled',      !isLight && id !== 'hero');
  header.classList.toggle('light-section',  isLight);
  header.classList.toggle('on-hero',        id === 'hero');

  // Nav logo: hidden only on hero (the big logo is in the panel)
  if (brandLogo) brandLogo.classList.toggle('logo-hidden', id === 'hero');

  // Trigger in-view animation
  sections.forEach(s => s.classList.remove('in-view'));
  sections[current].classList.add('in-view');
}

// --- Dot navigation ---
dotBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.dataset.target;
    const idx      = findSectionIndex(targetId);
    if (idx !== -1) goTo(idx, idx > current ? 'down' : 'up');
  });
});

// --- Anchor link navigation ---
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', e => {
    const targetId = link.getAttribute('href').slice(1);
    if (isCompact()) {
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior:'smooth', block:'start' });
      }
    } else {
      const idx = findSectionIndex(targetId);
      if (idx !== -1) {
        e.preventDefault();
        goTo(idx, idx > current ? 'down' : 'up');
      }
    }
    // Close the mobile menu on both layouts
    if (mainNav && navToggle.classList.contains('open')) {
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', false);
      mainNav.style.display = '';
      if (!isCompact()) document.body.style.overflow = 'hidden';
      header.classList.remove('menu-open');
    }
  });
});

// --- Wheel scroll ---
let wheelBuffer = 0;
const WHEEL_THRESHOLD = 50;
window.addEventListener('wheel', e => {
  if (isCompact()) return;
  e.preventDefault();
  if (animating) return;

  if (sections[current].id === 'portfolio') {
    if (portfolioLocked) return;
    portfolioBuffer += e.deltaY;
    if (Math.abs(portfolioBuffer) < WHEEL_THRESHOLD) return;
    const direction = portfolioBuffer > 0 ? 1 : -1;
    portfolioBuffer = 0;
    if (advancePortfolio(direction)) return;
  }

  wheelBuffer += e.deltaY;
  if (wheelBuffer >  WHEEL_THRESHOLD) { wheelBuffer = 0; next(); }
  if (wheelBuffer < -WHEEL_THRESHOLD) { wheelBuffer = 0; prev(); }
}, { passive: false });

// --- Keyboard ---
window.addEventListener('keydown', e => {
  if (isCompact()) return;
  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    if (!advancePortfolio(1)) next();
  }
  if (e.key === 'ArrowUp'   || e.key === 'PageUp') {
    if (!advancePortfolio(-1)) prev();
  }
});

// --- Touch swipe ---
let touchStartY = 0;
window.addEventListener('touchstart', e => {
  if (isCompact()) return;
  touchStartY = e.touches[0].clientY;
}, { passive:true });
window.addEventListener('touchend',   e => {
  if (isCompact()) return;
  const diff = touchStartY - e.changedTouches[0].clientY;
  if (Math.abs(diff) <= 40) return;
  const direction = diff > 0 ? 1 : -1;
  if (!advancePortfolio(direction)) direction > 0 ? next() : prev();
}, { passive:true });

// --- Mobile nav ---
const navToggle = document.getElementById('navToggle');
const mainNav   = document.getElementById('mainNav');
if (navToggle && mainNav) {
  navToggle.addEventListener('click', () => {
    const open = navToggle.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open);
    mainNav.style.display = open ? 'flex' : '';
    header.classList.toggle('menu-open', open);
    if (brandLogo) {
      brandLogo.classList.toggle('logo-hidden', open ? false : window.scrollY <= 24);
    }
  });
}

// --- Panel reveal (permanent until section change) ---
// Instead of hiding panels, we clip the sketch image to progressively
// reveal the photo underneath. Each panel hover removes its slice from the clip.

function initPanels() {
  const introSection = document.getElementById('intro');
  const sketchImg    = introSection ? introSection.querySelector('.intro-sketch-img') : null;
  const introPanels  = introSection ? Array.from(introSection.querySelectorAll('.sketch-panel')) : [];

  // Track which thirds are revealed: false = sketch visible, true = photo visible
  const revealed = [false, false, false];

  function updateClip() {
    if (!sketchImg) return;
    // Build a clip-path that keeps only the unrevealed thirds
    // Each third is 0-33.33%, 33.33%-66.66%, 66.66%-100%
    const polygons = [];
    if (!revealed[0]) polygons.push('polygon(0% 0%, 33.33% 0%, 33.33% 100%, 0% 100%)');
    if (!revealed[1]) polygons.push('polygon(33.33% 0%, 66.66% 0%, 66.66% 100%, 33.33% 100%)');
    if (!revealed[2]) polygons.push('polygon(66.66% 0%, 100% 0%, 100% 100%, 66.66% 100%)');

    if (polygons.length === 0) {
      // All revealed — hide sketch entirely
      sketchImg.style.clipPath = 'polygon(0 0)';
      sketchImg.style.opacity  = '0';
    } else {
      sketchImg.style.opacity  = '1';
      // CSS can only do one clip-path polygon, so we use a multi-stop
      // linear approach: combine into one polygon via inset or use opacity per panel instead
      // Fallback: use a single polygon that cuts out the revealed sections
      sketchImg.style.clipPath = buildClipPath(revealed);
    }
  }

  function buildClipPath(rev) {
    // Build a polygon that covers only unrevealed thirds
    // We walk left to right, including unrevealed columns
    const points = [];
    const cols = [
      { x1: 0,       x2: 33.33  },
      { x1: 33.33,   x2: 66.66  },
      { x1: 66.66,   x2: 100    },
    ];

    // Top edge L→R for unrevealed, then bottom edge R→L
    // This is complex with gaps, so we layer instead:
    // Use separate overlay divs per column driven by opacity
    // Revert to per-panel opacity approach but on a cloned image per panel
    return null;
  }

  // The clip-path approach gets complex with non-contiguous revealed sections.
  // Best solution: 3 absolutely-positioned copies of the sketch, one per panel zone,
  // each clipped to its column. Hide each copy on reveal.

  // Remove the single sketch img approach, switch to per-zone sketch overlays via JS
  if (sketchImg) sketchImg.style.display = 'none';

  introPanels.forEach((panel, i) => {
    // Create a sketch overlay div for this zone
    const overlay = document.createElement('div');
    overlay.className = 'sketch-overlay';
    overlay.style.cssText = `
      position: absolute;
      inset: 0;
      background: url('assets/Graphite Sketch of second screen.png') no-repeat;
      background-size: cover;
      background-position: center;
      pointer-events: none;
      z-index: 1;
      transition: opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1);
    `;
    // Clip this overlay to its column using clip-path
    const x1 = (i / 3 * 100).toFixed(2);
    const x2 = ((i + 1) / 3 * 100).toFixed(2);
    overlay.style.clipPath = `polygon(${x1}% 0%, ${x2}% 0%, ${x2}% 100%, ${x1}% 100%)`;
    introSection.appendChild(overlay);

    panel._overlay = overlay;

    function reveal() {
      overlay.style.opacity = '0';
      panel.classList.add('revealed');
      panel.style.pointerEvents = 'none';
    }
    panel.addEventListener('mouseenter', reveal);
    panel.addEventListener('click', reveal);
  });

  introSection._panels = introPanels;

  // Featured section — same clip-based approach with pencil sketch
  const featSection = document.getElementById('residences');
  const fPanels     = featSection ? Array.from(featSection.querySelectorAll('.f-panel')) : [];
  const featuredCta = featSection ? featSection.querySelector('.featured-reveal-cta') : null;
  const fRevealed   = fPanels.map(() => false);

  function showFeaturedCta() {
    if (!featuredCta || !fRevealed.every(Boolean)) return;
    // Wait for the last panel's fade to finish before showing the link
    setTimeout(() => {
      if (fRevealed.every(Boolean)) featuredCta.classList.add('is-visible');
    }, 700);
  }

  fPanels.forEach((panel, i) => {
    const overlay = document.createElement('div');
    overlay.className = 'sketch-overlay';
    overlay.style.cssText = `
      position: absolute;
      inset: 0;
      background: url('assets/pencil sketch.png') no-repeat;
      background-size: cover;
      background-position: center;
      pointer-events: none;
      z-index: 1;
      transition: opacity 0.7s cubic-bezier(0.4, 0, 0.2, 1);
    `;
    const x1 = (i / 3 * 100).toFixed(2);
    const x2 = ((i + 1) / 3 * 100).toFixed(2);
    overlay.style.clipPath = `polygon(${x1}% 0%, ${x2}% 0%, ${x2}% 100%, ${x1}% 100%)`;
    featSection.appendChild(overlay);

    panel._overlay = overlay;

    function reveal() {
      overlay.style.opacity = '0';
      panel.classList.add('revealed');
      panel.style.pointerEvents = 'none';
      fRevealed[i] = true;
      showFeaturedCta();
    }

    panel.addEventListener('mouseenter', reveal);
    panel.addEventListener('click', reveal);
  });

  if (featSection) {
    featSection._panels   = fPanels;
    featSection._revealed = fRevealed;
    featSection._cta      = featuredCta;
  }
}

function resetPanels(sectionId) {
  const sec = document.getElementById(sectionId);
  if (!sec) return;

  if (sectionId === 'portfolio') {
    setPortfolioProject(0, false);
  }

  if (sectionId === 'intro' || sectionId === 'residences') {
    const panelSelector = sectionId === 'intro' ? '.sketch-panel' : '.f-panel';
    const panels = sec.querySelectorAll(panelSelector);
    panels.forEach(p => {
      p.style.pointerEvents = '';
      p.classList.remove('revealed');
      if (p._overlay) p._overlay.style.opacity = '1';
    });
    if (sec._revealed) sec._revealed.fill(false);
    if (sec._cta) sec._cta.classList.remove('is-visible');
  } else if (sec._panels) {
    sec._panels.forEach(p => p.classList.remove('revealed'));
  }
}

initPanels();
setPortfolioProject(0, false);
// --- Contact questionnaire: reveal one question at a time ---
const form = document.getElementById('contactForm');
if (form) {
  const steps = Array.from(form.querySelectorAll('.quiz-step'));
  const note  = document.getElementById('formNote');
  const done  = document.getElementById('quizDone');
  const count = document.getElementById('quizCount');
  const bar   = document.getElementById('quizBar');
  let step = 0;

  function stepAnswered(el) {
    if (el.querySelector('input[type="radio"]:checked')) return true;
    const fields = Array.from(el.querySelectorAll('.quiz-input'));
    return fields.length > 0 && fields.every(f => f.value.trim() !== '');
  }

  function showStep(i) {
    step = i;
    steps.forEach((el, n) => {
      const active = n === i;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    if (count) count.textContent = String(i + 1).padStart(2, '0');
    if (bar) bar.style.setProperty('--quiz-pct', `${((i + 1) / steps.length) * 100}%`);
    if (note) note.textContent = '';
  }

  function advance(el, delay = 0) {
    if (!stepAnswered(el)) return;
    el.classList.add('is-answered');
    window.setTimeout(() => {
      if (el === steps[step] && step < steps.length - 1) showStep(step + 1);
    }, delay);
  }

  steps.forEach(el => {
    el.querySelectorAll('input[type="radio"]').forEach(input => {
      input.addEventListener('change', () => advance(el, 420));
    });
    el.querySelectorAll('.quiz-input').forEach(input => {
      input.addEventListener('input', () => {
        const cont = el.querySelector('.quiz-continue');
        if (cont) cont.classList.toggle('is-ready', stepAnswered(el));
      });
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); advance(el); }
      });
    });
    const cont = el.querySelector('.quiz-continue');
    if (cont) cont.addEventListener('click', () => advance(el));
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const last = steps[steps.length - 1];
    if (!stepAnswered(last)) {
      if (note) note.textContent = 'Your name and email are needed so we can reply.';
      return;
    }
    if (!form.elements.email.validity.valid) {
      if (note) note.textContent = 'Please enter a valid email address.';
      return;
    }
    const answers = [
      ['Project', form.elements.project.value],
      ['Location', form.elements.location.value.trim()],
      ['Timing', form.elements.timing.value],
      ['Focus', form.elements.focus.value],
      ['Name', form.elements.name.value.trim()],
      ['Email', form.elements.email.value.trim()]
    ];
    const body = answers.map(([label, value]) => `${label}: ${value}`).join('\n');
    window.location.href = `mailto:hello@aureastudio.co?subject=${encodeURIComponent('Aurea Studio enquiry')}&body=${encodeURIComponent(body)}`;
    steps.forEach(el => {
      el.classList.remove('is-active');
      el.setAttribute('aria-hidden', 'true');
    });
    form.classList.add('is-complete');
    if (count) count.textContent = '✓';
    if (bar) bar.style.setProperty('--quiz-pct', '100%');
    if (done) {
      done.hidden = false;
      const first = form.elements.name.value.trim().split(/\s+/)[0];
      const nameEl = document.getElementById('quizName');
      if (nameEl) nameEl.textContent = first || 'there';
    }
  });

  const restart = form.querySelector('.quiz-restart');
  if (restart) {
    restart.addEventListener('click', () => {
      form.reset();
      form.classList.remove('is-complete');
      steps.forEach(el => el.classList.remove('is-answered'));
      form.querySelectorAll('.quiz-continue').forEach(b => b.classList.remove('is-ready'));
      if (done) done.hidden = true;
      showStep(0);
    });
  }

  showStep(0);
}

// --- Mobile header state while scrolling naturally ---
window.addEventListener('scroll', () => {
  if (!isCompact()) return;
  const pastHero = window.scrollY > 24;
  header.classList.toggle('scrolled', pastHero);
  header.classList.toggle('on-hero', !pastHero);
  if (brandLogo && !header.classList.contains('menu-open')) {
    brandLogo.classList.toggle('logo-hidden', !pastHero);
  }
}, { passive:true });

// --- Re-stack if the breakpoint changes ---
let wasCompact = isCompact();
window.addEventListener('resize', () => {
  if (isCompact() === wasCompact) return;
  wasCompact = isCompact();
  current = 0;
  animating = false;
  initSections();
  updateUI();
});

// --- Hero reveal: hold the copy until the architecture image is ready ---
(function () {
  const root = document.documentElement;
  if (!root.classList.contains('hero-reveal-armed')) return;

  const heroImage = document.querySelector('.hero-image');
  if (!heroImage) {
    root.classList.add('hero-revealed');
    return;
  }

  const match = getComputedStyle(heroImage).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
  let scheduled = false;

  function revealAfter(delay) {
    if (scheduled) return;
    scheduled = true;
    window.setTimeout(() => root.classList.add('hero-revealed'), delay);
  }

  if (!match) {
    revealAfter(0);
    return;
  }

  const preload = new Image();
  preload.onload  = () => revealAfter(3000);
  preload.onerror = () => revealAfter(3000); // never leave the hero hidden
  preload.src = match[1];
  if (preload.complete) revealAfter(3000);
})();

// --- Boot ---
initSections();
updateUI();
