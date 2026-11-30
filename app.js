/* Aubertin & Sorel — interactions.
   Règle 7 : le script bascule des classes. Tout le contenu éditorial (domaines, avocats, créneaux)
   est dans la page ; seules les dates du calendrier sont générées, car elles dépendent du jour de la visite.
   Sélection par classe, jamais par id. */

var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Menu mobile de la maquette (WordPress utilise son bloc Navigation) ---------- */
(function () {
  var entete = document.querySelector('.entete');
  var bouton = document.querySelector('.menu-bouton');
  if (!entete || !bouton) return;
  bouton.addEventListener('click', function () {
    var ouvert = entete.classList.toggle('est-ouvert');
    bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    bouton.textContent = ouvert ? 'Fermer' : 'Menu';
  });
})();

/* ---------- Rendre cliquable un paragraphe ou un groupe (clavier compris) ---------- */
function cliquable(el, action) {
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.addEventListener('click', function (e) { if (e.target.closest('a')) return; action(); });
  el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(); } });
}

/* ---------- Trouver votre avocat : le filtre estompe les profils hors domaine ---------- */
(function () {
  var filtres = [].slice.call(document.querySelectorAll('.filtre'));
  var avocats = [].slice.call(document.querySelectorAll('.avocats .avocat'));
  if (!filtres.length || !avocats.length) return;
  filtres.forEach(function (f) {
    var domaine = (f.className.match(/filtre-([a-z]+)/) || [])[1] || null;
    cliquable(f, function () {
      filtres.forEach(function (x) { x.classList.toggle('est-actif', x === f); x.setAttribute('aria-pressed', x === f ? 'true' : 'false'); });
      avocats.forEach(function (a) { a.classList.toggle('est-estompe', !!domaine && !a.classList.contains('dom-' + domaine)); });
    });
  });
})();

/* ---------- Apparitions au défilement ---------- */
(function () {
  if (reduit || !('IntersectionObserver' in window)) return; // tout reste visible, sans mouvement
  document.documentElement.classList.add('anime');
  var effets = {
    'a-monter': '.tete-section, .chiffre, .expertises-colonne, .avocat, .locaux-texte, .jalon, .parole-citation, .parole-signature, .parole-texte,' +
                ' .rdv-cta-texte, .barre-resa, .pied-haut, .pied-signature, .boucle-articles .wp-block-post, .articles-recents-tete, .article-encart,' +
                ' .titre-page, .chapo, .domaine, .formule, .faq-question, .bloc-texte, .membre, .valeur, .garantie, .etape',
    'a-glisser': '.recit-photo, .deontologie-photo, .locaux-carte',
    'a-rideau': '.bandeau, .page-photo, .locaux-photo'
  };
  var cibles = new Map();
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target);
      (cibles.get(e.target) || []).forEach(function (el) { el.classList.add('est-visible'); });
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  Object.keys(effets).forEach(function (classe) {
    document.querySelectorAll(effets[classe]).forEach(function (el) {
      if (el.matches('.a-monter, .a-glisser, .a-rideau, .a-eclore')) return;
      el.classList.add(classe);
      var observe = classe === 'a-rideau' ? el.parentElement : el; // un élément masqué par clip-path s'observe par son parent
      if (!cibles.has(observe)) { cibles.set(observe, []); obs.observe(observe); }
      cibles.get(observe).push(el);
    });
  });
})();

/* ---------- Parallaxe de la grande image du héros ---------- */
(function () {
  var hero = document.querySelector('.hero');
  if (!hero || reduit) return;
  var attente = false;
  window.addEventListener('scroll', function () {
    if (attente) return;
    attente = true;
    requestAnimationFrame(function () {
      attente = false;
      var y = window.scrollY;
      if (y < hero.offsetHeight + 200) hero.style.setProperty('--hero-y', Math.round(y * 0.35));
    });
  }, { passive: true });
})();

/* ---------- En-tête : la pilule s'opacifie dès qu'on quitte le haut de page ---------- */
(function () {
  var entete = document.querySelector('.entete');
  if (!entete) return;
  function maj() { entete.classList.toggle('est-defile', window.scrollY > 40); }
  window.addEventListener('scroll', maj, { passive: true });
  maj();
})();

