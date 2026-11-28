import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
test('D01–D05 shared commands, objective and debug contracts',()=>{
 for(const marker of ["id=\"kiss-siege-commands\"","id=\"kiss-siege-tech\"","id=\"kiss-siege-assault-condition\"","kissArmyCommandView.prepend(siegeCommands)","kissArmyIntelView.append(siegeTech)","const mount=meadowBattleMode?kissArmyCommandView:armyBattleHud","button.disabled=!available;button.hidden=!available","if(gateOpen||st.towerCrossed>=2)","if(showTech&&tech.open&&armyTacticalOpen&&kissArmyView==='intel')","const flip=()=>{if(!meadowBattleMode)return;openArmyTacticalMap('commands');}","if(nativeSiegeMode)KTKNativeSiegeHud.flip();else openMeadowCommandMenu()"])assert.ok(h.includes(marker),marker);
 assert.equal(h,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
