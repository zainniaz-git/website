/* =========================================================
   Code With Zain – script.js
   1) smooth scroll + mobile menu + anchors
   2) GSAP text / section animations
   3) WhatsApp contact form
   4) 3D footer (Three.js)
   5) hero background: mouse + touch + auto-drift
   6) blue circle cursor (mouse devices only)
   7) contact card background animation
   ========================================================= */

/* ---------- 1) smooth scroll, nav, anchors ---------- */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  var lenis = null;

  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(performance.now());
    }
  }

  var nav = document.querySelector(".navbar");
  var toggle = document.querySelector(".nav-toggle");

  function setMenu(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle("is-open", open);
    document.documentElement.classList.toggle("menu-open", open);
    if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      setMenu(!nav.classList.contains("is-open"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) setMenu(false);
    });
    var onScroll = function () {
      nav.classList.toggle("is-scrolled", (window.pageYOffset || 0) > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function toTop() {
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var hash = a.getAttribute("href");
    if (hash === "#" || hash === "#top") {
      e.preventDefault();
      setMenu(false);
      toTop();
      return;
    }
    var target = null;
    try { target = document.querySelector(hash); } catch (err) { target = null; }
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    if (lenis) lenis.scrollTo(target, { offset: -64 });
    else target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  // reduced motion: do not autoplay the decorative preview video
  if (reduce) {
    Array.prototype.forEach.call(document.querySelectorAll("video[autoplay]"), function (v) {
      v.removeAttribute("autoplay");
      v.pause();
    });
  }

  /* ---------- 2) GSAP animations ---------- */
  if (!hasGSAP || reduce) return;

  var EASE = "power3.out";

  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  // wraps every word in a masked span, keeps <span> colours and <br>
  function split(el) {
    var inners = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          if (!child.textContent.trim()) return;
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span");
            var i = document.createElement("span");
            w.className = "sw";
            i.className = "swi";
            i.textContent = part;
            w.appendChild(i);
            frag.appendChild(w);
            inners.push(i);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR" && !child.classList.contains("sr-only")) {
          walk(child);
        }
      });
    })(el);
    return inners;
  }

  function trig(trigger, start) {
    return { trigger: trigger, start: start || "top 88%", once: true };
  }

  // word-by-word headline reveal, one trigger per element
  function textIn(sel, delay, start) {
    all(sel).forEach(function (el) {
      var words = split(el);
      if (!words.length) return;
      gsap.from(words, {
        yPercent: 115,
        duration: 1,
        ease: "power4.out",
        stagger: 0.05,
        delay: delay || 0,
        scrollTrigger: trig(el, start)
      });
    });
  }

  // fade + slide-up for a group, triggered by a scope element
  function blockIn(sel, scopeSel, vars, start) {
    var els = all(sel);
    if (!els.length) return;
    var scope = scopeSel ? document.querySelector(scopeSel) : els[0];
    var v = {
      y: 32,
      opacity: 0,
      duration: 0.9,
      ease: EASE,
      stagger: 0.1,
      clearProps: "transform,opacity",
      scrollTrigger: trig(scope || els[0], start)
    };
    if (vars) for (var k in vars) v[k] = vars[k];
    gsap.from(els, v);
  }

  /* hero (on load) */
  var heroWords = split(document.querySelector(".main-left h1"));
  var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
  tl.from(".navbar", { yPercent: -100, opacity: 0, duration: 0.8, clearProps: "transform,opacity" })
    .from(heroWords, { yPercent: 115, duration: 1.1, stagger: 0.06 }, "-=0.4")
    .from(".main-btm p", { y: 24, opacity: 0, duration: 0.9, clearProps: "transform,opacity" }, "-=0.6");

  /* featured */
  blockIn(".featured__bar");
  textIn(".featured__title");
  blockIn(".featured__tag, .featured__highlights h3, .featured__highlights li, .featured__btn", ".featured__grid", { stagger: 0.08 });
  gsap.fromTo(".featured__media",
    { clipPath: "inset(0 0 100% 0)" },
    { clipPath: "inset(0 0 0% 0)", duration: 1.3, ease: "power4.inOut", clearProps: "clipPath", scrollTrigger: trig(".featured__grid", "top 80%") });
  gsap.from(".featured__media video", { scale: 1.2, duration: 1.6, ease: EASE, clearProps: "transform", scrollTrigger: trig(".featured__grid", "top 80%") });

  /* statement */
  textIn(".statement__title");
  textIn(".statement__lead", 0.1);
  blockIn(".statement__card", ".statement__grid", { stagger: 0.15 });
  textIn(".statement__card-title");

  /* how I work */
  blockIn(".how__bar");
  textIn(".how__title");
  blockIn(".how__lead");
  blockIn(".how__step", ".how__steps", { stagger: 0.14, y: 28 });
  textIn(".how__step-title");

  /* contact card */
  gsap.from(".contact__card", { y: 60, opacity: 0, duration: 1, ease: EASE, clearProps: "transform,opacity", scrollTrigger: trig(".contact__card", "top 85%") });
  blockIn(".contact__label");
  textIn(".contact__title");
  blockIn(".contact__btn, .contact__status", ".contact__actions", { stagger: 0.12 });
  blockIn(".contact__mail", null, { y: 24 });

  /* contact form */
  blockIn(".cform__bar");
  textIn(".cform__title");
  blockIn(".cform__lead, .cform__details li", ".cform__intro", { stagger: 0.1 });
  blockIn(".cform__field, .cform__submit", ".cform__form", { stagger: 0.08 });

  /* footer (near the very bottom of the page, so the trigger line is lower) */
  textIn(".foot__title", 0, "top 98%");
  blockIn(".foot__bar", null, null, "top 98%");
  blockIn(".foot__cta", ".foot__top", null, "top 98%");
  blockIn(".foot__marquee", null, null, "top 98%");
  blockIn(".foot__bottom", null, null, "top 99%");

  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();

