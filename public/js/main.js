import { CONFIG } from "./config.js";
import { PRODUCTS, CATEGORIES } from "./products.js";
import { VIDEOS } from "./videos.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const formatPrice = (amt, curr = "PHP") => new Intl.NumberFormat("en-PH", { style: "currency", currency: curr, maximumFractionDigits: 0 }).format(amt);
const inquiryUrl = (product) => {
  const ch = CONFIG.social.defaultInquiryChannel;
  const base = ch === "instagram" ? CONFIG.social.instagram.inquiryBase : CONFIG.social.facebook.inquiryBase;
  const text = product ? `Hi! I would like to inquire about ${product.name} (${product.model}). Is it available?` : `Hi! I would like to inquire about your products.`;
  return `${base}?text=${encodeURIComponent(text)}`;
};

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const catLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

const ART = {
  laptops: '<rect x="20" y="14" width="80" height="52" rx="6"/><path d="M8 74h104l-6 10H14z"/>',
  "nfc-cards": '<rect x="18" y="20" width="84" height="56" rx="10"/><path d="M66 36q8 12 0 24M78 30q14 18 0 36M30 38h18v14H30z"/>',
};
const media = (p) => `<div class="media"><svg viewBox="0 0 120 96" aria-hidden="true">${ART[p.category] ?? ART.laptops}</svg><img src="${p.image}" alt="${p.alt}" loading="lazy" onerror="this.remove()"></div>`;
const chips = (list) => `<ul class="specs">${list.map((s) => `<li>${s}</li>`).join("")}</ul>`;
const inquireBtn = (p) => `<a class="btn" href="${inquiryUrl(p)}" target="_blank" rel="noopener">Inquire Now</a>`;

function renderFeatured() {
  const root = $("#featured-grid");
  const list = PRODUCTS.filter((p) => p.featured);
  if (!root || !list.length) return;
  root.innerHTML = `<div class="spot-main reveal"></div><div class="thumbs reveal delay-1">${list.map((p, i) => `<button type="button" data-i="${i}" aria-label="Show ${p.name}">${media(p)}<span>${p.name}</span></button>`).join("")}</div>`;
  const main = $(".spot-main", root);
  const thumbs = $$(".thumbs button", root);
  let at = 0, timer = 0, held = false, seen = false;
  const show = (i) => {
    at = (i + list.length) % list.length;
    const p = list[at];
    main.innerHTML = `
      <div class="podium"><div class="halo"></div>${media(p)}</div>
      <div class="info">
        <span class="tag">${catLabel(p.category)}</span>
        <h3>${p.name}</h3>
        ${chips(p.specs)}
        <p class="price">${formatPrice(p.price, p.currency)}</p>
        <div class="actions">${inquireBtn(p)}<button type="button" class="btn ghost" data-view="${p.id}">Full details</button></div>
        <div class="arrows"><button type="button" data-step="-1" aria-label="Previous product">←</button><span>${at + 1} / ${list.length}</span><button type="button" data-step="1" aria-label="Next product">→</button></div>
      </div>`;
    thumbs.forEach((t, n) => t.classList.toggle("on", n === at));
    const strip = thumbs[at].parentElement;
    strip.scrollTo({ left: thumbs[at].offsetLeft - strip.clientWidth / 2 + thumbs[at].clientWidth / 2, behavior: "smooth" });
  };
  root.addEventListener("click", (e) => {
    const t = e.target.closest("[data-i]"), s = e.target.closest("[data-step]");
    if (t) show(+t.dataset.i);
    if (s) show(at + +s.dataset.step);
    if (t || s) restart();
  });
  const restart = () => {
    clearInterval(timer);
    if (!still) timer = setInterval(() => { if (seen && !held && !$("#quick-view").open) show(at + 1); }, 5000);
  };
  root.addEventListener("pointerenter", () => (held = true));
  root.addEventListener("pointerleave", () => (held = false));
  root.addEventListener("focusin", () => (held = true));
  root.addEventListener("focusout", () => (held = false));
  new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.3 }).observe(root);
  show(0); restart();
}

let activeCategory = "all", query = "", sort = "default", expanded = false, visible = [];
const pageSize = () => (innerWidth < 700 ? 6 : 8);

