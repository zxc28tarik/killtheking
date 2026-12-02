
window.addEventListener('error', function(event) {
  const message = String((event.error && event.error.message) || event.message || '');
  if (!/WebGL context|THREE.WebGLRenderer|ReferenceError|is not defined/i.test(message)) return;
  if (document.getElementById('ktk-startup-error')) return;
  const overlay = document.createElement('div');
  overlay.id = 'ktk-startup-error';
  overlay.setAttribute('role', 'alert');
  overlay.style.cssText = 'position:fixed;z-index:999999;top:50%;left:50%;transform:translate(-50%,-50%);width:min(560px,calc(100% - 32px));background:#141a2c;color:white;border:2px solid #f59e0b;padding:24px;border-radius:12px;font:16px/1.6 system-ui';
  const title = document.createElement('strong');
  title.textContent = 'Kill the King — Oyun başlatılamadı';
  const info = document.createElement('p');
  info.textContent = /WebGL/i.test(message) ?
    '3B grafik başlatılamadı. HTML dosyasını indirip güncel Chrome veya Edge ile açın ve donanım hızlandırmasını etkinleştirin.' :
    'Bir oyun kodu hatası oluştu. GitHub’daki en güncel oynanabilir HTML sürümünü deneyin.';
  const details = document.createElement('code');
  details.textContent = message.slice(0, 400);
  overlay.append(title, info, details);
  document.body.appendChild(overlay);
});
