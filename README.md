# 🕹️ Petualangan Asep Pulang — 16-Bit Retro Arcade Game

Game *side-scrolling platformer* bergaya retro 16-bit SNES yang dibangun menggunakan **Phaser 3** dan **Vanilla JavaScript**. Bantu Asep pulang ke rumah Joglo di malam hari melewati anjing galak, preman kampung, hingga menghadapi Bos Emak di depan pintu rumah!

🔗 **Mainkan Langsung (Live Demo):** [https://asep-pulang.vercel.app](https://asep-pulang.vercel.app) *(ganti dengan link Vercel-mu setelah deploy)*

---

## ✨ Fitur Utama
- **Estetika 16-Bit Retro:** Lengkap dengan *custom pixel art sprites*, layar kabinet arcade *scanline*, dan efek *parallax background* suasana gang malam Indonesia.
- **Mekanik Item & Pertarungan Unik:**
  - 🍔 **Makanan:** Memulihkan HP Asep.
  - 🧋 **Milk Tea:** Memberikan efek *Sprint* (kecepatan lari & lompatan meningkat).
  - 🪨 **Batu:** Senjata utama untuk mengusir Preman dan Anjing Galak.
  - 💯 **Kertas Nilai Ulangan 100:** Satu-satunya item yang bisa meluluhkan amarah Bos Emak (melempar batu ke Emak justru akan memicu mode **Emak Murka**!).
- **Rumah Joglo Pure-Pixel Art:** Garis akhir berupa rumah adat Joglo lengkap dengan bendera Merah Putih yang berkibar.

---

## 🎮 Kontrol Permainan

| Tombol | Aksi |
| :--- | :--- |
| `A` / `D` atau `◀` / `▶` | Berjalan ke kiri / kanan |
| `W` atau `Spasi` | Melompat |
| `S` atau `▼` | Menunduk (menghindari lemparan sendal) |
| `F` atau `Enter` | Melempar Batu / Kertas Nilai 100 |

---

## 🛠️ Teknologi yang Digunakan
- **HTML5 & CSS3** — Struktur antarmuka HUD & efek kabinet arcade.
- **JavaScript (ES6+)** — Logika permainan, AI musuh, dan *procedural pixel texture generator*.
- **[Phaser 3 (v3.80.1)](https://phaser.io/)** — *2D Game Engine* & *Arcade Physics*.
- **Vercel** — *Static hosting* & konfigurasi *HTTP Security Headers*.

---

## 🚀 Cara Menjalankan di Lokal
Karena game memuat aset gambar lokal (`.png`), jalankan proyek melalui *local web server* agar tidak terblokir kebijakan CORS browser:

1. *Clone* repositori ini:
   ```bash
   git clone [https://github.com/username-kamu/asep-pulang.git](https://github.com/username-kamu/asep-pulang.git)
   cd asep-pulang

   Buka folder di VS Code, klik kanan pada index.html, lalu pilih Open with Live Server (atau gunakan npx serve . di terminal).

## 📄 Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE) — bebas digunakan untuk referensi pembelajaran, modifikasi, maupun pengembangan game retro berbasis web. Dibuat sebagai proyek eksplorasi *game development* 16-bit dengan Phaser 3 sekaligus sebagai karya portofolio.