# ☕ Sela Coffee & Roastery

**Website kafe yang bukan cuma cantik, tapi langsung jualan.** Menu interaktif, keranjang, dan pesanan yang mendarat rapi di WhatsApp kasir, lengkap dengan jam ambil, cara bayar, dan nomor pesanan.

> **Proyek konsep.** Sela Coffee & Roastery adalah bisnis fiktif. Website ini dibuat oleh [ADFA STONES](https://adfa-stones.vercel.app) untuk menunjukkan seperti apa website kafe yang siap dipakai sehari-hari.

🔗 **Live:** https://sela-coffee-roastery.vercel.app

![Halaman utama Sela Coffee](docs/home.webp)

## 🇬🇧 In English

A concept website for a fictional specialty coffee shop in Yogyakarta. Guests browse the menu, choose hot or iced, add to a cart and send a ready-made order to the café's WhatsApp, with pickup time, payment method and an order number. Bilingual (Indonesian and English), fast, and built with Next.js.

## Masalahnya

Banyak kafe kecil cuma punya Instagram dan foto menu yang di-zoom. Pelanggan harus DM, tanya harga, tanya buka atau tidak, lalu mengetik pesanan satu-satu. Kasir pun capek membalas pertanyaan yang sama dan sering salah catat pesanan.

## Solusinya

| Fitur | Kenapa penting |
|---|---|
| **Menu interaktif** dengan kategori, pencarian, label (Favorit, Baru, Vegan) | Pelanggan menemukan menu dalam hitungan detik, di HP |
| **Panas / es** dan **pilihan gilingan** untuk biji kopi | Pesanan lengkap dari awal, tidak perlu tanya ulang |
| **Keranjang** yang tersimpan di browser | Pilih dulu, pesan nanti, tidak hilang saat tab ditutup |
| **Pesan lewat WhatsApp**: nama, ambil / makan di sini / diantar, jam, cara bayar, catatan, nomor pesanan | Kasir menerima pesanan yang sudah rapi dan siap diproses |
| **Status buka/tutup live** (zona WIB) dan **pre-order** saat kafe tutup | Tidak ada lagi "kak, masih buka?" |
| **Jam buka, peta, petunjuk arah, fasilitas, FAQ** | Pertanyaan yang paling sering muncul sudah terjawab |
| **Dua bahasa** (ID / EN) | Ramah wisatawan, cocok untuk kota seperti Yogyakarta |
| **SEO lokal**: data terstruktur `CafeOrCoffeeShop` lengkap dengan menu, alamat, dan jam buka | Lebih mudah muncul di pencarian Google |

![Pesanan siap dikirim ke WhatsApp](docs/order-whatsapp.webp)

## Cara pakai untuk kafe sungguhan

Semua isi ada di `src/content/`, jadi mengganti kafe tidak perlu menyentuh komponen:

- `site.ts` untuk nama, alamat, koordinat peta, jam buka, dan **nomor WhatsApp** (`whatsapp: "6281234567890"`). Selama kosong, tombol WhatsApp membuka pilihan kontak (mode demo).
- `menu.ts` untuk kategori, menu, harga, label, dan pilihan panas/es.
- `copy.ts` untuk semua teks antarmuka dalam Bahasa Indonesia dan Inggris.
- Foto ada di `src/images/` dan didaftarkan di `src/lib/images.ts`.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · CSS biasa · font self-hosted (Fraunces + Inter) · tanpa tracker · Content Security Policy ketat · deploy di Vercel.

## Menjalankan di komputer

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # tes harga, jam buka, slot ambil, dan format pesan WhatsApp
npm run typecheck
npm run build
```

## Lisensi

Kode berlisensi MIT. Foto dibuat khusus untuk proyek konsep ini.
