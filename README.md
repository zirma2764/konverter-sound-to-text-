# Lisan — Suara ke Aksara

Aplikasi web yang bisa di-install ke HP untuk mengubah suara menjadi teks,
dalam berbagai bahasa, termasuk Bahasa Sunda yang ditulis ke aksara Arab Pegon.

## Cara menjalankan / install ke HP

Aplikasi ini berupa **PWA (Progressive Web App)** — tidak perlu Play Store
atau App Store. Caranya:

1. **Unggah semua file** dalam folder ini ke layanan hosting statis gratis,
   misalnya:
   - [Netlify Drop](https://app.netlify.com/drop) — tinggal seret folder ini
   - [Vercel](https://vercel.com)
   - [GitHub Pages](https://pages.github.com)

   *(Wajib di-hosting di alamat https:// — Web Speech API tidak berjalan
   dari file lokal `file://` atau tanpa HTTPS, kecuali di `localhost`)*

2. Buka alamat hasil hosting tersebut **dari HP**, lewat:
   - **Android (Chrome):** ketuk menu titik tiga → "Tambahkan ke Layar
     utama" / akan muncul tombol "+ Pasang ke layar utama" otomatis di
     dalam aplikasi.
   - **iPhone (Safari):** ketuk ikon Bagikan (kotak dengan panah ke atas)
     → "Tambah ke Layar Utama".

3. Ikon aplikasi akan muncul di HP seperti aplikasi biasa. Bisa dibuka
   tanpa membuka browser secara manual lagi.

## Cara pakai

1. Pilih bahasa suara di dropdown "Bahasa suara".
2. Ketuk ikon mikrofon, izinkan akses mikrofon saat diminta peramban.
3. Berbicara — teks akan muncul langsung saat Anda bicara.
4. Ketuk lagi ikon mikrofon untuk berhenti.
5. Untuk Bahasa Sunda → Arab Pegon: pilih opsi **"Sunda (lalu ke Arab
   Pegon)"**. Toggle "Tampilkan aksara Pegon" bisa dimatikan jika hanya
   ingin teks Latin biasa.
6. Tombol "Salin teks" menyalin hasil yang tampil ke clipboard.
7. Riwayat hasil selama sesi berjalan tersimpan di bagian bawah halaman
   (hilang saat halaman ditutup/refresh — tidak disimpan ke server mana pun).

## Keterbatasan penting (mohon dibaca)

- **Bahasa Sunda belum punya mesin pengenal suara resmi.** Suara Sunda
  dikenali memakai model Bahasa Indonesia (paling dekat secara fonetik),
  baru kemudian diubah ke aksara Pegon. Akurasinya akan lebih rendah
  dibanding bahasa-bahasa besar seperti Indonesia atau Inggris.
- **Aturan transliterasi ke Pegon dalam file `pegon.js`** dibuat
  berdasarkan kaidah umum penulisan Pegon, bukan hasil tinjauan ahli
  filologi. Untuk kebutuhan akademis/keagamaan formal, hasil aksara Pegon
  sebaiknya diperiksa ulang oleh yang memahami aksara ini, terutama untuk
  vokal khas Sunda (eu, é, e/pepet) yang representasinya masih perkiraan.
- Pengenalan suara memerlukan **koneksi internet** dan **izin mikrofon**
  pada peramban (Web Speech API mengirim audio ke layanan pengenal suara
  bawaan peramban, bukan ke server pihak ketiga buatan saya).
- Paling stabil di **Google Chrome** (Android/desktop). Dukungan di Safari
  (iOS) untuk pengenalan suara berkelanjutan bisa lebih terbatas.

## Struktur file

| File | Fungsi |
|---|---|
| `index.html` | Tampilan & struktur aplikasi |
| `app.js` | Logika pengenalan suara, riwayat, kontrol UI |
| `pegon.js` | Mesin transliterasi Latin Sunda → Arab Pegon |
| `manifest.json` | Konfigurasi PWA agar bisa di-install |
| `sw.js` | Service worker untuk cache offline tampilan |
| `icon-192.png`, `icon-512.png` | Ikon aplikasi |

## Mengubah/menambah aturan Pegon

Aturan transliterasi ada di `pegon.js`, dalam objek `CONSONANTS` dan
`SPECIAL_VOWELS`. Bisa disunting langsung jika ada kaidah yang ingin
diperbaiki.
