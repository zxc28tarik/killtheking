# REC09 — AK32–36 separation and archive recovery

> **30.11.2026 — ANA KURAL 00 (güncel ve bağlayıcı):** Kullanıcının en son açık proje talimatı bu belgedeki önceki tüm koruma, onay ve değişmezlik hükümlerinden üstündür. Kullanıcı sil dediğinde ilgili kaynak ve kullanım gerçekten kaldırılır; gizlenmez. Eski tasarım, dosya veya test dokunulmaz değildir. Ayrıntı: [ANA KURAL 00](../AGENTS.md). Aşağıdaki tarihsel kayıtlar bu kurala tabi okunur.

Date 2026-11-30; main baseline add405991e2e3f6f4e644e1384bf53da9c62066e; historical PR #89 head be52ae9980a48505b8aee69f15a3e7e2b3fa6aab. Source review: PR #89 individual file patches, historical AK31/32/33 report, AK34 elevation report, AK35/36 notes, actual current index.html blob c606dd64ab5579b927d3f2b33211e1756dd4a67a; BUG01–02 and current siege tests. Do not merge full historical branch.

| Item | Current status | Disposition |
|---|---|---|
| AK31 | installed, nativeSiegeInteriorV31 | preserve |
| AK32 | KTKSiegeWallAccessV32 module absent; no registration in nativeSiegeCastleGeometry | recover source on main as inactive archive; isolated geometry/current inline collision test; native port separate |
| AK33 | historical ground garrison logic absent as package | explicit AI freeze; do not activate |
| AK34 body/player elevation | current bodyFeetY, meleeElevationReach, raycastSoldier, raycastPlayer, setPlayerPosition and BUG01–03 tests | present/extended, do not overwrite |
| AK34 high obstacle separation | current firstWorldObstacle reads worldObstacles only, setElevatedWorldObstacles missing | unresolved integration dependency; avoid invisible ground obstacles |
| AK34 render-height authority | current rootPosition.set(s.x,0,s.z) and nativeSiegeTowerRenderSoldiers post-offset | current tower behavior and OPT culling rely on existing render matrices; don't replace pinned renderer |
| AK35/36 | historical elevated AI package | frozen; not integrated |

Recovered exact archived AK32 source blob c95d88cf4e2e46248b4ae5e4c2b756e40934ec74 to recovered/native-siege/native-siege-wall-access-v32.js; no inline inclusion or runtime registration. Old tests adapted: use current inline ArenaPlayerCollision instead of historical src; replace old active-integration assertion with explicit archive and canonical-copy check. Original integration assertion retained in historical branch. Four isolated checks plus archive check, CI pending. Production HTML unchanged. This is archive recovery and compatibility test, NOT playable AK32. Remaining: test actual map integration, traversal and no regression in existing map switching/rendering; separate high-obstacle contract review; current hardware acceptance still open. AI behavior frozen. No refs or PRs deleted.

## Recovery queue after REC09
REC09 port acceptance incomplete; REC10 current menu vs #104, REC11 old nature visuals, REC12 missing tests, REC13 isolated G8.5 QA portability, REC14 closed unmerged PR content audit, REC15 final integrity. No full branch merge.

## REC09 archive acceptance
Browser game checks 46432764225 PASS 391/391, including all five REC09 checks; historical native baseline 46432764245 and UI32 46432764268 PASS. Source archive is not live gameplay.

## REC09B native traversal experiment
On actual current Siege start, frozen scene, temporary archive module install via QA only; native mesh/AABB helpers, active and castle ramp/collider/worldMesh arrays, existing getRampHeightAt and resolvePlayerCollisions (no standalone physics). All 4 routes: ground/mid/top height, 134 native steps up/down, 18 attempted side steps. Verify original ground obstacle snapshot and ground wall constraint unchanged, 140 soldier data/tick/clock unchanged, exact restoration of arrays and prior terrain query. Record paths and failure evidence, no actual match or live map-transition guarantee. Candidate is removed after QA, no HTML changes. Production port blocked by unresolved AK34 high-level geometry handling and full lifecycle tests; if actual traversal fails, diagnose separately rather than merging old source over main.

## REC09B result and REC09C correction experiment
46441494344 FAIL: 4/4 height formula and side guard, 0/4 ascent: all at z=minZ+3.9501 and feet 7.6326576923. Ground obstacles/army/clock/restoration preserved. General 46441493908 and UI32 46441493846 PASS. Root cause hypothesis: old landing extends to minZ+3.2, swept player footprint hits its side before reaching allowed step height (9-.35). Descent test forced vertical velocity -.3 every frame, unlike actual game gravity 30*dt; its failure does not establish a gameplay defect. REC09C: isolated comparison of old landing vs adjusted landing ending at ramp top; original source byte preserved. Test uses accumulating native gravity; both side attempts from courtyard side, not inside existing wall; adds lateral landing transfer and restores prior arrays/actors. Strict same-scene checks, no live gameplay changes. Geometry/collision candidate only, not production. Remaining AK34 elevated obstacle separation and full map lifecycle acceptance not solved.

## REC09C result
46444555128 PASS; general 46444555143 and UI32 46444555353 PASS. Original ascent 0/4, corrected ascent 4/4 to feet=9. Both versions descent/side/landing 4/4 after correcting test gravity. No source array or army state differences. Historical source retained.
## REC09D — native lifecycle candidate
Reusable QA patch builder anchored to current HTML, produces temporary .rec09d-candidate.html only. Real native map selection lifecycle installs/removes corrected AK32, preserves ground wall list, separately registers elevated static boxes for existing world-space intersection without changing target policy or the pinned army renderer. Six actual menu selections and continuous ascent/lateral landing/return/descent on each ramp, no teleport between these steps, verifies 140 original soldiers and obstacle refresh. No production change. Full high-level collision coverage (sloped meshes versus army AABB approximation), real map performance, natural play and visual acceptance remain open; no AI package activation. If lifecycle or runtime tests fail, no promotion.
