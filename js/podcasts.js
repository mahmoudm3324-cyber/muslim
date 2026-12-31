/* ===== «البودكاست»: chosen Islamic shows from several publishers, a search of Apple's podcast directory (its «Islam»
   category only) and any feed the user pastes. Episodes come from each publisher's own feed. A browser may only read a
   feed whose server allows it, so the featured list here holds the shows that do (the phone apps have a few more).
   Store: podSubs, podPos {url: seconds}, podDone {url: 1}, podRecent; settings: podSpeed (store). ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
const CATS = [['', 'الكل'], ['tafsir', 'التفسير'], ['hadith', 'الحديث والأذكار'], ['seerah', 'السيرة والقصص'], ['hearts', 'تزكية وتربية'], ['fiqh', 'العقيدة والفقه'], ['en', 'English']];
const FEATURED = [
 {"id": "n2", "name": "بودكاست عبد العزيز الطريفي", "by": "الشيخ عبد العزيز الطريفي", "cat": "fiqh", "feed": "https://feeds.redcircle.com/2d1b47c8-4caa-443b-8e55-373c550df947", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts112/v4/5b/e4/9d/5be49de4-6a2e-9768-e1ee-eb792aebac54/mza_17530778896411141654.jpg/600x600bb.jpg"},
 {"id": "n11", "name": "فقه الأدعية والأذكار", "by": "الشيخ عبد الرزاق البدر", "cat": "hadith", "feed": "https://anchor.fm/s/11ab6c43c/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/35/33/3f/35333f3d-65a5-d9f6-1828-8a7bb5c33b48/mza_4071123908737128481.jpg/600x600bb.jpg"},
 {"id": "n41", "name": "خطب العبادة", "by": "الشيخ عبد الرزاق البدر", "cat": "hearts", "feed": "https://anchor.fm/s/11aa32274/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/d5/2f/bb/d52fbb58-a1b4-3fb5-0269-97403b44c910/mza_14112470816099407738.jpg/600x600bb.jpg"},
 {"id": "n36", "name": "شبكة الطريق إلى الله", "by": "شبكة الطريق إلى الله", "cat": "hearts", "feed": "https://anchor.fm/s/6ae6eadc/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts126/v4/82/ec/d8/82ecd8b4-9430-0d20-eb16-ad666fba6ecf/mza_6430911931885754835.jpg/600x600bb.jpg"},
 {"id": "n19", "name": "تلاوة مع تفسير", "by": "أحسن قولًا", "cat": "tafsir", "feed": "https://anchor.fm/s/db57769c/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts126/v4/f3/9e/24/f39e24b3-1352-4ad8-e6b4-c8f9aa118570/mza_3855147079088083938.jpg/600x600bb.jpg"},
 {"id": "n33", "name": "فتاوى نور على الدرب", "by": "الشيخ عبد الكريم الخضير", "cat": "fiqh", "feed": "https://anchor.fm/s/66c99b98/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts115/v4/e5/ee/76/e5ee76d7-d350-04d6-7b36-c96bb60f5b93/mza_51776302837871114.jpg/600x600bb.jpg"},
 {"id": "n47", "name": "قصص الأنبياء", "by": "Podcast Record", "cat": "seerah", "feed": "https://feeds.simplecast.com/_1G3PqYA", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/e0/66/d9/e066d9b1-9e6f-3da7-e59d-23d6bf27149b/mza_16455812716948178790.jpg/600x600bb.jpg"},
 {"id": "n13", "name": "فقه المواقف والأحداث", "by": "الشيخ عطية الباحوث", "cat": "hearts", "feed": "https://anchor.fm/s/f02e01f8/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts126/v4/59/1d/a1/591da139-7b26-6b02-aee0-891e12e3f603/mza_1374520940271658987.jpg/600x600bb.jpg"},
 {"id": "n44", "name": "خطب العقيدة", "by": "الشيخ عبد الرزاق البدر", "cat": "fiqh", "feed": "https://anchor.fm/s/11a6b77ac/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/ea/d9/88/ead98822-f676-971b-de05-168ba92dccb4/mza_5007010046650343168.jpg/600x600bb.jpg"},
 {"id": "n46", "name": "خطب متنوعة", "by": "الشيخ عبد الرزاق البدر", "cat": "hearts", "feed": "https://anchor.fm/s/11a8269e4/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/e4/19/ae/e419aec3-ed16-65d0-efc7-91627430cfdb/mza_3904337762944860810.jpg/600x600bb.jpg"},
 {"id": "1867967776", "name": "شرح تفسير السعدي", "by": "الشيخ عبد الرزاق البدر", "cat": "tafsir", "feed": "https://raw.githubusercontent.com/dev-fos/islampodcast/main/%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B1%D8%B2%D8%A7%D9%82-%D8%A7%D9%84%D8%A8%D8%AF%D8%B1/%D8%A7%D9%84%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D9%88%D8%B9%D9%84%D9%88%D9%85-%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86/%D8%B4%D8%B1%D8%AD-%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D8%B3%D8%B9%D8%AF%D9%8A-(%D8%AA%D9%8A%D8%B3%D9%8A%D8%B1-%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85-%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D9%86-%D9%81%D9%8A-%D8%AA%D9%81%D8%B3%D9%8A%D8%B1-%D9%83%D9%84%D8%A7%D9%85-%D8%A7%D9%84%D9%85%D9%86%D8%A7%D9%86).xml", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/9c/6b/3b/9c6b3b65-80f9-4cae-7aa1-e5affb58260b/mza_9076975070039936992.jpg/600x600bb.jpg"},
 {"id": "1771598261", "name": "المختصر في تفسير القرآن", "by": "دار المختصر", "cat": "tafsir", "feed": "https://anchor.fm/s/fbad4c00/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/d1/50/2f/d1502f86-dbab-5450-d996-2947392950ec/mza_3870062889367589697.jpg/600x600bb.jpg"},
 {"id": "6839160514", "name": "شرح رياض الصالحين", "by": "الشيخ عبد الرزاق البدر", "cat": "hadith", "feed": "https://anchor.fm/s/11a8c38d4/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/65/c0/e8/65c0e80a-703d-b98b-71e0-2f3d8b47736f/mza_8565497115126805249.jpg/600x600bb.jpg"},
 {"id": "6834332015", "name": "شرح رياض الصالحين", "by": "الشيخ ابن عثيمين", "cat": "hadith", "feed": "https://anchor.fm/s/119d82efc/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/f0/3f/64/f03f640f-804f-8936-6af7-95dd9d31b3e6/mza_13764875830268364917.jpg/600x600bb.jpg"},
 {"id": "1853275148", "name": "معاني الأذكار (حصن المسلم)", "by": "الشيخ خالد السبت", "cat": "hadith", "feed": "https://raw.githubusercontent.com/dev-fos/islampodcast/main/%D8%AE%D8%A7%D9%84%D8%AF-%D8%A7%D9%84%D8%B3%D8%A8%D8%AA/%D9%85%D8%B9%D8%A7%D9%86%D9%8A-%D8%A7%D9%84%D8%A3%D8%B0%D9%83%D8%A7%D8%B1-%D8%AD%D8%B5%D9%86-%D8%A7%D9%84%D9%85%D8%B3%D9%84%D9%85.xml", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/a9/36/36/a93636c0-6899-7bbf-748f-b9252b02b3e5/mza_4909734528366660002.jpg/600x600bb.jpg"},
 {"id": "1851835962", "name": "شرح الأدب المفرد", "by": "الشيخ عبد الرزاق البدر", "cat": "hadith", "feed": "https://raw.githubusercontent.com/dev-fos/islampodcast/main/%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B1%D8%B2%D8%A7%D9%82-%D8%A7%D9%84%D8%A8%D8%AF%D8%B1/%D8%A7%D9%84%D8%A3%D8%B0%D9%83%D8%A7%D8%B1-%D9%88-%D8%A7%D9%84%D8%A3%D8%AF%D8%B9%D9%8A%D8%A9/%D8%B4%D8%B1%D8%AD-%D8%A7%D9%84%D8%A3%D8%AF%D8%A8-%D8%A7%D9%84%D9%85%D9%81%D8%B1%D8%AF.xml", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/53/b4/d6/53b4d6a4-be75-c17b-d814-64c88493e3bc/mza_15425422735792100541.jpg/600x600bb.jpg"},
 {"id": "1533430648", "name": "السيرة النبوية العطرة", "by": "الشيخ عثمان الخميس", "cat": "seerah", "feed": "https://anchor.fm/s/390404dc/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts115/v4/47/7a/24/477a24da-bfae-24e2-60e4-0bfee17f3b9d/mza_17723176863712699301.jpeg/600x600bb.jpg"},
 {"id": "1856508722", "name": "مجالس السيرة النبوية", "by": "د. محمد إلهامي", "cat": "seerah", "feed": "https://anchor.fm/s/10c25d534/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/26/60/fd/2660fdae-c1dc-a5c9-100c-b4783def783d/mza_4146197769188984456.jpg/600x600bb.jpg"},
 {"id": "1883916203", "name": "كيف تتعامل مع الله؟", "by": "الشيخ مشاري الخراز", "cat": "hearts", "feed": "https://raw.githubusercontent.com/dev-fos/islampodcast/main/%D9%85%D8%B4%D8%A7%D8%B1%D9%8A-%D8%A7%D9%84%D8%AE%D8%B1%D8%A7%D8%B2/%D9%83%D9%8A%D9%81-%D8%AA%D8%AA%D8%B9%D8%A7%D9%85%D9%84-%D9%85%D8%B9-%D8%A7%D9%84%D9%84%D9%87%D8%9F-%D8%A7%D9%84%D8%AC%D8%B2%D8%A1-%D8%A7%D9%84%D8%A3%D9%88%D9%84.xml", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/c4/df/4f/c4df4ffa-4f12-712f-3822-caa5001e4246/mza_16236137783043572220.jpg/600x600bb.jpg"},
 {"id": "1864212476", "name": "أعمال القلوب", "by": "الشيخ خالد السبت", "cat": "hearts", "feed": "https://raw.githubusercontent.com/dev-fos/islampodcast/main/%D8%AE%D8%A7%D9%84%D8%AF-%D8%A7%D9%84%D8%B3%D8%A8%D8%AA/%D8%A3%D8%B9%D9%85%D8%A7%D9%84-%D8%A7%D9%84%D9%82%D9%84%D9%88%D8%A8.xml", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/31/5c/f7/315cf719-1194-63b0-3982-956117d1a88e/mza_4063019967845265504.jpg/600x600bb.jpg"},
 {"id": "1896804774", "name": "هدى للناس", "by": "د. أحمد عبد المنعم", "cat": "hearts", "feed": "https://raw.githubusercontent.com/dev-fos/islampodcast/main/%D8%A3%D8%AD%D9%85%D8%AF-%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D9%85%D9%86%D8%B9%D9%85/%D9%87%D8%AF%D9%89-%D9%84%D9%84%D9%86%D8%A7%D8%B3.xml", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/92/e5/cb/92e5cb8c-3db9-db8d-0b41-88f7ce814a41/mza_12909548580596522589.jpg/600x600bb.jpg"},
 {"id": "1646208872", "name": "دروس الشيخ ابن عثيمين", "by": "الشيخ ابن عثيمين", "cat": "fiqh", "feed": "https://anchor.fm/s/b9c61330/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts112/v4/ce/f0/5d/cef05de6-e703-4469-46ff-d56b0e31851c/mza_8259306462561035665.jpg/600x600bb.jpg"},
 {"id": "1895221018", "name": "مجلس الشيخ ابن باز", "by": "الإصلاح ما استطعت", "cat": "fiqh", "feed": "https://anchor.fm/s/111ccf288/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/a0/b1/c4/a0b1c4bb-7a74-6253-cf17-7096e295b478/mza_15609412629723378737.jpg/600x600bb.jpg"},
 {"id": "1677037507", "name": "دروس الشيخ عثمان الخميس", "by": "The Quran Station", "cat": "fiqh", "feed": "https://anchor.fm/s/db78a77c/podcast/rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts116/v4/b5/38/87/b53887de-68a9-074a-7d01-ee652ac0d3d4/mza_9552157872150893873.jpg/600x600bb.jpg"},
 {"id": "1865815013", "name": "شرح كتاب التوحيد", "by": "الشيخ عبد الرزاق البدر", "cat": "fiqh", "feed": "https://raw.githubusercontent.com/dev-fos/islampodcast/main/%D8%B9%D8%A8%D8%AF%D8%A7%D9%84%D8%B1%D8%B2%D8%A7%D9%82-%D8%A7%D9%84%D8%A8%D8%AF%D8%B1/%D8%A7%D9%84%D8%B9%D9%82%D9%8A%D8%AF%D8%A9/%D8%B4%D8%B1%D8%AD-%D9%83%D8%AA%D8%A7%D8%A8-%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF-%D9%81%D9%8A-%D8%A7%D9%84%D9%85%D8%AF%D9%8A%D9%86%D8%A9(%D8%B9%D8%A7%D9%851433-1435%D9%87%D9%80).xml", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/83/1d/2c/831d2c2c-ae97-22f8-0493-14a3a1ee2c9c/mza_2961947040703641254.jpg/600x600bb.jpg"},
 {"id": "1211894042", "name": "Yaqeen Podcast", "by": "Yaqeen Institute", "cat": "en", "feed": "https://rss.buzzsprout.com/1014445.rss", "art": "https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/e6/e1/f6/e6e1f60f-84b8-769a-6732-57c6f5e4b4db/mza_11724770298442534277.jpg/600x600bb.jpg"},
];

const secure = u=>String(u || '').trim().replace(/^http:\/\//i, 'https://');
const isHttps = u=>/^https:\/\/[^\s]+\.[^\s]+/i.test(u);
const subs = ()=>M.store.get('podSubs', []);
const follows = s=>subs().some(x=>x.feed === s.feed);
function toggleFollow(s){ M.store.set('podSubs', follows(s) ? subs().filter(x=>x.feed !== s.feed) : [s].concat(subs())); M.haptic(10); }
const position = url=>M.store.get('podPos', {})[url] || 0;
function setPosition(url, v){ const o = M.store.get('podPos', {}); if(v) o[url] = Math.round(v); else delete o[url]; M.store.set('podPos', o); }
const done = url=>!!M.store.get('podDone', {})[url];
function finish(url){ const o = M.store.get('podDone', {}); o[url] = 1; M.store.set('podDone', o); setPosition(url, 0); }
const recent = ()=>M.store.get('podRecent', []);
const heard = e=>M.store.set('podRecent', [e].concat(recent().filter(x=>x.url !== e.url)).slice(0, 20));

/* ---------- the player ---------- */
const SPEEDS = [.75, 1, 1.25, 1.5, 1.75, 2];
const P = M.pod = {el:null, cur:null, list:[], saved:0};
const speed = ()=>Math.min(2, Math.max(.5, M.store.get('podSpeed', 1) || 1));
const speedText = ()=>M.n(String(speed())) + '×';
P.speedText = speedText;
P.nextSpeed = function(){ M.store.set('podSpeed', SPEEDS[(Math.max(0, SPEEDS.indexOf(speed())) + 1) % SPEEDS.length]); if(P.el) P.el.playbackRate = speed(); M.haptic(6); changed(); };
P.skip = function(sec){ const a = P.el; if(!a || !P.cur) return; const d = isFinite(a.duration) ? a.duration : 0; a.currentTime = Math.max(0, d ? Math.min(d - 1, a.currentTime + sec) : a.currentTime + sec); };
function changed(){ M.emit('pod'); }
function element(){
  if(P.el) return P.el;
  const a = P.el = new Audio(); a.preload = 'metadata';
  a.addEventListener('loadedmetadata', ()=>{ const at = position(P.cur && P.cur.url); if(at > 5 && at < a.duration - 5) a.currentTime = at; a.playbackRate = speed(); });
  a.addEventListener('timeupdate', ()=>{ if(P.cur && a.currentTime > 5 && Math.abs(a.currentTime - P.saved) >= 5){ P.saved = a.currentTime; setPosition(P.cur.url, a.currentTime); } });
  a.addEventListener('ended', ()=>{
    const e = P.cur; if(!e) return; finish(e.url);
    const i = P.list.findIndex(x=>x.url === e.url);
    if(i >= 0 && i + 1 < P.list.length) P.play(P.list[i + 1], P.list); else P.stop();
  });
  a.addEventListener('error', ()=>{ if(!P.cur) return; M.toast('تعذّر تشغيل الحلقة'); P.stop(); });
  ['play', 'pause'].forEach(x=>a.addEventListener(x, changed));
  return a;
}
/* the same episode again pauses or goes on; `list` is the one it came from, in the order shown */
P.play = function(e, list){
  const a = element();
  if(P.cur && P.cur.url === e.url){ if(a.paused) a.play().catch(()=>{}); else a.pause(); return; }
  if(M.radio && M.radio.cur) M.radioStop();
  if(M.player && M.player.stop) M.player.stop();
  P.cur = e; P.list = list || []; P.saved = position(e.url);
  a.src = e.url; a.playbackRate = speed(); a.play().catch(()=>{});
  heard(e);
  if('mediaSession' in navigator){ try{
    navigator.mediaSession.metadata = new MediaMetadata({title:e.title, artist:e.show});
    navigator.mediaSession.setActionHandler('seekbackward', ()=>P.skip(-15));
    navigator.mediaSession.setActionHandler('seekforward', ()=>P.skip(30));
  }catch(err){} }
  changed();
};
P.toggle = function(){ const a = P.el; if(!a || !P.cur) return; if(a.paused) a.play().catch(()=>{}); else a.pause(); };
P.stop = function(){ P.cur = null; if(P.el){ P.el.pause(); P.el.removeAttribute('src'); P.el.load(); } changed(); };
/* one voice at a time */
M.on('radio', ()=>{ if(M.radio && M.radio.cur && P.cur) P.stop(); });
M.on('player', ()=>{ if(M.player && M.player.playing && P.cur) P.stop(); });

