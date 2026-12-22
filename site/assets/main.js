(function () {
  "use strict";

  // Header turns solid after scrolling
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header || header.classList.contains("always-solid")) return;
    header.classList.toggle("solid", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var nav = document.querySelector(".nav");
  var menuBtn = document.querySelector(".menu-btn");
  if (nav && menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Scroll reveal
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  // Lightbox
  var data = document.getElementById("lb-data");
  var lb = document.querySelector(".lb");
  if (data && lb) {
    var imgs = JSON.parse(data.getAttribute("data-images"));
    var alt = data.getAttribute("data-alt") || "";
    var idx = 0;
    var big = lb.querySelector("img");
    var ct = lb.querySelector(".ct");
    var lastFocus = null;
    function show(i) {
      idx = (i + imgs.length) % imgs.length;
      big.src = imgs[idx];
      big.alt = alt + " photo " + (idx + 1);
      ct.textContent = (idx + 1) + " / " + imgs.length;
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
      lb.querySelector(".x").focus();
    }
    function close() {
      lb.classList.remove("open");
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll("[data-lb]").forEach(function (b) {
      b.addEventListener("click", function () { open(parseInt(b.getAttribute("data-lb"), 10) || 0); });
    });
    lb.querySelector(".x").addEventListener("click", close);
    lb.querySelector(".pv").addEventListener("click", function () { show(idx - 1); });
    lb.querySelector(".nx").addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
  }

  // Inquiry form
  var form = document.getElementById("inquiry");
  if (form) {
    var status = form.querySelector(".status");
    var today = new Date().toISOString().slice(0, 10);
    var arrive = form.elements["arrive"];
    var depart = form.elements["depart"];
    if (arrive) arrive.min = today;
    if (arrive && depart) {
      arrive.addEventListener("change", function () {
        depart.min = arrive.value || today;
        if (depart.value && depart.value < arrive.value) depart.value = arrive.value;
      });
    }
    var q = new URLSearchParams(window.location.search).get("stay");
    if (q && form.elements["stay"]) {
      for (var i = 0; i < form.elements["stay"].options.length; i++) {
        if (form.elements["stay"].options[i].value === q) form.elements["stay"].selectedIndex = i;
      }
    }
    function say(kind, msg) {
      status.className = "status " + kind;
      status.textContent = msg;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.elements["company"].value) return; // honeypot
      var f = {};
      ["name", "email", "phone", "stay", "arrive", "depart", "guests", "pets", "message"].forEach(function (k) {
        f[k] = form.elements[k] ? form.elements[k].value.trim() : "";
      });
      if (f.arrive && f.depart && nightsBetween(f.arrive, f.depart) < MIN_NIGHTS) {
        say("err", "Our homes have a two-night minimum. Please pick a later check-out day.");
        return;
      }
      if (!f.name || !f.email || !/^\S+@\S+\.\S+$/.test(f.email)) {
        say("err", "Please add your name and a valid email so we can reply.");
        return;
      }
      var endpoint = window.VHS_ENDPOINT;
      if (endpoint) {
        var btn = form.querySelector("button[type=submit]");
        if (btn) btn.disabled = true;
        say("ok", "Sending…");
        f.action = "inquiry";
        fetch(endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(f) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j || !j.ok) throw new Error(j && j.error ? j.error : "bad");
            say("ok", "Thank you, " + f.name.split(" ")[0] + ". We have your request. Gabriela or Chad will reply by email, usually within a few hours.");
            form.reset();
            if (btn) btn.disabled = false;
          })
          .catch(function () {
            if (btn) btn.disabled = false;
            say("err", "That didn't send. Please try once more, or email us directly at " + (window.VHS_MAIL || []).map(function (x) { return atob(x); }).join(" or ") + ".");
          });
        return;
      }
      // Interim fallback until the form endpoint is live: open the guest's email app, addressed to us.
      var to = (window.VHS_MAIL || []).map(function (s) { return atob(s); }).join(",");
      var body = "Name: " + f.name + "\nEmail: " + f.email + "\nPhone: " + f.phone + "\nStay: " + f.stay +
        "\nArrive: " + f.arrive + "\nDepart: " + f.depart + "\nGuests: " + f.guests + "\nPets: " + f.pets + "\n\n" + f.message;
      window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent("Stay inquiry: " + f.stay) + "&body=" + encodeURIComponent(body);
      say("ok", "Your email app should open with your request ready to send. If it doesn't, please book or message us through the listing links.");
    });
  }
  // ---------- Availability (booked dates come from our own sync service, refreshed hourly) ----------
  var AVAIL_URL = (window.VHS_ENDPOINT || "https://script.google.com/macros/s/AKfycbyWxgv5m19IJfDjoXHeRwkxRW6liG9yZ8MSnsXT_yd-hH_RoXGGQwZuTjm34zhuRwqy/exec") + "?action=avail";
  var HOME_KEYS = {
    "Colee Hammock Canal Home": ["colee-hammock-canal-home"],
    "Canal-Front Gazebo Condo": ["canal-front-gazebo-condo"],
    "Both Fort Lauderdale homes (up to 11 guests)": ["colee-hammock-canal-home", "canal-front-gazebo-condo"],
    "Shadyside Suite A": ["shadyside-suite-a"],
    "Shadyside Suite B": ["shadyside-suite-b"],
    "Both Shadyside suites (up to 12 guests)": ["shadyside-suite-a", "shadyside-suite-b"]
  };
  var availPromise = null;
  function loadAvail() {
    if (availPromise) return availPromise;
    try {
      var c = JSON.parse(sessionStorage.getItem("vhsAvail") || "null");
      if (c && Date.now() - c.t < 600000) return (availPromise = Promise.resolve(c.d));
    } catch (e) {}
    availPromise = fetch(AVAIL_URL).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error("avail");
      try { sessionStorage.setItem("vhsAvail", JSON.stringify({ t: Date.now(), d: j.busy })); } catch (e) {}
      return j.busy;
    });
    return availPromise;
  }
  var EST_URL = AVAIL_URL.replace("action=avail", "action=estimate");
  function money(n) { return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function estimate(home, a, b, dogs) {
    return fetch(EST_URL + "&home=" + encodeURIComponent(home) + "&in=" + a + "&out=" + b + "&dogs=" + (dogs || 0))
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error("estimate"); return j; });
  }
  function estText(q) {
    // Colee is priced night by night, so a week can hold seven prices: past two, show the average.
    var parts = q.groups.length > 2
      ? [q.nights + " nights averaging " + money(Math.round(q.nightly / q.nights))]
      : q.groups.map(function (g) { return g.n + (g.n === 1 ? " night" : " nights") + " at " + money(g.rate) + (g.label ? " (" + g.label + ")" : ""); });
    if (q.discount) parts.push(Math.round(q.discountPct * 100) + "% off for " + (q.nights >= 28 ? "a month or more" : "a week or more") + ", minus " + money(q.discount));
    parts.push("cleaning " + money(q.cleaning));
    if (q.pet) parts.push("pet fee " + money(q.pet));
    parts.push("hotel taxes " + money(q.tax));
    return parts.join(", ");
  }
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parseYmd(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function nightBooked(ranges, s) { return ranges.some(function (r) { return r[0] <= s && s < r[1]; }); }
  function rangeFree(ranges, a, b) { return !ranges.some(function (r) { return a < r[1] && r[0] < b; }); }
  function nightsBetween(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); }
  function pretty(s) { return parseYmd(s).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); }
  var MIN_NIGHTS = 2;   // direct stays, all four homes (Chad, 12/21/2026)
  // "From" price beside each home: read from rates.json, so it never goes stale.
  var fromEls = document.querySelectorAll("[data-from]");
  if (fromEls.length) fetch("/rates.json").then(function (r) { return r.json(); }).then(function (j) {
    var now = ymd(new Date()).slice(0, 7);
    Array.prototype.forEach.call(fromEls, function (el) {
      var h = j.homes[el.getAttribute("data-from")], all = [];
      if (!h) return;
      if (h.nightly) Object.keys(h.nightly).forEach(function (m) { if (m >= now) h.nightly[m].forEach(function (n) { if (n) all.push(n); }); });
      if (!all.length) Object.keys(h.rate).forEach(function (k) { all.push(h.rate[k]); });
      if (all.length) el.querySelector("b").textContent = money(Math.min.apply(null, all));
    });
  }).catch(function () {});
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  Array.prototype.forEach.call(document.querySelectorAll(".avail[data-home]"), function (box) {
    var home = box.getAttribute("data-home"), name = box.getAttribute("data-name");
    var today = ymd(new Date()), first = new Date(), sel = { a: null, b: null }, ranges = [];
    first.setDate(1);
    var view = new Date(first);
    var bookBtn = document.querySelector("aside.book .btn-primary");
    function link() {
      var q = "/contact/?stay=" + encodeURIComponent(name);
      if (sel.a && sel.b) q += "&arrive=" + sel.a + "&depart=" + sel.b;
      return q;
    }
    function month(y, m) {
      var d = new Date(y, m, 1), html = '<div class="cal-m"><div class="cal-t">' + MONTHS[m] + " " + y + '</div><div class="cal-g">';
      ["S", "M", "T", "W", "T", "F", "S"].forEach(function (w) { html += '<span class="cal-w">' + w + "</span>"; });
      for (var i = 0; i < d.getDay(); i++) html += "<span></span>";
      while (d.getMonth() === m) {
        var s = ymd(d), cls = "cal-d", dis = false;
        if (s < today) { cls += " past"; dis = true; }
        else if (nightBooked(ranges, s)) {
          cls += " booked";
          // A booked night can still be someone's checkout day.
          dis = !(sel.a && !sel.b && s > sel.a && rangeFree(ranges, sel.a, s));
        }
        if (sel.a && !sel.b && s > sel.a && nightsBetween(sel.a, s) < MIN_NIGHTS) dis = true;
        if (sel.a && s === sel.a) cls += " sel";
        if (sel.b && s === sel.b) cls += " sel";
        if (sel.a && sel.b && s > sel.a && s < sel.b) cls += " in";
        html += '<button type="button" class="' + cls + '" data-d="' + s + '"' + (dis ? " disabled" : "") +
          ' aria-label="' + pretty(s) + (cls.indexOf("booked") > 0 ? ", booked" : "") + '">' + d.getDate() + "</button>";
        d.setDate(d.getDate() + 1);
      }
      return html + "</div></div>";
    }
    function draw() {
      var y = view.getFullYear(), m = view.getMonth(), n = new Date(y, m + 1, 1);
      var summary;
      if (sel.a && sel.b) {
        var n2 = nightsBetween(sel.a, sel.b);
        summary = "<b>" + pretty(sel.a) + " to " + pretty(sel.b) + "</b> · " + n2 + (n2 === 1 ? " night" : " nights") +
          ' · open on our calendar <a class="btn btn-primary btn-sm" href="' + link() + '">Request these dates</a>' +
          '<span class="cal-est">Working out your total&hellip;</span>';
      } else if (sel.a) {
        summary = "Check-in " + pretty(sel.a) + ". Now pick your check-out day, " + MIN_NIGHTS + " nights or more.";
      } else {
        summary = "Pick your check-in day, then your check-out day.";
      }
      box.innerHTML = '<div class="cal-nav"><button type="button" class="cal-p" aria-label="Previous month"' +
        (view <= first ? " disabled" : "") + '>&#8249;</button><button type="button" class="cal-n" aria-label="Next month">&#8250;</button></div>' +
        '<div class="cal-ms">' + month(y, m) + month(n.getFullYear(), n.getMonth()) + "</div>" +
        '<p class="cal-sum" aria-live="polite">' + summary + "</p>" +
        '<p class="cal-key"><span class="k open"></span>Open <span class="k booked"></span>Booked · Updated hourly. We confirm every request by email.</p>';
      if (bookBtn) bookBtn.setAttribute("href", link());
      if (sel.a && sel.b) {
        var want = sel.a + sel.b;
        estimate(home, sel.a, sel.b, 0).then(function (q) {
          var el = box.querySelector(".cal-est");
          if (!el || sel.a + sel.b !== want) return;
          el.innerHTML = "<b>Estimated total " + money(q.total) + "</b>: " + estText(q) +
            ". Dogs add $25 each plus tax. No booking-site service fee. Full refund if you cancel 14 days or more before check-in. We confirm the exact total by email.";
        }).catch(function () { var el = box.querySelector(".cal-est"); if (el) el.textContent = "We'll send your total by email."; });
      }
    }
    box.addEventListener("click", function (e) {
      var t = e.target;
      if (t.classList.contains("cal-p")) { view.setMonth(view.getMonth() - 1); draw(); return; }
      if (t.classList.contains("cal-n")) { view.setMonth(view.getMonth() + 1); draw(); return; }
      var s = t.getAttribute("data-d");
      if (!s || t.disabled) return;
      if (sel.a && !sel.b && s > sel.a && rangeFree(ranges, sel.a, s)) sel.b = s;
      else if (!nightBooked(ranges, s)) { sel.a = s; sel.b = null; }
      draw();
    });
    loadAvail().then(function (busy) { ranges = busy[home] || []; draw(); }).catch(function () {
      box.innerHTML = '<p class="small">The calendar didn\'t load just now. <a href="' + link() + '">Send us your dates</a> and we\'ll check for you.</p>';
    });
  });

  // Contact form: prefill dates from the calendar and say whether they look open.
  if (form) {
    var qs = new URLSearchParams(window.location.search), arr = form.elements["arrive"], dep = form.elements["depart"];
    var okDate = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ""); };
    if (arr && okDate(qs.get("arrive")) && qs.get("arrive") >= ymd(new Date())) arr.value = qs.get("arrive");
    if (dep && okDate(qs.get("depart")) && arr && qs.get("depart") > arr.value) { dep.value = qs.get("depart"); dep.min = arr.value; }
    var note = form.querySelector(".avail-note");
    var check = function () {
      if (!note) return;
      var keys = HOME_KEYS[form.elements["stay"].value], a = arr.value, b = dep.value;
      if (!keys || !okDate(a) || !okDate(b) || b <= a) { note.textContent = ""; note.className = "full avail-note"; return; }
      if (nightsBetween(a, b) < MIN_NIGHTS) { note.textContent = "Our homes have a two-night minimum. Please pick a later check-out day."; note.className = "full avail-note taken"; return; }
      loadAvail().then(function (busy) {
        var open = keys.every(function (k) { return rangeFree(busy[k] || [], a, b); });
        note.className = "full avail-note " + (open ? "open" : "taken");
        note.textContent = open ? "Good news: those dates are open on our calendar right now."
          : "Those dates overlap a booking we already have. Send them anyway if you're flexible, or try other dates.";
        if (open && keys.length === 1) {
          var dogs = parseInt((form.elements["pets"] || {}).value, 10) || 0;
          estimate(keys[0], a, b, dogs).then(function (q) {
            if (arr.value !== a || dep.value !== b) return;
            note.textContent = "Good news: those dates are open. Estimated total " + money(q.total) + " (" + estText(q) +
              "). No booking-site service fee; we confirm the exact total by email.";
          }).catch(function () {});
        }
      }).catch(function () { note.textContent = ""; });
    };
    ["stay", "arrive", "depart", "pets"].forEach(function (k) { if (form.elements[k]) form.elements[k].addEventListener("change", check); });
    check();
  }
})();
