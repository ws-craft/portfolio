/* portfolio site. all words, pictures and links come from content/*.json,
   which the editing page (/admin) changes. */
(function () {
  "use strict";
  var main = document.getElementById("main");
  var cache = {};
  var timers = [];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch("content/" + name + ".json", { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error(name);
        return r.json();
      });
    }
    return cache[name];
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  /* turn an element into a link when a url is given (new tab for other sites) */
  function link(a, url) {
    url = (url || "").trim();
    if (url) {
      a.href = url;
      if (/^https?:/i.test(url)) { a.target = "_blank"; a.rel = "noopener"; } else { a.removeAttribute("target"); a.removeAttribute("rel"); }
    } else { a.removeAttribute("href"); a.removeAttribute("target"); a.removeAttribute("rel"); }
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function isVideoFile(src) { return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src || ""); }
  function media(src, alt) {
    var m;
    if (isVideoFile(src)) {
      m = document.createElement("video");
      m.muted = true; m.loop = true; m.playsInline = true; m.autoplay = !reduce;
      m.setAttribute("muted", ""); m.setAttribute("playsinline", "");
      m.preload = "metadata"; m.src = src;
    } else {
      m = document.createElement("img");
      m.alt = alt || "";
      /* if a picture can't be found, say which one, so it's easy to fix */
      m.addEventListener("error", function () {
        var box = m.parentNode;
        if (box && !box.querySelector(".missing")) {
          var note = el("div", "missing", "missing picture: " + src);
          box.appendChild(note);
        }
      });
      m.src = src;
    }
    return m;
  }
  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  function every(sec, fn) { if (!reduce) timers.push(setInterval(fn, Math.max(1, sec) * 1000)); }

  /* a stage of stacked pictures that fade; returns show(i) */
  function stage(items, alt) {
    var box = el("div", "stage");
    var nodes = items.map(function (src) { var m = media(src, alt); box.appendChild(m); return m; });
    function show(i) {
      nodes.forEach(function (n, k) {
        n.classList.toggle("on", k === i);
        n.style.opacity = k === i ? "1" : "0";
        if (n.tagName === "VIDEO") { if (k === i && !reduce) n.play().catch(function () {}); else n.pause(); }
      });
    }
    return { box: box, show: show };
  }

  /* ---------- pages ---------- */
  function slideshow(name, settings) {
    return load(name).then(function (d) {
      var imgs = (d.images || []).filter(function (x) { return x && x.image; });
      var wrap = el("div", "show");
      if (!imgs.length) return wrap;
      var st = stage(imgs.map(function (x) { return x.image; }), "photo");
      var cap = el("div", "caption"), c1 = el("a", "cap"), c2 = el("span", "count");
      cap.appendChild(c1); cap.appendChild(c2);
      wrap.appendChild(st.box); wrap.appendChild(cap);
      var i = 0;
      function go(k) {
        i = (k + imgs.length) % imgs.length; st.show(i);
        c1.textContent = imgs[i].caption || ""; c2.textContent = pad2(i + 1) + " / " + pad2(imgs.length);
        link(c1, imgs[i].link);
      }
      go(0);
      if (imgs.length > 1) every(Number(settings.interval) || 4, function () { go(i + 1); });
      st.box.addEventListener("click", function () { go(i + 1); });
      return wrap;
    });
  }

  function embedUrl(url) {
    var m = (url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{6,})/);
    if (m) return "https://www.youtube-nocookie.com/embed/" + m[1] + "?autoplay=1&rel=0&playsinline=1";
    m = (url || "").match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return "https://player.vimeo.com/video/" + m[1] + "?autoplay=1&dnt=1";
    return "";
  }

  function video() {
    return load("videos").then(function (d) {
      var vids = (d.videos || []).map(function (v) { if (v && !v.file && v.preview) v.file = v.preview; return v; })
        .filter(function (v) { return v && (v.file || v.poster || v.url); });
      var wrap = el("div");
      if (!vids.length) return wrap;
      var box = el("div", "vbox");
      var st = el("div", "stage");
      box.appendChild(st);
      /* one element per film; a film file loads only when it is shown */
      var nodes = vids.map(function (v) {
        var n;
        if (v.file && isVideoFile(v.file)) {
          n = document.createElement("video");
          n.muted = true; n.loop = true; n.playsInline = true;
          n.setAttribute("muted", ""); n.setAttribute("playsinline", "");
          n.preload = "none"; n.dataset.src = v.file;
          if (v.poster) n.poster = v.poster;
        } else {
          n = media(v.file || v.poster || "", "");
        }
        st.appendChild(n);
        return n;
      });
      var hint = el("button", "sound", "tap for sound");
      box.appendChild(hint);
      var nav = el("div", "vnav");
      var prev = el("button", "", "<"), next = el("button", "", ">"), info = el("div", "info");
      prev.setAttribute("aria-label", "previous film"); next.setAttribute("aria-label", "next film");
      var t = el("a", "title"), n = el("span", "muted");
      info.appendChild(t); info.appendChild(document.createTextNode(" ")); info.appendChild(n);
      nav.appendChild(prev); nav.appendChild(info); nav.appendChild(next);
      wrap.appendChild(box); wrap.appendChild(nav);
      var i = 0;
      function reset() { box.querySelectorAll("iframe,.consent").forEach(function (x) { x.remove(); }); }
      function go(k) {
        reset(); i = (k + vids.length) % vids.length;
        nodes.forEach(function (node, j) {
          node.classList.toggle("on", j === i);
          node.style.opacity = j === i ? "1" : "0";
          if (node.tagName !== "VIDEO") return;
          if (j === i) {
            if (!node.src) { node.src = node.dataset.src; node.preload = "auto"; }
            node.muted = true; node.controls = false;
            if (!reduce) node.play().catch(function () {});
          } else { node.pause(); }
        });
        var cur = nodes[i];
        hint.hidden = !(cur.tagName === "VIDEO" || embedUrl(vids[i].url));
        hint.textContent = cur.tagName === "VIDEO" ? "tap for sound" : "play";
        t.textContent = vids[i].title || ""; link(t, vids[i].link); n.textContent = pad2(i + 1) + " / " + pad2(vids.length);
      }
      function openFilm() {
        var cur = nodes[i];
        if (cur.tagName === "VIDEO") {
          /* the film plays with sound; phones open it full screen */
          cur.muted = false; cur.controls = true; cur.loop = false;
          cur.play().catch(function () {});
          if (window.matchMedia("(max-width: 699px)").matches) {
            if (cur.webkitEnterFullscreen) { try { cur.webkitEnterFullscreen(); } catch (e) {} }
            else if (cur.requestFullscreen) cur.requestFullscreen().catch(function () {});
          }
          hint.hidden = true;
          return;
        }
        /* no file of its own: fall back to youtube / vimeo after consent */
        var src = embedUrl(vids[i].url);
        if (!src) return;
        reset();
        var c = el("div", "consent");
        c.appendChild(el("div", "", d.consent_text || "playing this film loads it from youtube. your ip address will be sent to google."));
        var row = el("div", "row"), yes = el("button", "yes", "play"), no = el("button", "", "cancel");
        yes.addEventListener("click", function () {
          reset();
          var f = document.createElement("iframe");
          f.src = src; f.allow = "autoplay; fullscreen; picture-in-picture"; f.allowFullscreen = true;
          f.title = vids[i].title || "film";
          box.appendChild(f);
        });
        no.addEventListener("click", reset);
        row.appendChild(yes); row.appendChild(no); c.appendChild(row); box.appendChild(c);
      }
      hint.addEventListener("click", openFilm);
      st.addEventListener("click", function () { if (!nodes[i].controls) openFilm(); });
      prev.addEventListener("click", function () { go(i - 1); });
      next.addEventListener("click", function () { go(i + 1); });
      go(0);
      return wrap;
    });
  }

  function clients(settings) {
    return load("clients").then(function (d) {
      var list = d.clients || [];
      var wrap = el("div", "split clients");
      var text = el("ul", "text");
      var withImg = list.filter(function (c) { return c.image; });
      var st = stage(withImg.map(function (c) { return c.image; }), "work");
      var links = [];
      var cur = 0, pinned = false;
      function show(k) {
        cur = k; st.show(k);
        links.forEach(function (a, j) { a.classList.toggle("on", a._img === k); });
      }
      list.forEach(function (c) {
        var li = el("li");
        var a = el(c.url ? "a" : "span", "", c.name || "");
        if (c.url) { a.href = c.url; a.target = "_blank"; a.rel = "noopener"; }
        a._img = c.image ? withImg.indexOf(c) : -1;
        var pin = function () { if (a._img >= 0) { pinned = true; show(a._img); } };
        a.addEventListener("mouseenter", pin); a.addEventListener("focus", pin);
        li.appendChild(a);
        if (c.kind) li.appendChild(el("span", "kind", c.kind));
        text.appendChild(li); links.push(a);
      });
      wrap.appendChild(text); wrap.appendChild(st.box);
      if (withImg.length) {
        show(0);
        every(Number(settings.interval) || 4, function () { if (!pinned) show((cur + 1) % withImg.length); });
      }
      return wrap;
    });
  }

  function contact() {
    return load("contact").then(function (d) {
      var wrap = el("div", "split contact");
      var text = el("div", "text");
      (d.lines || []).forEach(function (l) {
        var item = el("div", "item");
        if (l.label) item.appendChild(el("span", "label", l.label));
        var v = el(l.url ? "a" : "span", "", l.text || "");
        if (l.url) { v.href = l.url; if (!/^mailto:|^tel:/.test(l.url)) { v.target = "_blank"; v.rel = "noopener"; } }
        item.appendChild(v); text.appendChild(item);
      });
      wrap.appendChild(text);
      if (d.image) { var st = stage([d.image], "photo"); st.show(0); wrap.appendChild(st.box); }
      return wrap;
    });
  }

  function imprint() {
    return load("legal").then(function (d) { return el("div", "legal-text", d.text || ""); });
  }

  /* ---------- router ---------- */
  var pages = ["top", "video", "clients", "contact", "extra", "imprint"];
  function route() {
    var id = (location.hash || "#top").slice(1);
    if (pages.indexOf(id) < 0) id = "top";
    clearTimers();
    document.querySelectorAll(".menu [data-page]").forEach(function (a) {
      if (a.getAttribute("data-page") === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    load("settings").then(function (s) {
      var job = id === "top" ? slideshow("top", s) : id === "extra" ? slideshow("extra", s)
        : id === "video" ? video() : id === "clients" ? clients(s) : id === "contact" ? contact() : imprint();
      return job.then(function (node) {
        var page = el("div", "page"); page.appendChild(node);
        main.replaceChildren(page);
        var label = (s.menu && s.menu[id]) || id;
        document.title = (id === "top" ? "" : label + " — ") + (s.site_title || "") + (s.subtitle ? " — " + s.subtitle : "");
      });
    }).catch(function () { main.replaceChildren(el("p", "muted", "this page could not be loaded.")); });
  }

  /* ---------- text look (font, size, position) from settings.type ---------- */
  var FONTS = {
    avant: '"ITC Avant Garde Gothic Pro", "itc-avant-garde-gothic-pro", "Avant Garde", "TeX Gyre Adventor", "Portfolio Sans", "Century Gothic", sans-serif',
    helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    futura: 'Futura, "Century Gothic", "Portfolio Sans", sans-serif',
    times: '"Times New Roman", Times, serif',
    georgia: 'Georgia, "Times New Roman", serif',
    courier: '"Courier New", Courier, monospace'
  };
  var PARTS = {
    name: ".menu .name",
    menu: ".menu ul, .menu .legal",
    caption: ".caption, .vnav .info",
    clients: ".clients .text",
    contact: ".contact .text",
    imprint: ".legal-text"
  };
  var FLEX = { top: "flex-start", middle: "center", bottom: "flex-end" };
  function px(v) { var n = Number(v); return n > 0 && n < 200 ? n : 0; }
  function applyType(t) {
    if (!t || typeof t !== "object") t = {};
    var css = ".caption .cap{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.caption a[href]:hover,.vnav a[href]:hover{color:var(--fg)}", phone = "";
    if (FONTS[t.font]) css += "body{font-family:" + FONTS[t.font] + "}";
    Object.keys(PARTS).forEach(function (k) {
      var p = t[k] || {}, sel = PARTS[k], rule = "";
      if (FONTS[p.font]) rule += "font-family:" + FONTS[p.font] + ";";
      var size = px(p.size);
      if (size) { rule += "font-size:" + size + "px;"; phone += sel + "{font-size:" + Math.round(size * 0.9 * 10) / 10 + "px}"; }
      if (rule) css += sel + "{" + rule + "}";
    });
    var m = t.menu || {};
    if (m.position === "middle") css += ".menu ul{margin-top:auto;margin-bottom:auto}.menu .legal{margin-top:0}";
    if (m.position === "bottom") css += ".menu ul{margin-top:auto}.menu .legal{margin-top:24px}";
    var c = t.caption || {};
    if (c.align === "center") css += ".caption{justify-content:center}.vnav .info{text-align:center}";
    if (c.align === "right") css += ".caption{flex-direction:row-reverse}.vnav .info{text-align:right}";
    if (c.align === "left") css += ".vnav .info{text-align:left}";
    ["clients", "contact"].forEach(function (k) {
      var pos = (t[k] || {}).position;
      if (FLEX[pos]) css += "." + k + " .text{display:flex;flex-direction:column;justify-content:" + FLEX[pos] + "}";
    });
    if (phone) css += "@media (max-width:699px){" + phone + "}";
    var tag = document.getElementById("type-look");
    if (!tag) { tag = document.createElement("style"); tag.id = "type-look"; document.head.appendChild(tag); }
    tag.textContent = css;
  }

  load("settings").then(function (s) {
    applyType(s.type);
    document.body.classList.toggle("lowercase", s.lowercase !== false);
    if (s.fade) document.documentElement.style.setProperty("--fade", s.fade + "s");
    var t = document.querySelector(".site-title"), sub = document.querySelector(".subtitle");
    if (t && s.site_title) t.textContent = s.site_title;
    if (sub) sub.textContent = s.subtitle || "";
    if (s.menu) document.querySelectorAll(".menu [data-page]").forEach(function (a) {
      var v = s.menu[a.getAttribute("data-page")]; if (v) a.textContent = v;
    });
    if (s.description) { var m = document.querySelector('meta[name="description"]'); if (m) m.content = s.description; }
  }).catch(function () {});
  window.addEventListener("hashchange", route);
  route();
})();
