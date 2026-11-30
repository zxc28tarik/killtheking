/** Sync root index.html with the canonical SINGLE original FPS native AK09 builder.
 * Only supported modes: --write (commit in a feature branch), --check (read-only CI).
 * Never use the archived S3D1 iframe launcher for the root entrypoint.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildCanonical} from '../recovered/native-siege/build_canonical_three_maps.mjs';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const dest=resolve(root,'index.html');
const mode=process.argv[2]||'--check';
if(!['--check','--write'].includes(mode))throw Error('Expected --check or --write');
// UI32 review branch: the self-contained native menu candidate is the release source.
// Keep the archived builder available without letting it silently replace this menu.
const html=readFileSync(resolve(root,'playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html'),'utf8');
if(html.includes('id="ktk-ui32-controller"')||html.includes('id="native-siege-start"')||!html.includes('ktkNativeSiegeMapStatus')||html.includes('ktk-source-siege')||html.includes('data-ktk-launch='))throw Error('Incorrect menu-free native candidate');
const baseline=buildCanonical(readFileSync(resolve(root,'recovered/native-siege/KillTheKing_AK_NATIVE_09_original_game_siege_map.html'),'utf8'));
const scripts=s=>Array.from(s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),m=>m[1]);
const oldScripts=scripts(baseline.html),candidateScripts=scripts(html);
// Preserve the archived native lineage by position. Each reviewed module
// is pinned by exact UTF-8 git blob identity; every other original stays identical.
// The historical baseline stays immutable and is never exported over UI32.
// BUG13–14: 245/245 regressions passed in run 45821578969; preserve exact module pin.
const historicalArmyBlob='7936fa83981fb4ed0beb1900e5224da816c653d7'; // BUG13/14 historical approval
const approvedArmyBlob='9a2affa47964e015e1201d1eb8b2b5c9194f6ea3'; // YT06 read-only feedback, exact reversal == historical pin
const approvedMotionBlob='3ece1139a14334b73a052d5d306d6b6db0a6d998'; // YT07 reload/draw presentation
const approvedMatchBlob='c5d61b1c5a5f922916061bdcf340d2de24a4177f'; // YT08 presentation-only helpers
// OPT07: isolated render-only module review (real r128 matrix, death/revive,
// active arrow and canonical tests). Script 26 remains separately pinned.
const approvedArmyRenderBlob='d13295632aefdb8e66802915178ebc3ba4063e8d'; // FINAL-A: YT07 fall/team band + OPT07 pose continuity and OPT10 actual matrix accounting; 26 real r128 checks; full CI required
const blobIdentity=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
if(oldScripts.length!==29||candidateScripts.length!==29)
 throw Error('Unexpected native script count');
const reviewedModulePins=new Map([
 [10,['root.ArenaCharacterMotion=api;',approvedMotionBlob]],
 [12,['root.ArenaMatch=api;',approvedMatchBlob]],
 [26,['root.ArenaArmyBattle=api;',approvedArmyBlob]],
 [27,['root.ArenaArmyRender=api;',approvedArmyRenderBlob]]
]);
let preserved=0;
for(let i=0;i<28;i++){
 const pin=reviewedModulePins.get(i);
 if(pin&&(!oldScripts[i].includes(pin[0])||!candidateScripts[i].includes(pin[0])||blobIdentity(candidateScripts[i])!==pin[1]))
  throw Error('Unreviewed live module '+i+': exact reviewed blob required');
 if(oldScripts[i]===candidateScripts[i])preserved++;
 else if(!reviewedModulePins.has(i))throw Error('Unapproved original script changed: '+i);
}
const manifest={...baseline.manifest,unchangedOriginalScriptCount:preserved,bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex')};
if(manifest.kind!=='SINGLE_NATIVE_FPS_THREE_MAPS'||
   manifest.oldIframeOrSeparateS3D1Runtime!==false||
   manifest.oneLiveGameDocument!==true||
   manifest.unchangedOriginalScriptCount!==24)
 throw Error('Refusing incorrect non-native entrypoint');
if(mode==='--write'){
 writeFileSync(dest,html,'utf8');
 console.log('WRITE canonical root index.html',manifest.bytes,manifest.sha256);
}else{
 const existing=readFileSync(dest,'utf8');
 if(existing!==html)throw Error(
  'Root index.html is outdated/not canonical. Run node tools/sync_canonical_entrypoint.mjs --write and commit.');
 console.log('PASS: root index.html == exact canonical native source',manifest.bytes,manifest.sha256);
}