/* ---------- the feeds and the directory ---------- */
const mem = {};
async function get(url){
  const ctl = new AbortController(), t = setTimeout(()=>ctl.abort(), 25000);
  try{ const r = await fetch(url, {signal:ctl.signal}); return r.ok ? await r.text() : null; }
  catch(e){ return null; }
  finally{ clearTimeout(t); }
}
const child = (el, name)=>{ for(const c of el.children) if(c.nodeName === name) return c.textContent.trim(); return ''; };
const seconds = s=>String(s || '').split(':').reduce((a, p)=>a * 60 + (parseInt(p, 10) || 0), 0);
function parse(xml, show){
  const doc = new DOMParser().parseFromString(xml, 'text/xml'), out = [];
  for(const item of doc.getElementsByTagName('item')){
    const enc = item.getElementsByTagName('enclosure')[0]; if(!enc) continue;
    const url = secure(enc.getAttribute('url')), type = enc.getAttribute('type') || '';
    if(!isHttps(url) || /^(video|image)/.test(type)) continue;
    out.push({url, title:child(item, 'title') || show.name, show:show.name, date:Date.parse(child(item, 'pubDate')) || 0,
      seconds:seconds(child(item, 'itunes:duration')), number:parseInt(child(item, 'itunes:episode'), 10) || 0});
  }
  return {doc, list:out};
}
/* the copy read in the last six hours, else the web, else the older copy */
async function load(show, force){
  const c = mem[show.feed];
  if(c && !force && Date.now() - c.at < 6 * 3600e3) return c.list;
  const xml = await get(secure(show.feed)), list = xml ? parse(xml, show).list : [];
  if(list.length){ mem[show.feed] = {at:Date.now(), list}; return list; }
  return c ? c.list : null;
}
/* a feed the user pasted, if it holds sound files */
async function readLink(address){
  const feed = secure(address); if(!isHttps(feed)) return null;
  const xml = await get(feed); if(!xml) return null;
  const host = feed.split('/')[2], {doc, list} = parse(xml, {name:host});
  if(!list.length) return null;
  const channel = doc.getElementsByTagName('channel')[0];
  const image = doc.getElementsByTagName('itunes:image')[0];
  return {id:feed, name:(channel && child(channel, 'title')) || host, by:host, cat:'', feed, art:secure(image && image.getAttribute('href'))};
}
/* Apple's directory, its «Islam» category (1440) only */
async function search(words){
  const text = await get('https://itunes.apple.com/search?media=podcast&limit=100&country=sa&term=' + encodeURIComponent(words));
  if(text == null) return null;
  try{ return JSON.parse(text).results.filter(x=>x.feedUrl && (x.genreIds || []).includes('1440'))
    .map(x=>({id:String(x.collectionId), name:x.collectionName, by:x.artistName, cat:'', feed:x.feedUrl, art:x.artworkUrl600})); }
  catch(e){ return null; }
}