/* ---------- Manifeste : le texte s'éclaire ligne à ligne pendant le défilement ---------- */
(function () {
  var texte = document.querySelector('.manifeste-texte');
  if (!texte || reduit) return;
  var attente = false;
  function maj() {
    attente = false;
    var r = texte.getBoundingClientRect(), h = window.innerHeight;
    var p = Math.min(1, Math.max(0, (h * 0.82 - r.top) / (r.height + h * 0.3)));
    texte.style.setProperty('--p', p.toFixed(3));
  }
  window.addEventListener('scroll', function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
  maj();
})();

/* ---------- Expertises : la liste collante suit la carte au centre de l'écran ---------- */
(function () {
  var cartes = [].slice.call(document.querySelectorAll('.expertises .expertise'));
  var items = [].slice.call(document.querySelectorAll('.expertises-index .index-item'));
  if (!cartes.length || !items.length) return;
  // expertise-travail → travail ; index-item index-travail → travail (la classe générique index-item est ignorée)
  function cleDe(el, prefixe) { return ((el.className.match(new RegExp('(?:^|\\s)' + prefixe + '-(?!item\\b)([a-z]+)')) || [])[1]) || null; }
  function activer(cle) {
    cartes.forEach(function (c) { c.classList.toggle('est-actif', cleDe(c, 'expertise') === cle); });
    items.forEach(function (i) { i.classList.toggle('est-actif', cleDe(i, 'index') === cle); });
  }
  items.forEach(function (i) {
    cliquable(i, function () {
      var c = cartes.find(function (x) { return cleDe(x, 'expertise') === cleDe(i, 'index'); });
      if (c) c.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
    });
  });
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('synchro');
  activer(cleDe(cartes[0], 'expertise'));
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) { if (e.isIntersecting) activer(cleDe(e.target, 'expertise')); });
  }, { rootMargin: '-45% 0px -45% 0px' });
  cartes.forEach(function (c) { obs.observe(c); });
})();

/* ---------- Appel final : l'image de fond glisse plus lentement que la page ---------- */
(function () {
  var cta = document.querySelector('.rdv-cta');
  if (!cta || reduit || !cta.querySelector('.rdv-cta-photo')) return;
  var attente = false;
  function maj() {
    attente = false;
    var r = cta.getBoundingClientRect(), h = window.innerHeight;
    if (r.bottom < 0 || r.top > h) return;
    cta.style.setProperty('--cta-y', Math.round((r.top + r.height / 2 - h / 2) * -0.12));
  }
  window.addEventListener('scroll', function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
  maj();
})();

/* ---------- Compteurs : de 0 au chiffre écrit dans la page ---------- */
(function () {
  var compteurs = document.querySelectorAll('.compteur');
  if (reduit || !compteurs.length || !('IntersectionObserver' in window)) return;
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target);
      var el = e.target, cible = +el.getAttribute('data-cible'), debut = null;
      function pas(t) {
        if (debut === null) debut = t;
        var k = Math.min(1, (t - debut) / 1600);
        el.textContent = Math.round(cible * (1 - Math.pow(1 - k, 3))).toLocaleString('fr-FR');
        if (k < 1) requestAnimationFrame(pas);
      }
      requestAnimationFrame(pas);
    });
  }, { threshold: 0.6 });
  compteurs.forEach(function (el) {
    var n = parseInt(el.textContent.replace(/\D/g, ''), 10);
    if (isNaN(n)) return;
    el.setAttribute('data-cible', n);
    el.textContent = '0';
    obs.observe(el);
  });
})();