/* ---------- 3) WhatsApp contact form ---------- */
(function () {
  var form = document.getElementById("cform");
  if (!form) return;

  var status = form.querySelector(".cform__status");
  var PHONE = "923706632990";

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    status.textContent = "";

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var data = new FormData(form);
    var lines = [
      "Hi Zain, I found you through your portfolio.",
      "",
      "Name: " + String(data.get("name")).trim(),
      "Email: " + String(data.get("email")).trim(),
      "Project: " + String(data.get("type")),
      "",
      String(data.get("message")).trim()
    ];

    var url = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(lines.join("\n"));

    var link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    status.textContent = "Opening WhatsApp with your message.";
    form.reset();
  });
})();

/* ---------- 4) 3D footer ---------- */
function initFooter(foot) {
  if (typeof THREE === "undefined") return;

  var canvas = foot.querySelector(".foot__canvas");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BLUE = 0x0881ff;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  } catch (err) {
    return; // WebGL not available: footer still works without the 3D background
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 8;

  var group = new THREE.Group();
  scene.add(group);

  function wire(geo, color, opacity) {
    return new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: color, wireframe: true, transparent: true, opacity: opacity })
    );
  }

  var outer = wire(new THREE.IcosahedronGeometry(2, 1), BLUE, 0.8);
  var core = wire(new THREE.OctahedronGeometry(0.9, 0), 0xffffff, 0.55);
  group.add(outer, core);

  function ring(radius, tiltX, tiltY) {
    var r = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.012, 8, 160),
      new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.7 })
    );
    r.rotation.set(tiltX, tiltY, 0);
    group.add(r);
    return r;
  }
  var ring1 = ring(3.1, Math.PI / 2.4, 0);
  var ring2 = ring(3.7, Math.PI / 1.7, 0.6);

  var nodes = [];
  for (var n = 0; n < 3; n++) {
    var dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring1.add(dot);
    nodes.push(dot);
  }

  var COUNT = window.innerWidth < 700 ? 250 : 450;
  var pos = new Float32Array(COUNT * 3);
  for (var i = 0; i < COUNT; i++) {
    var rad = 4 + Math.random() * 5;
    var th = Math.random() * Math.PI * 2;
    var ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = rad * Math.sin(ph) * Math.sin(th);
    pos[i * 3 + 2] = rad * Math.cos(ph);
  }
  var pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  var points = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.6 })
  );
  scene.add(points);

  function resize() {
    var w = foot.clientWidth, h = foot.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    group.position.set(0, 0, 0);
    group.scale.setScalar(w > 900 ? 1.15 : Math.max(0.42, Math.min(0.8, w / 520)));
    if (reduce) renderer.render(scene, camera);
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(foot);
  else window.addEventListener("resize", resize);
  resize();

  var mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener("mousemove", function (e) {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  var raf = 0, t = 0;

  function frame() {
    raf = requestAnimationFrame(frame);
    t += 0.01;

    tx += (mx - tx) * 0.06;
    ty += (my - ty) * 0.06;

    group.rotation.y = t * 0.4 + tx * 0.9;
    group.rotation.x = ty * 0.6 + Math.sin(t * 0.5) * 0.15;
    core.rotation.x -= 0.012;
    core.rotation.y += 0.016;
    core.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
    ring1.rotation.z += 0.004;
    ring2.rotation.z -= 0.003;
    points.rotation.y = -t * 0.05;

    nodes.forEach(function (d, k) {
      var a = t * 1.4 + (k * Math.PI * 2) / 3;
      d.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0);
    });

    renderer.render(scene, camera);
  }

  if (reduce) {
    renderer.render(scene, camera);
  } else if (typeof IntersectionObserver !== "undefined") {
    // only animate while the footer is on screen
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { if (!raf) frame(); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.05 }).observe(foot);
  } else {
    frame();
  }
}

