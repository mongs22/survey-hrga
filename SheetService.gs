/**
 * Penyimpanan respon Web App ke Google Spreadsheet & pembaruan Dashboard.
 * Seluruh 3 section (HR, GS, Security) wajib diisi penuh oleh setiap responden.
 */

function getStoredWebAppUrl_() {
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty(SURVEY_CONFIG.propKeys.webAppUrl);
  if (saved) {
    return saved;
  }
  try {
    const activeUrl = ScriptApp.getService().getUrl();
    if (activeUrl) {
      return activeUrl;
    }
  } catch (err) {
    // Abaikan jika dipanggil dari konteks non-webapp
  }
  return SURVEY_CONFIG.defaultWebAppUrl || '';
}

/**
 * Menyiapkan/memperbarui header & dashboard tanpa menghapus data respon yang sudah ada.
 * Juga membersihkan trigger lama serta sheet metadata Google Form lama.
 */
function setupAllSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Skrip ini harus terikat ke Google Spreadsheet.');
  }

  cleanupLegacyFormTriggers_();
  ensureReportSheets_(ss);
  writeInfoSheet_(ss, getStoredWebAppUrl_());
  cleanupLegacySheets_(ss, false);
  orderWorkbookSheets_(ss);
  SpreadsheetApp.flush();
}

/**
 * Reset bersih seluruh Spreadsheet ke struktur Web App terbaru:
 * - Menghapus sheet lama bekas Google Form (Info & Link Form, Rekap_GS, Sheet1, Form Responses*).
 * - Menghapus seluruh baris lama & mereset ulang header + Dashboard Web App.
 * - Jika ada sheet "Form Responses" yang masih terkunci tautan Google Form lama,
 *   sheet tersebut otomatis disembunyikan dan dilaporkan di hasil.
 *
 * @return {Object} Ringkasan hasil reset.
 */
function resetSpreadsheetForWebApp_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Skrip ini harus terikat ke Google Spreadsheet.');
  }

  cleanupLegacyFormTriggers_();

  const props = PropertiesService.getScriptProperties();
  props.deleteProperty('HRGA_SURVEY_FORM_ID');
  props.deleteProperty('HRGA_SURVEY_FORM_EDIT_URL');
  props.deleteProperty('HRGA_SURVEY_FORM_PUBLISHED_URL');
  props.deleteProperty('HRGA_SURVEY_REQUIRE_LOGIN_WARNING');

  // Bersihkan isi & format sheet laporan utama agar mulai dari nol dengan struktur Web App
  const reportSheetNames = [
    SURVEY_CONFIG.sheets.summaryAll,
    SURVEY_CONFIG.sheets.hr,
    SURVEY_CONFIG.sheets.gs,
    SURVEY_CONFIG.sheets.sec
  ];
  reportSheetNames.forEach(function (name) {
    const sh = ss.getSheetByName(name);
    if (sh) {
      sh.clear();
    }
  });

  ensureReportSheets_(ss);
  writeInfoSheet_(ss, getStoredWebAppUrl_());
  const cleanupInfo = cleanupLegacySheets_(ss, true);
  orderWorkbookSheets_(ss);
  SpreadsheetApp.flush();

  return cleanupInfo;
}

/**
 * Menghapus trigger onFormSubmit lama bekas versi Google Form.
 */
function cleanupLegacyFormTriggers_() {
  try {
    const triggers = ScriptApp.getProjectTriggers();
    triggers.forEach(function (t) {
      if (t.getHandlerFunction() === 'onFormSubmit') {
        ScriptApp.deleteTrigger(t);
      }
    });
  } catch (err) {
    Logger.log('Lewati cleanup trigger: ' + err.message);
  }
}

/**
 * Memvalidasi dan menyimpan 1 respon survei lengkap (HR + GS + Security + Masukan Terbuka).
 *
 * @param {Object} payload Data respon dari client Web App.
 * @return {Object} Status penyimpanan beserta submissionId dan ringkasan rata-rata.
 */
