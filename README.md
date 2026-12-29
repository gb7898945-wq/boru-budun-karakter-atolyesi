# Börü Budun — Karakter Atölyesi

Bu depo, Börü Budun ana oyunundan ayrılmış **bağımsız karakter atölyesi başlangıç kopyasıdır**.

## Şu an ne var?

- Mevcut K3 karakter/iskelet ve hareket denemesi (kaynak sürüm: v43).
- Dur/Yürü/Koş animasyon kaynakları.
- K3 dövüş hareketleri, el/parmak ve kavrama kodu.
- Film/esneme ve teşhis araçları.
- Karakter gövde verileri, B2/B3 hedefleri ve gerekli model dosyaları.
- Çalışma ve karar hafızasının atölyeyle ilgili belgeleri.

## Önemli sınır

Bu paket **tam teşekküllü, genel amaçlı bir 3B rigging/animasyon editörü değildir**. Mevcut K3'ün çalıştırılabilir başlangıç tabanıdır. Kemik/ağırlık boyama, genel amaçlı IK hedef düzenleme, her türlü nesne için görsel kavrama editörü ve yeni hareket oluşturma arayüzü henüz tamamlanmış özellikler olarak sunulmaz. Bunlar sonraki geliştirme aşamalarının hedefidir.

K3 v43, kaynak projede telefonla son onayı almamış durumdaydı. Bu kopya da telefon testinden geçmiş sayılmaz.

## Telefonda açma

1. Depoyu GitHub'a yükle.
2. Depo ayarlarında **Settings → Pages** bölümünü aç.
3. Kaynak olarak `Deploy from a branch`, dal olarak `main`, klasör olarak `/ (root)` seç.
4. Yayınlanan GitHub Pages bağlantısını Android telefonda aç.

İlk açılışta internet gerekir: Three.js 0.160.0, HTML içindeki import map ile jsDelivr CDN üzerinden yüklenir.

## Geliştirme ilkeleri

- Ana Börü Budun oyun deposu bu depodan bağımsız kalır.
- Değişiklikler önce bu depoda yapılır.
- Telefon testi ve kullanıcı onayı olmadan hiçbir iş tamamlandı sayılmaz.
- Tek görev, tek onay; test edilmemiş şey test edilmiş gibi sunulmaz.
- Kullanıcının beğenmediği/başarısız bulduğu yöntemler `docs/KARARLAR.md` içinde ders olarak korunur.

## Kaynak ve lisans

- `model/` içindeki Rocketbox tabanlı GLB varlıkları için `model/KAYNAK.md` dosyasına bak.
- `atolye/model/` içindeki MPFB2/MakeHuman hedefleri ve kol ağırlıkları için `atolye/model/LISANS_CC0.md` dosyasına bak.
- Three.js 0.160.0, HTML import map üzerinden CDN'den yüklenir.

## Depo adı önerisi

`boru-budun-karakter-atolyesi`