/* ---------- the pages ---------- */
const art = (url, size)=>{
  const box = h('span.lead', {style:{width:size + 'px', height:size + 'px', overflow:'hidden', flex:'none'}, html:M.icon('mic')});
  // the drawing stays until the picture has come
  if(isHttps(url)){ const img = new Image(); img.alt = ''; img.style.cssText = 'width:100%;height:100%;object-fit:cover'; img.onload = ()=>box.replaceChildren(img); img.src = url; }
  return box;
};
const showRow = s=>h('button.item', {onclick:()=>openShow(s)}, art(s.art, 52), h('div.grow', h('div.t', s.name), h('div.s', s.by)), h('div.trail', M.ic('fwd')));
const length = sec=>{ const m = Math.max(1, Math.round(sec / 60)); return m < 60 ? M.n(m) + ' د' : M.n(Math.floor(m / 60)) + ' س' + (m % 60 ? ' ' + M.n(m % 60) + ' د' : ''); };
function episodeRow(e, list, named){
  const current = P.cur && P.cur.url === e.url, playing = current && P.el && !P.el.paused, at = position(e.url);
  const details = [named ? e.show : null, e.date ? new Date(e.date).toLocaleDateString(M.lang && M.lang !== 'ar' ? M.lang : 'ar-u-ca-gregory') : null, e.seconds ? length(e.seconds) : null].filter(Boolean).join(' • ');
  return h('div.card.pad', h('div.row-flex.gap-s',
    h('div.grow', h('div', {style:'font-weight:' + (current ? 700 : 600)}, e.title), details ? h('div.muted.small', details) : null,
      at > 5 && e.seconds ? h('div', {style:'max-width:160px;height:4px;border-radius:9px;margin-top:5px;background:rgba(128,128,128,.25)'}, h('div', {style:'height:4px;border-radius:9px;background:var(--p);width:' + Math.min(100, at / e.seconds * 100) + '%'}))
        : done(e.url) ? h('div.muted.small', 'استمعت إليها ✓') : null),
    h('button.icon-btn', {'aria-label':playing ? 'إيقاف مؤقت' : 'تشغيل', onclick:()=>{ P.play(e, list); M.haptic(8); }}, M.ic(playing ? 'pause' : 'play'))));
}
const empty = t=>h('div.muted', {style:'text-align:center;padding:28px 12px'}, t);
const head = t=>h('div', {style:'font-weight:700;margin:14px 4px 6px'}, t);
const stack = ()=>h('div', {style:'display:flex;flex-direction:column;gap:8px'});

