const KTKNativeUiV22=(()=>{
 'use strict';
 const STYLE_ID='ktk-native-ui-v22-styles';
 const CSS="\nbody.ktk-ui-v21.ktk-ui-v22{\n --ktk-v22-ink:#0a111a;--ktk-v22-stone:#18262d;--ktk-v22-brass:#d1aa6e;\n --ktk-v22-parchment:#f2e7d3;--ktk-v22-subtle:#b5c4c0;\n --ktk-v22-edge:rgba(206,170,115,.56);\n --ktk-v22-inset:inset 0 1px 0 rgba(255,239,192,.09);\n --ktk-v22-shadow:0 12px 32px rgba(0,4,12,.50),var(--ktk-v22-inset)\n}\nbody.ktk-ui-v21.ktk-ui-v22 #hud .hud-box{\n border-color:rgba(201,169,117,.62)!important;\n background:linear-gradient(155deg,rgba(34,46,48,.96),rgba(10,19,27,.95))!important;\n box-shadow:var(--ktk-v22-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #hud :is(#hud-timer,#hud-ammo){font-variant-numeric:tabular-nums;font-feature-settings:\"tnum\" 1}\nbody.ktk-ui-v21.ktk-ui-v22 #hud #hud-timer{color:#f2d398!important;text-shadow:0 1px 4px #070b0f!important}\nbody.ktk-ui-v21.ktk-ui-v22 #hud #hud-ammo{color:#fff0d2!important;text-shadow:0 1px 4px #070b0f!important}\nbody.ktk-ui-v21.ktk-ui-v22 #hud #hud-status-badge{\n border:1px solid rgba(221,184,116,.57)!important;border-radius:6px!important;\n box-shadow:inset 0 1px rgba(255,255,255,.07)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #meadow-army-hud,\nbody.ktk-ui-v21.ktk-ui-v22 #native-siege-panel{\n border-top-color:#e0bc82!important;\n background:linear-gradient(140deg,rgba(40,49,47,.96),rgba(10,23,30,.97))!important;\n box-shadow:var(--ktk-v22-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #meadow-army-hud .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22 #army-tactical-overlay .army-commands button{\n border-radius:7px!important;min-height:28px;\n box-shadow:inset 0 1px rgba(255,255,255,.045)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #meadow-army-hud .army-commands button:is(.selected,[aria-pressed=\"true\"]),\nbody.ktk-ui-v21.ktk-ui-v22 #army-tactical-overlay .army-commands button:is(.selected,[aria-pressed=\"true\"]){\n border-color:#f0d09a!important;color:#fff2ce!important;\n box-shadow:inset 0 0 0 1px rgba(255,236,190,.25)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #native-siege-panel button{\n box-shadow:inset 0 1px 0 rgba(255,238,192,.06)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #native-siege-panel button:disabled{\n opacity:.53!important;filter:grayscale(.45)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #army-tactical-overlay>div,\nbody.ktk-ui-v21.ktk-ui-v22 #match-results-overlay>section{\n border-top-color:#e5be83!important;box-shadow:0 24px 60px rgba(0,0,0,.6)!important;\n background:linear-gradient(155deg,#35413f,#15252e 62%,#0d1823)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #match-results-overlay #match-results-table>div{\n background:rgba(25,39,45,.82)!important;\n border-left:3px solid rgba(209,168,104,.45)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 #match-live-scoreboard .match-live-panel{\n background:linear-gradient(155deg,rgba(37,48,49,.98),rgba(9,19,27,.98))!important;\n box-shadow:var(--ktk-v22-shadow)!important\n}\nbody.ktk-ui-v21.ktk-ui-v22 :is(#meadow-army-hud,#native-siege-panel,#army-tactical-overlay) button:focus-visible{\n outline:3px solid #f6dca4!important;outline-offset:2px!important\n}\n@media(max-width:640px){\n body.ktk-ui-v21.ktk-ui-v22 #native-siege-panel{max-height:45dvh;overflow-y:auto}\n}";
 function install(doc){
  if(!doc||!doc.body||!doc.head)throw Error('V22 requires original game document');
  if(doc.getElementById(STYLE_ID))return false;
  if(!doc.body.classList.contains('ktk-ui-v21'))throw Error('V22 requires original V21 UI');
  for(const id of ['hud','meadow-army-hud','native-siege-panel','match-results-overlay','army-tactical-overlay'])
   if(!doc.getElementById(id))throw Error('V22 original UI missing: '+id);
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;
  doc.head.appendChild(style);doc.body.classList.add('ktk-ui-v22');
  return true;
 }
 function status(doc){
  const find=id=>doc?.getElementById(id);
  return {installed:!!find(STYLE_ID)&&!!doc?.body?.classList?.contains('ktk-ui-v22'),
    siegeOrders:find('native-siege-panel')?.querySelectorAll('button').length||0,
    v21Retained:!!doc?.body?.classList?.contains('ktk-ui-v21'),
    sameNativeCanvas:!!find('game-canvas'),
    renderOnly:true,noNewControls:true,noGameStateMutation:true};
 }
 return Object.freeze({install,status});
})();

/** KTK V23 - decorative command heraldry, keeps original gameplay and events. */
