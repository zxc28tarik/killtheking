# YT-02 — Tutarlı savaş kuralları ve sınıf kimliği

Başlangıç: 144482b, YT-01 açık kabul işleri YT-02 sonuna ertelendi (kullanıcı talebi). Kapsam CR-0001, 0003, 0010–0018, 0065–0068, 0070–0071, 0075.

YT-02A / CR-0068: güncel selectClass atış damgalarını korurken attackCooldown ve shieldParryCooldown sıfırlıyordu. Can oranı ve ordu sınıf kilidi korunarak iki sıfırlama kaldırıldı; mevcut süreler ve yeni maç reseti değişmedi. Anlık sınıf değişimi korunuyor. Yeni test gerçek handler'ı VM ortamında tekrarlı sınıf değişimi, can oranı, iki bekleme, atış damgaları, diğer beklemeler, ordu kilidi ve canonical eşitlik için çalıştırır. CI/gerçek maç doğrulaması açık.

İkinci inceleme: sınıf değişiminin yarıda kalan animasyonu iptal etmesi mevcut davranış olarak korundu; yeni gecikme, tuş, hasar veya bot politikası eklenmedi. Diğer temas, görüş, yeniden doğuş ve sınıf tercihleri için gerçek karşılaşma ölçümü gerekir. YT-01 çıktılarını YT-02 kapanışında kontrol et.
