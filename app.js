// ---------- connexion à la base (clé publique : l'écriture demande ton code) ----------
const SB_URL = 'https://cmsebqqkhcvvotqwmlwd.supabase.co';
const SB_CLE = 'sb_publishable_E_1HTCMOY--LtsPYA_zrpw_4YFdjiom';
const COLONNES = 'id,nom,categorie,quantite,seuil,dessin,lieu,note,lien,photo_le';

async function lire(requete) {
  const r = await fetch(`${SB_URL}/rest/v1/magasin_articles?${requete}`, { headers: { apikey: SB_CLE }, cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function appeler(fonction, args, options = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fonction}`, {
    method: 'POST', headers: { apikey: SB_CLE, 'Content-Type': 'application/json' }, body: JSON.stringify(args), ...options });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// ---------- état ----------
const $ = id => document.getElementById(id);
const memoire = {
  lire(k) { try { return localStorage.getItem(k); } catch { return null; } },
  ecrire(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* navigation privée */ } },
};
let articles = [];
let chargement = 'encours';               // encours | ok | erreur
let jeton = memoire.lire('magasin-jeton');
let filtre = 'tout';
let ouvert = null;                        // article affiché dans la fiche
const photos = new Map();                 // id -> { le, src }
const attente = new Map();                // id -> { delta, minuteur } : +/- pas encore envoyés

const aRacheter = a => a.quantite <= a.seuil;
const normaliser = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const el = (balise, props = {}, ...enfants) => {
  const n = Object.assign(document.createElement(balise), props);
  n.append(...enfants.filter(x => x != null));
  return n;
};
const dessin = cle => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 64 64');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = (DESSINS[cle] || DESSINS.boite).svg;   // contenu fixe de dessins.js
  return s;
};

// ---------- chargement ----------
async function charger() {
  if (attente.size) return;
  try {
    const liste = await lire(`select=${COLONNES}&order=nom`);
    if (attente.size) return;
    articles = liste;
    chargement = 'ok';
    memoire.ecrire('magasin-liste', JSON.stringify(articles));
    afficher();
    chargerPhotos();
  } catch {
    if (chargement !== 'ok') chargement = 'erreur';
    if (articles.length) dire('Pas de connexion. Tu vois la dernière version enregistrée.');
    afficher();
  }
}
async function chargerPhotos() {
  const manque = articles.filter(a => a.photo_le && photos.get(a.id)?.le !== a.photo_le);
  for (let i = 0; i < manque.length; i += 12) {
    const lot = manque.slice(i, i + 12);
    try {
      for (const p of await lire(`select=id,photo,photo_le&id=in.(${lot.map(a => a.id).join(',')})`))
        if (p.photo) photos.set(p.id, { le: p.photo_le, src: p.photo });
      afficher();
    } catch { return; }
  }
}

// ---------- affichage du meuble ----------
// Position des pièces dans le tiroir : [x %, y %, échelle, rotation]
const PILES = {
  1: [[50, 50, 1, 0]],
  2: [[31, 50, .82, -5], [69, 52, .82, 4]],
  3: [[50, 31, .64, 3], [26, 67, .64, -6], [73, 68, .64, 5]],
  4: [[29, 30, .6, -4], [71, 31, .6, 5], [28, 73, .6, 3], [72, 72, .6, -5]],
  5: [[33, 30, .56, -5], [68, 30, .56, 4], [19, 73, .56, 4], [50, 74, .56, -4], [81, 72, .56, 6]],
  6: [[19, 30, .56, -5], [50, 28, .56, 4], [81, 30, .56, -3], [19, 74, .56, 4], [50, 73, .56, -5], [81, 74, .56, 5]],
};
function pile(a, tombe) {
  const boite = el('div', { className: 'pile' });
  const photo = photos.get(a.id);
  if (a.photo_le && photo) { boite.append(el('img', { src: photo.src, alt: '' })); return boite; }
  const places = PILES[Math.min(a.quantite, 6)] || [];
  places.forEach(([x, y, e, r], i) => {
    const s = dessin(a.dessin);
    s.style.cssText = `left:${x}%;top:${y}%;--e:${e};--r:${r}deg`;
    if (tombe && i === places.length - 1) s.classList.add('tombe');
    boite.append(s);
  });
  return boite;
}
const boutonPas = (a, d) => {
  const b = el('button', { type: 'button', textContent: d < 0 ? '−' : '+', disabled: d < 0 && a.quantite === 0 });
  b.setAttribute('aria-label', `${d < 0 ? 'Enlever' : 'Ajouter'} un ${a.nom}`);
  b.dataset.pas = d;
  b.onclick = () => ajuster(a.id, d);
  return b;
};
const texteStock = a => a.quantite === 0 ? 'Épuisé' : aRacheter(a) ? `Plus que ${a.quantite}` : `${a.quantite} en stock`;

function tiroir(a, tombe) {
  const t = el('article', { className: 'tiroir' + (a.quantite ? '' : ' vide') });
  t.dataset.id = a.id;
  const o = el('button', { type: 'button', className: 'ouvrir', onclick: () => ouvrirFiche(a.id) },
    pile(a, tombe), el('span', { className: 'nom', textContent: a.nom }));
  const pied = el('div', { className: 'pied' });
  if (jeton) {
    pied.classList.add('gestion');
    if (a.quantite && aRacheter(a)) pied.classList.add('bas');
    pied.append(boutonPas(a, -1), el('b', { textContent: a.quantite }), boutonPas(a, 1));
  } else if (!a.quantite) pied.append(el('span', { className: 'epuise', textContent: 'Épuisé' }));
  else if (aRacheter(a)) pied.append(el('span', { className: 'bas', textContent: texteStock(a) }));
  else pied.append(el('span', {}, el('b', { textContent: a.quantite }), 'en stock'));
  t.append(o, pied);
  return t;
}
const categories = () => [...new Set(articles.map(a => a.categorie))].sort((a, b) => a.localeCompare(b, 'fr'));

function afficherResume() {
  const pieces = articles.reduce((n, a) => n + a.quantite, 0);
  $('resume').textContent = articles.length ? `${articles.length} article${articles.length > 1 ? 's' : ''}, ${pieces} pièce${pieces > 1 ? 's' : ''} en stock` : '';
}
function afficherFiltres() {
  const n = articles.filter(aRacheter).length;
  const choix = [['tout', 'Tout'], ...(n ? [['racheter', `À racheter (${n})`]] : []), ...categories().map(c => ['c:' + c, c])];
  if (!choix.some(([k]) => k === filtre)) filtre = 'tout';
  $('filtres').replaceChildren(...choix.map(([k, nom]) => {
    const b = el('button', { type: 'button', textContent: nom, onclick: () => { filtre = k; afficher(); } });
    b.setAttribute('aria-pressed', k === filtre);
    return b;
  }));
  $('filtres').hidden = !articles.length;
}
function afficher() {
  afficherResume();
  afficherFiltres();
  $('btnGerer').textContent = jeton ? 'Verrouiller' : 'Gérer';
  $('btnGerer').classList.toggle('ouvert', !!jeton);
  $('barre').hidden = !jeton;

  const mots = normaliser($('recherche').value).split(/\s+/).filter(Boolean);
  const visibles = articles.filter(a => {
    if (filtre === 'racheter' && !aRacheter(a)) return false;
    if (filtre.startsWith('c:') && a.categorie !== filtre.slice(2)) return false;
    const texte = normaliser(`${a.nom} ${a.categorie} ${a.lieu} ${a.note}`);
    return mots.every(m => texte.includes(m));
  });
  const meuble = $('meuble');
  if (!visibles.length) {
    const bloc = el('div', { className: 'rien' });
    if (chargement === 'encours') bloc.append(el('p', { textContent: 'Ouverture du magasin…' }));
    else if (chargement === 'erreur' && !articles.length)
      bloc.append(el('p', { textContent: 'Impossible de lire le stock. Vérifie ta connexion puis réessaie.' }),
        el('button', { type: 'button', className: 'principal', textContent: 'Réessayer', onclick: charger }));
    else if (!articles.length) bloc.append(el('p', { textContent: jeton ? 'Le magasin est vide. Ajoute ton premier article avec le bouton en bas.' : 'Le magasin est vide pour le moment.' }));
    else bloc.append(el('p', { textContent: 'Aucun article ne correspond à cette recherche.' }),
      el('button', { type: 'button', className: 'principal', textContent: 'Tout afficher', onclick: () => { filtre = 'tout'; $('recherche').value = ''; afficher(); } }));
    meuble.replaceChildren(bloc);
    return;
  }
  const parCategorie = Map.groupBy ? Map.groupBy(visibles, a => a.categorie)
    : visibles.reduce((m, a) => m.set(a.categorie, [...(m.get(a.categorie) || []), a]), new Map());
  meuble.replaceChildren(...[...parCategorie.keys()].sort((a, b) => parCategorie.get(b).length - parCategorie.get(a).length || a.localeCompare(b, 'fr')).map(c =>
    el('section', { className: 'rangee' }, el('h2', { textContent: c }),
      el('div', { className: 'tiroirs' }, ...parCategorie.get(c).sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { numeric: true })).map(a => tiroir(a))))));
}

// ---------- + et − ----------
function ajuster(id, d) {
  const a = articles.find(x => x.id === id);
  if (!a || a.quantite + d < 0 || a.quantite + d > 99999) return;
  a.quantite += d;
  rafraichirTiroir(a, d > 0, d);
  const w = attente.get(id) || { delta: 0 };
  clearTimeout(w.minuteur);
  w.delta += d;
  w.minuteur = setTimeout(() => envoyer(id), 450);
  attente.set(id, w);
}
function rafraichirTiroir(a, tombe, pas) {
  const vieux = document.querySelector(`.tiroir[data-id="${a.id}"]`);
  if (vieux) {
    const garder = vieux.contains(document.activeElement) && document.activeElement.dataset.pas;
    const neuf = tiroir(a, tombe);
    vieux.replaceWith(neuf);
    if (garder) (neuf.querySelector(`[data-pas="${pas}"]:not(:disabled)`) || neuf.querySelector('[data-pas]:not(:disabled)'))?.focus({ preventScroll: true });
  }
  if (ouvert === a.id && $('fiche').open) remplirFiche(a);
  afficherResume();
  afficherFiltres();
}
async function envoyer(id, options) {
  const w = attente.get(id);
  if (!w) return;
  clearTimeout(w.minuteur);
  attente.delete(id);
  if (!w.delta) return;
  try {
    const r = await appeler('magasin_ajuster', { p_jeton: jeton, p_id: id, p_delta: w.delta }, options);
    if (!r.ok) return refus(r);
    const a = articles.find(x => x.id === id);
    if (a && !attente.has(id) && a.quantite !== r.quantite) { a.quantite = r.quantite; rafraichirTiroir(a); }
    memoire.ecrire('magasin-liste', JSON.stringify(articles));
  } catch {
    const a = articles.find(x => x.id === id);
    if (a) { a.quantite = Math.max(0, a.quantite - w.delta); rafraichirTiroir(a); }
    dire('Quantité non enregistrée. Vérifie ta connexion et recommence.');
  }
}
function refus(r) {
  if (r.raison === 'session') {
    jeton = null; memoire.ecrire('magasin-jeton', null);
    fermerTout(); charger(); afficher();
    demanderCode();
    erreurAcces('Entre à nouveau ton code pour continuer.');
  } else { dire('Cet article a été supprimé depuis un autre appareil.'); fermerTout(); charger(); }
}

// ---------- fiche ----------
function image(a) {
  const p = photos.get(a.id);
  return a.photo_le && p ? el('img', { src: p.src, alt: `Photo : ${a.nom}` }) : dessin(a.dessin);
}
function remplirFiche(a) {
  $('ficheImage').replaceChildren(image(a));
  $('ficheNom').textContent = a.nom;
  $('ficheEtat').textContent = texteStock(a);
  $('ficheEtat').className = 'etat' + (a.quantite ? '' : ' epuise');
  $('ficheCompteur').hidden = !jeton;
  $('ficheModifier').hidden = !jeton;
  const actif = document.activeElement?.closest?.('#ficheCompteur') && document.activeElement.dataset.pas;
  $('ficheCompteur').replaceChildren(boutonPas(a, -1), el('b', { textContent: a.quantite }), boutonPas(a, 1));
  if (actif) $('ficheCompteur').querySelector(`[data-pas="${actif}"]`)?.focus();
  const infos = [['Catégorie', a.categorie], ['Rangé où', a.lieu], ['Alerte', a.seuil ? `quand il en reste ${a.seuil}` : ''], ['Note', a.note]].filter(([, v]) => v);
  $('ficheInfos').replaceChildren(...infos.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
  const lienOk = /^https?:\/\//i.test(a.lien);
  $('ficheLien').hidden = !lienOk;
  if (lienOk) $('ficheLien').href = a.lien; else $('ficheLien').removeAttribute('href');
}
function ouvrirFiche(id) {
  const a = articles.find(x => x.id === id);
  if (!a) return;
  ouvert = id;
  remplirFiche(a);
  $('fiche').showModal();
  $('fiche').scrollTop = 0;
}

// ---------- ajout et modification ----------
const form = $('formArticle');
let edite = null, dessinChoisi = 'boite', dessinManuel = false, photoNeuve;   // photoNeuve : undefined = inchangée, null = retirée

function ouvrirEdition(a) {
  edite = a || null;
  form.reset();
  $('editionTitre').textContent = a ? "Modifier l'article" : 'Ajouter un article';
  $('btnSupprimer').hidden = !a;
  $('erreurNom').hidden = $('erreurLien').hidden = true;
  const depart = a || { nom: '', categorie: filtre.startsWith('c:') ? filtre.slice(2) : '', quantite: 1, seuil: 0, lieu: '', note: '', lien: '' };
  for (const k of ['nom', 'categorie', 'quantite', 'seuil', 'lieu', 'note', 'lien']) form.elements[k].value = depart[k];
  dessinChoisi = a ? a.dessin : 'boite';
  dessinManuel = !!a;
  photoNeuve = undefined;
  $('plus').open = !!(a && (a.lieu || a.note || a.lien || a.seuil));
  $('listeCategories').replaceChildren(...categories().map(c => el('option', { value: c })));
  $('choixDessins').replaceChildren(...Object.entries(DESSINS).map(([k, d]) => {
    const b = el('button', { type: 'button', title: d.nom, onclick: () => { dessinChoisi = k; dessinManuel = true; if (photoActuelle()) photoNeuve = null; majImage(); } }, dessin(k));
    b.setAttribute('aria-label', d.nom);
    b.dataset.dessin = k;
    return b;
  }));
  majImage(); majSuggestions();
  $('fiche').close();
  $('edition').showModal();
  $('edition').scrollTop = 0;
  $('choixDessins').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('edition').scrollTop = 0;
  if (!a) form.elements.nom.focus();
}
const photoActuelle = () => photoNeuve !== undefined ? photoNeuve : (edite?.photo_le && photos.get(edite.id)?.src) || null;
function majImage() {
  const p = photoActuelle();
  $('apercu').replaceChildren(p ? el('img', { src: p, alt: 'Photo choisie' }) : dessin(dessinChoisi));
  $('retirerPhoto').hidden = !p;
  for (const b of $('choixDessins').children) b.setAttribute('aria-pressed', !p && b.dataset.dessin === dessinChoisi);
}
function majSuggestions() {
  const v = form.elements.categorie.value.trim();
  $('suggestions').replaceChildren(...categories().map(c => {
    const b = el('button', { type: 'button', textContent: c, onclick: () => { form.elements.categorie.value = c; majSuggestions(); } });
    b.setAttribute('aria-pressed', c === v);
    return b;
  }));
}
form.elements.nom.oninput = () => {
  $('erreurNom').hidden = true;
  if (dessinManuel) return;
  dessinChoisi = devinerDessin(form.elements.nom.value);
  majImage();
};
form.elements.categorie.oninput = majSuggestions;
form.elements.lien.oninput = () => { $('erreurLien').hidden = true; };
const entier = champ => Math.min(99999, Math.max(0, Math.round(Number(champ.value)) || 0));
$('editionCompteur').onclick = e => {
  const d = Number(e.target.dataset.pas);
  if (d) form.elements.quantite.value = Math.min(99999, Math.max(0, entier(form.elements.quantite) + d));
};
$('retirerPhoto').onclick = () => { photoNeuve = null; majImage(); };
$('fichierPhoto').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try { photoNeuve = await reduire(f); majImage(); }
  catch { dire("Cette image n'a pas pu être lue. Essaie avec une photo JPEG ou PNG."); }
};
async function reduire(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (const [cote, q] of [[640, .8], [520, .7], [400, .6]]) {
      const k = Math.min(1, cote / Math.max(img.naturalWidth, img.naturalHeight));
      const c = el('canvas', { width: Math.max(1, Math.round(img.naturalWidth * k)), height: Math.max(1, Math.round(img.naturalHeight * k)) });
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0, c.width, c.height);
      const src = c.toDataURL('image/jpeg', q);
      if (src.length < 190000) return src;
    }
    throw new Error('trop lourd');
  } finally { URL.revokeObjectURL(url); }
}
form.onsubmit = async e => {
  e.preventDefault();
  const v = k => form.elements[k].value.trim();
  if (!v('nom')) { $('erreurNom').hidden = false; form.elements.nom.focus(); return; }
  let lien = v('lien');
  if (lien && !/^[a-z][a-z0-9+.-]*:/i.test(lien)) lien = 'https://' + lien;
  if (lien && !/^https?:\/\/\S+$/i.test(lien)) { $('plus').open = true; $('erreurLien').hidden = false; form.elements.lien.focus(); return; }
  const p = { nom: v('nom'), categorie: v('categorie'), quantite: entier(form.elements.quantite), seuil: entier(form.elements.seuil), dessin: dessinChoisi, lieu: v('lieu'), note: v('note'), lien };
  if (edite) p.id = edite.id;
  if (photoNeuve !== undefined) p.photo = photoNeuve;
  const neuf = !edite;
  $('btnEnregistrer').disabled = true;
  try {
    if (edite) await envoyer(edite.id);
    const r = await appeler('magasin_enregistrer', { p_jeton: jeton, p });
    if (!r.ok) return refus(r);
    ranger(r.article, p.photo);
    $('edition').close();
    dire(neuf ? 'Article ajouté' : 'Article enregistré');
  } catch { dire("L'article n'a pas été enregistré. Vérifie ta connexion et recommence."); }
  finally { $('btnEnregistrer').disabled = false; }
};
function ranger(article, photo) {
  if (photo) photos.set(article.id, { le: article.photo_le, src: photo });
  articles = [...articles.filter(a => a.id !== article.id), article];
  memoire.ecrire('magasin-liste', JSON.stringify(articles));
  // L'article qu'on vient d'enregistrer doit rester visible
  if (filtre.startsWith('c:') && filtre.slice(2) !== article.categorie) filtre = 'tout';
  afficher();
  document.querySelector(`.tiroir[data-id="${article.id}"]`)?.scrollIntoView({ block: 'center' });
}
$('btnSupprimer').onclick = async () => {
  const a = edite, photo = photos.get(a.id)?.src;
  $('btnSupprimer').disabled = true;
  try {
    await envoyer(a.id);
    const r = await appeler('magasin_supprimer', { p_jeton: jeton, p_id: a.id });
    if (!r.ok) return refus(r);
    articles = articles.filter(x => x.id !== a.id);
    memoire.ecrire('magasin-liste', JSON.stringify(articles));
    $('edition').close();
    afficher();
    dire(`${a.nom} supprimé`, async () => {
      const p = { id: a.id };
      for (const k of ['nom', 'categorie', 'quantite', 'seuil', 'dessin', 'lieu', 'note', 'lien']) p[k] = a[k];
      if (a.photo_le && photo) p.photo = photo;
      try {
        const r2 = await appeler('magasin_enregistrer', { p_jeton: jeton, p });
        if (!r2.ok) return refus(r2);
        ranger(r2.article, p.photo);
        dire('Article remis en place');
      } catch { dire("L'article n'a pas pu être remis. Vérifie ta connexion."); }
    });
  } catch { dire("L'article n'a pas été supprimé. Vérifie ta connexion et recommence."); }
  finally { $('btnSupprimer').disabled = false; }
};

// ---------- code d'accès ----------
const acces = $('formAcces');
let cleInstallation = null;
const erreurAcces = t => { $('erreurAcces').textContent = t || ''; $('erreurAcces').hidden = !t; };
function demanderCode() {
  acces.reset(); erreurAcces();
  const installe = !!cleInstallation;
  $('accesTitre').textContent = installe ? 'Choisis ton code' : 'Gérer le stock';
  $('accesTexte').textContent = installe ? 'Il servira à ajouter des articles et à changer les quantités. 6 caractères minimum.' : 'Entre ton code pour ajouter des articles et changer les quantités.';
  $('champCode2').hidden = !installe;
  $('btnAcces').textContent = installe ? 'Enregistrer mon code' : 'Ouvrir';
  acces.elements.code.autocomplete = installe ? 'new-password' : 'current-password';
  if (!$('acces').open) $('acces').showModal();
  acces.elements.code.focus();
}
acces.onsubmit = async e => {
  e.preventDefault();
  const code = acces.elements.code.value;
  if (cleInstallation) {
    if (code.length < 6) return erreurAcces('Il faut au moins 6 caractères.');
    if (code !== acces.elements.code2.value) return erreurAcces('Les deux codes sont différents.');
  } else if (!code) return erreurAcces('Entre ton code.');
  $('btnAcces').disabled = true;
  erreurAcces();
  try {
    const r = cleInstallation ? await appeler('magasin_installer', { p_cle: cleInstallation, p_code: code }) : await appeler('magasin_connexion', { p_code: code });
    if (!r.ok) {
      erreurAcces({
        code: "Ce n'est pas le bon code.", bloque: 'Trop d\'essais. Réessaie dans 10 minutes.', court: 'Il faut entre 6 et 72 caractères.',
        cle: 'Ce lien a déjà servi. Ferme cette fenêtre et entre ton code avec le bouton Gérer.', installation: 'Le code n\'est pas encore créé. Ouvre d\'abord ton lien d\'installation.',
      }[r.raison]);
      if (r.raison === 'cle') cleInstallation = null;
      return;
    }
    jeton = r.jeton;
    memoire.ecrire('magasin-jeton', jeton);
    cleInstallation = null;
    $('acces').close();
    afficher();
    dire('Tu peux gérer ton stock');
  } catch { erreurAcces('Pas de réponse. Vérifie ta connexion et recommence.'); }
  finally { $('btnAcces').disabled = false; }
};
acces.oninput = () => erreurAcces();
$('btnGerer').onclick = async () => {
  if (!jeton) return demanderCode();
  await Promise.all([...attente.keys()].map(id => envoyer(id)));
  const ancien = jeton;
  jeton = null; memoire.ecrire('magasin-jeton', null);
  afficher();
  dire('Magasin verrouillé');
  if (ancien) appeler('magasin_deconnexion', { p_jeton: ancien }).catch(() => {});
};

// ---------- divers ----------
let minuteurMessage;
function dire(texte, annuler) {
  const m = $('message'), b = m.querySelector('button');
  m.querySelector('span').textContent = texte;
  b.hidden = !annuler;
  b.onclick = () => { m.hidden = true; annuler?.(); };
  // au-dessus des panneaux ouverts
  (document.querySelector('dialog[open]') || document.body).append(m);
  m.hidden = false;
  clearTimeout(minuteurMessage);
  minuteurMessage = setTimeout(() => { m.hidden = true; }, annuler ? 8000 : 3500);
}
const fermerTout = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
document.querySelectorAll('dialog').forEach(d => {
  d.addEventListener('click', e => { if (e.target.closest('[data-fermer]') || (e.target === d && d.id === 'fiche')) d.close(); });
  d.addEventListener('close', () => { if (d.contains($('message'))) document.body.append($('message')); });
});
$('btnAjouter').onclick = () => ouvrirEdition();
$('ficheModifier').onclick = () => ouvrirEdition(articles.find(a => a.id === ouvert));
$('recherche').oninput = afficher;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) [...attente.keys()].forEach(id => envoyer(id, { keepalive: true }));
  else if (!document.querySelector('dialog[open]')) charger();
});

try { articles = JSON.parse(memoire.lire('magasin-liste')) || []; } catch { articles = []; }
afficher();
charger();
const cle = location.hash.match(/^#cle=([0-9a-f]{16,64})$/);
if (cle) { cleInstallation = cle[1]; history.replaceState(null, '', location.pathname); demanderCode(); }