function renderProducts() {
  const grid = $("#product-grid");
  if (!grid) return;
  visible = PRODUCTS.filter((p) => (activeCategory === "all" || p.category === activeCategory) &&
    `${p.name} ${p.model} ${p.specs.join(" ")}`.toLowerCase().includes(query));
  if (sort !== "default") visible.sort((a, b) => (sort === "low" ? a.price - b.price : b.price - a.price));
  const list = expanded ? visible : visible.slice(0, pageSize());
  grid.innerHTML = list.map((p, i) => `
    <article class="product reveal delay-${i % 3}">
      <button type="button" class="open" data-view="${p.id}" aria-label="View ${p.name}">${media(p)}<span class="peek">Quick view</span></button>
      <div class="body">
        <span class="tag">${catLabel(p.category)}</span>
        <h3>${p.name}</h3>
        <p class="mini">${p.specs.slice(0, 3).join(" · ")}</p>
        <p class="price">${formatPrice(p.price, p.currency)}</p>
        ${inquireBtn(p)}
      </div>
    </article>`).join("");
  $("#product-empty").classList.toggle("hidden", visible.length > 0);
  const more = $("#show-more");
  more.classList.toggle("hidden", visible.length <= pageSize());
  more.textContent = expanded ? "Show less" : `Show all ${visible.length} products`;
  observeReveals(); // Re-trigger observer for new grid items
}

function renderFilter() {
  const wrap = $("#category-filter");
  if (!wrap) return;
  wrap.innerHTML = CATEGORIES.map((c) => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === activeCategory}">${c.label} <small>${c.id === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === c.id).length}</small></button>`).join("");
}

function setCategory(id) { activeCategory = id; expanded = false; renderFilter(); renderProducts(); }

function wireCatalog() {
  $("#category-filter").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) setCategory(b.dataset.cat); });
  $("#search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); expanded = false; renderProducts(); });
  $("#sort").addEventListener("change", (e) => { sort = e.target.value; renderProducts(); });
  $("#show-more").addEventListener("click", () => {
    expanded = !expanded; renderProducts();
    if (!expanded) $(".toolbar").scrollIntoView({ block: "start" });
  });
  $$("[data-jump]").forEach((a) => {
    const items = PRODUCTS.filter((p) => p.category === a.dataset.jump);
    if (!items.length) return a.remove();
    a.innerHTML = `<small>${catLabel(a.dataset.jump)} from</small><b>${formatPrice(Math.min(...items.map((p) => p.price)))}</b>`;
    a.addEventListener("click", () => setCategory(a.dataset.jump));
  });
}

function wireQuickView() {
  const box = $("#quick-view");
  let list = [], at = 0;
  const draw = () => {
    const p = list[at];
    box.innerHTML = `
      <button type="button" class="close" aria-label="Close">✕</button>
      ${media(p)}
      <div class="info">
        <span class="tag">${catLabel(p.category)} · ${p.model}</span>
        <h3>${p.name}</h3>
        ${chips(p.specs)}
        <p class="price">${formatPrice(p.price, p.currency)}</p>
        ${inquireBtn(p)}
        <div class="arrows"><button type="button" data-move="-1" aria-label="Previous product">←</button><span>${at + 1} / ${list.length}</span><button type="button" data-move="1" aria-label="Next product">→</button></div>
      </div>`;
  };
  const move = (n) => { at = (at + n + list.length) % list.length; draw(); };
  document.addEventListener("click", (e) => {
    const v = e.target.closest("[data-view]");
    if (!v) return;
    list = visible.some((p) => p.id === v.dataset.view) ? visible : PRODUCTS;
    at = list.findIndex((p) => p.id === v.dataset.view);
    draw(); box.showModal();
  });
  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.closest(".close")) box.close();
    const m = e.target.closest("[data-move]");
    if (m) move(+m.dataset.move);
  });
  box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); });
}

let currentlyPlayingVideo = null;