/* Three.js (~600 KB) is only fetched when the footer is about to scroll into
   view, so it never blocks first paint or early interaction. */
(function () {
  var foot = document.getElementById("foot");
  if (!foot) return;
  function boot() { initFooter(foot); }
  function load() {
    if (typeof THREE !== "undefined") { boot(); return; }
    var s = document.createElement("script");
    s.src = "assets/js/vendor/three.min.js";
    s.async = true;
    s.onload = boot;
    document.head.appendChild(s);
  }
  if (typeof IntersectionObserver === "undefined") { load(); return; }
  var io = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) { io.disconnect(); load(); }
  }, { rootMargin: "800px 0px" });
  io.observe(foot);
})();

/* ---------- 5) hero background: mouse + touch + auto-drift ----------
   Desktop: follows the mouse.
   Phones / tablets: follows the finger, and glides on its own when nobody
   is touching, so the hero animation never looks "removed" in mobile view. */
(function () {
  var hero = document.querySelector(".hero");
  var bg = hero && hero.querySelector(".hero__bg");
  if (!bg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var blobs = Array.prototype.slice.call(bg.querySelectorAll(".hero__blob"));
  var DEPTH = [[90, 60], [-130, -80], [160, 100]]; // px each blob travels at the screen edge
  var IDLE_MS = 2200;                              // no input for this long -> auto-drift
  var w = 1, h = 1, seeded = false, raf = 0, lastInput = 0;
  var tn = { x: 0, y: 0 }, cn = { x: 0, y: 0 };   // normalised pointer (-0.5..0.5)
  var ts = { x: 0, y: 0 }, cs = { x: 0, y: 0 };   // spotlight position in px

  function measure() {
    var r = hero.getBoundingClientRect();
    w = r.width || 1;
    h = r.height || 1;
    if (!seeded) { ts.x = cs.x = w * 0.5; ts.y = cs.y = h * 0.45; seeded = true; }
  }
  measure();
  window.addEventListener("resize", measure);

  function aim(clientX, clientY) {
    var r = hero.getBoundingClientRect();
    ts.x = clientX - r.left;
    ts.y = clientY - r.top;
    tn.x = ts.x / (r.width || 1) - 0.5;
    tn.y = ts.y / (r.height || 1) - 0.5;
    lastInput = performance.now();
  }

  // mouse / pen
  hero.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return; // touch is handled below
    aim(e.clientX, e.clientY);
  }, { passive: true });

  // touch (touchmove keeps firing while the page scrolls, pointermove does not)
  function onTouch(e) {
    var p = e.touches && e.touches[0];
    if (p) aim(p.clientX, p.clientY);
  }
  hero.addEventListener("touchstart", onTouch, { passive: true });
  hero.addEventListener("touchmove", onTouch, { passive: true });

  function tick() {
    raf = requestAnimationFrame(tick);
    var now = performance.now();

    // nobody is touching / hovering -> glide on a smooth path by itself
    if (now - lastInput > IDLE_MS) {
      ts.x = w * (0.5 + 0.34 * Math.sin(now * 0.00055));
      ts.y = h * (0.45 + 0.30 * Math.sin(now * 0.00083 + 1.3));
      tn.x = ts.x / w - 0.5;
      tn.y = ts.y / h - 0.5;
    }

    var k = w < 700 ? 1.8 : 1; // bigger blob travel on small screens
    cn.x += (tn.x - cn.x) * 0.06;
    cn.y += (tn.y - cn.y) * 0.06;
    cs.x += (ts.x - cs.x) * 0.14;
    cs.y += (ts.y - cs.y) * 0.14;

    blobs.forEach(function (b, i) {
      b.style.transform = "translate3d(" + (cn.x * DEPTH[i][0] * k).toFixed(1) + "px," + (cn.y * DEPTH[i][1] * k).toFixed(1) + "px,0)";
    });
    bg.style.setProperty("--mx", cs.x.toFixed(1) + "px");
    bg.style.setProperty("--my", cs.y.toFixed(1) + "px");
  }

  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { measure(); if (!raf) tick(); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0 }).observe(hero);
  } else {
    tick();
  }
})();

