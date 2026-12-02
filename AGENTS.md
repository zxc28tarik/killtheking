# Kill the King — Codex
- Kullanıcının en güncel açık kararı önceki tüm proje kararlarından üstündür. Silme talebinde ilgili aktif kodu gerçekten kaldır; gizleme. İlgisiz özellikleri, varlıkları, geçmişi ve test altyapısını koru.
- Aktif kaynak `src/live/`; `src/live/game.html` sıralı kaynak bağlantılarını içerir. Önce README'deki ilgili sistemi bul, sadece gereken modülleri oku.
- `game.html` hangi dosyaların ayrı betik, hangilerinin tek klasik motor betiğinin sıralı parçaları olduğunu belirler. Ortak kapsam, hoisting ve başlatma sırasını koru. Aramayı önce `src/live/` ile sınırla. Yeni kopya/alternatif motor oluşturma.
- Ordu motoru: `src/live/army/battle-*.js`, dış API `battle-api.inc`; parçaları ayrı betik olarak yükleme.
- `index.html` ve `playables/` içindeki güncel HTML türetilmiş, tek dosyalık dağıtımlardır; elle iki ayrı yerde düzenleme. Kaynak değişince normal geliştirmede `node tools/sync_canonical_entrypoint.mjs --write` ile ikisini eşitle. Kullanıcı derleme/test istemiyorsa çalıştırma; eşitleme sınırını açıkça belirt.
- `src/oyun.js`, diğer eski `src/*.js`, `styles/game.css` ve `recovered/` tarihsel kaynaklar/test bağımlılıklarıdır. Aktif geliştirmede eski kodu temel alma; tarihsel içerikleri sebepsiz silme.
- `.ignore` varsayılan kod aramasını arşiv, vendor ve türetilmiş HTML'den ayırır; eski kaynak gerektiğinde doğrudan yol veya `rg --no-ignore` kullan. Aktif şablona yalnız `src/live/` ve sabit Three.js vendor dosyası bağlanabilir.
- Test, derleme ve Actions yalnız kullanıcı izin verdiğinde çalıştırılır. Sonuç uydurma. Mevcut testler korunur; açık kullanıcı değişiklikleriyle çelişen testler gerektiğinde güncellenir.
- Büyük, ilişkili değişiklikleri güncel çalışma dalına güvenli commit et; kullanıcı değişikliklerini ezme. Yeni yönetim/rapor katmanı üretme.
