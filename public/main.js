/* Aiqona Productions: pixel effects */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = matchMedia("(pointer: fine)").matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const css = (n) => getComputedStyle(document.body).getPropertyValue(n).trim();

  let palette = {};
  function readPalette() {
    palette = { bg: css("--bg"), bg2: css("--bg-2"), ink: css("--ink"), ink2: css("--ink-2"), accent: css("--accent"), accent2: css("--accent-2"), line: css("--line") };
  }
  readPalette();

  /* ---------- language: English / Arabic (right-to-left) ---------- */
  const I18N = (() => {
    const AR = window.AIQ_AR || {}, EX = window.AIQ_AR_EXTRA || {};
    let lang = "en";
    const meta = document.querySelector('meta[name="description"]');
    const en = { title: document.title, description: meta ? meta.content : "" };
    function apply(l) {
      lang = l === "ar" ? "ar" : "en"; const ar = lang === "ar";
      document.documentElement.lang = lang; document.documentElement.dir = ar ? "rtl" : "ltr";
      $$("[data-t]").forEach((el) => {
        if (el.dataset.en === undefined) el.dataset.en = el.innerHTML;
        const k = el.dataset.t, html = ar ? (AR[k] ?? EX[k] ?? el.dataset.en) : el.dataset.en;
        if (el.innerHTML !== html) el.innerHTML = html;
        if (el.dataset.final !== undefined) el.dataset.final = el.textContent;
      });
      document.title = ar ? EX.title : en.title;
      if (meta) meta.content = ar ? EX.description : en.description;
      const b = $(".lang-toggle");
      if (b) { b.textContent = ar ? "EN" : "عربي"; b.lang = ar ? "en" : "ar"; b.setAttribute("aria-label", ar ? "View the site in English" : "عرض الموقع بالعربية"); }
      const st = $(".steam-embed iframe");
      if (st) { const src = "https://store.steampowered.com/widget/4122640/" + (ar ? "?l=arabic" : ""); if (st.src !== src) st.src = src; }
      try { localStorage.setItem("aiq-lang", lang); } catch (e) {}
      document.dispatchEvent(new CustomEvent("aiq:lang", { detail: lang }));
    }
    function initial() {
      const q = new URLSearchParams(location.search).get("lang");
      if (q === "ar" || q === "en") return q;
      try { const saved = localStorage.getItem("aiq-lang"); if (saved) return saved; } catch (e) {}
      return (navigator.language || "").toLowerCase().startsWith("ar") ? "ar" : "en";
    }
    return { apply, initial, get lang() { return lang; }, t: (k, enText) => (lang === "ar" ? EX[k] || enText : enText), refresh: () => apply(lang) };
  })();

  function fitCanvas(cv, w, h, dpr = DPR) {
    w = w || cv.clientWidth; h = h || cv.clientHeight;
    cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }
  function onVisible(el, cb, opts = { threshold: 0.15 }) {
    const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting, e)), opts);
    io.observe(el); return io;
  }

  /* ---------- pixel dissolve (boot + reveals) ---------- */
  function dissolve(cv, color, { cell = 24, dur = 700, onDone } = {}) {
    const w = cv.clientWidth, h = cv.clientHeight;
    const ctx = fitCanvas(cv, w, h, 1);
    const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
    const order = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) order.push([x, y, Math.random() * 0.75 + (x / cols) * 0.25]);
    order.sort((a, b) => a[2] - b[2]);
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    if (RM) { ctx.clearRect(0, 0, w, h); onDone && onDone(); return; }
    const t0 = performance.now(); let i = 0;
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur), n = Math.floor(p * order.length);
      for (; i < n; i++) ctx.clearRect(order[i][0] * cell, order[i][1] * cell, cell, cell);
      if (p < 1) requestAnimationFrame(step); else { ctx.clearRect(0, 0, w, h); onDone && onDone(); }
    })(t0);
  }

  /* ---------- boot ---------- */
  const boot = $("#boot");
  let booted = false;
  function endBoot() {
    if (booted) return; booted = true;
    boot.classList.add("done");
    dissolve($("#boot-wipe"), "#000", { cell: 32, dur: 650, onDone: () => boot.remove() });
    document.dispatchEvent(new Event("aiq:booted"));
  }
  (function runBoot() {
    let seen = false;
    try { seen = sessionStorage.getItem("aiq-boot") === "1"; sessionStorage.setItem("aiq-boot", "1"); } catch (e) {}
    const bar = $(".boot-bar i"), dots = $(".boot-dots");
    if (RM || seen) { boot.querySelector(".boot-inner").style.display = "none"; return setTimeout(endBoot, 50); }
    let p = 0;
    const iv = setInterval(() => {
      p = Math.min(100, p + rand(6, 18)); bar.style.width = p + "%";
      dots.textContent = ".".repeat((p / 12 | 0) % 4);
      if (p >= 100) { clearInterval(iv); setTimeout(endBoot, 180); }
    }, 90);
    ["keydown", "pointerdown", "wheel", "touchstart"].forEach((ev) => addEventListener(ev, () => { clearInterval(iv); endBoot(); }, { once: true, passive: true }));
  })();

  /* ---------- nav ---------- */
  const nav = $(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const burger = $(".burger"), links = $(".nav-links");
  burger.addEventListener("click", () => { const o = links.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
  links.addEventListener("click", (e) => { if (e.target.tagName === "A") { links.classList.remove("open"); burger.setAttribute("aria-expanded", false); } });

  // Always open at the top. In-page links scroll without leaving "#section" in the address,
  // so a reload starts from the beginning; a shared link such as aiqona.co/#contact still works.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  (function startPosition() {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && target.id !== "top") setTimeout(() => target.scrollIntoView(), 0);
    else scrollTo(0, 0);
  })();
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute("href").slice(1), el = id ? document.getElementById(id) : null;
    e.preventDefault();
    if (!el || id === "top") scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
    else el.scrollIntoView({ behavior: RM ? "auto" : "smooth" });
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
  const navMap = new Map($$(".nav-links a").map((a) => [a.getAttribute("href").slice(1), a]));
  const secIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { navMap.forEach((a) => a.classList.remove("active")); navMap.get(e.target.id)?.classList.add("active"); }
  }), { rootMargin: "-45% 0px -50% 0px" });
  navMap.forEach((_, id) => { const s = document.getElementById(id); s && secIO.observe(s); });

  const crtBtn = $(".crt-toggle");
  crtBtn.addEventListener("click", () => {
    const off = document.body.classList.toggle("no-crt");
    crtBtn.setAttribute("aria-pressed", String(!off));
  });

  /* ---------- mood ---------- */
  const moodListeners = [];
  $$(".mood button").forEach((b) => b.addEventListener("click", () => setMood(b.dataset.mood)));
  $(".mood").addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const bs = $$(".mood button"), i = bs.findIndex((b) => b.getAttribute("aria-checked") === "true");
    const n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length]; n.focus(); setMood(n.dataset.mood);
  });
  function setMood(m) {
    if (document.body.dataset.mood === m) return;
    document.body.dataset.mood = m;
    $$(".mood button").forEach((b) => { const on = b.dataset.mood === m; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
    readPalette();
    moodListeners.forEach((f) => f(m));
  }
  $$(".mood button").forEach((b) => (b.tabIndex = b.getAttribute("aria-checked") === "true" ? 0 : -1));

  /* ---------- hero: the logo as living pixels ---------- */
  (function hero() {
    const cv = $("#hero-canvas"), hero = $(".hero");
    const L = window.AIQ_LOGO; if (!L) return;
    let ctx, W, H, cell, sub, parts = [], bg = [], flashes = [], running = true, t = 0, glitchT = 0;
    const mouse = { x: -9999, y: -9999, px: -9999, py: -9999, down: false };
    const MOODS = {
      action: { k: 0.09, damp: 0.78, trail: 0.35, jitter: 0 },
      horror: { k: 0.035, damp: 0.86, trail: 0.22, jitter: 0.02 },
      comedy: { k: 0.13, damp: 0.72, trail: 1, jitter: 0 },
      story: { k: 0.022, damp: 0.9, trail: 0.12, jitter: 0 },
    };
    let mood = document.body.dataset.mood;

    function build() {
      W = hero.clientWidth; H = hero.clientHeight;
      ctx = fitCanvas(cv, W, H);
      const markW = L.mark[0].length, markH = L.mark.length;
      cell = Math.max(3, Math.floor(Math.min(W * (W < 760 ? 0.9 : 0.78), 1180) / markW));
      sub = Math.max(2, Math.round(cell * 0.42));
      const subW = L.sub[0].length * sub;
      const totalH = markH * cell + cell * 2.2 + L.sub.length * sub;
      const ox = Math.round((W - markW * cell) / 2);
      const oy = Math.round(Math.max(130, H * (W < 760 ? 0.3 : 0.36) - totalH / 2));
      const old = parts; parts = [];
      const push = (hx, hy, s, kind) => {
        const o = old[parts.length];
        parts.push({ hx, hy, s, kind, x: o ? o.x : rand(0, W), y: o ? o.y : rand(0, H), vx: 0, vy: 0, heat: 0, ph: Math.random() * 6.28 });
      };
      L.mark.forEach((row, y) => [...row].forEach((c, x) => c === "1" && push(ox + x * cell, oy + y * cell, cell, 0)));
      const sx = Math.round((W - subW) / 2), sy = oy + markH * cell + cell * 2.2;
      L.sub.forEach((row, y) => [...row].forEach((c, x) => c === "1" && push(sx + x * sub, sy + y * sub, sub, 1)));
      makeBg();
    }
    function makeBg() {
      bg = [];
      const n = Math.round((W * H) / (mood === "comedy" ? 9000 : 7000));
      for (let i = 0; i < n; i++) bg.push({ x: rand(0, W), y: rand(0, H), v: rand(0.3, 1), s: Math.random() < 0.15 ? 2 : 1, ph: rand(0, 6.28), c: Math.random() });
    }
    function scatter(power = 1, cx = W / 2, cy = H / 2) {
      parts.forEach((p) => {
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
        const f = (power * 2200) / (d + 120);
        p.vx += (dx / d) * f * rand(0.6, 1.4); p.vy += (dy / d) * f * rand(0.6, 1.4); p.heat = 1;
      });
    }
    function flash() {
      const c = 40, cols = Math.ceil(W / c), rows = Math.ceil(H / c);
      for (let i = 0; i < cols * rows * 0.35; i++) flashes.push({ x: (Math.random() * cols | 0) * c, y: (Math.random() * rows | 0) * c, c, a: rand(0.5, 1), d: rand(0.03, 0.08) });
    }

    function drawBg() {
      const g = palette;
      if (mood === "action") {
        ctx.fillStyle = g.accent;
        bg.forEach((b) => {
          b.x -= b.v * 14; if (b.x < -80) { b.x = W + rand(0, 200); b.y = rand(0, H); }
          ctx.globalAlpha = 0.15 + b.v * 0.35; ctx.fillRect(b.x | 0, (b.y / 4 | 0) * 4, 10 + b.v * 50, b.s * 2);
        });
      } else if (mood === "horror") {
        bg.forEach((b) => {
          b.y -= b.v * 0.3; b.x += Math.sin(t * 0.01 + b.ph) * 0.3; if (b.y < -10) { b.y = H + 10; b.x = rand(0, W); }
          const a = (Math.sin(t * 0.03 + b.ph) + 1) * 0.5;
          ctx.globalAlpha = a * 0.5; ctx.fillStyle = b.c < 0.85 ? "#3a0a0a" : g.accent;
          const s = b.c < 0.85 ? 4 : 3; ctx.fillRect((b.x / s | 0) * s, (b.y / s | 0) * s, s * b.s, s * b.s);
        });
        // a pair of eyes that blinks open in the dark now and then
        const e = (t % 900);
        if (e < 160) {
          const open = e < 10 || e > 150 ? 0.3 : 1, ex = W * 0.82, ey = H * 0.72;
          ctx.globalAlpha = 0.85; ctx.fillStyle = g.accent;
          ctx.fillRect(ex, ey, 12, 6 * open); ctx.fillRect(ex + 30, ey, 12, 6 * open);
        }
      } else if (mood === "comedy") {
        const cols = [g.accent, g.accent2, "#5ee1e6", "#8cf06e", g.ink];
        bg.forEach((b) => {
          b.y += b.v * 2.2; b.x += Math.sin(t * 0.05 + b.ph) * 1.2; if (b.y > H + 10) { b.y = -10; b.x = rand(0, W); }
          ctx.globalAlpha = 0.75; ctx.fillStyle = cols[(b.c * cols.length) | 0];
          const s = 4 + b.s * 2, flip = Math.abs(Math.sin(t * 0.08 + b.ph));
          ctx.fillRect(b.x | 0, b.y | 0, s, Math.max(1, s * flip));
        });
      } else {
        bg.forEach((b) => {
          b.y -= b.v * 0.15; if (b.y < -4) { b.y = H + 4; b.x = rand(0, W); }
          const a = (Math.sin(t * 0.02 * b.v + b.ph) + 1) * 0.5;
          ctx.globalAlpha = a * 0.8; ctx.fillStyle = b.c > 0.7 ? g.accent2 : g.accent;
          const s = b.s * 2; ctx.fillRect(b.x | 0, b.y | 0, s, s);
          if (b.s === 2 && a > 0.9) { ctx.globalAlpha = a * 0.3; ctx.fillRect((b.x | 0) - 4, (b.y | 0) + 1, 10, 2); ctx.fillRect((b.x | 0) + 1, (b.y | 0) - 4, 2, 10); }
        });
      }
      ctx.globalAlpha = 1;
    }

    function frame() {
      if (!running) return;
      t++;
      const M = MOODS[mood];
      // clear (some moods leave trails)
      ctx.globalAlpha = M.trail; ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      drawBg();

      const R = cell * 9, R2 = R * R;
      const mvx = mouse.x - mouse.px, mvy = mouse.y - mouse.py; mouse.px = mouse.x; mouse.py = mouse.y;
      const flicker = mood === "horror" && Math.random() < 0.04;
      if (mood === "horror" && Math.random() < 0.006) glitchT = 14;

      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        let hx = p.hx, hy = p.hy;
        if (mood === "comedy") hy += Math.sin(t * 0.09 + p.hx * 0.02) * cell * 0.35;
        if (mood === "story") { hy += Math.sin(t * 0.015 + p.hx * 0.006) * cell * 0.25; }
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / R);
          if (mood === "story") { p.vx += mvx * f * 0.08; p.vy += mvy * f * 0.08; }
          else { p.vx += (dx / d) * f * (mood === "action" ? 7 : 5); p.vy += (dy / d) * f * (mood === "action" ? 7 : 5); }
          p.heat = Math.min(1, p.heat + f * 0.5);
        }
        if (M.jitter && Math.random() < M.jitter) { p.vx += rand(-6, 6); }
        p.vx += (hx - p.x) * M.k; p.vy += (hy - p.y) * M.k;
        p.vx *= M.damp; p.vy *= M.damp;
        p.x += p.vx; p.y += p.vy;
        p.heat *= 0.96;
        if (mood !== "comedy" && mood !== "story" && Math.abs(p.vx) + Math.abs(p.vy) < 0.05 && Math.abs(hx - p.x) + Math.abs(hy - p.y) < 0.6) { p.x = hx; p.y = hy; p.vx = p.vy = 0; }
      }

      // draw particles snapped to their own grid
      const ink = palette.ink, acc = palette.accent;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (flicker && (i % 7 === 0)) continue;
        const s = p.s, x = Math.round(p.x), y = Math.round(p.y);
        ctx.fillStyle = p.heat > 0.25 ? acc : (p.kind ? palette.ink2 : ink);
        const gap = s > 6 ? 1 : 0;
        ctx.fillRect(x, y, s - gap, s - gap);
      }

      // horror glitch: displace horizontal bands
      if (glitchT > 0) {
        glitchT--;
        for (let k = 0; k < 3; k++) {
          const by = rand(0, H) | 0, bh = rand(6, 40) | 0, off = rand(-40, 40) | 0;
          ctx.drawImage(cv, 0, by * DPR, cv.width, bh * DPR, off, by, W, bh);
        }
      }
      // mode-switch flashes
      if (flashes.length) {
        ctx.fillStyle = palette.accent;
        flashes = flashes.filter((f) => { ctx.globalAlpha = f.a; ctx.fillRect(f.x, f.y, f.c - 2, f.c - 2); f.a -= f.d; return f.a > 0; });
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(frame);
    }

    function staticDraw() {
      ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);
      parts.forEach((p) => { ctx.fillStyle = p.kind ? palette.ink2 : palette.ink; ctx.fillRect(p.hx, p.hy, p.s - 1, p.s - 1); });
    }

    build();
    if (RM) { staticDraw(); addEventListener("resize", () => { build(); staticDraw(); }); moodListeners.push(() => { build(); staticDraw(); }); return; }

    hero.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener("pointerleave", () => { mouse.x = mouse.y = mouse.px = mouse.py = -9999; });
    cv.addEventListener("pointerdown", (e) => { const r = cv.getBoundingClientRect(); scatter(1.4, e.clientX - r.left, e.clientY - r.top); });
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 120); });
    moodListeners.push((m) => { mood = m; makeBg(); flash(); scatter(0.6); });
    onVisible(hero, (v) => { const was = running; running = v; if (v && !was) requestAnimationFrame(frame); }, { threshold: 0 });
    // start: pixels fly in from everywhere once the boot screen clears
    document.addEventListener("aiq:booted", () => { parts.forEach((p) => { p.x = rand(-W * 0.2, W * 1.2); p.y = rand(-H * 0.2, H * 1.2); p.heat = 1; }); }, { once: true });
    requestAnimationFrame(frame);
  })();

  /* ---------- cursor pixel trail ---------- */
  (function trail() {
    if (!FINE || RM) return;
    const cv = $("#cursor-trail"); let ctx, W, H, bits = [], last = 0;
    const size = () => { W = innerWidth; H = innerHeight; ctx = fitCanvas(cv, W, H); };
    size(); addEventListener("resize", size);
    addEventListener("pointermove", (e) => {
      const g = 8, x = Math.floor(e.clientX / g) * g, y = Math.floor(e.clientY / g) * g;
      if (bits.length && bits[bits.length - 1].x === x && bits[bits.length - 1].y === y) return;
      bits.push({ x, y, a: 1 });
      if (bits.length > 40) bits.shift();
      if (!last) loop();
    }, { passive: true });
    function loop() {
      ctx.clearRect(0, 0, W, H);
      bits = bits.filter((b) => b.a > 0);
      bits.forEach((b) => { ctx.globalAlpha = b.a * 0.7; ctx.fillStyle = palette.accent; ctx.fillRect(b.x, b.y, 6, 6); b.a -= 0.06; });
      ctx.globalAlpha = 1;
      last = bits.length ? requestAnimationFrame(loop) : 0;
    }
  })();

  /* ---------- news: posts come from assets/news.js ---------- */
  (function news() {
    const grid = $("#news-grid"), posts = (window.AIQ_NEWS || []).slice();
    if (!grid) return;
    if (!posts.length) { $("#news").style.display = "none"; return; }
    posts.sort((a, b) => (a.date < b.date ? 1 : -1));
    const cards = posts.slice(0, 6).map((p) => {
      const a = document.createElement("a");
      a.className = "news-card reveal"; a.href = p.url; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML =
        (p.image ? `<div class="news-media"><canvas class="mosaic" data-src="${p.image}" role="img"></canvas>${p.video ? '<span class="news-video" data-t="newsVideo">VIDEO</span>' : ""}</div>` : "") +
        `<div class="news-body"><time class="news-date" datetime="${p.date}"></time><h3></h3><p></p><span class="news-view" data-t="newsView">View on X &#8599;</span></div>`;
      grid.appendChild(a);
      return { a, p };
    });
    function fill(lang) {
      const loc = lang === "ar" ? "ar-u-nu-latn" : "en-GB";
      cards.forEach(({ a, p }) => {
        const t = (lang === "ar" ? p.ar : p.en) || p.en || p.ar || {};
        a.querySelector("h3").textContent = t.title || "";
        a.querySelector("p").textContent = t.text || "";
        a.querySelector("time").textContent = new Date(p.date + "T12:00:00").toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" });
        const cv = a.querySelector("canvas"); if (cv) cv.setAttribute("aria-label", t.title || "");
        a.lang = t === p.ar ? "ar" : "en";
      });
    }
    fill("en");
    document.addEventListener("aiq:lang", (e) => fill(e.detail));
  })();

  /* ---------- reveal + scramble + counters ---------- */
  const GLYPHS = "▓▒░█▄▀■□01#@$%&*+=?/\\<>";
  function scramble(el) {
    if (el.dataset.final === undefined) el.dataset.final = el.textContent;
    const final = el.dataset.final;
    if (RM) return;
    let f = 0; const total = 18;
    (function step() {
      el.textContent = [...final].map((ch, i) => (ch === " " || f / total > i / final.length + 0.15 ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
      if (++f <= total + 4) requestAnimationFrame(step); else el.textContent = el.dataset.final;
    })();
  }
  function countUp(el) {
    const to = +el.dataset.count, suf = el.dataset.suffix || "", dur = RM ? 0 : 1400, t0 = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - t0) / (dur || 1)), e = 1 - Math.pow(1 - p, 3);
      const v = Math.round(to * e);
      el.textContent = v.toLocaleString("en-US") + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  const revealIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target; revealIO.unobserve(el);
    el.classList.add("shown");
    if (!RM) {
      const v = document.createElement("canvas"); v.className = "px-veil"; el.appendChild(v);
      const host = el.closest(".section-alt") ? palette.bg2 : palette.bg;
      dissolve(v, host, { cell: el.offsetWidth > 600 ? 28 : 18, dur: 620, onDone: () => v.remove() });
    }
    $$(".scramble", el).forEach(scramble);
    $$("[data-count]", el).forEach(countUp);
  }), { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  $$(".reveal").forEach((el) => revealIO.observe(el));

  /* ---------- press logo strip: logos come into focus as they pass the centre ---------- */
  // Add each article link to `url` once collected. Logos are the outlets' official files.
  const OUTLETS = [
    { name: "IGN", logo: "ign.svg", url: "" },
    { name: "IGN Africa", logo: "ign.svg", tag: "Africa", url: "" },
    { name: "IGN France", logo: "ign.svg", tag: "France", url: "" },
    { name: "IGN India", logo: "ign.svg", tag: "India", url: "" },
    { name: "Kotaku", logo: "kotaku.svg", url: "" },
    { name: "80 Level", logo: "80lv.svg", url: "" },
    { name: "GameTrailers", logo: "gametrailers.png", url: "" },
    { name: "TrueGaming", logo: "truegaming.svg", tone: true, url: "" },
    { name: "AUTOMATON", logo: "automaton.svg", url: "" },
    { name: "Denfaminicogamer", logo: "denfaminicogamer.svg", url: "" },
    { name: "IndieBunny", logo: "indiebunny.png", url: "" },
    { name: "The Gaming Nest", logo: "thegamingnest.png", text: "The Gaming Nest", url: "" },
    { name: "GameHypes", text: "GameHypes", url: "" },
    { name: "Bijetic", logo: "bijetic.png", tone: true, url: "" },
  ];
  (function pressStrip() {
    const track = $("#press-track"); if (!track) return;
    const H = 34, imgs = {}, logos = [];
    const make = (o, dup) => {
      const el = document.createElement(o.url ? "a" : "span");
      el.className = "outlet";
      if (o.url) { el.href = o.url; el.target = "_blank"; el.rel = "noopener"; }
      el.setAttribute("aria-label", o.name); if (dup) el.setAttribute("aria-hidden", "true");
      if (o.logo) {
        const cv = document.createElement("canvas"); el.appendChild(cv);
        const img = imgs[o.logo] || (imgs[o.logo] = Object.assign(new Image(), { src: "assets/press/" + o.logo }));
        logos.push({ el, cv, img, tone: !!o.tone, block: -1, hot: false });
      }
      if (o.text) { const t = document.createElement("span"); t.className = "outlet-name"; t.textContent = o.text; el.appendChild(t); }
      if (o.tag) { const t = document.createElement("b"); t.className = "outlet-tag"; t.textContent = o.tag; t.dataset.t = o.tag; el.appendChild(t); }
      track.appendChild(el);
    };
    OUTLETS.forEach((o) => make(o)); OUTLETS.forEach((o) => make(o, true));
    const tint = document.createElement("canvas"), small = document.createElement("canvas");
    // one-colour mask; multi-colour logos keep their detail by mapping brightness to opacity
    function maskOf(L, w, h) {
      if (L.mask && L.mask.width === w) return L.mask;
      const m = document.createElement("canvas"); m.width = w; m.height = h;
      const c = m.getContext("2d"); c.drawImage(L.img, 0, 0, w, h);
      if (L.tone) {
        const d = c.getImageData(0, 0, w, h), p = d.data;
        for (let i = 0; i < p.length; i += 4) {
          const lum = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255;
          p[i + 3] = p[i + 3] * (0.18 + 0.82 * lum * lum);
        }
        c.putImageData(d, 0, 0);
      }
      return (L.mask = m);
    }
    function paint(L) {
      const { cv, img } = L; if (!img.naturalWidth) return;
      const w = Math.round(H * img.naturalWidth / img.naturalHeight);
      if (cv.width !== w * DPR) { cv.width = w * DPR; cv.height = H * DPR; cv.style.width = w + "px"; }
      // tint the logo to one colour
      tint.width = cv.width; tint.height = cv.height;
      const t = tint.getContext("2d"); t.clearRect(0, 0, tint.width, tint.height);
      t.globalCompositeOperation = "source-over"; t.drawImage(maskOf(L, tint.width, tint.height), 0, 0);
      t.globalCompositeOperation = "source-in"; t.fillStyle = L.hot ? palette.accent : palette.ink2; t.fillRect(0, 0, tint.width, tint.height);
      // pixelate
      const ctx = cv.getContext("2d"); ctx.clearRect(0, 0, cv.width, cv.height);
      const b = Math.max(1, L.block * DPR);
      if (b <= 1) { ctx.imageSmoothingEnabled = true; ctx.drawImage(tint, 0, 0); return; }
      small.width = Math.max(1, Math.ceil(cv.width / b)); small.height = Math.max(1, Math.ceil(cv.height / b));
      const s = small.getContext("2d"); s.imageSmoothingEnabled = true; s.clearRect(0, 0, small.width, small.height);
      s.drawImage(tint, 0, 0, small.width, small.height);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0, small.width, small.height, 0, 0, small.width * b, small.height * b);
    }
    logos.forEach((L) => {
      L.el.addEventListener("pointerenter", () => { L.hot = true; L.block = -1; });
      L.el.addEventListener("pointerleave", () => { L.hot = false; L.block = -1; });
      const fit = () => { L.cv.style.width = Math.round(H * L.img.naturalWidth / L.img.naturalHeight) + "px"; L.block = -1; };
      L.cv.style.width = "0px";
      if (L.img.complete && L.img.naturalWidth) fit(); else L.img.addEventListener("load", fit);
    });
    moodListeners.push(() => logos.forEach((L) => (L.block = -1)));
    let on = false;
    function frame() {
      if (!on) return;
      const box = track.parentElement.getBoundingClientRect(), mid = box.left + box.width / 2, half = box.width / 2;
      logos.forEach((L) => {
        const r = L.cv.getBoundingClientRect();
        if (r.right < box.left - 50 || r.left > box.right + 50) return;
        const d = Math.min(1, Math.abs(r.left + r.width / 2 - mid) / half);
        const want = RM || L.hot ? 1 : Math.max(1, Math.round(1 + 6 * d * d));
        if (want !== L.block) { L.block = want; paint(L); }
      });
      requestAnimationFrame(frame);
    }
    onVisible(track, (v) => { if (v && !on) { on = true; requestAnimationFrame(frame); } else if (!v) on = false; }, { threshold: 0 });
  })();

  if (!FINE) $$(".media-badge").forEach((b) => { b.dataset.t = "TAP TO RENDER"; b.dataset.en = b.textContent = "TAP TO RENDER"; });
  /* ---------- mosaic image: pixelated until you look closer ---------- */
  $$(".mosaic").forEach((cv) => {
    const img = new Image(), wrap = cv.parentElement;
    let ctx, W, H, block = 40, target = 18, ok = false, raf = 0;
    img.onload = () => { ok = true; size(); draw(); };
    img.onerror = () => { const bd = wrap.querySelector(".media-badge"); if (bd) bd.textContent = "IMAGE UNAVAILABLE OFFLINE"; noise(); };
    img.src = cv.dataset.src;
    cv.setSrc = (u) => { if (!u || u === img.src) return; cv.dataset.src = u; const n = new Image(); n.onload = () => { img.src = u; }; n.src = u; };
    function size() { W = cv.clientWidth; H = cv.clientHeight; ctx = fitCanvas(cv, W, H, 1); }
    function draw() {
      if (!ok) return;
      const b = Math.max(1, Math.round(block));
      const sw = Math.max(1, Math.ceil(W / b)), sh = Math.max(1, Math.ceil(H / b));
      const off = draw.off || (draw.off = document.createElement("canvas"));
      off.width = sw; off.height = sh;
      const o = off.getContext("2d"); o.imageSmoothingEnabled = true; o.drawImage(img, 0, 0, sw, sh);
      ctx.imageSmoothingEnabled = b <= 1; ctx.clearRect(0, 0, W, H);
      if (b <= 1) ctx.drawImage(img, 0, 0, W, H); else ctx.drawImage(off, 0, 0, sw, sh, 0, 0, sw * b, sh * b);
      wrap.classList.toggle("sharp", b <= 1);
    }
    function animateTo(v) {
      target = v; cancelAnimationFrame(raf);
      (function step() {
        block += (target - block) * 0.14;
        if (Math.abs(target - block) < 0.4) block = target;
        draw(); if (block !== target) raf = requestAnimationFrame(step);
      })();
    }
    function noise() { size(); for (let y = 0; y < H; y += 10) for (let x = 0; x < W; x += 10) { const v = Math.random() * 40 | 0; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x, y, 10, 10); } }
    if (RM) block = target = 1;
    wrap.addEventListener("pointerenter", () => animateTo(1));
    wrap.addEventListener("pointerleave", () => animateTo(14));
    cv.addEventListener("click", () => animateTo(block > 2 ? 1 : 14));
    onVisible(cv, (v) => v && ok && animateTo(target === 18 ? 14 : target));
    addEventListener("resize", () => { if (ok) { size(); draw(); } });
  });

  /* ---------- static noise for the teaser ---------- */
  $$(".game-teaser .static").forEach((cv) => {
    const w = 160, h = 90; cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d"), id = ctx.createImageData(w, h);
    let on = false, last = 0, bar = 0;
    function draw(t) {
      if (!on) return;
      if (t - last > 70) {
        last = t; bar = (bar + 3) % h;
        for (let i = 0; i < w * h; i++) {
          const y = (i / w) | 0; let v = Math.random() * 90;
          if (Math.abs(y - bar) < 3) v += 60;
          id.data[i * 4] = v + (Math.random() < 0.02 ? 120 : 0); id.data[i * 4 + 1] = v * 0.8; id.data[i * 4 + 2] = v * 0.8; id.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(id, 0, 0);
      }
      requestAnimationFrame(draw);
    }
    if (RM) { on = true; draw(999); on = false; return; }
    onVisible(cv, (v) => { if (v && !on) { on = true; requestAnimationFrame(draw); } else if (!v) on = false; }, { threshold: 0 });
  });

  /* ---------- pixel icons ---------- */
  const ICONS = {
    pad: ["................", "................", "................", "...##########...", "..############..", ".##.##########.#", ".#...######.#..#", ".##.##########.#", ".#############.#", ".######..######.", ".#####....#####.", ".####......####.", "..##........##..", "................", "................", "................"],
    cursor: ["................", ".##.............", ".#a#............", ".#aa#...........", ".#aaa#..........", ".#aaaa#.........", ".#aaaaa#........", ".#aaaaaa#.......", ".#aaaaaaa#......", ".#aaaaa####.....", ".#aa#aa#........", ".#a#.#aa#.......", ".##..#aa#.......", ".....#aa#.......", "......##........", "................"],
    frames: ["................", ".#####.#####.###", ".#...#.#...#.#..", ".#.a.#.#..a#.#..", ".#aaa#.#.aa#.#.a", ".#.a.#.#.a.#.#a.", ".#a.a#.#a.a#.#.a", ".#####.#####.###", "................", "..a.....a.....a.", "................", "................", "....######......", "....#....#......", "....######......", "................"],
    camera: ["................", "................", "...####.........", "..#aaaa#..##....", "..#aaaa#.#..#...", "..######.#..#...", ".############...", ".#..........#..#", ".#..aaaa....#.##", ".#..aaaa....####", ".#..aaaa....#.##", ".#..........#..#", ".############...", "....#....#......", "...#......#.....", "................"],
  };
  function drawIcons() {
    $$(".px-icon").forEach((cv) => {
      const m = ICONS[cv.dataset.icon]; if (!m) return;
      cv.width = 16; cv.height = 16; const ctx = cv.getContext("2d"); ctx.clearRect(0, 0, 16, 16);
      m.forEach((row, y) => [...row].forEach((c, x) => { if (c === ".") return; ctx.fillStyle = c === "a" ? palette.accent : palette.ink; ctx.fillRect(x, y, 1, 1); }));
    });
  }
  drawIcons(); moodListeners.push(drawIcons);

  /* ---------- avatars: symmetric pixel sigils seeded by name ---------- */
  function drawAvatars() {
    $$(".avatar").forEach((cv) => {
      let h = 2166136261; for (const ch of cv.dataset.seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507), h ^= h >>> 13, (h >>> 0) / 4294967296));
      const n = 12; cv.width = n; cv.height = n; const ctx = cv.getContext("2d");
      ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, n, n);
      for (let y = 1; y < n - 1; y++) for (let x = 1; x < n / 2; x++) {
        const r = rnd(); if (r < 0.45) continue;
        ctx.fillStyle = r > 0.85 ? palette.accent : palette.ink;
        ctx.fillRect(x, y, 1, 1); ctx.fillRect(n - 1 - x, y, 1, 1);
      }
    });
  }
  drawAvatars(); moodListeners.push(drawAvatars);

  /* ---------- timeline runner ---------- */
  (function runner() {
    const tl = $(".timeline"); if (!tl) return;
    const cv = $(".runner", tl), items = $$("li", tl);
    const SPR = [
      ["..####..", "..####..", "...##...", ".######.", "#.####.#", "..####..", "..#..#..", ".##..##."],
      ["..####..", "..####..", "...##...", ".######.", ".#####..", "..####..", "...##...", "...##..."],
    ];
    let ctx, W, prog = 0, shown = 0, raf = 0;
    const size = () => { W = cv.clientWidth; ctx = fitCanvas(cv, W, 64); };
    size(); addEventListener("resize", size);
    function target() {
      const r = tl.getBoundingClientRect();
      return Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.2)));
    }
    function draw() {
      shown += (prog - shown) * 0.12;
      ctx.clearRect(0, 0, W, 64);
      const px = 5, x = Math.max(0, shown * (W - 8 * px)), frame = Math.floor(x / 18) % 2;
      // dust behind
      ctx.fillStyle = palette.line;
      for (let i = 1; i < 6; i++) ctx.fillRect(x - i * 14, 56 - (i % 2) * 4, 4, 4);
      SPR[frame].forEach((row, y) => [...row].forEach((c, i) => { if (c === "#") { ctx.fillStyle = y < 2 ? palette.accent : palette.ink; ctx.fillRect(x + i * px, 22 + y * px, px, px); } }));
      const reach = shown * items.length;
      items.forEach((li, i) => li.classList.toggle("lit", i < reach + 0.4));
      raf = Math.abs(prog - shown) > 0.001 ? requestAnimationFrame(draw) : 0;
    }
    const kick = () => { prog = target(); if (!raf) raf = requestAnimationFrame(draw); };
    addEventListener("scroll", kick, { passive: true }); kick();
    moodListeners.push(kick);
  })();

  /* ---------- press kit art: a wave of pixels ---------- */
  $$(".kit-art").forEach((cv) => {
    let ctx, W, H, on = false;
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; ctx = fitCanvas(cv, W, H); };
    size(); addEventListener("resize", size);
    function draw(t) {
      if (!on) return;
      ctx.clearRect(0, 0, W, H);
      const c = 10, cols = Math.floor(W / c), rows = Math.floor(H / c);
      for (let x = 0; x < cols; x++) {
        const hgt = (Math.sin(x * 0.35 + t * 0.003) * 0.5 + 0.5) * (Math.sin(x * 0.11 - t * 0.0017) * 0.5 + 0.5);
        const n = Math.round(hgt * rows);
        for (let y = 0; y < n; y++) { ctx.fillStyle = y === n - 1 ? palette.accent : palette.line; ctx.fillRect(x * c, H - (y + 1) * c, c - 2, c - 2); }
      }
      if (!RM) requestAnimationFrame(draw);
    }
    onVisible(cv, (v) => { if (v && !on) { on = true; requestAnimationFrame(draw); } else if (!v) on = false; }, { threshold: 0 });
  });

  /* ---------- footer: pixel fire ---------- */
  (function fire() {
    const cv = $("#footer-canvas"), foot = $(".footer"); if (!cv) return;
    const w = 120; let h = 60, buf, ctx, img, on = false, last = 0, heat = 0.55;
    function size() {
      h = Math.max(30, Math.round(w * foot.clientHeight / Math.max(1, foot.clientWidth)));
      cv.width = w; cv.height = h; ctx = cv.getContext("2d"); img = ctx.createImageData(w, h); buf = new Float32Array(w * h);
    }
    size(); addEventListener("resize", size);
    foot.addEventListener("pointermove", (e) => { const r = foot.getBoundingClientRect(); heat = 0.45 + 0.5 * (1 - (e.clientY - r.top) / r.height); });
    foot.addEventListener("pointerleave", () => (heat = 0.55));
    const hex = (s) => { s = s.replace("#", ""); if (s.length === 3) s = [...s].map((c) => c + c).join(""); const n = parseInt(s, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    function step(t) {
      if (!on) return;
      if (t - last > 50) {
        last = t;
        for (let x = 0; x < w; x++) buf[(h - 1) * w + x] = Math.random() < heat ? 1 : 0;
        for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) {
          const src = (y + 1) * w + x, dx = Math.min(w - 1, Math.max(0, x + ((Math.random() * 3) | 0) - 1));
          buf[y * w + dx] = Math.max(0, buf[src] - Math.random() * 0.032);
        }
        const a = hex(palette.accent), b = hex(palette.accent2 || palette.accent), bgc = hex(palette.bg);
        for (let i = 0; i < w * h; i++) {
          const v = buf[i], q = Math.round(v * 5) / 5; // posterize
          let c;
          if (q < 0.2) c = bgc; else if (q < 0.6) c = [0, 1, 2].map((k) => bgc[k] + (a[k] - bgc[k]) * (q / 0.6) * 0.5); else c = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * ((q - 0.6) / 0.4));
          img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      }
      requestAnimationFrame(step);
    }
    if (RM) return;
    onVisible(foot, (v) => { if (v && !on) { on = true; requestAnimationFrame(step); } else if (!v) on = false; }, { threshold: 0 });
  })();

  /* ---------- contact form: sent through Web3Forms, email app as a fallback ---------- */
  // Web3Forms access key: get one free at https://web3forms.com (it is meant to be public).
  const FORM_KEY = "";
  const form = $("#contact-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const note = $(".form-note", form), btn = $("button[type=submit]", form), d = Object.fromEntries(new FormData(form));
    if (!d.name || !d.email || !d.message || !form.email.checkValidity()) { note.textContent = "> " + I18N.t("formMissing", "Please fill in your name, a valid email and a message."); return; }
    const say = (k, en) => (note.textContent = "> " + I18N.t(k, en));
    btn.disabled = true; say("formSending", "Sending...");
    try {
      if (!FORM_KEY) throw new Error("no form key");
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: FORM_KEY, botcheck: form.botcheck.checked,
          subject: `[${d.type}] Website enquiry from ${d.name}${d.org ? " (" + d.org + ")" : ""}`,
          from_name: "aiqona.co", name: d.name, email: d.email, organisation: d.org || "-", topic: d.type, message: d.message
        })
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.success) throw new Error(res.message || r.status);
      form.reset(); say("formSent", "Message received. Thank you, we'll get back to you soon.");
    } catch (err) {
      // no form service available (e.g. testing locally): hand the message to the visitor's email app
      const subject = `[${d.type}] Enquiry from ${d.name}${d.org ? " (" + d.org + ")" : ""}`;
      const body = `${d.message}\n\n— ${d.name}\n${d.email}${d.org ? "\n" + d.org : ""}`;
      location.href = `mailto:almunaiee@aiqona.co?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say("formFallback", "We couldn't send it from here, so we opened your email app with the message ready to send.");
    } finally { btn.disabled = false; }
  });

  /* ---------- Steam images: always the latest key art and screenshots ---------- */
  // assets/steam.json is refreshed from the Steam store every day by .github/workflows/publish.yml.
  // If it is missing, the images already in the page are used.
  (async function steamImages() {
    try {
      const r = await fetch("assets/steam.json?d=" + new Date().toISOString().slice(0, 10), { headers: { Accept: "application/json" } });
      if (!r.ok || !(r.headers.get("content-type") || "").includes("json")) return;
      const d = await r.json();
      const key = $(".game-media .mosaic");
      if (d.header && key && key.setSrc) key.setSrc(d.header);
      $$(".gallery .mosaic").forEach((cv, i) => { const s = d.screenshots && d.screenshots[i]; if (s && cv.setSrc) cv.setSrc(s.thumb); });
    } catch (e) {}
  })();

  /* ---------- language switch ---------- */
  I18N.apply(I18N.initial());
  $(".lang-toggle").addEventListener("click", () => I18N.apply(I18N.lang === "ar" ? "en" : "ar"));
})();
