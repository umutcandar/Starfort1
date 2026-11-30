# Starfort — Legend Online Classic

Wartune Ultra / Legend Online Classic ruhunda geliştirilmiş, **PixiJS 8 (WebGL 2.5D)** ve **GSAP 3** destekli, tam ekran tarayıcı ve mobil PWA RPG oyunu.

## Çalıştırma

Proje klasöründe yerel sunucuyu başlat ve [http://127.0.0.1:4173/](http://127.0.0.1:4173/) adresini aç:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Kurulum veya derleme adımı (Node/npm) gerekmez; tüm motor ve kütüphaneler (`vendor/pixi.min.mjs`, `vendor/gsap.mjs`) yerel olarak paketlenmiştir.

## Mimari ve Özellikler

- **PixiJS 8 2.5D Şehir & Savaş Motoru (`city-stage.mjs`, `battle-stage.mjs`):**
  - Şehirde 60fps paralaks kamera, fırın kıvılcımları, akademi mana halkaları, savaş kapısı portal girdabı ve şelale sisi.
  - Savaş alanında WebGL karakter katmanları, kanat/kalkan/peri auraları, asker mangası dizilimi, uçan ok/yıldırım/kılıç efektleri, kamera sarsıntısı ve kesintisiz yüzen hasar sayıları.
- **Three.js Gerçek 3D Kahraman (`hero-battle.mjs`, `hero-models.mjs`, `scene-light.mjs`):**
  - Savaş sahasında PixiJS 2.5D sprite yerine GLTF animasyonlu Sarvenik modeli (idle/attack/guard/defeat) ile gerçek zamanlı 3B kahramana geçiş.
  - Tam ekran 3B sahnesi: studio ışıklandırması, toprak gölgesi, saldırı/efekt animasyonları, kamera sarsıntısı ve düşman/hero koordinasyonu. GLB yoksa prosedürel kahraman fallback'i.
- **Akıllı Stüdyo Kesim İşlemcisi (`cutout.mjs`):** Kahraman görsellerinin (`hero-*.jpg`) koyu arka planlarını kenar duyarlı taşma algoritmasıyla şeffaf hale getirir.
- **GSAP 3 Zaman Çizelgesi (`vendor/gsap.mjs`):** Saldırı koreografisi, QTE zamanlama imleci, uçan altınlar ve UI animasyonları.
- **Web Audio Lookahead Ses Motoru (`audio.mjs`):** Şehir ve savaş müzikleri ile dinamik sıkıştırmalı (compressor) prosedürel ses efektleri.
- **Derin RPG Sistemleri (`data.mjs`, `engine.mjs`):** 3 sınıf (Şövalye, Büyücü, Okçu), QTE & Öfke sistemi, Yanık/Zehir/Kalkan/Zayıflatma durum etkileri, Demirci (+20, Taş, Efsun, Eritme, Mitik Sentez), Kışla (4 birlik sınıfı + Yıldız evrimi), Akademi, Çiftlik, Kanatlar, Binekler, Kostümler, Periler (Sylph), Yıldız Falı, Rünler, Yetenek Ağacı, Sınıf Terfisi, Lonca & Lonca Savaşı, Tekli Zindanlar, 5 Odalı Keşif, Yeraltı Labirenti, Dünya Boss'u, Dış Dünya Madenleri, Arena ve Savaş Bileti.
