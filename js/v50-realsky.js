/* ===== 5.0: the sky of the new app, on the web (the same code as feature/sky in the Kotlin app) =====
   Sunlight scattered in a 100 km atmosphere (Rayleigh for the blue, Mie for the haze round the sun) in a WebGL shader,
   drawn small and scaled up (a sky has no fine detail); on top, drawn sharp: the stars,
   the sun, and the moon in its real phase, each where it really is for the place and the moment. Where WebGL is missing,
   the drawn sky of 4.9 stays. v49-sky.js owns the layer and says when to paint and when to rest. */
(function(){
'use strict';
const M = window.M, h = M && M.h; if(!M || !h) return;

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
const FRAG = `
precision highp float;
uniform vec2 res; uniform float sunEl; uniform float sunAz; uniform vec2 tilt; uniform float t; uniform float cloud; uniform float night;
const float PI = 3.14159265;
vec2 rsi(vec3 r0, vec3 rd, float sr){
  float a = dot(rd, rd); float b = 2.0 * dot(rd, r0); float c = dot(r0, r0) - sr * sr; float d = b * b - 4.0 * a * c;
  if(d < 0.0) return vec2(1e5, -1e5);
  return vec2((-b - sqrt(d)) / (2.0 * a), (-b + sqrt(d)) / (2.0 * a));
}
vec3 atmosphere(vec3 r, vec3 r0, vec3 pSun){
  const float rPlanet = 6371e3; const float rAtmos = 6471e3;
  vec3 kRlh = vec3(5.5e-6, 13.0e-6, 22.4e-6); const float kMie = 21e-6; const float shRlh = 8e3; const float shMie = 1.2e3; const float g = 0.758;
  vec2 p = rsi(r0, r, rAtmos);
  if(p.x > p.y) return vec3(0.0);
  p.y = min(p.y, rsi(r0, r, rPlanet).x);
  float iStep = (p.y - p.x) / 12.0; float iTime = 0.0; vec3 totRlh = vec3(0.0); vec3 totMie = vec3(0.0); float iOdRlh = 0.0; float iOdMie = 0.0;
  float mu = dot(r, pSun); float mumu = mu * mu; float gg = g * g;
  float pRlh = 3.0 / (16.0 * PI) * (1.0 + mumu);
  float pMie = 3.0 / (8.0 * PI) * ((1.0 - gg) * (mumu + 1.0)) / (pow(1.0 + gg - 2.0 * mu * g, 1.5) * (2.0 + gg));
  for(int i = 0; i < 12; i++){
    vec3 iPos = r0 + r * (iTime + iStep * 0.5);
    float iH = length(iPos) - rPlanet;
    float odR = exp(-iH / shRlh) * iStep; float odM = exp(-iH / shMie) * iStep;
    iOdRlh += odR; iOdMie += odM;
    float jStep = rsi(iPos, pSun, rAtmos).y / 5.0; float jTime = 0.0; float jOdRlh = 0.0; float jOdMie = 0.0;
    for(int j = 0; j < 5; j++){
      vec3 jPos = iPos + pSun * (jTime + jStep * 0.5);
      float jH = length(jPos) - rPlanet;
      jOdRlh += exp(-jH / shRlh) * jStep; jOdMie += exp(-jH / shMie) * jStep; jTime += jStep;
    }
    vec3 attn = exp(-(kMie * (iOdMie + jOdMie) + kRlh * (iOdRlh + jOdRlh)));
    totRlh += odR * attn; totMie += odM * attn; iTime += iStep;
  }
  return 22.0 * (pRlh * kRlh * totRlh + pMie * kMie * totMie);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0.0; float a = 0.5; for(int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / res; uv.y = 1.0 - uv.y;
  float aspect = res.x / res.y;
  float el = mix(-0.025, 1.2, 1.0 - uv.y) + tilt.y * 0.10;
  float az = (uv.x - 0.5) * 1.05 * aspect + tilt.x * 0.22;
  vec3 dir = normalize(vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)));
  vec3 sunDir = normalize(vec3(sin(sunAz) * cos(sunEl), sin(sunEl), -cos(sunAz) * cos(sunEl)));
  vec3 col = atmosphere(dir, vec3(0.0, 6372e3, 0.0), sunDir);
  col *= mix(1.0, 5.0, 1.0 - smoothstep(-0.08, 0.35, sunDir.y));
  vec3 nightCol = mix(vec3(0.010, 0.018, 0.045), vec3(0.030, 0.045, 0.085), pow(1.0 - max(dir.y, 0.0), 3.0));
  col = col + nightCol * night;
  if(cloud > 0.0 && dir.y > 0.0){
    vec2 cp = dir.xz / (dir.y + 0.12) * 1.6 + vec2(t * 0.055, t * 0.016);
    // where the titles stand (the top third) the clouds are thin, so white words stay clear by day
    float quiet = mix(0.25, 1.0, smoothstep(0.16, 0.40, uv.y));
    float n = fbm(cp);
    float c = smoothstep(0.62 - cloud * 0.24, 0.90, n) * smoothstep(0.0, 0.18, dir.y) * quiet;
    float n2 = fbm(cp * 0.55 + vec2(31.0 - t * 0.022, 7.0 + t * 0.009));
    float c2 = smoothstep(0.56, 0.88, n2) * smoothstep(0.02, 0.30, dir.y) * 0.6 * quiet;
    float day = clamp(sunDir.y * 5.0, 0.0, 1.0);
    vec3 lowSun = vec3(2.3, 1.35, 0.95);
    vec3 cc = mix(lowSun, vec3(2.4, 2.45, 2.55), day) * (0.78 + 0.22 * (1.0 - n));
    cc = mix(cc, vec3(0.105, 0.135, 0.205) * (0.8 + 0.5 * n), night);
    col = mix(col, cc * 0.92, c2 * 0.7);
    col = mix(col, cc, c * 0.82);
  }
  float below = 1.0 - smoothstep(-0.03, 0.0, dir.y);
  col = mix(col, col * 0.35 + vec3(0.02, 0.025, 0.03), below);
  col = 1.0 - exp(-1.15 * col);
  col = pow(col, vec3(1.0 / 1.15));
  gl_FragColor = vec4(col, 1.0);
}`;

/* ---- where the sun and the moon are: moon.js ---- */
const sunAt = M.sunPos, moonAt = M.moonPos;
const pic = src=>{ const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
let MOON = null, SUN = null;
const wrap = a=>{ let x = a % (2 * Math.PI); if(x > Math.PI) x -= 2 * Math.PI; if(x < -Math.PI) x += 2 * Math.PI; return x; };
/* a small repeatable random: the same stars every time */
function rnd(seed){ let s = seed >>> 0; return ()=>{ s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
const STARS = (()=>{ const r = rnd(7); return Array.from({length:760}, ()=>{ const az = r() * 2 * Math.PI, e = r(); return {az, el:e * e * 1.3, mag:r(), tw:r() * 6.28}; }); })();

/* 0 day … 1 night, for the place (Astro.night) */
M.skyNight = ()=>{ const l = (M.location && M.location()) || {lat:30.0444, lng:31.2357}; return Math.max(0, Math.min(1, (0.05 - sunAt(+(M.skyNow || new Date()), l.lat, l.lng)[0]) / 0.23)); };

/* v49-sky.js calls this once, with its layer; null keeps the drawn sky */
M.realSky = function(root){
  const gc = h('canvas.sky-gl'), oc = h('canvas.sky-ov'), veil = h('div.sky-veil');
  let gl = null;
  try{ gl = gc.getContext('webgl', {antialias:false, alpha:false, powerPreference:'low-power'}) || gc.getContext('experimental-webgl'); }catch(e){}
  const ctx = oc.getContext && oc.getContext('2d');
  if(!gl || !ctx) return null;
  const hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if(!hp || !hp.precision) return null;                    // the atmosphere's distances need high precision
  let prog = null, U = {};
  function setup(){
    const make = (type, src)=>{ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['res', 'sunEl', 'sunAz', 'tilt', 't', 'cloud', 'night'].forEach(k=>U[k] = gl.getUniformLocation(prog, k));
  }
  try{ setup(); }catch(e){ return null; }
  let lost = false; const TOP = 1.06;   // a sun overhead stays on the picture
  if(!MOON){ MOON = pic('img/moon-ph.webp'); SUN = pic('img/sun-el.webp'); } MOON.addEventListener('load', ()=>draw()); SUN.addEventListener('load', ()=>draw());
  gc.addEventListener('webglcontextlost', e=>{ e.preventDefault(); lost = true; });
  gc.addEventListener('webglcontextrestored', ()=>{ try{ setup(); lost = false; draw(); }catch(e){} });
  root.prepend(gc, oc, veil);

  let at = null, sky = null, time = 0, last = 0, loop = 0, resting = false, tilt = {x:0, y:0};
  const calm = ()=>resting || window.M.cfg.bgMove === false || document.documentElement.dataset.fx === 'low' || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
  function where(){
    const l = (M.location && M.location()) || {lat:30.0444, lng:31.2357}, ms = +(at || new Date());
    const sun = sunAt(ms, l.lat, l.lng), moon = moonAt(ms, l.lat, l.lng), se = sun[0], age = M.moonAge(ms);
    // the picture looks at the sun's path: both bodies rise on one side, pass over the middle and set on the other, each at its real height
    const lst = ((18.697374558 + 24.06570982441908 * (ms / 864e5 + 2440587.5 - 2451545)) % 24) / 24 * 2 * Math.PI;
    sky = {sEl:se, sX:M.skyX(se, sun[1], l.lat) * .43, mEl:moon[0], mX:M.skyX(moon[0], moon[1], l.lat) * .43, view:lst, age, turn:M.moonTilt(age, sun, moon, l.lat), night:Math.max(0, Math.min(1, (0.05 - se) / 0.23))};
    // the words keep their colour: a veil of the theme's own tone, stronger where the real sky is farthest from it
    const dark = root.dataset.dark === '1', n = sky.night;
    veil.style.background = dark ? 'linear-gradient(180deg,rgba(4,10,24,' + (0.48 - 0.40 * n) + '),rgba(4,10,24,' + (0.62 - 0.40 * n) + '))'
      // under a light theme the veil thins out as night falls: the night stays a night and its words turn white (theme.js bgTone)
      : n > .5 ? 'linear-gradient(180deg,rgba(4,10,24,.06),rgba(4,10,24,.16))' : 'linear-gradient(180deg,rgba(244,248,252,' + (0.42 + 0.40 * n) + '),rgba(246,248,250,' + (0.62 + 0.24 * n) + '))';
  }
  function size(){
    const w = root.clientWidth || innerWidth, ht = root.clientHeight || innerHeight, q = document.documentElement.dataset.fx === 'low' ? 4 : 2.2, d = Math.min(2, devicePixelRatio || 1);
    const gw = Math.max(2, Math.round(w / q)), gh = Math.max(2, Math.round(ht / q)), ow = Math.round(w * d), oh = Math.round(ht * d);
    if(gc.width !== gw || gc.height !== gh){ gc.width = gw; gc.height = gh; }
    if(oc.width !== ow || oc.height !== oh){ oc.width = ow; oc.height = oh; }
    return d;
  }
  function draw(){
    if(!sky) where();
    const d = size();
    if(!lost){
      gl.viewport(0, 0, gc.width, gc.height);
      gl.uniform2f(U.res, gc.width, gc.height); gl.uniform1f(U.sunEl, Math.min(sky.sEl, TOP)); gl.uniform1f(U.sunAz, sky.sX * 1.05 * gc.width / gc.height); gl.uniform2f(U.tilt, tilt.x, tilt.y);
      gl.uniform1f(U.t, time); gl.uniform1f(U.cloud, .66); gl.uniform1f(U.night, sky.night);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    over(d);
  }
  function over(d){
    const W = oc.width / d, H = oc.height / d, aspect = W / H, n = sky.night;
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    const screen = (el, az)=>{ const v = 1 - (el - tilt.y * .10 + .025) / 1.225, u = (az - tilt.x * .22) / (1.05 * aspect) + .5; return (u < -.1 || u > 1.1 || v < -.1 || v > 1.1) ? null : [u * W, v * H]; };
    const dot = (x, y, r, fill)=>{ ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill(); };
    if(n > .05) STARS.forEach(s=>{
      const p = screen(s.el, wrap(s.az - sky.view + time * .0035)); if(!p) return;
      const a = n * Math.max(0, Math.min(1, s.el / .25)) * (.35 + .65 * s.mag) * .85;
      dot(p[0], p[1], .6 + s.mag * 1.1, 'rgba(255,255,255,' + Math.max(0, Math.min(1, a)) + ')');
    });
    const at2 = (el, x)=>[(.5 + x) * W, (1 - (Math.min(el, TOP) + .025) / 1.225) * H], ready = i=>i && i.complete && i.naturalWidth;
    if(sky.sEl > -.05 && ready(SUN)){
      // six suns, from the deep orange one on the horizon to the white one overhead
      const p = at2(sky.sEl, sky.sX), f = Math.max(0, Math.min(5, Math.round(sky.sEl / .09))), s = 128;
      ctx.globalAlpha = Math.max(0, Math.min(1, (sky.sEl + .05) / .05)); ctx.drawImage(SUN, f * 256, 0, 256, 256, p[0] - s / 2, p[1] - s / 2, s, s); ctx.globalAlpha = 1;
    }
    if(sky.mEl > -.02 && ready(MOON)){
      const p = at2(sky.mEl, sky.mX), f = M.moonFrame(sky.age), s = 40;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(sky.turn); ctx.globalAlpha = .5 + .5 * n;   // pale by day, clear at night
      ctx.drawImage(MOON, (f % 10) * 112, Math.floor(f / 10) * 112, 112, 112, -s / 2, -s / 2, s, s); ctx.restore();
    }
  }
  /* ten pictures a second (the clouds drift slowly); between them the page is not woken at all */
  let nap = 0;
  function frame(now){
    loop = 0;
    if(calm()) return;
    time += Math.min(now - last, 200) / 1000; last = now; draw();
    nap = setTimeout(()=>{ nap = 0; loop = requestAnimationFrame(frame); }, 90);
  }
  function run(){ if(!loop && !nap && !calm()){ last = performance.now(); loop = requestAnimationFrame(frame); } }
  function halt(){ cancelAnimationFrame(loop); clearTimeout(nap); loop = nap = 0; }
  addEventListener('resize', ()=>{ draw(); }, {passive:true});
  if(window.M.on) window.M.on('settings', k=>{ if(k === 'bgMove'){ draw(); run(); } });
  return {
    paint(when){ at = when || null; where(); draw(); run(); },
    still(v){ resting = !!v; if(resting) halt(); else run(); },
    tilt(x, y){ tilt = {x, y}; }
  };
};
})();
