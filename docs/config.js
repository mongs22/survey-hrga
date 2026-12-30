/**
 * Konfigurasi Frontend Statis Survei HRGA Department
 * Endpoint API Apps Script (/exec) terhubung ke Google Spreadsheet.
 */
window.SURVEY_API_URL = 'https://script.google.com/macros/s/AKfycbyoa2W8BQ93g9mgu5ctliUGJsyLnSpmf71SACh8v6AuEHjz-0hPX-1rH_CZcspbYmB3/exec';

window.SURVEY_DATA = {
  formTitle: 'Survei Kepuasan Pelayanan HRGA Department',
  companyName: 'PT Indocement Tunggal Prakarsa Tbk',
  formDescription: [
    'Yth. Bapak/Ibu Karyawan PT Indocement Tunggal Prakarsa Tbk,',
    'Dalam rangka meningkatkan kualitas pelayanan HRGA Department, kami mohon kesediaan Bapak/Ibu untuk menilai seluruh layanan kami secara berurutan: Human Resource (HR), General Service (GS), dan Security, dilanjutkan dengan masukan terbuka.',
    'Survei ini 100% anonim dan hanya membutuhkan waktu sekitar 3 menit. Seluruh masukan Anda menjadi bahan evaluasi untuk pelayanan yang lebih baik.'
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
      { id: 'keep_good', label: 'Apa yang sudah baik dari HR, GS, dan Security dan perlu dipertahankan?' },
      { id: 'improve_hr', label: 'Apa 1 hal yang paling perlu diperbaiki dari HR?' },
      { id: 'improve_gs', label: 'Apa 1 hal yang paling perlu diperbaiki dari General Service (GS)?' },
      { id: 'improve_sec', label: 'Apa 1 hal yang paling perlu diperbaiki dari Security?' },
      { id: 'other_suggestion', label: 'Saran lain untuk perusahaan?' }
    ]
  },
  sectionOrder: ['HR', 'GS', 'SEC'],
  sections: {
    HR: {
      key: 'HR',
      label: 'Human Resource (HR)',
      shortName: 'HR',
      accent: '#1d4ed8',
      accentSoft: '#eff6ff',
      accentBorder: '#bfdbfe',
      highlightIndex: 9,
      pageTitle: 'Human Resource (HR)',
      pageDescription: 'Geser slider atau ketuk angka 1 s.d. 10 sesuai pengalaman Anda terhadap layanan HR.',
      questions: [
        'Apakah petugas HR memberikan pelayanan dengan ramah dan sopan?',
        'Apakah HR memberikan respons dengan cepat terhadap pertanyaan atau kebutuhan karyawan?',
        'Apakah informasi dan penjelasan yang diberikan HR mudah dipahami?',
        'Apakah HR memberikan solusi yang tepat atas permasalahan karyawan?',
        'Apakah proses administrasi HR berjalan dengan mudah dan cepat?',
        'Apakah HR memberikan pelayanan secara adil dan profesional?',
        'Apakah HR mudah dihubungi ketika karyawan membutuhkan bantuan?',
        'Apakah HR menjaga kerahasiaan informasi pribadi karyawan?',
        'Apakah Anda merasa kebutuhan dan aspirasi karyawan diperhatikan oleh HR?',
        'Seberapa puas Anda terhadap pelayanan HR secara keseluruhan?'
      ]
    },
    GS: {
      key: 'GS',
      label: 'General Service (GS)',
      shortName: 'GS',
      accent: '#0f766e',
      accentSoft: '#f0fdfa',
      accentBorder: '#99f6e4',
      highlightIndex: 9,
      pageTitle: 'General Service (GS)',
      pageDescription: 'Geser slider atau ketuk angka 1 s.d. 10 sesuai pengalaman Anda terhadap fasilitas & layanan GS.',
      questions: [
        'Kebersihan area umum terjaga dengan baik (seperti: jalan utama, taman, dan saluran air)',
        'Fasilitas umum berfungsi dengan baik (pengantaran air minum, toilet umum, PJU, dan area parkir)',
        'Permintaan perbaikan fasilitas ditangani dengan cepat',
        'Layanan kantin / katering memuaskan (rasa, kebersihan, dan pilihan menu utama/menu spesial)',
        'Layanan transportasi / kendaraan operasional dalam kondisi layak & bersih serta driver sopan',
        'Pengadaan kebutuhan kerja dapat terakomodasi dengan baik dan memuaskan (seperti: permintaan ATK, pengadaan seragam, dan kebutuhan peralatan housekeeping)',
        'Petugas GS ramah dan sigap saat dimintai bantuan',
        'Penyelenggaraan event besar perusahaan (seperti HUT perusahaan, perayaan hari besar, dan acara korporat) berjalan tertib, meriah, dan memuaskan',
        'Program wisata / rekreasi / liburan karyawan direncanakan dengan baik, terorganisasi, dan menyenangkan',
        'Secara keseluruhan, kepuasan saya terhadap General Service (GS)'
      ]
    },
    SEC: {
      key: 'SEC',
      label: 'Security',
      shortName: 'Security',
      accent: '#4338ca',
      accentSoft: '#eef2ff',
      accentBorder: '#c7d2fe',
      highlightIndex: -1,
      pageTitle: 'Security',
      pageDescription: 'Geser slider atau ketuk angka 1 s.d. 10 sesuai pengalaman Anda terhadap keamanan & petugas Security.',
      questions: [
        'Petugas Security ramah dan sopan saat bertugas',
        'Petugas Security terlihat profesional dan disiplin',
        'Saya merasa aman bekerja dan parkir di perusahaan',
        'Pemeriksaan di gerbang tertib, cepat, dan tidak bertele-tele',
        'Security cepat datang dan membantu saat ada kejadian (insiden, kecelakaan, keributan, atau kehilangan)',
        'Security rutin terlihat di area kerja saya',
        'Aturan keamanan diterapkan adil ke semua orang',
        'Security memberikan arahan dengan jelas saat saya bertanya',
        'Proses lapor barang hilang mudah dan ditindaklanjuti',
        'Security paham prosedur kebakaran, evakuasi, dan P3K dasar'
      ]
    }
  }
};
