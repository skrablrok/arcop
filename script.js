(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // mobilni meni
  const burger = $('#burger');
  const nav = $('#mainNav');
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Zapri meni' : 'Odpri meni');
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); } });

  // aktivna povezava v meniju
  const contact = $('#kontakt');
  if (contact) {
    const links = $$('.main-nav a:not(.btn)');
    const homeLink = links[0], contactLink = links.find(a => a.getAttribute('href') === '#kontakt');
    let spyTick = false;
    const spy = () => {
      spyTick = false;
      const there = contact.getBoundingClientRect().top <= innerHeight * 0.4;
      homeLink.classList.toggle('active', !there);
      contactLink.classList.toggle('active', there);
    };
    addEventListener('scroll', () => { if (!spyTick) { spyTick = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }

  // drsnik pred in po
  $$('.ba').forEach(ba => {
    const r = $('input', ba);
    const set = () => ba.style.setProperty('--pos', r.value + '%');
    r.addEventListener('input', set);
    set();
  });

  // obrazec odpre e-poštni program
  const form = $('#povprasevanje');
  if (form) {
    const note = $('#formNote');
    const mailTo = $('.contact-list a[href^="mailto:"]').getAttribute('href');
    const rules = {
      name: v => v.trim().length >= 2 || 'Vpišite ime in priimek.',
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Vpišite e-pošto v obliki ime@domena.si.',
      message: v => v.trim().length >= 5 || 'Na kratko opišite objekt in želeno storitev.'
    };
    const check = (input) => {
      const rule = rules[input.name];
      if (!rule) return true;
      const res = rule(input.value);
      const field = input.closest('.field');
      const err = $('.err', field);
      const ok = res === true;
      field.classList.toggle('invalid', !ok);
      err.textContent = ok ? '' : res;
      input.setAttribute('aria-invalid', String(!ok));
      return ok;
    };
    Object.keys(rules).forEach(n => {
      const el = form.elements[n];
      el.addEventListener('blur', () => { if (el.value) check(el); });
      el.addEventListener('input', () => { if (el.closest('.field').classList.contains('invalid')) check(el); });
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const inputs = Object.keys(rules).map(n => form.elements[n]);
      const results = inputs.map(check);
      const firstBad = inputs[results.indexOf(false)];
      if (firstBad) { firstBad.focus(); return; }
      const f = form.elements;
      const body = `Ime: ${f.name.value}\nE-pošta: ${f.email.value}\nTelefon: ${f.phone.value || '-'}\nStoritev: ${f.service.value}\n\n${f.message.value}`;
      window.location.href = `${mailTo}?subject=${encodeURIComponent('Povpraševanje: ' + f.service.value)}&body=${encodeURIComponent(body)}`;
      note.textContent = `Povpraševanje je pripravljeno v vašem e-poštnem programu, tam ga le še pošljite. Če se program ni odprl, pišite na ${mailTo.replace('mailto:', '')} ali pokličite 041 739 109.`;
    });

    // ?storitev=... vnaprej izbere storitev
    const wanted = new URLSearchParams(location.search).get('storitev');
    const option = wanted && [...form.elements.service.options].find(o => o.dataset.key === wanted);
    if (option) option.selected = true;
  }

  // 3D model
  const mv = $('#heroDrone');
  if (mv) {
    mv.addEventListener('load', () => {
      mv.classList.add('loaded');
      mv.parentElement.classList.add('ready');
      mv.setAttribute('auto-rotate', '');
    }, { once: true });
    // zunaj zaslona se model ustavi
    new IntersectionObserver(([en]) => {
      if (!mv.play) return;
      en.isIntersecting ? mv.play() : mv.pause();
    }).observe(mv);
  }

  // premik ozadja in drona
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const hero = $('.hero');
  if (hero && !reduceMotion) {
    const facade = $('.facade'), heroDroneWrap = $('.hero-drone');
    let ticking = false, lastPhi = null, heroWasVisible = true;
    const onScroll = () => {
      ticking = false;
      const y = scrollY, p = clamp(y / hero.offsetHeight);
      if (p === 1 && !heroWasVisible) return;
      heroWasVisible = p < 1;
      facade.style.transform = `translate3d(0, ${y * 0.35}px, 0) scale(1.08)`;
      heroDroneWrap.style.transform = `translate3d(${p * -40}px, ${y * -0.1}px, 0) scale(${1 + p * 0.12})`;
      if (mv) {
        const phi = Math.round(74 - p * 24);
        if (phi !== lastPhi) { mv.cameraOrbit = `35deg ${phi}deg 2.65m`; lastPhi = phi; }
      }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  // velik stavek
  if (!reduceMotion) {
    const splitWords = (el) => {
      const words = [];
      const walk = (node) => {
        [...node.childNodes].forEach(n => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(part => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const s = document.createElement('span');
              s.className = 'w'; s.textContent = part;
              frag.appendChild(s); words.push(s);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) walk(n);
        });
      };
      walk(el);
      return words;
    };
    const wordBlocks = $$('[data-scroll-words]').map(el => ({ el, words: splitWords(el), lit: -1 }));

    let textTick = false;
    const onTextScroll = () => {
      textTick = false;
      const vh = innerHeight;
      wordBlocks.forEach(b => {
        const r = b.el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        const p = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.5));
        const lit = Math.round(p * b.words.length);
        if (lit === b.lit) return;
        b.words.forEach((w, i) => w.classList.toggle('on', i < lit));
        b.lit = lit;
      });
    };
    addEventListener('scroll', () => { if (!textTick) { textTick = true; requestAnimationFrame(onTextScroll); } }, { passive: true });
    addEventListener('resize', onTextScroll);
    onTextScroll();
  }

  // video pri opremi: teče, dokler je na zaslonu
  const clip = $('.gear-media video');
  if (clip) {
    let wanted = !reduceMotion && !(navigator.connection && navigator.connection.saveData), inView = false;
    // iPhone z varčevanjem baterije videa ne spusti, isti posnetek pa pokaže kot gibljivo sliko
    const still = $('.gear-media img');
    const asPicture = () => {
      if (!window.GestureEvent || still.dataset.clip) return;
      const photo = still.src;
      still.dataset.clip = '1';
      still.onerror = () => { still.onerror = null; still.src = photo; };
      still.src = $$('source', clip).find(s => !s.media || matchMedia(s.media).matches).src;
    };
    const start = () => {
      if (!wanted || !inView || !clip.paused) return;
      const p = clip.play();
      if (p) p.catch(e => { if (e.name !== 'AbortError') asPicture(); });
    };
    clip.muted = true;
    // malo prej se začne nalagati, da takoj steče
    if (wanted) new IntersectionObserver((list, io) => {
      if (list.some(e => e.isIntersecting)) { clip.preload = 'auto'; io.disconnect(); }
    }, { rootMargin: '100% 0px' }).observe(clip);
    new IntersectionObserver(list => {
      inView = list[list.length - 1].isIntersecting;
      if (inView) start(); else clip.pause();
    }, { threshold: 0.2 }).observe(clip);
    // če ga telefon ne spusti sam (varčevanje baterije, manj gibanja), steče ob dotiku
    clip.addEventListener('click', () => { wanted = true; start(); });
    ['touchend', 'click', 'keydown', 'pageshow'].forEach(type => addEventListener(type, start, { passive: true }));
    document.addEventListener('visibilitychange', start);
  }

  // leto
  $('#year').textContent = new Date().getFullYear();
})();
