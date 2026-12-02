const KTKNativeUiV24=(()=>{
 'use strict';
 const STYLE_ID='ktk-native-ui-v24-styles';
 const CSS="\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24{\n --v24-canvas:#09141d;--v24-iron:#1e3037;--v24-gilt:#e3bf84;\n --v24-text:#f6e9d0;--v24-caption:#c7cabd;--v24-edge:rgba(211,179,127,.48);\n --v24-soft-shadow:0 10px 26px rgba(0,0,0,.37),inset 0 1px rgba(255,237,196,.07)\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #hud .hud-box{\n border:1px solid rgba(217,190,141,.52)!important;\n border-top:2px solid #dbb578!important;\n background:linear-gradient(151deg,rgba(42,56,55,.95),rgba(9,24,32,.96))!important;\n box-shadow:0 8px 24px rgba(0,0,0,.35),inset 0 1px rgba(255,241,213,.07)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #hud :is(#hud-ammo,#hud-timer){\n font-variant-numeric:tabular-nums;color:#f8ebd5!important;\n text-shadow:0 2px 6px rgba(0,0,0,.6)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #meadow-army-hud,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel{\n border:1px solid rgba(220,185,122,.56)!important;\n border-top:3px solid #e3bc7c!important;\n border-radius:9px!important;\n background:linear-gradient(149deg,rgba(45,57,54,.965),rgba(10,25,33,.97))!important;\n box-shadow:0 11px 31px rgba(0,0,0,.46),inset 0 1px rgba(246,220,171,.06)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #meadow-army-hud .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel button{\n border:1px solid rgba(210,180,131,.57)!important;\n border-radius:6px!important;\n color:#f5e9d6!important;\n background:linear-gradient(155deg,#344b4f,#1c333c)!important;\n box-shadow:inset 0 1px rgba(248,229,187,.08)!important;\n font-variant-numeric:tabular-nums;\n transition:border-color .15s ease,background .15s ease!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #meadow-army-hud .army-commands button:is(.selected,[aria-selected=\"true\"],[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay .army-commands button:is(.selected,[aria-selected=\"true\"],[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel button:is(.selected,[aria-selected=\"true\"],[aria-pressed=\"true\"]){\n background:linear-gradient(152deg,#866a47,#4b4e42)!important;\n border-color:#f3d69e!important;color:#fff1d7!important;\n box-shadow:inset 0 0 0 1px rgba(255,236,193,.18),0 2px 8px rgba(0,0,0,.23)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #native-siege-panel button:disabled{\n opacity:.46!important;filter:grayscale(.58)!important;cursor:not-allowed!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay>div{\n border:1px solid rgba(224,192,136,.73)!important;border-top:4px solid #e8c58e!important;\n border-radius:11px!important;box-shadow:0 26px 73px rgba(0,0,0,.63)!important;\n background:linear-gradient(151deg,#394845,#20343b 55%,#0d1b27)!important;\n max-height:calc(100dvh - 22px)!important;overflow-y:auto\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay #army-tactical-canvas{\n border:2px solid rgba(220,186,129,.79)!important;\n box-shadow:0 7px 22px rgba(0,0,0,.35),0 0 0 4px rgba(224,192,135,.055)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay .army-map-control{\n background:linear-gradient(155deg,#405457,#263b43)!important;\n border:1px solid rgba(219,188,139,.64)!important;\n color:#f4ead8!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-live-scoreboard .match-live-panel,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay>section{\n background:linear-gradient(149deg,rgba(53,64,60,.98),rgba(14,30,40,.985) 63%,rgba(9,21,31,.99))!important;\n border:1px solid rgba(219,186,131,.65)!important;\n border-top:4px solid #e4bf8b!important;border-radius:10px!important;\n box-shadow:0 21px 65px rgba(0,0,0,.57)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay #match-results-table>div:nth-child(odd){\n background:rgba(28,46,51,.79)!important;border-left:3px solid rgba(226,186,122,.57)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay #match-results-table>div:nth-child(even){\n background:rgba(41,56,55,.82)!important;border-left:3px solid rgba(206,168,110,.34)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 :is(#army-tactical-overlay,#meadow-army-hud,#native-siege-panel,#match-results-overlay) button:focus-visible{\n outline:3px solid #ffe2a6!important;outline-offset:2px!important;\n box-shadow:0 0 0 6px rgba(228,183,111,.14)!important\n}\n@media(max-width:640px){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #army-tactical-overlay>div{max-height:calc(100dvh - 14px)!important;max-width:calc(100vw - 12px)!important}\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #match-results-overlay>section{max-width:calc(100vw - 14px)!important}\n}\n@media(prefers-contrast:more){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 #hud .hud-box{border-color:#f6d69c!important}\n}\n@media(prefers-reduced-motion:reduce){\n body.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24 :is(#meadow-army-hud,#native-siege-panel) button{transition:none!important}\n}";
 function install(doc){
  if(!doc?.body||!doc.head)throw Error('V24 requires native game document');
  if(doc.getElementById(STYLE_ID))return false;
  for(const prev of ['ktk-ui-v21','ktk-ui-v22','ktk-ui-v23'])if(!doc.body.classList.contains(prev))throw Error('V24 requires approved UI '+prev);
  for(const id of ['hud','meadow-army-hud','native-siege-panel','army-tactical-overlay','match-results-overlay'])if(!doc.getElementById(id))throw Error('V24 original UI missing: '+id);
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;doc.head.appendChild(style);
  doc.body.classList.add('ktk-ui-v24');return true;
 }
 function status(doc){
  const get=id=>doc?.getElementById(id);
  return {installed:!!get(STYLE_ID)&&!!doc?.body?.classList?.contains('ktk-ui-v24'),
   originalSiegeOrders:get('native-siege-panel')?.querySelectorAll('button').length||0,
   originalCanvas:!!get('game-canvas'),
   v23Retained:!!doc?.body?.classList?.contains('ktk-ui-v23'),
   cosmeticOnly:true,noGameplayHooks:true};
 }
 return Object.freeze({install,status});
})();

/**
 * AK-SIEGE-25 — TRUE TWO-SIDED SIEGE. This augments the SAME original 3-map FPS.
 *
 * The old inner keep, physical gate, ram, catapult, tower, F6–F10 commands,
 * original 140 G5.4 soldiers and their AI remain the authorities.
 * The siege-only castle grows to an outer enceinte 224 × 228.5 (4.23x the
 * original 110 × 110 castle floor). The playable field grows from the original
 * 220 × 220 siege navigation region to 624 × 624 (8.04x area).
 *
 * Outer walls, north-bailey postern, barracks are REAL collidable world cover;
 * vegetation, crenellations, flags and dirt details are cosmetic.
 * The separate FFA castle and the Meadow are never resized.
 */