/* redraw while the page is open; stops listening once it is closed */
function live(view, draw){
  const off = M.on('pod', ()=>{ if(!view.el.isConnected) off(); else draw(); });
}

M.openPodcasts = function(){
  let tab = 'discover', cat = '', query = '', found = [], searching = false, failed = false, timer = null, asked = 0;
  M.openView({title:'البودكاست', id:'podcasts', build:(b, view)=>{
    const body = stack(), out = stack();
    const field = h('input.field', {type:'search', placeholder:'ابحث عن بودكاست أو شيخ…'});
    field.addEventListener('input', ()=>{
      query = field.value.trim(); found = []; failed = false; searching = false; clearTimeout(timer); const my = ++asked;
      if(query.length >= 2) timer = setTimeout(async ()=>{ searching = true; paint(); const r = await search(query); if(my !== asked) return; searching = false; failed = !r; found = r || []; paint(); }, 600);
      paint();
    });
    function paint(){
      out.replaceChildren();
      if(tab === 'mine'){
        const list = subs();
        if(!list.length) out.append(empty('لا تتابع شيئًا بعد. افتح أي بودكاست واضغط «متابعة».'));
        list.forEach(s=>out.append(showRow(s)));
        return;
      }
      if(query.length >= 2){
        const q = query.toLowerCase(), near = FEATURED.filter(s=>(s.name + ' ' + s.by).toLowerCase().includes(q));
        near.forEach(s=>out.append(showRow(s)));
        if(searching) out.append(empty('جارٍ البحث…'));
        if(failed) out.append(empty('تعذّر البحث، تأكد من اتصالك بالإنترنت'));
        const more = found.filter(x=>!near.some(s=>s.id === x.id));
        if(more.length) out.append(head('من دليل Apple'), h('div.muted.small', 'نتائج من تصنيف «الإسلام» في دليل البودكاست، لم نراجع محتواها.'), ...more.map(showRow));
        if(!searching && !failed && !more.length && !near.length) out.append(empty('لا توجد نتائج'));
        return;
      }
      const going = recent().filter(e=>!done(e.url)).slice(0, 3);
      if(going.length) out.append(head('تابع الاستماع'), ...going.map(e=>episodeRow(e, [], true)));
      out.append(M.chips(CATS, cat, v=>{ cat = v; paint(); }));
      FEATURED.filter(s=>!cat || s.cat === cat).forEach(s=>out.append(showRow(s)));
      out.append(h('button.btn.tonal', {onclick:async ()=>{
        const text = await M.prompt('إضافة بودكاست برابط', '', 'https://…'); if(!text) return;
        M.toast('جارٍ قراءة الرابط…');
        const s = await readLink(String(text).trim());
        if(!s) return M.toast('الرابط ليس بودكاست صوتيًا يمكن قراءته');
        if(!follows(s)) toggleFollow(s);
        tab = 'mine'; M.toast('أُضيف إلى متابَعاتك'); frame();
      }}, M.ic('plus'), 'إضافة بودكاست برابط RSS'));
    }
    function frame(){
      body.replaceChildren(M.seg([['discover', 'اكتشف'], ['mine', 'متابَعاتي']], tab, v=>{ tab = v; frame(); }));
      if(tab === 'discover') body.append(field);
      out.classList.add('pod-out'); body.append(out); paint();
    }
    frame(); b.append(body);
    live(view, paint);
  }});
};