/* ---------- Frise du parcours : la ligne se remplit, les jalons s'allument ---------- */
(function () {
  var frise = document.querySelector('.frise');
  if (!frise) return;
  var jalons = [].slice.call(frise.querySelectorAll('.jalon'));
  if (reduit) { jalons.forEach(function (j) { j.classList.add('est-allume'); }); return; }
  var attente = false;
  function maj() {
    attente = false;
    var r = frise.getBoundingClientRect(), h = window.innerHeight;
    var p = Math.min(1, Math.max(0, (h * 0.85 - r.top) / (h * 0.5)));
    frise.style.setProperty('--frise', p.toFixed(3));
    jalons.forEach(function (j, i) { j.classList.toggle('est-allume', p >= i / (jalons.length - 1) - 0.001); });
  }
  window.addEventListener('scroll', function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
  maj();
})();

/* ---------- Calendrier : outils communs ---------- */
var Agenda = (function () {
  var JOURS_OUVERTS = [1, 2, 3, 4, 5]; // lundi → vendredi
  var NOMS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  var NOMS_LONGS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); }
  function minutes(t) { var m = /(\d{1,2})\s*h\s*(\d{2})?/.exec(t); return m ? (+m[1]) * 60 + (+(m[2] || 0)) : 0; }
  function jours(n) {
    var l = [], d = new Date(); d.setHours(0, 0, 0, 0);
    for (var i = 0; i < n; i++) { var j = new Date(d); j.setDate(d.getDate() + i); l.push(j); }
    return l;
  }
  function ouvert(d) { return JOURS_OUVERTS.indexOf(d.getDay()) !== -1; }
  // disponibilités simulées pour la démonstration : stables pour une date, un avocat et un créneau donnés
  function pris(d, creneau, avocat) {
    var cle = iso(d) + creneau + (avocat || ''), h = 7;
    for (var i = 0; i < cle.length; i++) h = (h * 31 + cle.charCodeAt(i)) % 997;
    var now = new Date();
    if (iso(d) === iso(now) && minutes(creneau) <= now.getHours() * 60 + now.getMinutes() + 120) return true;
    var demain = new Date(now); demain.setDate(now.getDate() + 1);
    return h % 100 < (iso(d) === iso(demain) ? 70 : 42);
  }
  return { ouvert: ouvert, pris: pris, jours: jours, iso: iso, minutes: minutes, NOMS: NOMS, NOMS_LONGS: NOMS_LONGS, MOIS: MOIS, MOIS_LONGS: MOIS_LONGS };
})();

/* Bandeau « Rendez-vous » : les cinq prochains jours ouvrés, avec le nombre de créneaux libres */
(function () {
  var conteneur = document.querySelector('.barre-jours');
  var lien = document.querySelector('.barre-lien a');
  if (!conteneur || !lien) return;
  var base = lien.getAttribute('href');
  var CRENEAUX = ['9 h 00', '9 h 45', '10 h 30', '11 h 15', '14 h 00', '14 h 45', '15 h 30', '16 h 15', '17 h 00', '17 h 45'];
  var html = '', n = 0;
  Agenda.jours(14).forEach(function (d) {
    if (n >= 5 || !Agenda.ouvert(d)) return;
    var libres = CRENEAUX.filter(function (c) { return !Agenda.pris(d, c); }).length;
    if (!libres) return;
    html += '<a class="mini-jour" style="--i:' + n + '" href="' + base + '?jour=' + Agenda.iso(d) + '"><span class="jour-nom">' + Agenda.NOMS[d.getDay()] +
            '</span><span class="jour-num">' + d.getDate() + '</span><span class="jour-mois">' + Agenda.MOIS[d.getMonth()] + '</span><span class="jour-dispo">' + libres + ' créneau' + (libres > 1 ? 'x' : '') + '</span></a>';
    n++;
  });
  conteneur.innerHTML = html;
})();