function saveSurveySubmission_(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Data survei tidak valid.');
  }

  const department = String(payload.department || '').trim();
  if (SURVEY_CONFIG.departments.indexOf(department) === -1) {
    throw new Error('Departemen tidak valid. Silakan pilih dari daftar yang tersedia.');
  }

  const rawSections = payload.sections || {};
  const sections = {};
  const averages = {};

  ALL_SECTION_KEYS.forEach(function (secKey) {
    const def = SECTION_DEFS[secKey];
    const inputSec = rawSections[secKey];
    if (!inputSec || typeof inputSec !== 'object') {
      throw new Error('Penilaian ' + def.label + ' wajib diisi lengkap.');
    }

    const inputScores = Array.isArray(inputSec.scores) ? inputSec.scores : [];
    const scores = [];
    let sum = 0;

    for (let i = 0; i < def.questions.length; i++) {
      const val = validateScaleValue_(inputScores[i], def.shortName + ' - ' + def.questions[i]);
      scores.push(val);
      sum += val;
    }

    const overall = validateScaleValue_(inputSec.overall, def.shortName + ' - ' + def.overallQuestion);
    sum += overall;

    sections[secKey] = {
      scores: scores,
      overall: overall
    };
    averages[secKey] = Number((sum / (def.questions.length + 1)).toFixed(1));
  });

  const rawFeedback = payload.feedback || {};
  const feedback = {};
  SURVEY_CONFIG.openFeedback.questions.forEach(function (q) {
    feedback[q.id] = String(rawFeedback[q.id] || '').trim();
  });

  const submissionId = Utilities.getUuid();
  const timestamp = new Date();
  const parsed = {
    submissionId: submissionId,
    timestamp: timestamp,
    department: department,
    sections: sections,
    feedback: feedback
  };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    ensureReportSheets_(ss);
    appendSubmissionRows_(ss, parsed);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  return {
    ok: true,
    submissionId: submissionId,
    averages: averages,
    timestamp: Utilities.formatDate(timestamp, Session.getScriptTimeZone() || 'Asia/Jakarta', 'dd MMM yyyy, HH:mm') + ' WIB'
  };
}

function validateScaleValue_(val, questionLabel) {
  const num = Number(val);
  if (!Number.isInteger(num) || num < SURVEY_CONFIG.ratingMin || num > SURVEY_CONFIG.ratingMax) {
    throw new Error('Nilai rating (1-10) belum lengkap untuk: ' + questionLabel);
  }
  return num;
}

function appendSubmissionRows_(ss, parsed) {
  ss.getSheetByName(SURVEY_CONFIG.sheets.summaryAll).appendRow(buildSummaryRow_(parsed));
  ss.getSheetByName(SURVEY_CONFIG.sheets.hr).appendRow(buildSectionRow_(parsed, 'HR', 'improve_hr'));
  ss.getSheetByName(SURVEY_CONFIG.sheets.gs).appendRow(buildSectionRow_(parsed, 'GS', 'improve_gs'));
  ss.getSheetByName(SURVEY_CONFIG.sheets.sec).appendRow(buildSectionRow_(parsed, 'SEC', 'improve_sec'));
}

function buildSummaryRow_(parsed) {
  const row = [
    parsed.timestamp,
    parsed.department
  ];

  ALL_SECTION_KEYS.forEach(function (secKey) {
    const secData = parsed.sections[secKey];
    secData.scores.forEach(function (s) {
      row.push(s);
    });
    row.push(secData.overall);
  });

  SURVEY_CONFIG.openFeedback.questions.forEach(function (q) {
    row.push(parsed.feedback[q.id]);
  });

  row.push(parsed.submissionId);
  return row;
}

function buildSectionRow_(parsed, secKey, improveFeedbackId) {
  const secData = parsed.sections[secKey];
  const row = [
    parsed.timestamp,
    parsed.department
  ];

  secData.scores.forEach(function (s) {
    row.push(s);
  });
  row.push(secData.overall);
  row.push(parsed.feedback.keep_good);
  row.push(parsed.feedback[improveFeedbackId]);
  row.push(parsed.feedback.other_suggestion);
  row.push(parsed.submissionId);
  return row;
}

function ensureReportSheets_(ss) {
  setupSummaryAllSheet_(ss);
  setupSectionSheet_(ss, SURVEY_CONFIG.sheets.hr, 'HR', 'Apa 1 hal yang paling perlu diperbaiki dari HR?');
  setupSectionSheet_(ss, SURVEY_CONFIG.sheets.gs, 'GS', 'Apa 1 hal yang paling perlu diperbaiki dari General Service (GS)?');
  setupSectionSheet_(ss, SURVEY_CONFIG.sheets.sec, 'SEC', 'Apa 1 hal yang paling perlu diperbaiki dari Security?');
  setupDashboardSheet_(ss);
}

