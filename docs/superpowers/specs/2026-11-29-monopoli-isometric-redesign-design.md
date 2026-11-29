# Desain Rombakan Tampilan Monopoli TL 2016 (Isometrik 2.5D)

Tanggal: 2026-11-29  
Status: Siap disetujui user (lolos builder check)  
Komponen Terkait: `src/components/MonopoliBoard.jsx`, `src/lib/monopoliMotion.js`, `src/styles/global.css`

---

## 1. Tujuan & Alasan (Intent & Why)

Layar gameplay `MonopoliBoard.jsx` saat ini merender seluruh 40 petak sekaligus dalam grid 2D datar `11x11`. Di layar HP portrait (`375px-412px`), teks nama petak menyusut sampai `5.5px` dan pion avatar hanya `16x16px`, sehingga pemain sulit membaca lokasi kampus, harga properti, maupun bangunan tanpa menekan tombol zoom manual yang memunculkan scroll kaku.

Rombakan ini mengubah tampilan dalam permainan (`appState === 'game'`) menjadi **arena papan isometrik 2.5D dengan kamera yang mengikuti pion secara otomatis**, terinspirasi dari gaya visual board game isometrik modern (petak membulat timbul, blok bangunan 3D membulat, figur pion 3D berdiri, HUD melayang, dan strip dadu horizontal + tombol `GO` timbul), sambil tetap membawa identitas warna **1 Dekade Teknik Lingkungan 2016 (Hijau Hutan Gelap + Emas + 4 warna zona petak)** dan mempertahankan seluruh mekanik permainan serta transaksi Supabase yang sudah berjalan.

---

## 2. Goals, Non-Goals, dan Anti-Goals

### Goals
- Seluruh nama petak, harga, kepemilikan, level bangunan (`Tanah`, `Rumah L1-L4`, `Apartemen`), dan posisi pion langsung terbaca jelas di HP portrait maupun desktop tanpa harus memperbesar papan secara manual.
- Kamera isometrik 2.5D otomatis mengikuti pion pemain lokal saat melangkah atau teleport, mendukung drag/geser manual, intip posisi pemain lain lewat bar atas, dan tombol **Peta Penuh** (zoom out melihat seluruh 40 petak).
- HUD melayang responsif meliputi: daftar pemain aktif (kiri atas), kartu profil + avatar Opeeps + saldo kas (kanan atas), tombol aksi kanan (**Emote cepat**, **Peta Penuh**, **Menu/Daftar Petak**), ringkasan **Propertiku** (kiri bawah), serta **strip roller 2 dadu + tombol `GO` 3D** (bawah).
- Reaksi **Emote cepat** real-time antar pemain dalam satu ruangan tanpa perubahan skema database (memakai Supabase Realtime Broadcast).
- Seluruh alur transaksi Supabase, modal aksi (`Beli`, `Upgrade`, `Aset/Jual`, `Truth or Dare`, `Event`, `Pilih Warna`), aturan 2 dadu (`2-12`), jeda cooldown, `skip_turn`, bangkrut, dan skoring klasemen tetap berfungsi identik.

### Non-Goals
- Tidak mengubah tampilan layar `SoloGamePrepScreen`, `lobby`, `room` (ruang tunggu), maupun `result` (hasil & share IG Story).
- Tidak mengubah struktur tabel database Supabase (`monopoli_rooms`, `monopoli_players`, `monopoli_properties`, `monopoli_tod`, `monopoli_events`, `alumni`).
- Tidak menambahkan fitur chat teks penuh.
- Tidak menambah library 3D/WebGL baru (seperti Three.js) ke `package.json`.
- Tidak merombak 3 game coming-soon lainnya (`Dosen Killer`, `UNO`, `Magical Athlete`) pada pekerjaan ini.

### Anti-Goals (Kegagalan Meski Kode Jalan)
- Glitch urutan tumpukan (z-fighting) atau petak sulit diklik di Safari iPhone/iOS.
- HUD menutupi pion aktif atau petak tujuan di layar HP portrait kecil (`375x667`).
- Aksi penting yang sudah ada menjadi hilang atau tersembunyi tanpa akses jelas (jual aset, menyerah/bangkrut, cari/lihat daftar 40 petak, lihat pesan kejadian terakhir).
- Regresi pada transaksi sewa/beli/upgrade/bangkrut atau animasi pergerakan lawan.

