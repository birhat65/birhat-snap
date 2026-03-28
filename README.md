# Birhat Snapchat Viewer v4

Bu sürümde:
- tek Discord butonu bırakıldı
- profil kartı güçlendirildi
- public stories ve videolar ayrı blokta gösteriliyor
- kartlara tıklayınca içerik modal içinde açılıyor
- ziyaretçi sayacı eklendi
- telefon görünümü daha düzenli hale getirildi
- Render için `PORT` ve `0.0.0.0` ayarı hazır

## Önemli not
Bu proje yalnızca **public Snapchat profile** kullanımına göre hazırlanmıştır.
Gerçek takipçi, story ve video verileri için Snap'in resmi erişimi gerekir.
`MOCK_MODE=true` iken örnek veriler gösterilir.

## Kurulum
```bash
npm install
```

`.env.example` dosyasını `.env` olarak kopyala ve istersen düzenle:

```env
PORT=3000
MOCK_MODE=true
SNAP_ACCESS_TOKEN=
DISCORD_INVITE_URL=https://discord.gg/v24yxhDADK
SITE_NAME=Birhat Snapchat Viewer
SITE_URL=http://localhost:3000
```

## Çalıştırma
```bash
npm start
```

Tarayıcıda aç:
```text
http://localhost:3000
```

## Herkesin kullanabilmesi için
1. GitHub'a yükle
2. Render'a bağla
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Deploy et


## Bu sürümde
- Premium v4 tasarımı korunur.
- Username yazınca hızlı profil açma görünümü gelir.
- Public Snapchat URL yapıştırılırsa içerik alanında canlı bağlantı görünümü açılır.
- Canlı API sonuçları için .env içinde SNAP_ACCESS_TOKEN gerekir.
