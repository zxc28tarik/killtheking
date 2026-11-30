# REC09 — AK32–36 separation and archive recovery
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