/* ---------- 6) blue circle that follows the mouse (normal pointer stays) ---------- */
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = document.createElement("div");
  c.className = "cursor";
  c.setAttribute("aria-hidden", "true");
  document.body.appendChild(c);

  var x = 0, y = 0, tx = 0, ty = 0, raf = 0, shown = false;
  var HOT = "a, button, input, select, textarea, label";

  function loop() {
    raf = requestAnimationFrame(loop);
    x += (tx - x) * (reduce ? 1 : 0.2);
    y += (ty - y) * (reduce ? 1 : 0.2);
    c.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
    if (Math.abs(tx - x) < 0.1 && Math.abs(ty - y) < 0.1) { cancelAnimationFrame(raf); raf = 0; }
  }

  window.addEventListener("mousemove", function (e) {
    tx = e.clientX;
    ty = e.clientY;
    if (!shown) { x = tx; y = ty; shown = true; c.classList.add("is-visible"); }
    if (!raf) loop();
  }, { passive: true });

  document.addEventListener("mouseover", function (e) {
    var t = e.target;
    c.classList.toggle("is-active", !!(t && t.closest && t.closest(HOT)));
  });
  document.addEventListener("mousedown", function () { c.classList.add("is-down"); });
  document.addEventListener("mouseup", function () { c.classList.remove("is-down"); });
  document.documentElement.addEventListener("mouseleave", function () { c.classList.remove("is-visible"); });
  document.documentElement.addEventListener("mouseenter", function () { if (shown) c.classList.add("is-visible"); });
})();

/* ---------- 7) "Get in touch" card: background animation ----------
   Desktop: the CSS :hover rule starts it; here we only move the dot spotlight
   with the cursor. Touch screens have no hover, so it runs while the card is
   on screen (class .is-live). */
(function () {
  var card = document.querySelector(".contact__card");
  if (!card) return;

  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (canHover) {
    card.addEventListener("mousemove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--cx", (e.clientX - r.left).toFixed(0) + "px");
      card.style.setProperty("--cy", (e.clientY - r.top).toFixed(0) + "px");
    }, { passive: true });
  } else if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(function (entries) {
      card.classList.toggle("is-live", entries[0].isIntersecting);
    }, { threshold: 0.3 }).observe(card);
  } else {
    card.classList.add("is-live");
  }
})();