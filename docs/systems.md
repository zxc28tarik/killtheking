# Aktif kaynak sistemleri

Bu belge yalnız ilgili modülü bulmak için okunur. Dosya yolları depo köküne göredir. Tarihsel motorlar `recovered/` ve eski `src/*.js` içindedir; aktif kaynak değildir.

## Kaynak haritası
| Alan | Aktif kaynak |
|---|---|
| HTML ve yükleme sırası | `src/live/game.html`, `src/live/ui/markup/` |
| CSS, menü ve HUD stilleri | `src/live/styles/` |
| Çekirdek yardımcıları, ayarlar, maç akışı, çarpışma | `src/live/core/` |
| Vuruş, hasar, silah dengesi, mermi geometrisi | `src/live/combat/` |
| Arena bot kararları, hareket ve navigasyon | `src/live/ai/` |
| Ordu simülasyonu ve çizimi | `src/live/army/` |
| Meydan yerleşimi ve çim | `src/live/maps/` |
| Karakter hareketi | `src/live/render/` (model, malzeme, atmosfer, görünürlük ve efekt) |
| Performans ve geliştirici tanılama | `src/live/diagnostics/` |
| Kale kuşatması çalışma zamanı | `src/live/siege/` |
| Menü, taktik harita, komutlar, skor ve HUD | `src/live/ui/` |
| Entegre oyun motoru | `src/live/runtime/` (ortak durum, giriş, fizik, ses, tur ve oyun döngüsü) |

`game.html` HTML ve ayrı betik sırasını, `runtime/sources.list` ve `army/sources.list` ortak kapsam içindeki kesin dosya sırasını belirler. Bağımsız yardımcı betikler kendi bloklarında yüklenir; entegre motorun dosyaları (birden fazla klasörde) **tek klasik betiğe** birleştirilir. Tarayıcı motoru `runtime-open.inc` / `runtime-close.inc` ile özel kapsama alınır; Three.js ve Arena servisleri başlangıçta parametre olarak aktarılır. Ordu motoru ve bağımsız kare/çizim yardımcıları ES modülleridir; kalan entegre parçalar motorun özel kapsamını ve başlatma sırasını paylaşır. Normal oyunda dahili durum global alana yazılmaz. Eski QA araçları otomasyon modunda veya `?ktkQa=1` ile uyumluluk erişimi kullanabilir; yerleşik tarayıcı özellikleri değiştirilmez, navigasyon grafiğine `KTKRuntimeDebug.navigator` üzerinden erişilir. `runtime/update-game.js`, bağımsız `runtime/frame-pipeline.mjs` modülüne durum ve kare servislerini bağlar. Sırasıyla çevre (`render/environment-frame.js`), savaş zamanlayıcıları ve temas (`combat/player-combat-frame.js`), hareket (`runtime/player-movement-frame.js`), mermi/efekt (`runtime/projectile-effect-frame.js`), bot (`ai/arena-bot-frame.js`), ordu (`army/army-battle-frame.js`) ve maç/HUD zamanlaması (`runtime/match-frame.js`) çağrılır. Yeni sistem güncellemesini doğru aşamaya ekle; simülasyon dt ile maç saati clockDt ayrımını koru.

Sık kullanılan giriş noktaları: `ui/main-menu.js`, `ui/army-tactical-map-render.js`, `ui/army-tactical-map-lifecycle.js`, `combat/player-primary-attack.js`, `combat/player-contact-queries.js`, `ai/arena-target-selection.js`, `siege/tower-runtime.js`, `runtime/round-reset.js`, `runtime/animate.js`. Ordu çizim ve görünürlük iyileştirmeleri `render/` altında; Meydan görselleri ve kale geometrisi `maps/` altında. Kaynakları ararken önce `src/live/` ile sınırla; dağıtım HTML'leri ve arşivlerde yalnızca gerektiğinde ara.

