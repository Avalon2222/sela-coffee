# ☕ Sela Coffee & Roastery

**Website kafe yang bukan cuma cantik, tapi langsung jualan.** Menu interaktif, keranjang, pesanan yang mendarat rapi di WhatsApp kasir, dan barista virtual yang bisa ngobrol sekaligus memasukkan pesanan ke keranjang.

> **Proyek konsep.** Sela Coffee & Roastery adalah bisnis fiktif. Website ini dibuat oleh [ADFA STONES](https://adfastones.com) untuk menunjukkan seperti apa website kafe yang siap dipakai sehari-hari.

🔗 **Live:** https://sela.adfastones.com

![Halaman utama Sela Coffee](docs/home.webp)

## 🇬🇧 In English

A concept website for a fictional specialty coffee shop in Yogyakarta. Guests browse the menu, choose hot or iced, add to a cart and send a ready-made order to the café's WhatsApp, with pickup time, payment method and an order number. A virtual barista (the coffee-cup button) answers questions, recommends from the real menu and puts orders straight into the cart. Bilingual (Indonesian and English), fast, and built with Next.js.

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
| **Barista virtual** (tombol cangkir kopi): rekomendasi sesuai mood, jawab jam buka, lokasi, bayar, antar, dan langsung masukin pesanan ke keranjang ("2 kopi susu es sama 1 croissant pandan") | Pelanggan dilayani 24 jam, kasir tidak perlu membalas pertanyaan yang sama |
| **Dua bahasa** (ID / EN) | Ramah wisatawan, cocok untuk kota seperti Yogyakarta |
| **SEO lokal**: data terstruktur `CafeOrCoffeeShop` lengkap dengan menu, alamat, dan jam buka | Lebih mudah muncul di pencarian Google |

![Pesanan siap dikirim ke WhatsApp](docs/order-whatsapp.webp)

## Cara pakai untuk kafe sungguhan

Semua isi ada di `src/content/`, jadi mengganti kafe tidak perlu menyentuh komponen:

- `site.ts` untuk nama, alamat, koordinat peta, jam buka, dan **nomor WhatsApp** (`whatsapp: "6281234567890"`). Selama kosong, tombol WhatsApp membuka pilihan kontak (mode demo).
- `menu.ts` untuk kategori, menu, harga, label, dan pilihan panas/es.
- `copy.ts` untuk semua teks antarmuka dalam Bahasa Indonesia dan Inggris.
- Foto ada di `src/images/` dan didaftarkan di `src/lib/images.ts`.

### Barista virtual

![Barista virtual Sela memasukkan pesanan ke keranjang](docs/chat.webp)

Chatbot membaca data yang sama dengan website (`menu.ts`, `site.ts`, `copy.ts`), jadi harga dan jam buka tidak pernah beda.

- **Mode cepat** (default, tanpa API key): aturan kata kunci di `src/lib/chat/quick.ts`. Paham pesanan seperti "2 kopi susu es sama 1 croissant pandan", rekomendasi sesuai mood (seger, manis, kuat, tanpa kafein, vegan, buat sarapan), jam buka, lokasi, parkir, WiFi, bayar, antar, dan reservasi.
- **Mode AI**: isi `GROQ_API_KEY` di environment variable. Model bahasa (OpenAI-compatible, default Groq `gpt-oss-120b`, bisa diganti lewat `CHAT_MODEL` / `CHAT_API_URL`) menjawab lebih luwes dan memanggil tool `add_to_cart`. Kartu menu, harga, dan isi keranjang tetap diambil dari data menu, bukan dari karangan model. Kalau model sedang sibuk, chatbot otomatis kembali ke mode cepat.
- Percakapan hanya disimpan di browser pengunjung. API cuma menerima permintaan dari website sendiri dan dibatasi 30 pesan per 10 menit per pengunjung.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · CSS biasa · font self-hosted (Fraunces + Inter) · tanpa tracker · Content Security Policy ketat · deploy di Vercel.

## Menjalankan di komputer

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # tes harga, jam buka, slot ambil, format pesan WhatsApp, dan chatbot
npm run typecheck
npm run build
```

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE). Foto dibuat khusus untuk proyek konsep ini.
