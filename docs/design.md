# Oyun ve arayüz tasarımı

## Ortak tasarım
KISS (Keep It Super Simple): sade fakat yüzeysel olmayan, okunabilir, özenli sunum; her harita kendine özgü ihtiyaçlarla değerlendirilir. Menü seçimi geri getirilmez. Oyun içi HUD, komutlar ve tuşlar ortak dili korur. Sağlık, cephane, seçili komut gibi gerçek verileri net göster; sahte istatistik ve gereksiz görsel kalabalık oluşturma.
Tarihî savaş/komuta estetiği: mat koyu mürekkep-mavi/taş-siyah yüzey, ince bronz/pirinç çerçeve, kemik beyazı metin, ölçülü doku. Dost/başarı yeşil, tehlike kırmızı, seçili altın/amber, pasif mavi-gri; renk tek bilgi sinyali değildir. Normal/hover/selected/disabled/focus-visible, küçük ekran ve azaltılmış hareket ihtiyaçlarını koru. [V21 tasarım kaydı](archive/V21_UI_DESIGN_SYSTEM_AND_ROADMAP_TR.md), [KISS bulguları](archive/KTK_KISS_DESIGN_AUDIT_TR.md). Bu eski belgelerdeki menü seçimi talimatları geçersizdir.

## Haritalar ve içerik
- Arena: özgün hızlı savaş, FPS/TPS hareket ve mevcut dört sınıf.
- Meydan: 70v70 ordu, birlik/komuta sistemi, doğal alan görselleri ve kullanıcının Meshy çim modeli. [GR01](archive/GR01_MESHY_GRASS_INTEGRATION_TR.md), [görsel geçmiş](archive/MAP_2_3_VISUAL_UPGRADE_V1_TR.md).
- Kale Kuşatması: tek oyunun üçüncü savaş alanı; gerçek ordu, mevcut kale ve kuşatma ekipmanları, amaç/bölge kontrolü. Önceki S1–S3 adaylarının faz, taraf, yerleşim ve kontrol önerileri otomatik olarak güncel kod kabulü değildir. [Kuşatma tasarım kaydı](archive/SIEGE_CASTLE_DESIGN_CONTRACT_TR.md), [uygulama geçmişi](archive/SIEGE_CASTLE_DEVELOPMENT_PLAN_TR.md). Sayısal kurallar ve haritaya özgü davranış için aktif kaynak esas alınır.
- Görselleri, malzemeyi, animasyonu, sesi ve FPS'i birlikte düşün; görsel görevde savaş mantığını değiştirme. [WG01–02](archive/WG01_02.md).

Geçerli geliştirme sınırları [decisions.md](decisions.md), ilgili kod yolları [systems.md](systems.md) içindedir.
