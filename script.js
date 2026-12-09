/* ==========================================================
   Juan Pineda Olvera · script.js
   Un solo motor de scroll (rAF), revelado con respaldo por
   geometría, cargador, canvas de brasas, libros 3D y formulario.
========================================================== */
const WHATSAPP_NUMBER = ""; // formato 52XXXXXXXXXX cuando el cliente lo confirme
const EMAIL_CONTACTO = "juanpineda57@yahoo.com.mx";
const EMAIL_2 = "juanpinedaolvera29@gmail.com";
const URL_FACEBOOK = ""; // vacío → no se muestra

(() => {
  "use strict";
  const doc = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const hasIO = "IntersectionObserver" in window;

  doc.classList.add("rv");

  /* ---------------------------------------------------------
     1. CARGADOR
  --------------------------------------------------------- */
  const loader = $("#loader");
  const countEl = $("#loader-count");
  const t0 = performance.now();
  let loaderDone = false;

  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    if (countEl) countEl.textContent = "100";
    if (loader) {
      loader.style.animation = "none";
      loader.classList.add("out");
    }
    doc.classList.remove("loading");
    setTimeout(() => doc.classList.add("hero-go"), 180);
    setTimeout(() => loader && loader.remove(), 800);
  }
  function loaderCount(now) {
    if (loaderDone || !countEl) return;
    const v = clamp(Math.round(((now - t0) / 1500) * 100), 0, 99);
    countEl.textContent = String(v).padStart(3, "0");
    requestAnimationFrame(loaderCount);
  }
  if (loader) {
    requestAnimationFrame(loaderCount);
    const arrive = () => setTimeout(finishLoader, Math.max(0, 1400 - (performance.now() - t0)));
    if (document.readyState === "complete") arrive();
    else window.addEventListener("load", arrive, { once: true });
    setTimeout(finishLoader, 2350); // tope absoluto
  } else {
    doc.classList.remove("loading");
    doc.classList.add("hero-go");
  }

  /* ---------------------------------------------------------
     2. REVELADO (IntersectionObserver + respaldo por geometría)
  --------------------------------------------------------- */
  const revealEls = $$("[data-reveal], .orbit");
  const reveal = (el) => el.classList.add("is-in");
  function revealInView() {
    const vh = innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains("is-in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) reveal(el);
    });
  }
  if (hasIO && !reduce) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }),
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach(reveal);
  }
  setTimeout(revealInView, 2000);
  setTimeout(revealInView, 6000);

  /* ---------------------------------------------------------
     3. Manifiesto: palabras
  --------------------------------------------------------- */
  const mText = $("[data-words]");
  let words = [];
  if (mText) {
    const wrap = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.classList.contains("hl")) {
          n.classList.add("w");
        }
      });
    };
    wrap(mText);
    words = $$(".w", mText);
    if (reduce) { words.forEach((w) => w.classList.add("on")); mText.classList.add("done"); }
  }
  let wordsOn = -1;
  function updateWords(p) {
    if (!words.length) return;
    const idx = Math.round(clamp(p * 1.12, 0, 1) * words.length);
    if (idx === wordsOn) return;
    wordsOn = idx;
    words.forEach((w, i) => w.classList.toggle("on", i < idx));
    mText.classList.toggle("done", idx >= words.length);
  }

  /* ---------------------------------------------------------
     4. MOTOR DE SCROLL
  --------------------------------------------------------- */
  const header = $("#header");
  const progressBar = $("#progress");
  const ttRing = $("#tt-ring");
  const toTop = $("#to-top");
  const pins = $$("[data-progress]").map((el) => ({ el, mode: el.dataset.progress, sticky: el.querySelector(".sticky"), last: -1, isSticky: false }));
  const parallax = $$("[data-speed]").map((el) => ({ el, s: parseFloat(el.dataset.speed) || 0 }));
  const books = $$("[data-book]");
  const track = $("#track");
  const pinBooks = $("#pin-books");
  const pinScene = $("#pin-scene");
  const bkNow = $("#bk-now");
  const bkBar = $("#bk-bar");
  const bkDots = $$("#bk-dots i");
  const sceneTexts = $$(".stx");
  const marqs = $$("[data-marquee]").map((el) => ({ el, dir: parseFloat(el.dataset.dir) || -1, pos: 0, w: 0, wrap: el.parentElement }));
  let lastY = -1, dirY = 0, menuOpen = false, resized = true, velocity = 0, lastScrollY = scrollY, bookIdx = -1;

  function measure() {
    pins.forEach((p) => { p.isSticky = p.sticky ? getComputedStyle(p.sticky).position === "sticky" : false; });
    if (track && pinBooks) {
      const shift = Math.max(0, track.scrollWidth - innerWidth);
      pinBooks.style.setProperty("--shift", shift + "px");
    }
    marqs.forEach((m) => {
      const first = m.el.firstElementChild;
      m.w = first ? first.getBoundingClientRect().width : 0;
      m.pos = m.dir === -1 ? 0 : -m.w;
    });
    resized = false;
  }

  function scrollWork() {
    const y = scrollY, vh = innerHeight;
    const max = Math.max(1, doc.scrollHeight - vh);
    const sp = clamp(y / max, 0, 1).toFixed(4);
    if (progressBar) progressBar.style.setProperty("--sp", sp);
    if (ttRing) ttRing.style.setProperty("--sp", sp);
    if (toTop) toTop.classList.toggle("show", y > 600);

    if (header) {
      header.classList.toggle("solid", y > 80);
      if (!menuOpen) header.classList.toggle("hide", y > 420 && y > lastY && y - lastY > 2 ? true : (y < lastY ? false : header.classList.contains("hide")));
    }

    pins.forEach((pin) => {
      const r = pin.el.getBoundingClientRect();
      let p;
      if (pin.mode === "pin") {
        const span = r.height - vh;
        p = pin.isSticky && span > 10 ? clamp(-r.top / span, 0, 1) : 1;
      } else if (pin.mode === "view") {
        p = clamp((vh * 0.7 - r.top) / (r.height + vh * 0.1), 0, 1);
      } else {
        p = clamp((vh - r.top) / Math.max(1, r.height), 0, 1);
      }
      if (reduce) p = 1;
      const key = Math.round(p * 1000);
      if (key === pin.last) return;
      pin.last = key;
      pin.el.style.setProperty("--p", p.toFixed(4));
      if (pin.el === $("#pin-manifest")) updateWords(p);
      if (pin.el === pinScene) sceneTexts.forEach((t) => t.classList.toggle("on", p > parseFloat(t.dataset.at)));
      if (pin.el === pinBooks) {
        const i = pin.isSticky ? Math.round(p * 3) : 0;
        if (bkNow) bkNow.textContent = "0" + (i + 1);
      }
      if (pin.el.id === "footer" || pin.mode === "foot") pin.el.style.setProperty("--p", p.toFixed(4));
    });

    if (!reduce) {
      parallax.forEach((o) => {
        const pr = o.el.parentElement.getBoundingClientRect();
        if (pr.bottom < -vh || pr.top > vh * 2) return;
        o.el.style.transform = `translate3d(0,${((pr.top + pr.height / 2 - vh / 2) * o.s).toFixed(1)}px,0)`;
      });
    }
    velocity = y - lastScrollY;
    lastScrollY = y;
    lastY = y;
  }

  function updateBooks() {
    const vw = innerWidth;
    books.forEach((b) => {
      const r = b.getBoundingClientRect();
      if (r.right < -200 || r.left > vw + 200) return;
      const d = clamp((r.left + r.width / 2 - vw / 2) / (vw / 2), -1, 1);
      b.style.setProperty("--ry", clamp(-8 + d * 30, -30, 30).toFixed(1) + "deg");
    });
  }

  /* carrusel de portadas en móvil (puntos) */
  if (track) {
    track.addEventListener("scroll", () => {
      if (pinBooks && getComputedStyle($(".sticky", pinBooks)).position === "sticky") return;
      const i = clamp(Math.round(track.scrollLeft / (track.scrollWidth / 4)), 0, 3);
      bkDots.forEach((d, k) => d.classList.toggle("on", k === i));
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     5. Carrusel 3D literario
  --------------------------------------------------------- */
  const ring = $("#ring");
  const carousel = $("#carousel");
  const pfData = $$(".pf-data li");
  const carDots = $$("#car-dots button");
  const pfMeta = $("#pf-meta"), pfTitle = $("#pf-title"), pfBlurb = $("#pf-blurb"), pfCta = $("#pf-cta"), pfCard = $(".poe-card");
  let rot = 0, rotTarget = null, autoplay = !reduce, hoverPause = false, pauseUntil = 0, dragging = false, dragX = 0, carVisible = false, carIdx = 0, lastRot = null;

  function setFicha(i) {
    if (!pfData[i] || !pfCard) return;
    pfCard.classList.add("swap");
    setTimeout(() => {
      const d = pfData[i].dataset;
      pfMeta.textContent = d.meta; pfTitle.textContent = d.title; pfBlurb.textContent = d.blurb;
      pfCta.dataset.libro = d.title;
      pfCard.classList.remove("swap");
    }, 400);
    carDots.forEach((b, k) => b.classList.toggle("on", k === i));
  }
  function goTo(i) {
    const delta = ((i * 90 - rot) % 360 + 540) % 360 - 180;
    rotTarget = rot + delta;
    pauseUntil = performance.now() + 6000;
  }
  function step(n) {
    rotTarget = Math.round((rotTarget !== null ? rotTarget : rot) / 90) * 90 + n * 90;
    pauseUntil = performance.now() + 6000;
  }
  if (ring) {
    $("#car-prev").addEventListener("click", () => step(-1));
    $("#car-next").addEventListener("click", () => step(1));
    carDots.forEach((b, i) => b.addEventListener("click", () => goTo(i)));
    carousel.addEventListener("pointerenter", () => (hoverPause = true));
    carousel.addEventListener("pointerleave", () => (hoverPause = false));
    carousel.addEventListener("focusin", () => (hoverPause = true));
    carousel.addEventListener("focusout", () => (hoverPause = false));
    const stage = $(".stage", carousel);
    stage.addEventListener("pointerdown", (e) => { dragging = true; dragX = e.clientX; rotTarget = null; stage.setPointerCapture && stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", (e) => { if (!dragging) return; rot -= (e.clientX - dragX) * 0.4; dragX = e.clientX; });
    const endDrag = () => { if (!dragging) return; dragging = false; rotTarget = Math.round(rot / 90) * 90; pauseUntil = performance.now() + 6000; };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);
    if (hasIO) new IntersectionObserver((e) => (carVisible = e[0].isIntersecting)).observe(carousel);
    else carVisible = true;
    carousel.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
  }
  function updateCarousel(now) {
    if (!ring || !carVisible) return;
    if (dragging) { /* sigue al puntero */ }
    else if (rotTarget !== null) {
      rot += (rotTarget - rot) * 0.09;
      if (Math.abs(rotTarget - rot) < 0.15) { rot = rotTarget; rotTarget = null; }
    } else if (autoplay && !hoverPause && now > pauseUntil) rot += 0.1;
    if (rot !== lastRot) {
      lastRot = rot;
      ring.style.setProperty("--rot", (-rot).toFixed(2) + "deg");
      const idx = ((Math.round(rot / 90) % 4) + 4) % 4;
      if (idx !== carIdx) { carIdx = idx; setFicha(idx); }
    }
  }

  /* ---------------------------------------------------------
     6. Marquees (velocidad + skew por scroll)
  --------------------------------------------------------- */
  let skew = 0;
  function updateMarquees() {
    if (reduce || !marqs.length) return;
    const target = clamp(velocity * 0.25, -6, 6);
    skew += (target - skew) * 0.1;
    marqs.forEach((m) => {
      const r = m.wrap.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || !m.w) return;
      const sp = 0.7 + Math.min(Math.abs(velocity), 60) * 0.25;
      if (m.dir === -1) { m.pos -= sp; if (m.pos <= -m.w) m.pos += m.w; }
      else { m.pos += sp; if (m.pos >= 0) m.pos -= m.w; }
      m.el.style.transform = `translate3d(${m.pos.toFixed(1)}px,0,0) skewX(${(skew * -m.dir * -1).toFixed(2)}deg)`;
    });
    velocity *= 0.9;
  }
  if (marqs.length && !reduce) doc.classList.add("js-marq");

  /* ---------------------------------------------------------
     7. Cursor, tilt del emblema
  --------------------------------------------------------- */
  const dot = $("#cursor-dot"), ringC = $("#cursor-ring");
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  const useCursor = finePointer && !reduce && dot && ringC;
  if (useCursor) {
    doc.classList.add("has-cursor");
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
      const t = e.target;
      const onBook = t.closest && t.closest("[data-book]");
      const onHot = t.closest && t.closest("a,button,input,select,textarea,[role=button]");
      ringC.classList.toggle("view", !!onBook);
      ringC.classList.toggle("hot", !!onHot && !onBook);
    }, { passive: true });
  }
  const emblem = $("#emblem");
  const hero = $("#inicio");
  let tiltT = { x: 0, y: 0 }, tiltC = { x: 0, y: 0 }, heroPtr = { x: -999, y: -999, on: false };
  if (hero && finePointer && !reduce) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tiltT.y = ((e.clientX - r.left) / r.width - 0.5) * 12;
      tiltT.x = -((e.clientY - r.top) / r.height - 0.5) * 12;
      heroPtr = { x: e.clientX - r.left, y: e.clientY - r.top, on: true };
    });
    hero.addEventListener("pointerleave", () => { tiltT = { x: 0, y: 0 }; heroPtr.on = false; });
  }
  function updatePointer() {
    if (useCursor) {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ringC.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
    }
    if (emblem) {
      tiltC.x += (tiltT.x - tiltC.x) * 0.08; tiltC.y += (tiltT.y - tiltC.y) * 0.08;
      emblem.style.setProperty("--rx", tiltC.x.toFixed(2) + "deg");
      emblem.style.setProperty("--ry", tiltC.y.toFixed(2) + "deg");
    }
  }

  /* ---------------------------------------------------------
     8. BUCLE PRINCIPAL
  --------------------------------------------------------- */
  function frame(now) {
    if (!document.hidden) {
      if (scrollY !== lastY || resized) { if (resized) measure(); scrollWork(); }
      updateBooks();
      updateCarousel(now);
      updateMarquees();
      updatePointer();
      if (scrollY !== lastY) { /* se actualizará el siguiente cuadro */ }
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener("resize", () => { resized = true; lastY = -1; pins.forEach((p) => (p.last = -1)); requestAnimationFrame(revealInView); }, { passive: true });
  window.addEventListener("scroll", () => requestAnimationFrame(revealInView), { passive: true });
  window.addEventListener("load", () => { resized = true; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { resized = true; });
  measure();
  scrollWork();
  requestAnimationFrame(frame);

  /* ---------------------------------------------------------
     9. Menú móvil
  --------------------------------------------------------- */
  const burger = $("#burger"), menu = $("#menu");
  function setMenu(open) {
    menuOpen = open;
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Cerrar el menú" : "Abrir el menú");
    doc.style.overflow = open ? "hidden" : "";
    if (open) { header.classList.remove("hide"); header.classList.add("solid"); const f = $("a", menu); f && setTimeout(() => f.focus(), 300); }
  }
  if (burger && menu) {
    burger.addEventListener("click", () => setMenu(!menuOpen));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (!menuOpen) return;
      if (e.key === "Escape") { setMenu(false); burger.focus(); }
      if (e.key === "Tab") {
        const f = [burger, ...$$("a", menu)];
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    matchMedia("(min-width:1024px)").addEventListener("change", (e) => e.matches && menuOpen && setMenu(false));
  }
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));

  /* ---------------------------------------------------------
     10. Riel, trayectoria, contadores
  --------------------------------------------------------- */
  if (hasIO) {
    const railLinks = $$("#rail a");
    const ids = railLinks.map((a) => a.getAttribute("href").slice(1));
    const secIO = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        railLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    ids.forEach((id) => { const s = document.getElementById(id); s && secIO.observe(s); });

    const tray = $("#tray");
    if (tray) {
      const stepIO = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          tray.dataset.step = e.target.dataset.n;
          $$(".step", tray).forEach((s) => s.classList.toggle("active", s === e.target));
        });
      }, { rootMargin: "-45% 0px -45% 0px" });
      $$(".step", tray).forEach((s) => stepIO.observe(s));
    }

    const cIO = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        cIO.unobserve(e.target);
        const el = e.target;
        const to = parseFloat(el.dataset.countTo);
        const from = parseFloat(el.dataset.countFrom || 0);
        if (reduce) { el.textContent = String(to); return; }
        if (window.anime) {
          const o = { v: from };
          window.anime({ targets: o, v: to, round: 1, duration: 1800, easing: "easeOutExpo", update: () => (el.textContent = String(o.v)), complete: () => (el.textContent = String(to)) });
        } else {
          const s = performance.now();
          const tick = (n) => {
            const k = clamp((n - s) / 1600, 0, 1);
            el.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
            if (k < 1) requestAnimationFrame(tick); else el.textContent = String(to);
          };
          requestAnimationFrame(tick);
        }
      });
    }, { threshold: 0.6 });
    $$("[data-count-to]").forEach((el) => cIO.observe(el));
  }

  /* ---------------------------------------------------------
     11. Bento: foco de luz, tarjetas volteables, medallas
  --------------------------------------------------------- */
  $$(".bcard").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", e.clientX - r.left + "px");
    c.style.setProperty("--my", e.clientY - r.top + "px");
  }));
  $$(".flip").forEach((f) => {
    const btn = $(".flip-btn", f);
    const toggle = (v) => { f.classList.toggle("is-flipped", v); btn && btn.setAttribute("aria-expanded", String(v)); };
    btn && btn.addEventListener("click", (e) => { e.stopPropagation(); toggle(!f.classList.contains("is-flipped")); });
    f.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      if (e.target.closest(".flip-back")) toggle(false);
      else if (e.target.closest(".flip-front")) toggle(true);
    });
  });
  $$("[data-tilt]").forEach((m) => {
    if (reduce) return;
    m.addEventListener("pointermove", (e) => {
      const r = m.getBoundingClientRect();
      m.style.setProperty("--ty", ((e.clientX - r.left) / r.width - 0.5) * 30 + "deg");
      m.style.setProperty("--tx", -((e.clientY - r.top) / r.height - 0.5) * 30 + "deg");
    });
    m.addEventListener("pointerleave", () => { m.style.setProperty("--tx", "0deg"); m.style.setProperty("--ty", "0deg"); });
  });

  /* ---------------------------------------------------------
     12. Brasas (canvas del hero)
  --------------------------------------------------------- */
  (function embers() {
    const cv = $("#embers");
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext("2d");
    const GL = "enfermeríapoesíavolcánmemoriapalabra".split("");
    let w = 0, h = 0, dpr = 1, parts = [], visible = true, last = performance.now();
    function size() {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = Math.max(1, w * dpr); cv.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = w < 768 ? 36 : 80;
      parts = Array.from({ length: n }, (_, i) => make(i < n * 0.7 ? "e" : "g", true));
    }
    function make(type, init) {
      const gold = Math.random() > 0.5;
      return {
        type, x: Math.random() * w, y: init ? Math.random() * h : h + 20,
        vy: 12 + Math.random() * 28, amp: 8 + Math.random() * 18, f: 0.4 + Math.random() * 0.8, ph: Math.random() * 6.28,
        size: type === "e" ? 1 + Math.random() * 2 : 14 + Math.random() * 10,
        a: type === "e" ? 0.5 + Math.random() * 0.5 : 0.16 + Math.random() * 0.14,
        col: gold ? "226,176,74" : "232,89,43",
        g: GL[Math.floor(Math.random() * GL.length)], rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, t: Math.random() * 10
      };
    }
    function draw(dt) {
      ctx.clearRect(0, 0, w, h);
      const m = heroPtr;
      parts.forEach((p) => {
        p.t += dt; p.y -= p.vy * dt; p.rot += p.vr * dt;
        p.x += Math.sin(p.t * p.f + p.ph) * p.amp * dt;
        if (m.on) {
          const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
          if (d < 140 && d > 0.1) { const f = (1 - d / 140) * 70 * dt; p.x += (dx / d) * f; p.y += (dy / d) * f; }
        }
        if (p.y < -30) Object.assign(p, make(p.type, false), { x: Math.random() * w });
        const fade = clamp(p.y / (h * 0.3), 0, 1) * clamp((h - p.y) / 40, 0, 1);
        const al = p.a * fade;
        if (p.type === "e") {
          ctx.shadowBlur = 10; ctx.shadowColor = `rgba(${p.col},.9)`;
          ctx.fillStyle = `rgba(${p.col},${al})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.rot) * 0.4);
          ctx.font = `italic 600 ${p.size}px Fraunces, Georgia, serif`;
          ctx.fillStyle = `rgba(237,232,220,${al})`; ctx.fillText(p.g, 0, 0); ctx.restore();
        }
      });
      if (m.on) {
        ctx.lineWidth = 0.7;
        for (let i = 0; i < parts.length; i++) {
          for (let j = i + 1; j < parts.length; j++) {
            const a = parts[i], b = parts[j];
            if (a.type !== "e" || b.type !== "e") continue;
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 110) { ctx.strokeStyle = `rgba(226,176,74,${(1 - d / 110) * 0.35})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
          }
        }
      }
    }
    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (visible && !document.hidden) draw(dt);
      requestAnimationFrame(loop);
    }
    size();
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 200); });
    if (reduce) { draw(0.016); return; }
    if (hasIO) new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe($("#inicio"));
    requestAnimationFrame(loop);
  })();

  /* ---------------------------------------------------------
     13. Contacto: copiar, prellenado, formulario
  --------------------------------------------------------- */
  if (URL_FACEBOOK) { const li = $("#via-fb"); if (li) { li.hidden = false; $("#fb-link").href = URL_FACEBOOK; } }
  const waFloat = $("#wa-float");
  if (WHATSAPP_NUMBER && waFloat) {
    waFloat.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent("Hola Juan, me gustaría ponerme en contacto contigo.");
    waFloat.hidden = false;
    doc.classList.add("wa-on");
  }

  $$("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    const txt = b.dataset.copy;
    try { await navigator.clipboard.writeText(txt); }
    catch (_) { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (__) {} t.remove(); }
    const old = b.textContent; b.textContent = "¡Copiado!"; b.classList.add("ok");
    setTimeout(() => { b.textContent = old; b.classList.remove("ok"); }, 1800);
  }));

  const form = $("#form-contacto");
  const fMotivo = $("#f-motivo"), fLibro = $("#f-libro"), wrapLibro = $("#wrap-libro"), fMsg = $("#f-mensaje");
  function syncLibro() { if (wrapLibro) wrapLibro.hidden = fMotivo.value !== "Quiero uno de sus libros"; }
  if (form) {
    fMotivo.addEventListener("change", syncLibro);
    syncLibro();
    $$("[data-motivo]").forEach((a) => a.addEventListener("click", () => {
      fMotivo.value = a.dataset.motivo || fMotivo.value;
      syncLibro();
      if (a.dataset.libro) {
        fLibro.value = a.dataset.libro;
        if (fLibro.value !== a.dataset.libro) fLibro.value = "";
      }
      setTimeout(() => fMsg && fMsg.focus({ preventScroll: true }), 900);
    }));

    const fields = [["#f-nombre", "#e-nombre", "Cuéntale a Juan cómo te llamas."], ["#f-contacto", "#e-contacto", "Déjanos un correo o teléfono para responderte."], ["#f-mensaje", "#e-mensaje", "Escribe un mensaje para Juan."]];
    const check = () => {
      let ok = true, first = null;
      fields.forEach(([i, e, msg]) => {
        const inp = $(i), err = $(e);
        const bad = !inp.value.trim();
        inp.setAttribute("aria-invalid", String(bad));
        err.textContent = bad ? msg : "";
        if (bad) { ok = false; first = first || inp; }
      });
      if (first) first.focus();
      return ok;
    };
    fields.forEach(([i, e]) => $(i).addEventListener("input", () => { if ($(i).value.trim()) { $(i).setAttribute("aria-invalid", "false"); $(e).textContent = ""; } }));

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (!check()) return;
      const btn = $("#f-submit"), ok = $("#form-ok");
      btn.classList.add("loading");
      const nombre = $("#f-nombre").value.trim(), contacto = $("#f-contacto").value.trim(), motivo = fMotivo.value, libro = wrapLibro.hidden ? "" : fLibro.value, msg = fMsg.value.trim();
      const texto = `Hola Juan, soy ${nombre}. Motivo: ${motivo}. ${libro ? "Libro: " + libro + ". " : ""}${msg}. Mi contacto: ${contacto}`;
      setTimeout(() => {
        btn.classList.remove("loading");
        if (WHATSAPP_NUMBER) {
          window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
          ok.textContent = "¡Listo! Se abrió WhatsApp para enviarlo.";
        } else {
          const subject = "Mensaje desde tu sitio: " + motivo;
          window.location.href = "mailto:" + EMAIL_CONTACTO + "?cc=" + encodeURIComponent(EMAIL_2) + "&subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(texto);
          ok.textContent = "¡Listo! Se abrió tu aplicación para enviarlo.";
        }
        ok.hidden = false;
      }, 600);
    });
  }

  /* respaldo final: nada queda oculto */
  setTimeout(revealInView, 2200);
  revealInView();
})();
