/* Aiqona Productions: design L, "Studio Quest". The site is a small pixel-art game: walk around the studio and open things to read about it. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (x) => x * x * (3 - 2 * x);

  /* ---------- language ---------- */
  const AR = Object.assign({}, window.AIQ_AR || {}, window.AIQ_AR_EXTRA || {}, window.AIQ_B_AR || {}, window.AIQ_E_AR || {}, window.AIQ_L_AR || {});
  const I18N = {
    lang: "en",
    nodes: $$("[data-t]").map((el) => ({ el, en: el.innerHTML })),
    meta: { title: document.title, desc: $('meta[name="description"]').content },
    t(key, en) { return this.lang === "ar" && AR[key] ? AR[key] : en; },
    apply(lang) {
      this.lang = lang;
      const ar = lang === "ar", html = document.documentElement;
      html.lang = lang; html.dir = ar ? "rtl" : "ltr";
      this.nodes.forEach((n) => { const v = ar ? AR[n.el.dataset.t] : n.en; if (v != null) n.el.innerHTML = v; });
      document.title = ar ? AR["e.title"] || this.meta.title : this.meta.title;
      $('meta[name="description"]').content = ar ? AR["e.description"] || this.meta.desc : this.meta.desc;
      const b = $(".lang");
      b.textContent = ar ? "EN" : "عربي"; b.lang = ar ? "en" : "ar";
      b.setAttribute("aria-label", ar ? "View the site in English" : "عرض الموقع بالعربية");
      try { localStorage.setItem("aiq-lang", lang); } catch (e) {}
      document.dispatchEvent(new CustomEvent("aiq:lang", { detail: lang }));
    },
    initial() {
      const q = new URLSearchParams(location.search).get("lang");
      if (q === "ar" || q === "en") return q;
      try { const s = localStorage.getItem("aiq-lang"); if (s) return s; } catch (e) {}
      return (navigator.language || "").toLowerCase().startsWith("ar") ? "ar" : "en";
    },
  };


  /* ---------- Steam images (refreshed daily into assets/steam.json) ---------- */
  const SS = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4122640/";
  let SHOTS = ["040d9f28a0747ab92d72a90cc22d23d5d3db7fcf", "fa0c2bdbe3d7e4ff5041e720699788a7972a5390", "cf78dc4b576d36bb27e7268d56a47ce330bf2094", "e804ec249fbb6a86054ff58ed97b61e7186e9210", "e2aa45d6688ec5d170eb13f77b6adafeb7a8c379"]
    .map((h) => ({ thumb: `${SS}${h}/ss_${h}.600x338.jpg`, full: `${SS}${h}/ss_${h}.1920x1080.jpg` }));
  // the /play/ page (for posts on X) loads this same script from one folder down
  const ROOT = document.documentElement.dataset.root || "", EMBED = document.documentElement.classList.contains("embed");
  let HEADER = null;
  fetch(ROOT + "assets/steam.json?d=" + new Date().toISOString().slice(0, 10))
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d && d.screenshots && d.screenshots.length) SHOTS = d.screenshots; if (d && d.header) HEADER = d.header; })
    .catch(() => {})
    .then(() => {
      if (HEADER) $("#key-art").src = HEADER;
      const ul = $("#shots");
      SHOTS.forEach((s, i) => {
        const li = document.createElement("li");
        li.innerHTML = `<a href="${s.full}" target="_blank" rel="noopener" aria-label="Pizza Knight: Out To Deliver screenshot ${i + 1}"><img src="${s.thumb}" alt="" loading="lazy"></a>`;
        ul.appendChild(li);
      });
    });

  /* ---------- screenshot viewer: opens over the page, closes back to the thumbnails ---------- */
  (function Lightbox() {
    const lb = $("#lightbox"), img = $("#lb-img"); let i = 0, list = [], from = null;
    function show(n) {
      i = (n + list.length) % list.length; img.src = list[i];
      img.alt = I18N.t("l.lb.shot", "Screenshot {n} of {t}").replace("{n}", i + 1).replace("{t}", list.length);
      $("#lb-count").textContent = i + 1 + " / " + list.length;
    }
    $("#shots").addEventListener("click", (e) => {
      const a = e.target.closest("a"); if (!a) return;
      e.preventDefault(); from = a;
      list = $$("#shots a").map((x) => x.href); show(list.indexOf(a.href));
      lb.showModal(); if (typeof SFX !== "undefined") SFX.open();
    });
    const rtl = () => document.documentElement.dir === "rtl";
    $("#lb-prev").addEventListener("click", () => show(i - 1));
    $("#lb-next").addEventListener("click", () => show(i + 1));
    $("#lb-close").addEventListener("click", () => lb.close());
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener("cancel", (e) => { e.preventDefault(); lb.close(); });
    lb.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); lb.close(); return; }
      if (e.key === "ArrowRight") { e.preventDefault(); show(i + (rtl() ? -1 : 1)); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(i + (rtl() ? 1 : -1)); }
    });
    lb.addEventListener("close", () => { if (typeof SFX !== "undefined") SFX.close(); if (from) from.focus({ preventScroll: true }); });
  })();

  /* ---------- stats count up ---------- */
  $$(".stats dd[data-count]").forEach((el) => {
    const end = +el.dataset.count, suf = el.dataset.suffix || ""; if (REDUCED) return;
    el.textContent = "0" + suf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect(); const t0 = performance.now();
      (function s(t) { const k = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString("en-US") + suf; if (k < 1) requestAnimationFrame(s); })(t0);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  /* ---------- featured-in logos, on an endless strip ---------- */
  const OUTLETS = [
    { name: "IGN", logo: "ign.svg" }, { name: "IGN Africa", logo: "ign.svg", tag: "Africa" }, { name: "IGN France", logo: "ign.svg", tag: "France" }, { name: "IGN India", logo: "ign.svg", tag: "India" },
    { name: "Kotaku", logo: "kotaku.svg" }, { name: "80 Level", logo: "80lv.svg" }, { name: "GameTrailers", logo: "gametrailers.png" }, { name: "TrueGaming", logo: "truegaming.svg", tone: true },
    { name: "AUTOMATON", logo: "automaton.svg" }, { name: "Denfaminicogamer", logo: "denfaminicogamer.svg" }, { name: "IndieBunny", logo: "indiebunny.png" },
    { name: "The Gaming Nest", logo: "thegamingnest.png", tone: true, text: "The Gaming Nest" }, { name: "GameHypes", logo: "gamehypes.png", knock: true, text: "GameHypes" }, { name: "Bijetic", logo: "bijetic.png", tone: true },
  ];
  (function logos() {
    const grid = $("#logo-grid"), H = 22;
    [0, 1].forEach((copy) => OUTLETS.forEach((o) => {
      const el = document.createElement("div"); el.className = "logo"; el.title = o.name;
      if (copy) el.setAttribute("aria-hidden", "true");
      const cv = document.createElement("canvas"); if (!copy) { cv.setAttribute("role", "img"); cv.setAttribute("aria-label", o.name); } el.appendChild(cv);
      const img = new Image(); img.src = ROOT + "assets/press/" + o.logo;
      img.onload = () => {
        const w = Math.round(H * img.naturalWidth / img.naturalHeight);
        cv.width = w * DPR; cv.height = H * DPR; cv.style.width = w + "px";
        const g = cv.getContext("2d"); g.drawImage(img, 0, 0, cv.width, cv.height);
        if (o.tone || o.knock) {
          const d = g.getImageData(0, 0, cv.width, cv.height), px = d.data;
          for (let i = 0; i < px.length; i += 4) { const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255; px[i + 3] = o.knock ? (l < 0.75 ? px[i + 3] : 0) : px[i + 3] * (0.18 + 0.82 * l * l); }
          g.putImageData(d, 0, 0);
        }
        g.globalCompositeOperation = "source-in"; g.fillStyle = "#1B1F3B"; g.fillRect(0, 0, cv.width, cv.height);
      };
      if (o.text) { const s = document.createElement("span"); s.className = "logo-text"; s.textContent = o.text; el.appendChild(s); }
      if (o.tag) { const t = document.createElement("span"); t.className = "logo-tag"; t.dataset.t = o.tag; t.textContent = o.tag; el.appendChild(t); I18N.nodes.push({ el: t, en: o.tag }); }
      grid.appendChild(el);
    }));
  })();

  /* ---------- news ---------- */
  (function news() {
    const list = $("#news-list"), posts = (window.AIQ_NEWS || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
    if (!posts.length) { $("#news").hidden = true; return; }
    const rows = posts.map((p) => {
      const li = document.createElement("li");
      li.innerHTML = `<a class="panel" href="${p.url}" target="_blank" rel="noopener">${p.image ? `<span class="img"><img src="${p.image}" alt="" loading="lazy"></span>` : ""}<span class="txt"><time></time><h3></h3><p></p></span></a>`;
      list.appendChild(li);
      if (p.video && p.image) { const v = document.createElement("span"); v.className = "vid"; $(".img", li).appendChild(v); }
      return { li, p };
    });
    function fill(lang) {
      rows.forEach(({ li, p }) => {
        const t = (lang === "ar" ? p.ar : p.en) || p.en || p.ar || {};
        $("h3", li).textContent = t.title || ""; $("p", li).textContent = t.text || "";
        const tm = $("time", li); tm.dateTime = p.date;
        tm.textContent = new Date(p.date + "T12:00:00").toLocaleDateString(lang === "ar" ? "ar-u-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
        const v = $(".vid", li); if (v) v.textContent = lang === "ar" ? AR.newsVideo || "VIDEO" : "VIDEO";
      });
    }
    fill("en"); document.addEventListener("aiq:lang", (e) => fill(e.detail));
  })();

  /* ---------- menu ---------- */
  const menu = $(".menu"), burger = $(".burger");
  burger.addEventListener("click", () => { const o = menu.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
  $$(".menu a").forEach((a) => a.addEventListener("click", () => { menu.classList.remove("open"); burger.setAttribute("aria-expanded", false); }));
  const links = new Map($$(".menu a").map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    const a = links.get(e.target.id); if (a && e.isIntersecting) { links.forEach((l) => l.classList.remove("on")); a.classList.add("on"); }
  }), { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  history.scrollRestoration = "manual";
  addEventListener("load", () => { const h = location.hash && document.getElementById(location.hash.slice(1)); if (h) h.scrollIntoView(); else scrollTo(0, 0); });

  /* ---------- contact form: Web3Forms, email app as a fallback ---------- */
  const FORM_KEY = ""; // same key as the main site (public/main.js)
  const form = $("#contact-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const note = $(".form-note", form), btn = $("button[type=submit]", form), d = Object.fromEntries(new FormData(form));
    const say = (k, en) => (note.textContent = I18N.t(k, en));
    if (!d.name || !d.email || !d.message || !form.email.checkValidity()) return say("formMissing", "Please fill in your name, a valid email and a message.");
    btn.disabled = true; say("formSending", "Sending...");
    try {
      if (!FORM_KEY) throw new Error("no form key");
      const r = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: FORM_KEY, botcheck: form.botcheck.checked, subject: `[${d.type}] Website enquiry from ${d.name}${d.org ? " (" + d.org + ")" : ""}`, from_name: "aiqona.co", name: d.name, email: d.email, organisation: d.org || "-", topic: d.type, message: d.message }),
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.success) throw new Error(res.message || r.status);
      form.reset(); say("formSent", "Message received. Thank you, we'll get back to you soon.");
    } catch (err) {
      const subject = `[${d.type}] Enquiry from ${d.name}${d.org ? " (" + d.org + ")" : ""}`;
      const body = `${d.message}\n\n— ${d.name}\n${d.email}${d.org ? "\n" + d.org : ""}`;
      location.href = `mailto:hi@aiqona.co?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say("formFallback", "We couldn't send it from here, so we opened your email app with the message ready to send.");
    } finally { btn.disabled = false; }
  });

  /* ---------- start ---------- */
  I18N.apply(I18N.initial());
  $(".lang").addEventListener("click", () => I18N.apply(I18N.lang === "ar" ? "en" : "ar"));
  /* ================= the studio, as a game ================= */
  const TS = 16, COLS = 20, ROWS = 12, GW = COLS * TS, GH = ROWS * TS;
  const C = {
    ink: "#1B1F3B", wood: "#B07A4A", woodDk: "#7E5232", woodLt: "#D39C64", metal: "#9AA3B5", metalDk: "#5D6578",
    screen: "#23284F", paper: "#FFF6E5", red: "#FF5A4E", teal: "#2EC4B6", yellow: "#FFD23F", purple: "#7B5CFF",
    leaf: "#3FA34D", leafLt: "#6CCB5F", pot: "#C8553D", skin: "#E7B48A", hair: "#2B1D16", cork: "#C99A5B",
  };
  const mulberry = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

  // ---- pixel furniture ----
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const lined = (g, x, y, w, h, c) => { box(g, x - 1, y - 1, w + 2, h + 2, C.ink); box(g, x, y, w, h, c); };
  const DRAW = {
    desk(g, X, Y, o) {
      const W = o.w * TS;
      lined(g, X + 1, Y + 3, W - 2, 8, C.wood); box(g, X + 1, Y + 3, W - 2, 1, C.woodLt); box(g, X + 1, Y + 9, W - 2, 2, C.woodDk);
      lined(g, X + 3, Y + 12, 2, 3, C.woodDk); lined(g, X + W - 5, Y + 12, 2, 3, C.woodDk);
      if (o.pc) for (let i = 0; i < (o.pcs || 1); i++) {
        const mx = X + Math.round(((i + 0.5) / (o.pcs || 1)) * W) - 6;
        lined(g, mx, Y - 6, 12, 8, C.screen); box(g, mx + 5, Y + 2, 2, 1, C.ink); box(g, mx + 2, Y + 5, 8, 2, "#D9DDE8");
        o.screens = o.screens || []; o.screens.push([mx + 1, Y - 5, 10, 6]);
      }
      if (o.papers) { box(g, X + W - 12, Y + 4, 6, 4, C.paper); box(g, X + W - 10, Y + 3, 6, 4, "#FFFFFF"); }
      if (o.mics) for (let i = 0; i < o.mics; i++) { const mx = X + 8 + i * Math.floor((W - 16) / Math.max(1, o.mics - 1)); box(g, mx, Y - 1, 1, 5, C.ink); lined(g, mx - 1, Y - 4, 3, 3, C.metalDk); }
    },
    bench(g, X, Y, o) {
      const W = o.w * TS;
      lined(g, X + 1, Y + 3, W - 2, 7, C.metal); box(g, X + 1, Y + 3, W - 2, 1, "#C3CAD8"); box(g, X + 1, Y + 10, W - 2, 3, C.metalDk);
      lined(g, X + 3, Y + 13, 2, 2, C.metalDk); lined(g, X + W - 5, Y + 13, 2, 2, C.metalDk);
      lined(g, X + 6, Y + 1, 8, 3, C.red); lined(g, X + 18, Y + 2, 10, 2, C.yellow); box(g, X + 27, Y, 2, 4, C.woodDk); lined(g, X + W - 16, Y - 6, 10, 9, C.teal); box(g, X + W - 14, Y - 4, 6, 3, C.screen);
      o.screens = [[X + W - 14, Y - 4, 6, 3]];
    },
    plant(g, X, Y) { lined(g, X + 4, Y + 9, 8, 6, C.pot); box(g, X + 4, Y + 9, 8, 1, "#E07A62"); lined(g, X + 2, Y + 1, 12, 8, C.leaf); box(g, X + 4, Y + 2, 3, 2, C.leafLt); box(g, X + 9, Y + 4, 3, 2, C.leafLt); box(g, X + 6, Y - 1, 4, 2, C.leaf); },
    arcade(g, X, Y, o) {
      const W = o.w * TS, c = o.color;
      lined(g, X + 1, Y - 14, W - 2, 29, c); box(g, X + 1, Y - 14, 2, 29, shade(c, 1.2)); box(g, X + W - 3, Y - 14, 2, 29, shade(c, 0.75));
      lined(g, X + 3, Y - 12, W - 6, 4, o.marquee || C.yellow); lined(g, X + 3, Y - 6, W - 6, 9, C.screen);
      box(g, X + 1, Y + 4, W - 2, 4, shade(c, 0.7)); box(g, X + 5, Y + 5, 2, 2, C.red); box(g, X + 9, Y + 5, 2, 2, C.yellow); box(g, X + W - 7, Y + 5, 2, 2, C.teal);
      if (o.pizza) { box(g, X + 6, Y - 12, 4, 4, C.yellow); box(g, X + 7, Y - 11, 1, 1, C.red); box(g, X + 8, Y - 10, 1, 1, C.red); box(g, X + 13, Y - 12, 14, 1, C.red); box(g, X + 13, Y - 10, 10, 1, C.red); }
      o.screens = [[X + 3, Y - 6, W - 6, 9]];
    },
    tv(g, X, Y, o) {
      const W = o.w * TS; lined(g, X + 3, Y + 3, W - 6, 24, C.ink); box(g, X + 5, Y + 5, W - 10, 20, C.screen);
      box(g, X + W / 2 - 1, Y + 27, 2, 3, C.ink); o.screens = [[X + 5, Y + 5, W - 10, 20]]; o.tv = 1;
    },
    board(g, X, Y, o) {
      const W = o.w * TS; lined(g, X + 3, Y + 4, W - 6, 23, C.cork); box(g, X + 3, Y + 4, W - 6, 1, C.woodLt);
      const R = mulberry(o.seed || 3), cols = [C.paper, C.yellow, C.teal, "#FFB3C1", "#FFFFFF"];
      if (o.photos) for (let i = 0; i < 4; i++) { const px = X + 8 + i * Math.floor((W - 20) / 3); lined(g, px, Y + 8, 9, 11, "#FFFFFF"); box(g, px + 1, Y + 13, 7, 6, o.photos[i]); box(g, px + 3, Y + 10, 3, 3, C.skin); box(g, px + 3, Y + 9, 3, 1, C.hair); box(g, px + 4, Y + 7, 1, 2, C.red); }
      else for (let i = 0; i < o.w * 2; i++) { const nx = X + 6 + ((R() * (W - 18)) | 0), ny = Y + 7 + ((R() * 12) | 0); box(g, nx, ny, 8, 7, cols[i % cols.length]); box(g, nx + 1, ny + 2, 6, 1, "rgba(27,31,59,.35)"); box(g, nx + 1, ny + 4, 4, 1, "rgba(27,31,59,.35)"); box(g, nx + 3, ny - 1, 2, 2, C.red); }
      if (o.sign) { lined(g, X + W / 2 - 14, Y + 1, 28, 6, C.red); box(g, X + W / 2 - 11, Y + 3, 22, 1, "#FFFFFF"); }
    },
    poster(g, X, Y, o) {
      const W = o.w * TS; lined(g, X + 4, Y + 3, W - 8, 25, o.color || C.purple);
      const cx = X + W / 2, cy = Y + 15;
      if (o.icon === "target") { box(g, cx - 7, cy - 7, 14, 14, "#FFFFFF"); box(g, cx - 5, cy - 5, 10, 10, C.red); box(g, cx - 3, cy - 3, 6, 6, "#FFFFFF"); box(g, cx - 1, cy - 1, 2, 2, C.red); }
      box(g, X + 7, Y + 25, W - 14, 1, C.yellow);
    },
    window(g, X, Y, o) {
      const W = o.w * TS; lined(g, X + 3, Y + 3, W - 6, 22, "#9FD8FF"); box(g, X + 3, Y + 14, W - 6, 11, "#BFE6FF");
      box(g, X + 8, Y + 7, 9, 3, "#FFFFFF"); box(g, X + 11, Y + 5, 5, 2, "#FFFFFF"); box(g, X + W - 20, Y + 9, 8, 2, "#FFFFFF");
      box(g, X + W / 2 - 1, Y + 3, 2, 22, C.paper); box(g, X + 3, Y + 13, W - 6, 2, C.paper); box(g, X + 2, Y + 25, W - 4, 3, C.paper);
    },
    frames(g, X, Y, o) {
      const W = o.w * TS, n = o.w + 1, R = mulberry(9), cols = [C.red, C.teal, C.purple, C.ink, C.yellow];
      for (let i = 0; i < n; i++) { const fx = X + 4 + i * Math.floor((W - 8) / n); lined(g, fx, Y + 6 + (i % 2) * 6, 10, 10, "#FFFFFF"); box(g, fx + 2, Y + 9 + (i % 2) * 6, 6, 2, cols[i % 5]); box(g, fx + 2, Y + 12 + (i % 2) * 6, 3 + ((R() * 4) | 0), 1, C.ink); }
    },
    logo(g, X, Y, o) {
      const W = o.w * TS, M = (window.AIQ_LOGO && window.AIQ_LOGO.mark) || [], lw = M[0] ? M[0].length : 0, x0 = X + Math.round((W - lw) / 2);
      lined(g, x0 - 4, Y + 5, lw + 8, 22, "#FFFFFF");
      M.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "1") box(g, x0 + x, Y + 8 + y, 1, 1, C.ink); }));
    },
    counter(g, X, Y, o) {
      const W = o.w * TS; lined(g, X + 1, Y + 1, W - 2, 14, C.purple); box(g, X + 1, Y + 1, W - 2, 4, C.paper); box(g, X + 1, Y + 5, W - 2, 1, C.ink);
      for (let x = X + 6; x < X + W - 6; x += 10) box(g, x, Y + 8, 6, 2, shade(C.purple, 1.25));
      lined(g, X + W / 2 - 6, Y - 6, 12, 7, C.screen); o.screens = [[X + W / 2 - 5, Y - 5, 10, 5]]; box(g, X + 10, Y, 4, 2, C.yellow);
    },
    couch(g, X, Y, o) { const W = o.w * TS, c = o.color || C.teal; lined(g, X + 1, Y + 1, W - 2, 6, shade(c, 0.8)); lined(g, X + 1, Y + 6, W - 2, 8, c); lined(g, X, Y + 4, 3, 10, shade(c, 0.7)); lined(g, X + W - 3, Y + 4, 3, 10, shade(c, 0.7)); },
    rug(g, X, Y, o) { const W = o.w * TS, H = o.h * TS; box(g, X + 2, Y + 2, W - 4, H - 4, o.color); box(g, X + 5, Y + 5, W - 10, H - 10, shade(o.color, 1.15)); box(g, X + 8, Y + 8, W - 16, H - 16, o.color); },
    shelf(g, X, Y, o) {
      const W = o.w * TS; lined(g, X + 1, Y - 14, W - 2, 29, C.woodDk); const cols = [C.red, C.teal, C.yellow, C.purple, "#FFFFFF", C.leafLt], R = mulberry(o.seed || 5);
      for (let s = 0; s < 3; s++) { const sy = Y - 12 + s * 9; box(g, X + 2, sy + 7, W - 4, 1, C.woodLt); for (let x = X + 3; x < X + W - 4; x += 3) { const h = 4 + ((R() * 3) | 0); box(g, x, sy + 7 - h, 2, h, o.gold ? (R() < 0.6 ? C.yellow : C.metal) : cols[(R() * cols.length) | 0]); } }
    },
    mailbox(g, X, Y) { lined(g, X + 3, Y - 6, 10, 20, C.red); box(g, X + 4, Y - 8, 8, 2, C.red); box(g, X + 4, Y - 9, 8, 1, C.ink); box(g, X + 5, Y - 2, 6, 1, C.ink); box(g, X + 4, Y - 6, 1, 20, "#FF8A80"); lined(g, X + 5, Y + 3, 6, 4, C.paper); box(g, X + 2, Y + 14, 12, 2, C.ink); },
    table(g, X, Y, o) {
      const W = o.w * TS, H = o.h * TS;
      for (const [cx, cy] of [[X + 4, Y + H / 2 - 3], [X + W - 10, Y + H / 2 - 3], [X + W / 2 - 3, Y - 1], [X + W / 2 - 3, Y + H - 6]]) lined(g, cx, cy, 6, 6, C.red);
      lined(g, X + 8, Y + 5, W - 16, H - 12, C.woodLt); box(g, X + 8, Y + H - 9, W - 16, 2, C.woodDk); box(g, X + 14, Y + 9, 6, 4, C.paper); box(g, X + W - 22, Y + 10, 5, 3, C.teal);
    },
    tripod(g, X, Y) { box(g, X + 7, Y + 2, 2, 10, C.ink); box(g, X + 4, Y + 11, 2, 4, C.ink); box(g, X + 10, Y + 11, 2, 4, C.ink); lined(g, X + 3, Y - 3, 10, 6, C.metalDk); box(g, X + 11, Y - 2, 3, 4, C.ink); box(g, X + 4, Y - 2, 2, 2, C.red); },
    crate(g, X, Y) { lined(g, X + 2, Y + 2, 12, 12, C.wood); box(g, X + 2, Y + 7, 12, 2, C.woodDk); box(g, X + 2, Y + 2, 12, 1, C.woodLt); },
    beanbag(g, X, Y, o) { lined(g, X + 2, Y + 5, 12, 9, o.color); box(g, X + 4, Y + 3, 8, 3, o.color); box(g, X + 4, Y + 6, 4, 2, shade(o.color, 1.2)); },
    holes(g, X, Y, o) { const W = o.w * TS; lined(g, X + 3, Y + 4, W - 6, 23, C.woodDk); for (let r = 0; r < 3; r++) for (let x = X + 5; x < X + W - 8; x += 7) { box(g, x, Y + 6 + r * 7, 5, 5, C.wood); if ((x + r * 3) % 3) box(g, x + 1, Y + 8 + r * 7, 3, 2, C.paper); } },
    backdrop(g, X, Y, o) { const W = o.w * TS; lined(g, X + 2, Y + 2, W - 4, 27, "#FFFFFF"); for (let y = Y + 5; y < Y + 27; y += 7) for (let x = X + 5 + ((y / 7) % 2) * 5; x < X + W - 8; x += 10) { box(g, x, y, 4, 3, C.purple); box(g, x + 1, y + 1, 2, 1, C.yellow); } },
  };

  // a framed portrait of our advisor, grey hair and all
  DRAW.portrait = (g, X, Y, o) => {
    const W = o.w * TS; lined(g, X + 5, Y + 3, W - 10, 24, "#E0A100"); box(g, X + 7, Y + 5, W - 14, 20, "#BFD9F5");
    const cx = X + W / 2;
    box(g, cx - 7, Y + 18, 14, 7, "#3E6FD8"); box(g, cx - 1, Y + 18, 2, 4, "#FFFFFF"); box(g, cx - 1, Y + 19, 2, 2, C.red);
    box(g, cx - 4, Y + 9, 8, 9, C.skin); box(g, cx - 5, Y + 7, 10, 3, "#C3C8D2"); box(g, cx - 5, Y + 10, 1, 4, "#C3C8D2"); box(g, cx + 4, Y + 10, 1, 4, "#C3C8D2");
    box(g, cx - 2, Y + 12, 1, 2, C.ink); box(g, cx + 1, Y + 12, 1, 2, C.ink); box(g, cx - 1, Y + 15, 3, 1, "#B5654A");
    box(g, X + 5, Y + 27, W - 10, 1, C.ink);
  };
  // the pizza corner: a striped counter with a pie on top, a menu sign behind
  DRAW.pizzabar = (g, X, Y, o) => {
    const W = o.w * TS;
    lined(g, X + 8, Y - 13, W - 16, 8, C.red); box(g, X + 12, Y - 10, W - 24, 2, "#FFFFFF"); box(g, X + 10, Y - 5, 1, 4, C.ink); box(g, X + W - 11, Y - 5, 1, 4, C.ink);
    lined(g, X + 1, Y + 2, W - 2, 13, "#FFFFFF");
    for (let x = X + 1; x < X + W - 1; x += 6) box(g, x, Y + 6, 3, 9, C.red);
    box(g, X + 1, Y + 2, W - 2, 3, C.woodLt); box(g, X + 1, Y + 5, W - 2, 1, C.ink);
    const cx = X + 14, cy = Y - 1; // a whole pie with one slice gone
    for (let dy = -6; dy <= 6; dy++) for (let dx = -8; dx <= 8; dx++) {
      const r = Math.hypot(dx / 1.3, dy); if (r > 6.2 || (dx > 0 && dy < 0 && dx > -dy * 0.4)) continue;
      box(g, cx + dx, cy + dy, 1, 1, r > 5 ? "#C98E58" : (dx * 7 + dy * 13) % 9 === 0 ? C.red : C.yellow);
    }
    box(g, X + W - 16, Y - 3, 3, 5, C.paper); box(g, X + W - 11, Y - 2, 3, 4, C.paper); box(g, X + W - 15, Y - 2, 1, 1, C.red);
  };
  function drawBox(g, x, y) { lined(g, x, y + 2, 12, 9, "#E3B77E"); box(g, x, y + 2, 12, 2, "#F2D3A6"); box(g, x, y + 4, 12, 1, "#B98A55"); box(g, x + 4, y + 6, 4, 3, C.red); box(g, x + 5, y + 7, 2, 1, C.yellow); }
  function drawSlice(g, x, y, bites) {
    const rows = [[0, 7, "#C98E58"], [0, 7, "#C98E58"], [1, 6, C.yellow], [1, 5, C.yellow], [2, 4, C.yellow], [2, 3, C.yellow], [3, 2, C.yellow]];
    rows.slice(0, 7 - bites * 2).forEach(([a, b, c], i) => { box(g, x + a - 1, y + i, b - a + 2, 1, C.ink); });
    rows.slice(0, 7 - bites * 2).forEach(([a, b, c], i) => { box(g, x + a, y + i, b - a, 1, c); });
    if (bites < 2) { box(g, x + 2, y + 3, 1, 1, C.red); box(g, x + 4, y + 2, 1, 1, C.red); }
  }
  // pizza boxes hidden around the studio
  const BOXES = [["lobby", 5, 3], ["lobby", 14, 10], ["arcade", 2, 10], ["arcade", 10, 4], ["newsroom", 17, 9], ["newsroom", 8, 9], ["studio", 4, 8], ["studio", 15, 5],
    ["workshop", 3, 9], ["workshop", 17, 4], ["team", 16, 10], ["team", 9, 3], ["press", 2, 10], ["press", 17, 5], ["mailroom", 6, 4], ["mailroom", 17, 9], ["careers", 3, 9], ["careers", 16, 4]];

  // ---- rooms ----
  // floor: [style, colour a, colour b], wall colour. Wall items sit on rows 0-1, everything else on the floor (rows 2-10).
  const ROOMS = {
    newsroom: { at: [0, 0], floor: ["wood", "#C98E58", "#B57C48"], wall: "#1E7F78", items: [
      { t: "tv", x: 7, y: 0, w: 6, act: { k: "l.o.news", en: "News", open: "#news" } },
      { t: "window", x: 2, y: 0, w: 3 }, { t: "board", x: 15, y: 0, w: 3, seed: 7 },
      { t: "desk", x: 3, y: 6, w: 3, pc: 1, papers: 1 }, { t: "desk", x: 13, y: 6, w: 3, pc: 1 },
      { t: "crate", x: 2, y: 9 }, { t: "plant", x: 18, y: 2 }, { t: "plant", x: 1, y: 2 } ] },
    studio: { at: [1, 0], floor: ["wood", "#E2B47E", "#D3A46F"], wall: "#E0503F", items: [
      { t: "window", x: 2, y: 0, w: 4 }, { t: "poster", x: 8, y: 0, w: 4, color: C.purple, icon: "target", act: { k: "l.o.mission", en: "Our mission", open: "#studio" } },
      { t: "window", x: 14, y: 0, w: 4 }, { t: "table", x: 7, y: 5, w: 6, h: 3 }, { t: "shelf", x: 17, y: 2, w: 1, gold: 1 },
      { t: "plant", x: 1, y: 2 }, { t: "plant", x: 2, y: 10 }, { t: "plant", x: 17, y: 10 } ] },
    workshop: { at: [2, 0], floor: ["concrete", "#C9CCD3", "#BCC0C9"], wall: "#3E6FD8", items: [
      { t: "board", x: 3, y: 0, w: 4, seed: 11 }, { t: "window", x: 13, y: 0, w: 3 },
      { t: "bench", x: 7, y: 5, w: 5, act: { k: "l.o.services", en: "Services", open: "#services" } },
      { t: "crate", x: 15, y: 8 }, { t: "crate", x: 16, y: 8 }, { t: "crate", x: 15, y: 9 }, { t: "shelf", x: 2, y: 2, w: 2, seed: 2 }, { t: "plant", x: 18, y: 2 } ] },
    arcade: { at: [0, 1], floor: ["carpet", "#2D2660", "#3C3480"], wall: "#191538", items: [
      { t: "arcade", x: 1, y: 2, w: 1, color: C.red, act: { k: "l.o.soon", en: "Soon", toast: "l.soon" } },
      { t: "arcade", x: 3, y: 2, w: 1, color: C.teal, act: { k: "l.o.soon", en: "Soon", toast: "l.soon" } },
      { t: "arcade", x: 5, y: 2, w: 2, color: "#E8453C", marquee: C.yellow, pizza: 1, act: { k: "l.o.pk", en: "Pizza Knight", open: "#games" } },
      { t: "arcade", x: 13, y: 2, w: 1, color: C.purple, act: { k: "l.o.soon", en: "Soon", toast: "l.soon" } },
      { t: "arcade", x: 15, y: 2, w: 1, color: C.yellow, marquee: C.teal, act: { k: "l.o.soon", en: "Soon", toast: "l.soon" } },
      { t: "beanbag", x: 5, y: 8, color: C.red }, { t: "beanbag", x: 7, y: 8, color: C.teal }, { t: "beanbag", x: 12, y: 8, color: C.yellow },
      { t: "pizzabar", x: 15, y: 9, w: 3, act: { k: "l.o.pizza", en: "Pizza corner", pizza: 1 } },
      { t: "rug", x: 4, y: 6, w: 10, h: 4, color: "#4A3FA0", block: false }, { t: "plant", x: 18, y: 2 } ] },
    lobby: { at: [1, 1], floor: ["checker", "#ECE6FA", "#DCD3F2"], wall: "#6A55E0", items: [
      { t: "rug", x: 7, y: 6, w: 6, h: 4, color: C.red, block: false },
      { t: "logo", x: 2, y: 0, w: 6 }, { t: "frames", x: 12, y: 0, w: 5, act: { k: "b.featured", en: "Featured in", open: ".featured" } },
      { t: "counter", x: 7, y: 4, w: 6, act: { k: "l.o.reception", en: "Reception", intro: 1 } },
      { t: "plant", x: 1, y: 2 }, { t: "plant", x: 18, y: 2 }, { t: "plant", x: 1, y: 10 }, { t: "plant", x: 18, y: 10 },
      { t: "couch", x: 2, y: 8, w: 3, color: C.teal }, { t: "couch", x: 15, y: 8, w: 3, color: C.yellow } ] },
    team: { at: [2, 1], floor: ["carpet", "#7FB77E", "#8FC48D"], wall: "#E6A919", items: [
      { t: "board", x: 3, y: 0, w: 4, photos: ["#FF5A4E", "#7B5CFF", "#16A99A", "#E0A100"], act: { k: "l.o.team", en: "The team", open: "#team" } },
      { t: "portrait", x: 12, y: 0, w: 2, labelY: 1.78, act: { k: "l.o.advisor", en: "Our advisor", open: ".advisor" } }, { t: "window", x: 14, y: 0, w: 4 },
      { t: "desk", x: 3, y: 4, w: 3, pc: 1 }, { t: "desk", x: 3, y: 8, w: 3, pc: 1, papers: 1 }, { t: "desk", x: 13, y: 4, w: 3, pc: 1 }, { t: "desk", x: 13, y: 8, w: 3, pc: 1 },
      { t: "plant", x: 18, y: 2 }, { t: "plant", x: 18, y: 10 } ] },
    press: { at: [0, 2], floor: ["carpet", "#B8323A", "#C5434A"], wall: "#232845", items: [
      { t: "backdrop", x: 2, y: 0, w: 6 }, { t: "backdrop", x: 12, y: 0, w: 6 },
      { t: "desk", x: 7, y: 4, w: 6, mics: 3, act: { k: "l.o.press", en: "Press kit", open: "#press" } },
      { t: "tripod", x: 4, y: 8 }, { t: "tripod", x: 15, y: 8 }, { t: "couch", x: 7, y: 8, w: 6, color: C.ink }, { t: "plant", x: 1, y: 2 } ] },
    mailroom: { at: [1, 2], floor: ["tiles", "#F1E3C8", "#E2D0AE"], wall: "#2E9A57", items: [
      { t: "holes", x: 2, y: 0, w: 5 }, { t: "holes", x: 13, y: 0, w: 4 },
      { t: "mailbox", x: 9, y: 5, act: { k: "l.o.mail", en: "Write to us", open: "#contact" } },
      { t: "desk", x: 13, y: 6, w: 3, papers: 1 }, { t: "crate", x: 2, y: 8 }, { t: "crate", x: 3, y: 8 }, { t: "crate", x: 2, y: 9 }, { t: "plant", x: 18, y: 10 } ] },
    careers: { at: [2, 2], floor: ["wood", "#8E6A50", "#7E5D45"], wall: "#5B3FBF", items: [
      { t: "board", x: 3, y: 0, w: 4, seed: 21, sign: 1, act: { k: "l.o.careers", en: "Careers", open: "#careers" } },
      { t: "window", x: 13, y: 0, w: 4 }, { t: "desk", x: 8, y: 6, w: 3, pc: 1 }, { t: "couch", x: 14, y: 8, w: 3, color: C.purple },
      { t: "plant", x: 1, y: 2 }, { t: "plant", x: 18, y: 2 } ] },
  };
  const GRID = {}; Object.entries(ROOMS).forEach(([id, r]) => { r.id = id; GRID[r.at.join(",")] = id; });
  const near = (r, dx, dy) => GRID[r.at[0] + dx + "," + (r.at[1] + dy)];
  const WALL_ITEMS = new Set(["portrait", "tv", "window", "board", "poster", "frames", "logo", "holes", "backdrop"]);
  const TALL = new Set(["arcade", "shelf", "mailbox"]);

  function drawFloor(g, r) {
    const [style, a, b] = r.floor, R = mulberry(r.at[0] * 7 + r.at[1] * 13 + 1);
    for (let y = 2; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      const X = x * TS, Y = y * TS;
      if (style === "checker") box(g, X, Y, TS, TS, (x + y) % 2 ? a : b);
      else if (style === "tiles") { box(g, X, Y, TS, TS, a); box(g, X, Y + 15, TS, 1, b); box(g, X + 15, Y, 1, TS, b); }
      else if (style === "wood") { box(g, X, Y, TS, TS, a); for (let k = 0; k < 4; k++) { box(g, X, Y + k * 4 + 3, TS, 1, b); box(g, X + ((x * 5 + k * 7 + y * 3) % 16), Y + k * 4, 1, 3, b); } }
      else { box(g, X, Y, TS, TS, a); for (let k = 0; k < 6; k++) box(g, X + ((R() * 16) | 0), Y + ((R() * 16) | 0), 1, 1, b); }
    }
  }
  function buildRoom(r) {
    const cv = document.createElement("canvas"); cv.width = GW; cv.height = GH; const g = cv.getContext("2d");
    box(g, 0, 0, GW, GH, C.ink);
    drawFloor(g, r);
    // back wall with skirting, side and front walls seen from above
    box(g, TS, 0, GW - 2 * TS, 2 * TS, r.wall); box(g, TS, 0, GW - 2 * TS, 3, shade(r.wall, 1.25)); box(g, TS, 2 * TS - 4, GW - 2 * TS, 4, shade(r.wall, 0.7));
    box(g, TS, 2 * TS, GW - 2 * TS, 3, "rgba(0,0,0,.18)");
    const N = near(r, 0, -1), S = near(r, 0, 1), Wd = near(r, -1, 0), E = near(r, 1, 0), dfl = "#5B6296";
    if (N) { box(g, 9 * TS, 0, 2 * TS, 2 * TS, dfl); box(g, 9 * TS - 2, 0, 2, 2 * TS, C.ink); box(g, 11 * TS, 0, 2, 2 * TS, C.ink); }
    if (S) box(g, 9 * TS, 11 * TS, 2 * TS, TS, dfl);
    if (Wd) box(g, 0, 6 * TS, TS, 2 * TS, dfl);
    if (E) box(g, 19 * TS, 6 * TS, TS, 2 * TS, dfl);
    // little arrows on the floor by each door
    const arrow = (x, y) => { box(g, x - 4, y - 2, 12, 8, "rgba(27,31,59,.25)"); box(g, x, y, 4, 4, C.yellow); };
    if (N) { arrow(9.5 * TS + 6, 2 * TS + 4); } if (S) arrow(9.5 * TS + 6, 10 * TS + 8); if (Wd) arrow(TS + 4, 6.5 * TS + 6); if (E) arrow(18 * TS + 8, 6.5 * TS + 6);
    const order = r.items.slice().sort((a, b) => (a.t === "rug" ? -1 : 0) - (b.t === "rug" ? -1 : 0) || (WALL_ITEMS.has(b.t) ? 1 : 0) - (WALL_ITEMS.has(a.t) ? 1 : 0) || a.y - b.y);
    order.forEach((o) => { o.w = o.w || 1; o.h = o.h || 1; o.screens = null; DRAW[o.t](g, o.x * TS, o.y * TS, o); });
    r.bg = cv;
    // walkable grid
    r.block = new Set();
    r.items.forEach((o) => { if (WALL_ITEMS.has(o.t) || o.block === false) return; for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) r.block.add(x + "," + y); });
    r.doors = {};
    if (N) [9, 10].forEach((x) => (r.doors[x + ",1"] = [N, x, 10])); if (S) [9, 10].forEach((x) => (r.doors[x + ",11"] = [S, x, 2]));
    if (Wd) [6, 7].forEach((y) => (r.doors["0," + y] = [Wd, 18, y])); if (E) [6, 7].forEach((y) => (r.doors["19," + y] = [E, 1, y]));
  }

  // ---- characters ----
  const LOOKS = {
    knight: { head: "#C9CED6", hair: "#AEB5C0", body: "#E8453C", legs: "#5B3A29", helmet: 1 },
    team: [
      { head: C.skin, hair: C.hair, body: "#FF5A4E", legs: "#3D4A78" },
      { head: C.skin, hair: "#4A2A1E", body: "#7B5CFF", legs: "#3D4A78", long: 1 },
      { head: C.skin, hair: C.hair, body: "#16A99A", legs: "#2F3558", long: 1 },
      { head: C.skin, hair: C.hair, body: "#E0A100", legs: "#3D4A78" },
      { head: C.skin, hair: "#C3C8D2", body: "#3E6FD8", legs: "#2F3558" },
    ],
  };
  function drawChar(g, px, py, dir, step, L) {
    const R = (x, y, w, h, c) => box(g, px + x, py + y, w, h, c);
    R(3, 14, 10, 2, "rgba(27,31,59,.28)");
    const la = step === 1 ? 1 : 0, lb = step === 2 ? 1 : 0;
    const parts = [[4, 1, 8, 7, L.head], [4, 8, 8, 5, L.body], [5, 13, 2, 2 - la, L.legs], [9, 13, 2, 2 - lb, L.legs], [3, 9 + lb, 1, 3, L.body], [12, 9 + la, 1, 3, L.body]];
    parts.forEach(([x, y, w, h]) => R(x - 1, y - 1, w + 2, h + 2, C.ink));
    parts.forEach(([x, y, w, h, c]) => R(x, y, w, h, c));
    R(4, 8, 8, 1, shade(L.body, 0.8));
    if (L.helmet) {
      R(4, 1, 8, 2, L.hair); R(7, -2, 2, 3, "#E8453C");
      if (dir === "down") R(5, 4, 6, 1, C.ink); else if (dir === "left") R(4, 4, 4, 1, C.ink); else if (dir === "right") R(8, 4, 4, 1, C.ink);
    } else {
      if (dir === "up") R(4, 1, 8, 6, L.hair);
      else {
        R(4, 1, 8, 2, L.hair);
        if (L.long) { if (dir !== "right") R(4, 3, 1, 5, L.hair); if (dir !== "left") R(11, 3, 1, 5, L.hair); }
        if (dir === "down") { R(6, 4, 1, 2, C.ink); R(9, 4, 1, 2, C.ink); }
        else if (dir === "left") { R(4, 3, 2, 1, L.hair); R(5, 4, 1, 2, C.ink); }
        else { R(10, 3, 2, 1, L.hair); R(10, 4, 1, 2, C.ink); }
      }
    }
  }

  // ---- the game ----
  // ---- sound: every effect and the music are made live with Web Audio, no audio files ----
  const SFX = (() => {
    let ac = null, master, fx, mus, noiseBuf, musicOn = false, fxOn = true, timer = 0, nextT = 0, stepI = 0;
    try { fxOn = localStorage.getItem("aiq-l-sound") !== "off"; musicOn = localStorage.getItem("aiq-l-music") !== "off"; } catch (e) {}
    function boot() {
      if (ac) { if (ac.state === "suspended" && !document.hidden) ac.resume(); return ac; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      fx = ac.createGain(); fx.gain.value = 0.9; fx.connect(master); mus = ac.createGain(); mus.gain.value = 0.55; mus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return ac;
    }
    ["pointerdown", "keydown"].forEach((ev) => addEventListener(ev, () => { boot(); if (musicOn && !timer) startMusic(); }, { passive: true }));
    document.addEventListener("visibilitychange", () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); });

    function tone(f, dur, type = "square", vol = 0.1, to = 0, at = 0, out = fx) {
      const t0 = ac.currentTime + at, o = ac.createOscillator(), gn = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
      gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(vol, t0 + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(gn).connect(out); o.start(t0); o.stop(t0 + dur + 0.02);
    }
    function noise(dur, vol, freq, at = 0, q = 1, type = "bandpass", to = 0, out = fx) {
      const t0 = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
      s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q; if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
      gn.gain.setValueAtTime(vol, t0); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f).connect(gn).connect(out); s.start(t0); s.stop(t0 + dur + 0.02);
    }
    const play = (fn) => () => { if (fxOn && boot() && ac.state === "running") fn(); };
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

    // music: a short chiptune loop (square lead, triangle bass, soft hi-hat), 8 bars
    const LEAD = [72,0,76,79,76,0,74,72, 69,0,72,76,74,72,69,0, 65,69,72,0,74,72,69,67, 67,0,71,74,72,71,67,0,
                  79,0,77,76,74,76,72,0, 72,74,76,0,79,76,74,72, 77,0,76,74,72,0,69,72, 71,72,74,0,71,0,67,0];
    const ROOTS = [48, 45, 41, 43, 48, 45, 41, 43], E8 = 60 / 112 / 2;
    function sched() {
      while (nextT < ac.currentTime + 0.15) {
        const i = stepI % 64, bar = (i / 8) | 0, at = nextT - ac.currentTime, root = ROOTS[bar];
        if (LEAD[i]) tone(hz(LEAD[i]), E8 * 0.9, "square", 0.035, 0, at, mus);
        tone(hz(root + (i % 2 ? 12 : 0)), E8 * 0.8, "triangle", 0.12, 0, at, mus);
        if (i % 2) noise(0.04, 0.025, 8000, at, 0.7, "highpass", 0, mus);
        if (i % 8 === 0 || i % 8 === 4) tone(110, 0.12, "sine", 0.12, 45, at, mus);
        nextT += E8; stepI++;
      }
    }
    function startMusic() { if (!boot() || timer || !gameOn()) return; nextT = ac.currentTime + 0.05; timer = setInterval(sched, 30); sched(); }
    function stopMusic() { clearInterval(timer); timer = 0; }

    let foot = 0;
    return {
      step: play(() => { foot ^= 1; noise(0.05, 0.12, foot ? 1700 : 1300, 0, 2.5); tone(foot ? 160 : 140, 0.04, "triangle", 0.06); }),
      click: play(() => tone(900, 0.045, "square", 0.05, 1400)),
      open: play(() => { tone(523, 0.08, "triangle", 0.12); tone(784, 0.12, "triangle", 0.12, 0, 0.07); }),
      close: play(() => { tone(784, 0.07, "triangle", 0.11); tone(523, 0.12, "triangle", 0.11, 0, 0.06); }),
      door: play(() => noise(0.2, 0.12, 400, 0, 1.2, "lowpass", 2400)),
      bump: play(() => tone(110, 0.08, "square", 0.05, 80)),
      collect: play(() => [660, 880, 1320, 1760].forEach((f, i) => tone(f, 0.09, "square", 0.06, 0, i * 0.055))),
      all: play(() => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.4 : 0.12, "square", 0.07, 0, i * 0.11))),
      take: play(() => { tone(440, 0.07, "square", 0.06, 660); tone(880, 0.1, "triangle", 0.08, 0, 0.06); }),
      munch: play(() => { noise(0.09, 0.3, 900, 0, 0.8, "lowpass"); noise(0.07, 0.22, 600, 0.08, 0.8, "lowpass"); tone(120, 0.06, "square", 0.05, 70); }),
      yum: play(() => { tone(392, 0.1, "triangle", 0.1); tone(523, 0.1, "triangle", 0.1, 0, 0.1); tone(659, 0.18, "triangle", 0.1, 0, 0.2); }),
      get fxOn() { return fxOn; }, get musicOn() { return musicOn; },
      setFx(v) { fxOn = v; try { localStorage.setItem("aiq-l-sound", v ? "on" : "off"); } catch (e) {} },
      setMusic(v) { musicOn = v; try { localStorage.setItem("aiq-l-music", v ? "on" : "off"); } catch (e) {} v ? startMusic() : stopMusic(); },
      startMusic, stopMusic,
    };
  })();

  function Game() {
    const cv = $("#world"), g = cv.getContext("2d"), stage = $("#stage"), labels = $("#labels"), fade = $("#fade"), toastEl = $("#toast");
    cv.width = GW; cv.height = GH;
    Object.values(ROOMS).forEach(buildRoom);
    let room = ROOMS.lobby, busy = false, t = 0, last = performance.now(), toastT = 0, held = null, path = [], pending = null;
    const P = { x: 9.5, y: 8, cx: 9, cy: 8, dir: "up", moving: false };
    P.x = P.cx; P.y = P.cy;
    const npcs = $$(".team .member").slice(0, 5).map((el, i) => ({ el, i, x: [4, 14, 4, 14, 10][i], y: [6, 6, 9, 9, 5][i], cx: [4, 14, 4, 14, 10][i], cy: [6, 6, 9, 9, 5][i], dir: "down", wait: 1 + i, L: LOOKS.team[i] }));
    npcs.forEach((n) => { n.x = n.cx; n.y = n.cy; n.o = { t: "npc", npc: n, w: 1, h: 1, act: { npc: n } }; });
    const boxes = BOXES.filter(([r, x, y]) => !ROOMS[r].block.has(x + "," + y) && !ROOMS[r].doors[x + "," + y]).map(([r, x, y]) => ({ id: r + ":" + x + "," + y, r, x, y }));
    let got = new Set(), eaten = 0, slice = -1, eating = false; // slice: -1 none, 0 whole, 1 and 2 bitten
    try { got = new Set(JSON.parse(localStorage.getItem("aiq-l-boxes") || "[]")); eaten = +localStorage.getItem("aiq-l-eaten") || 0; } catch (e) {}
    const parts = [];
    const burst = (x, y, cols, n = 10) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 50; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.6, c: cols[i % cols.length] }); } };

    const free = (x, y, ignoreNpc) => {
      const k = x + "," + y;
      if (room.doors[k]) return true;
      if (x < 1 || x > 18 || y < 2 || y > 10 || room.block.has(k)) return false;
      if (!ignoreNpc && room === ROOMS.team && npcs.some((n) => n.cx === x && n.cy === y)) return false;
      return true;
    };
    function bfs(goals) {
      const key = (x, y) => x + "," + y, goal = new Set(goals.map(([x, y]) => key(x, y)));
      const prev = new Map([[key(P.cx, P.cy), null]]), q = [[P.cx, P.cy]];
      while (q.length) {
        const [x, y] = q.shift();
        if (goal.has(key(x, y))) { const out = []; let k = key(x, y); while (prev.get(k)) { out.unshift(k.split(",").map(Number)); k = prev.get(k); } return out; }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, nk = key(nx, ny);
          if (prev.has(nk) || !free(nx, ny)) continue;
          if (room.doors[key(x, y)]) continue; // never walk through a door on the way somewhere else
          prev.set(nk, key(x, y)); q.push([nx, ny]);
        }
      }
      return null;
    }
    // tiles you can stand on to use something
    function stands(o) {
      const out = [];
      if (WALL_ITEMS.has(o.t)) { for (let x = o.x; x < o.x + o.w; x++) if (free(x, 2, true)) out.push([x, 2, "up"]); return out; }
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++)
        for (const [dx, dy, d] of [[0, 1, "up"], [0, -1, "down"], [1, 0, "left"], [-1, 0, "right"]]) { const nx = x + dx, ny = y + dy; if (free(nx, ny, true) && !room.doors[nx + "," + ny] && !(nx >= o.x && nx < o.x + o.w && ny >= o.y && ny < o.y + o.h)) out.push([nx, ny, d]); }
      return out;
    }
    const acts = () => room.items.filter((o) => o.act).concat(room === ROOMS.team ? npcs.map((n) => Object.assign(n.o, { x: n.cx, y: n.cy })) : []);

    // ---- labels over the things you can open ----
    function actLabel(a, full) { if (!a.npc) return I18N.t(a.k, a.en); const n = ((a.npc.el.querySelector("h3") || {}).textContent || "").trim(); return full ? n : n.split(/\s+/)[0]; }
    function makeLabels() {
      labels.innerHTML = "";
      acts().forEach((o) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "tag-label" + (o.t === "npc" ? " npc" : WALL_ITEMS.has(o.t) ? " wall" : "");
        b.textContent = actLabel(o.act); b._o = o;
        b.addEventListener("click", (e) => { e.stopPropagation(); goUse(o); });
        labels.appendChild(b); o._label = b; place(o);
      });
    }
    function place(o) {
      const x = o.t === "npc" ? o.npc.x + 0.5 : o.x + o.w / 2, y = o.t === "npc" ? o.npc.y - 0.15 : o.labelY != null ? o.labelY : WALL_ITEMS.has(o.t) ? 0.12 : TALL.has(o.t) ? o.y - 1 : o.y - 0.1;
      o._label.style.left = (x / COLS) * 100 + "%"; o._label.style.top = (y / ROWS) * 100 + "%";
    }
    document.addEventListener("aiq:lang", () => { if (!document.documentElement.classList.contains("is-classic")) makeLabels(); updateHud(); });

    // ---- HUD: room name and the map ----
    const mm = $("#minimap");
    Object.values(ROOMS).sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]).forEach((r) => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.room = r.id; b.addEventListener("click", () => travel(r.id)); mm.appendChild(b);
    });
    function updateHud() {
      $("#room-name").textContent = I18N.t("l.r." + room.id, ROOM_EN[room.id]);
      $$("button", mm).forEach((b) => { b.textContent = I18N.t("l.r." + b.dataset.room, ROOM_EN[b.dataset.room]); b.classList.toggle("here", b.dataset.room === room.id); b.setAttribute("aria-current", b.dataset.room === room.id ? "true" : "false"); });
    }

    function enter(id, x, y, dir) {
      room = ROOMS[id]; P.cx = x; P.cy = y; P.x = x; P.y = y; if (dir) P.dir = dir; path = []; pending = null;
      makeLabels(); updateHud();
    }
    function travel(id, then) {
      if (busy) return; busy = true; fade.classList.add("on"); SFX.door();
      setTimeout(() => {
        const r = ROOMS[id]; let spot = [9, 8];
        if (then && then.stand) spot = then.stand;
        else { for (const [x, y] of [[9, 8], [10, 8], [9, 9], [10, 9], [9, 3], [10, 3]]) if (!r.block.has(x + "," + y)) { spot = [x, y]; break; } }
        enter(id, spot[0], spot[1], (then && then.dir) || "down");
        fade.classList.remove("on"); busy = false; if (then && then.use) setTimeout(() => use(then.use), 180);
      }, REDUCED ? 0 : 160);
    }

    // ---- using things ----
    function use(o) {
      const a = o.act; if (a.npc) { a.npc.dir = { up: "down", down: "up", left: "right", right: "left" }[P.dir] || "down"; openPanel(a.npc.el, actLabel(a, true)); return; }
      if (a.toast) { toast(I18N.t(a.toast, "This cabinet is still being built. Our next game is in development.")); return; }
      if (a.intro) { intro(); return; }
      if (a.pizza) {
        if (slice >= 0) { SFX.bump(); toast(I18N.t("l.t.full", "One slice at a time. Eat this one first.")); return; }
        slice = 0; SFX.take(); updateStats(); burst(P.x * TS + 8, P.y * TS, [C.yellow, C.red], 6);
        toast(matchMedia("(hover:none)").matches ? I18N.t("l.t.tookTouch", "You grabbed a slice. Tap your knight to eat it.") : I18N.t("l.t.took", "You grabbed a slice. Press E or click your knight to eat it."));
        return;
      }
      const el = $(a.open); if (el) openPanel(el, actLabel(a));
    }
    function goUse(o) {
      const st = stands(o); if (!st.length) return;
      const here = st.find(([x, y]) => x === P.cx && y === P.cy);
      if (here && !P.moving) { P.dir = here[2]; use(o); return; }
      const p = bfs(st.map(([x, y]) => [x, y])); if (!p) return;
      path = p; pending = o; cv.focus({ preventScroll: true });
    }
    function facing() {
      const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[P.dir], fx = P.cx + dx, fy = P.cy + dy;
      return acts().find((o) => (o.t === "npc" ? o.npc.cx === fx && o.npc.cy === fy : WALL_ITEMS.has(o.t) ? P.cy === 2 && P.dir === "up" && P.cx >= o.x && P.cx < o.x + o.w : fx >= o.x && fx < o.x + o.w && fy >= o.y && fy < o.y + o.h));
    }
    function eat() {
      if (slice !== 0 || eating) return;
      eating = true;
      const bite = () => {
        slice++; SFX.munch(); burst(P.x * TS + 12, P.y * TS + 4, ["#C98E58", C.yellow, C.red], 5);
        if (slice < 3) { setTimeout(bite, 340); return; }
        slice = -1; eating = false; eaten++; try { localStorage.setItem("aiq-l-eaten", eaten); } catch (e) {}
        SFX.yum(); updateStats(); toast(I18N.t("l.t.yum", "Delicious! Slices eaten: {n}").replace("{n}", eaten));
      };
      bite();
    }
    function collect() {
      const b = boxes.find((b) => b.r === room.id && b.x === P.cx && b.y === P.cy && !got.has(b.id)); if (!b) return;
      got.add(b.id); try { localStorage.setItem("aiq-l-boxes", JSON.stringify([...got])); } catch (e) {}
      burst(b.x * TS + 8, b.y * TS + 6, [C.yellow, "#FFFFFF", C.red], 12); updateStats();
      if (got.size >= boxes.length) { SFX.all(); setTimeout(reward, 900); }
      else { SFX.collect(); toast(I18N.t("l.t.box", "Pizza box found! {n}/{t}").replace("{n}", got.size).replace("{t}", boxes.length)); }
    }
    // every box found: a little trophy of boxes and an invitation to wishlist
    function reward() {
      const el = $("#reward"), x = $("#reward-art").getContext("2d"), f = $("iframe", el);
      x.clearRect(0, 0, 96, 48);
      [[18, 34], [30, 34], [42, 34], [24, 25], [36, 25], [30, 16]].forEach(([bx, by]) => drawBox(x, bx, by));
      drawChar(x, 62, 30, "down", 0, LOOKS.knight); drawSlice(x, 74, 36, 0);
      if (!f.src) f.src = f.dataset.src;
      el.hidden = false; openPanel(el, I18N.t("l.win.title", "A true Pizza Knight!"));
    }
    function updateStats() {
      $("#box-count").textContent = got.size + "/" + boxes.length;
      $("#eat-count").textContent = eaten;
      $("#eat").hidden = slice < 0;
      const done = got.size >= boxes.length, rb = $("#box-reset");
      rb.disabled = !done;
      rb.title = done ? I18N.t("l.resetOpen", "Put the pizza boxes back to collect them again") : I18N.t("l.resetLocked", "Find every pizza box to unlock");
    }
    $("#eat").addEventListener("click", eat);
    $("#box-reset").addEventListener("click", () => {
      if (got.size < boxes.length) return;
      got.clear(); try { localStorage.removeItem("aiq-l-boxes"); } catch (e) {}
      updateStats(); SFX.take(); toast(I18N.t("l.t.reset", "The pizza boxes are back. Happy hunting!"));
      $("#world").focus({ preventScroll: true });
    });
    function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; toastT = 3; }

    // ---- moving ----
    const DIRS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
    const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    function tryStep(dir) {
      P.dir = dir; const [dx, dy] = STEP[dir], nx = P.cx + dx, ny = P.cy + dy;
      if (free(nx, ny)) { P.cx = nx; P.cy = ny; P.moving = true; SFX.step(); return true; }
      if (held && t - (P.bumpT || 0) > 0.35) { P.bumpT = t; SFX.bump(); }
      return false;
    }
    addEventListener("keydown", (e) => {
      if (!gameOn() || $("#panel").open || (e.target.closest && e.target.closest("input,textarea,select"))) return;
      if (DIRS[e.code]) { held = DIRS[e.code]; path = []; pending = null; e.preventDefault(); }
      else if (["KeyE", "Enter", "Space"].includes(e.code) && (document.activeElement === cv || document.activeElement === document.body)) { const o = facing(); if (slice >= 0 && (!o || o.act.pizza)) { e.preventDefault(); eat(); } else if (o) { e.preventDefault(); use(o); } }
    });
    addEventListener("keyup", (e) => { if (DIRS[e.code] === held) held = null; });
    cv.addEventListener("click", (e) => {
      if (busy) return;
      const r = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * COLS), y = Math.floor(((e.clientY - r.top) / r.height) * ROWS);
      const o = acts().find((a) => (a.t === "npc" ? a.npc.cx === x && a.npc.cy === y : x >= a.x && x < a.x + a.w && (WALL_ITEMS.has(a.t) ? y <= 1 : TALL.has(a.t) ? y >= a.y - 1 && y <= a.y : y >= a.y && y < a.y + a.h)));
      if (o) { goUse(o); return; }
      if (slice >= 0 && x === P.cx && (y === P.cy || y === P.cy - 1)) { eat(); return; }
      const p = bfs([[x, y]]); if (p) { path = p; pending = null; }
    });

    function arrive() {
      const d = room.doors[P.cx + "," + P.cy];
      if (d) {
        busy = true; fade.classList.add("on"); SFX.door(); const [id, x, y] = d, dir = P.dir;
        setTimeout(() => { enter(id, x, y, dir); fade.classList.remove("on"); busy = false; }, REDUCED ? 0 : 160);
        return;
      }
      if (path.length) { const [nx, ny] = path.shift(), dir = nx > P.cx ? "right" : nx < P.cx ? "left" : ny > P.cy ? "down" : "up"; if (!tryStep(dir)) { path = []; pending = null; } return; }
      if (pending) { const st = stands(pending).find(([x, y]) => x === P.cx && y === P.cy); if (st) { P.dir = st[2]; const o = pending; pending = null; use(o); } else pending = null; return; }
      if (held) tryStep(held);
    }

    function update(dt) {
      t += dt;
      if (toastT > 0 && (toastT -= dt) <= 0) toastEl.hidden = true;
      if (!busy) {
        if (P.moving) {
          const sp = 7 * dt, dx = P.cx - P.x, dy = P.cy - P.y, d = Math.hypot(dx, dy);
          if (d <= sp) { P.x = P.cx; P.y = P.cy; P.moving = false; collect(); arrive(); } else { P.x += (dx / d) * sp; P.y += (dy / d) * sp; }
        } else arrive();
      }
      if (room === ROOMS.team) for (const n of npcs) {
        if (n.x !== n.cx || n.y !== n.cy) { const dx = n.cx - n.x, dy = n.cy - n.y, d = Math.hypot(dx, dy), sp = 2.2 * dt; if (d <= sp) { n.x = n.cx; n.y = n.cy; } else { n.x += (dx / d) * sp; n.y += (dy / d) * sp; } if (n.o._label) place(n.o); continue; }
        if ($("#panel").open) continue;
        if ((n.wait -= dt) > 0) continue;
        n.wait = 1.5 + Math.random() * 3;
        const dirs = ["up", "down", "left", "right"].sort(() => Math.random() - 0.5);
        for (const d of dirs) { const [dx, dy] = STEP[d], nx = n.cx + dx, ny = n.cy + dy; if (nx >= 2 && nx <= 17 && ny >= 3 && ny <= 10 && !room.block.has(nx + "," + ny) && !(P.cx === nx && P.cy === ny) && !npcs.some((m) => m !== n && m.cx === nx && m.cy === ny)) { n.cx = nx; n.cy = ny; n.dir = d; break; } }
      }
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 160 * dt; if ((q.life -= dt) <= 0) parts.splice(i, 1); }
      const f = facing(); labels.querySelectorAll(".tag-label").forEach((b) => b.classList.toggle("near", b._o === f));
    }

    function draw() {
      g.drawImage(room.bg, 0, 0);
      // screens flicker and scroll
      room.items.forEach((o) => (o.screens || []).forEach(([x, y, w, h], i) => {
        if (o.tv) {
          box(g, x, y, w, h, "#1D3B6E"); box(g, x + 3, y + 3, 14, 8, "#FFFFFF"); box(g, x + 5, y + 5, 10, 4, C.red);
          box(g, x + 20, y + 3, w - 26, 2, "#9FC4FF"); box(g, x + 20, y + 7, w - 36, 2, "#9FC4FF");
          box(g, x, y + h - 5, w, 5, C.red); const s = Math.floor(t * 24) % (w + 30);
          for (let k = 0; k < 4; k++) box(g, x + w - ((s + k * 22) % (w + 10)), y + h - 3, 12, 1, "#FFFFFF");
          if (Math.sin(t * 5) > 0) box(g, x + w - 6, y + 3, 3, 3, C.red);
          return;
        }
        const ph = (t * 3 + x * 0.1 + i) % 3 | 0, cols = [[C.teal, C.purple], [C.purple, C.yellow], [C.red, C.teal]][ph];
        box(g, x, y, w, h, cols[0]); box(g, x + 1, y + h - 3, w - 2, 2, cols[1]);
        if (w > 12) { box(g, x + 2 + ((t * 10) | 0) % (w - 6), y + 2, 3, 3, "#FFFFFF"); }
        else box(g, x + 1, y + 1, Math.max(1, ((t * 6) | 0) % (w - 1)), 1, "#FFFFFF");
      }));
      boxes.forEach((b) => {
        if (b.r !== room.id || got.has(b.id)) return;
        const bob = REDUCED ? 0 : Math.round(Math.sin(t * 3 + b.x) * 1.2), X = b.x * TS + 2, Y = b.y * TS + 2 + bob;
        box(g, X + 1, b.y * TS + 14, 10, 2, "rgba(27,31,59,.2)"); drawBox(g, X, Y);
        if ((t * 2 + b.x) % 3 < 0.4) { box(g, X + 11, Y, 1, 3, "#FFFFFF"); box(g, X + 10, Y + 1, 3, 1, "#FFFFFF"); }
      });
      const knight = () => {
        const kx = Math.round(P.x * TS), ky = Math.round(P.y * TS) - 2;
        if (slice >= 0 && P.dir === "up") drawSlice(g, kx + 10, ky + 5, slice);
        drawChar(g, kx, ky, P.dir, P.moving ? (Math.floor(t * 8) % 2) + 1 : 0, LOOKS.knight);
        if (slice >= 0 && P.dir !== "up") drawSlice(g, P.dir === "left" ? kx - 3 : kx + 11, ky + 6, slice);
      };
      const bodies = [{ y: P.y, f: knight }];
      if (room === ROOMS.team) npcs.forEach((n) => bodies.push({ y: n.y, f: () => drawChar(g, Math.round(n.x * TS), Math.round(n.y * TS) - 2, n.dir, n.x !== n.cx || n.y !== n.cy ? (Math.floor(t * 6) % 2) + 1 : 0, n.L) }));
      bodies.sort((a, b) => a.y - b.y).forEach((b) => b.f());
      parts.forEach((q) => box(g, Math.round(q.x), Math.round(q.y), 2, 2, q.c));
    }

    function loop(now) {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (gameOn() && !document.hidden) { update(dt); draw(); }
      requestAnimationFrame(loop);
    }
    function fit() {
      const r = stage.parentElement.getBoundingClientRect(), hud = $(".game-hud").offsetHeight + $(".game-bar").offsetHeight + $(".game-hint").offsetHeight + (EMBED ? 34 : 46);
      const availW = Math.min(r.width - 16, 1400), availH = innerHeight - $(".top").offsetHeight - hud;
      let s = Math.min(availW / GW, availH / GH); if (s >= 2) s = Math.floor(s);
      // inside a post the frame is short: always fit the whole studio, however small
      if (!EMBED) s = Math.max(s, Math.min(1, availW / GW));
      stage.style.width = Math.floor(GW * s) + "px"; stage.style.height = Math.floor(GH * s) + "px"; $("#game").style.setProperty("--sw", Math.floor(GW * s) + "px");
    }
    addEventListener("resize", fit);
    enter("lobby", 9, 8, "up"); updateStats(); fit();
    document.addEventListener("aiq:lang", updateStats);
    requestAnimationFrame(loop);
    return { travel, fit, roomOf: (sel) => Object.values(ROOMS).find((r) => r.items.some((o) => o.act && o.act.open === sel)), stands, use, enterNow: enter };
  }
  const ROOM_EN = { lobby: "Lobby", arcade: "Arcade", newsroom: "Newsroom", studio: "Studio HQ", workshop: "Workshop", team: "Team room", press: "Press room", mailroom: "Mailroom", careers: "Careers" };

  // ---- the panel: shows a real part of the page, then puts it back ----
  const dlg = $("#panel"), body = $("#panel-body"), foot = $("#panel-foot");
  let shown = null, holder = null;
  function openPanel(el, title, isIntro) {
    closeShown();
    holder = document.createComment("panel"); el.parentNode.insertBefore(holder, el); body.appendChild(el); shown = el;
    $("#panel-title").textContent = title; foot.hidden = !isIntro; dlg.classList.toggle("intro", !!isIntro);
    if (!dlg.open) { dlg.showModal(); SFX.open(); } body.scrollTop = 0;
  }
  function closeShown() { if (shown && holder) { holder.parentNode.insertBefore(shown, holder); holder.remove(); } shown = holder = null; }
  dlg.addEventListener("close", () => { SFX.close(); closeShown(); $("#reward").hidden = true; $("#world").focus({ preventScroll: true }); });
  $("#panel-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  function intro() { openPanel($(".hero-copy"), I18N.t("l.welcome", "Welcome to Aiqona"), true); }
  $("#start").addEventListener("click", () => dlg.close());

  // a click sound on the game's own buttons
  [$("#game"), dlg].forEach((el) => el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.closest(".game-bar .snd") && b.id !== "eat" && b.id !== "panel-close") SFX.click(); }, true));
  function soundButtons() {
    $("#snd").setAttribute("aria-pressed", SFX.fxOn); $("#mus").setAttribute("aria-pressed", SFX.musicOn);
  }
  $("#snd").addEventListener("click", () => { SFX.setFx(!SFX.fxOn); soundButtons(); SFX.click(); });
  $("#mus").addEventListener("click", () => { SFX.setMusic(!SFX.musicOn); soundButtons(); });
  soundButtons();
  $$(".ico").forEach((c) => { const x = c.getContext("2d"); c.dataset.ico === "box" ? drawBox(x, 1, 0) : drawSlice(x, 1, 1, 0); });

  // ---- game view or classic view ----
  const gameOn = () => !document.documentElement.classList.contains("is-classic");
  function setView(classic) {
    if (dlg.open) dlg.close();
    document.documentElement.classList.toggle("is-classic", classic);
    if (!EMBED) try { localStorage.setItem("aiq-l-view", classic ? "classic" : "game"); } catch (e) {}
    classic ? SFX.stopMusic() : SFX.musicOn && SFX.startMusic();
    if (!classic) { game.fit(); scrollTo(0, 0); $("#world").focus({ preventScroll: true }); }
  }
  $("#to-classic").addEventListener("click", () => setView(true));
  $("#start-classic").addEventListener("click", () => setView(true));
  $("#skip-game").addEventListener("click", () => setView(true));
  $("#to-game").addEventListener("click", () => setView(false));
  // in the game, the menu takes you to the right room
  $$(".menu a").forEach((a) => a.addEventListener("click", (e) => {
    if (!gameOn()) return;
    const sel = a.getAttribute("href"), r = game.roomOf(sel); if (!r) return;
    e.preventDefault(); const o = r.items.find((i) => i.act && i.act.open === sel);
    $(".menu").classList.remove("open");
    game.travel(r.id, { use: o, stand: null });
  }));

  /* ================= doodle pad (classic view) ================= */
  (function Doodle() {
    const cv = $("#doodle"); if (!cv) return;
    const W = 32, H = 24, S = 16, KEY = "aiq-l-doodle", g = cv.getContext("2d");
    cv.width = W * S; cv.height = H * S;
    const PAL = [C.ink, "#FFFFFF", C.red, "#FF9F1C", C.yellow, C.leaf, C.teal, "#3E6FD8", C.purple, "#FFB3C1", C.skin, C.woodDk];
    let px = new Array(W * H).fill(null), colour = C.red, tool = "pen", down = false, last = null, undo = [];

    // the first time, the knight is already standing on the pad
    function starter() {
      const o = document.createElement("canvas"); o.width = W; o.height = H; const og = o.getContext("2d");
      drawChar(og, 4, 6, "down", 0, LOOKS.knight);
      // a pizza: crust, cheese, pepperoni
      [[20, 9, 9, 2, "#C98E58"], [21, 11, 7, 2, C.yellow], [22, 13, 5, 2, C.yellow], [23, 15, 3, 2, C.yellow], [24, 17, 1, 2, C.yellow]].forEach(([x, y, w, h, c]) => { og.fillStyle = c; og.fillRect(x, y, w, h); });
      og.fillStyle = C.red; og.fillRect(22, 11, 2, 1); og.fillRect(25, 12, 2, 1); og.fillRect(24, 14, 1, 1);
      const d = og.getImageData(0, 0, W, H).data, hex = (v) => v.toString(16).padStart(2, "0");
      for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 200) px[i] = "#" + hex(d[i * 4]) + hex(d[i * 4 + 1]) + hex(d[i * 4 + 2]);
    }
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s) && s.length === W * H) px = s; else starter(); } catch (e) { starter(); }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(px)); } catch (e) {} };

    function paint(grid) {
      g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < W * H; i++) if (px[i]) { g.fillStyle = px[i]; g.fillRect((i % W) * S, ((i / W) | 0) * S, S, S); }
      if (grid) { g.fillStyle = "rgba(27,31,59,.07)"; for (let x = 1; x < W; x++) g.fillRect(x * S, 0, 1, cv.height); for (let y = 1; y < H; y++) g.fillRect(0, y * S, cv.width, 1); }
    }
    const cell = (e) => { const r = cv.getBoundingClientRect(); return [clamp(Math.floor(((e.clientX - r.left) / r.width) * W), 0, W - 1), clamp(Math.floor(((e.clientY - r.top) / r.height) * H), 0, H - 1)]; };
    const set = (x, y) => { px[y * W + x] = tool === "erase" ? null : colour; };
    function line([x0, y0], [x1, y1]) {
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { set(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    }
    function fill(x, y) {
      const from = px[y * W + x]; if (from === colour) return;
      const st = [[x, y]];
      while (st.length) { const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= W || b >= H || px[b * W + a] !== from) continue; px[b * W + a] = colour; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    }
    const snap = () => { undo.push(px.slice()); if (undo.length > 40) undo.shift(); };

    cv.addEventListener("pointerdown", (e) => {
      e.preventDefault(); snap(); const c = cell(e);
      if (tool === "fill") { fill(c[0], c[1]); paint(true); save(); return; }
      down = true; last = c; cv.setPointerCapture(e.pointerId); set(c[0], c[1]); paint(true);
    });
    cv.addEventListener("pointermove", (e) => { if (!down) return; const c = cell(e); line(last, c); last = c; paint(true); });
    const up = () => { if (down) { down = false; save(); } };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);

    // colours and tools
    const sw = $("#swatches");
    PAL.forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "swatch"; b.style.setProperty("--c", c);
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", c); b.setAttribute("aria-checked", c === colour);
      b.addEventListener("click", () => { colour = c; $$(".swatch", sw).forEach((s) => s.setAttribute("aria-checked", s === b)); if (tool === "erase") pick("pen"); });
      sw.appendChild(b);
    });
    function pick(t) { tool = t; $$(".doodle .tool").forEach((b) => { const on = b.dataset.tool === t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); cv.dataset.tool = t; }
    $$(".doodle .tool").forEach((b) => b.addEventListener("click", () => pick(b.dataset.tool)));
    $("#d-undo").addEventListener("click", () => { if (undo.length) { px = undo.pop(); paint(true); save(); } });
    $("#d-clear").addEventListener("click", () => { snap(); px = new Array(W * H).fill(null); paint(true); save(); });
    $("#d-save").addEventListener("click", () => {
      paint(false);
      cv.toBlob((blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "aiqona-doodle.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); paint(true); });
    });
    pick("pen"); paint(true);
  })();

  let game;
  try { if (!EMBED && localStorage.getItem("aiq-l-view") === "classic") document.documentElement.classList.add("is-classic"); } catch (e) {}
  game = Game();
  if (EMBED) {
    // inside a post on X: no welcome card, just a big "tap to play" over the studio
    $("#play-start").addEventListener("click", (e) => { e.currentTarget.remove(); $("#world").focus({ preventScroll: true }); });
  } else if (gameOn()) setTimeout(intro, 300);

})();