function setupSummaryAllSheet_(ss) {
  const headers = ['Timestamp', 'Departemen'];
  ALL_SECTION_KEYS.forEach(function (secKey) {
    const def = SECTION_DEFS[secKey];
    def.questions.forEach(function (q) {
      headers.push('[' + def.shortName + '] ' + q);
    });
    headers.push('[' + def.shortName + '] ' + def.overallQuestion + ' (1-10)');
  });

  SURVEY_CONFIG.openFeedback.questions.forEach(function (q) {
    headers.push('[Masukan] ' + q.label);
  });
  headers.push('Submission ID');

  ensureHeaderSheet_(ss, SURVEY_CONFIG.sheets.summaryAll, headers, '#1F4E78');
}

function setupSectionSheet_(ss, sheetName, secKey, improveHeader) {
  const def = SECTION_DEFS[secKey];
  const headers = ['Timestamp', 'Departemen']
    .concat(def.questions)
    .concat([
      def.overallQuestion + ' (1-10)',
      'Hal yang Sudah Baik (HR, GS, Security)',
      improveHeader,
      'Saran Lain untuk Perusahaan',
      'Submission ID'
    ]);

  ensureHeaderSheet_(ss, sheetName, headers, '#2E75B6');
}

function ensureHeaderSheet_(ss, sheetName, headers, headerBg) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }

  const currentLastCol = sheet.getLastColumn();
  let needsHeader = sheet.getLastRow() === 0 || currentLastCol !== headers.length;
  if (!needsHeader) {
    const existing = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    for (let i = 0; i < headers.length; i++) {
      if (existing[i] !== headers[i]) {
        needsHeader = true;
        break;
      }
    }
  }

  if (needsHeader) {
    if (currentLastCol > 0) {
      sheet.getRange(1, 1, 1, currentLastCol).clear();
    }
    sheet.getRange(1, 1, 1, headers.length)
      .setValues([headers])
      .setFontWeight('bold')
      .setBackground(headerBg)
      .setFontColor('#FFFFFF')
      .setWrap(true)
      .setVerticalAlignment('middle');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(2, 130);
    for (let c = 3; c <= headers.length; c++) {
      sheet.setColumnWidth(c, 165);
    }
  }
}

