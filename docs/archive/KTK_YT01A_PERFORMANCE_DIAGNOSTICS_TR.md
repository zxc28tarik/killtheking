# YT-01A — Maç bazlı performans ve zaman teşhisi

Dayanak: Nihai Tasarım Vizyonu YT-01; CR-0009, CR-0077, CR-0078, CR-0080. Başlangıç UI36 (34cf6cc1e9ba04a6e5794a20950a672444b05ac4).

- Her yeni maç/tekrar maçında ölçüm sıfırlanır; duraklatmadan devam etmede korunur. Maç haritası/modu/süresi ve eşzamanlı round hazırlama süresi kaydedilir (tam sayfa yükleme veya ilk görünür kare süresi değildir).
- 1800 karelik kayan örnek ağır donmaları da içerir; mevcut FPS/1% low/p95/p99 alanları korunur. Tüm maç için kare sayısı, ortalama FPS, en uzun aralık ve 500 ms üzeri olay sayısı/süresi ayrı tutulur. Arka plan sekmesi dahil aktif döngü aralıkları ölçülür; GPU nedenini tek başına kanıtlamaz.
- Maç saati, updateGame'e iletilen fiziksel zaman, catch-up kaybı ve hit-stop kaybı ayrı birikir. Mevcut BUG04 zaman politikası, botlar, savaş kuralları, çizim ve kalite ayarları değiştirilmez.
- Ölçüm O(1), sabit halka; sıralama yalnız mevcut rapor talebinde. Eski pinned ArenaPerformance modülü değişmedi. Kanonik HTML ve playable aynı blob.

## ATC ikinci geçiş
İlk çözümün sadece kayan pencereyi düzeltmesi geçmiş ağır donmaları yine kaybettirirdi; bu nedenle bütün maç toplamları ayrı eklendi. Sayaç ve simülasyon arasındaki farkın kaynağı ayrıldı. Ölçüm ile mekanik politika birbirinden ayrıldı. Gerçek cihaz FPS, kalite karşılaştırması, sekme/oturum, uzun maç ve tam başlangıç süresi henüz doğrulanmadı; zaman kuralı hakkında nihai karar yok.

Doğrulama: değiştirilmiş oyun scripti JS ayrıştırma; gerçek yeni ölçüm fonksiyonunun sentetik stall/halka/reset/zaman/invalid girdi kontrolleri. Node regresyon testi eklenmiştir; tam CI ve tarayıcı/GPU kabulü bu aşamada çalıştırılmamıştır.