function renderVideos() {
  const grid = $("#video-grid");
  if (!grid) return;
  
  grid.innerHTML = VIDEOS.map((v) => `
    <article class="video glass">
      <div class="frame" id="frame-${v.id}">
        <img src="${v.thumbnail}" alt="${v.title} preview" loading="lazy" onerror="this.remove()">
        <button type="button" class="play" data-id="${v.id}" data-embed="${v.embedUrl}" aria-label="Play ${v.title}">
          <span>▶</span>
        </button>
        <span class="source">${v.type === "instagram-reel" ? "Instagram Reel" : "Facebook Video"}</span>
      </div>
      <h3>${v.title}</h3>
      <p>${v.description}</p>
      <a href="${v.permalink}" target="_blank" rel="noopener">View original →</a>
    </article>`).join("");
    
  grid.addEventListener("click", (e) => {
    const b = e.target.closest(".play");
    if (!b || !b.dataset.embed) return;
    
    const videoId = b.dataset.id;
    const embedUrl = b.dataset.embed;
    const frame = document.getElementById(`frame-${videoId}`);
    
    // If clicking the currently playing video, do nothing (or pause if possible)
    if (currentlyPlayingVideo === videoId) return;

    // 1. Destroy previous video iframe (stops playback)
    if (currentlyPlayingVideo) {
      const prevFrame = document.getElementById(`frame-${currentlyPlayingVideo}`);
      if (prevFrame) {
        // Revert the previous frame back to the thumbnail + play button
        const prevData = VIDEOS.find(v => v.id === currentlyPlayingVideo);
        prevFrame.innerHTML = `
          <img src="${prevData.thumbnail}" alt="${prevData.title} preview" loading="lazy" onerror="this.remove()">
          <button type="button" class="play" data-id="${prevData.id}" data-embed="${prevData.embedUrl}" aria-label="Play ${prevData.title}">
            <span>▶</span>
          </button>
          <span class="source">${prevData.type === "instagram-reel" ? "Instagram Reel" : "Facebook Video"}</span>
        `;
      }
    }

    // 2. Load the new video
    const iframe = document.createElement("iframe");
    iframe.src = embedUrl;
    iframe.title = b.getAttribute("aria-label");
    iframe.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.style.position = "absolute";
    iframe.style.inset = "0";
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    iframe.style.border = "0";
    
    frame.replaceChildren(iframe);
    
    // 3. Set the new active video
    currentlyPlayingVideo = videoId;
  });
}

function wireConfigLinks() {
  const { facebook, instagram } = CONFIG.social;
  const { contact, business } = CONFIG;
  const setHref = (sel, url) => { const el = $(sel); if (el) el.href = url; };
  ["#nav-inquire", "#mobile-inquire", "#hero-inquire", "#promo-inquire"].forEach(s => setHref(s, inquiryUrl(null)));
  ["#contact-fb", "#footer-fb", "#proof-fb"].forEach(s => setHref(s, facebook.pageUrl));
  ["#contact-ig", "#footer-ig", "#proof-ig"].forEach(s => setHref(s, instagram.profileUrl));
  if ($("#contact-email")) { $("#contact-email").href = `mailto:${contact.email}`; $("#contact-email").textContent = contact.email; }
  if ($("#contact-phone")) { $("#contact-phone").href = `tel:${contact.phone.replace(/\s+/g, "")}`; $("#contact-phone").textContent = contact.phone; }
  if ($("#contact-hours")) $("#contact-hours").textContent = contact.hours;
  const { mapsEmbedUrl, mapsLink } = business;
  if (mapsEmbedUrl && $("#contact-map")) $("#contact-map").src = mapsEmbedUrl;
  if (mapsLink) setHref("#contact-maps", mapsLink);
  if ($("#year")) $("#year").textContent = new Date().getFullYear();
}

function wireNav() {
  const toggle = $("#nav-toggle"); const menu = $("#mobile-menu");
  if (!toggle || !menu) return;
  const setOpen = (open) => { menu.classList.toggle("hidden", !open); toggle.setAttribute("aria-expanded", open); };
  toggle.addEventListener("click", () => setOpen(menu.classList.contains("hidden")));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setOpen(false)));
}

function wireScroll() {
  const top = $("#back-to-top"), bar = $("#progress");
  const links = $$(".nav-list .nav-link");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    top.classList.toggle("hidden", scrollY < 500);
    const current = links.filter((a) => $(a.getAttribute("href")).getBoundingClientRect().top < innerHeight * 0.4).pop();
    links.forEach((a) => a.classList.toggle("active", a === current));
  };
  addEventListener("scroll", onScroll, { passive: true });
  top.addEventListener("click", () => scrollTo({ top: 0 }));
  onScroll();
}

