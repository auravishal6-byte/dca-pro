/* DCA Pro - Made by Vishal. Gemini-powered 5-rule course app. */
var MODEL_CHAIN = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-flash-latest'];
var RETRY_CODES = { 408: 1, 429: 1, 500: 1, 502: 1, 503: 1, 504: 1 };
function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
var BASE = 'https://generativelanguage.googleapis.com/v1beta';
var S = { key:'', course:null, lessons:{}, tutor:{}, scores:{}, done:[], lastDay:1 };
var cur = '', stack = [], busy = false;

function load(){
  var raw = '';
  if(window.Android && Android.getState){ try{ raw = Android.getState() || ''; }catch(e){} }
  if(!raw){ try{ raw = localStorage.getItem('dcapro') || ''; }catch(e){} }
  if(raw){ try{ S = Object.assign(S, JSON.parse(raw)); }catch(e){} }
  if(window.Android && Android.getKey){ try{ var k = Android.getKey(); if(k) S.key = k; }catch(e){} }
}
function save(){
  var j = JSON.stringify(S);
  if(window.Android && Android.setState){ try{ Android.setState(j); }catch(e){} }
  try{ localStorage.setItem('dcapro', j); }catch(e){}
  if(window.Android && Android.setKey && S.key){ try{ Android.setKey(S.key); }catch(e){} }
}

var seq = 0, waiting = {};
window.__net = function(id, code, body){ var f = waiting[id]; if(!f) return; delete waiting[id]; f(code, body); };
function http(method, url, body){
  return new Promise(function(res){
    if(window.Android && Android.http){
      var id = 'r' + (++seq);
      waiting[id] = function(code, text){ res({ status: code, body: text }); };
      Android.http(method, url, body || '', id);
    } else {
      fetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: body || undefined })
        .then(function(r){ return r.text().then(function(t){ res({ status: r.status, body: t }); }); })
        .catch(function(e){ res({ status: -1, body: JSON.stringify({ error: { message: e.message } }) }); });
    }
  });
}
function toast(m){
  m = String(m == null ? '' : m);
  if(m.length > 80){ showErr(m); return; }
  var t = document.getElementById('toast'); if(!t) return; t.textContent = m; t.className = 'toast show';
  clearTimeout(t._t); t._t = setTimeout(function(){ t.className = 'toast'; }, 2800);
}
function showErr(msg, retryFn){
  var old = document.getElementById('errbox'); if(old) old.remove();
  var d = document.createElement('div');
  d.id = 'errbox';
  d.style.cssText = 'position:fixed;inset:0;background:rgba(11,18,32,.55);z-index:60;display:flex;align-items:flex-end;padding:16px';
  var close = "window.__closeErr()";
  var btns = retryFn
    ? '<button onclick="' + close + ';window.__retry&&window.__retry()" style="margin-top:16px;width:100%;height:50px;border:2px solid #0B6B36;border-radius:16px;background:linear-gradient(180deg,#5EE0A6,#16A34A);color:#06281A;font-size:14.5px;font-weight:800;box-shadow:0 5px 0 #0B6B36">Phir try karo</button>' +
      '<button onclick="' + close + '" style="margin-top:10px;width:100%;height:44px;border:2px solid #CFD9F0;border-radius:15px;background:linear-gradient(180deg,#FFFFFF,#EAF0FF);color:#1E2A55;font-size:13.5px;font-weight:750;box-shadow:0 4px 0 #CFD9F0">Band karo</button>'
    : '<button onclick="' + close + '" style="margin-top:16px;width:100%;height:48px;border:2px solid #0B6B36;border-radius:16px;background:linear-gradient(180deg,#5EE0A6,#16A34A);color:#06281A;font-size:14px;font-weight:800;box-shadow:0 5px 0 #0B6B36">Theek hai</button>';
  d.innerHTML = '<div style="background:linear-gradient(180deg,#FFFFFF,#F4F7FF);border:2px solid #D3DCF2;border-radius:22px;padding:18px;width:100%;max-height:74vh;overflow:auto;box-shadow:0 8px 0 #C7D3EE,0 20px 40px rgba(37,64,128,.28)">' +
    '<div style="font-size:16px;font-weight:800;color:#101A38">Kuch atak gaya</div>' +
    '<div style="font-size:12.5px;line-height:1.55;color:#475467;margin-top:8px;white-space:pre-wrap;word-break:break-word">' + esc(msg) + '</div>' + btns + '</div>';
  document.body.appendChild(d);
  window.__closeErr = function(){
    var e = document.getElementById('errbox'); if(!e) return;
    if(rm()){ e.remove(); return; }
    e.classList.add('out');
    setTimeout(function(){ if(e.parentNode) e.remove(); }, 160);
  };
  window.__retry = function(){ if(!retryFn) return; try{ retryFn(); }catch(e){} };
}
function fail(e, retryFn){ showErr(e && e.message ? e.message : String(e), retryFn || null); }

