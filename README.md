# BUpos — Smart Point of Sale

BUpos adalah aplikasi kasir berbasis web/PWA dengan antarmuka biru-ke-hijau untuk HP Android, tablet, dan desktop.

## Fitur yang tersedia
- Dashboard ringkasan omzet, transaksi, dan stok.
- Produk dengan beberapa varian, harga modal, harga jual, dan stok per satuan eceran.
- Konversi stok masuk dari jumlah kemasan ke satuan eceran berdasarkan isi per kemasan.
- Stok masuk/keluar dengan riwayat dan catatan.
- Kasir, keranjang, metode pembayaran tunai/transfer/QRIS manual, validasi uang tunai, dan kembalian.
- Stok otomatis berkurang setelah transaksi diselesaikan.
- Laporan omzet, unit terjual, dan estimasi laba kotor dengan harga modal tersimpan saat transaksi.
- Pindai gambar melalui kamera atau unggah foto, lalu bandingkan dengan foto referensi varian.
- Ekspor dan pemulihan backup JSON.
- PWA dengan service worker untuk membuka aplikasi shell saat offline.

## Uji coba online
Setelah workflow GitHub Pages berhasil, aplikasi tersedia di:
https://poolyas38-oss.github.io/BUpos/

## Menjalankan lokal
Node.js 20 atau lebih baru:
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Batasan penting sebelum operasional sungguhan
- Data saat ini disimpan di localStorage browser pada satu perangkat. Belum ada database online, sinkronisasi antarperangkat, akun kasir, atau kontrol akses.
- Pemindaian gambar bukan pengenalan AI semantik. Versi ini menggunakan kemiripan histogram warna dari foto referensi dan hasilnya harus dikonfirmasi kasir; produk dengan warna/kemasan mirip dapat salah dikenali.
- Pembayaran transfer dan QRIS hanya dicatat sebagai metode pembayaran; tidak ada verifikasi transaksi otomatis atau integrasi payment gateway.
- Backup harus diunduh dan disimpan secara berkala. Menghapus data browser dapat menghilangkan data toko.
- Uji coba transaksi dan pemulihan backup dengan data contoh terlebih dahulu. Jangan jadikan data demo sebagai catatan transaksi toko sungguhan.

## Teknologi
React, TypeScript, Vite, Lucide React, localStorage, PWA.
