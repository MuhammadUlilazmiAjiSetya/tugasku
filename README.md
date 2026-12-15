# TugasKu — Catatan Tugas Kuliah & Agenda

Website pencatatan tugas kuliah dan agenda kegiatan untuk Muhammad.

Fitur:
- Tugas kuliah: nama tugas, mata kuliah, deadline, prioritas (Tinggi/Sedang/Rendah), catatan, status selesai.
- Agenda kegiatan: nama kegiatan, tanggal, jam, lokasi, catatan, status selesai.
- Cari dan filter tugas/agenda, ringkasan tugas belum selesai, deadline ≤ 3 hari, agenda mendatang, tugas selesai.
- Data tersimpan di `localStorage` browser perangkat masing-masing (tidak ada server/database).
- PWA: bisa dipasang sebagai pintasan/aplikasi di layar utama HP setelah website online (HTTPS).

## Cara menjalankan di laptop

Buka `index.html` langsung, atau jalankan server lokal dari folder ini:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

Catatan: fitur pasang ke layar utama dan mode offline (service worker) hanya berjalan penuh saat website diakses lewat HTTPS atau localhost, bukan dari file lokal biasa.

## Cara online-kan (GitHub + Vercel, seperti KeepCam)

1. Buat repository baru di GitHub, misalnya `tugasku`.
2. Upload semua isi folder ini ke repository tersebut (branch `main`).
3. Di Vercel: Add New → Project → Import repository `tugasku` → preset **Other** → Deploy.
4. Buka link Vercel-nya di HP.

## Cara buat pintasan di layar utama HP

- **Chrome Android:** buka link website → ketuk tombol **Pasang di Layar Utama** bila muncul, atau menu **⋮ → Tambahkan ke Layar utama / Instal aplikasi**.
- **Safari iPhone:** buka link website → ketuk **Bagikan → Tambahkan ke Layar Utama**.

Setelah itu ikon **TugasKu** muncul di layar utama dan terbuka seperti aplikasi.
