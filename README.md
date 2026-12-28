# Survei Kepuasan Pelayanan HRGA Department

Aplikasi web **Survei Kepuasan Pelayanan HRGA Department** (PT Indocement Tunggal Prakarsa Tbk) dengan arsitektur **GitHub Pages (Frontend Statis)** + **Google Apps Script & Google Sheets (Backend API)** — 100% bebas error multi-akun Google (`/u/3/`), ringan di HP, dan anonim.

- **Link Survei (GitHub Pages)**: https://mongs22.github.io/survey-hrga/
- **Repository**: https://github.com/mongs22/survey-hrga

## Struktur Proyek
- **`docs/`** — Frontend statis untuk GitHub Pages (`Branch: main`, `Folder: /docs`):
  - `docs/index.html` — Halaman mobile-first + preview link WhatsApp.
  - `docs/styles.css` — UI mobile-first, sticky progress & bottom bar, slider 1–10 gaya volume.
  - `docs/config.js` — Endpoint API Apps Script (`SURVEY_API_URL`), 14 departemen, dan daftar pertanyaan HR/GS/Security.
  - `docs/app.js` — Alur wajib penuh (Departemen → HR → GS → Security → Masukan Terbuka) + auto-save draft + kirim data via `fetch()` (`credentials: 'omit'`).
- **Backend Google Apps Script (`.gs` / `appsscript.json`)**:
  - `Config.gs`, `SheetService.gs`, `Main.gs` (`doPost` JSON API + `setupSheets` + `resetSpreadsheetBersih`).

## Mengaktifkan GitHub Pages (1x)
1. Buka repository di GitHub → tab **Settings** → menu **Pages**.
2. Pada **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` | **Folder**: `/docs` → klik **Save**.
3. Tunggu ~1 menit, survei aktif di **https://mongs22.github.io/survey-hrga/**.