function setupDashboardSheet_(ss) {
  let sheet = ss.getSheetByName(SURVEY_CONFIG.sheets.dashboard);
  if (!sheet) {
    sheet = ss.insertSheet(SURVEY_CONFIG.sheets.dashboard);
  }
  sheet.clear();

  sheet.getRange('A1:D1').merge()
    .setValue('DASHBOARD RINGKASAN - SURVEI KEPUASAN PELAYANAN HRGA DEPARTMENT')
    .setFontWeight('bold')
    .setFontSize(13)
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 34);

  sheet.getRange('A2:D2').merge()
    .setValue('Skala penilaian: 1 (Sangat Tidak Puas) s.d. 10 (Sangat Puas). Seluruh 3 section (HR, GS, Security) wajib dinilai oleh setiap responden.')
    .setFontStyle('italic')
    .setFontColor('#444444');

  // Tabel 1: Ringkasan per Section
  sheet.getRange('A4:D4')
    .setValues([['Ringkasan Section', 'Jumlah Responden', 'Rata-rata Kepuasan Keseluruhan (1-10)', 'Sheet Sumber']])
    .setFontWeight('bold')
    .setBackground('#D9E1F2');

  const hrOverallCol = colToLetter_(2 + SECTION_DEFS.HR.questions.length + 1);
  const gsOverallCol = colToLetter_(2 + SECTION_DEFS.GS.questions.length + 1);
  const secOverallCol = colToLetter_(2 + SECTION_DEFS.SEC.questions.length + 1);

  const summaryTable = [
    ['Total Seluruh Responden', '=COUNTA(' + SURVEY_CONFIG.sheets.summaryAll + '!A2:A)', '-', SURVEY_CONFIG.sheets.summaryAll],
    ['Human Resource (HR)', '=COUNTA(' + SURVEY_CONFIG.sheets.hr + '!A2:A)', '=IFERROR(AVERAGE(' + SURVEY_CONFIG.sheets.hr + '!' + hrOverallCol + '2:' + hrOverallCol + '), "-")', SURVEY_CONFIG.sheets.hr],
    ['General Service (GS)', '=COUNTA(' + SURVEY_CONFIG.sheets.gs + '!A2:A)', '=IFERROR(AVERAGE(' + SURVEY_CONFIG.sheets.gs + '!' + gsOverallCol + '2:' + gsOverallCol + '), "-")', SURVEY_CONFIG.sheets.gs],
    ['Security', '=COUNTA(' + SURVEY_CONFIG.sheets.sec + '!A2:A)', '=IFERROR(AVERAGE(' + SURVEY_CONFIG.sheets.sec + '!' + secOverallCol + '2:' + secOverallCol + '), "-")', SURVEY_CONFIG.sheets.sec]
  ];
  sheet.getRange(5, 1, summaryTable.length, 4).setValues(summaryTable);
  sheet.getRange(6, 3, 3, 1).setNumberFormat('0.00');

  let currentRow = 10;
  const sectionSheets = {
    HR: SURVEY_CONFIG.sheets.hr,
    GS: SURVEY_CONFIG.sheets.gs,
    SEC: SURVEY_CONFIG.sheets.sec
  };

  // Tabel 2+: Detail rata-rata per pertanyaan tiap section
  ALL_SECTION_KEYS.forEach(function (secKey) {
    const def = SECTION_DEFS[secKey];
    const srcSheet = sectionSheets[secKey];

    sheet.getRange(currentRow, 1, 1, 4).merge()
      .setValue('DETAIL PENILAIAN - ' + def.label.toUpperCase())
      .setFontWeight('bold')
      .setBackground('#2E75B6')
      .setFontColor('#FFFFFF');
    currentRow++;

    sheet.getRange(currentRow, 1, 1, 4)
      .setValues([['No', 'Pertanyaan / Indikator Penilaian', 'Jumlah Penilai', 'Rata-rata Skor (1-10)']])
      .setFontWeight('bold')
      .setBackground('#D9E1F2');
    currentRow++;

    const allItems = def.questions.concat([def.overallQuestion]);
    const rowsData = allItems.map(function (qText, idx) {
      const colLetter = colToLetter_(3 + idx);
      const rangeRef = srcSheet + '!' + colLetter + '2:' + colLetter;
      return [
        idx + 1,
        qText,
        '=COUNT(' + rangeRef + ')',
        '=IFERROR(AVERAGE(' + rangeRef + '), "-")'
      ];
    });

    sheet.getRange(currentRow, 1, rowsData.length, 4).setValues(rowsData);
    sheet.getRange(currentRow, 4, rowsData.length, 1).setNumberFormat('0.00');
    currentRow += rowsData.length + 2;
  });

  // Tabel Terakhir: Jumlah Responden per Departemen
  sheet.getRange(currentRow, 1, 1, 4).merge()
    .setValue('PARTISIPASI PER DEPARTEMEN')
    .setFontWeight('bold')
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF');
  currentRow++;

  sheet.getRange(currentRow, 1, 1, 4)
    .setValues([['No', 'Departemen', 'Jumlah Responden', 'Persentase']])
    .setFontWeight('bold')
    .setBackground('#D9E1F2');
  currentRow++;

  const deptRows = SURVEY_CONFIG.departments.map(function (dept, idx) {
    return [
      idx + 1,
      dept,
      '=COUNTIF(' + SURVEY_CONFIG.sheets.summaryAll + '!B2:B, "' + dept + '")',
      '=IFERROR(C' + (currentRow + idx) + '/$B$5, 0)'
    ];
  });
  sheet.getRange(currentRow, 1, deptRows.length, 4).setValues(deptRows);
  sheet.getRange(currentRow, 4, deptRows.length, 1).setNumberFormat('0.0%');

  sheet.setColumnWidth(1, 55);
  sheet.setColumnWidth(2, 540);
  sheet.setColumnWidth(3, 170);
  sheet.setColumnWidth(4, 210);
}