### Oyuncu, modeller ve harita kaynakları
- Ortak bot sıfırlama: `ai/bot-recovery-state.js`; tur ve ölüm sonrası aynı navigasyon/savaş sıfırlamalarını kullanır. Kamera ve silah hareketi `render/player-camera-frame.js`, `render/player-viewmodel-frame.js`; fizik `runtime/player-movement-frame.js`.
- Bağımsız durum ve yaşam döngüsü: `runtime/player-state-factory.mjs`, `runtime/player-lifecycle.mjs`, `runtime/frame-state-factory.mjs`, `ai/bot-recovery-data.mjs`. Tarayıcı bağlantıları aynı sistemin `.js` dosyalarındadır.
- Kamera ve maç güncellemesi: `render/player-camera-system.mjs`, `runtime/match-frame-system.mjs`; canlı durum ve servisler adaptörlerden aktarılır. Saf temas geometrisi `runtime/player-contact-geometry.mjs`.
- Durum: `runtime/player-state.js`, `runtime/match-map-state.js`, `runtime/player-view-state.js`. Sınıf geçişi: `runtime/player-class-selection.js`. HUD: `ui/player-hud.js`.
- Birinci şahıs modelleri: `render/*-viewmodel.js`, `render/secondary-viewmodels.js`, `render/weapon-materials.js`, `render/viewmodel-initialize.js`. Sınıflar sırayla ayrı üretim fonksiyonlarına sahiptir.
- Oyuncu/bot tur sıfırlama: `runtime/player-life-reset.js`, `ai/arena-bot-round-reset.js`, `army/army-round-setup.js`; koordinatör `runtime/round-reset.js`.
- Üçüncü şahıs ortak rig: `render/character-model.js` koordinatörü ve `render/character-*.js` parça üreticileri; malzeme ve model bağımlılıkları parametrelerle aktarılır. Bot doğuşu: `ai/arena-bot-spawn.js`.
- Ortam: `render/renderer-setup.js`, `scene-lights.js`, `sky-and-atmosphere.js`; kale ve etkileşimli nesneler `maps/` altında. Kaynak dokular `render/*-texture*.js`.
- Bağımsız kare sistemleri: `runtime/player-movement-system.mjs`, `render/environment-frame-system.mjs`, `render/canvas-resize-system.mjs`, `render/speed-lines-system.mjs`; ilgili `.js` adaptörleri canlı servisleri bağlar. Odak sıfırlama ve pencere askıya alma: `runtime/input-focus-system.mjs`.
- Giriş: `runtime/mouse-input.js`, `keyboard-input.js`, `input-focus.js`, `window-focus.js`. Efektler: `render/particle-pool.js`, `combat-particles.js`, `ui/floating-damage.js`. Çim optimizasyonu `render/grass-*` altında; bağımsız kare ve çizim yardımcıları `.mjs` uzantılıdır.

### Ordu motoru (`src/live/army/`)
Ordu motoru gerçek ES modüllerinden (`battle-*.mjs`) oluşur; bağımlılıklar açık import/export ile tanımlıdır. Node.js giriş noktası `src/live/army/battle-api.mjs` (default export). Tek HTML dağıtımında `battle-open.inc` ve `battle-close.inc` aynı özel kapsamı korur; dağıtım aracı sadece `KTK_MODULE_ONLY` işaretli import/export satırlarını çıkarır. Savaş mantığı iki kez yazılmaz.

| İş | Dosya (battle- öneki) |
|---|---|
| Sınıf, formasyon ve sabitler | `config.mjs` |
| Durum oluşturma | `state.mjs` |
| Yakınlık, engeller ve formasyon yerleşimi | `spatial.mjs`, `obstacles.mjs`, `formations.mjs` |
| Emirler ve rota | `commands-and-routes.mjs` |
| Takım stratejisi, destek, komutan iletişimi | `team-planning.mjs`, `support-plan.mjs`, `withdrawal.mjs`, `communications.mjs`, `team-plan-update.mjs`, `squad-target-selection.mjs`, `commander-decisions.mjs` |
| Birlik hareketi ve bireysel davranış | `squad-movement.mjs`, `soldier-behavior.mjs` |
| Temas, mermi ve hasar | `projectile-contacts.mjs`, `damage-and-hit-resolution.mjs` |
| Sabit adımlı simülasyon, durum özeti | `simulation.mjs`, `soldier-update.mjs`, `morale-and-ranks.mjs`, `snapshot.mjs` |
| Dış API | `battle-api.mjs` |

