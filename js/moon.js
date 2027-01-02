/* ===== Moon phases ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
/* 6.10 where the sun and the moon stand: the moon's longitude with its main perturbations, so the phase is right to minutes */
const D2R = Math.PI / 180, TAU = 2 * Math.PI, days = ms=>ms / 864e5 + 2440587.5 - 2451545.0;
function sunLon(d){ const g = (357.529 + .98560028 * d) * D2R; return (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g)) * D2R; }
function moonEcl(d){
  const s = x=>Math.sin(x * D2R), L = 218.316 + 13.176396 * d, A = 134.963 + 13.064993 * d, F = 93.272 + 13.229350 * d, D = 297.850 + 12.190749 * d, S = 357.529 + .98560028 * d;
  return [(L + 6.289 * s(A) + 1.274 * s(2 * D - A) + .658 * s(2 * D) + .214 * s(2 * A) - .186 * s(S) - .114 * s(2 * F) + .059 * s(2 * D - 2 * A) + .057 * s(2 * D - S - A) + .053 * s(2 * D + A) + .046 * s(2 * D - S) - .041 * s(S - A) - .035 * s(D) - .030 * s(S + A)) * D2R,
    (5.128 * s(F) + .281 * s(A + F) + .278 * s(A - F) + .173 * s(2 * D - F)) * D2R];
}
/* [elevation, azimuth] in radians (azimuth from north through east) */
function horizontal(lon, lat, d, la0, lng){
  const e = (23.439 - .00000036 * d) * D2R, ra = Math.atan2(Math.sin(lon) * Math.cos(e) - Math.tan(lat) * Math.sin(e), Math.cos(lon)), dec = Math.asin(Math.sin(lat) * Math.cos(e) + Math.cos(lat) * Math.sin(e) * Math.sin(lon));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24, H = (gmst * 15 + lng) * D2R - ra, la = la0 * D2R;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H));
  return [el, (az + TAU) % TAU];
}
M.sunPos = (ms, lat, lng)=>{ const d = days(ms); return horizontal(sunLon(d), 0, d, lat, lng); };
M.moonPos = (ms, lat, lng)=>{ const d = days(ms), m = moonEcl(d), p = horizontal(m[0], m[1], d, lat, lng); return [p[0] - .0166 * Math.cos(p[0]), p[1]]; };   // seen from the ground, not from the earth's centre
/* 0 new … .5 full: how far the moon is ahead of the sun */
M.moonAge = function(t){ const d = days(t.getTime ? t.getTime() : +t), a = ((moonEcl(d)[0] - sunLon(d)) / TAU) % 1; return a < 0 ? a + 1 : a; };
const near = a=>{ a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
/* how far the picture of a phase is turned (clockwise, radians) so its lit side faces the sun where the two really stand */
M.moonTilt = function(age, sun, moon, lat){
  const [se, sa] = sun, [me, ma] = moon, la = lat * D2R, to = (el, az)=>Math.atan2(Math.sin(az - ma) * Math.cos(el), Math.sin(el) * Math.cos(me) - Math.cos(el) * Math.sin(me) * Math.cos(az - ma));
  const lit = (1 - Math.cos(age * TAU)) / 2, b = to(se, sa) + (age < .5 ? -1 : 1) * Math.PI / 2, pole = to(la, 0), k = Math.max(0, Math.min(1, (lit - .85) / .12));
  return near(b + near(pole - b) * k);   // a nearly full moon has no side to turn: it stands by its own north
};
/* where a body stands on the picture of the sky, looking at the sun's path: x −1 … 1 (east on the left in the northern half), y its height */
M.skyX = (el, az, lat)=>(lat < 0 ? 1 : -1) * Math.cos(el) * Math.sin(az);
/* the sixty phases of the picture img/moon-ph.webp (10 × 6): new, waxing with the light on the right, full, waning */
M.moonFrame = a=>((Math.round(a * 60) % 60) + 60) % 60;
const NAMES = [[0.03, 'المحاق'], [0.22, 'هلال متزايد'], [0.28, 'التربيع الأول'], [0.47, 'أحدب متزايد'], [0.53, 'البدر'], [0.72, 'أحدب متناقص'], [0.78, 'التربيع الأخير'], [0.97, 'هلال متناقص'], [1.01, 'المحاق']];
M.moonName = a=>NAMES.find(x=>a < x[0])[1];
M.moonSVG = function(a, size){
  size = size || 160; const f = M.moonFrame(a);
  return `<i class="moon-pic" role="img" style="display:block;width:${size}px;height:${size}px;border-radius:50%;background:#141d36 url(img/moon-ph.webp) ${(f % 10) / 9 * 100}% ${Math.floor(f / 10) / 5 * 100}%/1000% 600% no-repeat"></i>`;
};
})();