/* ---------- Page Rendez-vous : besoin → avocat → créneau → coordonnées ---------- */
(function () {
  var section = document.querySelector('.resa');
  var bande = section && section.querySelector('.resa-jours');
  if (!bande) return;
  document.documentElement.classList.add('resa-active');

  var $ = function (s) { return section.querySelector(s); };
  var $$ = function (s) { return [].slice.call(section.querySelectorAll(s)); };
  var etapes = { besoin: $('.etape-besoin'), avocat: $('.etape-avocat'), creneau: $('.etape-creneau'), infos: $('.etape-infos') };
  var besoins = $$('.besoins .choix'), avocats = $$('.choix-avocat'), modes = $$('.mode'), creneaux = $$('.creneau');
  var recap = $('.resa-recap'), recapInitial = recap ? recap.textContent : '', mois = $('.resa-mois');
  var form = $('form');
  var etat = { besoin: null, avocat: null, mode: null, jour: null, creneau: null };

  // la clé d'un élément vient de sa classe : choix-famille → famille, avocat-sorel → sorel
  function cle(el, prefixe) {
    var c = [].slice.call(el.classList).find(function (x) { return x.indexOf(prefixe + '-') === 0 && x !== prefixe + '-photo'; });
    return c ? c.slice(prefixe.length + 1) : null;
  }
  function texte(el, sel) { var t = sel ? el.querySelector(sel) : el; return t ? t.textContent.trim() : ''; }
  function choisir(liste, el) {
    liste.forEach(function (x) { x.classList.toggle('est-choisi', x === el); x.setAttribute('aria-pressed', x === el ? 'true' : 'false'); });
  }

  // 3 · les vingt-huit prochains jours (ouvert du lundi au vendredi)
  var dates = Agenda.jours(28);
  bande.innerHTML = dates.map(function (d, i) {
    var ferme = !Agenda.ouvert(d);
    return '<button type="button" class="jour" style="--i:' + Math.min(i, 12) + '" data-date="' + Agenda.iso(d) + '"' + (ferme ? ' disabled' : '') +
      ' aria-label="' + Agenda.NOMS_LONGS[d.getDay()] + ' ' + d.getDate() + ' ' + Agenda.MOIS_LONGS[d.getMonth()] + (ferme ? ', fermé' : '') + '">' +
      '<span class="jour-nom">' + Agenda.NOMS[d.getDay()] + '</span><span class="jour-num">' + d.getDate() + '</span><span class="jour-mois">' +
      (ferme ? 'fermé' : Agenda.MOIS[d.getMonth()]) + '</span></button>';
  }).join('');
  var jours = [].slice.call(bande.querySelectorAll('.jour'));

  function majMois() {
    var g = bande.getBoundingClientRect().left;
    var premier = jours.find(function (b) { return b.getBoundingClientRect().right > g + 20; }) || jours[0];
    var d = new Date(premier.getAttribute('data-date') + 'T12:00');
    if (mois) mois.textContent = Agenda.MOIS_LONGS[d.getMonth()] + ' ' + d.getFullYear();
  }
  bande.addEventListener('scroll', function () { requestAnimationFrame(majMois); }, { passive: true });
  majMois();
  var prec = $('.jours-prec'), suiv = $('.jours-suiv');
  function pas() { return Math.max(200, bande.clientWidth - 100); }
  if (prec) prec.addEventListener('click', function (e) { e.preventDefault(); bande.scrollBy({ left: -pas(), behavior: 'smooth' }); });
  if (suiv) suiv.addEventListener('click', function (e) { e.preventDefault(); bande.scrollBy({ left: pas(), behavior: 'smooth' }); });
  // glisser à la souris (au doigt, le défilement natif suffit)
  var tire = null;
  bande.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') tire = { x: e.clientX, depart: bande.scrollLeft, bouge: false }; });
  window.addEventListener('pointermove', function (e) {
    if (!tire) return;
    var dx = e.clientX - tire.x;
    if (Math.abs(dx) > 4) { tire.bouge = true; bande.classList.add('est-tire'); }
    if (tire.bouge) bande.scrollLeft = tire.depart - dx;
  });
  window.addEventListener('pointerup', function () {
    if (tire && tire.bouge) bande.addEventListener('click', function bloque(e) { e.stopPropagation(); e.preventDefault(); bande.removeEventListener('click', bloque, true); }, true);
    tire = null; bande.classList.remove('est-tire');
  });

  function verrouiller() {
    etapes.avocat.classList.toggle('est-verrouillee', !etat.besoin);
    etapes.creneau.classList.toggle('est-verrouillee', !(etat.besoin && etat.avocat));
    etapes.infos.classList.toggle('est-verrouillee', !(etat.besoin && etat.avocat && etat.jour && etat.creneau));
    etapes.besoin.classList.toggle('est-faite', !!etat.besoin);
    etapes.avocat.classList.toggle('est-faite', !!(etat.besoin && etat.avocat));
    etapes.creneau.classList.toggle('est-faite', !!(etat.jour && etat.creneau));
  }
  function majCreneaux() {
    var d = etat.jour ? new Date(etat.jour + 'T12:00') : null;
    creneaux.forEach(function (c) {
      var p = d ? Agenda.pris(d, c.textContent, etat.avocat && cle(etat.avocat, 'avocat')) : false;
      c.classList.toggle('est-pris', p);
      c.setAttribute('tabindex', p ? '-1' : '0');
      if (p && c.classList.contains('est-choisi')) { c.classList.remove('est-choisi'); etat.creneau = null; }
    });
  }
  function majRecap() {
    if (!recap) return;
    if (!(etat.besoin && etat.avocat && etat.jour && etat.creneau)) { recap.textContent = recapInitial; recap.classList.remove('est-pret'); return; }
    var d = new Date(etat.jour + 'T12:00');
    recap.textContent = texte(etat.avocat, '.choix-avocat-nom') + ' · ' + Agenda.NOMS_LONGS[d.getDay()] + ' ' + d.getDate() + ' ' +
      Agenda.MOIS_LONGS[d.getMonth()] + ' à ' + texte(etat.creneau) + ' · ' + (etat.mode ? texte(etat.mode).toLowerCase() : '');
    recap.classList.add('est-pret');
  }
  function remplir() { // recopie dans les champs du formulaire (Contact Form 7 dans WordPress), même ordre que les options
    function option(nom, index) { var s = form && form.querySelector('[name="' + nom + '"]'); if (s && index >= 0 && s.options[index]) s.selectedIndex = index; }
    option('besoin', besoins.indexOf(etat.besoin));
    option('avocat', avocats.indexOf(etat.avocat));
    option('mode', modes.indexOf(etat.mode));
    var date = form && form.querySelector('[name="date"]'); if (date) date.value = etat.jour || '';
    var h = form && form.querySelector('[name="heure"]');
    if (h && etat.creneau) [].forEach.call(h.options, function (o, i) { if (o.text.trim() === texte(etat.creneau)) h.selectedIndex = i; });
  }
  function suivante(el) { var r = el.getBoundingClientRect(); if (r.top > window.innerHeight * 0.7) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function tout() { verrouiller(); majCreneaux(); majRecap(); remplir(); }

  // 1 · besoin : seuls les avocats du domaine restent sélectionnables
  function choisirBesoin(b, sansDefiler) {
    choisir(besoins, b);
    etat.besoin = b;
    var dom = cle(b, 'choix');
    avocats.forEach(function (a) {
      var ok = a.classList.contains('dom-tous') || dom === 'autre' || a.classList.contains('dom-' + dom);
      a.classList.toggle('est-indisponible', !ok);
      a.setAttribute('tabindex', ok ? '0' : '-1');
      if (!ok && a === etat.avocat) { a.classList.remove('est-choisi'); etat.avocat = null; }
    });
    tout();
    if (!sansDefiler) suivante(etapes.avocat);
  }
  besoins.forEach(function (b) { cliquable(b, function () { choisirBesoin(b); }); });

  // 2 · avocat
  function choisirAvocat(a, sansDefiler) {
    choisir(avocats, a); etat.avocat = a; tout();
    if (!sansDefiler) suivante(etapes.creneau);
  }
  avocats.forEach(function (a) { cliquable(a, function () { if (!a.classList.contains('est-indisponible')) choisirAvocat(a); }); });

  // 3 · format, jour, horaire
  modes.forEach(function (m) { cliquable(m, function () { choisir(modes, m); etat.mode = m; majRecap(); remplir(); }); });
  if (modes[0]) { choisir(modes, modes[0]); etat.mode = modes[0]; }
  function choisirJour(j) { choisir(jours, j); etat.jour = j.getAttribute('data-date'); tout(); }
  jours.forEach(function (j) { j.addEventListener('click', function () { choisirJour(j); }); });
  creneaux.forEach(function (c) {
    cliquable(c, function () {
      if (c.classList.contains('est-pris')) return;
      choisir(creneaux, c); etat.creneau = c; tout();
      suivante(etapes.infos);
    });
  });

  // liens entrants : ?avocat=sorel (fiche avocat) et ?jour=AAAA-MM-JJ (bandeau « Rendez-vous »)
  var q = location.search;
  var demandeAvocat = (/[?&]avocat=([a-z]+)/.exec(q) || [])[1];
  var a = demandeAvocat && avocats.find(function (x) { return x.classList.contains('avocat-' + demandeAvocat); });
  if (a) {
    var domaine = cle(a, 'dom');
    var b = besoins.find(function (x) { return x.classList.contains('choix-' + domaine); });
    if (b) choisirBesoin(b, true);
    choisirAvocat(a, true);
  }
  var demandeJour = (/[?&]jour=(\d{4}-\d{2}-\d{2})/.exec(q) || [])[1];
  var j = demandeJour && jours.find(function (x) { return x.getAttribute('data-date') === demandeJour && !x.disabled; });
  if (j) { choisirJour(j); bande.scrollLeft = Math.max(0, j.offsetLeft - bande.offsetLeft - 4); majMois(); }
  tout();

  // envoi : refusé tant qu'une étape manque
  if (form) form.addEventListener('submit', function (e) {
    var manque = !etat.besoin ? etapes.besoin : !etat.avocat ? etapes.avocat : !(etat.jour && etat.creneau) ? etapes.creneau : null;
    if (!manque) {
      if (!form.classList.contains('wpcf7-form')) { // maquette : pas d'envoi réel
        e.preventDefault();
        recap.textContent = 'Demande prête : ' + recap.textContent.replace(/^Demande prête : /, '') + ' (envoi réel dans la version WordPress)';
      }
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    manque.classList.remove('est-alerte'); void manque.offsetWidth; manque.classList.add('est-alerte');
    manque.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, true);
})();
