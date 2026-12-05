/* ===== 5.0: the sky of the new app, on the web (the same code as feature/sky in the Kotlin app) =====
   Sunlight scattered in a 100 km atmosphere (Rayleigh for the blue, Mie for the haze round the sun) in a WebGL shader,
   drawn small and scaled up (a sky has no fine detail); on top, drawn sharp: the stars, a falling star every few seconds,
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
    float n = fbm(cp);
    float c = smoothstep(0.62 - cloud * 0.24, 0.90, n) * smoothstep(0.0, 0.18, dir.y);
    float n2 = fbm(cp * 0.55 + vec2(31.0 - t * 0.022, 7.0 + t * 0.009));
    float c2 = smoothstep(0.56, 0.88, n2) * smoothstep(0.02, 0.30, dir.y) * 0.6;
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

/* ---- where the sun and the moon are (Astro.kt) ---- */
const D2R = Math.PI / 180;
const days = ms=>ms / 864e5 + 2440587.5 - 2451545.0;
function horizontal(ra, dec, d, lat, lng){
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24, H = (gmst * 15 + lng) * D2R - ra, la = lat * D2R;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H));
  return [el, (az + 2 * Math.PI) % (2 * Math.PI)];
}
function eq(lon, lat, d){
  const e = (23.439 - 0.00000036 * d) * D2R;
  return [Math.atan2(Math.sin(lon) * Math.cos(e) - Math.tan(lat) * Math.sin(e), Math.cos(lon)), Math.asin(Math.sin(lat) * Math.cos(e) + Math.cos(lat) * Math.sin(e) * Math.sin(lon))];
}
function sunAt(ms, lat, lng){
  const d = days(ms), g = (357.529 + 0.98560028 * d) * D2R, q = 280.459 + 0.98564736 * d;
  const [ra, dec] = eq((q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R, 0, d);
  return horizontal(ra, dec, d, lat, lng);
}
function moonAt(ms, lat, lng){
  const d = days(ms), L = (218.316 + 13.176396 * d) * D2R, Mo = (134.963 + 13.064993 * d) * D2R, F = (93.272 + 13.229350 * d) * D2R;
  const [ra, dec] = eq(L + 6.289 * D2R * Math.sin(Mo), 5.128 * D2R * Math.sin(F), d);
  return horizontal(ra, dec, d, lat, lng);
}
const wrap = a=>{ let x = a % (2 * Math.PI); if(x > Math.PI) x -= 2 * Math.PI; if(x < -Math.PI) x += 2 * Math.PI; return x; };
/* a small repeatable random: the same stars every time */
function rnd(seed){ let s = seed >>> 0; return ()=>{ s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
const STARS = (()=>{ const r = rnd(7); return Array.from({length:760}, ()=>{ const az = r() * 2 * Math.PI, e = r(); return {az, el:e * e * 1.3, mag:r(), tw:r() * 6.28}; }); })();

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
  let lost = false;
  gc.addEventListener('webglcontextlost', e=>{ e.preventDefault(); lost = true; });
  gc.addEventListener('webglcontextrestored', ()=>{ try{ setup(); lost = false; draw(); }catch(e){} });
  root.prepend(gc, oc, veil);

  let at = null, sky = null, time = 0, last = 0, loop = 0, resting = false, tilt = {x:0, y:0};
  const calm = ()=>resting || window.M.cfg.bgMove === false || document.documentElement.dataset.fx === 'low' || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);
  function where(){
    const l = (M.location && M.location()) || {lat:30.0444, lng:31.2357}, ms = +(at || new Date());
    const [se, sa] = sunAt(ms, l.lat, l.lng), [me, ma] = moonAt(ms, l.lat, l.lng), view = (se > -0.2 || me < 0.05) ? sa : ma;
    sky = {sEl:se, sAz:wrap(sa - view), mEl:me, mAz:wrap(ma - view), view, night:Math.max(0, Math.min(1, (0.05 - se) / 0.23)), age:M.moonAge ? M.moonAge(new Date(ms)) : .5};
    // the words keep their colour: a veil of the theme's own tone, stronger where the real sky is farthest from it
    const dark = root.dataset.dark === '1', n = sky.night;
    veil.style.background = dark ? 'linear-gradient(180deg,rgba(4,10,24,' + (0.48 - 0.40 * n) + '),rgba(4,10,24,' + (0.62 - 0.40 * n) + '))'
      : 'linear-gradient(180deg,rgba(244,248,252,' + (0.42 + 0.40 * n) + '),rgba(246,248,250,' + (0.62 + 0.24 * n) + '))';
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
      gl.uniform2f(U.res, gc.width, gc.height); gl.uniform1f(U.sunEl, sky.sEl); gl.uniform1f(U.sunAz, sky.sAz); gl.uniform2f(U.tilt, tilt.x, tilt.y);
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
    const glow = (x, y, r, inner, outer)=>{ if(!(Number.isFinite(x) && Number.isFinite(y) && r > 0 && Number.isFinite(r))) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, inner); g.addColorStop(1, outer); dot(x, y, r, g); };
    if(n > .05) STARS.forEach(s=>{
      const p = screen(s.el, wrap(s.az - sky.view + time * .0035)); if(!p) return;
      const a = n * Math.max(0, Math.min(1, s.el / .25)) * (.35 + .65 * s.mag) * (.62 + .38 * Math.sin(time * (1.4 + s.mag * 2.2) + s.tw));
      dot(p[0], p[1], .6 + s.mag * 1.1, 'rgba(255,255,255,' + Math.max(0, Math.min(1, a)) + ')');
    });
    if(n > .4 && !calm()){
      const period = 6.5, k = Math.floor(time / period), f = (time - k * period) / .9;
      if(f >= 0 && f <= 1){
        const r = rnd(k * 31 + 5), fx = W * (.15 + .7 * r()), fy = H * (.06 + .3 * r()), dx = r() < .5 ? 1 : -1, dy = .45 + .35 * r();
        const hx = fx + dx * f * W * .42, hy = fy + dy * f * W * .42, b = Math.max(0, f - .28), tx = fx + dx * b * W * .42, ty = fy + dy * b * W * .42;
        const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,' + n * (1 - f) + ')');
        ctx.strokeStyle = g; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      }
    }
    if(sky.sEl > -.03){ const p = screen(sky.sEl, sky.sAz); if(p){ glow(p[0], p[1], 99, 'rgba(255,245,217,.55)', 'rgba(255,230,178,0)'); dot(p[0], p[1], 11, '#fffaea'); } }
    if(sky.mEl > -.02){
      const p = screen(sky.mEl, sky.mAz);
      if(p){
        const r = 13, x = p[0], y = p[1], lit = (1 - Math.cos(sky.age * 2 * Math.PI)) / 2, e = r * Math.abs(1 - 2 * lit), side = sky.sAz < sky.mAz ? -1 : 1;
        glow(x, y, r * 5, 'rgba(217,224,255,' + .18 * Math.max(n, .25) + ')', 'rgba(217,224,255,0)');
        dot(x, y, r, 'rgba(140,148,166,' + (.22 + .3 * n) + ')');
        // the lit part: the limb on the sun's side, closed by the terminator (an ellipse as wide as the phase)
        ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, side < 0);
        ctx.ellipse(x, y, e, r, 0, Math.PI / 2, -Math.PI / 2, (lit < .5) === (side > 0));
        ctx.closePath(); ctx.fillStyle = 'rgba(245,242,230,' + (.55 + .45 * n) + ')'; ctx.fill();
      }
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
