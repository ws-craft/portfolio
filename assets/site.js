/* portfolio site. all words, pictures and links come from content/*.json,
   which the editing page (/admin) changes. */
(function () {
  "use strict";
  var main = document.getElementById("main");
  var cache = {};
  var timers = [];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* shown inside the editing page (/admin), next to the fields */
  var inPreview = window.parent !== window;
  /* pictures picked in the editing page but not saved yet */
  var draftFiles = {};
  function resolve(src) { return draftFiles[src] || src; }

  /* ---------- menu: name (home) top left, three pages, extra, imprint at the bottom ---------- */
  function buildMenu() {
    var nav = document.querySelector(".menu");
    if (!nav) return;
    nav.replaceChildren();
    var line = document.createElement("div"); line.className = "name-line";
    var home = document.createElement("a");
    home.className = "name"; home.href = "#top";
    /* the name always reloads the site from the start (not inside the editing page) */
    if (!inPreview) {
      home.href = location.pathname || "/";
      home.addEventListener("click", function (e) {
        e.preventDefault();
        if (location.hash) location.href = location.pathname || "/"; else location.reload();
      });
    }
    var title = document.createElement("span"); title.className = "site-title"; title.textContent = "name surname";
    home.appendChild(title); line.appendChild(home);
    /* shown only on the contact page: instagram one space after the name, email below */
    line.appendChild(document.createTextNode(" "));
    var ig = document.createElement("a"); ig.className = "ig"; ig.textContent = "instagram";
    line.appendChild(ig);
    var more = document.createElement("span"); more.className = "more-links";
    line.appendChild(more); nav.appendChild(line);
    var mail = document.createElement("a"); mail.className = "mail";
    nav.appendChild(mail);
    function group(cls, ids) {
      var ul = document.createElement("ul"); ul.className = cls;
      ids.forEach(function (id) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = "#" + id; a.setAttribute("data-page", id); a.textContent = id;
        li.appendChild(a); ul.appendChild(li);
      });
      nav.appendChild(ul);
    }
    group("g1", ["clients", "video", "contact"]);
    group("g2", ["extra"]);
    /* © name: bottom left on every page */
    var copy = document.createElement("div"); copy.className = "copy";
    var cp = document.createElement("span"); cp.className = "copy-name"; cp.textContent = "name surname";
    copy.appendChild(document.createTextNode("\u00a9 ")); copy.appendChild(cp);
    nav.appendChild(copy);
    /* imprint / privacy: bottom right, on the home page only */
    var legal = document.createElement("a");
    legal.className = "legal"; legal.href = "#imprint"; legal.setAttribute("data-page", "imprint");
    var lt = document.createElement("span"); lt.className = "legal-label"; lt.textContent = "imprint / privacy";
    legal.appendChild(lt);
    nav.appendChild(legal);
  }
  buildMenu();

  /* fixed look: all text black, menu places, top photo in the middle, clients on the right */
  var BASE_CSS =
    ":root{--muted:var(--fg)}" +
    ".menu{display:block}" +
    ".menu a,.menu li a,.menu .legal,.menu .copy{color:var(--fg)}" +
    ".menu .name-line{position:absolute;top:14px;left:var(--ml,14px);right:8px;white-space:nowrap}" +
    ".menu .name,.menu .name span{display:inline;margin:0}" +
    ".menu .ig,.menu .mail,.menu .more-links{display:none}" +
    ".page-contact .menu .ig,.page-contact .menu .more-links{display:inline}" +
    ".page-contact .menu .ig.off{display:none}" +
    ".page-contact .menu .mail{display:block;position:absolute;left:var(--ml,14px);white-space:nowrap;top:calc((14px + 40% - 2.9em) / 2)}" +
    ".menu ul{position:absolute;left:var(--ml,14px);right:8px;margin:0}" +
    ".menu .g1{top:calc(40% - 2.9em)}" +
    ".menu .g2{top:58%}" +
    ".menu .copy{position:absolute;left:var(--ml,14px);bottom:14px;margin:0;white-space:nowrap;text-align:left}" +
    ".menu .legal{display:none;position:fixed;right:14px;bottom:14px;margin:0;min-height:0;font-size:inherit;white-space:nowrap}" +
    ".page-top .menu .legal,.page-imprint .menu .legal{display:block}" +
    ".page-imprint .main{right:14px;padding:var(--pad) 0 calc(14px + 2.9em) 0}" +
    ".page-top .main{left:0;padding:var(--pad)}" +
    ".page-top .stage img,.page-top .stage video{object-position:center center}" +
    ".page-extra .main{left:0;padding:var(--pad)}" +
    ".page-extra .stage{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);flex:none;width:calc((100vw - 2 * var(--pad)) * var(--xwn,.5));aspect-ratio:3/2;max-height:calc(var(--vh) - 2 * var(--pad))}" +
    ".page-extra .stage img,.page-extra .stage video{object-position:center center;transition-duration:var(--xfade,var(--fade,1.4s))}" +
    "@media (max-width:699px){.page-extra .stage{width:calc((100vw - 2 * var(--pad)) * min(.92,var(--xwn,.5) * 1.6))}}" +
    ".clients-list{position:relative;z-index:1}" +
    ".center-media{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:0;width:calc((100vw - 2 * var(--pad)) * var(--cwn,.4));max-height:calc(var(--vh) - 2 * var(--pad));pointer-events:none}" +
    ".center-media img,.center-media video{display:block;width:100%;height:auto;max-height:calc(var(--vh) - 2 * var(--pad));object-fit:contain}" +
    "@media (max-width:699px){.center-media{width:calc((100vw - 2 * var(--pad)) * min(.92,var(--cwn,.4) * 1.6))}}" +
    ".page-contact .main{left:0}" +
    ".fullbg{position:fixed;inset:0;z-index:0;pointer-events:none}" +
    ".fullbg img,.fullbg video{width:100%;height:100%;object-fit:cover;display:block}" +
    ".legal-text{display:flex;flex-direction:column;max-width:none}" +
    ".legal-inner{max-width:38em;white-space:pre-line}" +
    ".clients-list{height:100%;display:flex;align-items:center;justify-content:flex-end;text-align:right}" +
    ".clients-list ul{list-style:none}" +
    ".clients-list .sec+.sec{margin-top:1.6em}" +
    ".clients-list .head{margin-bottom:.3em}" +
    ".clients-list li{min-height:1.6em}" +
    "a[x-apple-data-detectors],.legal-text a{color:inherit !important;text-decoration:none !important;font:inherit !important}" +
    "a,a:hover,a:focus{text-decoration:none}";
  var fd = document.createElement("meta");
  fd.name = "format-detection"; fd.content = "telephone=no, date=no, email=no, address=no";
  document.head.appendChild(fd);
  var base = document.createElement("style");
  base.id = "base-look"; base.textContent = BASE_CSS;
  document.head.appendChild(base);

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
      m.preload = "metadata"; m.src = resolve(src);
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
      m.src = resolve(src);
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
  function shuffle(list) {
    var a = list.slice();
    for (var k = a.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)); var tmp = a[k]; a[k] = a[r]; a[r] = tmp; }
    return a;
  }
  function slideshow(name, settings) {
    return load(name).then(function (d) {
      var imgs = (d.images || []).filter(function (x) { return x && x.image; });
      if (settings.random) imgs = shuffle(imgs);
      var wrap = el("div", "show");
      if (!imgs.length) return wrap;
      var st = stage(imgs.map(function (x) { return x.image; }), "photo");
      wrap.appendChild(st.box);
      var i = 0;
      function go(k) {
        i = (k + imgs.length) % imgs.length; st.show(i);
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
          n.preload = "none"; n.dataset.src = resolve(v.file);
          if (v.poster) n.poster = resolve(v.poster);
        } else {
          n = media(v.file || v.poster || "", "");
        }
        st.appendChild(n);
        return n;
      });
      var hint = el("button", "sound", "tap for sound");
      box.appendChild(hint);
      var nav = el("div", "vnav");
      /* only < and > under the film: no title, no number */
      var prev = el("button", "", "<"), next = el("button", "", ">");
      prev.setAttribute("aria-label", "previous film"); next.setAttribute("aria-label", "next film");
      nav.appendChild(prev); nav.appendChild(next);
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

  function clients() {
    return load("clients").then(function (d) {
      var wrap = el("div", "clients-list");
      var box = el("div", "text");
      var secs = [["published", d.published], ["artist", d.artist]];
      /* older content without sections: show its names under published */
      if (!(d.published || []).length && !(d.artist || []).length && (d.clients || []).length) secs = [["published", d.clients]];
      secs.forEach(function (sec) {
        var list = (sec[1] || []).filter(function (c) { return c && c.name; });
        if (!list.length) return;
        var part = el("div", "sec");
        part.appendChild(el("div", "head", sec[0]));
        var ul = el("ul");
        list.forEach(function (c) {
          var li = el("li"), a = el("a", "", c.name);
          link(a, c.url);
          li.appendChild(a); ul.appendChild(li);
        });
        part.appendChild(ul); box.appendChild(part);
      });
      wrap.appendChild(box);
      /* one picture, motion or film in the middle of the screen */
      var out = el("div");
      if (d.media) {
        var mid = el("div", "center-media");
        var cw = Number(d.media_size);
        if (cw >= 10 && cw <= 100) mid.style.setProperty("--cwn", String(cw / 100));
        mid.appendChild(media(d.media, ""));
        out.appendChild(mid);
      }
      out.appendChild(wrap);
      out.style.height = "100%";
      return out;
    });
  }

  /* contact: email and instagram show in the menu column, the page itself stays empty */
  function contactInfo(d) {
    var lines = d.lines || [];
    var email = (d.email || "").trim(), insta = (d.instagram || "").trim();
    lines.forEach(function (l) {
      var u = (l && l.url) || "";
      if (!email && /^mailto:/i.test(u)) email = u.replace(/^mailto:/i, "");
      if (!insta && /instagram\.com/i.test(u)) insta = u;
    });
    var mail = document.querySelector(".menu .mail"), ig = document.querySelector(".menu .ig");
    if (mail) { mail.textContent = email; if (email) mail.href = "mailto:" + email; else mail.removeAttribute("href"); }
    if (ig) { ig.textContent = (d.instagram_label || "instagram"); link(ig, insta); ig.style.display = insta ? "" : "none"; ig.classList.toggle("off", !insta); }
    /* more links after instagram, one space apart */
    var more = document.querySelector(".menu .more-links");
    if (more) {
      more.replaceChildren();
      (d.links || []).forEach(function (l) {
        if (!l || !l.label) return;
        more.appendChild(document.createTextNode(" "));
        var a = document.createElement("a"); a.textContent = l.label; link(a, l.url);
        more.appendChild(a);
      });
    }
  }
  function contact() {
    return load("contact").then(function (d) {
      contactInfo(d);
      var box = el("div", "contact-empty");
      /* optional motion graphic over the whole screen, no margins, behind the text */
      if (d.motion) { var bg = el("div", "fullbg"); bg.appendChild(media(d.motion, "")); box.appendChild(bg); }
      return box;
    });
  }

  function imprint() {
    return load("legal").then(function (d) {
      var box = el("div", "legal-text");
      box.appendChild(el("div", "legal-inner", d.text || ""));
      return box;
    });
  }

  /* ---------- router ---------- */
  var pages = ["top", "video", "clients", "contact", "extra", "imprint"];
  function route() {
    var id = (location.hash || "#top").slice(1);
    if (pages.indexOf(id) < 0) id = "top";
    clearTimers();
    document.body.className = document.body.className.replace(/\bpage-\S+/g, "").trim();
    document.body.classList.add("page-" + id);
    document.querySelectorAll(".menu [data-page]").forEach(function (a) {
      if (a.getAttribute("data-page") === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    load("settings").then(function (s) {
      var ts = { interval: s.interval, random: s.top_random === true };
      var xs = { interval: Number(s.extra_interval) || s.interval, random: s.extra_random === true };
      var job = id === "top" ? slideshow("top", ts) : id === "extra" ? slideshow("extra", xs)
        : id === "video" ? video() : id === "clients" ? clients() : id === "contact" ? contact() : imprint();
      return job.then(function (node) {
        var page = el("div", "page"); page.appendChild(node);
        main.replaceChildren(page);
        var label = (s.menu && s.menu[id]) || id;
        /* the name top left can differ per page */
        var pn = (s.page_names || {})[id];
        var shown = String(pn || s.site_title || "").trim();
        if (shown) document.querySelectorAll(".site-title").forEach(function (x) { x.textContent = shown; });
        document.title = (id === "top" ? "" : label + " — ") + (s.site_title || "");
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
    menu: ".menu ul, .menu .legal, .menu .copy",
    menu3: ".menu .g1",
    clients: ".clients-list",
    contact: ".menu .ig, .menu .mail, .menu .more-links",
    imprint: ".legal-text"
  };
  function px(v) { var n = Number(v); return n > 0 && n < 200 ? n : 0; }
  function gap(v) { if (v === "" || v == null) return null; var n = Number(v); return isFinite(n) && n > -5 && n < 50 ? n : null; }
  function applyType(t) {
    if (!t || typeof t !== "object") t = {};
    var css = "", phone = "";
    /* your own font file, uploaded in the editing page */
    var own = String(t.custom_font || "").trim();
    if (own && !/["'()\\<>]/.test(own)) {
      css += '@font-face{font-family:"Own Font";src:url("' + resolve(own) + '");font-display:swap}';
      FONTS.custom = '"Own Font", ' + FONTS.avant;
    } else delete FONTS.custom;
    if (FONTS[t.font]) css += "body{font-family:" + FONTS[t.font] + "}";
    if (gap(t.spacing) !== null) css += "body{letter-spacing:" + gap(t.spacing) + "px}";
    if (px(t.size)) { css += ":root{--fs:" + px(t.size) + "px}"; phone += ":root{--fs:" + Math.round(px(t.size) * 0.9 * 10) / 10 + "px}"; }
    Object.keys(PARTS).forEach(function (k) {
      var p = t[k] || {}, sel = PARTS[k], rule = "";
      if (FONTS[p.font]) rule += "font-family:" + FONTS[p.font] + ";";
      if (gap(p.spacing) !== null) rule += "letter-spacing:" + gap(p.spacing) + "px;";
      var size = px(p.size);
      if (size) { rule += "font-size:" + size + "px;"; phone += sel + "{font-size:" + Math.round(size * 0.9 * 10) / 10 + "px}"; }
      if (rule) css += sel + "{" + rule + "}";
    });
    /* space between lines (times the letter height) */
    var cl = Number((t.clients || {}).line), il = Number((t.imprint || {}).line);
    if (cl > 0.5 && cl < 5) css += ".clients-list li{min-height:0;line-height:" + cl + "}.clients-list .head{line-height:" + cl + "}";
    if (il > 0.5 && il < 5) css += ".legal-inner{line-height:" + il + "}";
    /* one colour for all text */
    var col = String(t.color || "").trim();
    if (/^#[0-9a-f]{3,8}$/i.test(col)) css += ":root{--fg:" + col + "}body,.menu a,.menu .copy,.menu .legal{color:" + col + "}";
    /* clients / video / contact: 0.2px tighter than the menu, unless set */
    if (gap((t.menu3 || {}).spacing) === null) {
      var ms = gap((t.menu || {}).spacing); if (ms === null) ms = gap(t.spacing);
      css += ".menu .g1{letter-spacing:" + (ms === null ? "calc(.04em - .2px)" : (Math.round((ms - 0.2) * 100) / 100) + "px") + "}";
    }
    /* imprint text: left / centre / right, top / middle / bottom */
    var im = t.imprint || {};
    /* default: right aligned, bottom right, one empty line above imprint / privacy */
    if (!im.align) im = Object.assign({}, im, { align: "right" });
    if (!im.position) im = Object.assign({}, im, { position: "bottom" });
    var H = { left: ["left", "0 auto 0 0"], center: ["center", "0 auto"], right: ["right", "0 0 0 auto"] };
    if (H[im.align]) css += ".legal-inner{text-align:" + H[im.align][0] + ";margin-left:" + (im.align === "left" ? "0" : "auto") + ";margin-right:" + (im.align === "right" ? "0" : "auto") + "}";
    if (im.position === "middle") css += ".legal-inner{margin-top:auto;margin-bottom:auto}";
    if (im.position === "bottom") css += ".legal-inner{margin-top:auto}";
    var ml = Number(t.menu_left);
    if (isFinite(ml) && ml >= 0 && ml <= 200 && t.menu_left !== "" && t.menu_left != null) css += ":root{--ml:" + ml + "px}";
    if (phone) css += "@media (max-width:699px){" + phone + "}";
    var tag = document.getElementById("type-look");
    if (!tag) { tag = document.createElement("style"); tag.id = "type-look"; document.head.appendChild(tag); }
    tag.textContent = css;
  }

  /* ---------- where each page's picture sits: left / centre / right, top / middle / bottom, nudge ---------- */
  function applyLayout(L) {
    if (!L || typeof L !== "object") L = {};
    var css = "";
    function n(v) { var k = Number(v); return isFinite(k) && Math.abs(k) <= 2000 ? k : 0; }
    function one(p, dh, dv) {
      p = p || {};
      var h = { left: 1, center: 1, right: 1 }[p.h] ? p.h : (dh || "center");
      var v = { top: 1, middle: 1, bottom: 1 }[p.v] ? p.v : (dv || "middle");
      var z = Number(p.size); z = z >= 5 && z <= 100 ? z : 0;
      return { h: h, v: v, x: n(p.x), y: n(p.y), size: z, set: !!(p.h || p.v || n(p.x) || n(p.y)) };
    }
    /* a picture placed on the screen itself (extra, clients) */
    function fixed(sel, p) {
      if (!p.set) return;
      var left = p.h === "left" ? "var(--pad)" : p.h === "right" ? "auto" : "50%";
      var right = p.h === "right" ? "var(--pad)" : "auto";
      var top = p.v === "top" ? "var(--pad)" : p.v === "bottom" ? "auto" : "50%";
      var bottom = p.v === "bottom" ? "var(--pad)" : "auto";
      var tx = p.h === "center" ? "-50%" : "0px", ty = p.v === "middle" ? "-50%" : "0px";
      css += sel + "{left:" + left + ";right:" + right + ";top:" + top + ";bottom:" + bottom +
        ";transform:translate(calc(" + tx + " + " + p.x + "px),calc(" + ty + " + " + p.y + "px))}";
    }
    /* a picture that fills its area (top) */
    function inside(sel, p) {
      if (!p.set) return;
      var H = { left: "0%", center: "50%", right: "100%" }, V = { top: "0%", middle: "50%", bottom: "100%" };
      css += sel + "{object-position:calc(" + H[p.h] + " + " + p.x + "px) calc(" + V[p.v] + " + " + p.y + "px)}";
    }
    var J = { left: "flex-start", center: "center", right: "flex-end" }, K = { top: "flex-start", middle: "center", bottom: "flex-end" };
    var tp = one(L.top);
    inside(".page-top .stage img,.page-top .stage video", tp);
    /* top: size as % of the area, placed like the picture inside it */
    if (tp.size && tp.size < 100) {
      css += ".page-top .show{align-items:" + J[tp.h] + ";justify-content:" + K[tp.v] + "}" +
        ".page-top .stage{flex:none;width:" + tp.size + "%;height:" + tp.size + "%;transform:translate(" + tp.x + "px," + tp.y + "px)}" +
        ".page-top .stage img,.page-top .stage video{object-position:" + ({ left: "0%", center: "50%", right: "100%" })[tp.h] + " " + ({ top: "0%", middle: "50%", bottom: "100%" })[tp.v] + "}";
    }
    var xp = one(L.extra);
    fixed(".page-extra .stage", xp);
    var cp = one(L.clients);
    fixed(".center-media", cp);
    if (cp.size) css += ".center-media{--cwn:" + cp.size / 100 + " !important}";
    /* contact: the motion fills the screen unless a size is set */
    var op = one(L.contact);
    if (op.size) {
      css += ".fullbg{inset:auto;width:calc(100vw * " + op.size / 100 + ");height:auto;max-height:var(--vh)}" +
        ".fullbg img,.fullbg video{height:auto;max-height:var(--vh);object-fit:contain}";
      op.set = true; fixed(".fullbg", op);
    }
    var vp = one(L.video, "left", "top");
    if (vp.size) {
      var f = vp.size / 100;
      css += ".page-video .vbox{width:calc(min(100%, calc((var(--vh) - 2 * var(--pad) - 60px) * 16 / 9)) * " + f + ")}" +
        ".page-video .vnav{max-width:calc(min(100%, calc((var(--vh) - 2 * var(--pad) - 60px) * 16 / 9)) * " + f + ")}" +
        "@media (max-width:699px){.page-video .vbox{width:calc(100% * " + f + ")}.page-video .vnav{max-width:calc(100% * " + f + ")}}";
    }
    if (vp.set) {
      css += ".page-video .page>div{height:100%;display:flex;flex-direction:column;align-items:" + J[vp.h] + ";justify-content:" + K[vp.v] +
        ";transform:translate(" + vp.x + "px," + vp.y + "px)}.page-video .vnav{width:100%" +
        (vp.size ? "" : ";max-width:min(100%, calc((var(--vh) - 2 * var(--pad) - 60px) * 16 / 9))") + "}";
    }
    var tag = document.getElementById("layout-look");
    if (!tag) { tag = document.createElement("style"); tag.id = "layout-look"; document.head.appendChild(tag); }
    tag.textContent = css;
  }

  function applySettings() {
    return load("settings").then(function (s) {
      applyType(s.type);
      applyLayout(s.layout);
      document.body.classList.toggle("lowercase", s.lowercase !== false);
      if (s.fade) document.documentElement.style.setProperty("--fade", s.fade + "s");
      var root = document.documentElement.style;
      var xw = Number(((s.layout || {}).extra || {}).size || s.extra_size);
      if (xw >= 5 && xw <= 100) root.setProperty("--xwn", String(xw / 100)); else root.removeProperty("--xwn");
      var xf = Number(s.extra_fade);
      if (xf > 0 && xf <= 10) root.setProperty("--xfade", xf + "s"); else root.removeProperty("--xfade");
      var here = (location.hash || "#top").slice(1);
      var nm = String((s.page_names || {})[here] || s.site_title || "").trim();
      if (nm) document.querySelectorAll(".site-title").forEach(function (x) { x.textContent = nm; });
      var cn = String(s.copyright || s.site_title || "").trim();
      if (cn) document.querySelectorAll(".copy-name").forEach(function (x) { x.textContent = cn; });
      var lab = document.querySelector(".legal-label");
      if (lab && s.menu && s.menu.imprint) lab.textContent = s.menu.imprint;
      /* links under extra (e.g. instagram) */
      var ml = document.querySelector(".menu .g2");
      if (ml) {
        ml.querySelectorAll(".menu-link").forEach(function (x) { x.remove(); });
        (s.menu_links || []).forEach(function (l) {
          if (!l || !l.label) return;
          var li = document.createElement("li"); li.className = "menu-link";
          var a = document.createElement("a"); a.textContent = l.label; link(a, l.url);
          li.appendChild(a); ml.appendChild(li);
        });
      }
      if (s.menu) document.querySelectorAll(".menu ul [data-page]").forEach(function (a) {
        var v = s.menu[a.getAttribute("data-page")]; if (v) a.textContent = v;
      });
      if (s.description) { var m = document.querySelector('meta[name="description"]'); if (m) m.content = s.description; }
    }).catch(function () {});
  }

  /* ---------- live preview in the editing page ---------- */
  function applyDraft(msg) {
    (msg.assets || []).forEach(function (a) {
      if (!a || !a.path) return;
      var url = a.url;
      try { if (a.file) url = URL.createObjectURL(a.file); } catch (e) {}
      if (url) draftFiles["/" + a.path.replace(/^\//, "")] = url;
    });
    (msg.files || []).forEach(function (f) {
      var m = /^content\/([\w-]+)\.json$/.exec((f && f.path || "").replace(/^\//, ""));
      if (!m || f.content == null) return;
      try { var data = JSON.parse(f.content); cache[m[1]] = Promise.resolve(data); } catch (e) {}
    });
    applySettings().then(route);
  }
  if (inPreview && window.MessageChannel) {
    document.body.classList.add("in-preview");
    var pv = document.createElement("style");
    pv.textContent = ".in-preview .page{animation:none}";
    document.head.appendChild(pv);
    var channel = new MessageChannel();
    channel.port1.onmessage = function (e) {
      var msg = e.data || {};
      if (msg.type === "sveltia-cms:ping") channel.port1.postMessage({ type: "sveltia-cms:pong" });
      else if (msg.type === "sveltia-cms:entry") applyDraft(msg);
    };
    var target = "*";
    try { target = new URL(location.href).origin; } catch (e) {}
    window.parent.postMessage({ type: "sveltia-cms:ready", version: 1 }, target, [channel.port2]);
  }

  applySettings();
  load("contact").then(contactInfo).catch(function () {});
  window.addEventListener("hashchange", route);
  route();
})();
