/**
 * Konfigurasi Survei Kepuasan Pelayanan HRGA Department
 * PT Indocement Tunggal Prakarsa Tbk (Web App + Google Sheets)
 */

const SURVEY_CONFIG = {
  formTitle: 'Survei Kepuasan Pelayanan HRGA Department',
  companyName: 'PT Indocement Tunggal Prakarsa Tbk',
  formDescription: [
    'Yth. Bapak/Ibu Karyawan PT Indocement Tunggal Prakarsa Tbk,',
    'Dalam rangka meningkatkan kualitas pelayanan HRGA Department, kami mohon kesediaan Bapak/Ibu untuk menilai seluruh layanan kami secara berurutan: Human Resource (HR), General Service (GS), dan Security, dilanjutkan dengan masukan terbuka.',
    'Survei ini 100% anonim dan hanya membutuhkan waktu sekitar 2–3 menit. Seluruh masukan Anda menjadi bahan evaluasi untuk pelayanan yang lebih baik.'
  ],
  confirmationMessage: 'Terima kasih atas waktu dan partisipasi Bapak/Ibu. Seluruh penilaian dan masukan anonim Anda telah tersimpan untuk evaluasi peningkatan kualitas pelayanan HRGA Department.',
  departments: [
    'SHE',
    'Supply',
    'Mining',
    'Produksi',
    'Maintenance',
    'MCC',
    'TSD',
    'Packing',
    'MIS',
    'Paperbag',
    'Delivery',
    'GMO',
    'PMO',
    'QC'
  ],
  ratingMin: 1,
  ratingMax: 10,
  scaleLabels: {
    left: 'Sangat Tidak Puas',
    right: 'Sangat Puas'
  },
  openFeedback: {
    title: 'Masukan Terbuka',
    description: 'Bagian ini bersifat opsional (tidak wajib). Ceritakan hal baik maupun saran perbaikan agar pelayanan HRGA semakin optimal.',
    questions: [
      {
        id: 'keep_good',
        label: 'Apa yang sudah baik dari HR, GS, dan Security dan perlu dipertahankan?'
      },
      {
        id: 'improve_hr',
        label: 'Apa 1 hal yang paling perlu diperbaiki dari HR?'
      },
      {
        id: 'improve_gs',
        label: 'Apa 1 hal yang paling perlu diperbaiki dari General Service (GS)?'
      },
      {
        id: 'improve_sec',
        label: 'Apa 1 hal yang paling perlu diperbaiki dari Security?'
      },
      {
        id: 'other_suggestion',
        label: 'Saran lain untuk perusahaan?'
      }
    ]
  },
  sheets: {
    dashboard: 'Ringkasan_Dashboard',
    summaryAll: 'Rekap_Responden',
    hr: 'Rekap_HR',
    gs: 'Rekap_GS',
    sec: 'Rekap_Security',
    info: 'Info & Link Survei'
  },
  propKeys: {
    webAppUrl: 'HRGA_WEBAPP_URL'
  },
  defaultWebAppUrl: 'https://mongs22.github.io/survey-hrga/'
};

const SECTION_DEFS = {
  HR: {
    key: 'HR',
    stepNumber: 2,
    label: 'Human Resource (HR)',
    shortName: 'HR',
    accent: '#1d4ed8',
    accentSoft: '#eff6ff',
    accentBorder: '#bfdbfe',
    pageTitle: 'Human Resource (HR)',
    pageDescription: 'Geser slider atau ketuk angka 1 s.d. 10 sesuai pengalaman Anda terhadap layanan HR.',
    questions: [
      'HR mudah dihubungi dan cepat merespons',
      'Proses cuti, izin, dan administrasi karyawan mudah dan cepat',
      'Informasi dari HR jelas (contoh: peraturan, BPJS, jadwal)',
      'Slip gaji tepat waktu, akurat, dan mudah dipahami',
      'Petugas HR ramah, mau mendengarkan, dan adil ke semua karyawan',
      'Keluhan karyawan ditindaklanjuti sampai selesai',
      'Pelatihan dan kegiatan karyawan dari HR bermanfaat dan menarik'
    ],
    overallQuestion: 'Secara keseluruhan, kepuasan saya terhadap HR'
  },
  GS: {
    key: 'GS',
    stepNumber: 3,
    label: 'General Service (GS)',
    shortName: 'GS',
    accent: '#0f766e',
    accentSoft: '#f0fdfa',
    accentBorder: '#99f6e4',
    pageTitle: 'General Service (GS)',
    pageDescription: 'Geser slider atau ketuk angka 1 s.d. 10 sesuai pengalaman Anda terhadap fasilitas & layanan GS.',
    questions: [
      'Kebersihan area kerja, toilet, dan pantry terjaga dengan baik',
      'Fasilitas umum berfungsi baik (contoh: air minum, AC, lampu, tempat parkir)',
      'Permintaan perbaikan fasilitas ditangani dengan cepat',
      'Layanan kantin / katering memuaskan (rasa, kebersihan, dan antrean)',
      'Layanan transportasi / kendaraan operasional memuaskan',
      'Pengadaan ATK, seragam, dan perlengkapan kerja tepat waktu',
      'Petugas GS ramah dan sigap saat dimintai bantuan'
    ],
    overallQuestion: 'Secara keseluruhan, kepuasan saya terhadap General Service (GS)'
  },
  SEC: {
    key: 'SEC',
    stepNumber: 4,
    label: 'Security',
    shortName: 'Security',
    accent: '#4338ca',
    accentSoft: '#eef2ff',
    accentBorder: '#c7d2fe',
    pageTitle: 'Security',
    pageDescription: 'Geser slider atau ketuk angka 1 s.d. 10 sesuai pengalaman Anda terhadap keamanan & petugas Security.',
    questions: [
      'Petugas Security ramah dan sopan saat bertugas',
      'Pemeriksaan di gerbang masuk / keluar berjalan tertib dan tidak bertele-tele',
      'Area parkir dan lingkungan perusahaan terasa aman',
      'Security sigap membantu saat ada kejadian / keadaan darurat',
      'Aturan keamanan diterapkan adil ke semua orang, termasuk tamu dan atasan',
      'Patroli Security terlihat rutin di area kerja saya',
      'Saya merasa aman menitipkan barang / kendaraan di perusahaan'
    ],
    overallQuestion: 'Secara keseluruhan, kepuasan saya terhadap Security'
  }
};

const ALL_SECTION_KEYS = ['HR', 'GS', 'SEC'];
