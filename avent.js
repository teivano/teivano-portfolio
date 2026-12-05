/* avent.js — Calendrier de l'avent de meteo.html
 * Du 1er au 25 décembre : s'ouvre en plein écran à la première visite du jour, quelle que soit l'heure.
 * S'ajoute au reste de la page (message koala, mode conduite…) sans rien remplacer :
 * le message koala attend la fermeture du calendrier.
 * Icône 🎁 à côté du nom de la ville pour le rouvrir, du 1er décembre au 25 janvier.
 * Paquets vus du dessus ; au toucher, le paquet s'approche, bascule de face, tourne, danse et s'ouvre (avec son).
 * La grille penche selon l'inclinaison de l'iPhone (autorisation iOS demandée par un bouton) ou la souris.
 * Test : ?avent=5 simule le 5 décembre (rien n'est enregistré), ?avent=26 simule janvier, ?avent=reset efface l'historique.
 * Couleurs : palette de Noël propre au calendrier (crème, rouges, roses, rubans dorés), indépendante de la page.
 * Polices propres au calendrier : Gloock (chiffres, titres) et Nunito (textes).
 */
(function () {
  'use strict';

  /* ── Contenu des portes : t = message, bon = « Bon pour », ch = choix (partageable),
        q + opts + ok + a = quiz (q + a seuls = réponse à gratter), hunt = chasse au trésor, defi = défi,
        big = grand emoji seul, alt = message sans météo, fx = effet (snow, hearts, xmas) ── */
  var DOORS = {
    1:  { t: 'Premier jour de l’avent, petit koala 🐨 24 portes, 24 petites surprises. Pour commencer :', bon: 'un bisou tour du monde 🌍💋' },
    2:  { bon: '💦🌷' },
    3:  { t: 'Attention à pas glisser comme tu as -12 à chaque œil' },
    4:  { t: '1 bisou ou 2 bisous ?', ch: ['1 bisou', '2 bisous'] },
    5:  { bon: '👅🌷 (quand tu seras rétablie)' },
    6:  { hunt: 'Indice : là où dorment les chaussettes… 🧦' },
    7:  { q: 'Combien d’heures dort un koala par jour ?', opts: ['4 h', '12 h', '20 h'], ok: 2, a: 'Moins que toi 🐨💤' },
    8:  { bon: 'un chocolat chaud pot de Nutella' },
    9:  { bon: 'un homme grand, fort, musclé et charmant pour un déménagement 💪' },
    10: { t: '{temp}° et {ciel} : la météo est formelle, aujourd’hui c’est câlins 🐨', alt: 'La météo est formelle : aujourd’hui c’est câlins 🐨' },
    11: { t: '🎬 Lord of War ou The Place Beyond the Pines ?', ch: ['Lord of War', 'The Place Beyond the Pines'] },
    12: { big: '👀' },
    13: { bon: 'un verre d’eau pour décuver' },
    14: { q: 'Le plat préféré du koala ?', opts: ['Eucalyptus', 'Raclette', 'Le Teï'], ok: 2, a: 'Le Teï' },
    15: { bon: 'un massage, non négociable ✋' },
    16: { hunt: 'Si tu avais fait du code aujourd’hui, tu l’aurais déjà trouvé 📱' },
    17: { defi: 'Défi du jour : un selfie avec un bonnet de Noël 🎅📸' },
    18: { bon: 'un resto, c’est toi qui choisis 🍝' },
    19: { t: 'Plus que 6 dodos avant Noël 🎄', fx: 'hearts' },
    20: { hunt: 'Derrière une plante… 🪴' },
    21: { q: 'La nuit la plus longue de l’année ?', opts: ['21 décembre', '24 décembre', '31 décembre'], ok: 0, a: 'Pour beaucoup beaucoup dormir avec le T 🌙' },
    22: { t: '👆 ou 👅 ?', ch: ['👆', '👅'] },
    23: { bon: 'un bisou tour du monde 🌍💋' },
    24: { t: 'Patience pour les cadeaux mon bbbbb', fx: 'hearts' },
    25: { t: 'Joyeux Noël mon bb 🎁🎄👀', fx: 'xmas' }
  };
  /* Papiers cadeaux : [papier, motif, ruban] — rouges et roses, rubans dorés comme l'emoji 🎁 */
  var GIFTS = [
    ['#D62839', '#E8505B', '#F5C542'],
    ['#F28FAD', '#F9C3D3', '#FFF4E3'],
    ['#A3172B', '#BE2A3F', '#F5C542'],
    ['#E4577D', '#F08FAA', '#F5C542'],
    ['#C81D3A', '#FFF1E6', '#F5C542'],
    ['#F6B3C2', '#FBD6DF', '#D62839'],
    ['#B8203A', '#D23A55', '#FFE08A']
  ];
  var XMAS = { bg: '#FBF3E9', ink: '#7A1426', ink2: 'rgba(122,20,38,.5)', soft: '#F7D9DD', gold: '#F5C542' };

  /* Ordre des paquets dans la grille (mélangé, comme un vrai calendrier) ; le 25 est une grande boîte 3D au centre */
  var ORDER = [19, 11, 23, 3, 22, 2, 24, 6, 14, 25, 10, 21, 15, 20, 1, 12, 17, 18, 13, 5, 8, 7, 9, 16, 4];
  /* Tailles : w2 = double largeur, h2 = double hauteur ; dw2/dh2 = seulement en 6 colonnes (grand écran).
     4 colonnes : 25 + 7 cases = 8 rangées pleines ; 6 colonnes : 25 + 11 cases = 6 rangées pleines. */
  var SPAN = { 1: 'w2', 12: 'h2', 18: 'w2', 6: 'h2', 25: 'w2 h2', 15: 'dh2', 20: 'dw2', 3: 'dh2', 14: 'dw2' };

  var KEY = 'meteo_avent_v1';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Date réelle ou simulée ── */
  var now = new Date(), params = new URLSearchParams(location.search), raw = params.get('avent');
  var test = false, day = 0, post = false;   // day : 1..25 en décembre ; post : janvier (1 → 25)
  if (raw === 'reset') { try { localStorage.removeItem(KEY); } catch (e) {} }
  else if (raw && /^\d{1,2}$/.test(raw) && +raw >= 1 && +raw <= 26) {
    test = true;
    if (+raw === 26) post = true; else day = +raw;
  }
  if (!test) {
    if (now.getMonth() === 11 && now.getDate() <= 25) day = now.getDate();
    else if (now.getMonth() === 0 && now.getDate() <= 25) post = true;
  }
  var today = test ? 'test-' + raw : now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  var active = day > 0 || post;          // icône visible
  var current = post ? 25 : day;         // dernière porte ouvrable

  function load() {
    var o = null;
    if (!test) { try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} }
    o = o && o.opened ? o : { opened: {}, seen: '' };
    o.val = o.val || {};
    return o;
  }
  var store = load();
  function save() { if (!test) { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} } }

  var due = active && day > 0 && store.seen !== today;   // ouverture automatique (1er → 25 déc.)
  var isOpen = false, waiting = [], weather = null, root = null;

  /* API pour meteo.html : le message koala attend la fermeture du calendrier */
  window.Avent = {
    isBlocking: function () { return isOpen || due; },
    onClose: function (fn) { waiting.push(fn); },
    setWeather: function (temp, ciel, code) { weather = { temp: temp, ciel: String(ciel || '').toLowerCase(), code: code }; },
    open: function () { if (active) openCal(false); }
  };
  if (!active) return;

  /* Polices du calendrier */
  var fl = document.createElement('link');
  fl.rel = 'stylesheet';
  fl.href = 'https://fonts.googleapis.com/css2?family=Gloock&family=Nunito:wght@500;600;700;800&display=swap';
  document.head.appendChild(fl);

  /* ── Styles ── */
  var SERIF = '"Gloock",Georgia,serif', SANS = '"Nunito",system-ui,sans-serif';
  var css = [
    /* Fenêtre plein écran */
    '.av{--bg:' + XMAS.bg + ';--ink:' + XMAS.ink + ';--ink2:' + XMAS.ink2 + ';--stripe:' + XMAS.soft + ';position:fixed;inset:0;z-index:1050;background:var(--bg);color:var(--ink);font-family:' + SANS + ';overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;animation:avIn .65s ease both}',
    '.av.out{animation:avOut .75s cubic-bezier(.6,0,.4,1) forwards}',
    '.av.out-gift{animation:avToGift .9s cubic-bezier(.55,0,.75,.2) forwards}',
    '@keyframes avIn{from{opacity:0}to{opacity:1}}',
    '@keyframes avOut{to{opacity:0;transform:translateY(-6%)}}',
    '@keyframes avToGift{to{opacity:0;transform:scale(.03);border-radius:60px}}',
    '.av-in{position:relative;z-index:1;max-width:760px;margin:0 auto;padding:max(1.3rem,env(safe-area-inset-top)) 16px max(2rem,env(safe-area-inset-bottom))}',
    '.av-top{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}',
    '.av-eye{font-weight:700;font-size:.95rem;opacity:.7}',
    '.av-h{font-family:' + SERIF + ';font-weight:400;font-size:clamp(2.6rem,11vw,3.8rem);line-height:1;letter-spacing:-.01em;margin:.2rem 0 .4rem}',
    '.av-sub{font-weight:600;font-size:1.05rem;opacity:.75;min-height:1.5em}',
    '.av-x{background:none;border:none;cursor:pointer;color:var(--ink2);padding:.5rem;line-height:0;margin:-.3rem -.4rem 0 0}',
    '.av-x:hover{color:var(--ink)}',
    '.av-test{display:inline-block;margin-left:.5rem;padding:0 .45rem;border:1px solid currentColor;border-radius:999px;font-size:.75rem;font-weight:700}',
    /* Compte à rebours qui bascule */
    '.flip{display:inline-grid;vertical-align:bottom;perspective:300px;font-family:' + SERIF + ';font-weight:400}',
    '.flip>span{grid-area:1/1;backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '.flip .o{animation:flOut .8s .9s ease-in both}',
    '.flip .n{animation:flIn .8s 1.7s ease-out both}',
    '@keyframes flOut{to{transform:rotateX(90deg);opacity:0}}',
    '@keyframes flIn{from{transform:rotateX(-90deg);opacity:0}to{transform:none;opacity:1}}',
    /* Grille de paquets : cases carrées, tailles variées, remplissage sans trou */
    '.av-gw{container-type:inline-size;margin:1.5rem 0 10px}',
    '.av-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:80px;grid-auto-rows:calc((100cqw - 24px) / 4);grid-auto-flow:dense;gap:8px}',
    '@container (min-width:560px){.av-grid{grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:calc((100cqw - 50px) / 6);gap:10px}.av-d.dw2{grid-column:span 2}.av-d.dh2{grid-row:span 2}}',
    '.av-d.w2{grid-column:span 2}.av-d.h2{grid-row:span 2}',
    /* Un paquet */
    '.av-d{position:relative;border:none;padding:0;cursor:pointer;background:none;color:inherit;font:inherit;perspective:500px;-webkit-tap-highlight-color:transparent;outline-offset:3px}',
    '.av-d .b{position:absolute;inset:0;display:grid;place-items:center;border-radius:6px;background:var(--bg);box-shadow:inset 0 0 0 1px var(--ink2),inset 0 8px 18px rgba(0,0,0,.09);font-size:1.4rem;visibility:hidden}',
    '.av-d.w2.h2 .b{font-size:2.4rem}',
    '.av-d.open .b,.av-d.unwrap .b{visibility:visible}',
    '.av-d .g{position:absolute;inset:0;border-radius:6px;transition:transform .5s,box-shadow .5s,filter .5s}',
    '.av-d .fl{position:absolute;top:0;bottom:0;width:50%;transition:transform .9s cubic-bezier(.3,.7,.2,1),opacity .9s}',
    '.av-d .fl.l{left:0;border-radius:6px 0 0 6px;transform-origin:left center}',
    '.av-d .fl.r{right:0;border-radius:0 6px 6px 0;transform-origin:right center}',
    /* Trois papiers : rayures, pois, uni */
    '.av-d.p0 .fl{background:repeating-linear-gradient(135deg,var(--p) 0 10px,var(--p2) 10px 16px)}',
    '.av-d.p1 .fl{background:radial-gradient(circle,var(--p2) 2.4px,transparent 3px) 0 0/14px 14px,var(--p)}',
    '.av-d.p2 .fl{background:var(--p)}',
    /* Ruban et étiquette */
    '.av-d .rb{position:absolute;background:var(--rb);box-shadow:0 0 0 1px rgba(0,0,0,.06);transition:transform .55s ease-in,opacity .55s}',
    '.av-d .rb.v{top:0;bottom:0;left:50%;width:6px;margin-left:-3px}',
    '.av-d .rb.h{left:0;right:0;top:50%;height:6px;margin-top:-3px}',
    '.av-d .tag{position:absolute;left:50%;top:50%;width:2.3rem;height:2.3rem;margin:-1.15rem 0 0 -1.15rem;display:grid;place-items:center;border-radius:50%;background:#FFF8EC;color:var(--ink);box-shadow:0 0 0 2px var(--rb),0 3px 8px -3px rgba(0,0,0,.35);font-family:' + SERIF + ';font-size:1.15rem;line-height:1;transform:rotate(var(--r,0deg));transition:transform .6s ease-in,opacity .55s}',
    '.av-d.w2.h2 .tag,.av-xl .tag{width:3.2rem;height:3.2rem;margin:-1.6rem 0 0 -1.6rem;font-size:1.7rem}',
    '.av-d .bow{position:absolute;left:50%;top:-.85rem;font-size:1.5rem;line-height:1;transform:translateX(-50%);transition:transform .6s ease-in,opacity .55s;pointer-events:none}',
    /* Paquet du jour : soulevé, il se dandine toutes les 4 s, le nœud sautille */
    '.av-d.now .g{transform:translateY(-3px);box-shadow:0 10px 18px -8px rgba(0,0,0,.4);animation:avWiggle 5s ease-in-out infinite}',
    '.av-d.now .bow{animation:avBow 5s ease-in-out infinite}',
    '@keyframes avWiggle{0%,82%,100%{transform:translateY(-3px) rotate(0)}86%{transform:translateY(-5px) rotate(-4deg)}90%{transform:translateY(-5px) rotate(4deg)}94%{transform:translateY(-4px) rotate(-2deg)}}',
    '@keyframes avBow{0%,82%,100%{transform:translateX(-50%)}88%{transform:translateX(-50%) translateY(-6px) scale(1.12)}}',
    /* Paquet verrouillé : numéro estompé, papier pâli */
    '.av-d.lock .g{filter:saturate(.88)}',
    '.av-d.lock .tag{color:var(--ink2)}',
    '.av-d.shake .g{animation:avShake .7s ease}',
    '@keyframes avShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}',
    '.av-lk{position:absolute;left:50%;top:50%;font-size:1.3rem;pointer-events:none;animation:avLock 1.6s ease forwards;z-index:3}',
    '@keyframes avLock{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}25%{transform:translate(-50%,-150%) scale(1.15);opacity:1}70%{transform:translate(-50%,-160%) scale(1);opacity:1}100%{transform:translate(-50%,-190%);opacity:0}}',
    /* Paquet oublié : étiquette « à rattraper » qui se balance */
    '.av-d .mt{position:absolute;left:50%;bottom:3px;transform-origin:50% -6px;margin-left:-2.6em;width:5.2em;padding:1px 0;border-radius:4px;background:var(--ink);color:var(--bg);font-size:.62rem;font-weight:800;text-align:center;white-space:nowrap;animation:avSwing 3.6s ease-in-out infinite;z-index:2}',
    '.av-d .mt::before{content:"";position:absolute;left:50%;top:-6px;width:1px;height:6px;background:var(--ink)}',
    '@keyframes avSwing{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}',
    /* Déballage : le ruban glisse, l'étiquette tombe, le papier s'ouvre en deux rabats */
    '.av-d.unwrap .rb.v,.av-d.open .rb.v{transform:translateY(-115%);opacity:0}',
    '.av-d.unwrap .rb.h,.av-d.open .rb.h{transform:translateX(115%);opacity:0}',
    '.av-d.unwrap .tag,.av-d.open .tag{transform:translateY(40px) rotate(28deg);opacity:0}',
    '.av-d.unwrap .bow,.av-d.open .bow{transform:translate(-50%,-30px) rotate(-20deg);opacity:0}',
    '.av-d.unwrap .mt,.av-d.open .mt{display:none}',
    '.av-d.open .fl.l{transform:rotateY(-74deg)}',
    '.av-d.open .fl.r{transform:rotateY(74deg)}',
    '.av-d.open .g{box-shadow:none;animation:none;transform:none;filter:none}',
    /* Arrivée en cascade */
    '.av-d.drop{animation:avDrop 1s cubic-bezier(.34,1.56,.64,1) both}',
    '@keyframes avDrop{from{transform:translateY(-46px);opacity:0}to{transform:none;opacity:1}}',
    /* Gros paquet du 25 */
    '.av-xl{display:block;width:min(62%,290px);height:auto;aspect-ratio:1/1;margin:2.4rem auto 0}',
    '.av-xl .bow{font-size:3.4rem;top:-2rem}',
    '.av-xl .tag{width:4rem;height:4rem;margin:-2rem 0 0 -2rem;font-size:2.1rem}',
    '.av-xl .g{box-shadow:0 16px 28px -14px rgba(122,20,38,.55)}',
    '.av-xl .rb.v{width:14px;margin-left:-7px}.av-xl .rb.h{height:14px;margin-top:-7px}',
    '.av-xl .b{font-size:2.6rem}',
    /* Pied */
    '.av-foot{display:flex;flex-direction:column;align-items:center;gap:.7rem;margin-top:1.7rem}',
    '.av-btn{background:var(--ink);color:var(--bg);border:none;padding:.8rem 1.6rem;border-radius:999px;cursor:pointer;font-family:' + SANS + ';font-weight:800;font-size:1rem;transition:opacity .2s,transform .15s}',
    '.av-btn:hover{opacity:.88}.av-btn:active{transform:scale(.97)}',
    '.av-link{background:none;border:none;cursor:pointer;color:var(--ink);font-family:' + SANS + ';font-weight:700;font-size:.95rem;padding:.4rem;text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--ink2)}',
    '.av-toast{font-weight:700;font-size:1rem;min-height:1.4em;text-align:center}',
    /* Fenêtre du message */
    '.av-card-w{position:fixed;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;padding:1.5rem;background:rgba(0,0,0,.25);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:avIn .5s ease}',
    '.av-card{position:relative;width:100%;max-width:380px;max-height:100%;overflow-y:auto;background:var(--bg);border-radius:14px;padding:1.8rem 1.6rem 1.3rem;text-align:center;box-shadow:0 28px 64px -20px rgba(0,0,0,.45);animation:avRise .9s cubic-bezier(.16,1,.3,1)}',
    '@keyframes avRise{from{transform:translateY(60px) scale(.85);opacity:0}to{transform:none;opacity:1}}',
    '.av-day{font-weight:700;font-size:.95rem;opacity:.65}',
    '.av-msg{font-weight:600;font-size:1.22rem;line-height:1.45;margin:.8rem 0 1.1rem}',
    '.av-big{font-size:6rem;line-height:1;margin:.6rem 0 1rem}',
    '.av-acts{display:flex;flex-wrap:wrap;gap:.4rem 1rem;justify-content:center;align-items:center}',
    /* Ticket « Bon pour » : bords prédécoupés, tampon « Validé » */
    '.av-tk{position:relative;margin:.6rem 0 1.2rem;padding:1rem 1.2rem 1.2rem;border-radius:10px;background:var(--stripe);-webkit-mask:radial-gradient(circle 11px at 0 46px,transparent 97%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 46px,transparent 97%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 46px,transparent 97%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 46px,transparent 97%,#000) right/51% 100% no-repeat}',
    '.av-tk .tl{font-weight:800;font-size:.95rem;padding-bottom:.7rem;margin:0 .3rem .8rem;border-bottom:2px dashed var(--bg)}',
    '.av-tk .tt{font-family:' + SERIF + ';font-size:1.45rem;line-height:1.25}',
    '.av-stamp{position:absolute;right:.6rem;bottom:.5rem;padding:.05rem .6rem;border:3px solid var(--ink);border-radius:8px;font-family:' + SERIF + ';font-size:1.25rem;color:var(--ink);opacity:.85;transform:rotate(-14deg);pointer-events:none}',
    '.av-stamp.anim{animation:avStamp .75s cubic-bezier(.2,1.4,.5,1) both}',
    '@keyframes avStamp{from{transform:rotate(-14deg) scale(2.6);opacity:0}to{transform:rotate(-14deg) scale(1);opacity:.85}}',
    /* Devinette : réponse à gratter */
    '.av-sc{position:relative;margin:-.2rem auto 1.2rem;max-width:300px;border-radius:12px;overflow:hidden}',
    '.av-sc .ans{font-family:' + SERIF + ';font-size:1.6rem;padding:1.1rem .8rem;background:var(--bg);box-shadow:inset 0 0 0 1.5px var(--ink2);border-radius:12px}',
    '.av-sc canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:pointer;transition:opacity .8s}',
    '.av-sc canvas.gone{opacity:0;pointer-events:none}',
    /* Petite météo animée */
    '.wx{display:block;width:64px;height:64px;margin:.3rem auto -.2rem;overflow:visible}',
    '.wx .ray{transform-origin:32px 32px;animation:wxSpin 18s linear infinite}',
    '.wx .cl{animation:wxDrift 7s ease-in-out infinite alternate}',
    '.wx .dr{animation:wxDrop 1.7s linear infinite}',
    '.wx .dr:nth-child(2){animation-delay:.55s}.wx .dr:nth-child(3){animation-delay:1.1s}',
    '@keyframes wxSpin{to{transform:rotate(360deg)}}',
    '@keyframes wxDrift{to{transform:translateX(5px)}}',
    '@keyframes wxDrop{from{transform:translateY(-4px);opacity:0}30%{opacity:1}to{transform:translateY(12px);opacity:0}}',
    /* Koala de Noël */
    '.av-kx{display:block;width:150px;height:auto;margin:.4rem auto -.2rem}',
    '.av-kx.pop{animation:avPop 1.4s cubic-bezier(.34,1.56,.64,1) both .2s}',
    '@keyframes avPop{from{transform:translateY(60px) scale(.2);opacity:0}to{transform:none;opacity:1}}',
    /* Neige (deux couches) et effets */
    '.av-snow{position:fixed;inset:0;pointer-events:none;overflow:hidden}',
    '.av .av-snow{position:absolute;z-index:0}',
    '.av-page-snow{z-index:60}',
    '.av-fl{position:absolute;top:-16px;border-radius:50%;background:var(--stripe);animation:avFall linear infinite}',
    '.av-fl.ink{background:var(--ink2)}',
    '.av .av-fl{background:#F2C6CC}.av .av-fl.ink{background:#E7B24A;opacity:.5!important}',
    '@keyframes avFall{to{transform:translate3d(var(--dx,20px),calc(100vh + 30px),0)}}',
    '.av-fx{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:3}',
    '.av-ht{position:absolute;top:68%;animation:avUp ease-out forwards}',
    '@keyframes avUp{0%{transform:translate(0,0) scale(.5);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),-70vh) scale(1.15);opacity:0}}',
    '.av-cf{position:absolute;left:50%;top:42%;width:8px;height:13px;border-radius:2px;animation:avBurst cubic-bezier(.15,.7,.4,1) forwards}',
    '@keyframes avBurst{0%{transform:translate(0,0) rotate(0);opacity:1}75%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) rotate(var(--rot));opacity:0}}',
    /* Icône 🎁 près du nom de la ville */
    '.avent-gift{background:none;border:none;cursor:pointer;padding:.35rem;font-size:1.15rem;line-height:1;align-self:center;transition:transform .2s}',
    '.avent-gift:hover{transform:rotate(-10deg) scale(1.1)}',
    '.avent-gift.ping{animation:avGift 3.4s ease-in-out infinite}',
    '.avent-gift.catch{animation:avCatch .9s cubic-bezier(.34,1.56,.64,1)}',
    '@keyframes avGift{0%,80%,100%{transform:none}85%{transform:rotate(-14deg) scale(1.15)}90%{transform:rotate(12deg) scale(1.15)}95%{transform:rotate(-6deg)}}',
    '@keyframes avCatch{0%{transform:scale(1)}40%{transform:scale(1.6)}100%{transform:scale(1)}}',
    /* ═══ Touches de 3D ═══ */
    '.av-d{perspective:600px}',
    '.av-d::before{content:"";position:absolute;left:6%;right:6%;bottom:-9px;height:12px;border-radius:50%;background:radial-gradient(closest-side,rgba(90,15,28,.32),transparent);z-index:-1}',
    '.av-grid .av-d .g{box-shadow:3px 4px 0 0 var(--pd),7px 11px 16px -7px rgba(90,15,28,.45)}',
    '.av-d .fl::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(135deg,rgba(255,255,255,.28),rgba(255,255,255,0) 42%,rgba(0,0,0,.10));pointer-events:none}',
    '.av-d .rb.v{background:linear-gradient(90deg,var(--rbd),var(--rb) 30%,var(--rbl) 50%,var(--rb) 70%,var(--rbd));box-shadow:1px 0 2px rgba(0,0,0,.25)}',
    '.av-d .rb.h{background:linear-gradient(180deg,var(--rbd),var(--rb) 30%,var(--rbl) 50%,var(--rb) 70%,var(--rbd));box-shadow:0 1px 2px rgba(0,0,0,.25)}',
    '.av-d .tag{box-shadow:0 0 0 2px var(--rb),inset 0 -3px 4px rgba(0,0,0,.12),inset 0 2px 2px rgba(255,255,255,.9),0 4px 7px -2px rgba(0,0,0,.45)}',
    '.av-d .bow{top:-1.15rem;width:2.7rem;font-size:0}',
    '.av-d .bow svg{display:block;width:100%;height:auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))}',
    '.av-d.now{z-index:2}',
    '.av-d.now .g{transform:translateY(-5px) scale(1.06);box-shadow:3px 5px 0 0 var(--pd),10px 18px 24px -8px rgba(90,15,28,.55)}',
    '@keyframes avWiggle{0%,82%,100%{transform:translateY(-5px) scale(1.06) rotate(0)}86%{transform:translateY(-8px) scale(1.07) rotate(-4deg)}90%{transform:translateY(-8px) scale(1.07) rotate(4deg)}94%{transform:translateY(-6px) scale(1.06) rotate(-2deg)}}',
    /* Intérieur de boîte : 4 parois en perspective et un fond */
    '.av-d .b{background:none;box-shadow:none;overflow:hidden;font-size:0;border-radius:6px}',
    '.av-d .b i{position:absolute;inset:0;font-style:normal}',
    '.av-d .b .wt{clip-path:polygon(0 0,100% 0,80% 20%,20% 20%);background:var(--i3)}',
    '.av-d .b .wl{clip-path:polygon(0 0,20% 20%,20% 80%,0 100%);background:var(--i1)}',
    '.av-d .b .wr{clip-path:polygon(100% 0,100% 100%,80% 80%,80% 20%);background:var(--i2)}',
    '.av-d .b .wb{clip-path:polygon(0 100%,20% 80%,80% 80%,100% 100%);background:var(--i4)}',
    '.av-d .b .fo{inset:20%;background:var(--i0);display:grid;place-items:center;font-size:1.2rem;box-shadow:inset 0 3px 6px rgba(0,0,0,.35)}',
    '.av-d.w2.h2 .b .fo{font-size:2.2rem}',
    /* Ouverture : le couvercle s\'incline vers toi puis s\'envole, l\'objet sort de la boîte */
    '.av-d.lift .g{animation:avLift 1.3s cubic-bezier(.4,0,.2,1) forwards}',
    '@keyframes avLift{0%{transform:none}22%{transform:translateY(-4px) rotateX(16deg) scale(1.05)}100%{transform:translate3d(14px,-90px,120px) rotateX(-48deg) rotateZ(16deg);opacity:0}}',
    '.av-d.open .g{visibility:hidden}',
    '.av-d.lift .b,.av-d.open .b{visibility:visible}',
    '.av-d.lift .mt,.av-d.open .mt{display:none}',
    '.av-pop{position:absolute;left:50%;top:38%;font-size:2rem;line-height:1;z-index:4;pointer-events:none;animation:avPopUp 1.5s .45s cubic-bezier(.34,1.56,.64,1) both}',
    '@keyframes avPopUp{0%{transform:translate(-50%,10px) scale(.3);opacity:0}45%{transform:translate(-50%,-58px) scale(1.25);opacity:1}100%{transform:translate(-50%,-66px) scale(1.1);opacity:0}}',
    /* Arrivée : atterrissage avec tassement, l\'ombre grandit au contact */
    '@keyframes avDrop{0%{transform:translateY(-60px);opacity:0}55%{transform:translateY(0) scale(1.05,.9);opacity:1}75%{transform:scale(.98,1.03)}100%{transform:none}}',
    '.av-d.drop::before{animation:avShadow 1s both;animation-delay:inherit}',
    '@keyframes avShadow{0%{transform:scale(.3);opacity:0}55%{transform:scale(1.1);opacity:1}100%{transform:none}}',
    /* Paquet verrouillé : on le secoue comme une vraie boîte */
    '.av-d.shake .g{animation:avRattle .8s ease}',
    '@keyframes avRattle{0%,100%{transform:none}15%{transform:rotateY(-18deg) rotateZ(-3deg)}35%{transform:rotateY(15deg) rotateZ(3deg)}55%{transform:rotateY(-9deg)}75%{transform:rotateY(5deg)}}',
    /* ═══ Le 25 : vraie boîte en 3D ═══ */
    '.av-xl{width:min(74%,310px);perspective:900px}',
    '.av-xl::before{left:14%;right:14%;bottom:4%}',
    '.sc3{position:absolute;inset:0;display:grid;place-items:center}',
    '.bx{--w:150px;--h:116px;--d:150px;--L:24px;position:relative;width:var(--w);height:var(--h);transform-style:preserve-3d;transform:translateY(26px) rotateX(-21deg) rotateY(-33deg)}',
    '.bx i{position:absolute;display:block;font-style:normal}',
    '.bx .bf{background:linear-gradient(90deg,transparent calc(50% - 9px),var(--r) calc(50% - 9px),var(--rl) 50%,var(--r) calc(50% + 9px),transparent calc(50% + 9px)),var(--c)}',
    '.bx .front{width:var(--w);height:var(--h);transform:translateZ(calc(var(--d) / 2))}',
    '.bx .back{width:var(--w);height:var(--h);transform:rotateY(180deg) translateZ(calc(var(--d) / 2))}',
    '.bx .right{width:var(--d);height:var(--h);left:calc((var(--w) - var(--d)) / 2);transform:rotateY(90deg) translateZ(calc(var(--w) / 2));filter:brightness(.72)}',
    '.bx .left{width:var(--d);height:var(--h);left:calc((var(--w) - var(--d)) / 2);transform:rotateY(-90deg) translateZ(calc(var(--w) / 2));filter:brightness(.85)}',
    '.bx .bot{width:var(--w);height:var(--d);top:calc((var(--h) - var(--d)) / 2);transform:rotateX(-90deg) translateZ(calc(var(--h) / 2));background:var(--c)}',
    '.bx .bin{width:var(--w);height:var(--d);top:calc(var(--d) / -2 + 3px);transform:rotateX(90deg);background:var(--cin)}',
    '.bx .front::after{content:"";position:absolute;inset:0;background:linear-gradient(160deg,rgba(255,255,255,.18),rgba(0,0,0,.10))}',
    '.bx .lid{position:absolute;left:-7px;top:-7px;width:calc(var(--w) + 14px);height:var(--L);transform-style:preserve-3d;transition:transform 1.3s cubic-bezier(.3,.7,.2,1),opacity 1s .45s}',
    '.bx .bl{background:linear-gradient(90deg,transparent calc(50% - 9px),var(--r) calc(50% - 9px),var(--rl) 50%,var(--r) calc(50% + 9px),transparent calc(50% + 9px)),var(--c2)}',
    '.bx .l-front{width:100%;height:var(--L);transform:translateZ(calc((var(--d) + 14px) / 2))}',
    '.bx .l-back{width:100%;height:var(--L);transform:rotateY(180deg) translateZ(calc((var(--d) + 14px) / 2))}',
    '.bx .l-right{width:calc(var(--d) + 14px);height:var(--L);left:calc((var(--w) - var(--d)) / 2);transform:rotateY(90deg) translateZ(calc((var(--w) + 14px) / 2));filter:brightness(.72)}',
    '.bx .l-left{width:calc(var(--d) + 14px);height:var(--L);left:calc((var(--w) - var(--d)) / 2);transform:rotateY(-90deg) translateZ(calc((var(--w) + 14px) / 2));filter:brightness(.85)}',
    '.bx .l-top{width:100%;height:calc(var(--d) + 14px);top:calc((var(--L) - var(--d) - 14px) / 2);transform:rotateX(90deg) translateZ(calc(var(--L) / 2));background:linear-gradient(90deg,transparent calc(50% - 9px),var(--r) calc(50% - 9px),var(--rl) 50%,var(--r) calc(50% + 9px),transparent calc(50% + 9px)),linear-gradient(0deg,transparent calc(50% - 9px),var(--r) calc(50% - 9px),var(--r) calc(50% + 9px),transparent calc(50% + 9px)),var(--c2);filter:brightness(1.12)}',
    '.bx .bow3{position:absolute;left:50%;top:-50px;width:84px;margin-left:-42px;transform:translateZ(4px) rotateY(33deg) rotateX(21deg)}',
    '.bx .bow3 svg{display:block;width:100%;height:auto;filter:drop-shadow(0 3px 3px rgba(0,0,0,.3))}',
    '.bx .tag3{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:#FFF8EC;display:grid;place-items:center;font-family:"Gloock",Georgia,serif;font-size:1.6rem;color:var(--ink);box-shadow:0 0 0 3px var(--r),inset 0 -3px 4px rgba(0,0,0,.12),0 4px 8px -2px rgba(0,0,0,.4);transform:translateZ(calc(var(--d) / 2 + 1px))}',
    '.av-xl .sc3{animation:avFloat 5s ease-in-out infinite}',
    '@keyframes avFloat{50%{transform:translateY(-5px)}}',
    '.av-xl.lift .lid{transform:translate3d(36px,-130px,50px) rotateZ(26deg) rotateX(-28deg);opacity:0}',
    '.av-xl.open .lid{display:none}',
    '.av-xl.open .tag3{display:none}',
    '.av-xl.shake .bx{animation:avRattle3 .8s ease}',
    '@keyframes avRattle3{0%,100%{transform:translateY(26px) rotateX(-21deg) rotateY(-33deg)}20%{transform:translateY(26px) rotateX(-21deg) rotateY(-50deg) rotateZ(-3deg)}45%{transform:translateY(26px) rotateX(-21deg) rotateY(-16deg) rotateZ(3deg)}70%{transform:translateY(26px) rotateX(-21deg) rotateY(-40deg)}}',
    '.av-xl .av-pop{top:30%;font-size:2.6rem}',
    /* ═══ Étape 2 ═══ */
    '.av-in{perspective:1200px}',
    '.av-grid .av-d .g{box-shadow:calc(3px + var(--sx,0px)) calc(4px + var(--sy,0px)) 0 0 var(--pd),calc(7px + var(--sx,0px) * 2) calc(11px + var(--sy,0px) * 2) 16px -7px rgba(90,15,28,.45)}',
    '.av-grid .av-d.now .g{box-shadow:calc(3px + var(--sx,0px)) calc(5px + var(--sy,0px)) 0 0 var(--pd),calc(10px + var(--sx,0px) * 3) calc(18px + var(--sy,0px) * 3) 24px -8px rgba(90,15,28,.55)}',
    '.av-tools{display:flex;align-items:center;gap:.2rem;margin:-.3rem -.4rem 0 0}',
    '.av-tools .av-x{margin:0}',
    '.av-snd{background:none;border:none;cursor:pointer;font-size:1.05rem;padding:.45rem;line-height:1}',
    '.av-pill{margin-top:.2rem;background:var(--ink);color:var(--bg);border:none;border-radius:999px;padding:.35rem .8rem;font:800 .8rem ' + SANS + ';cursor:pointer;white-space:nowrap}',
    '.av-tools{flex:none}',
    /* Le 25 dans la grille, en 2×2 */
    '.av-grid .av-xl{width:auto;aspect-ratio:auto;margin:0;height:auto}',
    '.av-grid .av-xl::before{left:12%;right:12%;bottom:2%}',
    '.av-grid .sc3{padding-top:16px}',
    '.av-grid .bx{--w:98px;--h:76px;--d:98px;--L:18px;transform:rotateX(-21deg) rotateY(-33deg)}',
    '.av-grid .bx .bow3{width:58px;margin-left:-29px;top:-36px}',
    '.av-grid .bx .tag3{width:36px;height:36px;margin:-18px 0 0 -18px;font-size:1.15rem}',
    '@container (min-width:560px){.av-grid .bx{--w:136px;--h:104px;--d:136px;--L:22px}.av-grid .bx .bow3{width:74px;margin-left:-37px;top:-46px}.av-grid .bx .tag3{width:46px;height:46px;margin:-23px 0 0 -23px;font-size:1.5rem}}',
    '@keyframes avRattle3{0%,100%{transform:rotateX(-21deg) rotateY(-33deg)}20%{transform:rotateX(-21deg) rotateY(-50deg) rotateZ(-3deg)}45%{transform:rotateX(-21deg) rotateY(-16deg) rotateZ(3deg)}70%{transform:rotateX(-21deg) rotateY(-40deg)}}',
    '.av-xl.now .sc3{animation:avFloat 2.6s ease-in-out infinite}',
    /* Scène d'ouverture */
    '.av-d.staging{visibility:hidden}',
    '.av-stage{position:fixed;inset:0;z-index:5;perspective:1100px;perspective-origin:50% 44%;pointer-events:none}',
    '.stg{position:absolute;width:0;height:0;transform-style:preserve-3d}',
    '.bx.stb{position:absolute;left:0;top:0}',
    '.bx.stb .bf{background:linear-gradient(90deg,transparent calc(50% - var(--rw)),var(--r) calc(50% - var(--rw)),var(--rl) 50%,var(--r) calc(50% + var(--rw)),transparent calc(50% + var(--rw))),var(--pat)}',
    '.bx.stb .bl{background:linear-gradient(90deg,transparent calc(50% - var(--rw)),var(--r) calc(50% - var(--rw)),var(--rl) 50%,var(--r) calc(50% + var(--rw)),transparent calc(50% + var(--rw))),var(--pat)}',
    '.bx.stb .l-top{background:linear-gradient(90deg,transparent calc(50% - var(--rw)),var(--r) calc(50% - var(--rw)),var(--rl) 50%,var(--r) calc(50% + var(--rw)),transparent calc(50% + var(--rw))),linear-gradient(0deg,transparent calc(50% - var(--rw)),var(--r) calc(50% - var(--rw)),var(--r) calc(50% + var(--rw)),transparent calc(50% + var(--rw))),var(--pat);filter:none}',
    '.bx.stb .bot{background:var(--c)}',
    '.bx .tagtop{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:#FFF8EC;display:grid;place-items:center;font:400 17px "Gloock",Georgia,serif;color:var(--ink);box-shadow:0 0 0 2px var(--r)}',
    '.bx.stb .bow3{width:46px;margin-left:-23px;top:-28px}',
    '.bx.opening .lid{transform:translate3d(30px,-120px,40px) rotateZ(26deg) rotateX(-28deg);opacity:0}',
    '.av-pop2{position:fixed;left:50%;top:44%;font-size:3.2rem;line-height:1;transform:translate(-50%,0) scale(.3);opacity:0;transition:transform 1.1s cubic-bezier(.34,1.56,.64,1),opacity .5s;z-index:6}',
    '.av-pop2.up{transform:translate(-50%,-150px) scale(1.2);opacity:1}',
    /* Choix et quiz : gros boutons */
    '.av-ch{display:grid;gap:.6rem;margin:.2rem 0 .9rem}',
    '.av-cb{border:none;border-radius:14px;padding:.95rem 1rem;background:var(--stripe);color:var(--ink);font:800 1.08rem ' + SANS + ';cursor:pointer;transition:transform .2s,background .35s,color .35s}',
    '.av-cb:active{transform:scale(.97)}',
    '.av-cb:disabled{cursor:default;opacity:.55}',
    '.av-cb.on{background:var(--ink);color:var(--bg);opacity:1}',
    '.av-ch.q .av-cb.on{background:#2E7D4F;color:#fff}',
    '.av-cb.no{animation:avShake .7s ease;background:#F2C6CC}',
    '.av-ch.emo{grid-template-columns:1fr 1fr}',
    '.av-ch.emo .av-cb{font-size:2.6rem;line-height:1;padding:1rem .5rem}',
    '.av-res-t{min-height:1.5em;font-weight:700;margin:-.2rem 0 1rem;opacity:.85}',
    '.av-good{color:#2E7D4F;font-size:1.1rem}',
    /* Trésor et défi : tampon sur le message */
    '.av-res{position:relative;padding:.2rem .4rem 1.4rem}',
    '.av-res .av-stamp{right:.2rem;bottom:.1rem}',
    '@media(prefers-reduced-motion:reduce){.av,.av *,.avent-gift{animation:none!important;transition:none!important}}'
  ].join('');

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f))); }
    return '#' + [c(r), c(g), c(b)].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  function bowSvg(c) {
    var d = shade(c, .72), l = shade(c, 1.3);
    return '<svg viewBox="-32 -22 64 44" aria-hidden="true">' +
      '<path d="M0 2C-10 -14 -30 -16 -29 -2C-28 10 -12 8 0 2Z" fill="' + c + '"/>' +
      '<path d="M0 2C10 -14 30 -16 29 -2C28 10 12 8 0 2Z" fill="' + d + '"/>' +
      '<path d="M-19 -8C-13 -10 -7 -6 -3 -1" stroke="' + l + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M0 4L-11 20L-5 19L-1 9Z" fill="' + d + '"/><path d="M0 4L11 20L5 19L1 9Z" fill="' + shade(c, .6) + '"/>' +
      '<ellipse cx="0" cy="2" rx="6.5" ry="6" fill="' + shade(c, .86) + '"/><ellipse cx="-1.6" cy="0" rx="2.6" ry="1.9" fill="' + l + '" opacity=".85"/></svg>';
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tok(n, d) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d; }
  function dateLabel(d) { return d + (d === 1 ? 'er' : '') + ' décembre'; }
  function textOf(d) {
    var D = DOORS[d], t = D.t || '';
    if (t.indexOf('{temp}') >= 0 || t.indexOf('{ciel}') >= 0) {
      if (!weather || weather.temp == null || isNaN(weather.temp)) return D.alt || t.replace(/\{temp\}°?|\{ciel\}/g, '').trim();
      t = t.replace('{temp}', weather.temp).replace('{ciel}', weather.ciel || 'un ciel d’hiver');
    }
    return t;
  }
  function iconOf(d) {
    var D = DOORS[d];
    if (D.big) return D.big;
    if (D.bon) return '🎟️';
    if (D.ch) return '🤔';
    if (D.hunt) return '🗝️';
    if (D.defi) return '🎯';
    if (D.q) return '❓';
    var m = null;
    try { m = (D.t || '').match(new RegExp('\\p{Extended_Pictographic}', 'u')); } catch (e) {}
    return m ? m[0] : '✨';
  }

  /* ── Petite météo animée (messages 3, 10, 22) ── */
  var CLOUD = 'M17 46h30a10 10 0 0 0 1-20 14 14 0 0 0-27-4 11 11 0 0 0-4 24z';
  function wxIcon() {
    if (!weather || weather.code == null) return '';
    var c = +weather.code, sun = '<g class="ray">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) {
      return '<line x1="32" y1="9" x2="32" y2="15" transform="rotate(' + a + ' 32 32)"/>';
    }).join('') + '</g><circle cx="32" cy="32" r="10" fill="var(--stripe)"/>';
    var cloud = '<path class="cl" d="' + CLOUD + '" fill="var(--bg)"/>';
    var drops = function (flakes) {
      return '<g>' + [22, 32, 42].map(function (x) {
        return flakes ? '<circle class="dr" cx="' + x + '" cy="52" r="2.2" fill="var(--ink)" stroke="none"/>' : '<line class="dr" x1="' + x + '" y1="50" x2="' + (x - 2) + '" y2="56"/>';
      }).join('') + '</g>';
    };
    var body;
    if (c <= 1) body = sun;
    else if (c === 2) body = '<g transform="translate(8 -8) scale(.8)">' + sun + '</g>' + cloud;
    else if ((c >= 71 && c <= 77) || c === 85 || c === 86) body = '<g transform="translate(0 -8)">' + cloud + '</g>' + drops(true);
    else if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95) body = '<g transform="translate(0 -8)">' + cloud + '</g>' + drops(false);
    else body = cloud;
    return '<svg class="wx" viewBox="0 0 64 64" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  /* ── Koala de Noël en SVG (le bonnet tient sur tous les appareils) ── */
  var KOALA = '<svg class="av-kx" viewBox="0 0 140 150" aria-hidden="true">' +
    '<circle cx="28" cy="70" r="25" fill="#8E949B"/><circle cx="28" cy="70" r="14" fill="#E9E3DB"/>' +
    '<circle cx="112" cy="70" r="25" fill="#8E949B"/><circle cx="112" cy="70" r="14" fill="#E9E3DB"/>' +
    '<ellipse cx="70" cy="96" rx="46" ry="41" fill="#A3A9B0"/>' +
    '<ellipse cx="70" cy="116" rx="27" ry="17" fill="#C3C8CD"/>' +
    '<circle cx="50" cy="90" r="5.2" fill="#232325"/><circle cx="90" cy="90" r="5.2" fill="#232325"/>' +
    '<circle cx="51.8" cy="88.2" r="1.7" fill="#fff"/><circle cx="91.8" cy="88.2" r="1.7" fill="#fff"/>' +
    '<ellipse cx="70" cy="106" rx="12" ry="15.5" fill="#333336"/><ellipse cx="66" cy="99" rx="3.2" ry="5" fill="#fff" opacity=".22"/>' +
    '<circle cx="41" cy="108" r="6" fill="#E89A9A" opacity=".55"/><circle cx="99" cy="108" r="6" fill="#E89A9A" opacity=".55"/>' +
    '<path d="M36 60C44 30 76 10 116 16C106 28 103 44 106 60Z" fill="#C8102E"/>' +
    '<rect x="30" y="52" width="82" height="17" rx="8.5" fill="#fff"/>' +
    '<circle cx="116" cy="16" r="9.5" fill="#fff"/>' +
    '</svg>';

  /* ── Neige douce en deux couches (loin : petits points flous et lents ; près : plus gros, plus rapides) ── */
  function snow(host, n, strong) {
    if (reduced || !host) return;
    for (var i = 0; i < n; i++) {
      var near = i % 3 === 0, f = el('span', 'av-fl' + (i % 4 === 0 ? ' ink' : ''));
      var size = near ? (strong ? 7 : 5) + Math.random() * 4 : 2.5 + Math.random() * 2.5;
      f.style.left = (Math.random() * 100) + '%';
      f.style.width = f.style.height = size + 'px';
      f.style.opacity = near ? .75 : .5;
      f.style.filter = 'blur(' + (near ? .4 : 1.1) + 'px)';
      f.style.setProperty('--dx', (Math.random() * 50 - 25) + 'px');
      f.style.animationDuration = (near ? (strong ? 8 : 12) + Math.random() * 6 : (strong ? 14 : 20) + Math.random() * 12) + 's';
      f.style.animationDelay = (-Math.random() * 24) + 's';
      host.appendChild(f);
    }
  }
  function hearts(host) {
    if (reduced) return;
    for (var i = 0; i < 30; i++) {
      var h = el('span', 'av-ht', ['❤️', '💕', '💗', '💖'][i % 4]);
      h.style.left = (40 + Math.random() * 20) + '%';
      h.style.fontSize = (16 + Math.random() * 18) + 'px';
      h.style.setProperty('--dx', (Math.random() * 240 - 120) + 'px');
      h.style.animationDuration = (4.2 + Math.random() * 2.5) + 's';
      h.style.animationDelay = (Math.random() * 2) + 's';
      host.appendChild(h);
    }
  }
  function confetti(host) {
    if (reduced) return;
    var cols = ['#D62839', '#F5C542', '#F28FAD', '#A3172B', '#2E7D4F', '#FFF4E3'];
    for (var i = 0; i < 70; i++) {
      var c = el('span', 'av-cf'), a = Math.random() * Math.PI * 2, r = 140 + Math.random() * 260;
      c.style.background = cols[i % cols.length];
      c.style.setProperty('--dx', Math.cos(a) * r + 'px');
      c.style.setProperty('--dy', (Math.sin(a) * r + 160) + 'px');
      c.style.setProperty('--rot', (Math.random() * 900 - 450) + 'deg');
      c.style.animationDuration = (2.3 + Math.random() * 1.6) + 's';
      host.appendChild(c);
    }
  }

  /* ── Image du bon pour le partage (préparée à l'ouverture : iOS exige un partage immédiat au toucher) ── */
  var shareFile = null;
  function wrapText(ctx, text, max) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var t2 = line ? line + ' ' + w : w;
      if (ctx.measureText(t2).width > max && line) { lines.push(line); line = w; } else line = t2;
    });
    if (line) lines.push(line);
    return lines;
  }
  function prepareShare(d) {
    shareFile = null;
    var D = DOORS[d];
    if (!D.bon || !window.File || !document.createElement('canvas').toBlob) return;
    var bg = XMAS.bg, ink = XMAS.ink, stripe = XMAS.soft;
    var ready = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('72px "Gloock"'), document.fonts.load('800 36px "Nunito"')
    ]).catch(function () {}) : Promise.resolve();
    ready.then(function () {
      var W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = W; c.height = H;
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.fillStyle = stripe; x.beginPath();
      if (x.roundRect) x.roundRect(110, 300, W - 220, 640, 34); else x.rect(110, 300, W - 220, 640);
      x.fill();
      x.fillStyle = bg;
      [[110, 430], [W - 110, 430]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 30, 0, Math.PI * 2); x.fill(); });
      x.strokeStyle = bg; x.lineWidth = 5; x.setLineDash([18, 14]);
      x.beginPath(); x.moveTo(170, 430); x.lineTo(W - 170, 430); x.stroke(); x.setLineDash([]);
      x.fillStyle = ink; x.textAlign = 'center';
      x.font = '800 40px "Nunito", system-ui, sans-serif';
      x.fillText('Calendrier de l’avent · ' + dateLabel(d), W / 2, 200);
      x.fillText('Bon pour', W / 2, 390);
      x.font = '72px "Gloock", Georgia, serif';
      var lines = wrapText(x, D.bon, W - 340), y = 640 - (lines.length - 1) * 44;
      lines.forEach(function (l) { x.fillText(l, W / 2, y); y += 88; });
      x.font = '120px serif';
      x.fillText('🐨', W / 2, 1150);
      c.toBlob(function (b) { if (b) shareFile = new File([b], 'bon-' + d + '-decembre.png', { type: 'image/png' }); }, 'image/png');
    });
  }
  function stamp(d, tk, anim) {
    if (!tk || tk.querySelector('.av-stamp')) return;
    tk.appendChild(el('span', 'av-stamp' + (anim ? ' anim' : ''), 'Validé ✓'));
    if (!store.val[d]) { store.val[d] = true; save(); }
  }
  function share(d, btn) {
    var text = 'Bon pour ' + DOORS[d].bon, tk = btn.closest('.av-card').querySelector('.av-tk');
    var data = { title: 'Bon pour', text: text };
    if (shareFile && navigator.canShare && navigator.canShare({ files: [shareFile] })) data.files = [shareFile];
    if (navigator.share) { navigator.share(data).then(function () { stamp(d, tk, true); }, function () {}); return; }
    var done = function () { btn.textContent = 'Copié ✓'; stamp(d, tk, true); setTimeout(function () { btn.textContent = 'Partager'; }, 1800); };
    var fallback = function () {
      var ta = el('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove(); done();
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }

  /* ── Réponse à gratter ── */
  function scratch(box) {
    var cv = box.querySelector('canvas'), r = box.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (reduced || !cv.getContext || !r.width) { cv.remove(); return; }
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    var x = cv.getContext('2d');
    x.fillStyle = XMAS.soft; x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = XMAS.ink; x.font = '800 ' + (15 * dpr) + 'px "Nunito", system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('Gratte ici ✨', cv.width / 2, cv.height / 2);
    x.globalCompositeOperation = 'destination-out';
    var down = false, moves = 0, done = false;
    function reveal() { if (done) return; done = true; cv.classList.add('gone'); setTimeout(function () { cv.remove(); }, 850); }
    function pt(e) { var b = cv.getBoundingClientRect(); x.beginPath(); x.arc((e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr, 20 * dpr, 0, Math.PI * 2); x.fill(); }
    function cleared() {
      var data = x.getImageData(0, 0, cv.width, cv.height).data, clear = 0, n = 0;
      for (var i = 3; i < data.length; i += 64) { n++; if (data[i] < 20) clear++; }
      return clear / n;
    }
    cv.addEventListener('pointerdown', function (e) { down = true; try { cv.setPointerCapture(e.pointerId); } catch (err) {} pt(e); });
    cv.addEventListener('pointermove', function (e) { if (!down) return; pt(e); if (++moves % 6 === 0 && cleared() > .45) reveal(); });
    cv.addEventListener('pointerup', function () { down = false; if (cleared() > .3) reveal(); });
    cv.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } });
  }

  /* ── Ouverture « sur scène » : le paquet vu du dessus s'approche, bascule de face,
        tourne sur lui-même, danse, puis s'ouvre en musique ── */
  var busy = false;
  function giftOf(d) { return d === 25 ? GIFTS[0] : GIFTS[(d * 5) % GIFTS.length]; }
  function patOf(d, G) {
    var p = d % 3;
    return p === 0 ? 'repeating-linear-gradient(135deg,' + G[0] + ' 0 10px,' + G[1] + ' 10px 16px)'
      : p === 1 ? 'radial-gradient(circle,' + G[1] + ' 2.4px,transparent 3px) 0 0/14px 14px,' + G[0] : G[0];
  }
  function box3d(w, h, dp, d) {
    var G = giftOf(d), rw = Math.max(4, Math.round(Math.min(w, dp) * .06));
    var st = '--w:' + w + 'px;--h:' + h + 'px;--d:' + dp + 'px;--L:' + Math.round(Math.max(12, h * .22)) + 'px;--rw:' + rw + 'px;--c:' + G[0] + ';--c2:' + shade(G[0], 1.06) +
      ';--cin:' + shade(G[0], .38) + ';--r:' + G[2] + ';--rl:' + shade(G[2], 1.4) + ';--pat:' + patOf(d, G);
    return '<span class="bx stb" style="' + st + '">' +
      '<i class="bot"></i><i class="bf back"></i><i class="bf left"></i><i class="bf right"></i><i class="bin"></i><i class="bf front"></i>' +
      '<span class="lid"><i class="bl l-back"></i><i class="bl l-left"></i><i class="bl l-right"></i><i class="bl l-front"></i>' +
      '<i class="l-top"><b class="tagtop">' + d + '</b></i><span class="bow3">' + bowSvg(G[2]) + '</span></span></span>';
  }
  function kf(y, x, ry, z) { return 'translateY(' + y + 'px) rotateX(' + x + 'deg) rotateY(' + ry + 'deg) rotateZ(' + z + 'deg)'; }
  function stageOpen(b, d) {
    busy = true;
    var big = d === 25, src = big ? b.querySelector('.bx') : b, r = src.getBoundingClientRect(), w, h, dp;
    if (big) { var cs = getComputedStyle(src); w = parseFloat(cs.getPropertyValue('--w')); h = parseFloat(cs.getPropertyValue('--h')); dp = parseFloat(cs.getPropertyValue('--d')); }
    else { w = Math.round(r.width); dp = Math.round(r.height); h = Math.round(Math.min(w, dp) * .78); }
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var stage = el('div', 'av-stage');
    stage.innerHTML = '<div class="stg" style="left:' + cx + 'px;top:' + cy + 'px">' + box3d(w, h, dp, d) + '</div><span class="av-pop2">' + esc(d === 25 ? '🎄' : iconOf(d)) + '</span>';
    root.appendChild(stage);
    var stg = stage.firstChild, bx = stg.firstChild;
    bx.style.marginLeft = (-w / 2) + 'px'; bx.style.marginTop = (-h / 2) + 'px';
    b.classList.add('staging');
    var tx = innerWidth / 2 - cx, ty = innerHeight * .44 - cy, S = Math.min(2.1, 180 / Math.max(w, dp, h)), T = 3400;
    var X0 = big ? -21 : -90, Y0 = big ? -33 : 0;
    stage.animate([{ background: 'rgba(60,8,20,0)' }, { background: 'rgba(60,8,20,.32)', offset: .25 }, { background: 'rgba(60,8,20,.32)' }], { duration: T, fill: 'forwards' });
    stg.animate([
      { transform: 'translate(0px,0px) scale(1)' },
      { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(' + S + ')', offset: .22 },
      { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(' + S + ')' }
    ], { duration: T, easing: 'ease-in-out', fill: 'forwards' });
    bx.animate([
      { transform: kf(0, X0, Y0, 0), offset: 0 },
      { transform: kf(0, X0, Y0, 0), offset: .18 },
      { transform: kf(0, -22, -30, 0), offset: .38 },
      { transform: kf(0, -22, 330, 0), offset: .62 },
      { transform: kf(-24, -22, 330, -8), offset: .69 },
      { transform: kf(0, -22, 330, 7), offset: .76 },
      { transform: kf(-15, -22, 330, -5), offset: .82 },
      { transform: kf(0, -22, 330, 2), offset: .88 },
      { transform: kf(0, -22, 330, 0), offset: 1 }
    ], { duration: T, easing: 'ease-in-out', fill: 'forwards' });
    soundSeq(T);
    setTimeout(function () { bx.classList.add('opening'); stage.querySelector('.av-pop2').classList.add('up'); }, T * .9);
    setTimeout(function () {
      b.classList.remove('now', 'miss', 'staging'); b.classList.add('open');
      stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
      setTimeout(function () { stage.remove(); }, 520);
      busy = false;
      showCard(d);
    }, T + 1000);
  }

  /* ── Sons (synthétisés, sans fichier) : souffle, grelots, « ta-da » ── */
  var actx = null, muted = false;
  try { muted = localStorage.getItem('meteo_avent_mute') === '1'; } catch (e) {}
  function ac() {
    if (muted) return null;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; }
    return actx;
  }
  function tone(f, t0, dur, type, vol) {
    var c = actx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + .05);
  }
  function bell(f, t0) { tone(f, t0, 1.1, 'sine', .11); tone(f * 2.76, t0, .45, 'sine', .035); tone(f * 5.4, t0, .2, 'sine', .018); }
  function whoosh(t0, dur) {
    var c = actx, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), data = buf.getChannelData(0);
    for (var i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(350, t0); f.frequency.exponentialRampToValueAtTime(2600, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.16, t0 + dur * .5); g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(f); f.connect(g); g.connect(c.destination); src.start(t0); src.stop(t0 + dur);
  }
  function soundSeq(T) {
    var c = ac(); if (!c) return;
    var n = c.currentTime + .02, sec = T / 1000;
    whoosh(n, .7);
    whoosh(n + sec * .38, .9);
    [1318.5, 1568, 1760, 1568, 2093, 1760, 2349.3, 2093].forEach(function (f, i) { bell(f, n + sec * .62 + i * .13); });
    [523.25, 659.25, 783.99].forEach(function (f) { tone(f, n + sec * .9, .45, 'triangle', .09); });
    [1046.5, 1318.5].forEach(function (f) { tone(f, n + sec * .9 + .16, 1.1, 'triangle', .1); });
  }

  /* ── Inclinaison : l'iPhone (ou la souris) fait pencher la grille, les ombres suivent ── */
  var needPerm = !!(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function');
  var tilt = { tx: 0, ty: 0, x: 0, y: 0, raf: 0 }, orientOn = false;
  function tiltOK() { try { return localStorage.getItem('meteo_avent_tilt') === '1'; } catch (e) { return false; } }
  function onOrient(e) {
    if (e.gamma == null) return;
    tilt.tx = Math.max(-1, Math.min(1, e.gamma / 22));
    tilt.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 22));
  }
  function onMouse(e) { tilt.tx = (e.clientX / innerWidth - .5) * 1.6; tilt.ty = (e.clientY / innerHeight - .5) * 1.6; }
  function enableOrient() { if (orientOn) return; orientOn = true; window.addEventListener('deviceorientation', onOrient); }
  function askOrient(btn) {
    if (!needPerm) { enableOrient(); return; }
    DeviceOrientationEvent.requestPermission().then(function (st) {
      if (st === 'granted') { enableOrient(); try { localStorage.setItem('meteo_avent_tilt', '1'); } catch (e) {} if (btn) btn.remove(); }
      else if (btn) btn.textContent = 'Inclinaison refusée';
    }).catch(function () {});
  }
  function tiltLoop() {
    tilt.x += (tilt.tx - tilt.x) * .08; tilt.y += (tilt.ty - tilt.y) * .08;
    if (root) {
      var gw = root.querySelector('.av-gw');
      if (gw) gw.style.transform = 'rotateX(' + (tilt.y * -7).toFixed(2) + 'deg) rotateY(' + (tilt.x * 7).toFixed(2) + 'deg)';
      root.style.setProperty('--sx', (tilt.x * -4).toFixed(2) + 'px');
      root.style.setProperty('--sy', (tilt.y * -4).toFixed(2) + 'px');
    }
    tilt.raf = isOpen ? requestAnimationFrame(tiltLoop) : 0;
  }
  function startTilt() {
    if (reduced) return;
    if (window.matchMedia && matchMedia('(hover:hover)').matches) root.addEventListener('mousemove', onMouse);
    if (!needPerm && 'ondeviceorientation' in window) enableOrient();
    if (needPerm && tiltOK()) root.addEventListener('touchend', function once() { root && root.removeEventListener('touchend', once); askOrient(null); });
    if (!tilt.raf) tilt.raf = requestAnimationFrame(tiltLoop);
  }

  /* ── Construction ── */
  var grid, toast, fx;
  function build() {
    var style = el('style'); style.id = 'avent-css'; style.textContent = css; document.head.appendChild(style);

    var gift = el('button', 'avent-gift', '🎁');
    gift.type = 'button'; gift.id = 'aventGift';
    gift.setAttribute('aria-label', 'Calendrier de l’avent'); gift.title = 'Calendrier de l’avent';
    gift.addEventListener('click', function () { openCal(false); });
    var edit = document.getElementById('cityEdit');
    if (edit && edit.parentNode) edit.parentNode.insertBefore(gift, edit.nextSibling);

    if (day > 0 && !reduced) {
      var ps = el('div', 'av-snow av-page-snow'); ps.setAttribute('aria-hidden', 'true');
      snow(ps, day === 5 || day === 25 ? 48 : 22, day === 5 || day === 25);
      document.body.appendChild(ps);
    }
    refreshGift();
    if (due) openCal(true);
  }
  function refreshGift() {
    var g = document.getElementById('aventGift');
    if (g) g.classList.toggle('ping', day > 0 && !store.opened[day]);
  }

  function subLine(first) {
    if (day === 25) return 'Joyeux Noël ! 🎄';
    if (post) return 'À l’année prochaine 🐨';
    var n = 25 - day;
    if (n === 1) return 'Plus qu’un dodo avant Noël 🎄';
    var num = first && day > 1 && !reduced ? '<span class="flip"><span class="o">' + (n + 1) + '</span><span class="n">' + n + '</span></span>' : n;
    return 'Encore ' + num + ' dodos avant Noël 🐨';
  }

  function openCal(first) {
    if (isOpen) return;
    isOpen = true;
    if (due) { due = false; store.seen = today; save(); }
    root = el('div', 'av');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Calendrier de l’avent');
    root.innerHTML =
      '<div class="av-snow" aria-hidden="true"></div>' +
      '<div class="av-in">' +
        '<div class="av-top"><div>' +
          '<div class="av-eye">Calendrier de l’avent' + (test ? '<span class="av-test">test · ' + (post ? 'janvier' : esc(dateLabel(day))) + '</span>' : '') + '</div>' +
          '<h2 class="av-h">Décembre</h2><p class="av-sub">' + subLine(first) + '</p>' +
        (needPerm && !tiltOK() ? '<button type="button" class="av-pill" data-tilt>✨ Activer l’inclinaison</button>' : '') +
        '</div><div class="av-tools">' +
        '<button type="button" class="av-snd" data-snd aria-label="Son">' + (muted ? '🔇' : '🔊') + '</button>' +
        '<button type="button" class="av-x" data-close aria-label="Fermer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div></div>' +
        '<div class="av-gw"><div class="av-grid"></div></div>' +
        '<div class="av-foot"><p class="av-toast" role="status" aria-live="polite"></p><button type="button" class="av-btn" data-close>Voir la météo</button></div>' +
      '</div>';
    grid = root.querySelector('.av-grid'); toast = root.querySelector('.av-toast');
    snow(root.querySelector('.av-snow'), 26, false);
    fx = el('div', 'av-fx'); fx.setAttribute('aria-hidden', 'true'); root.appendChild(fx);
    ORDER.forEach(function (d, i) { var dd = door(d, first ? i : -1); if (d === 25) dd.classList.add('av-xl'); grid.appendChild(dd); });
    startTilt();
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(root);
    var f0 = root.querySelector('.av-d.now') || root.querySelector('[data-close]');
    setTimeout(function () { f0.focus({ preventScroll: true }); }, 60);
  }

  function door(d, i) {
    var b = el('button', 'av-d p' + (d % 3) + (SPAN[d] ? ' ' + SPAN[d] : ''));
    b.type = 'button'; b.dataset.d = d;
    var G = d === 25 ? GIFTS[0] : GIFTS[(d * 5) % GIFTS.length];
    b.style.setProperty('--p', G[0]); b.style.setProperty('--p2', G[1]); b.style.setProperty('--rb', G[2]);
    b.style.setProperty('--pd', shade(G[0], .62)); b.style.setProperty('--rbd', shade(G[2], .74)); b.style.setProperty('--rbl', shade(G[2], 1.4));
    [.42, .5, .62, .55, .75].forEach(function (k, j) { b.style.setProperty('--i' + j, shade(G[0], k)); });
    var opened = !!store.opened[d], lock = d > current, isNow = !opened && !lock && d === current && !post, miss = !opened && !lock && !isNow;
    b.classList.add(opened ? 'open' : lock ? 'lock' : isNow ? 'now' : 'miss');
    if (i >= 0 && !reduced) {
      b.classList.add('drop'); b.style.animationDelay = (i * 55) + 'ms';
      b.addEventListener('animationend', function rm(e) { if (e.target === b) { b.classList.remove('drop'); b.removeEventListener('animationend', rm); } });
    }
    b.setAttribute('aria-label', dateLabel(d) + (opened ? ', ouvert' : lock ? ', pas encore' : isNow ? ', à ouvrir aujourd’hui' : ', à rattraper'));
    if (d === 25) {
      b.innerHTML = '<span class="sc3" aria-hidden="true"><span class="bx" style="--c:' + G[0] + ';--c2:' + shade(G[0], 1.06) + ';--cin:' + shade(G[0], .38) + ';--r:' + G[2] + ';--rl:' + shade(G[2], 1.4) + '">' +
        '<i class="bot"></i><i class="bf back"></i><i class="bf left"></i><i class="bf right"></i><i class="bin"></i><i class="bf front"></i>' +
        '<span class="tag3">25</span>' +
        '<span class="lid"><i class="bl l-back"></i><i class="bl l-left"></i><i class="bl l-right"></i><i class="bl l-front"></i><i class="l-top"></i>' +
        '<span class="bow3">' + bowSvg(G[2]) + '</span></span></span></span>' +
        (miss ? '<span class="mt" aria-hidden="true">à rattraper</span>' : '');
      return b;
    }
    b.innerHTML = '<span class="b" aria-hidden="true"><i class="wt"></i><i class="wl"></i><i class="wr"></i><i class="wb"></i><i class="fo">' + esc(iconOf(d)) + '</i></span>' +
      '<span class="g" aria-hidden="true"><span class="fl l"></span><span class="fl r"></span><span class="rb v"></span><span class="rb h"></span>' +
      '<span class="tag" style="--r:' + (((d * 37) % 17) - 8) + 'deg">' + d + '</span>' +
      (isNow ? '<span class="bow">' + bowSvg(G[2]) + '</span>' : '') + '</span>' +
      (miss ? '<span class="mt" aria-hidden="true">à rattraper</span>' : '');
    return b;
  }

  function onClick(e) {
    if (busy) return;
    if (e.target.closest('[data-snd]')) {
      muted = !muted; try { localStorage.setItem('meteo_avent_mute', muted ? '1' : '0'); } catch (err) {}
      e.target.closest('[data-snd]').textContent = muted ? '🔇' : '🔊'; return;
    }
    var tb = e.target.closest('[data-tilt]'); if (tb) { askOrient(tb); return; }
    var w = e.target.closest('.av-card-w');
    if (w) {
      if (e.target === w || e.target.closest('[data-back]')) { closeCard(); return; }
      var s = e.target.closest('[data-share]'); if (s) { share(+w.dataset.d, s); return; }
      cardAction(e, w);
      return;
    }
    if (e.target.closest('[data-close]')) { closeCal(); return; }
    var b = e.target.closest('.av-d');
    if (!b) return;
    var d = +b.dataset.d;
    if (d > current) {
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      if (!reduced) { var lk = el('span', 'av-lk', '🔒'); b.appendChild(lk); setTimeout(function () { lk.remove(); }, 1600); }
      var n = d - current;
      toast.textContent = 'Patience, encore ' + n + ' dodo' + (n > 1 ? 's' : '') + ' 🐨';
      return;
    }
    toast.textContent = '';
    if (b.classList.contains('open')) { showCard(d); return; }
    if (!store.opened[d]) { store.opened[d] = true; save(); refreshGift(); }
    b.setAttribute('aria-label', dateLabel(d) + ', ouvert');
    if (reduced) { b.classList.remove('now', 'miss'); b.classList.add('open'); showCard(d); return; }
    stageOpen(b, d);
  }

  function cardInner(d, fresh) {
    var D = DOORS[d], v = store.val[d], h = '<div class="av-day">' + esc(dateLabel(d)) + '</div>', main = '';
    if (D.fx === 'xmas') h += KOALA.replace('class="av-kx"', 'class="av-kx pop"');
    if (D.big) h += '<div class="av-big" role="img" aria-label="Regard">' + esc(D.big) + '</div>';
    if (D.t) { if (D.t.indexOf('{temp}') >= 0 || D.t.indexOf('{ciel}') >= 0) h += wxIcon(); h += '<p class="av-msg">' + esc(textOf(d)) + '</p>'; }
    if (D.ch) {
      var emo = D.ch.every(function (c) { return c.length <= 3; });
      h += '<div class="av-ch' + (emo ? ' emo' : '') + '">' + D.ch.map(function (c, i) {
        return '<button type="button" class="av-cb' + (v === i ? ' on' : '') + '" data-ch="' + i + '">' + esc(c) + '</button>';
      }).join('') + '</div><p class="av-res-t">' + (typeof v === 'number' ? 'Ton choix : <b>' + esc(D.ch[v]) + '</b>' : 'Touche ta réponse') + '</p>';
      if (typeof v === 'number') main = '<button type="button" class="av-btn" data-shch>Partager mon choix</button>';
    }
    if (D.q && D.opts) {
      h += '<p class="av-msg">' + esc(D.q) + '</p><div class="av-ch q">' + D.opts.map(function (o, i) {
        return '<button type="button" class="av-cb' + (v === true && i === D.ok ? ' on' : '') + '" data-qz="' + i + '"' + (v === true ? ' disabled' : '') + '>' + esc(o) + '</button>';
      }).join('') + '</div><p class="av-res-t av-qm">' + (v === true ? '<span class="av-good">' + esc(D.a) + '</span>' : '') + '</p>';
    } else if (D.q) {
      h += '<p class="av-msg">' + esc(D.q) + '</p><div class="av-sc"><p class="ans">' + esc(D.a) + '</p><canvas tabindex="0" aria-label="Réponse cachée : gratte ou appuie sur Entrée"></canvas></div>';
    }
    if (D.hunt || D.defi) {
      h += '<div class="av-res"><p class="av-msg">' + esc(D.hunt || D.defi) + '</p>' +
        (v === true ? '<span class="av-stamp' + (fresh ? ' anim' : '') + '">' + (D.hunt ? 'Trouvé ✓' : 'Relevé ✓') + '</span>' : '') + '</div>';
      main = v === true ? '<button type="button" class="av-btn" data-shdone>Partager</button>'
        : '<button type="button" class="av-btn" data-done>' + (D.hunt ? 'Trouvé ! 🎉' : 'Fait ✓') + '</button>';
    }
    if (D.bon) {
      h += '<div class="av-tk"><div class="tl">Bon pour</div><div class="tt">' + esc(D.bon) + '</div>' + (v ? '<span class="av-stamp">Validé ✓</span>' : '') + '</div>';
      main = '<button type="button" class="av-btn" data-share>Partager</button>';
    }
    return h + '<div class="av-acts">' + main + '<button type="button" class="av-link" data-back>Retour au calendrier</button></div>';
  }
  function refreshCard(w, d, fresh) {
    w.querySelector('.av-card').innerHTML = cardInner(d, fresh);
    var f = w.querySelector('.av-btn') || w.querySelector('[data-back]'); if (f) f.focus({ preventScroll: true });
  }
  /* Partage d'un texte simple (choix, trésor, défi) : feuille de partage iPhone, sinon copie */
  function shareTxt(text, btn) {
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    var done = function () { var t = btn.textContent; btn.textContent = 'Copié ✓'; setTimeout(function () { btn.textContent = t; }, 1800); };
    var fallback = function () {
      var ta = el('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove(); done();
    };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }
  function cardAction(e, w) {
    var d = +w.dataset.d, D = DOORS[d], t;
    if ((t = e.target.closest('[data-ch]'))) { store.val[d] = +t.dataset.ch; save(); refreshCard(w, d); return true; }
    if ((t = e.target.closest('[data-shch]'))) { shareTxt(dateLabel(d) + ' : je choisis ' + D.ch[store.val[d]], t); return true; }
    if ((t = e.target.closest('[data-qz]'))) {
      if (+t.dataset.qz === D.ok) { store.val[d] = true; save(); refreshCard(w, d); fx.innerHTML = ''; confetti(fx); }
      else {
        t.classList.remove('no'); void t.offsetWidth; t.classList.add('no');
        var m = w.querySelector('.av-qm'); if (m) m.innerHTML = 'Raté ! 🐨 Réessaie';
      }
      return true;
    }
    if ((t = e.target.closest('[data-done]'))) { store.val[d] = true; save(); refreshCard(w, d, true); fx.innerHTML = ''; confetti(fx); return true; }
    if ((t = e.target.closest('[data-shdone]'))) {
      shareTxt(D.hunt ? 'J’ai trouvé le trésor du ' + dateLabel(d) + ' 🎉' : 'Défi du ' + dateLabel(d) + ' relevé ✓ 🎅📸', t); return true;
    }
    return false;
  }

  function showCard(d) {
    if (!root || root.querySelector('.av-card-w')) return;
    var D = DOORS[d];
    var w = el('div', 'av-card-w'); w.dataset.d = d;
    w.innerHTML = '<div class="av-card" role="document">' + cardInner(d) + '</div>';
    root.appendChild(w);
    if (D.q && !D.opts) scratch(w.querySelector('.av-sc'));
    prepareShare(d);
    fx.innerHTML = '';
    if (D.fx === 'snow' || D.fx === 'xmas') {
      /* Neige forte derrière la fenêtre du message, jamais par-dessus */
      var fs = el('div', 'av-fx av-fxs'); fs.setAttribute('aria-hidden', 'true'); fs.style.zIndex = 2;
      root.insertBefore(fs, w);
      snow(fs, D.fx === 'xmas' ? 70 : 60, true);
    }
    if (D.fx === 'hearts') hearts(fx);
    if (D.fx === 'xmas') setTimeout(function () { confetti(fx); }, 350);
    var btn = w.querySelector('.av-btn') || w.querySelector('[data-back]');
    setTimeout(function () { btn.focus({ preventScroll: true }); }, 60);
  }
  function closeCard() {
    var w = root && root.querySelector('.av-card-w');
    if (!w) return false;
    var d = w.dataset.d, fs = root.querySelector('.av-fxs');
    w.remove(); fx.innerHTML = ''; if (fs) fs.remove();
    var b = root.querySelector('.av-d[data-d="' + d + '"]'); if (b) b.focus({ preventScroll: true });
    return true;
  }
  function onKey(e) { if (e.key === 'Escape') { if (!closeCard()) closeCal(); } }

  /* Fermeture : le calendrier rétrécit et s'envole vers l'icône 🎁 */
  function closeCal() {
    if (!isOpen || !root) return;
    document.removeEventListener('keydown', onKey);
    var r = root; root = null;
    var g = document.getElementById('aventGift'), gr = g && g.getBoundingClientRect();
    var toGift = !reduced && gr && gr.width && gr.top >= 0 && gr.bottom <= innerHeight;
    if (toGift) { r.style.transformOrigin = (gr.left + gr.width / 2) + 'px ' + (gr.top + gr.height / 2) + 'px'; r.classList.add('out-gift'); }
    else r.classList.add('out');
    setTimeout(function () {
      r.remove();
      document.documentElement.style.overflow = '';
      isOpen = false;
      if (g) {
        if (toGift) { g.classList.remove('catch'); void g.offsetWidth; g.classList.add('catch'); setTimeout(function () { g.classList.remove('catch'); }, 950); }
        g.focus({ preventScroll: true });
      }
      var list = waiting; waiting = [];
      list.forEach(function (fn) { try { fn(); } catch (err) {} });
    }, reduced ? 0 : 880);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
