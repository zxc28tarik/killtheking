# YT-06A–D — Komuta iletişimi
Başlangıç d2c77a676a3d820d0a4ec2196dbbd4e0b6b2e1e7. Nihai Vizyon YT-06; CR-0038, 0058–0061, 0040.
- A: Sürekli emir etkinliği, hedefe ulaşma ve diziliş durumu ayrılır; ölü birlik eski tamamlandı etiketini göstermez.
- B: Retten sonra gerçek guard koşulları okunur; yeniden rota araması yok. Sınır, engel, yakın tekrar, kuyruk sınırı, yön, yetki ve kayıp ayrılır.
- C: erişilemeyen alternatif metin dalı kaldırıldı. Açık taktik haritada gerçek hedef, bekleyen noktalar, yön kilidi, düşman ve geçit durumu görünür; savaşın devam ettiği belirtilir.
- D: mevcut harita işaretlerine sınıf kısaltması ve canlı asker sayısı eklenir. Etiketler birbirinden kaçınır; yer yoksa gösterilmez. Canlı okunabilirlik açık.
İkinci değerlendirme: yeni simülasyon döngüsü, rota araması, emir, bot algoritması veya yetki yok. 70/70, görseller, süre, savaş kuralları değişmedi. Node regresyonu eklendi; CI ve canlı kabul açık. YT-01–05 açık kabul maddeleri korunur. Sınıf-komuta ayrımı, devir, genel kuşatma yetkisi ve moral/AI davranışları bu pakette değiştirilmedi.

Kaydedilmeden önce 31 inline script ayrıştırıldı; gerçek ArenaWeaponBalance ve ArenaArmyBattle yüklenerek 11 hedefli durum/ret/mutasyon kontrolü geçti. Node testine gerçek bağımlılık yüklendi. Tam Node CI ve tarayıcı kabulü henüz yapılmadı.

## YT-06E–J
- E: kişisel bölük yok olunca altı kişisel emir giriş yolu ve ilgili düğmeler kapatılır; harita ve bireysel savaş korunur. Eski hedef çizgisi ve rota bilgisi gösterilmez. Yeniden doğuş/komuta devri değişmez.
- F: tek kişisel bölük gerçek playerSquadId ile tanımlanır. Kuşatma araçları için kontrol kiralanan dost bölükler artık kişisel altın işaret/yıldız olarak görünmez; görev etiketi ayrı. F6–F9 ve mevcut otomatik kuşatma davranışı değiştirilmedi.
- G: mevcut sınıfa bağlı komuta korunur ve arayüzde açıklanır. Sınıftan bağımsız komuta/devir, kullanıcı kararı ve ayrı tasarım gerektiren açık alternatif; tam ordu yönetimi eklenmez.
- H: mevcut gerçek moral ve cohesion (birlik düzeni) açık komuta ve birlik bilgisi ekranında sunulur. Disiplin bireysel sabit özellik; sahte birlik barı veya bonus oluşturulmaz. Ölü bölük normal emir/diziliş bilgisi taşımaz.
- I: QA-only 4 ordu senaryosu, 120 simülasyon saniyesi, mevcut decisionCount ve başarılı routeReplans, gözlenen emir değişimi ve hareket; Arena 120 maç saniyesi plan çağrısı, aktif navigator yol çağrısı ve örneklenen taktik geçişleri. Gözlenen tekrarın gereksizliği ve başarısız rota aramalarının ordu toplamı bu veriden tek başına çıkarılmaz. Canlı AI değişikliği yok. Kuşatma ayrı canlı gözlem açık.
- J: aynı olayda yinelenen taktik harita çizimleri azaltıldı; yeni panel, tuş veya komuta katmanı yok. Eski kısayollar korunur. 
İkinci değerlendirme: 31 inline script ayrıştırıldı, dört sınıfta 24 yetki/kayıp kontrolü başarılı. Eski/yeni gerçek motor 4 sınıf × 4 ardışık emir, her emir 10 simülasyon adımı: 16 tam state eşitliği geçti. Node CI, QA sonuçları ve canlı insan/harita kabulü henüz doğrulanmadı. YT-01–05 kabul açıkları korunur. Yeni sınıf/komuta devri, bot ve savaş kuralları uygulanmadı. Uygulanabilir mevcut kapsam tamamlandı; ayrı kullanıcı kararları ve kabul testleri açık.
