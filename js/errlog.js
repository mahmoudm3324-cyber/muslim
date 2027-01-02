/* ===== error log, opening screen and boot watchdog (loaded first, depends on nothing) =====
   Keeps the last 30 distinct script errors on the device (localStorage "ms:errlog") so the health check can show them
   and the user can send them with a report. Nothing is ever sent anywhere automatically. */
(function(){
'use strict';
var KEY = 'ms:errlog', MAX = 30, mem = [];
var NOISE = /ResizeObserver loop|Script error\.?$|navigator\.vibrate|The play\(\) request was interrupted|NotAllowedError: play\(\)|AbortError/i;
function load(){ try{ var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }catch(e){ return mem; } }
function save(a){ mem = a; try{ localStorage.setItem(KEY, JSON.stringify(a)); }catch(e){} }
function short(s, n){ s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…' : s; }
function where(src){ src = String(src || ''); var i = src.indexOf('/js/'); return i >= 0 ? src.slice(i + 1) : short(src.replace(/^https?:\/\/[^/]+\//, ''), 80); }
function add(kind, msg, src, line, col, stack){
  msg = short(msg, 300);
  if(!msg || NOISE.test(msg)) return;
  var a = load(), now = Date.now(), id = kind + '|' + msg + '|' + where(src) + ':' + (line || 0);
  for(var i = 0; i < a.length; i++){ if(a[i].id === id){ a[i].n = (a[i].n || 1) + 1; a[i].t = now; save(a); return; } }
  a.push({id:id, kind:kind, t:now, msg:msg, src:where(src), line:line || 0, col:col || 0, stack:short(stack, 600), v:(window.M && window.M.VERSION) || '', n:1});
  while(a.length > MAX) a.shift();
  save(a);
}
/* a file of the app that did not load (the phone's local server was restarting while the app came back) leaves the app half
   built: load the page again, quietly, at most three times in a row */
var RK = 'ms:bootRetry', retrying = false;
function missed(){
  if(retrying) return; retrying = true;
  var n = 0, last = 0; try{ n = +sessionStorage.getItem(RK) || 0; last = +localStorage.getItem(RK + 'At') || 0; }catch(e){}
  if(n >= 3 || (n === 0 && Date.now() - last < 60000)) return;   // never a loop: three tries, then not again for a minute
  try{ sessionStorage.setItem(RK, String(n + 1)); localStorage.setItem(RK + 'At', String(Date.now())); }catch(e){}
  setTimeout(function(){ location.reload(); }, 350 + n * 600);
}
window.__bootDone = function(){ try{ sessionStorage.removeItem(RK); }catch(e){} window.__bootOK = true; };
window.addEventListener('error', function(e){
  if(!e) return;
  if(e.target && e.target !== window && (e.target.tagName === 'IMG' || e.target.tagName === 'AUDIO' || e.target.tagName === 'VIDEO' || e.target.tagName === 'SOURCE')) return; // missing media is handled by the screens
  if(e.target && e.target !== window){
    var src = e.target.tagName === 'SCRIPT' ? e.target.src : e.target.tagName === 'LINK' && /stylesheet/.test(e.target.rel) ? e.target.href : '';
    if(!src) return;
    // only a file of the first load leaves the app half built; one that a page asks for later has its own way to try again
    if(document.readyState === 'loading'){ add('load', 'تعذّر تحميل ملف: ' + where(src), src, 0, 0, ''); missed(); }
    return;
  }
  add('error', e.message || (e.error && e.error.message), e.filename, e.lineno, e.colno, e.error && e.error.stack);
}, true);
window.addEventListener('unhandledrejection', function(e){
  var r = e && e.reason; if(!r) return;
  var m = r && r.message ? r.message : String(r);
  if(/aborted|AbortError|Failed to fetch|NetworkError|Load failed|timeout/i.test(m)) return;   // offline requests are expected
  add('promise', m, r && r.fileName, 0, 0, r && r.stack);
});
window.__errlog = {
  list: function(){ return load().slice().reverse(); },
  clear: function(){ save([]); },
  add: function(msg, where_){ add('app', msg, where_ || '', 0, 0, ''); }
};

/* ---- the opening screen (#splash in index.html): painted before any file of the app has arrived. This file wears it in the user's
   theme and language, moves its bar with every file that arrives, and says so when the connection stopped. main.js takes it away. */
var splash = document.getElementById('splash'), lastFile = Date.now(), files = 0;
(function(){
  if(!splash) return;
  var set = {}, rootEl = document.documentElement;
  try{ set = JSON.parse(localStorage.getItem('ms:settings') || '{}') || {}; }catch(e){}
  var theme = set.theme || 'auto'; if(theme === 'auto') theme = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  rootEl.setAttribute('data-theme', theme);
  var T = {ar:['جارٍ التحميل…', 'الاتصال بطيء أو منقطع. ما وصل محفوظ، ويكمل التحميل من حيث توقف.', 'إعادة المحاولة'],
    en:['Loading…', 'The connection is slow or lost. What has arrived is kept and loading goes on from there.', 'Try again'],
    fr:['Chargement…', 'La connexion est lente ou coupée. Ce qui est arrivé est conservé et le chargement reprendra de là.', 'Réessayer'],
    tr:['Yükleniyor…', 'Bağlantı yavaş ya da kesildi. Gelen dosyalar saklanır, yükleme kaldığı yerden sürer.', 'Tekrar dene'],
    de:['Wird geladen…', 'Die Verbindung ist langsam oder unterbrochen. Bereits Geladenes bleibt erhalten.', 'Erneut versuchen'],
    es:['Cargando…', 'La conexión es lenta o se cortó. Lo que llegó se conserva y la carga seguirá desde ahí.', 'Reintentar']}[set.lang] || null;
  T = T || ['جارٍ التحميل…', 'الاتصال بطيء أو منقطع. ما وصل محفوظ، ويكمل التحميل من حيث توقف.', 'إعادة المحاولة'];
  var bar = splash.querySelector('.spl-bar i'), text = splash.querySelector('.spl-t'), total = 2 * (+splash.getAttribute('data-files') || 140), slow = null;   // a file counts when it arrives (its preload) and when it runs
  if(set.lang && set.lang !== 'ar') splash.setAttribute('dir', 'ltr');
  if(text) text.textContent = T[0];
  document.addEventListener('load', function(e){
    var t = e.target; if(!t || (t.tagName !== 'SCRIPT' && t.tagName !== 'LINK') || document.readyState !== 'loading') return;
    files++; lastFile = Date.now();
    if(bar) bar.style.transform = 'scaleX(' + Math.min(1, files / total).toFixed(3) + ')';
    if(slow){ slow.parentNode && slow.parentNode.removeChild(slow); slow = null; if(text) text.textContent = T[0]; }
  }, true);
  var iv = setInterval(function(){
    if(!splash){ clearInterval(iv); return; }
    if(slow || document.readyState !== 'loading' || Date.now() - lastFile < 15000) return;
    if(text) text.textContent = T[1];
    slow = document.createElement('button'); slow.type = 'button'; slow.className = 'spl-b'; slow.textContent = T[2];
    slow.onclick = function(){ location.reload(); };
    splash.firstElementChild.appendChild(slow);
  }, 1000);
})();
window.__splashOff = function(){
  var s = splash; if(!s) return; splash = null;
  s.className = 'out'; setTimeout(function(){ s.parentNode && s.parentNode.removeChild(s); }, 260);
};

/* boot watchdog: if the app has not drawn its first screen, show a way out instead of a blank page — after 9 s when a script error
   was logged, otherwise 25 s after the last file arrived (a slow connection is still loading, not broken) */
setTimeout(function watchdog(){
  try{
    if(window.M && window.M.curTab) return;
    if(document.readyState === 'loading' && splash && Date.now() - lastFile < 60000){ setTimeout(watchdog, 2000); return; }   // still arriving: the opening screen says so
    if(!load().length && Date.now() - lastFile < 25000){ setTimeout(watchdog, 2000); return; }
    var errs = load().slice(-3).map(function(x){ return '• ' + x.msg + (x.src ? ' (' + x.src + ':' + x.line + ')' : ''); }).join('\n');
    var box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px;background:#0f1f1a;color:#fff;font:16px/1.7 system-ui,sans-serif;direction:rtl;text-align:center';
    var inner = document.createElement('div'); inner.style.maxWidth = '420px';
    var t = document.createElement('div'); t.style.cssText = 'font-size:20px;font-weight:700;margin-bottom:8px'; t.textContent = 'تعذّر تشغيل التطبيق';
    var p = document.createElement('div'); p.style.cssText = 'opacity:.85;margin-bottom:16px'; p.textContent = 'بياناتك محفوظة. جرّب إعادة التشغيل، وإن تكرر ذلك أرسل التفاصيل أدناه.';
    var pre = document.createElement('pre'); pre.style.cssText = 'white-space:pre-wrap;text-align:start;font-size:12px;background:#ffffff14;border-radius:12px;padding:10px;max-height:30vh;overflow:auto;direction:ltr'; pre.textContent = errs || 'لا توجد تفاصيل.';
    var b = document.createElement('button'); b.textContent = 'إعادة التشغيل'; b.style.cssText = 'margin-top:14px;padding:12px 26px;border-radius:999px;border:0;background:#2e8b74;color:#fff;font:inherit;font-weight:700';
    b.onclick = function(){ location.reload(); };
    inner.appendChild(t); inner.appendChild(p); inner.appendChild(pre); inner.appendChild(b); box.appendChild(inner);
    document.body.appendChild(box);
    // a slow first load (many files on a slow connection) is not a failure: take the screen away once the app draws
    var iv = setInterval(function(){ if(window.M && window.M.curTab){ clearInterval(iv); if(box.parentNode) box.parentNode.removeChild(box); } }, 500);
    try{ window.Android && window.Android.ready && window.Android.ready(); }catch(e){}
  }catch(e){}
}, 9000);
})();