---

## 3. Batasan Teknis (Constraints)

- **Stack:** Astro 6 + React 19 + Tailwind CSS v4 (situs statis), nol dependency npm baru.
- **Data Papan:** Tetap memakai `BOARD_DATA` 40 petak (`id 0..39`) dengan tata letak perimeter `11x11` dari `src/lib/monopoliMotion.js` (`getTileGridCoords`, `computePawnMovePlan`, `normalizeTilePos`).
- **Aksesibilitas & Perangkat:** Target sentuh minimal `44px`, kontras teks WCAG AA, dukungan `prefers-reduced-motion: reduce` untuk seluruh animasi kamera/lompat/emote/dadu, serta kompatibel dengan Chrome/Edge/Safari iOS & Android.
- **Anti-Slop Visual:** Tidak memakai emoji mentah sebagai ikon chrome/tombol UI; tombol HUD memakai ikon SVG seragam. Stiker emote yang melayang di atas pion memakai ilustrasi/ikon vektor ekspresif + teks singkat.

---

## 4. Pendekatan yang Dipertimbangkan (Approaches)

| Pendekatan | Ringkasan | Trade-off | Keputusan |
|---|---|---|---|
| **A. Proyeksi Isometrik 2D (SVG/HTML + Painter's Algorithm + Kamera `translate3d/scale`)** | Setiap petak, bangunan, dan figur pion diproyeksikan ke koordinat isometrik 2D (`row, col -> isoX, isoY`) dan diurutkan kedalamannya berdasarkan `row + col`. Kamera menggeser & zoom memakai satu transformasi GPU pada kontainer dunia. | Sudut pandang terkunci di sudut isometrik tetap (tidak bisa orbit 360°), tetapi menghasilkan blok 2.5D membulat yang tajam, klik petak presisi, dan bebas bug z-fighting Safari iOS. | **Dipilih oleh user** |
| **B. CSS 3D Transform (`rotateX` + `rotateZ`) di atas Grid `11x11`** | Memiringkan grid lama memakai CSS 3D lalu memutar balik pion agar berdiri tegak. | Sisi tebal petak membulat sulit dibentuk rapi, teks miring mudah buram, dan `preserve-3d` rawan glitch tumpukan & hit-testing di Safari iOS. | Ditolak |
| **C. Three.js / WebGL** | Merender papan dan pion sebagai mesh 3D penuh di canvas WebGL. | Menambah ukuran bundle ~600 KB+, boros baterai/GPU HP, rawan WebGL context loss, dan berlebihan karena tidak butuh rotasi kamera 360°. | Ditolak |

---

## 5. Arsitektur & Detail Desain

### 5.1 Palet Warna & Latar Doodle Teknik Lingkungan (Adaptasi TL 2016 Deep Forest & Gold)
- **Latar Arena (Canvas Gelap + Pola Doodle TL16):** Gradien radial hijau hutan malam `#0F2A1E` di tengah ke `#07140E` di tepi, dilapisi pola **doodle garis tangan bertema Teknik Lingkungan 2016** (`#86EFAC` opasitas ~11% agar tenang dan tidak menyaingi petak): labu Erlenmeyer, daun ekologi, tetesan air & `H2O`, turbin angin, simbol daur ulang, helm proyek K3, panel surya, bola bumi, pohon pinus, dadu kecil, dan coretan `TL'16`. Area tengah papan dibiarkan bersih mengikuti pola doodle sehingga papan dan pion selalu tajam di HP maupun desktop.
- **Petak Papan 2.5D (Pemisahan Tegas Belum Dibeli vs 6 Warna Pemain):**
  - **Properti Belum Dibeli (Unowned):** Permukaan atas putih bersih `#FFFDF8` dengan sisi tebal abu-batu netral (`#D6D3CB` / `#B8B3A7`) dan kapsul harga gelap netral (`#1C1917` teks `#FFFDF8`, kontras >17:1). Dengan begitu, seluruh petak kosong langsung terbaca seragam putih dan tidak pernah tertukar dengan 6 warna bidak pemain.
  - **Properti Sudah Dibeli (Owned — 6 Warna Pemain):** Begitu dibeli, permukaan atas, sisi tebal 3D, kapsul harga, dan blok bangunan langsung berubah mengikuti warna bidak pemilik (`Merah`, `Biru`, `Hijau`, `Kuning`, `Ungu`, `Merah Muda`), dengan teks kontras WCAG AA (`>= 4.5:1`) di setiap warna.
  - **4 Petak Sudut Spesial:**
    - `#0 START`: Permukaan hijau zamrud + aksen emas (`START` / `+200k`).
    - `#10 RUANG INTEROGASI`: Permukaan arang gelap (`#27272A`) dengan **ikon lampu sirine oranye menyala** di sudut petak.
    - `#20 SEKRE HIMPUNAN`: Permukaan krem emas lembut dengan label `SEKRE HIMPUNAN`.
    - `#30 TITIP ABSEN`: Permukaan merah lembut dengan label peringatan `TITIP ABSEN`.
  - **Petak Non-Properti:** Permukaan putih-krem bersih dengan kapsul jenis kontras tinggi: `PAJAK` (`#BE123C`), `EVENT` Dana Umum/Kesempatan (`#6D28D9`), dan `ToD` Lab Lingkungan (`#92400E`).

### 5.2 Sistem Proyeksi Isometrik (`src/lib/monopoliIso.js`)
- Menggunakan kembali `getTileGridCoords(tileId)` (`row: 0..10`, `col: 0..10`) sehingga urutan 40 petak dan jalur gerak tetap 100% konsisten dengan `monopoliMotion.js`.
- Dimensi dasar proyeksi 2:1:
  - `ISO_HALF_W = 88`, `ISO_HALF_H = 46`, tebal sisi blok `TILE_DEPTH = 18`.
  - `isoX = (col - row) * ISO_HALF_W`
  - `isoY = (col + row) * ISO_HALF_H`
- **Urutan Kedalaman (Painter's Algorithm):**
  - Setiap koordinat `(row, col)` memiliki `depth = row + col` (`0..20`).
  - Lapisan render:
    1. Bayangan dasar papan & panah penunjuk arah gerak (di sepanjang tepi jalur 4 sisi, menunjukkan arah maju `0 -> 39 -> 0`).
    2. 40 blok petak isometrik SVG/HTML terurut dari `depth` terkecil ke terbesar.
    3. Sorotan petak aktif (bingkai putus-putus menyala di bawah pion pemain lokal + flash langkah/mendarat).
    4. Bangunan 3D properti di sisi belakang tiap petak milik pemain.
    5. Figur pion 3D pemain (terurut oleh `depth` posisi tampilannya + offset slot multi-pion).
    6. Gelembung emote mengambang & label nama pion yang sedang bergerak (layer teratas di dunia isometrik).

### 5.3 Bangunan 3D & Figur Pion 3D Minimalis
- **Bangunan Properti (3 Tingkat Visual, Ukuran & Letak Seragam):**
  - `upgrade_level === 0` (**Tanah**): Petak diwarnai sesuai bidak pemilik tanpa blok bangunan di atasnya.
  - `upgrade_level 1..4` (**Rumah**): 1 hingga 4 blok kubus membulat rendah bergaya referensi (dengan simbol rumah segilima putih di sisi atas). Seluruh blok rumah dari level 1 sampai 4 memiliki **ukuran dan titik slot 2x2 isometrik yang seragam** (`Slot A -> A+B -> A+B+C -> A+B+C+D`) pada sisi atas-belakang petak agar tidak menutupi teks nama & harga.
  - `upgrade_level >= 5` (**Apartemen / Hotel**): Sesuai aturan 1 tanah = 1 Apartemen, keempat rumah digantikan oleh **1 blok kubus tinggi membulat tunggal** dengan ikon gedung bertingkat putih di puncak atas pada jangkar tengah-belakang yang sama.
- **Figur Pion 3D Minimalis (Sesuai Pilihan User):**
  - Figur siluet manusia 3D membulat bergaya bersih (kepala bulat, badan & kaki menyatu dengan gradasi terang-gelap dan tepi putih tipis agar tajam di atas petak terang maupun gelap), diwarnai sesuai pilihan `player.color` (`red`, `blue`, `green`, `yellow`, `purple`, `pink`).
  - Bayangan oval lembut di lantai petak di bawah kaki pion.
  - Label nama depan ringkas di atas kepala; khusus pion pemain lokal (atau pion yang sedang bergerak) dilengkapi panah penunjuk emas `▼` yang melayang pelan dan kotak sorotan halus di dasar petak.
  - **Multi-Pion pada Petak yang Sama:** Offset sub-posisi isometrik (`getIsoPawnSlotOffset(slotIdx, total)`) untuk 1 sampai 6 pion agar semua figur tetap terlihat jelas tanpa saling menumpuk.
  - **Animasi Gerak:** Menggunakan state `myAnimPos`, `playerAnimPos`, dan `pawnMotion` yang sudah ada di `MonopoliBoard.jsx` (`step` 215ms loncat per petak, `swoop` 520ms melengkung tinggi untuk `Titip Absen -> Ruang Interogasi`, `KE_START`, dan `TELEPORT`).

### 5.4 Sistem Kamera (Auto-Follow, Drag Pan, Peta Penuh)
- Kontainer arena memiliki ukuran responsif penuh (`h-[calc(100dvh-116px)] min-h-[540px] max-h-[860px]` di desktop; `h-[calc(100dvh-96px)] min-h-[520px]` di HP portrait) dengan `overflow-hidden touch-none select-none`.
- Tiga mode kamera:
  1. **`follow` (Default):** Zoom dekat (`~0.95-1.05` desktop, `~0.75-0.85` HP portrait) yang halus mengikuti pion pemain lokal (menggunakan CSS transition `280ms` saat melangkah biasa, `540ms` saat swoop, `0ms` saat `prefers-reduced-motion`).
  2. **`free` (Drag / Intip Pemain):** Pemain bisa menggeser papan dengan jari/mouse (pointer drag dengan ambang gerak `> 6px` agar tidak bentrok dengan klik petak) atau mengklik ikon teman di bar kiri atas untuk mengintip posisi teman. Muncul tombol pil kecil **"Fokus ke Pionku"** untuk langsung kembali ke mode `follow`. Saat pemain menekan `GO`, kamera otomatis kembali ke `follow`.
  3. **`overview` (Peta Penuh):** Diaktifkan/dinonaktifkan dari tombol kanan. Menghitung skala otomatis berdasarkan lebar dan tinggi kontainer sehingga seluruh 40 petak isometrik muat utuh di layar dengan margin aman dari HUD.

### 5.5 Tata Letak HUD Melayang (Desktop & HP Portrait)
1. **Kiri Atas — Bar Pemain & Status Ruangan:**
   - Baris status ringkas: kode ruang `#XXXX`, status koneksi jika tidak online, dan pesan kejadian terakhir / posisi kamu (misal `#15 Taman Kuliner` atau `Langkah 3/7`).
   - Kartu terang membulat berisi deretan figur mini 2-6 pemain (berwarna sesuai bidak, alas berlian menyala pada pemain lokal / pemain yang sedang bergerak, abu-abu jika bangkrut). Mengetuk pemain menggeser kamera mengintip posisi pemain tersebut dan menampilkan info singkat (nama + saldo `Rp XXXk`).
2. **Kanan Atas — Kartu Profil Pemain Lokal:**
   - Kartu hijau-emas membulat menampilkan **Avatar Opeeps (`PlayerAvatar`)** pemain lokal, nama depan/lengkap, dan **Saldo Kas (`Rp 1.200k`)** dengan ikon uang kertas vektor (berubah merah bila saldo minus, ditambah badge `Bangkrut` atau `Skip xN` bila aktif).
3. **Tepi Kanan — Rel Tombol Cepat (3 Tombol Bulat Vertikal):**
   - **Emote:** Membuka pilihan 6 reaksi cepat (`Ngakak`, `Ampun`, `Sultan`, `Gas!`, `Waduh`, `Mantap`) dalam popover ringkas. Mengirim event `emote` lewat channel Supabase Broadcast `monopoli_emote:${currentRoom.id}` (throttle 1.5 detik) sehingga muncul gelembung reaksi animasi di atas pion pengirim di layar semua pemain selama 2.5 detik (tanpa menyimpan ke DB). Jika pengirim sedang di luar layar kamera (`follow` mode), indikator reaksi kecil juga tampil sebentar pada ikon pengirim di bar pemain kiri atas.
   - **Peta Penuh / Fokus:** Toggle antara mode `overview` (zoom out 40 petak) dan `follow` (fokus pion sendiri).
   - **Suara (Mute/Unmute):** Toggle cepat efek suara permainan (`Web Audio API`, preferensi disimpan di `localStorage`).
   - **Menu / Daftar Petak (Ikon Pengaturan):** Membuka drawer/modal utilitas dengan 2 tab ringkas: **Daftar 40 Petak** (pencarian & klik petak untuk geser kamera) dan **Klasemen Ruang ("Sultan Kampus")** yang mengurutkan pemain berdasarkan estimasi kekayaan (`saldo + nilai properti`) & jumlah aset, dilengkapi tombol **Salin Link Undangan (`InviteLinkButton`)** dan tombol **Menyerah** (jika belum bangkrut).
4. **Kiri Bawah — Widget `Propertiku` (`Your Property`):**
   - Pil gelap semi-transparan dengan 3 ikon mini isometrik + jumlah milik pemain lokal: **Tanah (`upgrade_level === 0`)**, **Rumah (`1-4`)**, dan **Apartemen (`5`)**.
   - Diklik langsung membuka modal **`Aset Properti Kamu`** (`showAssetsModal`) untuk melihat dan menjual aset.
   - Di HP portrait (`< 640px`), ditempatkan kompak di atas bar dadu sebelah kiri agar tidak bertabrakan dengan tombol `GO`.
5. **Bawah — Strip Roller 2 Dadu + Tombol 3D `GO`:**
   - Bar horizontal membulat bernuansa hijau zamrud-emas berisi tampilan roller **2 dadu** (`d1` + `d2` dengan panah indikator emas di atas dan ubin tetangga redup di kiri-kanan untuk efek slot roller saat mengocok, tanpa badge total `= N` agar bersih seperti referensi).
   - Di sisi kanan bar: tombol **`GO`** berbentuk blok 3D timbul berwarna emas (`#F59E0B` dengan sisi bawah `#B45309` yang tertekan saat diklik).
   - Status tombol mengikuti kondisi `MonopoliBoard.jsx`:
     - Siap jalan: `GO`
     - `skip_turn > 0`: `LEWATI` (tetap bisa diklik agar hukuman berkurang seperti logika lama)
     - `isRolling`: `...`
     - `isAnimating`: `3/9` (progres langkah)
     - `rollCooldownSec > 0`: `5d`
     - `hasPendingActionModal`: `AKSI` (nonaktif)
     - `is_bankrupt`: `KALAH` (nonaktif)
6. **Kartu Detail Petak Terpilih (Floating Popover):**
   - Muncul ketika pemain mengetuk petak manapun di arena (atau memilih dari Daftar 40 Petak).
   - Menampilkan strip warna zona, nomor & nama petak, harga, sewa, pemilik, level bangunan, tombol tutup `×`, serta tombol **`Beli Properti Ini`** bila pemain sedang berdiri di petak properti kosong tersebut.

### 5.6 Umpan Balik Aksi, Modal Selaras, & Audio/Haptic Ringan (Game Feel)
- **Angka Uang Melayang (`+Rp 200k` / `-Rp 80k`):** Setiap perubahan saldo pemain lokal (bonus lewat START, bayar pajak/sewa, terima sewa dari teman, beli/upgrade/jual properti) memunculkan angka hijau (pemasukan) atau merah muda terang (pengeluaran) yang melayang naik dan memudar di atas pion lokal serta di dekat kartu saldo kanan atas.
- **Efek Suara Web Audio & Getaran Haptic (`src/lib/monopoliSfx.js`):** Dibangkitkan langsung lewat Web Audio API tanpa file audio eksternal (0 KB aset tambahan): klik lembut saat dadu dikocok, *pop* pendek tiap langkah pion, denting koin saat dapat uang/beli properti, bunyi bangun blok saat upgrade rumah/apartemen, dan sirine pendek saat masuk Ruang Interogasi. Disertai getaran halus `navigator.vibrate` (pada HP Android yang mendukung, nonaktif saat mute atau `prefers-reduced-motion`). Dikendalikan lewat tombol Mute/Unmute (`localStorage`).
- **Banner Notifikasi Momen Penting (3 Detik) & Ticker Lawan:** Toast ringkas di atas layar (di bawah header) tampil otomatis selama ~3 detik ketika terjadi peristiwa penting (`START +Rp 200k`, bayar/terima sewa, masuk `Ruang Interogasi`, pajak, atau aksi properti). Aktivitas lawan yang baru pindah petak juga muncul sebagai notifikasi mini dapat diklik di area kiri atas (misal `"Naufal → RM Anggrek"`) untuk mengintip posisinya tanpa memaksa kameramu berpindah.
- **Jejak Petak Menyala & Animasi Bangun Pop:** Tiap petak yang diinjak saat pion melangkah menyala hangat sebentar (`step-flash` / `land-ripple`), dan blok rumah/apartemen baru muncul dengan animasi *pop* memantul singkat (dinonaktifkan otomatis saat `prefers-reduced-motion: reduce`).
- **Modal Aksi Selaras Tema Arena (`Beli`, `Upgrade`, `Event`, `Truth or Dare`, `Pilih Warna`, `Aset`):** Seluruh modal aksi dalam permainan memakai bingkai kartu hijau-emas/krem hangat yang seragam dengan arena isometrik. Khusus modal **Beli** dan **Upgrade** menampilkan strip warna zona, pratinjau blok 3D rumah/apartemen yang akan dibangun, serta perbandingan tarif sewa sebelum dan sesudah upgrade.

### 5.7 Pemecahan File & Tanggung Jawab
- `src/lib/monopoliIso.js` *(baru)*: fungsi murni proyeksi isometrik (`gridToIso`, `getTileIsoPos`, `getBoardIsoBounds`, `getIsoPawnSlotOffset`, `getSideDirectionArrow`, `countPlayerPropertyTiers`) — mudah diuji dengan unit test Node.
- `src/lib/monopoliSfx.js` *(baru)*: generator efek suara ringan berbasis Web Audio API (`playDiceTick`, `playPawnHop`, `playCashGain`, `playCashLoss`, `playBuildPop`, `playSirenAlert`) + helper mute `localStorage`.
- `src/components/MonopoliIsoScene.jsx` *(baru)*: kontainer kamera pan/zoom, pola doodle Teknik Lingkungan, render papan 40 petak isometrik SVG/HTML, jejak petak menyala, bangunan 3D (dengan animasi pop), figur pion 3D, angka uang melayang, panah arah, dan gelembung emote di atas pion.
- `src/components/MonopoliGameHud.jsx` *(baru)*: seluruh HUD melayang (player bar, profile/cash card + delta kas, banner notifikasi momen 3 detik, rel tombol kanan: Emote, Peta, Mute, Petak + picker emote + modal menu/daftar 40 petak, widget Propertiku, strip 2 dadu + tombol `GO`, popover detail petak).
- `src/components/MonopoliBoard.jsx` *(diubah terbatas)*: mengekspor/membagikan `BOARD_DATA` & helper warna, menambahkan langganan broadcast emote (`monopoli_emote:${currentRoom.id}`), pelacak delta kas/bangunan untuk umpan balik visual & audio, dan mengganti JSX return `appState === 'game'` dengan komposisi `MonopoliIsoScene` + `MonopoliGameHud` sambil membiarkan seluruh modal aksi (`showColorModal`, `showAssetsModal`, `showUpgradeModal`, `showBuyModal`, `showToD`, `showEventCard`) serta seluruh logika Supabase tetap utuh.
- `src/styles/global.css` *(ditambah terbatas)*: animasi keyframes khusus isometrik (loncat pion isometrik, jejak petak, bangun pop, angka uang melayang, toast banner, gelembung emote, putaran roller dadu, penekanan tombol `GO`) beserta rule `prefers-reduced-motion: reduce`.

---

## 6. Yang Diserahkan ke Implementer (Left to the Builder)

- Penyesuaian mikro ukuran font, padding, dan titik zoom responsif pada viewport `375px`, `412px`, `768px`, dan `1280px` agar setiap elemen memiliki ruang napas nyaman.
- Detail kurva path SVG pada sudut membulat blok petak, bangunan rumah/apartemen, lampu sirine, dan figur pion 3D.
- Detail kurva easing kamera dan batas clamp drag agar papan tidak bisa digeser terlalu jauh hingga hilang dari layar.
- Pembuatan test verifikasi Node untuk helper proyeksi isometrik (`monopoliIso.js`) serta pengujian visual di viewport desktop dan HP portrait melalui browser.
