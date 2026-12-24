/* menu */
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  btn.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? '✕' : '☰';
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = '☰';
  }));

  /* reveal on scroll */
  (function () {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach(el => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const d = parseInt(e.target.dataset.d || '0', 10);
          e.target.style.transitionDelay = (d * 70) + 'ms';
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(el => io.observe(el));
  })();

  /* scroll progress bar */
  (function () {
    const bar = document.querySelector('.progress i');
    if (!bar) return;
    let raf = null;
    function update() {
      raf = null;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = 'scaleX(' + p + ')';
    }
    function onScroll() { if (raf === null) raf = requestAnimationFrame(update); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  })();

  /* portrait frame: show it only when karen.jpg is really there */
  (function () {
    const fig = document.querySelector('.portrait');
    if (!fig) return;
    const img = fig.querySelector('img');
    const about = fig.closest('.about');
    const show = () => {
      if (!img.naturalWidth) return;
      fig.classList.add('in');
      if (about) about.classList.add('has-portrait');
    };
    if (img.complete) show();
    else img.addEventListener('load', show);
  })();

  /* bar field: noise in, order out */
  (function () {
    const box = document.getElementById('bars');
    if (!box) return;
    const readout = document.getElementById('scan-readout');
    const count = document.getElementById('scan-count');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = window.innerWidth < 640 ? 54 : 108;
    const flagColors = ['#ff1903', '#2bf8f8', '#ff2eff'];

    const items = [];
    [0.16, 0.5, 0.83].forEach((pos, k) => {
      items.push({ h: 24 + Math.round(Math.random() * 64), color: flagColors[k] });
    });
    while (items.length < N) {
      items.push({ h: 6 + Math.round(Math.random() * 86), color: '' });
    }
    for (let a = items.length - 1; a > 0; a--) {
      const b = Math.floor(Math.random() * (a + 1));
      const t = items[a]; items[a] = items[b]; items[b] = t;
    }
    items.forEach(it => {
      const el = document.createElement('i');
      el.style.height = it.h + '%';
      if (it.color) el.style.background = it.color;
      box.appendChild(el);
      it.el = el;
    });
    if (count) count.textContent = N + ' BARS';

    function finish() {
      box.classList.add('sorted');
      if (readout) readout.textContent = 'SORTED — ALL CLEAR';
    }
    if (reduce) {
      items.sort((x, y) => x.h - y.h);
      items.forEach(it => { it.el.style.height = it.h + '%'; });
      finish();
      return;
    }
    let i = 0, j = 0;
    function step() {
      let n = 0;
      while (n < 14) {
        if (i >= items.length - 1) { finish(); return; }
        if (j >= items.length - 1 - i) { i++; j = 0; continue; }
        const a = items[j], b = items[j + 1];
        if (a.h > b.h) {
          const t = a.h; a.h = b.h; b.h = t;
          a.el.style.height = a.h + '%';
          b.el.style.height = b.h + '%';
        }
        j++; n++;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  })();