function writeInfoSheet_(ss, webAppUrl) {
  let sheet = ss.getSheetByName(SURVEY_CONFIG.sheets.info);
  if (!sheet) {
    sheet = ss.insertSheet(SURVEY_CONFIG.sheets.info);
  }
  sheet.clear();

  const rows = [
    ['INFORMASI WEB APP SURVEI HRGA DEPARTMENT', ''],
    ['Terakhir Diperbarui', new Date()],
    ['Link Survei Web App (Bagikan ke Responden)', webAppUrl || '(Belum di-deploy)'],
    ['Link Spreadsheet', ss.getUrl()],
    ['', ''],
    ['CATATAN PENGGUNAAN', ''],
    ['1. Responden wajib mengisi seluruh 3 section (HR, GS, Security) secara berurutan dengan skala slider 1-10.', ''],
    ['2. Jawaban langsung tersimpan ke "Rekap_Responden", "Rekap_HR", "Rekap_GS", dan "Rekap_Security".', ''],
    ['3. Ringkasan nilai dan partisipasi departemen otomatis terhitung di "Ringkasan_Dashboard".', ''],
    ['4. Jika ingin membersihkan ulang seluruh sheet lama, jalankan menu "Survei HRGA > Reset Bersih Spreadsheet".', '']
  ];

  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
  sheet.getRange('A1:B1').merge()
    .setFontWeight('bold')
    .setFontSize(12)
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF');
  sheet.getRange('A6:B6').merge()
    .setFontWeight('bold')
    .setBackground('#D9E1F2');
  sheet.getRange('A2:A4').setFontWeight('bold');
  sheet.setColumnWidth(1, 300);
  sheet.setColumnWidth(2, 620);
}

/**
 * Menghapus (atau menyembunyikan jika terkunci tautan Google Form) sheet-sheet lama.
 *
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {boolean} forceRemoveAll Jika true, hapus semua sheet di luar 6 sheet Web App.
 * @return {{deleted: string[], hiddenLinkedForms: string[]}}
 */
function cleanupLegacySheets_(ss, forceRemoveAll) {
  const keepSet = {};
  Object.keys(SURVEY_CONFIG.sheets).forEach(function (k) {
    keepSet[SURVEY_CONFIG.sheets[k]] = true;
  });

  const deleted = [];
  const hiddenLinkedForms = [];
  const sheets = ss.getSheets();

  sheets.forEach(function (sh) {
    const name = sh.getName();
    if (keepSet[name]) {
      return;
    }

    const isMetadataLegacy = name === 'Info & Link Form';
    const isLegacyTab =
      name === 'Sheet1' ||
      name === 'Rekap_GA' ||
      /^Form Responses\s*\d*$/i.test(name) ||
      /^Jawaban Formulir\s*\d*$/i.test(name);

    const shouldRemove = forceRemoveAll || isMetadataLegacy || (isLegacyTab && sh.getLastRow() <= 1);
    if (!shouldRemove || ss.getSheets().length <= 1) {
      return;
    }

    try {
      ss.deleteSheet(sh);
      deleted.push(name);
    } catch (err) {
      // Sheet "Form Responses" yang masih terhubung ke Google Form lama tidak bisa dihapus sebelum di-unlink.
      // Sembunyikan sheet agar tampilan Spreadsheet bersih.
      try {
        sh.hideSheet();
        hiddenLinkedForms.push(name);
      } catch (hideErr) {
        Logger.log('Gagal menyembunyikan sheet ' + name + ': ' + hideErr.message);
      }
    }
  });

  return {
    deleted: deleted,
    hiddenLinkedForms: hiddenLinkedForms
  };
}

function orderWorkbookSheets_(ss) {
  const desiredOrder = [
    SURVEY_CONFIG.sheets.dashboard,
    SURVEY_CONFIG.sheets.summaryAll,
    SURVEY_CONFIG.sheets.hr,
    SURVEY_CONFIG.sheets.gs,
    SURVEY_CONFIG.sheets.sec,
    SURVEY_CONFIG.sheets.info
  ];

  let pos = 1;
  desiredOrder.forEach(function (name) {
    const sh = ss.getSheetByName(name);
    if (sh) {
      if (sh.isSheetHidden()) {
        sh.showSheet();
      }
      ss.setActiveSheet(sh);
      ss.moveActiveSheet(pos);
      pos++;
    }
  });
  const dashboard = ss.getSheetByName(SURVEY_CONFIG.sheets.dashboard);
  if (dashboard) {
    ss.setActiveSheet(dashboard);
  }
}

function colToLetter_(colNum) {
  let temp = '';
  let num = colNum;
  while (num > 0) {
    const rem = (num - 1) % 26;
    temp = String.fromCharCode(65 + rem) + temp;
    num = (num - rem - 1) / 26;
  }
  return temp;
}
