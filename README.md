# Öğrenci Kulübü Web Sitesi Şablonu

**İlk adım.** Kurgusal örnek verileri yayımlamadan önce kendi kulübünüzün verisiyle değiştirin.

Kulübünüzü tanıtın, etkinlikleri takvime eklenebilir biçimde duyurun ve öğrencileri üyelik formunuza yönlendirin. Siteyi GitHub Pages'te ücretsiz yayınlayabilir, dönem değiştiğinde içeriği GitHub üzerinden güncelleyebilirsiniz.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/kulup-sitesi-sablonu/)

## 10 dakikada kurulum

1. Şablon deposunda **Use this template** → **Create a new repository** seçin. Kulübünüze uygun bir depo adı verin ve ücretsiz yayın için **Public** seçin. [Şablondan depo oluşturma](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
2. Deponun **Code** sekmesinde `docs/veri/` klasörünü açın. Aşağıdaki üç dosyayı sırayla açıp sağ üstteki kalem simgesine basın. Örnek değerleri değiştirin ve **Commit changes** ile kaydedin. Düz çift tırnakları ve nesneler arasındaki virgülleri koruyun. Son öğeden sonra virgül koymayın. Dosya bozulursa **Veri kontrolü** hatanın satırını, sütununu ve türünü (telefonun eğik tırnakları “ ”, sondaki fazla virgül, eksik virgül, tek tırnak) söyler. Etkinlik JSON’unu kontrol alanına yapıştırırsanız eğik tırnaklar ve sondaki virgüller otomatik onarılır; onarılmış metni kopyalayıp dosyaya yapıştırabilirsiniz.
   - **`kulup.json`** dosyasına kulüp adı, kısa ad, slogan, üniversite, açıklama ve iletişim e-postasını yazın. `renk` için `#4f46e5` gibi altı haneli bir kod kullanın. `sosyal` listesine `{"ad":"Instagram","url":"https://…"}` biçiminde bağlantı ekleyin veya listeyi `[]` bırakın. `uye_formu_url` alanına HTTPS form adresi yazın veya `null` bırakın. `yonetim_kurulu` listesi isteğe bağlıdır. Her kayıtta `ad` ve `gorev` bulunur.
   - **`etkinlikler.json`** dosyasında örnek bir etkinliği çoğaltın ve alanlarını değiştirin. Her `id` benzersiz olmalı. `tarih` için `2026-12-10`, saatler için `16:00` gibi değerler girin. Gün boyu etkinlikte `saat` ve `bitis_saat` alanlarına `null` yazın. Bitiş saati bilinmiyorsa `bitis_saat` alanını `null` bırakabilirsiniz. Kayıt bağlantısı yoksa `kayit_url` alanına `null`, etiket yoksa `etiketler` alanına `[]` yazın.
   - **`duyurular.md`** dosyasında duyuru başlıklarını `# Başlık` veya `## Alt başlık` ile yazın. Paragrafları boş satırla ayırın. Liste için `- Madde` veya `1. Madde`, vurgulama için `**kalın**`, bağlantı için `[bağlantı metni](https://…)` kullanın.
3. Yeni deponuzda **Settings** → **Pages** bölümünü açın. **Build and deployment** altında **Deploy from a branch** seçin. Dal olarak **main**, klasör olarak **/docs** seçip **Save** düğmesine basın. [GitHub Pages yayın ayarları](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. Yayın tamamlandığında **Settings** → **Pages** bölümündeki **Visit site** bağlantısını açın. Adres genellikle `https://KULLANICI-ADI.github.io/DEPO-ADI/` biçimindedir. Altbilgideki **Veri kontrolü** sayfasından yayımlanan dosyaları doğrulayın ve önizleyin.
5. İsterseniz kendi alan adınızı **Settings** → **Pages** → **Custom domain** bölümünden bağlayabilirsiniz. [GitHub Pages özel alan adı rehberi](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)

## Veri kontrolünde üç kullanım yolu

1. **Çevrimdışı kural modu.** Sayfa önbelleğe alındıktan sonra son alınan dosyaları kontrol edin, önizleyin, etkinlik notlarındaki tarihleri bulun veya kendi etkinlik JSON’unuzu doğrulayın.
2. **Claude'da aç.** Etkinlik notlarını girin. Hazır istem panoya kopyalanır ve Claude yeni sekmede açılır. Claude açılmazsa sayfadaki bağlantıyı kullanın. Pano izni yoksa seçilebilir istemi elle kopyalayın. Ücretsiz Claude hesabınızda istemi yapıştırıp gönderin.
3. **Claude’un yanıtını yapıştır.** Yanıtı notlarla birlikte doğrulayın. Araç biçim ve uzunluk hatalarını listeler, kaynak alıntısı veya tarihi doğrulanamayan öğeleri sayar ve kabul edilen etkinlikleri kopyalanabilir JSON olarak verir. Dosyada mevcut etkinlikler varsa çıktının dış köşeli parantezlerini kullanmadan, yeni nesneleri dosyanın kapanış köşeli parantezinden önce ekleyin. Nesneleri virgülle ayırın. Dosya `[]` ise çıktının tamamıyla değiştirin. Kaydedip Pages yayını güncellenince veri kontrolünü tekrar açın.

## Duyuru taslakları ve görev panosu

1. **Veri kontrolü → Duyuru taslağı** bölümünden bir etkinlik seçin. Instagram ve WhatsApp metinlerini, e-posta konusunu ve gövdesini düzenleyip kopyalayın. Aynı bölümde etkinlikten 7 gün ve 1 gün önceki tarihleri ve etkinlik sabahını görebilirsiniz.
2. İsteğe bağlı **Claude ile duyuruyu düzenle** bölümünden istemi kopyalayıp Claude’a gönderin. Yanıtı alana yapıştırıp doğrulayın. Kabul edilen alanlar düzenlenebilir taslaklara uygulanır. Tarih, saat veya yer kontrolünden geçmeyen alanlar sayılır ve mevcut metinleri korunur. Son metni paylaşmadan önce okuyun.
3. **Görev panosu** seçili etkinliği gösterir. Önerilen görevleri ekleyin veya kendi görevlerinizi oluşturun. Başlığı, sorumlu rolünü veya takma adını, son tarihi ve durumu düzenleyin. Son tarihi geçen açık görevlerde “Gecikmiş görev” yazısı görünür.
4. WhatsApp özetini kopyalayabilir, seçili etkinliğin görevlerini **.ics** olarak indirebilir veya tüm panoyu **gorevler.json** olarak aktarabilirsiniz. Takvim dosyasında her görev son gün İstanbul saatiyle 09.00’a eklenir ve 15 dakika önce alarm çalar. JSON’u isteğe bağlı olarak `docs/veri/gorevler.json` yolunda yayımlayın. Dosya, her öğesinde `id`, `etkinlik_id`, `baslik`, `sorumlu`, `son_tarih` (YYYY-AA-GG) ve `durum` (yapılacak, sürüyor, bitti) alanları olan bir dizidir. Görev kimlikleri etkinlik başına benzersiz olmalıdır.

Tarayıcı otomatik mesaj göndermez. Görev hatırlatmalarını almak için ICS dosyasını alarm destekleyen bir takvim uygulamasına aktarın.

## Gizlilik

Üye bilgilerini bu siteye veya depo dosyalarına yazmayın. Üye formu Google Forms veya Microsoft Forms gibi harici bir serviste barındırılır. KVKK aydınlatma metni kulübün sorumluluğundadır. Yönetim kurulunda yalnızca adının yayımlanmasına izin veren kişilere yer verin.

Notlar ve yanıtlar tarayıcıda işlenir. **Notlarımı, yanıtımı ve görev panomu bu tarayıcıda sakla** kutusu, etkinlik notlarını, Claude etkinlik yanıtını ve yerel görev düzenlemelerini saklar. **Verilerimi sil** yerel kopyayı ve oturumdaki düzenlemeleri siler; yayımlanan görevler depodan okunabilir. Pano alanlarına telefon veya e-posta yerine takma ad ya da rol yazın. Claude’a yapıştırıp gönderdiğiniz notları Claude işler. Etkinlik taslaklarını kişisel verilerden arındırın.

## Yerel çalıştırma

Depo kökünde `python3 -m http.server -d docs` komutunu çalıştırıp `http://localhost:8000/` adresini açın. Veri kontrolü `/kontrol.html` adresindedir.

Node.js 22 ile testleri `npm test` çalıştırır. JavaScript söz dizimini bütün dosyalarda denetlemek için `for dosya in docs/*.js docs/lib/*.js; do node --check "$dosya" || exit; done` çalıştırın.

## Sınırlamalar

- GitHub Pages yayın işlemi tamamlandıktan sonra çevrimiçi yenileme güncel dosyaları alır. Çevrimdışı kullanım ilk başarılı önbelleklemeden sonra çalışır ve son alınan dosyaları gösterir.
- Etkinlik saatleri İstanbul saatiyle ve aynı gün içinde girilir. ICS indirmesi bir anlık kopyadır. Etkinlik değişince güncel dosyayı yeniden indirin.
- Claude yanıtı ve kaynak notlar ayrı ayrı en fazla 100.000 karakter olabilir. Kaynakta yıl, ay ve gün açıkça bulunmalı. Örnek tarih biçimleri `2026-12-10`, `10.12.2026` ve `10 Aralık 2026`. Claude çıktısındaki yer, saat ve diğer ayrıntıları yayımlamadan önce kontrol edin.
- Duyurular tanımlanan Markdown alt kümesini kullanır. HTML etiketleri metin olarak gösterilir. Duyurularda HTTPS ve e-posta bağlantıları kullanılabilir.

## Gerekli bilgiler

Yok.
