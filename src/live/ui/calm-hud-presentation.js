const KTKCalmUIV25=(()=>{
 'use strict';
 const STYLE_ID='ktk-ui-calm-v25-styles';
 const CSS="\nbody.ktk-calm-ui {\n --calm-bg:#182229; --calm-panel:#1d2b31; --calm-panel-soft:#24343a;\n --calm-edge:#46575b; --calm-edge-active:#94ad9f;\n --calm-text:#e6eae6; --calm-muted:#b3c0bf; --calm-accent:#9cb9aa;\n --calm-warning:#c6a486; --calm-danger:#cd9b99;\n font-family:system-ui,-apple-system,\"Segoe UI\",sans-serif;\n}\n\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #hud .hud-box {\n background:rgba(23,35,41,.84)!important;background-image:none!important;\n border:1px solid rgba(103,125,124,.55)!important;border-radius:7px!important;\n box-shadow:0 3px 11px rgba(0,0,0,.18)!important;backdrop-filter:blur(4px)!important;\n}\nbody.ktk-calm-ui #hud {font-family:system-ui,sans-serif!important}\nbody.ktk-calm-ui #hud :is(#hud-timer,#hud-ammo){font-variant-numeric:tabular-nums!important;text-shadow:none!important;color:#e8ece7!important}\nbody.ktk-calm-ui #hud #hud-timer{font-size:20px!important;font-weight:760!important}\nbody.ktk-calm-ui #hud #radar-canvas{width:76px!important;height:76px!important;border:1px solid #536766!important;box-shadow:none!important}\nbody.ktk-calm-ui #hud #hud-hp-bar{background:#86b49b!important;box-shadow:none!important;border-radius:4px!important}\nbody.ktk-calm-ui #hud #hud-ability-badge{background:#374a4a!important;color:#c7d9cf!important;border:1px solid #60746e!important;box-shadow:none!important}\nbody.ktk-calm-ui #hud :is(#pill-1,#pill-2,#pill-3,#pill-4){font-size:11px!important;padding:5px 7px!important;box-shadow:none!important}\nbody.ktk-calm-ui #hud #kill-feed>div{background:rgba(22,34,39,.72)!important;border-left:2px solid #92a69c!important;box-shadow:none!important;color:#c6d0ca!important;padding:5px 7px!important;font-size:11px!important}\nbody.ktk-calm-ui #hud #hud-lighting-badge{color:#9faeaf!important;font-size:10px!important}\nbody.ktk-calm-ui #hud #medal-container{opacity:.82}\n\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #meadow-army-hud,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #native-siege-panel {\n background:rgba(24,37,43,.89)!important;background-image:none!important;\n border:1px solid #526967!important;border-top:1px solid #526967!important;\n box-shadow:0 5px 17px rgba(0,0,0,.22)!important;\n border-radius:8px!important;color:#dce6de!important;scrollbar-color:#617b77 #213037;\n}\nbody.ktk-calm-ui #meadow-army-hud>div:first-child,\nbody.ktk-calm-ui #native-siege-panel .ktk-siege-title {font:700 11px/1.35 system-ui,sans-serif!important;color:#cfddd6!important;letter-spacing:0!important}\nbody.ktk-calm-ui #meadow-army-hud details summary {background:transparent!important;color:#c0d5c7!important;border:0!important;padding:6px 5px!important;font:650 11px/1.3 system-ui,sans-serif!important}\nbody.ktk-calm-ui #meadow-army-hud details {border-color:#4d625f!important}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui :is(#meadow-army-hud,#army-tactical-overlay) .army-commands button,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #native-siege-panel button {\n background:#293b40!important;background-image:none!important;border:1px solid #546c6c!important;\n color:#d7e2db!important;border-radius:6px!important;\n box-shadow:none!important;font:650 11px/1.3 system-ui,sans-serif!important;\n padding:6px 8px!important;min-height:29px!important;text-shadow:none!important;\n}\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui :is(#meadow-army-hud,#army-tactical-overlay) .army-commands button.selected,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #native-siege-panel button[aria-pressed=\"true\"] {\n background:#354f48!important;border-color:#90ae9b!important;color:#f0f5ef!important;\n}\nbody.ktk-calm-ui #native-siege-panel .ktk-siege-toggle,\nbody.ktk-calm-ui #meadow-army-hud .ktk-siege-toggle{background:#31433e!important;border:1px solid #638176!important;color:#deebe2!important}\nbody.ktk-calm-ui #meadow-army-hud #army-command-progress{border-left:2px solid #7f9c91!important;background:#2a393b!important;color:#c2d7cd!important}\nbody.ktk-calm-ui #native-siege-stats,\nbody.ktk-calm-ui #native-siege-notice{color:#bdceca!important;line-height:1.5!important}\n\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #army-tactical-overlay>div,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #match-results-overlay>section,\nbody.ktk-ui-v21.ktk-ui-v22.ktk-ui-v23.ktk-ui-v24.ktk-calm-ui #match-live-scoreboard .match-live-panel {\n background:#1d2c32!important;background-image:none!important;border:1px solid #516462!important;\n border-radius:10px!important;box-shadow:0 17px 40px rgba(0,0,0,.38)!important;\n}\nbody.ktk-calm-ui #army-tactical-overlay #army-tactical-canvas{border:1px solid #668078!important;box-shadow:none!important}\nbody.ktk-calm-ui #army-tactical-overlay .army-map-control{background:#2c3f44!important;color:#d6e4dc!important;border:1px solid #627975!important;box-shadow:none!important}\nbody.ktk-calm-ui #match-results-overlay #match-results-table>div{background:#26383d!important;border-left:2px solid #6f9184!important}\n@media(max-width:700px){\n body.ktk-calm-ui #hud #radar-canvas{width:64px!important;height:64px!important}\n body.ktk-calm-ui #native-siege-panel.ktk-siege-slim{max-width:48vw!important}\n}\n";
 function install(doc){
  if(!doc?.body||!doc.head)throw Error('AK30 calmer interface requires native game document');
  if(doc.getElementById(STYLE_ID))return false;
  for(const key of ['ktk-ui-v21','ktk-ui-v22','ktk-ui-v23','ktk-ui-v24'])
   if(!doc.body.classList.contains(key))throw Error('Calm UI missing original '+key);
  for(const id of ['hud','meadow-army-hud','native-siege-panel'])
   if(!doc.getElementById(id))throw Error('Calm UI missing original element '+id);
  const siegeButtons=['native-siege-tower-order','native-siege-ram-order',
   'native-siege-cat-order','native-siege-assault-order'];
  const siegeLabels=['F6 · Kule','F7 · Koçbaşı','F8 · Mancınık','F9 · Hücum'];
  siegeButtons.forEach((id,i)=>{
   const button=doc.getElementById(id);if(!button)return;
   const full=button.textContent.trim();button.title=full;
   button.textContent=siegeLabels[i];button.setAttribute('aria-label',full);
  });
  const radar=doc.getElementById('radar-canvas')?.nextElementSibling;
  if(radar&&radar.textContent.includes('RADARI'))radar.textContent='RADAR';
  const style=doc.createElement('style');style.id=STYLE_ID;style.textContent=CSS;
  doc.head.appendChild(style);doc.body.classList.add('ktk-calm-ui');
  return true;
 }
 function status(doc){return{
  installed:!!doc?.getElementById(STYLE_ID)&&!!doc?.body?.classList.contains('ktk-calm-ui'),
  originalSiegeButtons:['native-siege-tower-order','native-siege-ram-order','native-siege-cat-order','native-siege-assault-order']
   .filter(id=>!!doc?.getElementById(id)).length,
  sameCanvas:!!doc?.getElementById('game-canvas'),sameEngine:true,cosmeticOnly:true
 };}
 return Object.freeze({install,status});
})();

        KTKNativeUiV24.install(document);
        KTKCalmUIV25.install(document);
        window.ktkCalmUiV25Status=()=>KTKCalmUIV25.status(document);
        window.ktkUiV24Status=()=>KTKNativeUiV24.status(document);
