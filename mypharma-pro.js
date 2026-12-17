/*! My Pharma IA — Pro. La pharmacienne virtuelle du site grand public, aux couleurs de la pharmacie.
 *
 *   Site de la pharmacie : son visage attend en bas à droite ; un clic ouvre l'officine.
 *     <script src="https://pro.mypharmaia.com/mypharma-pro.js" data-config="votre-officine" defer></script>
 *   Borne (totem tactile en mode kiosque) : ouvrir https://pro.mypharmaia.com/officine/?p=votre-officine&mode=borne
 *
 * Attributs : data-config (identifiant de la pharmacie), data-api="demo" (démonstration hors ligne),
 *             data-bulle (phrase de la bulle d'invitation, facultatif),
 *             data-nom / data-ville (démo « essayer » seulement : passés après le # de l'adresse, donc jamais envoyés à un serveur),
 *             data-ouvert (ouvre la pharmacienne virtuelle tout de suite).
 */
(function () {
  'use strict';
  var s = document.currentScript || document.querySelector('script[src*="mypharma-pro"]');
  if (!s) return;
  var base = new URL('.', s.src).href;
  var id = (s.getAttribute('data-config') || 'demo').replace(/[^a-z0-9\-]/gi, '');
  var api = s.getAttribute('data-api');
  var invite = s.getAttribute('data-bulle') || 'Une question ? Je vous écoute.';
  var url = base + 'officine/?p=' + encodeURIComponent(id) + '&mode=site' + (api ? '&api=' + encodeURIComponent(api) : '');
  var essaiNom = s.getAttribute('data-nom'), essaiVille = s.getAttribute('data-ville');
  if (id === 'demo' && essaiNom) url += '#nom=' + encodeURIComponent(essaiNom.slice(0, 60)) + (essaiVille ? '&ville=' + encodeURIComponent(essaiVille.slice(0, 40)) : '');

  var hote = document.createElement('div');
  hote.setAttribute('data-mypharma-pro', '');
  document.body.appendChild(hote);
  var R = hote.attachShadow({ mode: 'open' });
  R.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.lanceur{position:fixed;right:18px;bottom:0;z-index:2147483000;display:flex;align-items:flex-end;gap:4px;border:0;background:none;padding:0;cursor:pointer}' +
    '.perso{display:block;width:118px;height:159px;transform:translateY(14px);transition:transform .35s cubic-bezier(.2,.9,.3,1.2);filter:drop-shadow(0 10px 18px rgba(20,35,28,.32)) drop-shadow(0 2px 3px rgba(20,35,28,.18))}' +
    '.perso svg,.perso img{width:100%;height:100%;display:block}' +
    '.lanceur:hover .perso,.lanceur:focus-visible .perso{transform:translateY(2px)}' +
    '.perso #yeux{transform-origin:200px 211px;transition:transform .12s}.perso #yeux.cligne{transform:scaleY(.08)}' +
    '.invite{position:relative;max-width:210px;margin-bottom:92px;padding:11px 15px;border-radius:16px;background:#fff;color:#22332c;font-size:14px;line-height:1.35;font-weight:500;text-align:left;box-shadow:0 12px 30px rgba(20,35,28,.18);transition:opacity .35s,transform .35s}' +
    '.invite:after{content:"";position:absolute;right:-7px;bottom:14px;border:8px solid transparent;border-left-color:#fff;border-right:0}' +
    '.invite b{display:block;font-size:11px;font-weight:600;letter-spacing:.04em;color:#1f5c44;margin-bottom:2px}' +
    '.invite.cache{opacity:0;transform:translateX(8px);pointer-events:none}' +
    '.panneau{position:fixed;right:22px;bottom:96px;z-index:2147483001;width:440px;height:min(860px,calc(100vh - 118px));border-radius:22px;overflow:hidden;background:#efe8dc;box-shadow:0 24px 60px rgba(20,35,28,.32);opacity:0;transform:translateY(14px) scale(.98);transform-origin:bottom right;pointer-events:none;transition:opacity .25s,transform .25s}' +
    '.panneau.ouvert{opacity:1;transform:none;pointer-events:auto}' +
    '.panneau iframe{width:100%;height:100%;border:0;display:block}' +
    '.fermer{position:absolute;right:10px;top:10px;z-index:2;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#1f5c44;font-size:18px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.12)}' +
    '.lanceur{transition:opacity .25s,transform .35s cubic-bezier(.2,.9,.3,1.2)}.ouvert-tout .lanceur{opacity:0;transform:translateY(60px);pointer-events:none}' +
    '.point{position:fixed;right:26px;bottom:26px;z-index:2147483002;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;background:#1f5c44;color:#fff;box-shadow:0 10px 26px rgba(20,35,28,.3),0 0 0 4px #fff;opacity:0;transform:scale(.6);pointer-events:none;transition:opacity .25s,transform .3s cubic-bezier(.2,.9,.3,1.3)}' +
    '.point svg{width:22px;height:22px}.point:after{content:"";position:absolute;right:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#2fd47c;border:2px solid #fff}' +
    '.ouvert-tout .point{opacity:1;transform:none;pointer-events:auto}.point:focus-visible{outline:3px solid #2fd47c;outline-offset:3px}' +
    '.lanceur:focus-visible{outline:none}.lanceur:focus-visible .perso{outline:3px solid #2fd47c;outline-offset:2px;border-radius:12px}.fermer:focus-visible{outline:3px solid #2fd47c;outline-offset:3px}' +
    '@media(max-width:620px){.panneau{right:0;bottom:0;width:100vw;height:100%;border-radius:0}.point{display:none}.invite{max-width:150px;font-size:13px;margin-bottom:72px}.perso{width:92px;height:124px}}' +
    '@media(prefers-reduced-motion:reduce){.perso,.invite{transition:none}}' +
    '</style>' +
    '<div class="racine"><div class="panneau" role="dialog" aria-label="Pharmacienne virtuelle (IA)"><button class="fermer" type="button" aria-label="Fermer">✕</button></div>' +
    '<button class="lanceur" type="button" aria-expanded="false" aria-label="Parler à la pharmacienne virtuelle (IA)">' +
      '<span class="invite cache"><b>Pharmacienne virtuelle (IA)</b>' + invite.replace(/[&<>"']/g, '') + '</span>' +
      '<span class="perso"><img src="' + base + 'officine/avatar.svg" alt=""></span></button>' +
    '<button class="point" type="button" aria-label="Réduire la pharmacienne virtuelle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>';

  // Le personnage en SVG intégré (si le serveur l'autorise) pour qu'elle cligne des yeux, comme dans l'officine
  fetch(base + 'officine/avatar.svg').then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (svg) {
    if (!/^\s*<svg[\s>]/.test(svg) || /<script/i.test(svg)) return;
    var perso = R.querySelector('.perso'); perso.innerHTML = svg;
    var yeux = perso.querySelector('#yeux');
    if (yeux && !matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(function () { yeux.classList.add('cligne'); setTimeout(function () { yeux.classList.remove('cligne'); }, 130); }, 4300);
  }).catch(function () {});

  var racine = R.querySelector('.racine'), panneau = R.querySelector('.panneau'), lanceur = R.querySelector('.lanceur'), bulle = R.querySelector('.invite'), charge = false;
  setTimeout(function () { if (!panneau.classList.contains('ouvert')) bulle.classList.remove('cache'); }, 1500);
  function ouvrir(o) {
    if (o && !charge) { var f = document.createElement('iframe'); f.src = url; f.title = 'Pharmacienne virtuelle (IA)'; f.allow = 'microphone; autoplay'; panneau.appendChild(f); charge = true; }
    panneau.classList.toggle('ouvert', o); racine.classList.toggle('ouvert-tout', o); lanceur.setAttribute('aria-expanded', String(o));
    bulle.classList.add('cache');
  }
  lanceur.addEventListener('click', function () { ouvrir(!panneau.classList.contains('ouvert')); });
  if (s.hasAttribute('data-ouvert')) setTimeout(function () { ouvrir(true); }, 900);

  // Bonjour à voix haute : c'est la page de la pharmacie qui parle (le navigateur l'autorise après le clic),
  // la pharmacienne de l'officine bouge les lèvres en même temps.
  var bonjourDit = false;
  function voixFr() {
    var vs = (speechSynthesis.getVoices() || []).filter(function (v) { return /^fr/i.test(v.lang || ''); });
    return vs.find(function (v) { return /amélie|amelie|audrey|julie|marie|denise|female|google/i.test(v.name); }) || vs[0] || null;
  }
  addEventListener('message', function (e) {
    var f = panneau.querySelector('iframe');
    if (!f || e.source !== f.contentWindow || !e.data || e.data.mp !== 'pret' || bonjourDit) return;
    bonjourDit = true;
    if (!e.data.bonjour || !window.speechSynthesis || !panneau.classList.contains('ouvert')) return;
    var bouche = function (on) { try { f.contentWindow.postMessage({ mp: 'bouche', on: on }, '*'); } catch (_) {} };
    try {
      var u = new SpeechSynthesisUtterance(String(e.data.bonjour).slice(0, 400)); u.lang = 'fr-FR';
      var v = voixFr(); if (v) u.voice = v;
      u.onstart = function () { bouche(true); }; u.onend = u.onerror = function () { bouche(false); };
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (_) {}
  });
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); } catch (_) {} }
  R.querySelector('.fermer').addEventListener('click', function () { ouvrir(false); try { speechSynthesis.cancel(); } catch (_) {} });
  R.querySelector('.point').addEventListener('click', function () { ouvrir(false); try { speechSynthesis.cancel(); } catch (_) {} });
})();
