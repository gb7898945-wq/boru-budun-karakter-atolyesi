# DURUM — Börü Budun Karakter Atölyesi

## Projenin amacı
Börü Budun ana oyunundan bağımsız, Android telefonda kullanılabilen bir karakter üretim, düzenleme, hareket, kavrama ve teşhis atölyesi geliştirmek.

Ana oyun deposu bu çalışmanın dışında tutulur. Bu depo bağımsız geliştirme alanıdır.

## Başlangıç noktası
- Kaynak: Kullanıcının sağladığı `B-r-budun-main (21).zip`.
- Başlangıç kodu: mevcut K3 atölye sayfası, `?v=43`.
- Bu paket yalnız K3'ün çalışması için gereken dosya ve bağımlılıkları içerir.
- K3 v43 kaynak projede telefonla onaylanmış değildir. Bu depoda da test edilmemiştir.
- Bu paket henüz genel amaçlı tam teşekküllü bir 3B editör değildir.

## Ana hedefler
1. Karakter gövdesi, kemik hiyerarşisi ve skinning düzenleme.
2. Bölge seçimi ve deformasyon düzeltme.
3. Hareket oluşturma/düzenleme ve hareketler arası regresyon testi.
4. IK tabanlı el/ayak hedefleri.
5. Kılıç, yay, ok, kalkan ve gelecekteki nesneler için ortak kavrama/bağlama sistemi.
6. Kırmızı/sarı teşhisleri anlaşılır şekilde gösterme ve düzeltme öncesi/sonrası karşılaştırma.
7. Android dokunmatik ekran ve telefon performansı önceliği.
8. SINAPS: olumlu/olumsuz kullanıcı geri bildirimlerinden ders çıkarma.

## Aktif görev
- [x] Ana oyundan ayrı bir başlangıç paketi oluşturuldu.
- [ ] Yeni GitHub deposuna yükleme ve Pages açılışı.
- [ ] Android telefonda mevcut K3 başlangıç sayfasını test etme.
- [ ] Mevcut mimariyi haritalama ve hedef atölye mimarisini planlama.
- [ ] Kullanıcı onayından sonra ilk geliştirme görevi.

## Test durumu
- Dosya/bağımlılık seçimi kaynak kod ve yerel dosya referanslarından çıkarıldı.
- Paket içindeki yerel modül ve veri dosyası yolları ayrıca doğrulanacak.
- Tarayıcıda çalıştırma ve Android telefon testi yapılmadı.
- “Çalıştı” onayı yok.

## Değişmez çalışma kuralları
- Ana Börü Budun deposuna dokunulmaz.
- Her seferinde tek görev yapılır.
- Kod değişikliği öncesi hedef ve test planı açıklanır.
- Kullanıcı açıkça onaylamadan dosya değiştirilmez.
- Telefon testi yapılmadan telefon uyumlu/çalışıyor denmez.
- Kullanıcının onayı olmadan sonraki göreve geçilmez.
- Kullanıcının olumlu ve olumsuz geri bildirimleri gerekçeleriyle `docs/KARARLAR.md` dosyasına işlenir.
