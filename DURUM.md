# Durum

## Kural
Kullanıcı bir görevin çalıştığını söylerse doğrudan sıradaki görev yapılır; yalnız işaret koymak için DURUM.md gönderilmez. Yeni görevle gelen DURUM.md onaylananı işaretler, yenisini "onay bekliyor" gösterir. Kod dosya olarak teslim edilir.

## Görevler
- [ ] 1. Temel atölye: görüntüleme, düzenleme, poz, kayıt — **onay bekliyor**
- [ ] 2. Omuz, kalça, boyun birleşimleri: kesintisiz tek gövde yüzeyi
- [ ] 3. El parmakları, parmak kemikleri, ayak biçimi
- [ ] 4. Yüz düzenleme: göz, ağız, kaş, burun biçimi; saç
- [ ] 5. Sol/sağ ayrı uzuv düzenleme, eklem açı sınırları
- [ ] 6. IK ve kılıç, kalkan, yay kavraması
- [ ] 7. Animasyon: anahtar poz, zaman çizelgesi, GLB'ye animasyon
- [ ] 8. Deformasyon testleri (hacim, esneme, iç içe geçme)
- [ ] 9. Deri dokusu, kıyafet; çevrimdışı kullanım
- [ ] 10. Gerçekçi insan modeli (CC0 gövde, deri, göz, kaş, kirpik, saç) — **onay bekliyor**
- [ ] 11. Erkek ve kadın temel modeli (Gövde sekmesinde seçim) — **onay bekliyor**
- [ ] 12. Ağ (topoloji) görünümü ve noktadan itme/çekme — **onay bekliyor**
- [ ] 13. Performans için düşük çokgenli ağ seçeneği (Ağ sekmesi) — **onay bekliyor**
- [ ] 14. Doku belleği: gerektikçe yükleme ve küçültme — **onay bekliyor**
- [x] 15. Düşük çokgenli ağ açılışta varsayılan
- [x] 16. Göz ağı sadeleştirme (meshoptimizer, 2.040 → 816 üçgen)
- [ ] 17. Anatomi: dokuz bölgesel kas sürgüsü (Kas sekmesi) — **onay bekliyor**
- [ ] 18. Vücut biçimi: ölçü hedefleri (Biçim sekmesi) ve Göktürk hazır tipleri — **onay bekliyor**
- [ ] 19. Yüz biçimi: 23 yüz sürgüsü ve Göktürk yüzü (Yüz sekmesi, MakeHuman CC0) — **onay bekliyor**
- [ ] 20. Kodla üretilen Göktürk donanımı: kılıç, kalkan, yay, sadak, miğfer, kemer (Poz sekmesi); döneme uygunluk için kaftan, çizme, lamel miğfer, kın eklendi — **onay bekliyor**
- [ ] 21. Vücut oranları: Oran sekmesi (eski Uzuv) + 9 yeni MakeHuman CC0 sürgüsü, atlı savaşçı oranı — **onay bekliyor**
- [ ] 22. Kas büyüklüğü: mevcut Kas sekmesine ana sürgü ve atlı okçu kası düğmesi — **onay bekliyor**
- [ ] 23. Anatomik kas şekillenmesi: dirsek, kol, kalça ve diz hareketiyle pazu, ön kol, omuz, uyluk, baldır şişmesi (Poz sekmesi) — **onay bekliyor**
- [ ] 24. Üçgen yoğunluğu sürgüsü (Ağ sekmesi, her şey) ve 0,1–75 yaş sürgüsü (çocuk hep giyinik, silahsız; 1 yaş altı oturur) — **onay bekliyor**
- [ ] 25. Aylık yaş sürgüsü, yumuşak oturma geçişi; çocukta tam örten kalıp giysi ve baş/gövde/kol/bacak/yüz düzenleme — **onay bekliyor**
- [ ] 26. Yaşa uygun insan modeli: çocukta ayrıntısız manken ağı (ten üçgenleri kaldırılır), ayrı kıyafet ağları ve göster/gizle, Cilt sekmesi. Yaş şekilleri MakeHuman CC0 yaş hedefleri — **onay bekliyor**
- [ ] 27. Donma düzeltmesi: sürgü kayarken hafif önizleme, bırakınca tam ayrıntı — **onay bekliyor**
- [ ] 28. Ağ çizgileri ve nokta düzenleme tüm yüksek yoğunluklarda; kamera çok yakına iner — **onay bekliyor**
- [ ] 29. Yağ sekmesi (bölgesel yağ), kas belirginliği, eklem düzeltme ve hacim koruma (Poz). Kas kütlesi, kilo, kemik oranları zaten vardı — **onay bekliyor**
- [ ] 30. Gerçekçilik: film tonlaması, oda yansıması, cilt gözenek kabartması, varsayılan tam ağ — **onay bekliyor**
- [ ] 31. Yüz sistemi: İfade sekmesi (34 MakeHuman CC0 ifade hedefi, yaklaşık FACS AU, hazır ifadeler, kırpma, bakış, konuşma, göz kemikleri, simetri), dudak sürgüleri, doğal asimetri — **onay bekliyor**
- [ ] 32. İki katlı sekme düzeni (Beden, Yüz, Savaşçı, Atölye), açılır bölümler, paneli büyütme — **onay bekliyor**
- [ ] 33. Alt panel sürükleyerek istenen ölçüde açılıp kapanır — **onay bekliyor**
- [ ] 34. Hareket grubu: parmak kemikleri (CC0 ağırlık), FK, el/ayak/gövde IK, zemine oturma, animasyon harmanlama, BVH aktarımı, ağırlık boyama — **onay bekliyor**
- [ ] 35. Gerçekçi cilt (js/cilt.js): deride ışık süzülmesi, oyuk gölgesi, bölgesel parlaklık, dokudan yüzey ayrıntısı, yaşa bağlı kırışıklık. Eskiyle karşılaştırma: adrese ?cilt=eski — **onay bekliyor**
- [ ] 36. Modüler giysi: gerçek model tunik, uzun giysi, deri ayakkabı (CC0, ortak iskelet, alttaki teni gizleme) — **onay bekliyor**
- [ ] 37. Performans ölçümü (js/olcum.js): FPS, kare süresi, çizim çağrısı, üçgen, bellek — **onay bekliyor**
- [ ] 38. Doku sıkıştırma: 8 deri dokusu KTX2 (ETC1S); eskiyle karşılaştırma ?doku=eski — **onay bekliyor**
- [ ] 39. Giysi doku atlası: üç giysi tek doku, tek malzeme, tek çizim çağrısı; FPS kutusu düğmeden aşağı alındı — **onay bekliyor**
- [ ] 40. Ekipman bağlantı noktaları (js/soket.js); kemer ve asılı parçalar kıyafetin dışında — **onay bekliyor**
- [ ] 41. Göktürk hazır tipleri kıyafet ve donanımıyla birlikte gelir — **onay bekliyor**
- [ ] 42. İç içe geçmeyi önleme: kın, yay, sadak bacağa ve eteğe göre dışa açılır (js/carpisma.js) — **onay bekliyor**
- [ ] 43. İç içe geçmeyi önleme: kılıç ve kalkan gövde ve bacaktan uzak durur — **onay bekliyor**
- [ ] 44. Eklem çökmesi: dirsek ve dizde çift kuaterniyon deri bağlama (js/eklem.js); omuz-kalça çözülmedi; eskiyle karşılaştırma ?eklem=eski — **onay bekliyor**
- [ ] 45. Biçim hedefleri gerektikçe hazırlanır: ifade hedefleri yalnız İfade sekmesinde ya da etkin ifadede, kas hedefleri yalnız poz sürgüsü oynayınca; açılış ve sürgü bırakma hızlanır, bellek azalır — **onay bekliyor**
- [ ] 46. Çizim çağrısı azaltma: aynı yere takılı, aynı malzemeli donanım parçaları tek ağda birleşir (tam donanımda 104 → daha az) — **onay bekliyor**
- [ ] 47. Ek kemikler (js/iskelet.js): köprücük, ayak ucu, ön kol burulma, omuz-kalça-bel-göğüs-boyun ara kemikleri; bükülünce çökme azalır; eskiyle karşılaştırma ?iskelet=eski — **onay bekliyor**
- [ ] 48. Çökme düzeltmesi: kalça geçişi genişletildi (kalça ara kemiği kaldırıldı), omuz, bel, göğüs ve ayak bileğinde ağırlık yumuşatma — **onay bekliyor**
- [ ] 49. K3.1 anatomik eklem deformasyonu: köprücük/omuz ritmi artırıldı, kalçada poza bağlı hacim morph'u (js/k31.js); Poz sekmesinde eski/yeni düğmesi ve A–F pozları; eskiyle karşılaştırma ?k31=eski — **onay bekliyor**
- [ ] 50. K3.2 deformasyon iyileştirmesi: kalça ve koltuk altında kenar boyu gevşetme morph'u, giysiye aktarım, kın/sadak çarpışması morph'u görür; Poz düğmesi ESKİ / K3.1 / K3.2 (?k31=eski, ?k32=eski) — **onay bekliyor**

## Teslim kuralı
Her teslimde hangi dosyanın nereye yükleneceği tıklanır klasör bağlantısıyla verilir (ana sayfa dahil) ve atölye bağlantısı her zaman eklenir.
- Yükleme (ana klasör): https://github.com/gb7898945-wq/boru-budun-karakter-atolyesi/upload/main
- Yükleme (js): https://github.com/gb7898945-wq/boru-budun-karakter-atolyesi/upload/main/js
- Yükleme (model): https://github.com/gb7898945-wq/boru-budun-karakter-atolyesi/upload/main/model
- Yükleme (doku): https://github.com/gb7898945-wq/boru-budun-karakter-atolyesi/upload/main/doku
- Depo ana sayfası: https://github.com/gb7898945-wq/boru-budun-karakter-atolyesi
- Atölye: https://gb7898945-wq.github.io/boru-budun-karakter-atolyesi/