function observeReveals() {
  if (still) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
  
  $$(".reveal").forEach((el) => observer.observe(el));
}

function wireEffects() {
  if (still) return;
  document.documentElement.classList.add("anim");
  
  // Add reveal class to all sections and specific static elements
  $$("section, .cards li, .promo").forEach(el => {
    if(!el.classList.contains("reveal")) el.classList.add("reveal");
  });
  observeReveals();

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const cards = ".product, .glass, .spot-main";
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest(cards);
      if (c) {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--mx", `${x * 100}%`);
        c.style.setProperty("--my", `${y * 100}%`);
        if (c.classList.contains("product")) { c.style.setProperty("--ry", `${(x - 0.5) * 14}deg`); c.style.setProperty("--rx", `${(0.5 - y) * 10}deg`); }
      }
      const rig = $(".rig");
      if (rig) {
        rig.style.transform = `rotateY(${(e.clientX / innerWidth - 0.5) * 20}deg) rotateX(${(0.5 - e.clientY / innerHeight) * 10}deg)`;
      }
    });
    document.addEventListener("pointerout", (e) => {
      const c = e.target.closest(".product");
      if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); }
    });
    $$(".magnetic").forEach((b) => {
      b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.2}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`; });
      b.addEventListener("pointerleave", () => (b.style.translate = ""));
    });
  }

  const cv = $("#particles"), ctx = cv.getContext("2d");
  let w, h, dots = [], on = true, raf = 0;
  const size = () => {
    w = cv.width = cv.clientWidth; h = cv.height = cv.clientHeight;
    dots = Array.from({ length: Math.min(90, w / 14) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4 }));
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    dots.forEach((p, i) => {
      p.x = (p.x + p.vx + w) % w; p.y = (p.y + p.vy + h) % h;
      ctx.fillStyle = "#2563eb"; ctx.fillRect(p.x, p.y, 2, 2);
      dots.slice(i + 1).forEach((q) => {
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 110) { ctx.strokeStyle = `rgba(37,99,235,${(1 - d / 110) * 0.15})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      });
    });
    raf = on ? requestAnimationFrame(draw) : 0;
  };
  size(); draw();
  addEventListener("resize", size);
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) draw(); }).observe(cv);
}

document.addEventListener("DOMContentLoaded", () => {
  wireConfigLinks(); 
  wireNav(); 
  renderFilter(); 
  renderFeatured(); 
  wireCatalog(); 
  renderProducts();
  wireQuickView(); 
  renderVideos(); 
  wireScroll(); 
  wireEffects();

  // --- PHASE 3: Scroll Reveal & Active Nav ---
  const revealElements = document.querySelectorAll('.section, .spot-main, .product, .video, .glass');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

  revealElements.forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
  });

  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav-list a");

  window.addEventListener("scroll", () => {
    let current = "";
    sections.forEach(section => {
      const sectionTop = section.offsetTop;
      if (scrollY >= sectionTop - 200) {
        current = section.getAttribute("id");
      }
    });

    navLinks.forEach(link => {
      link.classList.remove("active");
      if (link.getAttribute("href") === `#${current}`) {
        link.classList.add("active");
      }
    });

    const btt = document.getElementById("back-to-top");
    if (btt) {
      if (scrollY > 500) {
        btt.classList.add("show");
      } else {
        btt.classList.remove("show");
      }
    }
  });

  const btt = document.getElementById("back-to-top");
  if (btt) {
    btt.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // --- PHASE 4: Magnetic Buttons ---
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const magneticBtns = document.querySelectorAll('.btn, .chip');
    magneticBtns.forEach(btn => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
      });
      
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // --- PHASE 4: Image Fallback Handler ---
  document.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', function() {
      this.style.display = 'none';
      const parent = this.parentElement;
      if (parent && !parent.querySelector('.img-fallback')) {
        const fallback = document.createElement('div');
        fallback.className = 'img-fallback';
        fallback.style.width = '100%';
        fallback.style.height = '100%';
        fallback.style.position = 'absolute';
        fallback.style.inset = '0';
        fallback.innerText = 'Image Coming Soon';
        parent.style.position = 'relative';
        parent.appendChild(fallback);
      }
    });
  });
});