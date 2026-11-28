# YT-01B — Kalite seçenekleri ve geçiş ölçümleri

Dayanak: Nihai Vizyon YT-01; YT-01A (6f628e92e538c8020ec15ff0bcc96bc0d7abd6b3).

YT-01A CI: 341/344 geçti. BUG19/20 testinin reset sırası kontrolü yeni zaman ölçümü satırına uyarlanmıştır (cleanup/barrel sırası değişmedi). REC04 için normal aralıklar tekrar eski ArenaPerformance.record üzerinden geçer, yalnız >500ms aralıklar yeni yolla alınır. UI33 testindeki stage('map') beklentisi UI36'nın gerçek tek ekranlı stage('main') durumuna güncellendi; boot cover şartı korunur. Hatalar gizlenmedi.

- Düşük kalite eski DPR sınırının %75'i, orta %90'ı; yüksek tamamen eski çözünürlükte. Minimum 0.5 sınırı korunur. Bu, kullanıcının isteyerek seçtiği düşük/orta profilde çözünürlük değişimidir; yüksek kalite, ışık, renk, geometri, asker sayısı, AI ve gölge kuralları korunur. DPI/viewport değişiminde ayar yeniden hesaplanır.
- Maç raporları arena, meadow ve siege ayrımını açıkça taşır (iç motor haritası ayrı); başlangıç kalite/pixel ratio ile rapor anındaki gerçek canvas boyutu, kalite, gölge durumu kaydedilir. Maç içi kalite değişimi halinde tek FPS toplamı karışık koşulları temsil eder; karşılaştırma için sabit kalite kullanılmalıdır.
- İlk aktif render çağrısı tamamlanana kadar CPU duvar zamanı ayrıca kaydedilir. GPU bitişi veya ekranda ilk piksel sunumu değildir. Yeni maçta sıfırlanır.

ATC ikinci geçiş: ölçümün harita adını karıştırdığı ve DPR=1'de seçeneklerin etkisiz kalabildiği kaynakta görüldü. Önceki regresyon sözleşmeleri ve yüksek kalite korunarak yalnız isteğe bağlı çözünürlük ölçeği seçildi; ek shader/gölge değişikliği yok. Fiziksel GPU, görüntü ve uzun maç kabulü açık. JS ayrıştırma, gerçek fonksiyonların sentetik kontrolleri ve eski başarısız kaynak koşulları yerel JS ortamında geçti; tüm CI ve gerçek tarayıcı testi yeni commit için bekliyor.

## YT-01C hazırlık — CI ve zaman sözleşmesi

B commit'i 39cbc163: Browser game checks 343/345; BUG10 ve OPT26 statik testleri ilk aktif çizim ölçümünün ek satırı nedeniyle eski metin sırasını bekliyor. UI32 tarayıcı kabulü maçtan çıkışta eski map aşamasını bekliyor; UI36 tek ekran sözleşmesi main. İki çizim testinde ölçüm satırının tam biçimi ve finally sırası korunacak şekilde beklenti güncellendi; menü testine dönüşte üç harita, sınıf galerisi ve başlatma düğmesi görünürlüğü eklendi. Gerçek frame splitter + performans sayacı için normal, donma, hit-stop ve maç sonu kısmi kare birleşik regresyonu eklendi. Oyun HTML'si, görseller, asker sayısı ve botlar değiştirilmedi. Zaman politikası fiziksel GPU verisi olmadan değiştirilmez. Yeni CI ve fiziksel GPU kabulü açık.

YT-01C takip: be680d9 CI 345/346 geçti; iki çizim sözleşmesi geçti, yeni test VM metninde çift kaçış nedeniyle SyntaxError verdi. Tek kaçış düzeltildi. Arena ve ordu 10 dakika benchmark başlatıcıları UI36 tek ekranına uyarlandı; kaldırılmış ui32-back bağımlılığı kaldırıldı ve her maçın yerleşik YT-01 performans raporu JSON çıktısına eklendi. Bu workflow'lar SwiftShader stres testidir, fiziksel GPU kabulü değildir. Yeni çalışma sonucu henüz doğrulanmadı.
