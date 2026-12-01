/* Mesure d'audience Google Analytics avec accord du visiteur (petite barre discrète, conforme CNIL).
   Usage : <script src="/consent-ga.js" data-ga="G-XXXXXXX" data-lang="fr" data-privacy="/confidentialite.html" defer></script>
   - Rien n'est chargé chez Google tant que le visiteur n'a pas cliqué « Accepter ».
   - Choix mémorisé : accord 13 mois, refus 6 mois (recommandations CNIL), puis la barre réapparaît.
   - Tout élément [data-cookie-settings] (ex. lien « Cookies » du pied de page) rouvre la barre.
   - Après accord : pages vues + événements affiliate_click (liens rel="sponsored") et cta_click ([data-ga]). */
(function () {
  var s = document.currentScript;
  if (!s) return;
  var ID = s.getAttribute("data-ga"), EN = s.getAttribute("data-lang") === "en", PRIV = s.getAttribute("data-privacy") || "";
  if (!ID) return;
  var KEY = "ga-consent", MONTH = 30 * 864e5;
  var T = EN
    ? { msg: "We'd like to measure our audience with Google Analytics (cookies).", more: "Learn more", no: "Decline", yes: "Accept" }
    : { msg: "Nous aimerions mesurer l'audience avec Google Analytics (cookies).", more: "En savoir plus", no: "Refuser", yes: "Accepter" };

  function read() {
    try { var c = JSON.parse(localStorage.getItem(KEY) || "null"); if (!c) return null;
      if (Date.now() - c.t > (c.v === "granted" ? 13 : 6) * MONTH) return null; return c.v; } catch (e) { return null; }
  }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify({ v: v, t: Date.now() })); } catch (e) {} }

  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date());
    // Adresse envoyée à Google : sans le # ni les paramètres (sauf utm_*), pour ne jamais transmettre
    // une recherche ou une question tapée par le visiteur (ex. /?q=… sur My Pharma IA).
    var clean = function (u) {
      try { var x = new URL(u, location.href), q = new URLSearchParams();
        x.searchParams.forEach(function (v, k) { if (/^utm_/.test(k)) q.append(k, v); });
        var qs = q.toString(); return x.origin + x.pathname + (qs ? "?" + qs : ""); } catch (e) { return location.origin + location.pathname; }
    };
    var ref = document.referrer && document.referrer.indexOf(location.origin) === 0 ? clean(document.referrer) : document.referrer;
    gtag("config", ID, { page_location: clean(location.href), page_referrer: ref || undefined });
    var g = document.createElement("script"); g.async = true; g.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(g);
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a");
      if (a && /\bsponsored\b/.test(a.rel || "")) gtag("event", "affiliate_click", { link_url: a.href, page: location.pathname });
      var c = e.target.closest && e.target.closest("[data-ga]");
      if (c) gtag("event", "cta_click", { cta: c.getAttribute("data-ga") });
    }, true);
    if (window.__gaQueue) { window.__gaQueue.forEach(function (ev) { gtag("event", ev.name, ev.params || {}); }); window.__gaQueue = []; }
  }
  // Pour les sites qui poussent leurs propres événements : window.gaEvent("nom", {…}) (ignoré sans accord).
  window.gaEvent = function (name, params) { if (loaded && window.gtag) gtag("event", name, params || {}); };

  // Apparence adaptée à chaque site : attributs data-* facultatifs sur la balise <script>.
  function A(n, d) { var v = s.getAttribute("data-" + n); return v === null || v === "" ? d : v; }
  var K = {
    bg: A("bg", "#fff"), fg: A("fg", "#222"), border: A("border", "rgba(0,0,0,.12)"),
    shadow: A("shadow", "0 6px 24px rgba(0,0,0,.12)"), radius: A("radius", "10px"),
    font: A("font", "system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif"), size: A("size", "13px"),
    btnRadius: A("btn-radius", "7px"), btnFont: A("btn-font", ""), btnCase: A("btn-case", "none"),
    btnSpacing: A("btn-spacing", "normal"), btnWeight: A("btn-weight", "600"),
    yesBg: A("yes-bg", A("fg", "#222")), yesFg: A("yes-fg", A("bg", "#fff")), yesBorder: A("yes-border", A("yes-bg", A("fg", "#222"))),
    noBg: A("no-bg", "transparent"), noFg: A("no-fg", A("fg", "#222")), noBorder: A("no-border", A("fg", "#222")),
    link: A("link", "inherit")
  };
  var bar;
  function hide() { if (bar) { bar.remove(); bar = null; } }
  function show() {
    if (bar) return;
    bar = document.createElement("div");
    bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Cookies");
    bar.style.cssText = "position:fixed;" + "left:16px;" + (document.body.classList.contains("accueil") && innerWidth > 900 ? "bottom:180px;width:300px;" : "bottom:16px;") + "z-index:2147483000;max-width:min(360px,calc(100vw - 32px));box-sizing:border-box;" +
      "background:" + K.bg + ";color:" + K.fg + ";font-family:" + K.font + ";font-size:" + K.size + ";line-height:1.45;font-weight:400;" +
      "border:1px solid " + K.border + ";border-radius:" + K.radius + ";box-shadow:" + K.shadow + ";padding:12px 14px;text-align:left";
    var p = document.createElement("div"); p.textContent = T.msg + " ";
    if (PRIV) { var l = document.createElement("a"); l.href = PRIV; l.textContent = T.more; l.style.cssText = "color:" + K.link + ";text-decoration:underline;text-underline-offset:2px"; p.appendChild(l); }
    var row = document.createElement("div"); row.style.cssText = "display:flex;gap:8px;margin-top:10px";
    function btn(label, v) {
      var yes = v === "granted";
      var b = document.createElement("button"); b.type = "button"; b.textContent = label;
      b.style.cssText = "flex:1;cursor:pointer;margin:0;font-family:" + (K.btnFont || K.font) + ";font-size:" + K.size + ";line-height:1.2;" +
        "font-weight:" + K.btnWeight + ";text-transform:" + K.btnCase + ";letter-spacing:" + K.btnSpacing + ";padding:8px 10px;" +
        "border-radius:" + K.btnRadius + ";border:1px solid " + (yes ? K.yesBorder : K.noBorder) + ";" +
        "background:" + (yes ? K.yesBg : K.noBg) + ";color:" + (yes ? K.yesFg : K.noFg);
      b.onclick = function () {
        save(v); hide();
        if (v === "granted") return load();
        // refus après un accord : on efface les cookies Google Analytics déjà posés
        document.cookie.split(";").forEach(function (k) {
          var n = k.split("=")[0].trim(); if (!/^_ga/.test(n)) return;
          var h = location.hostname.split("."), d = "." + h.slice(-2).join(".");
          document.cookie = n + "=; Max-Age=0; path=/"; document.cookie = n + "=; Max-Age=0; path=/; domain=" + d;
        });
      };
      return b;
    }
    row.appendChild(btn(T.no, "denied")); row.appendChild(btn(T.yes, "granted"));
    bar.appendChild(p); bar.appendChild(row);
    (document.body || document.documentElement).appendChild(bar);
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-cookie-settings]");
    if (t) { e.preventDefault(); show(); }
  });

  var c = read();
  if (c === "granted") load();
  else if (c !== "denied") { if (document.body) show(); else document.addEventListener("DOMContentLoaded", show); }
})();