function openShow(show){
  let episodes = [], loading = true, order = 'new', query = '', count = 40;
  M.openView({title:show.name, id:'pod-show', build:(b, view)=>{
    const top = stack(), tools = stack(), out = stack(); out.classList.add('pod-out');
    const field = h('input.field', {type:'search', placeholder:'ابحث في الحلقات…'});
    field.addEventListener('input', ()=>{ query = field.value.trim().toLowerCase(); count = 40; paint(); });
    function header(){
      const on = follows(show);
      top.replaceChildren(h('div.card.pad',
        h('div.row-flex.gap-s', art(show.art, 80), h('div.grow', h('div', {style:'font-weight:700'}, show.name), h('div.muted.small', show.by), episodes.length ? h('div.muted.small', 'عدد الحلقات: ' + M.n(episodes.length)) : null)),
        h('div.row-flex.gap-s', {style:'margin-top:10px'},
          h('button.btn.small' + (on ? '.tonal' : ''), {onclick:()=>{ toggleFollow(show); header(); }}, M.ic(on ? 'check' : 'plus'), on ? 'تتابعه' : 'متابعة'),
          h('button.btn.small.ghost', {onclick:()=>{ P.nextSpeed(); header(); }}, 'السرعة ' + speedText()))));
    }
    function shown(){
      const list = order === 'old' ? episodes.slice().reverse().sort((a, c)=>a.number !== c.number && a.number && c.number ? a.number - c.number : a.date - c.date) : episodes.slice().sort((a, c)=>c.date - a.date);
      return query ? list.filter(e=>e.title.toLowerCase().includes(query)) : list;
    }
    function paint(){
      out.replaceChildren();
      if(loading){ out.append(empty('جارٍ تحميل الحلقات…')); return; }
      if(!episodes.length){
        out.append(empty('تعذّر تحميل الحلقات: تأكد من الإنترنت. وقد لا يسمح ناشر هذا البودكاست بقراءته من المتصفح.'), h('button.btn.tonal', {onclick:()=>fetchNow(true)}, 'إعادة المحاولة'));
        return;
      }
      const list = shown();
      list.slice(0, count).forEach(e=>out.append(episodeRow(e, list)));
      if(list.length > count) out.append(h('button.btn.tonal', {onclick:()=>{ count += 40; paint(); }}, 'عرض المزيد'));
      if(!list.length) out.append(empty('لا توجد نتائج'));
    }
    function controls(){
      tools.replaceChildren();
      if(!episodes.length) return;
      tools.append(M.seg([['new', 'الأحدث'], ['old', 'من البداية']], order, v=>{ order = v; paint(); }));
      if(episodes.length > 15) tools.append(field);
    }
    async function fetchNow(force){
      loading = !episodes.length; paint();
      const got = await load(show, force);
      if(got) episodes = got;
      loading = false; header(); controls(); paint();
    }
    const all = stack(); all.append(top, tools, out); b.append(all);
    header(); fetchNow(false);
    live(view, paint);
  }});
}

if(M.addSection) M.addSection({id:'podcasts', title:'البودكاست', icon:'mic', group:'الصوتيات والبث', fn:()=>M.openPodcasts()});
})();
