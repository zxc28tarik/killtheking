# Kill the King
Tek Three.js r128 motorlu, tarayıcıda ve çevrimdışı çalışan tarihsel FPS prototipi: Arena/TDM, 140 askerlik Meydan ve Kale Kuşatması.

## Yerel geliştirme
Depoyu klonla. Güncel oyunu Chrome/Edge ile kökteki `index.html` üzerinden aç. Bağımlılık kurulumu gerekmez; Three.js depoda bulunur. Ana menü, sınıf ve harita davranışında en güncel kaynak esas alınır; eski seçim ekranlarını geri getirme.

## Kaynak haritası
| Alan | Aktif kaynak |
|---|---|
| HTML ve yükleme sırası | `src/live/game.html` |
| CSS, menü ve HUD stilleri | `src/live/styles/` |
| Çekirdek yardımcıları, ayarlar, maç akışı, çarpışma | `src/live/core/` |
| Vuruş, hasar, silah dengesi, mermi geometrisi | `src/live/combat/` |
| Arena bot kararları, hareket ve navigasyon | `src/live/ai/` |
| Ordu simülasyonu ve çizimi | `src/live/army/` |
| Meydan yerleşimi ve çim | `src/live/maps/` |
| Karakter hareketi | `src/live/render/` |
| Performans ve geliştirici tanılama | `src/live/diagnostics/` |
| Entegre oyun motoru | `src/live/runtime/` (ses, sınıflar, sahne, haritalar, kuşatma, botlar, savaş, giriş, fizik, oyun döngüsü ve çizim optimizasyonu) |

Runtime parçaları HTML şablonunda belirtilen sırada **tek klasik betiğe** birleştirilir; bunlar henüz bağımsız ES modülleri değildir. Paylaşılan kapsamı ve başlatma sırasını koru. Bağımsız yardımcı betikler kendi ayrı bloklarında yüklenir.

## Dağıtım
`index.html` ve `playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html` aynı tek dosyalık oyunun türetilmiş çıktılarıdır.
- Kaynaktan iki çıktıyı yenile: `node tools/sync_canonical_entrypoint.mjs --write`
- Eşitlik kontrolü: `node tools/sync_canonical_entrypoint.mjs --check`
- Çevrimdışı kopya: `python3 tools/build_offline.py --out dist/KillTheKing_Oyna.html`

Bunlar yerel kullanım komutlarıdır; test/derleme yasaklanan görevlerde çalıştırılmaz.

## Tarihsel kaynaklar ve kararlar
`src/oyun.js`, eski kök `src/*.js` yardımcıları, `styles/game.css` ve `recovered/` eski kaynaklar ve regresyon bağımlılıklarıdır. Güncel oyunun yerine bunları kullanma. `tests/`, `qa/` ve `.github/workflows/` mevcut kontrol altyapısıdır. Geçmiş bilgiler ve planlar [docs/](docs/) altında korunur; [eski README](docs/README_HISTORY_2026_11_30.md) tarihsel bağlamdır, güncel mimari talimatı değildir. [AGENTS.md](AGENTS.md) güncel çalışma kurallarını içerir.
