import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x=>x[1]);
const ctx={};for(const name of ['ArenaMatch','ArenaTeams'])runInNewContext(scripts.find(x=>x.includes('root.'+name+'=api;')),ctx);
test('YT03 actual arena win rules and communicated rewards agree',()=>{
 const player={kills:3,deaths:2},bots=[{id:0,name:'A',arenaKills:3,arenaDeaths:3},{id:1,name:'B',arenaKills:2,arenaDeaths:0}];
 assert.equal(ctx.ArenaMatch.leaderboard(player,bots)[0].id,'player');
 assert.equal(ctx.ArenaTeams.result('tdm',player,bots).winner,'blue');
 const start=html.indexOf('function showMatchResults()'),end=html.indexOf('const volumeSlider',start);
 const result=html.slice(start,end);
 assert.match(result,/ARENAYI KAZANDIN/);assert.doesNotMatch(result,/KUŞATMAYI KAZANDIN/);
 assert.match(result,/TAKIM ÖLDÜRME TOPLAMI/);assert.match(result,/EŞİTLİKTE AZ ÖLÜM/);
 const a=html.indexOf('function damageBot('),b=html.indexOf('function damageBotFromBot(',a);
 const damage=html.slice(a,b);
 assert.match(damage,/KAFADAN VURUŞ!/);assert.match(damage,/HAVADAN İNFAZ!/);
 assert.doesNotMatch(damage,/\+150 KAFADAN|\+140 HAVADAN|\+100 DÜŞMAN|\+50 MİĞFER|\+75 AKROBATİK/);
});
test('YT03 three movement pads and six original barrel coordinates remain unchanged',()=>{
 assert.match(html,/createJumpPad\(-22, 2\);\s*createJumpPad\(22, 2\);\s*createJumpPad\(0, -14\);/);
 assert.match(html,/\[-9, 0, -6\],[\s\S]*?\[10, 0, -5\],[\s\S]*?\[-11, 0, 12\],[\s\S]*?\[11, 0, 12\],[\s\S]*?\[0, 1\.8, 5\],[\s\S]*?\[-2, 0, -19\]/);
 assert.equal(html,readFileSync(new URL('../playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html',import.meta.url),'utf8'));
});
