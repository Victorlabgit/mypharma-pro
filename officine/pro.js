/* Pro : chargé AVANT officine.js. Réservation (site) ou liste + code comptoir (borne), veille de la borne,
   réponses de démonstration hors ligne. Copié tel quel dans pro/officine/ par build_pro.py. */
(function () {
  'use strict';
  var C = window.OFFICINE;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var BORNE = C.borne;
  document.documentElement.classList.add(BORNE ? 'mode-borne' : 'mode-site');

  // ---------- habillage : enseigne, suggestions, mention du rayon
  $('enseigne').textContent = C.nom;
  $('veille-nom').textContent = C.nom;
  $('rayon-ici').textContent = 'En rayon à la ' + C.nom;
  var puces = C.suggestions.length ? C.suggestions : ["J'ai le nez bouché", 'Peau très sèche', 'Coup de soleil', 'Bébé a les fesses rouges'];
  $('puces').innerHTML = puces.map(function (s) { return '<button type="button" class="puce" data-q="' + esc(s) + '">' + esc(s) + '</button>'; }).join('');
  // Borne : le micro reste coupé tant que la personne ne le touche pas (lieu public)
  if (BORNE) { try { localStorage.setItem('mp-ecoute', '0'); } catch (_) {} }

  // ---------- démo hors ligne (api=demo)
  if (C.api === 'demo') {
    C.demo = function (q) {
      var t = norm(q), a = function (l) { return l.some(function (m) { return t.indexOf(m) >= 0; }); }, r;
      if (a(['poitrine', 'respire mal', 'etouffe', 'inconscient', 'malaise', 'paralys'])) r = { niveau: 'urgence', message: "Ce que vous décrivez peut être grave. N'attendez pas : appelez le 15 (ou le 112) maintenant." };
      else if (a(['peau', 'tiraille', 'mains seches', 'gerc', 'crevasse'])) r = { niveau: 'vert', message: "La peau sèche est très fréquente en hiver. Douche courte et tiède, produit lavant doux, puis une crème émolliente chaque jour sur peau encore légèrement humide.", conseil: "Si la peau devient rouge, suintante ou démange beaucoup, montrez-la à l'équipe de la pharmacie ou au médecin.", parapharmacie: ['crème émolliente', 'huile lavante surgras', 'crème mains'] };
      else if (a(['nez', 'rhume', 'enrhum', 'mouch'])) r = { niveau: 'vert', message: "Un rhume guérit en général seul en une semaine environ. Lavez-vous le nez plusieurs fois par jour, buvez régulièrement et aérez la pièce.", conseil: "Consultez si la fièvre dure plus de 3 jours, si vous avez mal aux oreilles ou si cela ne s'améliore pas.", parapharmacie: ["spray d'eau de mer", 'mouchoirs extra-doux'] };
      else if (a(['soleil', 'solaire', 'bronz'])) r = { niveau: 'vert', message: "Évitez le soleil entre 12 h et 16 h, couvrez-vous et appliquez une protection solaire toutes les 2 heures et après chaque baignade.", conseil: "Un coup de soleil avec cloques, fièvre, ou chez un jeune enfant, doit être montré à un professionnel de santé.", parapharmacie: ['crème solaire', 'lait après-soleil'] };
      else if (a(['bebe', 'fesses rouges', 'nourrisson', 'couche'])) r = { niveau: 'orange', message: "Pour les fesses rouges : changez souvent la couche, nettoyez en douceur, séchez sans frotter et laissez à l'air quand c'est possible.", conseil: "Pour un nourrisson, demandez toujours conseil au comptoir. Consultez si les rougeurs s'étendent, suintent ou s'accompagnent de fièvre.", parapharmacie: ['liniment oléo-calcaire', 'crème pour le change'] };
      else if (a(['gorge', 'toux', 'tousse', 'voix'])) r = { niveau: 'vert', message: "Buvez souvent, plutôt chaud, reposez votre voix et humidifiez l'air de la chambre. Évitez la fumée.", conseil: "Consultez si vous avez du mal à avaler, une fièvre élevée, ou si cela dure plus d'une semaine.", produits: ['pastilles pour la gorge'], parapharmacie: ['miel de thym', 'tisane thym-citron', 'pastilles pour la gorge'] };
      else r = { niveau: 'question', message: "Pouvez-vous m'en dire un peu plus : depuis quand, où exactement, et qu'est-ce qui vous gêne le plus ?" };
      return new Promise(function (ok) { setTimeout(function () { ok({ text: JSON.stringify(r) }); }, 900); });
    };
  }

  // ---------- produits
  var TOUS = []; C.rayons.forEach(function (r) { r.produits.forEach(function (p) { if (!TOUS.some(function (q) { return q.nom === p.nom; })) TOUS.push(p); }); });
  var panier = [];
  // Un médicament sans ordonnance se réserve en ligne seulement si l'officine y est autorisée (ARS) ; en borne, il va sur la liste du comptoir.
  var reservable = function (p) { return !p.medicament || BORNE || C.medEnLigne; };
  var badge = function (p) { return p.medicament ? '<span class="prod__med">Médicament</span>' : ''; };
  window.__proProduit = function (p, visuel) {
    var pour = esc(BORNE && p.emplacement ? '📍 ' + p.emplacement : p.pour);
    if (!reservable(p)) return '<div class="prod prod--comptoir">' + visuel + badge(p) + '<span class="prod__nom">' + esc(p.nom) + '</span><span class="prod__pour">' + pour + '</span><span class="prod__cta">À demander au comptoir</span></div>';
    return '<a class="prod" href="#" data-ajout="' + esc(p.nom) + '">' + visuel + badge(p) + '<span class="prod__nom">' + esc(p.nom) + '</span><span class="prod__pour">' + pour + '</span><span class="prod__cta">' + esc(C.cta) + ' ›</span></a>';
  };
  if (C.parapharmacie) $('rayon-note').textContent = 'Parapharmacie : aucun médicament. Lisez l’étiquette ; en cas de doute, demandez conseil en magasin.';
  var dans = function (nom) { return panier.some(function (p) { return p.nom === nom; }); };
  var CTA = BORNE ? 'Ma liste' : 'Ma réservation';

  window.__proRayon = function (r) {
    $('tiroir-titre-rayon').textContent = 'Le rayon conseil : ' + r.titre;
    $('tiroir-produits').innerHTML = '<div class="liste">' + r.produits.map(function (p) {
      return '<div class="ligne">' + (p.img ? '<img class="vignette" src="' + esc(p.img) + '" alt="" loading="lazy">' : '<span class="vignette vignette--c" style="background:' + esc(p.c1) + '"></span>') +
        '<span class="liste__txt">' + esc(p.nom) + (p.medicament ? ' <span class="prod__med">Médicament</span>' : '') + '<br><small>' + esc(BORNE && p.emplacement ? '📍 ' + p.emplacement : p.pour) + '</small></span>' +
        (reservable(p) ? '<button type="button" class="mini-ajout' + (dans(p.nom) ? ' ok' : '') + '" data-ajout="' + esc(p.nom) + '">' + (dans(p.nom) ? '✓' : '+') + '</button>' : '<small class="comptoir">Au comptoir</small>') + '</div>';
    }).join('') + '</div>';
  };

  window.__proInit = function (api) {
    var tiroir = $('tiroir'), ouvrir = $('ouvrir');
    var maj = function () {
      ouvrir.textContent = CTA + (panier.length ? ' (' + panier.length + ')' : '') + ' ›';
      ouvrir.classList.toggle('plein', panier.length > 0);
      document.querySelectorAll('[data-ajout]').forEach(function (b) {
        var ok = dans(b.getAttribute('data-ajout'));
        if (b.classList.contains('prod')) { var c = b.querySelector('.prod__cta'); if (c) c.textContent = ok ? '✓ Ajouté' : C.cta + ' ›'; b.classList.toggle('ok', ok); }
        else { b.textContent = ok ? '✓' : '+'; b.classList.toggle('ok', ok); }
      });
      dessinerPanier();
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ajout]'); if (!b) return;
      e.preventDefault();
      var nom = b.getAttribute('data-ajout'), p = TOUS.find(function (x) { return x.nom === nom; });
      if (!p) return;
      if (dans(nom)) panier = panier.filter(function (x) { return x.nom !== nom; }); else panier.push(p);
      maj();
    });
    ouvrir.addEventListener('click', function () { dessinerPanier(); tiroir.classList.add('ouvert'); });
    $('fermer').addEventListener('click', function () { tiroir.classList.remove('ouvert'); });

    function code() { var s = panier.map(function (p) { return p.nom; }).join('|'), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 'MP-' + String(h % 10000).padStart(4, '0'); }
    function dessinerPanier(etat) {
      var z = $('panier');
      var titre = '<h2>' + CTA + '</h2>';
      if (etat === 'envoye') { z.innerHTML = titre + '<p class="merci">C’est envoyé ✓ La ' + esc(C.nom) + ' vous rappelle dès que votre commande est prête.</p>'; return; }
      if (etat === 'erreur') { z.innerHTML = titre + '<p class="petit">Envoi impossible pour le moment. ' + (C.telephone ? 'Appelez la pharmacie au ' + esc(C.telephone) + '.' : 'Réessayez dans un instant.') + '</p>'; return; }
      if (!panier.length) { z.innerHTML = titre + '<p class="petit">Votre liste est vide. Touchez « ' + esc(C.cta) + ' » sous un produit du rayon.</p>'; return; }
      var med = panier.some(function (p) { return p.medicament; }) ? '<p class="petit med-note">Les médicaments de votre liste sont délivrés après validation par le pharmacien' + (BORNE ? ', au comptoir.' : '.') + '</p>' : '';
      var liste = '<ul class="panier">' + panier.map(function (p) {
        return '<li><span>' + esc(p.nom) + (p.medicament ? ' <span class="prod__med">Médicament</span>' : '') + (BORNE && p.emplacement ? '<small>📍 ' + esc(p.emplacement) + '</small>' : '') + '</span><button type="button" class="retirer" data-ajout="' + esc(p.nom) + '" aria-label="Retirer ' + esc(p.nom) + '">✕</button></li>';
      }).join('') + '</ul>' + med;
      if (BORNE) {
        z.innerHTML = titre + liste + '<p class="code">Code à donner au comptoir <b>' + code() + '</b></p><p class="petit">Vous pouvez aussi prendre l’écran en photo. Rien n’est enregistré : tout s’efface après votre passage.</p><button type="button" class="btn" id="terminer">Terminer et effacer</button>';
        $('terminer').addEventListener('click', remiseAZero);
      } else {
        z.innerHTML = titre + liste + '<form id="resa" class="resa"><label>Prénom<input name="prenom" required maxlength="60" autocomplete="given-name"></label><label>Téléphone<input name="tel" type="tel" required maxlength="20" autocomplete="tel"></label>' +
          '<p class="petit">La pharmacie vous rappelle quand c’est prêt. Elle reçoit votre prénom, votre téléphone et cette liste, jamais votre question.' + (C.confidentialite ? ' <a href="' + esc(C.confidentialite) + '" target="_blank" rel="noopener">Confidentialité</a>' : '') + '</p><button class="btn">Envoyer la réservation</button></form>';
        $('resa').addEventListener('submit', function (e) { e.preventDefault(); envoyer(new FormData(e.target)); });
      }
    }
    function envoyer(fd) {
      var corps = { pharmacie: C.id, prenom: fd.get('prenom'), telephone: fd.get('tel'), produits: panier.map(function (p) { return { nom: p.nom, marque: p.marque, ref: p.ref }; }) };
      var fini = function (ok) { if (ok) { panier = []; maj(); } dessinerPanier(ok ? 'envoye' : 'erreur'); };
      var R = C.reservation || {};
      if (C.api !== 'demo' && R.webhook) {
        fetch(R.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }).then(function (r) { fini(r.ok); }).catch(function () { fini(false); });
      } else if (C.api === 'demo') {
        fini(true); // démonstration : rien n'est envoyé
      } else {
        // Pas de serveur de réservation configuré : on ne prétend jamais avoir envoyé quoi que ce soit.
        fini(false);
      }
    }

    // ---------- borne : veille + remise à zéro après chaque patient
    var veille = $('veille'), minuteur = null;
    function remiseAZero() {
      api.taire(); $('reset').click(); panier = []; maj(); tiroir.classList.remove('ouvert'); $('q').value = '';
      if (BORNE) { veille.hidden = false; clearTimeout(minuteur); }
    }
    if (BORNE) {
      veille.hidden = false;
      var reveil = function () { veille.hidden = true; relance(); setTimeout(function () { api.dire(C.accueil); }, 350); };
      veille.addEventListener('click', reveil);
      veille.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') reveil(); });
      var relance = function () { clearTimeout(minuteur); if (veille.hidden) minuteur = setTimeout(remiseAZero, C.inactivite); };
      ['pointerdown', 'keydown', 'input'].forEach(function (ev) { document.addEventListener(ev, relance, true); });
      new MutationObserver(relance).observe($('bulle'), { childList: true });
    }
    // Site : la page de la pharmacie (qui a reçu le clic) dit bonjour ; ici on anime la bouche.
    if (!BORNE && window.parent !== window) {
      window.addEventListener('message', function (e) {
        if (e.source !== window.parent || !e.data || e.data.mp !== 'bouche') return;
        if (e.data.on) api.boucheOn(); else api.boucheOff();
      });
      var son = true; try { son = localStorage.getItem('mp-son') !== '0'; } catch (_) {}
      window.parent.postMessage({ mp: 'pret', bonjour: son ? C.accueil : '' }, '*');
    }
    maj();
  };
})();
