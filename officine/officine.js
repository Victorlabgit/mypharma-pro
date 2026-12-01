/* GÉNÉRÉ par pro/build_pro.py à partir de docs/js/officine.js : ne pas modifier à la main. */
/* L'officine : conversation avec la pharmacienne virtuelle (IA), voix, rayon conseil 3D (liens affiliés), pharmacies proches. */
(function () {
  const CFG = window.OFFICINE || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');
  const track = (e, d) => { try { window.umami && umami.track(e, d); } catch (_) {} };
  const scene = document.querySelector('.officine');
  const bulle = $('bulle'), rayon = $('rayon');
  const DISC = "Ceci n'est pas un avis médical. Demandez conseil à votre pharmacien et lisez la notice. Si les symptômes persistent ou s'aggravent, consultez un médecin.";
  const NIV = { vert: ['vert', 'Situation courante'], orange: ['orange', 'Demandez conseil'], rouge: ['rouge', 'Consultez un médecin'], urgence: ['rouge', 'Urgence'] };
  const ACCUEIL = CFG.accueil || "Bonjour, je suis votre pharmacienne virtuelle. Dites-moi ce qui vous amène : depuis quand, où, ce qui vous gêne.";
  const CROIX = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M21 3h18v18h18v18H39v18H21V39H3V21h18z" fill="currentColor"/></svg>';
  let HIST = [], occupe = false, son = true, aParle = false, rayonCourant = null, seqRayon = 0;

  // hauteur de l'en-tête (pour placer la bulle sur mobile)
  const ent = document.querySelector('.entete');
  const majEntete = () => ent && scene.style.setProperty('--entete', ent.offsetHeight + 'px');
  majEntete(); addEventListener('resize', majEntete);

  // ---------- étagères du fond (aléatoire stable)
  let graine = 7; const alea = () => (graine = (graine * 9301 + 49297) % 233280) / 233280;
  const TEINTES = ['#e8f1ec', '#f4e7d7', '#dfe8f1', '#f6dedb', '#ffffff', '#e9e2f2', '#d6ebe1', '#f1ecd2', '#cfe3ef', '#f3d9c4'];
  ['m1', 'm2'].forEach(id => {
    const m = $(id); if (!m) return;
    for (let s = 0; s < 4; s++) {
      const p = document.createElement('div'); p.className = 'planche';
      for (let b = 0; b < 10; b++) {
        const o = document.createElement('div');
        o.className = 'objet' + (alea() < .3 ? ' objet--flacon' : '');
        o.style.cssText = `width:${1.6 + alea() * 1.6}vw;height:${38 + alea() * 50}%;background:${TEINTES[Math.floor(alea() * TEINTES.length)]}`;
        if (alea() < .6) o.appendChild(document.createElement('i'));
        p.appendChild(o);
      }
      m.appendChild(p);
    }
  });

  // ---------- pharmacienne : clignement, bouche
  const yeux = $('yeux'), bouche = $('bouche');
  setInterval(() => { yeux.classList.add('cligne'); setTimeout(() => yeux.classList.remove('cligne'), 130); }, 4300);
  let parole = null;
  const boucheOn = () => { clearInterval(parole); scene.classList.add('parle'); parole = setInterval(() => bouche.setAttribute('ry', 2 + Math.random() * 8), 110); };
  const boucheOff = () => { clearInterval(parole); scene.classList.remove('parle'); bouche.setAttribute('ry', 0); };

  // ---------- voix
  let VOIX = null;
  function choisirVoix() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices().filter(v => (v.lang || '').toLowerCase().startsWith('fr'));
    VOIX = vs.find(v => /amélie|amelie|audrey|julie|marie|denise|female|google/i.test(v.name)) || vs[0] || null;
  }
  if (window.speechSynthesis) { choisirVoix(); speechSynthesis.onvoiceschanged = choisirVoix; }
  let parleEnCours = false, voixOk = false;
  const finParole = () => { parleEnCours = false; boucheOff(); if (window.__reprendreEcoute) window.__reprendreEcoute(); };
  function dire(t) {
    if (!son || !window.speechSynthesis || !t) { finParole(); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; if (VOIX) u.voice = VOIX;
      u.onstart = () => { parleEnCours = true; voixOk = true; boucheOn(); };
      u.onend = finParole; u.onerror = finParole;
      if (window.__pauseEcoute) window.__pauseEcoute();
      parleEnCours = true; speechSynthesis.speak(u);
    } catch (_) { finParole(); }
  }
  const taire = () => { try { speechSynthesis.cancel(); } catch (_) {} parleEnCours = false; boucheOff(); };

  // ---------- bouton son (voix activée par défaut, préférence mémorisée)
  const btnSon = $('son');
  try { son = localStorage.getItem('mp-son') !== '0'; } catch (_) {}
  const majSon = () => { btnSon.classList.toggle('off', !son); btnSon.setAttribute('aria-pressed', String(!son));
    btnSon.title = son ? 'Couper la voix (texte seulement)' : 'Réactiver la voix'; btnSon.querySelector('span').textContent = son ? 'Voix activée' : 'Voix coupée'; };
  majSon();
  btnSon.addEventListener('click', () => { son = !son; try { localStorage.setItem('mp-son', son ? '1' : '0'); } catch (_) {}
    if (!son) { taire(); if (window.__reprendreEcoute) window.__reprendreEcoute(); } majSon(); track('voix-toggle', { on: son ? 'oui' : 'non' }); });

  // ---------- bulle
  function montrer(h) {
    bulle.classList.add('cache');
    setTimeout(() => { bulle.innerHTML = h; bulle.scrollTop = 0; bulle.classList.remove('cache'); }, 220);
  }

  // ---------- rayon conseil
  function assombrir(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.max(0, Math.min(255, Math.round(c * k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }
  const DIM = { boite: [62, 84, 30], flacon: [44, 92, 44, 20, 16], spray: [38, 98, 38, 14, 20], tube: [50, 90, 20, 24, 12], pot: [66, 50, 66, 70, 12], stick: [26, 80, 26, 26, 24] };
  function cuboide(w, h, d, faces) {
    const f = (cls, css, html) => `<div class="face ${cls}" style="${css}">${html || ''}</div>`;
    return f('face--av', `width:${w}px;height:${h}px;transform:translateZ(${d / 2}px);${faces.av}`, faces.html) +
      f('', `width:${w}px;height:${h}px;transform:rotateY(180deg) translateZ(${d / 2}px);${faces.ar}`) +
      f('', `width:${d}px;height:${h}px;left:${(w - d) / 2}px;transform:rotateY(90deg) translateZ(${w / 2}px);${faces.cote}`) +
      f('', `width:${d}px;height:${h}px;left:${(w - d) / 2}px;transform:rotateY(-90deg) translateZ(${w / 2}px);${faces.cote}`) +
      f('face--dessus', `width:${w}px;height:${d}px;top:${(h - d) / 2}px;transform:rotateX(90deg) translateZ(${h / 2}px);${faces.dessus}`);
  }
  function photo3d(p) {
    const src = p.img || (p.photo + '?w=320&h=320&fit=crop&crop=entropy&q=70&auto=format');
    return `<div class="scene3d"><div><div class="carte3d"><img src="${esc(src)}" alt="${esc(p.nom)}${p.img ? '' : " (photo d'illustration)"}" loading="lazy" width="112" height="112"><span class="carte3d__reflet"></span><span class="carte3d__label">${CROIX}${esc(p.nom)}</span></div><div class="ombre"></div></div></div>`;
  }
  function objet3d(p) {
    if (p.photo || p.img) return photo3d(p);
    const [w, h, d, cw, ch] = DIM[p.forme] || DIM.boite;
    const fonce = assombrir(p.c1, .78), tresFonce = assombrir(p.c1, .55);
    const etiquette = `<span style="color:${p.c2}">${CROIX}</span><b style="background:${p.c2};color:${tresFonce}">${esc(p.nom)}</b>`;
    let html = cuboide(w, h, d, {
      av: `background:linear-gradient(160deg,${p.c1},${fonce});`,
      ar: `background:${fonce};`, cote: `background:linear-gradient(90deg,${fonce},${tresFonce});`,
      dessus: `background:${assombrir(p.c1, 1.08)};`, html: etiquette,
    });
    if (cw) {
      const capeau = p.forme === 'stick' ? p.c1 : '#2b3a33';
      html += `<div class="bouchon" style="width:${cw}px;height:${ch}px;top:${-ch}px;margin-left:${-cw / 2}px">` +
        cuboide(cw, ch, Math.min(cw, d), { av: `background:${capeau};`, ar: `background:${capeau};`, cote: `background:${assombrir(capeau.length === 7 ? capeau : '#2b3a33', .8)};`, dessus: `background:${capeau};` }) + '</div>';
    }
    return `<div class="scene3d"><div><div class="objet3d" style="width:${w}px;height:${h}px">${html}</div><div class="ombre"></div></div></div>`;
  }
  // Rayons classés par pertinence (mots-clés trouvés dans la question, la réponse et l'historique récent)
  function rayonsPour(texte) {
    const t = ' ' + norm(texte) + ' ';
    return (CFG.rayons || []).filter(r => !r.fallback)
      .map(r => ({ r, s: r.mots.reduce((a, m) => a + (t.includes(m) ? 1 : 0), 0) }))
      .filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.r);
  }
  const choisirRayon = texte => rayonsPour(texte)[0] || null;
  const RAYON_BASE = (CFG.rayons || []).find(r => r.fallback);
  function lienProduit(p, place) {
    const rel = p.aff ? 'sponsored nofollow noopener' : 'nofollow noopener';
    const ev = p.aff ? 'affiliate-click' : 'outbound-click';
    return `href="${esc(p.url)}" target="_blank" rel="${rel}" data-umami-event="${ev}" data-umami-event-product="${esc(p.key)}" data-umami-event-place="${place}"`;
  }
  // Tous les produits du catalogue, pour retrouver ceux que cite la pharmacienne
  const TOUS = []; (CFG.rayons || []).forEach(r => r.produits.forEach(p => { if (!TOUS.some(q => q.nom === p.nom)) TOUS.push(p); }));
  const VIDES = new Set(['pour', 'avec', 'sans', 'les', 'des', 'une', 'aux', 'eau', 'creme', 'spray']);
  const mots = s => norm(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2);
  function trouverProduit(nom) {
    const n = norm(nom), m = mots(nom);
    let best = null, score = 0;
    TOUS.forEach(p => {
      const pn = norm(p.nom); if (pn.includes(n) || n.includes(pn)) { best = p; score = 99; return; }
      const pm = mots(p.nom); let sc = 0;
      m.forEach(w => { if (pm.some(x => x.startsWith(w.slice(0, 5)))) sc += VIDES.has(w) ? 0.5 : 1; });
      if (sc > score && sc >= Math.min(2, m.filter(w => !VIDES.has(w)).length || 1)) { score = sc; best = p; }
    });
    return best;
  }
  // Produits des marchands partenaires (hors Amazon) : prioritaires quand la pharmacienne cite un produit qu'ils vendent
  const estPartenaire = p => !!(p && p.marchand && p.marchand !== 'Amazon' && p.aff);
  const PARTENAIRES = TOUS.filter(p => estPartenaire(p) && (p.mots || []).length);
  function partenairePour(texte) {
    const t = ' ' + norm(texte) + ' '; let best = null, lg = 0;
    PARTENAIRES.forEach(p => p.mots.forEach(m => { if (t.includes(m) && m.length > lg) { best = p; lg = m.length; } }));
    return best;
  }
  const partenairesDabord = l => l.filter(estPartenaire).concat(l.filter(p => !estPartenaire(p)));
  const TEINTES3D = [['#5fa8d3', '#e8f3fa'], ['#6aa7a0', '#f2faf8'], ['#d9a23b', '#fbecd6'], ['#c98f7a', '#fff4ef'], ['#7aa36b', '#f1ecd2'], ['#8b7fc9', '#f1effb']];
  function generique(nom, i) {
    if (CFG.pro) return null; // Pro : uniquement les produits de la pharmacie
    const t = TEINTES3D[i % TEINTES3D.length];
    const q = encodeURIComponent(nom);
    const tag = CFG.amazonTag ? '&tag=' + encodeURIComponent(CFG.amazonTag) : '';
    const n = nom.charAt(0).toUpperCase() + nom.slice(1);
    return { nom: n, pour: 'Conseillé par la pharmacienne', forme: 'boite', c1: t[0], c2: t[1], photo: '',
             url: 'https://www.amazon.fr/s?k=' + q + tag, aff: !!CFG.amazonTag, key: 'IA: ' + n, marchand: 'Amazon' };
  }
  function ouvrirRayon(r) {
    rayonCourant = r;
    $('rayon-nom').textContent = r.titre;
    $('rayon-produits').innerHTML = r.produits.slice(0, 4).map(p =>
      `<a class="prod" href="#" data-ajout="${esc(p.nom)}">${objet3d(p)}<span class="prod__nom">${esc(p.nom)}</span><span class="prod__pour">${esc(CFG.borne && p.emplacement ? '📍 ' + p.emplacement : p.pour)}</span><span class="prod__cta">${esc(CFG.cta)} ›</span></a>`).join('');
    const tout = $('rayon-tout');
    if (r.produits.length > 4) { tout.hidden = false; tout.textContent = `Voir tout le rayon (${r.produits.length} produits) ›`; } else tout.hidden = true;
    rayon.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => rayon.classList.add('ouvert')));
    if (window.__proRayon) window.__proRayon(r); else $('tiroir-produits').innerHTML = `<p><b>${esc(r.titre)}</b></p><div class="liste">` + r.produits.map(p =>
      `<a ${lienProduit(p, 'tiroir')}>${p.img ? `<img class="vignette" src="${esc(p.img)}" alt="" loading="lazy">` : p.photo ? `<img class="vignette" src="${esc(p.photo)}?w=96&h=96&fit=crop&q=60&auto=format" alt="" loading="lazy">` : ''}<span class="liste__txt">${esc(p.nom)}<br><small>${esc(p.pour)}</small></span><span>${esc(p.marchand)} ›</span></a>`).join('') + '</div>';
    track('rayon-open', { rayon: r.id });
  }
  $('rayon-tout').addEventListener('click', () => { $('tiroir').classList.add('ouvert'); setTimeout(() => $('tiroir-produits').scrollIntoView({ behavior: 'smooth', block: 'start' }), 350); track('rayon-tout'); });
  function fermerRayon() { rayon.classList.remove('ouvert'); setTimeout(() => { if (!rayon.classList.contains('ouvert')) rayon.hidden = true; }, 500); }
  document.querySelector('.rayon__fermer').addEventListener('click', fermerRayon);


  // ---------- vrais produits : Open Beauty Facts (base ouverte, ~80 000 cosmétiques ; données ODbL, photos CC BY-SA)
  const OBF_VIDES = new Set(['creme', 'soin', 'pour', 'avec', 'sans', 'gel', 'huile', 'serum', 'les', 'des', 'aux', 'peau', 'visage', 'spf']);
  const NON_COSMETIQUE = /thermom|bouillotte|tisane|infusion|miel|magnesium|vitamine|probiot|gelee royale|complement|mouchoir|humidificat|purificat|housse|coussin|culotte|chaussette|contention|trousse|pansement|compresse|moustiquaire|tire-tique|peigne|preservatif|bouchon|masque chirurg|brosse|rape|lime|gant|semelle|lunette/;
  async function vraisProduits(termes) {
    if (CFG.pro) return []; // Pro : pas de produits externes
    const court = t => { const m = mots(t).filter(w => !/^\d+$/.test(w) && !['spf', 'jour', 'nuit', 'les', 'des', 'aux', 'pour', 'avec', 'acide'].includes(w));
      const tete = m[0]; const reste = m.slice(1).filter(w => !OBF_VIDES.has(w)).slice(0, 2); return [tete].concat(reste).join(' '); };
    const q = [...new Set(termes.map(t => norm(t)).filter(t => !NON_COSMETIQUE.test(t)).map(court).filter(Boolean))].slice(0, 3);
    const out = [];
    for (const terme of q) {
      const cle = 'obf:' + terme; let prods = null;
      try { prods = JSON.parse(sessionStorage.getItem(cle) || 'null'); } catch (_) {}
      if (!prods) {
        try {
          const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 4000);
          const r = await fetch('https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=24&lc=fr&cc=fr&fields=code,product_name,product_name_fr,brands,image_front_url,countries_tags&search_terms=' + encodeURIComponent(terme), { signal: ctl.signal });
          clearTimeout(to); prods = (await r.json()).products || [];
          try { sessionStorage.setItem(cle, JSON.stringify(prods)); } catch (_) {}
        } catch (_) { prods = []; }
      }
      const cles = mots(terme).filter(w => !OBF_VIDES.has(w)).map(w => w.slice(0, 5));
      prods.filter(p => p.image_front_url && (p.product_name_fr || p.product_name) && p.brands)
        .filter(p => !cles.length || cles.some(k => norm(p.product_name_fr || p.product_name).includes(k)))
        .sort((a, b) => ((b.countries_tags || []).includes('en:france') ? 1 : 0) - ((a.countries_tags || []).includes('en:france') ? 1 : 0))
        
        .slice(0, q.length > 1 ? 3 : 6).forEach(p => {
          const marque = String(p.brands).split(',')[0].trim();
          let nom = String(p.product_name_fr || p.product_name).trim();
          if (norm(nom).startsWith(norm(marque))) nom = nom.slice(marque.length).replace(/^[\s\-–:·]+/, '');
          nom = nom.replace(/\s*-\s*\d+\s*ml\b.*$/i, '').replace(/\s+/g, ' ').trim(); nom = nom.charAt(0).toUpperCase() + nom.slice(1);
          if (out.some(x => x.nom === nom)) return;
          const tag = CFG.amazonTag ? '&tag=' + encodeURIComponent(CFG.amazonTag) : '';
          out.push({ nom, pour: marque, forme: 'boite', c1: '#1f5c44', c2: '#e9f4f0', photo: '', img: p.image_front_url,
            url: 'https://www.amazon.fr/s?k=' + encodeURIComponent(marque + ' ' + nom) + tag, aff: !!CFG.amazonTag,
            key: 'OBF: ' + p.code, marchand: 'Amazon', source: 'obf' });
        });
    }
    return out;
  }

  // ---------- réponse
  function rendu(r, question) {
    const n = r.niveau || 'question', l = NIV[n]; let h = '';
    if (l) h += `<span class="niv niv--${l[0]}">${l[1]}</span><br>`;
    h += esc(r.message);
    if (n === 'urgence') h += `<a class="urgbox" href="tel:15">📞 Appelez le 15 (ou le 112)</a>`;
    const p = (r.produits || []).filter(Boolean);
    if (p.length && n !== 'urgence') h += `<p class="pistes">À évoquer avec votre pharmacien</p><div class="prods">${p.map(x => '<span>' + esc(x) + '</span>').join('')}</div>`;
    if (r.conseil) h += `<div class="conseil">💡 ${esc(r.conseil)}</div>`;
    let rr = null;
    if (n !== 'rouge' && n !== 'urgence') {
      const para = (r.parapharmacie || []).filter(x => typeof x === 'string' && x.trim()).slice(0, 4);
      const contexte = HIST.filter(m => m.role === 'user').slice(-3).map(m => m.content).join(' ') + ' ' + question + ' ' + (r.message || '') + ' ' + (r.conseil || '') + ' ' + para.join(' ');
      const trouves = rayonsPour(contexte);
      const liste = [], ajoute = p => { if (p && !liste.some(q => q.nom === p.nom)) liste.push(p); };
      ajoute(partenairePour(question));
      para.forEach((x, i) => { const tp = trouverProduit(x); ajoute(estPartenaire(tp) ? tp : (partenairePour(x) || tp || generique(x.trim(), i))); });
      trouves.slice(0, 2).forEach(rx => rx.produits.forEach(ajoute));
      const tri = partenairesDabord(liste); liste.length = 0; tri.forEach(p => liste.push(p));
      if (!liste.length && RAYON_BASE) RAYON_BASE.produits.forEach(ajoute);
      const principal = trouves[0] || (para.length ? null : RAYON_BASE);
      if (liste.length) rr = { id: principal ? principal.id : 'ia', titre: principal ? principal.titre : 'conseillé pour vous', produits: liste };
      if (rr) h += `<button type="button" class="voir-rayon">Voir les produits conseillés ›</button>`;
    }
    if (n !== 'question') h += `<div class="disc">${DISC}</div>`;
    montrer(h);
    if (rr) {
      const termes = (r.parapharmacie || []).filter(x => typeof x === 'string' && x.trim());
      const base = rr, monSeq = ++seqRayon;
      const t = setTimeout(() => { if (monSeq === seqRayon) ouvrirRayon(base); }, 700);
      vraisProduits(termes.length ? termes : [base.titre]).then(vrais => {
        if (!vrais.length || monSeq !== seqRayon) return;
        const parts = base.produits.filter(estPartenaire), autres = base.produits.filter(p => !estPartenaire(p) && !vrais.some(v => v.nom === p.nom));
        const fusion = { ...base, produits: parts.concat(vrais.slice(0, Math.max(0, 4 - parts.length)), autres, vrais.slice(Math.max(0, 4 - parts.length))) };
        clearTimeout(t); ouvrirRayon(fusion);
      });
    } else { seqRayon++; fermerRayon(); }
    let s = r.message || '';
    if (p.length && n !== 'urgence') s += ' À évoquer avec votre pharmacien : ' + p.join(', ') + '.';
    if (r.conseil) s += ' ' + r.conseil;
    dire(s);
    track('lea-answer', { niveau: n, rayon: rr ? rr.id : 'aucun' });
  }
  bulle.addEventListener('click', e => { if (e.target.closest('.voir-rayon') && rayonCourant) ouvrirRayon(rayonCourant); });
  const lire = t => { const m = String(t || '').match(/\{[\s\S]*\}/); if (!m) throw 0; return JSON.parse(m[0]); };

  async function repondre(x) {
    x = String(x || '').trim(); if (!x || occupe) return;
    occupe = true; aParle = true; taire(); if (window.__pauseEcoute) window.__pauseEcoute(); fermerRayon();
    $('vous').textContent = '« ' + x + ' »'; HIST.push({ role: 'user', content: x });
    montrer('<span class="points"><span></span><span></span><span></span></span> <span style="font-size:14px;color:#6d7a72">Je réfléchis…</span>');
    track('lea-question');
    try {
      const d = CFG.demo ? await CFG.demo(x, HIST) : await (async () => {
        const res = await fetch(CFG.api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: HIST.slice(-14), pharmacie: CFG.id || '' }) });
        if (!res.ok) throw new Error(res.status); return res.json(); })(); let r;
      try { r = lire(d.text); } catch (_) { r = { niveau: 'question', message: String(d.text || '').slice(0, 600) }; }
      HIST.push({ role: 'assistant', content: r.message || '' }); rendu(r, x);
    } catch (_) {
      HIST.pop();
      montrer("Désolée, je n'arrive pas à vous répondre pour le moment. Réessayez dans un instant.<div class='disc'>En cas d'urgence : 15 ou 112.</div>");
    }
    occupe = false;
    if (!parleEnCours && window.__reprendreEcoute) window.__reprendreEcoute();
  }
  $('f').addEventListener('submit', e => { e.preventDefault(); const q = $('q'); const v = q.value; q.value = ''; q.blur(); repondre(v); });
  // Question pré-remplie depuis une page du site (/?q=...)
  try { const qp = new URLSearchParams(location.search).get('q');
    if (qp) { history.replaceState(null, '', location.pathname + '#lea'); setTimeout(() => repondre(qp.slice(0, 300)), 900); } } catch (_) {}
  $('puces').addEventListener('click', e => { const b = e.target.closest('.puce'); if (b) { track('lea-chip', { q: b.dataset.q }); repondre(b.dataset.q); } });

  // ---------- micro : écoute en continu (on parle, ça part tout seul), bouton pour couper l'écoute
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, micro = $('micro');
  if (SR) {
    const r = new SR(); r.lang = 'fr-FR'; r.interimResults = true; r.continuous = false;
    let ecoute = true, actif = false, fin = '', bloque = false, entend = false, demarre = false;
    try { ecoute = localStorage.getItem('mp-ecoute') !== '0'; } catch (_) {}
    micro.hidden = false;
    // États du bouton : un texte clair + une couleur, mis à jour en continu
    const ETATS = {
      ecoute:  ["Je vous écoute", "Le micro est ouvert : parlez. Touchez pour couper le micro."],
      entend:  ["Je vous entends…", "Vous parlez : la question part toute seule quand vous vous arrêtez."],
      pause:   ["Elle répond…", "Micro en pause pendant la réponse. Touchez pour l'interrompre et parler."],
      coupe:   ["Micro coupé", "Le micro est coupé. Touchez pour parler à la pharmacienne."],
      attente: ["Parler", "Touchez pour parler à la pharmacienne (votre navigateur demandera l'accès au micro)."],
    };
    const etat = () => !ecoute ? 'coupe' : actif ? (entend ? 'entend' : 'ecoute') : !demarre || bloque ? 'attente' : (occupe || parleEnCours) ? 'pause' : 'ecoute';
    const majMicro = () => {
      const e = etat(); if (micro.dataset.etat === e) return;
      micro.dataset.etat = e; micro.querySelector('.micro__txt').textContent = ETATS[e][0];
      micro.title = ETATS[e][1]; micro.setAttribute('aria-label', ETATS[e][0] + '. ' + ETATS[e][1]);
      micro.setAttribute('aria-pressed', String(e === 'ecoute' || e === 'entend'));
    };
    setInterval(majMicro, 250);
    const demarrer = () => {
      if (!ecoute || bloque || actif || occupe || parleEnCours || document.hidden) return;
      try { fin = ''; entend = false; r.start(); actif = true; demarre = true; majMicro(); if (!$('vous').textContent || /écoute|micro/i.test($('vous').textContent)) $('vous').textContent = ''; } catch (_) {}
    };
    const arreter = () => { if (actif) { try { r.abort(); } catch (_) {} } actif = false; entend = false; majMicro(); };
    window.__pauseEcoute = arreter;
    window.__reprendreEcoute = () => setTimeout(demarrer, 400);
    r.onspeechstart = () => { entend = true; majMicro(); };
    r.onspeechend = () => { entend = false; majMicro(); };
    r.onresult = e => { entend = true; let part = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += e.results[i][0].transcript + ' '; else part += e.results[i][0].transcript; } $('vous').textContent = '« ' + (fin + part).trim() + ' »'; };
    r.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { bloque = true; demarre = false; $('vous').textContent = "Le micro n'est pas autorisé : touchez « Parler » puis acceptez, ou écrivez votre question."; }
    };
    r.onend = async () => {
      actif = false; entend = false; majMicro();
      const t = fin.trim(); fin = '';
      if (t && ecoute) { await repondre(t); if (!son || !parleEnCours) window.__reprendreEcoute(); }
      else window.__reprendreEcoute();
    };
    const memo = v => { try { localStorage.setItem('mp-ecoute', v ? '1' : '0'); } catch (_) {} };
    micro.addEventListener('click', () => {
      const e = etat(); bloque = false;
      if (e === 'ecoute' || e === 'entend') {          // micro ouvert → on le coupe
        ecoute = false; memo(false); arreter(); $('vous').textContent = 'Micro coupé. Touchez « Micro coupé » pour reparler, ou écrivez.';
      } else {                                          // coupé, en attente ou pendant la réponse → on parle
        ecoute = true; memo(true); taire(); $('vous').textContent = ''; setTimeout(demarrer, 150);
      }
      track('ecoute-toggle', { on: ecoute ? 'oui' : 'non', depuis: e });
      majMicro();
    });
    // 1re interaction : autorise le micro et la voix (règles des navigateurs)
    const premiere = ev => { if (ev && ev.target && ev.target.closest && ev.target.closest('#micro')) return; bloque = false; demarrer(); };
    document.addEventListener('pointerdown', premiere, { once: true });
    document.addEventListener('keydown', premiere, { once: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) arreter(); else window.__reprendreEcoute(); });
    majMicro(); setTimeout(demarrer, 800);
  }

  // ---------- nouvelle visite
  const accueil = () => montrer(esc(ACCUEIL) + "<div class='disc'>Je suis une intelligence artificielle : je ne pose pas de diagnostic et ne remplace pas un professionnel de santé.</div>");
  $('reset').addEventListener('click', () => { taire(); HIST = []; $('vous').textContent = ''; fermerRayon(); accueil(); });
  // Bonjour à l'oral : tout de suite si le navigateur l'autorise, sinon au premier geste du visiteur
  let bonjourDit = false;
  const direBonjour = () => { if (CFG.pro) return; // Pro : bonjour géré par pro.js (borne : après « Commencer » ; site : par le widget)
    if (bonjourDit || HIST.length || !son) return; bonjourDit = true; dire(ACCUEIL); };
  const bonjourGeste = () => {
    document.removeEventListener('pointerdown', bonjourGeste, true); document.removeEventListener('keydown', bonjourGeste, true);
    if (!voixOk) { bonjourDit = false; setTimeout(() => { if (!occupe) direBonjour(); }, 250); }
  };
  document.addEventListener('pointerdown', bonjourGeste, true); document.addEventListener('keydown', bonjourGeste, true);
  setTimeout(() => { if (!HIST.length) { accueil(); direBonjour(); } }, 500);

  // ---------- Pro : réservation / liste, borne (voir pro.js)
  if (window.__proInit) window.__proInit({ $, esc, taire, fermerRayon, accueil, ouvrirRayon, dire, boucheOn, boucheOff });
})();
