# KTK-FINAL — İlk bütünleşik düzeltme

Başlangıç: 3d0b51d99d4226f722cbbbe7716205a499ccbf79. Önceki CI 370/374, UI32 strict selector, YT07/08 screenshot timeout. FINAL-01–04: OPT07 pose fazı ve travel korunur, gizli matris işlemleri yine atlanır; YT07 band batch gerçek upload/skip sayımına eklenir; ok sayaçları ayrı. Render pin d13295632aefdb8e66802915178ebc3ba4063e8d; savaş/AI modülü ve diğer 30 script değişmedi. Gerçek Three r128 ile 26 hedefli kontrol (canlı, ölü, gizli, canlanma, düşüş, band, tüm roller gizli) geçti; 31 inline script ayrıştırıldı. Kalıcı YT07 testinde tüm gizli band yüklemesi ve yeniden canlanma eklendi. Tam CI beklenir.

FINAL-05: UI32 testinde her iki siege yardım öğesi ayrı doğrulanır, YT08 her haritada 4 yardım grubu/6 öğe görünürlüğünü kontrol eder. Öğeler silinmedi.

FINAL-06–08: QA-only game animate gate; gerçek son kareyi screenshot sırasında sabit tutar, sonra oyun döngüsüne geri döner. PNG imzası, boyut ve capture ms kaydı; check etiketi yalnız başarılı screenshot sonrası. 90s sınırlı zaman aşımı, hata saklanmaz. YT07 sabit kamera örnekleri bu gate altında; FPS ölçümü veya doğal maç kabulü değildir. Eski before HTML de aynı araçla çalışır. Yeni Chromium sonuçları beklenir.

FINAL-09/10 açık: fiziksel cihazda üç harita 10 dakika, insan oynanış/görsel/ses, tüm CR kararları. Bot, savaş saati, asker sayısı, ışık, renk, kalite veya denge değiştirilmedi. Teknik kabul tamamlanmadan yayıma hazır denmez.

## FINAL offline build reconciliation
068d557 CI: 374/374, but offline build revealed stale army module pin. Exact archived original comparison: changed utility script indices 10/12/26/27 only; 24 unchanged. YT06 helper removal/export reversal yields byte-exact earlier BUG13/14 approved module; YT07 pose additions reversal and YT08 presentation-helper reversal yield byte-exact original modules. 347 additional legacy motion/match behavior comparisons passed. All four explicit content pins required; every other original utility script must be byte-identical. No simulation or HTML change in this commit. Full CI re-run and all YT/long/profile workflows requested through dedicated marker; do not infer hardware or human acceptance from automated success.

Follow-up: run 46210560104 YT08 8/8 succeeded, BUG21–30 succeeded. UI32 advanced past old siege locator, then tried hidden technical checkbox without expanding YT08 details. Test now opens actual user-visible drawer, asserts initially hidden and then visible; no bypass. New exact pin test initially used literal backslash-zero rather than Git NUL separator; corrected to same byte framing as pre-existing test. HTML unchanged, ongoing YT/benchmark suites remain comparable by exact blob.