/* ---------- background music: "Wallpaper" by Kevin MacLeod (incompetech.com), CC BY 4.0 ---------- */
var AU = null;
function musicOn(){ return S.musicOn !== false; }
function musicVolLevel(){ return (S.musicVol == null ? 0.6 : S.musicVol); }
function audioEl(){
  if(AU) return AU;
  AU = document.createElement('audio');
  AU.src = 'wallpaper.mp3';
  AU.loop = true;
  AU.preload = 'auto';
  AU.volume = musicVolLevel();
  AU.setAttribute('playsinline', '');
  document.body.appendChild(AU);
  return AU;
}
function musicPlay(){
  if(!musicOn()) return;
  var a = audioEl();
  a.volume = musicVolLevel();
  try{ var p = a.play(); if(p && p.catch) p.catch(function(){}); }catch(e){}
  syncMusic();
}
function musicPause(){ if(AU){ try{ AU.pause(); }catch(e){} } syncMusic(); }
function musicToggle(){
  S.musicOn = !musicOn();
  save();
  if(S.musicOn) musicPlay(); else musicPause();
  syncMusic();
}
function musicSetVol(v){
  v = Math.max(0, Math.min(100, parseInt(v, 10) || 0)) / 100;
  S.musicVol = v; save();
  if(AU) AU.volume = v;
  syncMusic();
}
function openMusic(){ var m = document.getElementById('msheet'); if(m){ m.style.display = 'block'; syncMusic(); } }
function closeMusic(){
  var m = document.getElementById('msheet'); if(!m) return;
  if(rm()){ m.style.display = 'none'; return; }
  m.classList.add('out');
  setTimeout(function(){ m.style.display = 'none'; m.classList.remove('out'); }, 170);
}
function playIcon(s){ return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="#fff"><path d="M8 5.5 19 12 8 18.5z"/></svg>'; }
function pauseIcon(s){ return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="#fff"><rect x="7" y="5" width="3.6" height="14" rx="1.4"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.4"/></svg>'; }
function syncMusic(){
  var on = musicOn(), p = Math.round(musicVolLevel() * 100);
  var dot = document.getElementById('mfabdot'); if(dot) dot.style.display = on ? 'block' : 'none';
  var sw = document.getElementById('msw'); if(sw) sw.style.background = on ? '#4F46E5' : '#E4E7EC';
  var kn = document.getElementById('mswi'); if(kn) kn.style.left = on ? '21px' : '3px';
  var pi = document.getElementById('mplayicon'); if(pi) pi.innerHTML = on ? pauseIcon(20) : playIcon(20);
  var st = document.getElementById('mstate'); if(st) st.textContent = on ? 'Chal raha hai' : 'Band hai';
  var sl = document.getElementById('mslider'); if(sl) sl.style.background = 'linear-gradient(90deg,#4F46E5 0%,#4F46E5 ' + p + '%,#E4E7EC ' + p + '%,#E4E7EC 100%)';
  var vp = document.getElementById('mvolpct'); if(vp) vp.textContent = p + '%';
}
function musicFab(){
  return '<button class="mfab" onclick="openMusic()" aria-label="Music">' + ic('music', 24, '#fff') +
    '<span class="dot" id="mfabdot" style="display:' + (musicOn() ? 'block' : 'none') + '"></span></button>';
}
function musicSheet(){
  var on = musicOn(), p = Math.round(musicVolLevel() * 100);
  return '<div class="msheet" id="msheet" style="display:none">' +
    '<div class="grab"></div>' +
    '<div class="row" style="gap:12px">' +
      '<div class="mcover">' + ic('music', 22, '#fff') + '</div>' +
      '<div class="grow"><div style="font-size:14.5px;font-weight:700;color:#0B1220">Wallpaper</div>' +
        '<div class="tiny" style="margin-top:2px">Kevin MacLeod &middot; focus mode</div></div>' +
      '<span class="chip" id="mstate" style="height:24px;font-size:10px">' + (on ? 'Chal raha hai' : 'Band hai') + '</span>' +
    '</div>' +
    '<div class="row" style="justify-content:center;margin-top:14px">' +
      '<button class="mplay" onclick="musicToggle()"><span id="mplayicon">' + (on ? pauseIcon(20) : playIcon(20)) + '</span></button>' +
    '</div>' +
    '<div class="row" style="gap:10px;margin-top:16px">' + ic('vol', 18, '#667085') +
      '<input id="mslider" class="mslider" type="range" min="0" max="100" value="' + p + '" oninput="musicSetVol(this.value)" style="background:linear-gradient(90deg,#4F46E5 0%,#4F46E5 ' + p + '%,#E4E7EC ' + p + '%,#E4E7EC 100%)">' +
      '<span class="tiny" id="mvolpct" style="font-weight:700;color:#344054;min-width:34px;text-align:right">' + p + '%</span></div>' +
    '<div class="row" style="justify-content:space-between;margin-top:16px;padding-top:14px;border-top:1px solid #F0F2F8">' +
      '<div class="grow"><div style="font-size:13px;font-weight:650;color:#0B1220">Study ke waqt music</div>' +
        '<div class="tiny" style="margin-top:2px">App khulte hi chalta hai, band karna ho to yahan se</div></div>' +
      '<div class="msw" id="msw" onclick="musicToggle()" style="background:' + (on ? '#4F46E5' : '#E4E7EC') + '"><i id="mswi" style="left:' + (on ? '21px' : '3px') + '"></i></div>' +
    '</div>' +
    '<button class="btn ghost sm" style="margin-top:14px" onclick="closeMusic()">Panel band karo</button>' +
    '<div class="tiny" style="margin-top:10px;text-align:center;color:#98A2B3">Music: "Wallpaper" &middot; Kevin MacLeod (incompetech.com) &middot; CC BY 4.0</div>' +
  '</div>';
}
window.__musicPause = function(){ musicPause(); };
window.__musicResume = function(){ if(musicOn()) musicPlay(); };

function apiErr(status, body){
  var raw = '';
  try{ var j = JSON.parse(body); raw = (j.error && (j.error.message || j.error.status)) || ''; }catch(e){}
  var t;
  if(status === -1) t = 'Internet nahi mila. Data ya Wi-Fi check karke dobara try karo.';
  else if(status === 400 && /API key/i.test(raw)) t = 'API key galat lag rahi hai. Setup me nayi key daalo.';
  else if(status === 400) t = 'Gemini ne request reject kar di.';
  else if(status === 403) t = 'Is key ka access nahi hai. Google AI Studio se nayi key banao.';
  else if(status === 404) t = 'Ye model is key ke liye nahi mila.';
  else if(status === 429) t = 'Free tier ki limit hit ho gayi. Thodi der baad try karo.';
  else if(status >= 500) t = 'Gemini server busy hai. Ek baar phir try karo.';
  else t = 'Gemini ne error diya.';
  var out = t;
  if(raw) out += '\nGoogle ne kaha: "' + raw + '"';
  if(status > 0) out += '\n[HTTP ' + status + ']';
  return { status: status, raw: raw, text: out };
}
function errText(status, body){ return apiErr(status, body).text; }
function parseJSON(txt){
  if(!txt) return null;
  var t = String(txt).trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim();
  var a = t.indexOf('{'), b = t.lastIndexOf('}');
  if(a >= 0 && b > a) t = t.slice(a, b + 1);
  try{ return JSON.parse(t); }catch(e){ return null; }
}
function rankModel(name){
  var n = String(name || '').replace(/^models\//, '');
  if(!n) return -1;
  if(/embedding|aqa|imagen|veo|tts|native-audio|image|live|learnlm/i.test(n)) return -1;
  if(/^gemini-2\.5-flash$/.test(n)) return 100;
  if(/^gemini-2\.0-flash$/.test(n)) return 95;
  if(/^gemini-1\.5-flash/.test(n)) return 90;
  if(/flash/.test(n) && !/thinking|exp/i.test(n)) return 80;
  if(/gemini-2\.5/.test(n)) return 70;
  if(/gemini/.test(n)) return 50;
  return 10;
}
async function listModels(force){
  if(!force && S._models && S._models.list && S._models.list.length && (Date.now() - (S._models.t || 0) < 43200000)) return S._models.list;
  var r = await http('GET', BASE + '/models?pageSize=200&key=' + encodeURIComponent(S.key), '');
  if(r.status !== 200) return null;
  var j = null; try{ j = JSON.parse(r.body); }catch(e){ return null; }
  var arr = (j.models || [])
    .filter(function(m){ return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; })
    .map(function(m){ return { n: String(m.name || '').replace(/^models\//, ''), s: rankModel(m.name) }; })
    .filter(function(x){ return x.n && x.s > 0; })
    .sort(function(a, b){ return b.s - a.s; })
    .map(function(x){ return x.n; });
  if(arr.length){ S._models = { t: Date.now(), list: arr }; save(); return arr; }
  return null;
}
async function modelCandidates(){
  var out = [], seen = {};
  function push(n){ n = String(n || '').replace(/^models\//, ''); if(!n || seen[n]) return; seen[n] = 1; out.push(n); }
  if(S.model) push(S.model);
  var dyn = await listModels(false);
  if(dyn) dyn.forEach(push);
  MODEL_CHAIN.forEach(push);
  return out;
}
async function gem(prompt, sys){
  var body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: { parts: [{ text: sys }] },
    generationConfig: { temperature: 0.85, maxOutputTokens: 2600, responseMimeType: 'application/json' }
  });
  var tried = {}, last = null, allBusy = true, attempts = 0;
  for(var round = 0; round < 2; round++){
    var cands = await modelCandidates();
    for(var i = 0; i < cands.length && i < 4; i++){
      if(tried[cands[i]]) continue;
      tried[cands[i]] = 1;
      for(var a = 0; a < 3; a++){
        if(attempts++ > 11) break;
        var r = await http('POST', BASE + '/models/' + cands[i] + ':generateContent?key=' + encodeURIComponent(S.key), body);
        if(r.status === 200){
          if(S.model !== cands[i]){ S.model = cands[i]; save(); }
          var j = JSON.parse(r.body);
          var cand = j.candidates && j.candidates[0];
          var parts = (cand && cand.content && cand.content.parts) || [];
          var text = parts.map(function(p){ return p.text || ''; }).join('');
          if(text) return text;
          allBusy = false;
          last = { model: cands[i], text: 'Gemini ne khaali jawab diya (' + cands[i] + '). Dobara try karo.' };
          break;
        }
        var e = apiErr(r.status, r.body); e.model = cands[i]; last = e;
        if(r.status === -1 || RETRY_CODES[r.status]){
          if(a < 2){ await sleep(a === 0 ? 900 : 2200); continue; }
          break;
        }
        allBusy = false;
        var modelIssue = (r.status === 404) || /not found|not supported|does not exist|not available/i.test(e.raw);
        if(modelIssue) break;
        throw new Error(e.text + '\nModel: ' + cands[i]);
      }
    }
    await listModels(true);
  }
  if(allBusy && last){
    var g = last.raw ? '\nGoogle ne kaha: "' + last.raw + '"' : '';
    if(last.status > 0) g += '\n[HTTP ' + last.status + ']';
    throw new Error('Google busy hai (high demand). Tumhari key me koi problem nahi hai.\nThodi der baad "Phir try karo" dabao - wahi request dobara jayegi.' + g);
  }
  throw new Error(last ? (last.text + (last.model ? '\nModel: ' + last.model : '')) : 'Gemini se jawab nahi aaya.');
}
async function gemJSON(prompt, sys){
  var t = await gem(prompt, sys);
  var o = parseJSON(t);
  if(!o){ t = await gem(prompt + '\n\nSirf ek valid JSON object do. Koi extra text nahi.', sys); o = parseJSON(t); }
  if(!o) throw new Error('Jawab samajh nahi aaya. Dobara try karo.');
  return o;
}
var SYS = 'Tum "DCA Pro" app ke teacher ho. Sirf Hinglish (Roman Hindi + English words) me likho, jaise ek dost samjhata hai. Theory kam, practical zyada. Answer sirf ek valid JSON object, koi markdown nahi.';

function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
function nl(s){ return esc(s).replace(/\n/g, '<br>'); }
var IC = {
  back:'M14.5 5.5 8 12l6.5 6.5', chev:'M9.5 5.5 16 12l-6.5 6.5', check:'M5 12.5l4.5 4.5L19 7',
  home:'M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6H9.6v6H5a1 1 0 0 1-1-1z',
  book:'M12 7c-1.6-1.6-3.7-2.2-6.5-2.2v12.4c2.8 0 4.9.6 6.5 2.2 1.6-1.6 3.7-2.2 6.5-2.2V4.8C15.7 4.8 13.6 5.4 12 7zM12 7v12.4',
  chat:'M4.5 5.2h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H9.6L5 19.6v-3.4H4.5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z',
  chart:'M4.5 20V11h3.2v9zM10.4 20V4h3.2v16zM16.3 20v-6.5h3.2V20z',
  bolt:'M13 3 6 13.5h5L10 21l7.5-10.5h-5z', star:'M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.8l5.9-.8z',
  lock:'M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5M6 10.5h12v10H6z', send:'M4 11.5 20 4l-4.5 16-3.5-6.5z',
  bulb:'M12 3.5a5.5 5.5 0 0 1 3.2 10v2H8.8v-2A5.5 5.5 0 0 1 12 3.5zM9.5 19h5',
  trophy:'M8 4h8v5a4 4 0 0 1-8 0zM8 5.5H5v2A3.5 3.5 0 0 0 8 11M16 5.5h3v2a3.5 3.5 0 0 1-3 3.5M12 13v4M8.5 20h7',
  clock:'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2',
  target:'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  fire:'M12 3.5c3.5 4 5.5 6.5 5.5 9.5a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2.5-5 .3 1.4 1 2.2 2 2.6.4-2.6.5-4.6 1-7.1z',
  music:'M9 18V6l10-2v12M4 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M14 16a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  vol:'M4 9.5h3.2L12 5.5v13L7.2 14.5H4zM15.5 9.2a4 4 0 0 1 0 5.6'
};
function ic(n, s, c, w){ s = s || 20; c = c || 'currentColor'; w = w || 2;
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + IC[n] + '"/></svg>'; }
function appbar(title, right){ return '<div class="appbar"><div class="ib" onclick="back()">' + ic('back', 19, '#0B1220', 2.2) + '</div><div class="t">' + esc(title) + '</div>' + (right ? '<div class="r">' + right + '</div>' : '') + '</div>'; }
function foot(){ return '<div class="foot"><span class="vlogo">V</span> Made by <b>Vishal</b></div>'; }
function nav(active){
  var items = [['home','Home','home'],['plan','Plan','book'],['tutor','Tutor','chat'],['progress','Progress','chart']];
  return '<div class="nav">' + items.map(function(i){
    return '<button class="it ' + (active === i[0] ? 'on' : '') + '" onclick="go(\'' + i[0] + '\')">' +
      ic(i[2], 22, active === i[0] ? '#4F46E5' : '#98A2B3', 2) + '<div>' + i[1] + '</div></button>';
  }).join('') + '</div>';
}
function todayIdx(){ for(var i = 0; i < 14; i++){ if(S.done.indexOf(i + 1) < 0) return i + 1; } return 14; }
function pct(){ return Math.round(S.done.length / 14 * 100); }
function dayOf(i){ return (S.course && S.course.plan && S.course.plan[i - 1]) || null; }
function avgScore(){ var k = Object.keys(S.scores); if(!k.length) return null;
  var t = 0; k.forEach(function(d){ t += (S.scores[d].score || 0); }); return (t / k.length).toFixed(1); }
function weakList(){ var m = {};
  Object.keys(S.scores).forEach(function(d){ (S.scores[d].weak || []).forEach(function(w){
    var n = w.n || w.name; if(!n) return; if(!m[n]) m[n] = []; m[n].push(w.p || w.pct || 40); }); });
  return Object.keys(m).map(function(n){ var a = m[n];
    return { n: n, p: Math.round(a.reduce(function(x, y){ return x + y; }, 0) / a.length) }; })
    .sort(function(a, b){ return a.p - b.p; }).slice(0, 3); }

function mount(html, screen){
  var app = document.getElementById('app'), same = (cur === screen), from = cur;
  if(!same && from && !rm()) pageTurnOut(app, window.__flipDir || 1);
  app.innerHTML = html; cur = screen; window.scrollTo(0, 0);
  app.className = 'app' + (same ? ' noanim' : '');
  if(!same) animIn();
  armFlips();
}

/* ---------- book flip (v1.6): page turn on screen change, cards open on scroll ---------- */
window.__flipDir = 1;
function pageTurnOut(app, dir){
  var y = window.scrollY || window.pageYOffset || 0;
  var g = document.createElement('div');
  g.className = 'pgt' + (dir < 0 ? ' b' : '');
  var turn = document.createElement('div'); turn.className = 'pgt-turn';
  var inner = document.createElement('div'); inner.className = 'pgt-in';
  inner.style.transform = 'translateY(' + (-y) + 'px)';
  var clone = app.cloneNode(true);
  var ids = clone.querySelectorAll('[id]');
  for(var i = 0; i < ids.length; i++) ids[i].removeAttribute('id');
  var bks = clone.querySelectorAll('.bk, .bk-in');
  for(var j = 0; j < bks.length; j++){ bks[j].classList.remove('bk'); bks[j].classList.remove('bk-in'); }
  inner.appendChild(clone);
  turn.appendChild(inner);
  var sh = document.createElement('div'); sh.className = 'pgt-shade';
  turn.appendChild(sh);
  g.appendChild(turn);
  document.body.appendChild(g);
  setTimeout(function(){ if(g.parentNode) g.remove(); }, 520);
}
/* Cards, rows and tiles open like a page turning, but only once they are really on screen.
   Positions come from layout (measured before any tilt), so a card that is still below the
   screen can never flip early. The old IntersectionObserver read the tilted box, which sticks
   out of the viewport, so cards below the fold flipped before he scrolled to them. */
var flipEls = [], flipTick = 0, flipBatch = 0;
function armFlips(){
  flipEls = [];
  if(rm() || !Element.prototype.animate) return;
  var y = window.scrollY || window.pageYOffset || 0;
  var els = document.querySelectorAll('.hero, .card, .li, .bub, .rbk, .grid7 .cell');
  for(var i = 0; i < els.length; i++){
    var el = els[i];
    if(el.closest('.msheet') || el.closest('.pgt')) continue;
    var r = el.getBoundingClientRect();
    el.__flipTop = r.top + y;
    el.__flipH = r.height;
    el.__flipDone = 0;
    el.__flipAnim = null;
    flipEls.push(el);
  }
  flipBatch = 0;
  checkFlips();
}
function checkFlips(){
  if(!flipEls.length) return;
  var y = window.scrollY || window.pageYOffset || 0, vh = window.innerHeight || 0;
  for(var i = 0; i < flipEls.length; i++){
    var el = flipEls[i], top = el.__flipTop, bot = top + el.__flipH;
    if(!el.__flipDone){
      if(top < y + vh - 24 && bot > y + 16) flipOne(el, Math.min(flipBatch++, 5) * 55);
    } else if(!el.__flipAnim || el.__flipAnim.playState !== 'running'){
      /* fully off screen again (scrolled back above it): arm it for the next pass */
      if(el.getBoundingClientRect().top > vh + 80) el.__flipDone = 0;
    }
  }
}
function flipOne(el, delay){
  el.__flipDone = 1;
  if(rm() || !el.animate) return;
  try{
    el.__flipAnim = el.animate([
      { opacity: 0, transform: 'perspective(1000px) rotateY(-76deg)', filter: 'brightness(.5)' },
      { opacity: .92, offset: .14 },
      { opacity: 1, transform: 'perspective(1000px) rotateY(-24deg)', filter: 'brightness(.92)', offset: .3 },
      { opacity: 1, transform: 'perspective(1000px) rotateY(5deg)', filter: 'brightness(1)', offset: .74 },
      { opacity: 1, transform: 'perspective(1000px) rotateY(0deg)', filter: 'brightness(1)' }
    ], { duration: 580, delay: delay || 0, easing: 'cubic-bezier(.22,.9,.28,1)', fill: 'backwards' });
  }catch(e){ el.__flipAnim = null; }
}
function onFlipScroll(){
  if(flipTick) return;
  var raf = window.requestAnimationFrame || function(f){ return setTimeout(f, 16); };
  flipTick = raf(function(){ flipTick = 0; flipBatch = 0; checkFlips(); });
}
window.addEventListener('scroll', onFlipScroll, { passive: true });
window.addEventListener('resize', onFlipScroll, { passive: true });
/* every button press turns its own little page */
document.addEventListener('click', function(e){
  if(rm()) return;
  var t = e.target;
  while(t && t !== document.body && !(t.tagName === 'BUTTON' || (t.classList && (t.classList.contains('btn') || t.classList.contains('li') || t.classList.contains('chip'))) || t.getAttribute('onclick'))) t = t.parentElement;
  if(!t || t === document.body || !t.animate) return;
  try{
    t.animate([
      { transform: 'perspective(760px) rotateY(0deg)' },
      { transform: 'perspective(760px) rotateY(-16deg) scale(.986)', offset: .45 },
      { transform: 'perspective(760px) rotateY(0deg)' }
    ], { duration: 420, easing: 'cubic-bezier(.3,.75,.3,1)' });
  }catch(err){}
}, true);
function rm(){ try{ return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } }
function animIn(){
  if(rm()) return;
  var i, els = document.querySelectorAll('.wrap > *, .appbar, .li'), n = 0;
  for(i = 0; i < els.length; i++){ els[i].style.setProperty('--i', Math.min(n++, 6)); }
  var cells = document.querySelectorAll('.grid7 .cell');
  for(i = 0; i < cells.length; i++){ cells[i].style.setProperty('--i', i); }
  ringIn();
}
function ringIn(){
  var cs = document.querySelectorAll('svg circle[stroke-dasharray]');
  for(var i = 0; i < cs.length; i++){ (function(c){
    var target = c.getAttribute('stroke-dashoffset') || '0';
    var total = parseFloat(c.getAttribute('stroke-dasharray')) || 0;
    if(!total) return;
    c.style.strokeDashoffset = total;
    c.getBoundingClientRect();
    c.style.transition = 'stroke-dashoffset 900ms cubic-bezier(.22,1,.36,1)';
    requestAnimationFrame(function(){ c.style.strokeDashoffset = target; });
  })(cs[i]); }
}
function countUp(target){
  var el = document.getElementById('scnum');
  if(!el) return;
  if(rm()){ el.textContent = Number(target).toFixed(1); return; }
  var start = performance.now(), dur = 780;
  (function step(now){
    var p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = (Number(target) * e).toFixed(1);
    if(p < 1) requestAnimationFrame(step); else el.textContent = Number(target).toFixed(1);
  })(performance.now());
}
var VIEWS = {};
function go(screen, params){
  if(cur && screen !== cur){ stack.push({ s: cur, p: window.__p }); window.__flipDir = 1; }
  window.__p = params || null;
  (VIEWS[screen] || VIEWS.home)();
}
function back(){
  var prev = stack.pop();
  if(!prev){ if(window.Android && Android.finishApp) Android.finishApp(); return; }
  window.__flipDir = -1;
  window.__p = prev.p; (VIEWS[prev.s] || VIEWS.home)();
}
window.appBack = function(){ back(); };

/* ---------- setup ---------- */
VIEWS.setup = function(){
  mount(
    '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div><div class="t">Setup</div><div class="r"><span class="tiny">Step 1 / 2</span></div></div>' +
    '<div class="wrap"><div class="ico" style="width:70px;height:70px;border-radius:22px;background:linear-gradient(135deg,#4F46E5,#7C3AED);box-shadow:0 14px 30px rgba(79,70,229,.3)">' + ic('bolt',32,'#fff') + '</div>' +
    '<div class="h1" style="margin-top:18px">Gemini API key jodo</div>' +
    '<div class="sub" style="margin-top:8px">Course, tutor aur rating — sab kuch tumhari key se Gemini banata hai. Ek baar daalo, phir bhool jao.</div></div>' +
    '<div class="wrap" style="margin-top:20px"><div class="card">' +
      '<div class="tiny" style="letter-spacing:.08em;font-weight:700">API KEY</div>' +
      '<input id="keyin" class="inp" style="margin-top:10px;border:0;padding:6px 0;font-size:14px" type="password" placeholder="AIza..." autocomplete="off" spellcheck="false" value="' + esc(S.key) + '">' +
      '<div id="keymsg" class="tiny" style="margin-top:6px;min-height:16px"></div>' +
    '</div>' +
    '<div class="card" style="background:#F7F8FD;border-color:#E3E6F5;box-shadow:none"><div class="row" style="align-items:flex-start">' +
      '<span style="color:#4F46E5;margin-top:2px">' + ic('lock',17,'#4F46E5',2.1) + '</span>' +
      '<div class="sub" style="font-size:12.5px"><b style="color:#0B1220">Key sirf tumhare phone me save hoti hai.</b> Kisi server pe nahi jaati. Jab chaho setting se hata sakte ho.</div></div></div>' +
    '<div class="card" style="padding:4px 16px 8px"><div class="tiny" style="font-weight:700;letter-spacing:.06em;padding:12px 0 2px">3 STEP ME KEY MIL JAYEGI</div>' +
      ['Browser me <b>aistudio.google.com</b> kholo','Google account se sign in karke <b>Get API key</b> dabao','Key copy karke upar wale box me paste karo']
        .map(function(t,i){ return '<div class="row" style="padding:11px 0;border-top:1px solid #F0F2F8"><div style="width:24px;height:24px;border-radius:8px;background:#EEF0FF;color:#4F46E5;font-size:11px;font-weight:750;display:flex;align-items:center;justify-content:center;flex:0 0 auto">' + (i+1) + '</div><div style="font-size:13px;color:#344054">' + t + '</div></div>'; }).join('') +
    '</div></div>' +
    '<div class="pad"></div>' +
    '<div class="wrap" style="padding-top:12px"><button class="btn" id="savebtn" onclick="verifyKey()">Save karo, shuru karte hain ' + ic('chev',17,'#fff',2.6) + '</button></div>' +
    '<div class="wrap" style="margin-top:10px"><div class="tiny" style="text-align:center">Free tier hota hai. Key ke bina app nahi chalega.</div></div>' + foot(), 'setup');
};
async function verifyKey(){
  var el = document.getElementById('keyin'), msg = document.getElementById('keymsg'), btn = document.getElementById('savebtn');
  var k = (el.value || '').trim();
  if(k.length < 20){ msg.style.color = '#D92D20'; msg.textContent = 'Key chhoti lag rahi hai. Poori key paste karo.'; return; }
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Key check ho rahi hai...';
  var r = await http('GET', BASE + '/models?key=' + encodeURIComponent(k), '');
  btn.disabled = false; btn.innerHTML = 'Save karo, shuru karte hain ' + ic('chev',17,'#fff',2.6);
  if(r.status !== 200){ msg.style.color = '#D92D20'; msg.textContent = errText(r.status, r.body); return; }
  S.key = k; S._models = null; S.model = ''; save();
  var best = await listModels(true);
  if(best && best.length){
    S.model = best[0]; save();
    toast('Key chal gayi. Model: ' + best[0]);
  } else {
    toast('Key sahi hai, par isme koi text model nahi mila. AI Studio me nayi key banao.');
  }
  go(S.course ? 'home' : 'topic');
}

/* ---------- topic ---------- */
var TOPICS = ['Excel','Tally','Photoshop','Python','Typing','HTML'];
var T = { topic:'', level:'Beginner', mins:30 };
VIEWS.topic = function(){
  mount(
    '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div><div class="t">Naya Course</div><div class="r"><span class="tiny">Step 2 / 2</span></div></div>' +
    '<div class="wrap"><div class="h1">Aaj kya seekhna hai?</div>' +
    '<div class="sub" style="margin-top:8px">Koi bhi topic likho. Gemini usse 14 din ka personal course bana dega.</div></div>' +
    '<div class="wrap" style="margin-top:18px"><div class="card" style="border-color:#C9CDF7;box-shadow:0 0 0 4px rgba(79,70,229,.07)">' +
      '<div class="tiny" style="letter-spacing:.08em;font-weight:700;color:#4F46E5">TOPIC</div>' +
      '<input id="topicin" class="inp" style="border:0;padding:8px 0 2px;font-size:18px;font-weight:650" placeholder="jaise: Excel seekhna hai" value="' + esc(T.topic) + '">' +
    '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">' +
      TOPICS.map(function(t){ return '<span class="chip" style="height:34px;padding:0 13px;font-size:12.5px" onclick="pickTopic(\'' + t + '\')">' + t + '</span>'; }).join('') +
    '</div>' +
    '<div class="card" style="margin-top:16px;padding:6px 16px"><div class="row" style="padding:12px 0"><div class="grow"><div class="tiny">Level</div><div class="h3" style="margin-top:2px" onclick="pickLevel()">' + T.level + '</div></div>' +
      '<div class="grow" style="border-left:1px solid #EDEFF6;padding-left:14px"><div class="tiny">Roz ka time</div><div class="h3" style="margin-top:2px" onclick="pickMins()">' + T.mins + ' min</div></div></div></div>' +
    '<div class="card" style="background:linear-gradient(135deg,#F6F4FF,#EEF0FF);border-color:#E3E1FB;box-shadow:none"><div class="row" style="align-items:flex-start">' +
      '<span style="color:#7C3AED;margin-top:2px">' + ic('target',17,'#7C3AED',2.1) + '</span>' +
      '<div class="sub" style="font-size:12.5px;color:#4A3F8F"><b>Rule 1:</b> sirf woh 20% jo 80% result deta hai. Theory kam, practical zyada — har point ke saath ek line ka reason.</div></div></div>' +
    '</div>' +
    '<div class="pad"></div>' +
    '<div class="wrap" style="padding-top:12px"><button class="btn" id="mkbtn" onclick="makeCourse()">' + ic('bolt',18,'#fff') + ' Course banao</button>' +
    '<div class="tiny" style="text-align:center;margin-top:8px">Lagbhag 20 second · Gemini se banega</div></div>' + foot(), 'topic');
  var i = document.getElementById('topicin');
  i.addEventListener('input', function(){ T.topic = i.value; });
};
function pickTopic(t){ T.topic = t + ' seekhna hai'; document.getElementById('topicin').value = T.topic; }
function pickLevel(){ T.level = T.level === 'Beginner' ? 'Thoda aata hai' : 'Beginner'; VIEWS.topic(); }
function pickMins(){ T.mins = T.mins === 30 ? 45 : (T.mins === 45 ? 15 : 30); VIEWS.topic(); }
async function makeCourse(){
  var topic = (T.topic || '').trim();
  if(topic.length < 3){ toast('Pehle topic likho bhai'); return; }
  var btn = document.getElementById('mkbtn');
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Gemini course bana raha hai...';
  var p = 'Topic: "' + topic + '". Level: ' + T.level + '. Roz ka time: ' + T.mins + ' minute.\n\n' +
    'RULE 1: Sirf woh 20% batao jo 80% result deta hai. 6 points, priority order me, har point ke saath ek line ka reason. Theory kam, practical zyada.\n' +
    'RULE 2: Usi 20% ka 14 din ka plan banao. Har din: topic (chhota), learn (1 line), task (chhota practice kaam), check (1 sawaal). Day 7 aur Day 14 par revision + mini project.\n\n' +
    'JSON shape: {"title":"course ka chhota naam","core":[{"t":"point","r":"reason"}],"plan":[{"day":1,"topic":"...","learn":"...","task":"...","check":"...","kind":"lesson"}]}\n' +
    'plan me theek 14 objects hone chahiye, day 1 se 14. Day 7 aur 14 ka kind "revision" rakho.';
  try{
    var o = await gemJSON(p, SYS);
    var core = (o.core || []).slice(0, 6).map(function(c){ return { t: c.t || c.title || '', r: c.r || c.reason || '' }; });
    var plan = [];
    for(var d = 1; d <= 14; d++){
      var it = (o.plan || [])[d - 1] || {};
      plan.push({ day: d, topic: it.topic || ('Day ' + d), learn: it.learn || '', task: it.task || '', check: it.check || '', kind: (d === 7 || d === 14) ? 'revision' : (it.kind || 'lesson') });
    }
    S.course = { topic: topic, title: o.title || topic, core: core, plan: plan, level: T.level, mins: T.mins };
    S.lessons = {}; S.tutor = {}; S.scores = {}; S.done = []; S.lastDay = 1;
    save(); go('core');
  }catch(e){
    btn.disabled = false; btn.innerHTML = ic('bolt',18,'#fff') + ' Course banao';
    fail(e, makeCourse);
  }
}

/* ---------- core (rule 1) ---------- */
VIEWS.core = function(){
  var c = S.course;
  if(!c){ go('topic'); return; }
  var items = c.core.map(function(x, i){
    return '<div class="row" style="gap:13px;padding:15px 0;' + (i ? 'border-top:1px solid #F0F2F8' : '') + '">' +
      '<div style="width:30px;height:30px;border-radius:10px;background:' + (i < 3 ? 'linear-gradient(135deg,#4F46E5,#7C3AED)' : '#EEF0FF') + ';color:' + (i < 3 ? '#fff' : '#4F46E5') + ';font-size:13px;font-weight:750;display:flex;align-items:center;justify-content:center;flex:0 0 auto">' + (i + 1) + '</div>' +
      '<div class="grow"><div class="h3">' + esc(x.t) + '</div><div class="tiny" style="margin-top:3px;line-height:1.45">' + esc(x.r) + '</div></div></div>';
  }).join('');
  mount(
    '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div><div class="t">' + esc(c.topic.slice(0, 16)) + ' · 20%</div>' +
      '<div class="r"><span class="chip" style="background:#F3EEFF;color:#7C3AED">' + ic('star',11,'#7C3AED') + ' AI se bana</span></div></div>' +
    '<div class="wrap"><div class="h1">Sirf 20% jo 80%<br>kaam karta hai</div><div class="sub" style="margin-top:8px">Priority order me. Har point ke saath ek line ka reason.</div></div>' +
    '<div class="wrap" style="margin-top:16px"><div class="card" style="padding:2px 16px">' + items + '</div>' +
    '<div class="row" style="gap:8px;margin-top:10px;padding:0 4px"><span style="color:#98A2B3">' + ic('bulb',15,'#98A2B3',2) + '</span><div class="tiny">Poora theory nahi. Sirf jo kaam aata hai.</div></div></div>' +
    '<div class="pad"></div>' +
    '<div class="wrap" style="padding-top:12px"><button class="btn" onclick="go(\'plan\')">14-din plan dekho ' + ic('chev',17,'#fff',2.6) + '</button></div>' + foot(), 'core');
};

/* ---------- plan (rule 2) ---------- */
var RIB_COL = [
  ['#FF2D55','#FF7A00'], ['#FF8A00','#FFC400'], ['#B4E619','#3FBF3F'], ['#19C7C7','#0E9AA7'],
  ['#2F80ED','#5B4BF5'], ['#8B5CF6','#C026D3'], ['#F43F5E','#FF6B3D'], ['#F59E0B','#F97316'],
  ['#22C55E','#0D9488'], ['#06B6D4','#2563EB'], ['#6366F1','#8B5CF6'], ['#E11D48','#F97316'],
  ['#0EA5E9','#22D3EE'], ['#F59E0B','#EF4444']
];
var DAY_ICON = ['book','bolt','target','chart','bulb','send','trophy','bolt','chart','chart','fire','book','bulb','trophy'];

VIEWS.plan = function(){
  var c = S.course;
  if(!c){ go('topic'); return; }
  var today = todayIdx();
  var rows = c.plan.map(function(d){
    var n = d.day, st = S.done.indexOf(n) >= 0 ? 'done' : (n === today ? 'today' : 'todo');
    var col = RIB_COL[(n - 1) % RIB_COL.length];
    var num = (n < 10 ? '0' : '') + n;
    var sub = st === 'done' ? 'Ho gaya' : (st === 'today' ? 'Aaj karna hai' : 'Baaki hai');
    sub += ' \u00b7 ' + ((c.mins || 30)) + ' min';
    var icn = st === 'done' ? 'check' : DAY_ICON[(n - 1) % DAY_ICON.length];
    var icc = st === 'done' ? '#0EA46B' : col[1];
    var tag = d.kind === 'revision' ? '<span class="chip a" style="height:21px;font-size:9px">Revision + Project</span>'
            : (st === 'today' ? '<span class="chip" style="height:21px;font-size:9px">Aaj</span>' : '');
    return '<div class="rbk' + (st === 'today' ? ' on' : '') + '" onclick="openDay(' + n + ')">' +
      '<div class="rbk-ribbon" style="--c1:' + col[0] + ';--c2:' + col[1] + '"><span class="rbk-num">' + num + '</span></div>' +
      '<div class="rbk-card">' +
        '<div class="rbk-t">' + esc(d.topic) + '</div>' +
        '<div class="rbk-s">' + sub + '</div>' +
        (tag ? '<div class="rbk-tags">' + tag + '</div>' : '') +
        '<div class="rbk-ico">' + ic(icn, 22, icc, 2) + '</div>' +
      '</div></div>';
  }).join('');
  mount(
    '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div><div class="t">14-Din Plan</div>' +
      '<div class="r"><span class="chip">' + ic('clock',11,'#4F46E5',2.4) + ' ' + (c.mins || 30) + ' min / din</span></div></div>' +
    '<div class="wrap"><div class="card"><div class="row"><div class="grow"><div class="tiny">TUMHARA PROGRESS</div>' +
      '<div class="h2" style="margin-top:3px">Day ' + today + ' <span style="color:#98A2B3;font-weight:600">/ 14</span></div></div>' +
      '<div style="font-size:21px;font-weight:750;color:#4F46E5">' + pct() + '%</div></div>' +
      '<div class="bar" style="margin-top:11px"><i style="width:' + Math.max(pct(), 2) + '%"></i></div>' +
      '<div class="tiny" style="margin-top:8px">' + S.done.length + ' din done · ' + (14 - S.done.length) + ' bache · Day 7 aur Day 14 pe revision + mini project</div></div></div>' +
    '<div class="wrap rbk-list">' + rows + '</div>' +
    '<div class="pad"></div>' +
    '<div class="wrap" style="padding-top:12px"><button class="btn" onclick="openDay(' + today + ')">Day ' + today + ' kholo ' + ic('chev',17,'#fff',2.6) + '</button></div>' + nav('plan'), 'plan');
};
function openDay(n){ go('lesson', { day: n }); }

/* ---------- lesson ---------- */
VIEWS.lesson = function(){
  var d = (window.__p && window.__p.day) || todayIdx();
  var plan = dayOf(d) || { topic: 'Day ' + d, kind: 'lesson' };
  var L = S.lessons[d];
  var head = '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div><div class="t">Day ' + d + ' · ' + esc(plan.topic.slice(0, 20)) + '</div>' +
    '<div class="r"><span class="chip">' + ic('clock',11,'#4F46E5',2.4) + ' ' + ((S.course && S.course.mins) || 30) + ' min</span></div></div>';
  if(!L){
    mount(head + '<div class="wrap"><div class="h1" style="font-size:22px">' + esc(plan.topic) + '</div>' +
      '<div class="sub" style="margin-top:6px">Gemini tumhare liye ye din tayyar kar raha hai...</div></div>' +
      '<div class="wrap" style="margin-top:16px"><div class="card"><div class="skel" style="height:14px;width:60%"></div><div class="skel" style="height:12px;margin-top:10px"></div><div class="skel" style="height:12px;margin-top:8px;width:80%"></div></div>' +
      '<div class="card"><div class="skel" style="height:70px"></div></div></div>' + foot(), 'lesson');
    makeLesson(d);
    return;
  }
  var fb = L.fb ? '<div class="card" style="background:' + (L.fb.ok ? '#F1FBF6' : '#FEF8EF') + ';border-color:' + (L.fb.ok ? '#C7EFDA' : '#F6E2C4') + ';box-shadow:none">' +
      '<div class="row" style="align-items:flex-start"><span style="color:' + (L.fb.ok ? '#0B7A52' : '#B56508') + ';margin-top:1px">' + ic(L.fb.ok ? 'check' : 'bulb', 16, L.fb.ok ? '#0B7A52' : '#B56508', 2.4) + '</span>' +
      '<div class="sub" style="font-size:12.5px;color:' + (L.fb.ok ? '#0B5C40' : '#5C3B0B') + '">' + esc(L.fb.text) + '</div></div></div>' : '';
  mount(head +
    '<div class="wrap"><div class="h1" style="font-size:22px">' + esc(plan.topic) + '</div>' +
      '<div class="sub" style="margin-top:6px">' + esc(L.sub || plan.learn || '') + '</div></div>' +
    '<div class="wrap" style="margin-top:14px">' +
      '<div class="card" style="background:#FBFAFF;border-color:#E4E1FB;box-shadow:none;padding:12px 16px"><div class="row"><div class="grow"><div class="tiny" style="font-weight:700;letter-spacing:.06em;color:#7C3AED">DAY ' + d + ' KA GOAL</div>' +
        '<div style="font-size:13px;font-weight:650;margin-top:3px">' + esc(L.goal || plan.learn || plan.topic) + '</div></div><span class="chip">' + S.done.length + ' / 14 done</span></div></div>' +
      '<div class="card"><div class="row" style="gap:8px;margin-bottom:9px"><span style="color:#4F46E5">' + ic('book',16,'#4F46E5',2.1) + '</span><div class="tiny" style="font-weight:700;letter-spacing:.06em">SIMPLE HINGLISH ME</div></div>' +
        '<div style="font-size:13.5px;line-height:1.6;color:#344054">' + nl(L.explain) + '</div></div>' +
      '<div class="card"><div class="tiny" style="font-weight:700;letter-spacing:.06em">REAL EXAMPLE</div>' +
        (L.example ? '<div class="code" style="margin-top:9px">' + esc(L.example) + '</div>' : '') +
        '<div style="font-size:12.5px;line-height:1.55;color:#475467;margin-top:9px">' + nl(L.exampleLine) + '</div></div>' +
      '<div class="card"><div class="row" style="gap:8px;margin-bottom:9px"><span style="color:#E8871E">' + ic('bolt',16,'#E8871E') + '</span><div class="tiny" style="font-weight:700;letter-spacing:.06em">AAJ KA PRACTICE TASK</div></div>' +
        '<div style="font-size:13px;line-height:1.55;color:#344054">' + nl(L.task) + '</div>' +
        '<div class="row" style="gap:7px;margin-top:10px"><span class="chip" style="height:23px;font-size:10px">10 min</span><span class="chip m" style="height:23px;font-size:10px">Practical</span></div></div>' +
      '<div class="card" style="border-color:#E4E1FB;background:#FBFAFF;box-shadow:none">' +
        '<div class="tiny" style="font-weight:700;letter-spacing:.06em;color:#7C3AED">SELF-CHECK SAWAAL</div>' +
        '<div style="font-size:13.5px;line-height:1.55;font-weight:600;margin-top:7px">' + esc(L.check || plan.check) + '</div>' +
        '<textarea id="selfin" class="inp" style="margin-top:10px;border-color:#E4E1FB" placeholder="Apne shabdon me jawab likho...">' + esc(L.answer || '') + '</textarea>' +
        '<button class="btn sm ghost" style="margin-top:9px" id="selfbtn" onclick="checkSelf(' + d + ')">Jawab check karo</button></div>' +
      fb +
      (L.tip ? '<div class="card" style="background:#F7F8FD;border-color:#E3E6F5;box-shadow:none;padding:13px 16px"><div class="row" style="align-items:flex-start"><span style="color:#4F46E5;margin-top:1px">' + ic('bulb',16,'#4F46E5',2.1) + '</span><div class="sub" style="font-size:12.5px"><b style="color:#0B1220">Tip:</b> ' + esc(L.tip) + '</div></div></div>' : '') +
    '</div>' +
    '<div class="pad"></div>' +
    '<div class="wrap" style="padding-top:12px"><button class="btn" onclick="go(\'tutor\',{day:' + d + '})">Tutor se 3 sawaal ' + ic('chev',17,'#fff',2.6) + '</button></div>' + foot(), 'lesson');
};
async function makeLesson(d){
  var plan = dayOf(d) || {}, c = S.course;
  var p = 'Course: "' + (c && c.topic) + '". Level: ' + ((c && c.level) || 'Beginner') + '. Roz ' + ((c && c.mins) || 30) + ' min.\n' +
    'Day ' + d + ' ka topic: "' + (plan.topic || '') + '". Plan line: ' + (plan.learn || '') + '. Practice: ' + (plan.task || '') + '. Check: ' + (plan.check || '') + '.\n' +
    (plan.kind === 'revision' ? 'Ye revision day hai — pichhle dinon ka revision + ek chhota mini project do.\n' : '') +
    'RULE 3: Is topic ko simple Hinglish me samjhao, ek REAL life example ke saath. Practical rakho.\n\n' +
    'JSON: {"goal":"1 line ka aaj ka goal","sub":"1 line intro","explain":"3-5 line Hinglish explanation","example":"ek real example (formula ya steps)","exampleLine":"example ki 1 line samajh","task":"chhota practice task","tip":"ek chhoti tip"}';
  try{
    var o = await gemJSON(p, SYS);
    S.lessons[d] = { goal: o.goal || '', sub: o.sub || '', explain: o.explain || '', example: o.example || '', exampleLine: o.exampleLine || '', task: o.task || plan.task || '', tip: o.tip || '', check: plan.check || '' };
    save(); if(cur === 'lesson') VIEWS.lesson();
  }catch(e){ toast(e.message); if(cur === 'lesson') mount('<div class="wrap" style="padding-top:40px"><div class="empty">' + esc(e.message) + '<br><br><button class="btn sm" onclick="makeLesson(' + d + ')">Dobara try karo</button></div></div>', 'lesson'); }
}
async function checkSelf(d){
  var L = S.lessons[d], ta = document.getElementById('selfin'), btn = document.getElementById('selfbtn');
  var a = (ta.value || '').trim();
  if(a.length < 2){ toast('Pehle apna jawab likho'); return; }
  L.answer = a; btn.disabled = true; btn.innerHTML = '<span class="spin dk"></span> Check ho raha hai...';
  try{
    var o = await gemJSON('Topic: ' + (S.course.topic) + '. Day ' + d + ': ' + (dayOf(d) || {}).topic + '.\nSawaal: ' + (L.check || '') + '\nUser ka jawab: "' + a + '"\n\n' +
      'Agar jawab sahi hai to 1 line me praise karo. Agar galat ya adhoora hai to ANSWER mat batao — sirf hint do jo use sochne pe majboor kare.\n' +
      'JSON: {"correct":true,"feedback":"..."}', SYS);
    L.fb = { ok: !!o.correct, text: o.feedback || (o.correct ? 'Sahi jawab!' : 'Thoda aur socho.') };
  }catch(e){ fail(e, function(){ checkSelf(d); }); }
  btn.disabled = false; btn.innerHTML = 'Jawab check karo';
  save(); VIEWS.lesson();
}

/* ---------- tutor (rule 3) ---------- */
VIEWS.tutor = function(){
  var d = (window.__p && window.__p.day) || todayIdx();
  var st = S.tutor[d];
  var head = '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div>' +
    '<div class="grow"><div class="t">Personal Tutor</div><div class="tiny" style="margin-top:1px">Day ' + d + ' · ' + esc(((dayOf(d) || {}).topic || '').slice(0, 24)) + '</div></div>' +
    '<div class="r"><span class="chip" style="background:#F3EEFF;color:#7C3AED">Sawaal ' + (st ? Math.min(st.i + 1, 3) : 1) + ' / 3</span></div></div>';
  if(!st){
    mount(head + '<div class="wrap" style="margin-top:20px"><div class="empty"><span class="spin dk"></span><br><br>Tutor sawaal tayyar kar raha hai...</div></div>', 'tutor');
    startTutor(d); return;
  }
  var bubbles = st.log.map(function(m){
    if(m.who === 'u') return '<div class="bub me">' + esc(m.text) + '</div>';
    if(m.who === 'h') return '<div style="display:flex;gap:9px;align-items:flex-start"><div class="av">' + ic('star',14,'#fff') + '</div><div class="bub hint"><div class="row" style="gap:6px;margin-bottom:6px"><span style="color:#B56508">' + ic('bulb',13,'#B56508',2.2) + '</span><div style="font-size:10px;font-weight:750;letter-spacing:.06em;color:#B56508">HINT — ANSWER NAHI</div></div>' + esc(m.text) + '</div></div>';
    return '<div style="display:flex;gap:9px;align-items:flex-start"><div class="av">' + ic('star',14,'#fff') + '</div><div class="bub">' + esc(m.text) + '</div></div>';
  }).join('');
  var done = st.i >= 3;
  mount(head +
    '<div class="wrap" style="margin-top:10px;display:flex;flex-direction:column;gap:10px">' + bubbles + '</div>' +
    '<div class="pad"></div>' +
    (done
      ? '<div class="wrap" style="padding-bottom:6px"><button class="btn" onclick="go(\'result\',{day:' + d + '})">Result dekho ' + ic('chev',17,'#fff',2.6) + '</button></div>'
      : '<div class="wrap" style="padding-top:12px"><div class="row" style="gap:7px;margin-bottom:9px"><span class="chip" style="height:28px;background:#FEF8EF;color:#B56508" onclick="askHint(' + d + ')">' + ic('bulb',12,'#B56508',2.2) + ' Hint do</span><span class="chip m" style="height:28px">' + st.i + ' sahi · ' + st.hints + ' hint</span></div>' +
        '<div class="row" style="gap:9px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:7px 7px 7px 14px">' +
        '<input id="ansin" class="inp" style="border:0;padding:4px 0;font-size:14px" placeholder="Apna jawab likho...">' +
        '<button class="btn" style="width:44px;height:44px;border-radius:13px;padding:0;flex:0 0 auto" onclick="sendAns(' + d + ')">' + ic('send',17,'#fff',2.2) + '</button></div>' +
        '<div class="tiny" style="text-align:center;margin-top:8px">Galat par sirf hint milega. Sahi jawab tum khud nikaaloge.</div></div>') + foot(), 'tutor');
};
async function startTutor(d){
  var plan = dayOf(d) || {};
  try{
    var o = await gemJSON('Course: "' + (S.course.topic) + '". Day ' + d + ': "' + (plan.topic || '') + '". ' + (plan.learn || '') + '\n' +
      'RULE 3: 3 chhote sawaal banao — easy se thoda mushkil ki taraf. Ek waqt me ek sawaal poochha jayega. Sawaal aise ho jinke jawab user khud de sake.\n' +
      'JSON: {"intro":"1 line Hinglish intro","qs":["sawaal 1","sawaal 2","sawaal 3"]}', SYS);
    var qs = (o.qs || []).slice(0, 3);
    if(qs.length < 3) throw new Error('Tutor ke sawaal nahi bane. Dobara try karo.');
    S.tutor[d] = { qs: qs, i: 0, hints: 0, log: [{ who: 't', text: o.intro || 'Chalo shuru karte hain.' }, { who: 't', text: 'Sawaal 1: ' + qs[0] }] };
    save(); if(cur === 'tutor') VIEWS.tutor();
  }catch(e){ fail(e, function(){ startTutor(d); }); }
}
async function evalAns(d, q, a){
  var o = await gemJSON('Topic: ' + (S.course.topic) + '. Sawaal: "' + q + '"\nUser ka jawab: "' + a + '"\n\n' +
    'Agar jawab sahi hai to 1 line praise do. Agar galat hai to ANSWER bilkul mat batao — sirf ek hint do jo use sochne pe majboor kare.\n' +
    'JSON: {"correct":true,"feedback":"..."}', SYS);
  return { ok: !!o.correct, text: o.feedback || '' };
}
async function sendAns(d){
  var el = document.getElementById('ansin'), a = (el && el.value || '').trim();
  if(!a){ toast('Jawab likho pehle'); return; }
  var st = S.tutor[d], q = st.qs[st.i];
  st.log.push({ who: 'u', text: a }); save(); VIEWS.tutor();
  try{
    var r = await evalAns(d, q, a);
    if(r.ok){
      st.log.push({ who: 't', text: r.text || 'Sahi jawab!' });
      st.i++;
      if(st.i < 3) st.log.push({ who: 't', text: 'Sawaal ' + (st.i + 1) + ': ' + st.qs[st.i] });
    } else {
      st.hints++; st.log.push({ who: 'h', text: r.text || 'Thoda aur socho — jawab ke kareeb ho.' });
    }
  }catch(e){ fail(e, function(){ evalAns(d, q, a); }); }
  save(); if(cur === 'tutor') VIEWS.tutor();
}
async function askHint(d){
  var st = S.tutor[d], q = st.qs[st.i];
  try{
    var o = await gemJSON('Sawaal: "' + q + '"\nUser atka hai. ANSWER mat batao, sirf ek chhota hint do jo sochne ka raasta dikhaye.\nJSON: {"hint":"..."}', SYS);
    st.hints++; st.log.push({ who: 'h', text: o.hint || 'Sawaal ko dhyan se padho — keyword pe focus karo.' });
  }catch(e){ fail(e, function(){ sendAns(d); }); }
  save(); if(cur === 'tutor') VIEWS.tutor();
}

/* ---------- result (rules 4 & 5) ---------- */
VIEWS.result = function(){
  var d = (window.__p && window.__p.day) || todayIdx();
  var R = S.scores[d];
  var head = '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div><div class="t">Day ' + d + ' · Result</div>' +
    '<div class="r"><span class="chip g">' + ic('check',11,'#0B7A52',3) + ' Day ' + d + '</span></div></div>';
  if(!R){
    mount(head + '<div class="wrap" style="margin-top:30px"><div class="empty"><span class="spin dk"></span><br><br>Score aur weak areas nikal rahe hain...</div></div>', 'result');
    makeScore(d); return;
  }
  if(S.done.indexOf(d) < 0){ S.done.push(d); save(); }
  var sc = Number(R.score || 0), C = 389.6, off = C * (1 - Math.min(sc, 10) / 10);
  var missing = (R.missing || []).slice(0, 3).map(function(m){ return '<div style="font-size:13px;line-height:1.5;color:#344054;margin-top:6px">• ' + esc(m) + '</div>'; }).join('');
  var weak = (R.weak || []).slice(0, 3).map(function(w){
    var p = Math.min(100, Math.max(8, w.p || 40));
    return '<div class="row" style="justify-content:space-between;font-size:12px;font-weight:600;color:#475467;margin-top:10px"><span>' + esc(w.n || w.name) + '</span><span>' + p + '%</span></div>' +
      '<div class="bar" style="margin-top:5px;height:6px"><i style="width:' + p + '%;background:' + (p < 30 ? '#F04438' : '#F79009') + '"></i></div>';
  }).join('');
  var next = Math.min(d + 1, 14);
  mount(head +
    '<div class="wrap" style="display:flex;flex-direction:column;align-items:center;margin-top:4px">' +
      '<div style="position:relative;width:170px;height:170px"><svg width="170" height="170" viewBox="0 0 186 186">' +
        '<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4F46E5"/><stop offset="1" stop-color="#7C3AED"/></linearGradient></defs>' +
        '<circle cx="93" cy="93" r="62" fill="none" stroke="#EAECF5" stroke-width="14"/>' +
        '<circle cx="93" cy="93" r="62" fill="none" stroke="url(#g1)" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 93 93)"/></svg>' +
        '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
          '<div style="font-size:42px;font-weight:780;line-height:1"><span id="scnum">' + sc.toFixed(1) + '</span><span style="color:#98A2B3;font-size:15px;font-weight:650"> /10</span></div>' +
          '<div class="tiny" style="margin-top:5px">AAJ KA SCORE</div></div></div>' +
      '<div class="h2" style="margin-top:12px;text-align:center">' + esc(R.line || 'Aaj ka result ready hai.') + '</div>' +
      '<div class="sub" style="text-align:center;margin-top:5px">Tutor ne 3 sawaal poochhe · ' + (R.hints || 0) + ' hint liye</div></div>' +
    '<div class="wrap" style="margin-top:14px">' +
      '<div class="card"><div class="tiny" style="font-weight:700;letter-spacing:.06em">KYA MISSING HAI</div>' + (missing || '<div class="sub" style="margin-top:8px">Sab clear hai bhai!</div>') + '</div>' +
      '<div class="card"><div class="tiny" style="font-weight:700;letter-spacing:.06em">WEAK AREAS</div>' + (weak || '<div class="sub" style="margin-top:8px">Koi weak area nahi mila.</div>') + '</div>' +
    '</div>' +
    '<div class="pad"></div>' +
    '<div class="wrap" style="padding-top:12px"><button class="btn" onclick="go(\'ninety\',{day:' + d + '})">' + ic('bolt',17,'#fff') + ' 9.5 banao — weak areas pe practice</button>' +
      '<button class="btn ghost sm" style="margin-top:9px" onclick="openDay(' + next + ')">Day ' + next + ' shuru karo</button></div>' + foot(), 'result');
  countUp(sc);
};
async function makeScore(d){
  var st = S.tutor[d] || { log: [], hints: 0 };
  var transcript = st.log.map(function(m){ return (m.who === 'u' ? 'User: ' : m.who === 'h' ? 'Hint: ' : 'Tutor: ') + m.text; }).join('\n');
  try{
    var o = await gemJSON('Course: "' + (S.course.topic) + '". Day ' + d + ': "' + ((dayOf(d) || {}).topic || '') + '".\n' +
      'Tutor session:\n' + transcript + '\n\n' +
      'RULE 4: Is din ko 10 me se rate karo aur batao kya missing hai. Weak areas percentage ke saath do (jitna kam % utna kamzor).\n' +
      'JSON: {"score":8.5,"line":"1 line Hinglish verdict","missing":["point 1","point 2","point 3"],"weak":[{"n":"weak area","p":40}]}', SYS);
    S.scores[d] = { score: Math.max(0, Math.min(10, Number(o.score) || 7)), line: o.line || '', missing: o.missing || [], weak: o.weak || [], hints: st.hints || 0 };
    save(); if(cur === 'result') VIEWS.result();
  }catch(e){ fail(e, function(){ makeScore(d); }); }
}

/* ---------- 9.5 (rule 5) ---------- */
VIEWS.ninety = function(){
  var d = (window.__p && window.__p.day) || todayIdx();
  var R = S.scores[d] || { weak: [] };
  var drills = R.drills;
  var head = '<div class="sb"><div>9:41</div></div>' +
    '<div class="appbar"><div class="ib" onclick="back()">' + ic('back',19,'#0B1220',2.2) + '</div><div class="t">9.5 Plan</div>' +
    '<div class="r"><span class="chip" style="background:#F3EEFF;color:#7C3AED">Rule 5</span></div></div>';
  if(!drills){
    mount(head + '<div class="wrap" style="margin-top:30px"><div class="empty"><span class="spin dk"></span><br><br>Weak areas ka practice set ban raha hai...</div></div>', 'ninety');
    makeDrills(d); return;
  }
  var list = drills.map(function(x, i){
    return '<div class="card"><div class="row" style="align-items:flex-start"><div style="width:26px;height:26px;border-radius:9px;background:#EEF0FF;color:#4F46E5;font-size:11px;font-weight:750;display:flex;align-items:center;justify-content:center;flex:0 0 auto">' + (i + 1) + '</div>' +
      '<div class="grow"><div class="h3">' + esc(x.t || x.title) + '</div><div class="tiny" style="margin-top:4px;line-height:1.5">' + esc(x.how || x.steps || '') + '</div></div></div></div>';
  }).join('');
  mount(head +
    '<div class="wrap"><div class="h1" style="font-size:23px">9.5 ka raasta</div>' +
    '<div class="sub" style="margin-top:7px">Ye 3 drills tumhari weak areas pe seedha vaar karte hain. Ho jaaye to Day ' + Math.min(d + 1, 14) + ' pe wapas aao.</div></div>' +
    '<div class="wrap" style="margin-top:14px">' + list + '</div>' +
    '<div class="pad"></div>' +
    '<div class="wrap" style="padding-top:12px"><button class="btn" onclick="openDay(' + Math.min(d + 1, 14) + ')">Ho gaya — Day ' + Math.min(d + 1, 14) + ' chalo</button></div>' + foot(), 'ninety');
};
async function makeDrills(d){
  var R = S.scores[d] || { weak: [], missing: [] };
  try{
    var o = await gemJSON('Course: "' + (S.course.topic) + '". Weak areas: ' + JSON.stringify(R.weak || []) + '. Missing: ' + JSON.stringify(R.missing || []) + '.\n' +
      'RULE 5: User 9.5 chahta hai. In weak areas ke liye 3 chhote practical drills banao (har ek 10 min ke andar).\n' +
      'JSON: {"drills":[{"t":"drill ka naam","how":"kaise kare, 1-2 line"}]}', SYS);
    R.drills = (o.drills || []).slice(0, 3);
    S.scores[d] = R; save(); if(cur === 'ninety') VIEWS.ninety();
  }catch(e){ fail(e, function(){ makeDrills(d); }); }
}

/* ---------- home ---------- */
VIEWS.home = function(){
  var c = S.course;
  if(!c){ go('topic'); return; }
  var today = todayIdx(), pd = dayOf(today) || {};
  var wk = weakList();
  var cells = '';
  for(var i = 1; i <= 14; i++){
    var cls = S.done.indexOf(i) >= 0 ? 'done' : (i === today ? 'today' : '');
    cells += '<div class="cell ' + cls + '">' + (S.done.indexOf(i) >= 0 ? '✓' : i) + '</div>';
  }
  var weakHtml = wk.length ? wk.map(function(w){
    return '<div class="row" style="justify-content:space-between;font-size:12px;font-weight:600;color:#475467;margin-top:9px"><span>' + esc(w.n) + '</span><span>' + w.p + '%</span></div>' +
      '<div class="bar" style="margin-top:5px;height:6px"><i style="width:' + w.p + '%;background:#F79009"></i></div>';
  }).join('') : '<div class="sub" style="margin-top:8px">Abhi koi score nahi. Day ' + today + ' se shuru karo.</div>';
  var avg = avgScore();
  mount(
    '<div class="sb"><div>9:41</div><div class="tiny" style="font-weight:600">DCA Pro</div></div>' +
    '<div class="wrap"><div class="row"><div class="grow"><div class="tiny">NAMASTE</div><div class="h2" style="margin-top:2px">Vishal</div></div>' +
      '<div class="row" style="gap:8px"><span class="chip a">' + ic('fire',11,'#B56508') + ' ' + S.done.length + ' din</span>' +
      '<div style="width:36px;height:36px;border-radius:12px;background:linear-gradient(135deg,#4F46E5,#7C3AED);color:#fff;font-size:13px;font-weight:750;display:flex;align-items:center;justify-content:center">V</div></div></div>' +
    '<div class="hero" style="margin-top:14px"><div style="font-size:10px;font-weight:750;letter-spacing:.1em;opacity:.85">AAJ KA TARGET · DAY ' + today + '</div>' +
      '<div style="font-size:20px;font-weight:750;margin-top:7px;line-height:1.25">' + esc(pd.topic || '') + '</div>' +
      '<div style="font-size:12.5px;opacity:.9;margin-top:5px">' + esc(pd.learn || 'Roz 30 min, ek chhota step') + '</div>' +
      '<div class="bar" style="margin-top:14px;background:rgba(255,255,255,.25)"><i style="width:' + Math.max(pct(), 3) + '%;background:#fff"></i></div>' +
      '<div class="row" style="margin-top:12px"><div style="font-size:11.5px;font-weight:650;opacity:.9">' + S.done.length + ' / 14 din · ' + pct() + '%</div>' +
        '<button class="btn light sm" style="width:auto;margin-left:auto;padding:0 16px;height:38px" onclick="openDay(' + today + ')">Resume karo</button></div></div>' +
    '<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><div class="tiny" style="font-weight:700;letter-spacing:.06em">14-DIN TRACKER</div><div class="tiny">' + esc(c.title.slice(0, 22)) + '</div></div>' +
      '<div class="grid7" style="margin-top:10px">' + cells + '</div></div>' +
    '<div class="row" style="gap:9px;margin-top:12px">' +
      '<div class="card" style="flex:1;padding:12px;margin:0"><div class="tiny">PADHA</div><div style="font-size:17px;font-weight:750;margin-top:2px">' + S.done.length * ((c.mins || 30)) + 'm</div></div>' +
      '<div class="card" style="flex:1;padding:12px;margin:0"><div class="tiny">AVG SCORE</div><div style="font-size:17px;font-weight:750;margin-top:2px">' + (avg || '—') + '<span style="font-size:11px;color:#98A2B3">/10</span></div></div>' +
      '<div class="card" style="flex:1;padding:12px;margin:0"><div class="tiny">DONE</div><div style="font-size:17px;font-weight:750;margin-top:2px">' + S.done.length + '<span style="font-size:11px;color:#98A2B3">/14</span></div></div></div>' +
    '<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><div class="tiny" style="font-weight:700;letter-spacing:.06em">WEAK AREAS</div>' +
      '<div class="tiny" style="color:#4F46E5;font-weight:700" onclick="go(\'progress\')">Dekho</div></div>' + weakHtml + '</div>' +
    '<div class="card" style="margin-top:12px;padding:4px 16px 6px"><div class="tiny" style="font-weight:700;letter-spacing:.06em;padding:12px 0 2px">MERE COURSES</div>' +
      '<div class="row" style="padding:12px 0;border-top:1px solid #F0F2F8;margin-top:6px">' +
        '<div class="ico" style="background:#EEF0FF;color:#4F46E5">' + ic('book',16,'#4F46E5',2.1) + '</div>' +
        '<div class="grow"><div class="h3">' + esc(c.title) + '</div><div class="bar" style="margin-top:6px;height:5px"><i style="width:' + Math.max(pct(), 2) + '%"></i></div></div>' +
        '<div style="font-size:12px;font-weight:700;color:#4F46E5">' + pct() + '%</div></div>' +
      '<div class="row" style="padding:12px 0;border-top:1px solid #F0F2F8" onclick="go(\'topic\')">' +
        '<div class="ico" style="background:#F3EEFF;color:#7C3AED">' + ic('bolt',16,'#7C3AED') + '</div>' +
        '<div class="grow" style="font-size:13px;font-weight:650;color:#4F46E5">+ Naya course banao</div>' + ic('chev',17,'#98A2B3',2.2) + '</div></div>' +
    '</div>' + '<div style="height:58px"></div>' + foot() + musicFab() + musicSheet() + nav('home'), 'home');
};

/* ---------- progress ---------- */
VIEWS.progress = function(){
  var c = S.course; if(!c){ go('topic'); return; }
  var wk = weakList(), avg = avgScore();
  var scores = Object.keys(S.scores).sort(function(a, b){ return a - b; }).map(function(d){
    var r = S.scores[d];
    return '<div class="row" style="padding:11px 0;border-top:1px solid #F0F2F8"><div class="grow"><div class="h3">Day ' + d + ' · ' + esc(((dayOf(+d) || {}).topic || '').slice(0, 20)) + '</div>' +
      '<div class="tiny" style="margin-top:2px">' + (r.hints || 0) + ' hint liye</div></div><div style="font-size:14px;font-weight:750;color:' + ((r.score || 0) >= 8 ? '#0B7A52' : '#B56508') + '">' + (r.score || 0).toFixed(1) + '</div></div>';
  }).join('');
  mount(
    '<div class="sb"><div>9:41</div><div class="tiny" style="font-weight:600">DCA Pro</div></div>' +
    '<div class="appbar"><div class="t" style="font-size:20px">Progress</div></div>' +
    '<div class="wrap"><div class="card"><div class="row"><div class="grow"><div class="tiny">TUMHARA PROGRESS</div><div class="h2" style="margin-top:3px">' + S.done.length + ' / 14 din</div></div>' +
      '<div style="font-size:22px;font-weight:750;color:#4F46E5">' + pct() + '%</div></div><div class="bar" style="margin-top:11px"><i style="width:' + Math.max(pct(), 2) + '%"></i></div></div>' +
    '<div class="card"><div class="tiny" style="font-weight:700;letter-spacing:.06em">SCORES</div>' + (scores || '<div class="sub" style="margin-top:8px">Abhi koi din poora nahi hua. Day ' + todayIdx() + ' shuru karo.</div>') + '</div>' +
    '<div class="card"><div class="tiny" style="font-weight:700;letter-spacing:.06em">WEAK AREAS</div>' + (wk.length ? wk.map(function(w){
      return '<div class="row" style="justify-content:space-between;font-size:12px;font-weight:600;color:#475467;margin-top:9px"><span>' + esc(w.n) + '</span><span>' + w.p + '%</span></div>' +
        '<div class="bar" style="margin-top:5px;height:6px"><i style="width:' + w.p + '%;background:#F79009"></i></div>'; }).join('') : '<div class="sub" style="margin-top:8px">Koi weak area nahi.</div>') + '</div>' +
    '<div class="card" style="padding:4px 16px 6px"><div class="tiny" style="font-weight:700;letter-spacing:.06em;padding:12px 0 2px">SETTINGS</div>' +
      '<div class="row" style="padding:12px 0;border-top:1px solid #F0F2F8;margin-top:6px" onclick="go(\'setup\')"><div class="grow" style="font-size:13px;font-weight:650">Gemini key badlo</div>' + ic('chev',17,'#98A2B3',2.2) + '</div>' +
      '<div class="row" style="padding:12px 0;border-top:1px solid #F0F2F8" onclick="newCourse()"><div class="grow" style="font-size:13px;font-weight:650">Naya course banao</div>' + ic('chev',17,'#98A2B3',2.2) + '</div>' +
      '<div style="padding:12px 0;border-top:1px solid #F0F2F8"><div class="tiny" style="line-height:1.5">Music: "Wallpaper" - Kevin MacLeod (incompetech.com), licensed under Creative Commons By Attribution 4.0 (creativecommons.org/licenses/by/4.0)</div></div></div>' +
    '</div>' + foot() + nav('progress'), 'progress');
};
function newCourse(){ S.course = null; S.lessons = {}; S.tutor = {}; S.scores = {}; S.done = []; save(); go('topic'); }

/* ---------- boot ---------- */
(function boot(){
  load();
  if(!S.key){ go('setup'); return; }
  if(!S.course){ go('topic'); return; }
  go('home');
  musicPlay();
})();
