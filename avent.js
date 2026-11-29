/* avent.js — Calendrier de l'avent de meteo.html
 * Du 1er au 25 décembre : s'ouvre en plein écran à la première visite du jour, quelle que soit l'heure.
 * S'ajoute au reste de la page (message koala, mode conduite…) sans rien remplacer :
 * le message koala attend la fermeture du calendrier.
 * Icône 🎁 à côté du nom de la ville pour le rouvrir, du 1er décembre au 25 janvier.
 * Test : ?avent=5 simule le 5 décembre (rien n'est enregistré), ?avent=26 simule janvier, ?avent=reset efface l'historique.
 * Couleurs : celles de la palette tirée au hasard par la page (--bg, --ink, --ink2, --stripe).
 */
(function () {
  'use strict';

  /* ── Contenu des portes : t = message, bon = « Bon pour », q/a = devinette, big = grand emoji seul,
        alt = message sans météo, fx = effet (snow, hearts, xmas) ── */
  var DOORS = {
    1:  { t: 'Premier jour de l’avent, petit koala 🐨 24 portes, 24 petites surprises. Pour commencer :', bon: 'un bisou tour du monde 🌍💋' },
    2:  { t: 'Mercredi, jour off : le koala décrète une journée pyjama officielle 🛋️' },
    3:  { t: 'Il fait {temp}° dehors. Mission du jour : plaid, chocolat chaud, zéro effort ☕️', alt: 'Il fait froid dehors. Mission du jour : plaid, chocolat chaud, zéro effort ☕️' },
    4:  { bon: 'un chocolat chaud maison avec chantilly, servi au lit ☕️' },
    5:  { t: 'Debout à midi… mais il neige sur ta météo ❄️🐨', fx: 'snow' },
    6:  { q: 'Devinette : qu’est-ce qui est tout doux et qui t’aime plus que l’eucalyptus ?', a: 'Moi 🐨' },
    7:  { t: 'Le lundi, c’est spaghetti 🍝 Ce soir, le koala cuisine (enfin, il essaie).' },
    8:  { t: 'Raconte-moi ton plus beau souvenir de 2026. Je te dis le mien 📸' },
    9:  { bon: 'un câlin à la demande, valable 24 h 🫂' },
    10: { t: '{temp}° et {ciel} : la météo est formelle, aujourd’hui c’est câlins 🐨', alt: 'La météo est formelle : aujourd’hui c’est câlins 🐨' },
    11: { t: 'Le koala a déjà mangé la moitié des chocolats du calendrier 🍫 (chut)' },
    12: { big: '👀' },
    13: { bon: 'une soirée film. Tu choisis, je ne dis rien (promis) 🎬' },
    14: { q: 'Vrai ou faux : un koala dort 20 h par jour ?', a: 'Vrai. Toi, presque 🐨💤' },
    15: { bon: 'un massage, non négociable ✋' },
    16: { t: 'Le koala a commencé à décorer son eucalyptus 🎄🐨' },
    17: { t: 'Le koala a écrit au Père Noël : plus de câlins, plus de chocolat, plus de siestes. Et toi, tu as demandé quoi ? 🎅' },
    18: { bon: 'un resto, c’est toi qui choisis 🍝' },
    19: { t: 'Plus que 6 dodos avant Noël 🎄', fx: 'hearts' },
    20: { bon: 'un petit-déjeuner au lit, viennoiseries comprises 🥐' },
    21: { t: 'Solstice d’hiver : la nuit la plus longue de l’année. Parfaite pour se blottir 🌙' },
    22: { t: '{temp}° : si tu as froid, j’ai un pull bien trop grand pour toi 🧶', alt: 'S’il fait froid, j’ai un pull bien trop grand pour toi 🧶' },
    23: { t: 'Avant-veille de Noël : le koala emballe ses derniers cadeaux en cachette 🎁' },
    24: { t: 'Dernière porte ! Demain le Père Noël passe. Le koala, lui, est déjà sous le sapin 🎄🐨' },
    25: { t: 'Joyeux Noël mon bb 🎄🐨', fx: 'xmas' }
  };
  /* Ordre des portes dans la grille (mélangé, comme un vrai calendrier) ; la 25 est en bas, en grand */
  var ORDER = [7, 18, 3, 22, 11, 1, 15, 9, 20, 5, 13, 24, 2, 16, 10, 21, 6, 14, 4, 19, 12, 23, 8, 17];

  var KEY = 'meteo_avent_v1';
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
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
    if (test) return { opened: {}, seen: '' };
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.opened) return o; } catch (e) {}
    return { opened: {}, seen: '' };
  }
  var store = load();
  function save() { if (!test) { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} } }

  var due = active && day > 0 && store.seen !== today;   // ouverture automatique (1er → 25 déc.)
  var isOpen = false, waiting = [], weather = null, root = null;

  /* API pour meteo.html : le message koala attend la fermeture du calendrier */
  window.Avent = {
    isBlocking: function () { return isOpen || due; },
    onClose: function (fn) { waiting.push(fn); },
    setWeather: function (temp, ciel) { weather = { temp: temp, ciel: String(ciel || '').toLowerCase() }; },
    open: function () { if (active) openCal(); }
  };
  if (!active) return;

  /* ── Styles ── */
  var css = [
    '.av{position:fixed;inset:0;z-index:1050;background:var(--bg,#F5F0E8);color:var(--ink,#6B1A1A);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;animation:avIn .45s ease both}',
    '.av.out{animation:avOut .45s cubic-bezier(.6,0,.4,1) forwards}',
    '@keyframes avIn{from{opacity:0}to{opacity:1}}',
    '@keyframes avOut{to{opacity:0;transform:translateY(-6%)}}',
    '.av-in{max-width:760px;margin:0 auto;padding:max(1.4rem,env(safe-area-inset-top)) 16px max(2rem,env(safe-area-inset-bottom))}',
    '.av-top{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}',
    '.av-eye{font-family:"Space Grotesk",sans-serif;font-size:.68rem;letter-spacing:.2em;text-transform:uppercase;color:var(--ink2,rgba(107,26,26,.45))}',
    '.av-h{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:300;font-size:clamp(2.6rem,11vw,4rem);line-height:1;margin:.25rem 0 .35rem}',
    '.av-sub{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:1.2rem;color:var(--ink2,rgba(107,26,26,.45));min-height:1.5em}',
    '.av-x{background:none;border:none;cursor:pointer;color:var(--ink2);padding:.5rem;line-height:0;margin:-.3rem -.4rem 0 0}',
    '.av-x:hover{color:var(--ink)}',
    '.av-test{display:inline-block;margin-left:.5rem;padding:.1rem .4rem;border:1px solid currentColor;border-radius:3px;font-size:.6rem}',
    '.av-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:1.4rem 0 8px;perspective:900px}',
    '@media(min-width:640px){.av-grid{grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}}',
    '.av-d{position:relative;aspect-ratio:1;border:none;padding:0;cursor:pointer;background:none;color:inherit;font:inherit;-webkit-tap-highlight-color:transparent}',
    '.av-d .f{position:absolute;inset:0;display:grid;place-items:center;border-radius:6px;background:var(--stripe,#B8C9E8);transform-origin:left center;transition:transform .55s cubic-bezier(.3,.7,.2,1),box-shadow .3s;backface-visibility:hidden;-webkit-backface-visibility:hidden;z-index:1}',
    '.av-d .f span{font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(1.5rem,6.5vw,2.2rem);line-height:1}',
    '.av-d .b{position:absolute;inset:0;display:grid;place-items:center;border-radius:6px;border:1px solid var(--ink2);font-size:clamp(1.3rem,6vw,1.9rem)}',
    '.av-d.open .f{transform:rotateY(-105deg);box-shadow:-6px 0 14px -8px rgba(0,0,0,.35)}',
    '.av-d:not(.open) .b{visibility:hidden}',
    '.av-d.lock .f{filter:saturate(.35) brightness(1.06)}',
    '.av-d.lock .f span{opacity:.45}',
    '.av-d.now .f{box-shadow:0 0 0 2px var(--ink),0 0 0 6px var(--bg);animation:avPulse 1.8s ease-in-out infinite}',
    '@keyframes avPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}',
    '.av-d.miss .f::after{content:"";position:absolute;top:7px;right:7px;width:8px;height:8px;border-radius:50%;background:var(--ink)}',
    '.av-d.shake .f{animation:avShake .45s ease}',
    '@keyframes avShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}',
    '.av-d.xl{grid-column:1/-1;aspect-ratio:auto;height:96px}',
    '.av-d.xl .f span{font-size:2.6rem}',
    '.av-foot{display:flex;flex-direction:column;align-items:center;gap:.7rem;margin-top:1.6rem}',
    '.av-btn{background:var(--ink);color:var(--bg);border:none;padding:.85rem 1.8rem;border-radius:4px;cursor:pointer;font-family:"Space Grotesk",sans-serif;font-size:.74rem;letter-spacing:.16em;text-transform:uppercase;transition:opacity .2s,transform .15s}',
    '.av-btn:hover{opacity:.88}.av-btn:active{transform:scale(.97)}',
    '.av-btn.ghost{background:none;color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink2)}',
    '.av-toast{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:1.15rem;min-height:1.4em;text-align:center}',
    '.av-card-w{position:fixed;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;padding:1.5rem;background:rgba(0,0,0,.28);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:avIn .3s ease}',
    '.av-card{position:relative;width:100%;max-width:380px;max-height:100%;overflow-y:auto;background:var(--bg);border-radius:8px;padding:2.4rem 1.8rem 1.7rem;text-align:center;box-shadow:0 28px 64px -20px rgba(0,0,0,.45);animation:avFlip .6s cubic-bezier(.16,1,.3,1)}',
    '@keyframes avFlip{from{transform:perspective(900px) rotateY(-70deg) translateY(10px);opacity:0}to{transform:none;opacity:1}}',
    '.av-day{font-family:"Space Grotesk",sans-serif;font-size:.66rem;letter-spacing:.2em;text-transform:uppercase;color:var(--ink2)}',
    '.av-msg{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:300;font-size:1.6rem;line-height:1.3;margin:.7rem 0 1.2rem}',
    '.av-big{font-size:6rem;line-height:1;margin:.6rem 0 1.2rem;animation:avBlink 3s ease-in-out infinite}',
    '@keyframes avBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}',
    '.av-bon{border:1.5px dashed var(--ink);border-radius:6px;padding:1.1rem 1rem 1.2rem;margin:.4rem 0 1.1rem}',
    '.av-bon small{display:block;font-family:"Space Grotesk",sans-serif;font-size:.64rem;letter-spacing:.24em;text-transform:uppercase;color:var(--ink2);margin-bottom:.45rem}',
    '.av-bon b{display:block;font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:400;font-size:1.55rem;line-height:1.25}',
    '.av-ans{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:1.5rem;margin:-.4rem 0 1.2rem;animation:avIn .4s ease}',
    '.av-acts{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}',
    '.av-koala{position:relative;display:inline-block;font-size:4.6rem;line-height:1;margin:1.1rem 0 .2rem}',
    '.av-koala::before{content:"";position:absolute;left:50%;top:-.34em;width:.62em;height:.5em;transform:translateX(-50%) rotate(-12deg);background:#C8102E;clip-path:polygon(0 100%,100% 100%,62% 0);border-radius:2px}',
    '.av-koala::after{content:"";position:absolute;left:calc(50% + .2em);top:-.42em;width:.16em;height:.16em;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.06)}',
    '.av-hat{position:absolute;left:50%;top:-.02em;width:.7em;height:.12em;transform:translateX(-50%) rotate(-12deg);background:#fff;border-radius:.06em;z-index:1}',
    '.av-fx{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:3}',
    '.av-snow{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:60}',
    '.av-fl{position:absolute;top:-24px;color:var(--ink2);user-select:none;animation:avFall linear infinite}',
    '@keyframes avFall{to{transform:translate3d(var(--dx,20px),calc(100vh + 40px),0) rotate(220deg)}}',
    '.av-ht{position:absolute;top:-30px;user-select:none;animation:avFall linear forwards}',
    '.avent-gift{background:none;border:none;cursor:pointer;padding:.35rem;font-size:1.15rem;line-height:1;align-self:center;transition:transform .2s}',
    '.avent-gift:hover{transform:rotate(-10deg) scale(1.1)}',
    '.avent-gift.ping{animation:avGift 2.4s ease-in-out infinite}',
    '@keyframes avGift{0%,80%,100%{transform:none}85%{transform:rotate(-14deg) scale(1.15)}90%{transform:rotate(12deg) scale(1.15)}95%{transform:rotate(-6deg)}}',
    '@media(prefers-reduced-motion:reduce){.av,.av.out,.av-card,.av-d .f,.av-d.now .f,.av-big,.avent-gift.ping{animation:none!important;transition:none!important}}'
  ].join('');

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dateLabel(d) { return d + (d === 1 ? 'er' : '') + ' décembre'; }
  function dodos(n) { return n <= 0 ? '' : n === 1 ? 'Plus qu’un dodo avant Noël 🎄' : 'Encore ' + n + ' dodos avant Noël 🐨'; }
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
    if (D.q) return '❓';
    var m = null;
    try { m = (D.t || '').match(new RegExp('\\p{Extended_Pictographic}', 'u')); } catch (e) {}
    return m ? m[0] : '✨';
  }

  /* ── Neige et cœurs ── */
  function snow(host, n, big) {
    if (reduced) return;
    for (var i = 0; i < n; i++) {
      var f = el('span', 'av-fl', '❄');
      var size = (big ? 10 : 8) + Math.random() * (big ? 14 : 8);
      f.style.left = (Math.random() * 100) + '%';
      f.style.fontSize = size + 'px';
      f.style.opacity = (big ? .55 : .35) + Math.random() * .3;
      f.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
      f.style.animationDuration = (big ? 7 : 11) + Math.random() * 8 + 's';
      f.style.animationDelay = (-Math.random() * 18) + 's';
      host.appendChild(f);
    }
  }
  function hearts(host) {
    if (reduced) return;
    for (var i = 0; i < 34; i++) {
      var h = el('span', 'av-ht', ['❤️', '💕', '💗', '💖'][i % 4]);
      h.style.left = (Math.random() * 100) + '%';
      h.style.fontSize = (16 + Math.random() * 18) + 'px';
      h.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
      h.style.animationDuration = (3 + Math.random() * 2.5) + 's';
      h.style.animationDelay = (Math.random() * 1.4) + 's';
      host.appendChild(h);
    }
    setTimeout(function () { host.innerHTML = ''; }, 6000);
  }

  /* ── Image du bon pour le partage (préparée à l'ouverture : iOS exige un partage immédiat au toucher) ── */
  var shareFile = null;
  function wrap(ctx, text, max) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) {
      var test2 = line ? line + ' ' + w : w;
      if (ctx.measureText(test2).width > max && line) { lines.push(line); line = w; } else line = test2;
    });
    if (line) lines.push(line);
    return lines;
  }
  function prepareShare(d) {
    shareFile = null;
    var D = DOORS[d];
    if (!D.bon || !window.File || !document.createElement('canvas').toBlob) return;
    var css2 = getComputedStyle(document.documentElement);
    var bg = css2.getPropertyValue('--bg').trim() || '#F5F0E8', ink = css2.getPropertyValue('--ink').trim() || '#6B1A1A';
    var stripe = css2.getPropertyValue('--stripe').trim() || '#B8C9E8';
    var ready = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('italic 300 80px "Cormorant Garamond"'), document.fonts.load('500 30px "Space Grotesk"')
    ]).catch(function () {}) : Promise.resolve();
    ready.then(function () {
      var W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = W; c.height = H;
      x.fillStyle = stripe; x.fillRect(0, 0, W, H);
      x.fillStyle = bg; x.fillRect(60, 60, W - 120, H - 120);
      x.strokeStyle = ink; x.lineWidth = 4; x.setLineDash([22, 16]);
      x.strokeRect(120, 300, W - 240, 620); x.setLineDash([]);
      x.fillStyle = ink; x.textAlign = 'center';
      x.font = '500 30px "Space Grotesk", sans-serif';
      if ('letterSpacing' in x) x.letterSpacing = '10px';
      x.fillText('CALENDRIER DE L’AVENT · ' + dateLabel(d).toUpperCase(), W / 2, 200);
      x.fillText('BON POUR', W / 2, 400);
      if ('letterSpacing' in x) x.letterSpacing = '0px';
      x.font = 'italic 300 80px "Cormorant Garamond", Georgia, serif';
      var lines = wrap(x, D.bon, W - 360), y = 610 - (lines.length - 1) * 48;
      lines.forEach(function (l) { x.fillText(l, W / 2, y); y += 96; });
      x.font = '120px serif';
      x.fillText('🐨', W / 2, 1130);
      c.toBlob(function (b) { if (b) shareFile = new File([b], 'bon-' + d + '-decembre.png', { type: 'image/png' }); }, 'image/png');
    });
  }
  function share(d, btn) {
    var text = 'Bon pour : ' + DOORS[d].bon;
    var data = { title: 'Bon pour', text: text };
    if (shareFile && navigator.canShare && navigator.canShare({ files: [shareFile] })) data.files = [shareFile];
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    var done = function () { btn.textContent = 'Copié ✓'; setTimeout(function () { btn.textContent = 'Partager'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {}); else done();
  }

  /* ── Construction ── */
  var grid, toast, fx, pageSnow;
  function build() {
    var style = el('style'); style.id = 'avent-css'; style.textContent = css; document.head.appendChild(style);

    var gift = el('button', 'avent-gift', '🎁');
    gift.type = 'button'; gift.id = 'aventGift';
    gift.setAttribute('aria-label', 'Calendrier de l’avent'); gift.title = 'Calendrier de l’avent';
    gift.addEventListener('click', openCal);
    var edit = document.getElementById('cityEdit');
    if (edit && edit.parentNode) edit.parentNode.insertBefore(gift, edit.nextSibling);

    if (day > 0 && !reduced) {
      pageSnow = el('div', 'av-snow'); pageSnow.setAttribute('aria-hidden', 'true');
      snow(pageSnow, day === 5 || day === 25 ? 40 : 14, day === 5 || day === 25);
      document.body.appendChild(pageSnow);
    }
    refreshGift();
    if (due) openCal();
  }
  function refreshGift() {
    var g = document.getElementById('aventGift');
    if (g) g.classList.toggle('ping', day > 0 && !store.opened[day]);
  }

  function openCal() {
    if (isOpen) return;
    isOpen = true;
    if (due) { due = false; store.seen = today; save(); }
    root = el('div', 'av');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Calendrier de l’avent');
    var sub = day === 25 ? 'Joyeux Noël ! 🎄' : post ? 'À l’année prochaine 🐨' : dodos(25 - day);
    root.innerHTML =
      '<div class="av-in">' +
        '<div class="av-top"><div>' +
          '<div class="av-eye">Calendrier de l’avent' + (test ? '<span class="av-test">test · ' + (post ? 'janvier' : esc(dateLabel(day))) + '</span>' : '') + '</div>' +
          '<h2 class="av-h">Décembre</h2><p class="av-sub">' + esc(sub) + '</p>' +
        '</div><button type="button" class="av-x" data-close aria-label="Fermer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>' +
        '<div class="av-grid"></div>' +
        '<div class="av-foot"><p class="av-toast" role="status" aria-live="polite"></p><button type="button" class="av-btn" data-close>Voir la météo</button></div>' +
      '</div>';
    grid = root.querySelector('.av-grid'); toast = root.querySelector('.av-toast');
    fx = el('div', 'av-fx'); fx.setAttribute('aria-hidden', 'true'); root.appendChild(fx);
    ORDER.concat([25]).forEach(function (d) { grid.appendChild(door(d)); });
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(root);
    var first = root.querySelector('.av-d.now') || root.querySelector('[data-close]');
    setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
  }
  function door(d) {
    var b = el('button', 'av-d' + (d === 25 ? ' xl' : ''));
    b.type = 'button'; b.dataset.d = d;
    var opened = !!store.opened[d], lock = d > current;
    if (opened) b.classList.add('open');
    else if (lock) b.classList.add('lock');
    else if (d === current && !post) b.classList.add('now');
    else b.classList.add('miss');
    b.setAttribute('aria-label', dateLabel(d) + (opened ? ', ouverte' : lock ? ', pas encore' : d === current ? ', à ouvrir aujourd’hui' : ', oubliée'));
    b.innerHTML = '<span class="b" aria-hidden="true">' + esc(iconOf(d)) + '</span><span class="f" aria-hidden="true"><span>' + d + '</span></span>';
    return b;
  }

  function onClick(e) {
    if (e.target.closest('[data-close]') && !e.target.closest('.av-card-w')) { closeCal(); return; }
    var w = e.target.closest('.av-card-w');
    if (w) {
      if (e.target === w || e.target.closest('[data-back]')) { closeCard(); return; }
      if (e.target.closest('[data-ans]')) { var a = e.target.closest('[data-ans]'); a.outerHTML = '<p class="av-ans">' + esc(DOORS[+w.dataset.d].a) + '</p>'; return; }
      var s = e.target.closest('[data-share]'); if (s) share(+w.dataset.d, s);
      return;
    }
    var b = e.target.closest('.av-d');
    if (!b) return;
    var d = +b.dataset.d;
    if (d > current) {
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      var n = d - current;
      toast.textContent = 'Patience, encore ' + n + ' dodo' + (n > 1 ? 's' : '') + ' 🐨';
      return;
    }
    toast.textContent = '';
    var was = b.classList.contains('open');
    b.classList.remove('now', 'miss'); b.classList.add('open');
    b.setAttribute('aria-label', dateLabel(d) + ', ouverte');
    if (!store.opened[d]) { store.opened[d] = true; save(); refreshGift(); }
    setTimeout(function () { showCard(d); }, was || reduced ? 0 : 480);
  }

  function showCard(d) {
    var D = DOORS[d], h = '<div class="av-day">' + esc(dateLabel(d)) + '</div>';
    if (D.fx === 'xmas') h += '<div class="av-koala" aria-hidden="true"><span class="av-hat"></span>🐨</div>';
    if (D.big) h += '<div class="av-big" aria-label="Regard">' + esc(D.big) + '</div>';
    if (D.t) h += '<p class="av-msg">' + esc(textOf(d)) + '</p>';
    if (D.q) h += '<p class="av-msg">' + esc(D.q) + '</p><div class="av-acts" style="margin-bottom:1.2rem"><button type="button" class="av-btn ghost" data-ans>Voir la réponse</button></div>';
    if (D.bon) h += '<div class="av-bon"><small>Bon pour</small><b>' + esc(D.bon) + '</b></div>';
    h += '<div class="av-acts">' + (D.bon ? '<button type="button" class="av-btn" data-share>Partager</button>' : '') +
      '<button type="button" class="av-btn' + (D.bon ? ' ghost' : '') + '" data-back>Retour</button></div>';
    var w = el('div', 'av-card-w'); w.dataset.d = d;
    w.innerHTML = '<div class="av-card" role="document">' + h + '</div>';
    root.appendChild(w);
    prepareShare(d);
    if (D.fx === 'snow' || D.fx === 'xmas') { fx.innerHTML = ''; snow(fx, 46, true); }
    if (D.fx === 'hearts') { fx.innerHTML = ''; hearts(fx); }
    var btn = w.querySelector('[data-share]') || w.querySelector('[data-back]');
    setTimeout(function () { btn.focus({ preventScroll: true }); }, 60);
  }
  function closeCard() {
    var w = root && root.querySelector('.av-card-w');
    if (!w) return false;
    var d = w.dataset.d; w.remove(); fx.innerHTML = '';
    var b = grid.querySelector('[data-d="' + d + '"]'); if (b) b.focus({ preventScroll: true });
    return true;
  }
  function onKey(e) { if (e.key === 'Escape') { if (!closeCard()) closeCal(); } }

  function closeCal() {
    if (!isOpen) return;
    document.removeEventListener('keydown', onKey);
    var r = root; root = null;
    r.classList.add('out');
    setTimeout(function () {
      r.remove();
      document.documentElement.style.overflow = '';
      isOpen = false;
      var g = document.getElementById('aventGift'); if (g) g.focus({ preventScroll: true });
      var list = waiting; waiting = [];
      list.forEach(function (fn) { try { fn(); } catch (err) {} });
    }, reduced ? 0 : 430);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
