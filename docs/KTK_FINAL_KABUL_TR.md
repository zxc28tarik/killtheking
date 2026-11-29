# KTK-FINAL — İlk bütünleşik düzeltme

Başlangıç: 3d0b51d99d4226f722cbbbe7716205a499ccbf79. Önceki CI 370/374, UI32 strict selector, YT07/08 screenshot timeout. FINAL-01–04: OPT07 pose fazı ve travel korunur, gizli matris işlemleri yine atlanır; YT07 band batch gerçek upload/skip sayımına eklenir; ok sayaçları ayrı. Render pin d13295632aefdb8e66802915178ebc3ba4063e8d; savaş/AI modülü ve diğer 30 script değişmedi. Gerçek Three r128 ile 26 hedefli kontrol (canlı, ölü, gizli, canlanma, düşüş, band, tüm roller gizli) geçti; 31 inline script ayrıştırıldı. Kalıcı YT07 testinde tüm gizli band yüklemesi ve yeniden canlanma eklendi. Tam CI beklenir.

FINAL-05: UI32 testinde her iki siege yardım öğesi ayrı doğrulanır, YT08 her haritada 4 yardım grubu/6 öğe görünürlüğünü kontrol eder. Öğeler silinmedi.

FINAL-06–08: QA-only game animate gate; gerçek son kareyi screenshot sırasında sabit tutar, sonra oyun döngüsüne geri döner. PNG imzası, boyut ve capture ms kaydı; check etiketi yalnız başarılı screenshot sonrası. 90s sınırlı zaman aşımı, hata saklanmaz. YT07 sabit kamera örnekleri bu gate altında; FPS ölçümü veya doğal maç kabulü değildir. Eski before HTML de aynı araçla çalışır. Yeni Chromium sonuçları beklenir.

FINAL-09/10 açık: fiziksel cihazda üç harita 10 dakika, insan oynanış/görsel/ses, tüm CR kararları. Bot, savaş saati, asker sayısı, ışık, renk, kalite veya denge değiştirilmedi. Teknik kabul tamamlanmadan yayıma hazır denmez.
