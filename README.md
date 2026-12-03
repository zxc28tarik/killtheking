# Kill the King
Tek Three.js r128 motorlu, tarayıcıda ve çevrimdışı çalışan tarihsel FPS prototipi: Arena/TDM, 140 askerlik Meydan ve Kale Kuşatması.

## Yerel geliştirme
Git ve Node.js 22+ ile:
```sh
git clone https://github.com/zxc28tarik/killtheking.git
cd killtheking
npm start
```
`killtheking/` klasörünü Codex'te çalışma alanı olarak aç. Windows'ta `OYNA.cmd` dosyası da aynı yerel sunucuyu açar. Tarayıcı adresi: **http://127.0.0.1:5173/**. Dosya değişikliklerinden sonra sayfayı yenile; sunucu her istekte doğrudan `src/live/` kaynaklarını okur. Durdurmak için Ctrl+C. Paket kurulumu gerekmez; Three.js depoda bulunur. Sunucu yalnız yerel bilgisayardan erişilebilir.

OYNA doğrudan mevcut sınıf ve haritayla maçı başlatır; başlangıç sınıf/harita seçim ekranları yoktur. Oyun içindeki sınıf mekanikleri korunur.

**Tek düzenleme kaynağı `src/live/`.** Kökteki `index.html` ve `playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html` güncel, aynı içerikli dağıtım çıktılarıdır. Yerel geliştirmede yukarıdaki adresi kullan. Sunucu dosya oluşturmaz, kaynakları değiştirmez ve test çalıştırmaz. Oyun veya üretim girdileri değiştiğinde iki takip edilen HTML yeniden üretilir ve kaynaklarla aynı commit'e alınır. Belge düzenlemelerinde yeniden üretim yapılmaz.

## Bilgiye erişim

| İhtiyaç | Belge |
|---|---|
| Codex çalışma kuralları | [AGENTS.md](AGENTS.md) |
| Güncel ve bağlayıcı kararlar | [docs/decisions.md](docs/decisions.md) |
| Görsel, UI ve harita tasarımı | [docs/design.md](docs/design.md) |
| Modüler kaynak haritası | [docs/systems.md](docs/systems.md) |
| Açık geliştirmeler | [docs/plans.md](docs/plans.md) |
| Eski raporlar ve kararlar | [docs/archive/](docs/archive/README.md) |

## Dağıtım
- `npm start`: güncel modüler oyunu yerelde aç.
- `npm run sources`: aktif kaynakları listele.
- `npm run export`: `dist/KillTheKing_Oyna.html` bağımsız çıktısı.
- `npm run build`: iki takip edilen HTML'yi aynı kaynaklardan güncelle (oyun veya üretim girdileri değiştiğinde).
- `npm run check:html`: isteğe bağlı çıktı eşliği kontrolü; kullanıcı talep etmedikçe çalıştırma.
- Python eşdeğeri: `python tools/build_offline.py --out dist/KillTheKing_Oyna.html`.

`index.html` ve `playables/KillTheKing_AK30_Amblemler_Korundu_Tam_Ekran_Arka_Plan.html` güncel çevrimdışı dağıtım yollarıdır; elle düzenleme. `recovered/`, eski `src/*.js`, `styles/game.css` tarihsel kaynak/test bağımlılıklarıdır. `tests/`, `qa/`, `.github/workflows/` mevcut test altyapısıdır. Varsayılan arama: `rg 'aranan' src/live`; geçmiş gerekirse doğrudan dosya yolu veya `rg --no-ignore 'aranan' docs/archive`. Test ve Actions kullanıcı istemedikçe çalıştırılmaz.
