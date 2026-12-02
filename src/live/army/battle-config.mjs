import ArenaWeaponBalance from '../combat/weapon-balance.js'; // KTK_MODULE_ONLY
 // The same immutable weapon damage table powers the actual player and AI.
 const WeaponBalance=typeof ArenaWeaponBalance!=='undefined'?ArenaWeaponBalance:
  (typeof require==='function'?require('../combat/weapon-balance.js'):null);
 if(!WeaponBalance)throw Error('Missing ArenaWeaponBalance before ArenaArmyBattle');
 const TYPES=Object.freeze({
  musket:Object.freeze({name:'Tüfekçi',count:10,range:100,speed:5.8,damage:90,hp:100,cooldown:15,formation:'line'}),
  pike:Object.freeze({name:'Mızrakçı',count:25,range:5.4,speed:10.7,damage:19,hp:110,cooldown:1.9,formation:'square'}),
  bow:Object.freeze({name:'Okçu',count:15,range:90,speed:7.8,damage:24,hp:80,cooldown:4,formation:'loose'}),
  sword:Object.freeze({name:'Kılıçlı',count:20,range:3.6,speed:11.5,damage:17,hp:125,cooldown:1.4,formation:'wedge'})
 });
 const TYPE_ORDER=Object.freeze(['musket','pike','bow','sword']);
 const FORMATIONS=Object.freeze({
  line:Object.freeze({name:'Saf düzeni',spacing:3.5}),
  column:Object.freeze({name:'Yürüyüş kolu',spacing:3.4}),
  square:Object.freeze({name:'Kare savunma',spacing:3.2}),
  wedge:Object.freeze({name:'Kama hücumu',spacing:3.5}),
  loose:Object.freeze({name:'Dağınık düzen',spacing:5.4}),
  shield:Object.freeze({name:'Kalkan duvarı',spacing:2.35})
 });
 const ORDERS=Object.freeze({
  follow:'BENİ TAKİP ET',hold:'MEVZİ TUT',advance:'İLERLE',charge:'HÜCUM',
  retreat:'GERİ ÇEKİL',flank:'KANATTAN SALDIR',position:'SEÇİLEN NOKTAYA GİT',skirmish:'TACİZ ET'
 });
 const FIRE_MODES=Object.freeze({free:'SERBEST ATIŞ',volley:'TOPLU ATEŞ',hold:'ATEŞİ KES'});
 // G4.4: Combat layouts are temporary overlays, not player-issued orders.
 const COMBAT_POSTURES=Object.freeze({
  standard:Object.freeze({name:'Normal düzen',form:null,spacing:1,depth:1,frontage:null}),
  assault:Object.freeze({name:'Sıkı hücum',form:'wedge',spacing:.79,depth:.88,frontage:null}),
  brace:Object.freeze({name:'Mızrak savunma hattı',form:'shield',spacing:.82,depth:.88,frontage:10}),
  fireline:Object.freeze({name:'Korunan ateş safı',form:'line',spacing:1.02,depth:.82,frontage:12}),
  scatter:Object.freeze({name:'Yakın tehditten açıl',form:'loose',spacing:.96,depth:1.06,frontage:6}),
  reform:Object.freeze({name:'Saf aralarını kapat',form:null,spacing:.78,depth:.83,frontage:null})
 });
 const DEPLOYMENTS=Object.freeze(['blue','red'].flatMap(team=>TYPE_ORDER.map((type,index)=>({
  type,team,x:team==='blue'?-165:165,
  z:[-60,-20,21,61][index],
  name:(team==='blue'?'Mavi ':'Kırmızı ')+TYPES[type].name+' Bölüğü'
 }))));
 const BOUNDS=785; // The whole grassy meadow is 1697 x 1697; teams fight in the center.
 const ARROW_SPEED=70,ARROW_GRAVITY=22,MAX_ARROWS=96,ARROW_LIFETIME=3.3;
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 // Seeded per-unit traits stay stable on replay; no per-frame random teleporting.
 function seeded(seed,id,salt){let v=(Math.imul(id+1,2246822519)^Math.imul(seed+1,3266489917)^salt)>>>0;
  v^=v>>>16;v=Math.imul(v,0x7feb352d);v^=v>>>15;v=Math.imul(v,0x846ca68b);v^=v>>>16;
  return (v>>>0)/4294967296;}

 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const isRanged=type=>type==='musket'||type==='bow';
 // BUG01–02: world-space body bases; ground actors retain exact old geometry.
 const bodyFeetY=u=>Number.isFinite(u?.siegeY)?u.siegeY:(Number.isFinite(u?.y)?u.y:0);
 // BUG03: physical melee reach only; no target or decision policy changes.
 function meleeElevationReach(a,b,range){
  const dy=bodyFeetY(b)-bodyFeetY(a);
  return Math.abs(dy)<=1.35&&Math.hypot(a.x-b.x,a.z-b.z,dy)<=range;
 }
 const frontDir=team=>team==='blue'?1:-1;
 // Perception radii used by 7 AI captains and 140 soldiers. Avoid relying on
 // per-frame randomness: a commander has a persistent personality.
 const CLOSE_THREAT=64;
export { WeaponBalance, TYPES, TYPE_ORDER, FORMATIONS, ORDERS, FIRE_MODES, COMBAT_POSTURES, DEPLOYMENTS, BOUNDS, ARROW_SPEED, ARROW_GRAVITY, MAX_ARROWS, ARROW_LIFETIME, clamp, seeded, dist, isRanged, bodyFeetY, meleeElevationReach, frontDir, CLOSE_THREAT }; // KTK_MODULE_ONLY
