# Börü Budun — Karakter Atölyesi (sürüm 0.1)

Bağımsız yeni proje. 0 TL, yalnız Android telefon.

## Telefonda yayınlama
1. Dosyaları indir.
2. Chrome'da github.com → New repository → ad: `boru-budun-atolye` → **Public** → Create.
3. "uploading an existing file" (veya Add file → Upload files) → 5 dosyayı birlikte seç → Commit changes. Alt klasör yok.
4. Settings → Pages → Source: Deploy from a branch → `main`, `/ (root)` → Save.
5. Birkaç dakika sonra: `https://KULLANICIADI.github.io/boru-budun-atolye/`

İnternet gerekir (three.js 0.170.0, jsDelivr'den yüklenir).
Güncellemede eski sürüm görünürse adresin sonuna `?x=2` ekle.

## Ana teknik kararlar (onaysız değişmez)
- three.js 0.170.0, sade HTML + JavaScript, derleme adımı yok, GitHub Pages.
- Karakter kodla üretilir: tek iskelet (17 kemik), skinli parçalar.
- Karakter kaydı: JSON (ayarlar). Dışa aktarma: GLB.
