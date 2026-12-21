# BUpos — Smart Point of Sale

BUpos adalah aplikasi kasir dan manajemen stok dengan tampilan biru-ke-hijau, dirancang untuk penggunaan HP Android, tablet, dan desktop.

## Teknologi
- React + TypeScript
- Vite
- Lucide Icons
- PWA manifest
- Penyimpanan lokal browser (MVP awal)

## Fitur MVP saat ini
- Dashboard ringkasan penjualan dan stok.
- Manajemen produk dengan varian dan satuan eceran.
- Stok masuk dan stok keluar per varian.
- Kasir, keranjang, pembayaran, dan pengurangan stok otomatis.
- Riwayat pergerakan stok dan transaksi.
- Pemindai gambar berbasis kamera/unggah foto.
- Backup data JSON.

## Menjalankan di komputer
1. Instal Node.js versi 20 atau lebih baru.
2. Clone repository.
3. Jalankan `npm install`.
4. Jalankan `npm run dev`.
5. Buka alamat lokal yang ditampilkan Vite.

## Build
`npm run build`

## Catatan penting
Versi awal ini menyimpan data di localStorage browser pada perangkat yang digunakan. Data belum tersinkron antarperangkat dan belum memakai database server. Sebelum dipakai untuk operasional toko sungguhan, tahap berikutnya adalah integrasi Supabase, autentikasi, backup server, dan pengujian transaksi.

Pemindaian gambar saat ini memakai kemiripan histogram warna sederhana dari foto referensi varian, bukan pengenalan AI semantik. Hasil wajib dikonfirmasi kasir dan dapat keliru pada kemasan yang mirip. Fitur AI visual yang lebih akurat memerlukan model embedding gambar atau layanan vision yang sesuai.

## Instalasi PWA
Manifest PWA dasar sudah disediakan. Untuk pengalaman instalasi penuh, tambahkan service worker, ikon aplikasi, dan deployment HTTPS pada tahap berikutnya.
