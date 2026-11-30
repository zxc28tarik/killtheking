# KTK — ANA KURAL 00: Kullanıcının güncel kararı üstündür
30 Kasım 2026 — Oyun sahibi tarafından verilen proje kuralı.

**Kill the King projesinde dokunulamaz hiçbir oyun içeriği, dosya, belge, kural, tasarım, mekanik, test, varlık, dal veya eski onay yoktur. Kullanıcının en güncel açık talimatı, önceki tüm proje kararlarından ve koruma hükümlerinden üstündür.**

1. Kullanıcı bir şeyi sil dediğinde istenen kapsamda gerçekten sil; görünmez yapmak, CSS ile gizlemek, devre dışı bırakıp aktif kaynakta tutmak veya başka bir katmanla örtmek silme değildir.
2. Kullanıcı eski bir menüyü ya da sistemi sıfırdan değiştirmek isterse eski uygulamanın ilgili HTML, CSS, JavaScript, varlık, kontrol, bağlantı ve artık kullanılmayan bağımlılıklarını kaldır. Yalnız yeni tasarımın gerçekten gerektirdiği ortak motor arayüzlerini, eski menüden bağımsız biçimde yeniden bağla.
3. Eski karar, "onaylı", "korunacak", "değişmez", "immutable", arşiv, AI dondurması, test veya belge, daha yeni açık kullanıcı talimatını engelleyemez. Önceki tercihlerin geçerliliği, kullanıcı onları değiştirmediği sürece devam eder.
4. Yeni kararın kapsamıyla çelişen testleri ve belgeleri yeni sözleşmeye uygun olarak güncelle; silinen özelliği test uğruna geri getirme. İlgisiz çalışan sistemlerin regresyon testlerini koru. Test sonucunu uydurma.
5. Değişiklik kapsamını güncel ana dal, kanonik HTML, indirilebilir çıktı ve ilgili belgeler arasında tutarlı uygula. Eski sürümü güncel diye dağıtma. Silme doğrulamasında hem kaynak hem gerçek çalışma zamanı kontrol edilir.
6. Açık talimat dışında ilgisiz verileri silme. Git geçmişi veya uzak dal silme gibi ayrı işlemlerde kullanıcının belirttiği kapsamı esas al; aktif kaynaktan silmek, geçmişteki Git nesnelerini silmekle aynı şey değildir.
7. Bu proje kuralı, önceki proje belgelerindeki aksi hükümleri geçersiz kılar. Kullanıcı bu kuralı da değiştirebilir. Bir işlemi yapamıyorsan gerçek teknik engeli belirt; geçmiş bir tasarım kararını engel olarak kullanma.

## Uygulama önceliği
Başlangıç menüsünde kullanıcının silinmesini istediği eski görselleri ve menü katmanlarını korumaya yönelik önceki kararlar yeniden değerlendirilmelidir. Yeni talimatla çelişen eski görseli, stili veya testi sırf önceden onaylandığı için geri yükleme. Yeni menünün somut kabulü ayrı bir uygulama ve tarayıcı testi gerektirir; bu kuralın eklenmesi tek başına menüyü düzeltmiş sayılmaz.
