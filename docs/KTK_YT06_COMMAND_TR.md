# YT-06A–D — Komuta iletişimi
Başlangıç d2c77a676a3d820d0a4ec2196dbbd4e0b6b2e1e7. Nihai Vizyon YT-06; CR-0038, 0058–0061, 0040.
- A: Sürekli emir etkinliği, hedefe ulaşma ve diziliş durumu ayrılır; ölü birlik eski tamamlandı etiketini göstermez.
- B: Retten sonra gerçek guard koşulları okunur; yeniden rota araması yok. Sınır, engel, yakın tekrar, kuyruk sınırı, yön, yetki ve kayıp ayrılır.
- C: erişilemeyen alternatif metin dalı kaldırıldı. Açık taktik haritada gerçek hedef, bekleyen noktalar, yön kilidi, düşman ve geçit durumu görünür; savaşın devam ettiği belirtilir.
- D: mevcut harita işaretlerine sınıf kısaltması ve canlı asker sayısı eklenir. Etiketler birbirinden kaçınır; yer yoksa gösterilmez. Canlı okunabilirlik açık.
İkinci değerlendirme: yeni simülasyon döngüsü, rota araması, emir, bot algoritması veya yetki yok. 70/70, görseller, süre, savaş kuralları değişmedi. Node regresyonu eklendi; CI ve canlı kabul açık. YT-01–05 açık kabul maddeleri korunur. Sınıf-komuta ayrımı, devir, genel kuşatma yetkisi ve moral/AI davranışları bu pakette değiştirilmedi.

Kaydedilmeden önce 31 inline script ayrıştırıldı; gerçek ArenaWeaponBalance ve ArenaArmyBattle yüklenerek 11 hedefli durum/ret/mutasyon kontrolü geçti. Node testine gerçek bağımlılık yüklendi. Tam Node CI ve tarayıcı kabulü henüz yapılmadı.
