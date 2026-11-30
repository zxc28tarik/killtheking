# YT-08 — Tek menü, üç HUD, öğrenme ve sonuç

> **30.11.2026 — ANA KURAL 00 (güncel ve bağlayıcı):** Kullanıcının en son açık proje talimatı bu belgedeki önceki tüm koruma, onay ve değişmezlik hükümlerinden üstündür. Kullanıcı sil dediğinde ilgili kaynak ve kullanım gerçekten kaldırılır; gizlenmez. Eski tasarım, dosya veya test dokunulmaz değildir. Ayrıntı: [ANA KURAL 00](../AGENTS.md). Aşağıdaki tarihsel kayıtlar bu kurala tabi okunur.

Başlangıç 99d6d3babc06803ade75bf312f2f747b2c7377f0. Kaynak: Nihai Vizyon YT-08; CR0053–0057, 0062–0064, 0085.
- 0053: üç mevcut amblemin altında ayrı deneyim tanımı. Onaylı sınıf görselleri ve amblem SVG biçimleri aynı.
- 0054: tek yerel başlatma düğmesinin yanında gerçek motor harita, sınıf, mod ve süre özeti; orduya Arena modu taşınmaz.
- 0055: amblem iç şekilleri korunur, seçili harita metin yanında onay işareti alır. Renksiz tanınabilirlik insan kabulü açık.
- 0056: aynı çekmecede Bu Maç / Oyun Ayarları, teknik ayrıntılar kapalı; duraklatmada kilit bilgisi ve mod/süre/sınıf/harita seçimleri pasif; ayar saklama aynı.
- 0057: önceki KISS ve YT06/05 HUD ayrımı korunur; ağır kayıp ve yok olan birlik metni görsel önem kazanır. Yeni sürekli bilgi paneli yok.
- 0062: isteğe bağlı, haritaya özel üç küçük pratik rehberi mevcut kontroller çekmecesinde; F/V dahil gerçek tuşlar korunur. Zorunlu eğitim veya sahte başarı yok; kullanıcı görev kabulü açık.
- 0063: Arena yanlış kuşatma adı YT03'te düzeltildi. Sonuç nedeni gerçek mod/ordunun mevcut battleReason verisinden, kişisel katkı mevcut oyuncu ve bölük sayaçlarından gelir. Yeni puan veya kazanma kuralı yok. Army sonuç başlığı eski FFA açıklamasını kullanmaz. Tam FFA eşitliği mevcut oyuncu önceliği ve isim sırası ile açıklanır.
- 0064: renk yanında metin/onay, mevcut klavye/focus-visible ve düşük sarsıntı seçenekleri korunur. Yeni mobil kontrol veya klavyeyle harita koordinatı seçimi bu kapsamda uygulanmadı.
- 0085: tek yetkili harita kaynağı artık nativeSiegeMode/meadowBattleMode. Gizli inert motor bağları korunur, eski görünen ekran oluşturulmaz. UI32 yükleme gardı aynıdır.
İkinci değerlendirme: tek menü ve mevcut motor bağları korunur, ek başlangıç veya zorunlu öğretim yok. 149 hedefli koşul (72 maç kombinasyonu ve sonuç açıklamaları) geçti, 31 inline script ayrıştırıldı. Kalıcı regresyon testleri ve 8 gerçek tarayıcı senaryosu (4 mod/harita × 2 ekran boyutu) hazır. Sonuç ekranı QA fixture ile sınanır; doğal maç, insan tanınabilirliği, fiziksel GPU ve tam CI kabulü henüz doğrulanmadı. Önceki YT-01–07 açık kabul ve ayrı kararlar kapanmış sayılmaz. Paket kod kapsamı kaydedildi, genel kabul aşaması açık.
