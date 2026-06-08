<div align="center">

# WorkSeal

**Sui Blockchain Üzerinde Merkezi Olmayan Freelance İş Yönetimi**

[![Sui Network](https://img.shields.io/badge/Network-Sui%20Testnet-4FC3F7?style=flat-square&logo=sui)](https://sui.io)
[![Move](https://img.shields.io/badge/Smart%20Contract-Move-blue?style=flat-square)](https://move-language.github.io/move/)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2016-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Expo](https://img.shields.io/badge/Mobile-Expo%20~54-000020?style=flat-square&logo=expo)](https://expo.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

[Uygulamayı Dene](#) · [Belgelere Git](#mimari) · [Hata Bildir](https://github.com/salihtore/WorkSeal/issues)

</div>

---

## 📋 İçindekiler

- [Proje Hakkında](#-proje-hakkında)
- [Özellikler](#-özellikler)
- [Mimari](#-mimari)
- [Teknoloji Yığını](#-teknoloji-yığını)
- [Akıllı Sözleşme](#-akıllı-sözleşme)
- [Frontend](#-frontend)
- [Mobil Uygulama](#-mobil-uygulama)
- [Kurulum](#-kurulum)
- [Kullanım](#-kullanım)
- [Güvenlik](#-güvenlik)
- [Lisans](#-lisans)

---

## 🚀 Proje Hakkında

**WorkSeal**, freelancer'lar ve müşteriler arasındaki iş anlaşmalarını blockchain teknolojisiyle güvence altına alan, tamamen merkezi olmayan bir iş yönetim platformudur. Sui blokzinciri üzerine yazılmış akıllı sözleşmeler sayesinde; ödeme güvencesi, şeffaf iş takibi ve bağımsız uyuşmazlık çözümü hiçbir aracıya gerek kalmadan sağlanır.

### Neden WorkSeal?

| Geleneksel Platformlar | WorkSeal |
|---|---|
| %5–20 komisyon alır | Sıfır platform komisyonu |
| Platformun kurallarına tabi | Sözleşme kurallara bağlı, değiştirilemez |
| Ödeme gecikmeler yaşanabilir | Onay sonrası anlık, otomatik ödeme |
| Uyuşmazlıkta platform hakem | Bağımsız, zincir üstü hakem mekanizması |
| Veriler merkezi sunucuda | Tüm veriler Sui blokzincirinde |

---

## ✨ Özellikler

### 🔐 Akıllı Sözleşme Tabanlı Escrow
- Müşteri ödemeyi sözleşmeye kilitler; freelancer teslim etmeden ödeme yapılamaz.
- Her milestone için ayrı onay ve ödeme akışı.
- Tüm işlemler değiştirilemez biçimde zincirde kayıtlıdır.

### 📌 Milestone Tabanlı Ödeme
- Sözleşmeler birden fazla aşama (milestone) ile oluşturulabilir.
- Her milestone için başlık ve SUI miktarı belirlenebilir.
- Freelancer, her aşama için kanıt linki ve notlar ekleyebilir.
- Müşteri kanıtı onaylarsa ödeme anında serbest bırakılır; reddederse freelancer yeniden gönderebilir.

### ⚖️ Bağımsız Hakem Sistemi
- Uyuşmazlık açıldığında zincir üstü hakem havuzundan **otomatik atama** yapılır.
- Hakem, müşteri ve freelancer ile ayrı özel mesajlaşma kanallarına sahiptir.
- Uyuşmazlık sonuçlanırsa hakem %2 komisyon alır, kalan ödeme kazanana gider.
- Admin veya atanmış hakem uyuşmazlığı sonlandırabilir.

### 💬 Zincir Üstü Mesajlaşma
- Tüm tarafların erişebildiği grup sohbeti.
- Hakem – müşteri özel kanalı.
- Hakem – freelancer özel kanalı.
- Tüm mesajlar zaman damgalı olarak blokzincirde saklanır.

### 📱 Mobil Uygulama (iOS & Android)
- **Google ile zkLogin** — cüzdan bilgisi gerekmez, tek tıkla giriş.
- Anlık bakiye görüntüleme, SUI transfer.
- Tam karanlık mod ve çoklu dil desteği.

### 🌐 Web Uygulaması
- Sui cüzdanıyla (dapp-kit) bağlanma.
- Sözleşme oluşturma ve yönetimi.
- Canlı iş listesi ve keşif sayfası.
- Escrow, fatura ve uyuşmazlık panelleri.

---

## 🏗️ Mimari

```
WorkSeal
├── contracts/          # Sui Move akıllı sözleşmeleri
│   ├── sources/
│   │   └── contracts.move   # Ana WorkSeal modülü
│   └── tests/
│       └── contracts_tests.move
│
├── frontend/           # Next.js 16 web uygulaması
│   └── src/
│       ├── app/        # App Router sayfaları
│       │   ├── (app)/  # Dashboard, contracts, escrow, disputes...
│       │   └── connect/
│       ├── components/ # Yeniden kullanılabilir UI bileşenleri
│       ├── hooks/      # useContracts, useContractDetails...
│       ├── contexts/   # Bildirim ve global state
│       ├── config/     # Sabitler ve ağ ayarları
│       └── types/      # TypeScript tip tanımları
│
└── mobile/             # Expo React Native uygulaması
    ├── app/
    │   ├── (tabs)/     # Ana sekmeler (dashboard, wallet, profile...)
    │   ├── contracts/  # Sözleşme detay ekranları
    │   └── wallet/     # Cüzdan işlemleri
    ├── components/     # AppBackground, ContractCard, TabBar...
    ├── constants/      # config.ts, theme.ts, translations.ts
    ├── lib/            # zklogin, wallet-store, sui-tx, sui-client
    └── hooks/          # Özel React hooks
```

### Veri Akışı

```
[Kullanıcı]
    │
    ├─── Web (Next.js) ──► @mysten/dapp-kit ──► Sui RPC
    │
    └─── Mobile (Expo) ──► zkLogin (Google) ──► Sui RPC
                                │
                         Enoki Prover API
                         (ZK Proof üretimi)
                                │
                    [WorkSeal Move Sözleşmesi]
                    Sui Testnet Blokzinciri
```

---

## 🛠️ Teknoloji Yığını

### Akıllı Sözleşme
| Teknoloji | Versiyon | Açıklama |
|---|---|---|
| Move | 2024 Edition | Sui'nin native akıllı sözleşme dili |
| Sui Framework | latest | Nesne modeli, coin, event sistemi |

### Frontend
| Teknoloji | Versiyon | Açıklama |
|---|---|---|
| Next.js | 16.2.4 | React tabanlı full-stack framework |
| React | 19.2.4 | UI kütüphanesi |
| TypeScript | ^5 | Tip güvenli geliştirme |
| TailwindCSS | ^4 | Utility-first CSS |
| @mysten/dapp-kit | ^1.0.4 | Sui cüzdan entegrasyonu |
| @mysten/sui | ^2.16.0 | Sui SDK |
| TanStack Query | ^5.99.0 | Sunucu durumu yönetimi |
| shadcn/ui | ^4.3.0 | Bileşen kütüphanesi |
| React Hook Form | ^7.72.1 | Form yönetimi |
| Zod | ^4.3.6 | Şema doğrulama |
| Lucide React | ^1.8.0 | İkon seti |

### Mobil
| Teknoloji | Versiyon | Açıklama |
|---|---|---|
| Expo | ~54.0.0 | React Native geliştirme platformu |
| React Native | 0.81.5 | Cross-platform mobil framework |
| Expo Router | ~6.0.23 | Dosya tabanlı yönlendirme |
| @mysten/enoki | ^1.0.8 | zkLogin için Enoki servisi |
| @mysten/sui | ^1.3.0 | Sui SDK |
| Zustand | ^4.5.2 | Global state yönetimi |
| i18next | ^23.10.1 | Çoklu dil desteği |
| React Native Reanimated | ~4.1.1 | Animasyon motoru |
| WalletConnect | ^2.23.9 | Sui cüzdan bağlantı altyapısı (ileride genişletilebilir) |
| Expo Secure Store | ~15.0.8 | Güvenli yerel depolama |

---

## 📜 Akıllı Sözleşme

WorkSeal sözleşmesi, **Sui Testnet** üzerinde `0x347761a22dd046d6c4b34b17a35fe388c644c8315bf5830d28bcf9429c4c4e86` adresinde yayınlanmıştır.

### Sözleşme Durumları

```
[0] Oluşturuldu ──► [1] Aktif (Finanse Edildi) ──► [2] Tamamlandı
                         │
                         ├──► [3] Uyuşmazlık ──► [2] Çözümlendi
                         │
                         └──► [4] İptal Edildi
```

### Temel Fonksiyonlar

| Fonksiyon | Yetkili | Açıklama |
|---|---|---|
| `create_contract` | Herhangi biri | Yeni iş sözleşmesi oluşturur |
| `fund_contract` | Müşteri | Sözleşmeyi finanse eder (escrow) |
| `take_job` | Freelancer | İşi üstlenir |
| `submit_milestone` | Freelancer | Milestone kanıtı gönderir |
| `approve_and_release_funds` | Müşteri | Onaylar ve ödemeyi serbest bırakır |
| `reject_milestone` | Müşteri | Kanıtı reddeder, yeniden gönderilebilir |
| `raise_dispute` | Taraflar | Uyuşmazlık açar, hakem atanır |
| `resolve_dispute_arbitrator` | Hakem | Uyuşmazlığı sonlandırır |
| `resolve_dispute_admin` | Admin | Admin yetkisiyle sonlandırır |
| `cancel_contract` | Müşteri | Boş/finanse edilmemiş sözleşmeyi iptal eder |
| `send_message` | Tüm taraflar | Grup mesajı gönderir |
| `send_private_message` | Hakem/Taraflar | Özel mesaj gönderir |
| `resume_contract_arbitrator` | Hakem | Askıdaki sözleşmeyi devam ettirir |
| `register_arbitrator` | Admin | Yeni hakem kaydeder |

### Olaylar (Events)

| Olay | Tetikleyen |
|---|---|
| `ContractCreatedEvent` | Sözleşme oluşturulduğunda |
| `ContractFundedEvent` | Escrow finanse edildiğinde |
| `PaymentReleasedEvent` | Milestone ödemesi yapıldığında |
| `MilestoneRejectedEvent` | Milestone reddedildiğinde |
| `DisputeRaisedEvent` | Uyuşmazlık açıldığında |
| `DisputeResolvedEvent` | Uyuşmazlık çözüldüğünde |
| `ArbitratorAssignedEvent` | Hakem atandığında |
| `ContractCancelledEvent` | Sözleşme iptal edildiğinde |
| `ContractResumedEvent` | Sözleşme devam ettirildiğinde |

---

## 🌐 Frontend

Next.js 16 ile App Router kullanılarak geliştirilmiş web uygulamasıdır. `@mysten/dapp-kit` ile Sui cüzdanlarına bağlanır.

### Sayfalar

| Route | Açıklama |
|---|---|
| `/` | Landing page — proje tanıtımı ve canlı iş sayacı |
| `/connect` | Cüzdan bağlama |
| `/(app)/dashboard` | Kullanıcı özeti ve genel görünüm |
| `/(app)/contracts` | Sözleşme listesi ve yönetimi |
| `/(app)/explore` | Açık iş listesi, iş keşfi |
| `/(app)/escrow` | Escrow yönetimi |
| `/(app)/disputes` | Uyuşmazlıklar ve hakem paneli |
| `/(app)/invoices` | Fatura ve ödeme geçmişi |
| `/(app)/arbitrator` | Hakem yönetim paneli |
| `/(app)/profile` | Kullanıcı profili |

### Frontend Kurulumu

```bash
cd frontend
npm install
npm run dev
```

Uygulama `http://localhost:3000` adresinde başlar.

---

## 📱 Mobil Uygulama

Expo SDK ~54 ile geliştirilmiş, iOS ve Android destekli mobil uygulamadır.

### Kimlik Doğrulama

#### zkLogin (Google ile Giriş)
Kullanıcı cüzdan bilgisine ihtiyaç duymadan Google hesabıyla giriş yapabilir. Arka planda:
1. Ed25519 ephemeral keypair ve nonce oluşturulur.
2. Google OAuth ile JWT alınır.
3. Mysten Labs Enoki Prover'dan ZK proof istenir.
4. Kullanıcıya deterministik bir Sui adresi hesaplanır.
5. Tüm session bilgileri `expo-secure-store` ile güvenli biçimde saklanır.

### Mobil Ekranlar

| Ekran | Açıklama |
|---|---|
| `login.tsx` | Google zkLogin giriş akışı |
| `dashboard.tsx` | Aktif sözleşmeler ve özet kartları |
| `contracts.tsx` | Sözleşme listesi, oluşturma ve detay |
| `wallet.tsx` | Bakiye, transfer ve testnet faucet |
| `explore.tsx` | Açık iş listesi ve başvuru |
| `profile.tsx` | Kullanıcı profili ve ayarlar |
| `invoices.tsx` | Fatura geçmişi |
| `support.tsx` | Destek ve SSS |

### Mobil Kurulum

```bash
cd mobile
npm install

# Android için
npm run android

# iOS için (macOS gerekir)
npm run ios

# Expo Go ile önizleme
npm start
```

> **Not:** `expo-go.apk` dosyası proje içinde mevcuttur. Bu dosyayı Android cihazınıza kurarak uygulamayı hızlıca test edebilirsiniz.

---

## ⚙️ Kurulum

### Ön Koşullar

- [Node.js](https://nodejs.org) >= 18
- [Sui CLI](https://docs.sui.io/build/install) (sözleşme dağıtımı için)
- [Expo CLI](https://docs.expo.dev/get-started/installation/) (mobil için)
- Android Studio veya Xcode (fiziksel cihaz yerine emülatör için)

### 1. Repoyu Klonlayın

```bash
git clone https://github.com/salihtore/WorkSeal.git
cd WorkSeal
```

### 2. Sözleşmeleri Derleyin (İsteğe Bağlı)

```bash
cd contracts
sui move build
sui move test
```

Sözleşmeyi Sui Testnet'e dağıtmak için:

```bash
sui client publish --gas-budget 100000000
```

### 3. Frontend'i Başlatın

```bash
cd frontend
npm install
npm run dev
```

### 4. Mobil Uygulamayı Başlatın

```bash
cd mobile
npm install
npm start
```

---

## 🗺️ Kullanım

### Müşteri Akışı

1. **Bağlan** — Cüzdanını bağla (web veya mobil).
2. **Sözleşme Oluştur** — İş başlığı, açıklama, son tarih ve milestone'ları belirle.
3. **Finanse Et** — Toplam bütçeyi escrow'a aktar (SUI).
4. **Milestone İncele** — Freelancer'ın teslim ettiği kanıtları gözden geçir.
5. **Onayla / Reddet** — Kanıtı onaylarsan ödeme otomatik yapılır; reddedersen yeniden gönderim istenir.
6. **Uyuşmazlık Açabilirsin** — Anlaşmazlık durumunda zincir üstü hakem devreye girer.

### Freelancer Akışı

1. **Keşfet** — Açık işleri filtrele ve incele.
2. **İşi Üstlen** — İstediğin iş için `take_job` çağır.
3. **Milestone Gönder** — Her aşama için kanıt linki ve notlar ekle.
4. **Ödeme Al** — Müşteri onayladıkça SUI bakiyene otomatik aktarılır.

### Hakem Akışı

1. Uyuşmazlık açıldığında otomatik atanırsın.
2. Her iki tarafla ayrı özel kanallarda iletişim kurabilirsin.
3. İnceleme sonrasında kazananı belirle; %2 komisyon otomatik hesabına aktarılır.

---

## 🔒 Güvenlik

- **Escrow Güvencesi**: Ödeme yalnızca müşteri onayıyla serbest bırakılır; fonlar asla kaybolmaz.
- **Yetki Kontrolleri**: Her fonksiyon gönderen adresini doğrular (`ENotAuthorized`).
- **Tekrar Ödeme Koruması**: `is_paid` bayrağıyla aynı milestone'un iki kez ödenmesi engellenir.
- **İptal Kuralları**: Finanse edilmemiş veya freelancer atanmamış sözleşmeler iptal edilebilir; aksi hâlde iptal yapılamaz (`ECancelNotAllowed`).
- **Nonce Doğrulama**: zkLogin akışında Google JWT nonce'u kriptografik olarak doğrulanır.
- **Güvenli Depolama**: Mobil oturum verileri `expo-secure-store` ile şifreli saklanır.

---

## 📄 Lisans

Bu proje MIT Lisansı kapsamında lisanslanmıştır. Detaylar için [LICENSE](LICENSE) dosyasına bakınız.

---

<div align="center">

**WorkSeal** — Freelance'i Güvene Kilitle 🔐


</div>
