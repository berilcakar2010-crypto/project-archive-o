# PROJECT ARCHIVE
Hesap açmadan, tek ortak parolayla girilen, 30 dakika gecikmeli, özel mektuplaşma uygulaması (React + TypeScript + Vite + Supabase, PWA).

## 0. Gerekenler
Node.js 20 veya üstü (https://nodejs.org), GitHub, Supabase ve Vercel hesapları.

## 1. Supabase
1. https://supabase.com → **New project**. Veritabanı parolasını sakla.
2. **SQL Editor** → `supabase/migrations/20261230000000_init.sql` dosyasının tamamını yapıştır → **Run**. (Bir kez.)
3. **Authentication → Sign In / Providers**: **Allow anonymous sign-ins** AÇIK, **Allow new users to sign up** AÇIK (anonim oturum için), **Email** sağlayıcısı KAPALI.
4. Kullanıcı oluşturmana gerek yok.
5. **SQL Editor**'da `supabase/set_password.sql` içindeki parolayı değiştirip çalıştır (en az 14 karakter; dört rastgele kelime iyi olur).
6. **Project Settings → API (API Keys)**: Project URL ve **anon / publishable** anahtarı al. `service_role` / secret anahtarı hiçbir yere koyma.

## 2. Bilgisayarında çalıştır
```bash
cd project-archive
npm install
cp .env.example .env      # Windows PowerShell: copy .env.example .env
# .env içine URL ve anon anahtarı yaz
npm test                  # güvenlik testleri
npm run dev               # http://localhost:5173
```

## 3. GitHub
GitHub'da **private** ve boş bir repo aç, sonra:
```bash
git init
git add .
git status                # listede .env OLMAMALI
git commit -m "Project Archive"
git branch -M main
git remote add origin https://github.com/KULLANICI/project-archive.git
git push -u origin main
```

## 4. Vercel
1. https://vercel.com → **Add New → Project** → repoyu seç (Framework: Vite).
2. **Environment Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. **Deploy**. Değişken değiştirirsen yeniden deploy et.
4. Supabase **Authentication → URL Configuration → Site URL** alanına Vercel adresini yaz.

## 5. PWA kurulumu
- Android / masaüstü Chrome, Edge: adres çubuğundaki **Install** simgesi veya menü → Install app.
- iPhone / iPad: Safari → Paylaş → **Ana Ekrana Ekle**.

## Nasıl korunuyor?
- **Parolayı bilen herkes, teslim edilmiş bütün mektupları ve eklerini okur.** Parolayı yalnızca güvendiklerine ver.
- Kayıt ve e-posta yok. Her cihaz arka planda adsız bir oturum alır; parola doğrulanmadan hiçbir veri verilmez.
- Takma adlar doğrulanmaz: parolayı bilen biri istediği adı yazabilir.
- Taslaklar ve bekleyen mektuplar yalnızca yazıldığı cihazda görünür. Tarayıcı verisi silinirse o cihazın taslakları kaybolur; teslim edilen mektuplar kalır.
- Parola veritabanında bcrypt özeti olarak durur. Girişten sonra 12 saat geçerlidir.
- Cihaz başına 5, toplamda 30 yanlış deneme / 15 dakika → kilit. Biri bunu kullanarak girişi geçici olarak kilitleyebilir.
- Birini çıkarmak için parolayı değiştir (`set_password.sql`); herkes yeniden girer.
- Supabase proje sahibi panelden her şeyi görebilir. Uçtan uca şifreleme yok.
- Supabase anonim girişlere IP başına hız sınırı uygular; okul ağı tek IP kullanıyorsa aynı anda çok kişi girmeye çalışınca takılabilir.

## Test durumu
| Ne | Nasıl test edildi |
|---|---|
| RLS, gecikmeli teslimat, depo politikaları, kilit | Gerçek migration, PostgreSQL (PGlite) üzerinde; Supabase auth/storage şemaları taklit edildi. 30 dakika, zaman damgaları geri alınarak sınandı |
| Giriş, taslak, gönderme, geri sayım, foto, ses oynatma, mobil genişlik | Chrome, **sahte** bir Supabase sunucusuna karşı |
| Gerçek Supabase, Vercel, mikrofon kaydı, gerçek telefon, PWA kurulumu | **Henüz test edilmedi** |

### Kurulumdan sonra kontrol listesi
- [ ] Parolayla iki farklı cihazdan giriliyor; yanlış parola reddediliyor
- [ ] Fotoğraf + ses ekli mektup gönder, gönderenin tarayıcısını kapat
- [ ] Alıcıda 30 dakika dolmadan hiçbir şey görünmüyor; dolunca (en geç ~20 sn içinde) geliyor
- [ ] Ekler açılıyor, ses çalıyor, mikrofon kaydı çalışıyor
- [ ] Sayfayı yenileyince veriler duruyor; telefonda düzen düzgün

## Ücretsiz plan notları
- Supabase Free projeleri yaklaşık 1 hafta az etkinlikte duraklatılır; panelden **Resume project** ile açılır.
- Dosya alanı 1 GB. Dosya başına sınır 20 MB.
- Ücretsiz planda otomatik yedeğe güvenme; önemli mektupların yedeğini al.
