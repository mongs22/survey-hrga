/**
 * Entry point Web App / REST API (doGet, doPost, submitSurvey) dan menu Spreadsheet Survei HRGA.
 */

function doGet(e) {
  if (e && e.parameter && e.parameter.mode === 'health') {
    return jsonOutput_({
      ok: true,
      service: 'HRGA Survey API',
      timestamp: new Date().toISOString()
    });
  }

  const template = HtmlService.createTemplateFromFile('Index');
  template.surveyConfigJson = JSON.stringify({
    formTitle: SURVEY_CONFIG.formTitle,
    companyName: SURVEY_CONFIG.companyName,
    formDescription: SURVEY_CONFIG.formDescription,
    confirmationMessage: SURVEY_CONFIG.confirmationMessage,
    departments: SURVEY_CONFIG.departments,
    ratingMin: SURVEY_CONFIG.ratingMin,
    ratingMax: SURVEY_CONFIG.ratingMax,
    scaleLabels: SURVEY_CONFIG.scaleLabels,
    openFeedback: SURVEY_CONFIG.openFeedback,
    sections: SECTION_DEFS,
    sectionOrder: ALL_SECTION_KEYS
  });

  return template.evaluate()
    .setTitle(SURVEY_CONFIG.formTitle)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Endpoint HTTP POST untuk frontend statis (Vercel / GitHub Pages / Cloudflare Pages).
 * Menggunakan Content-Type text/plain dari browser agar bebas CORS preflight dan bebas
 * bug multi-akun Google (/u/1/, /u/3/).
 */
function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!rawBody) {
      return jsonOutput_({ ok: false, error: 'Payload kosong.' });
    }
    const payload = JSON.parse(rawBody);
    const result = saveSurveySubmission_(payload);
    return jsonOutput_(result);
  } catch (err) {
    return jsonOutput_({
      ok: false,
      error: err && err.message ? err.message : 'Terjadi kesalahan saat menyimpan survei.'
    });
  }
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Helper untuk menyisipkan file HTML (CSS/JS) ke dalam template Index.html.
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Endpoint google.script.run (jika dibuka langsung dari Web App Apps Script).
 *
 * @param {Object} payload
 * @return {Object}
 */
function submitSurvey(payload) {
  return saveSurveySubmission_(payload);
}

/* ==================== MENU & SETUP SPREADSHEET ==================== */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Survei HRGA')
    .addItem('1. Siapkan / Perbarui Sheet & Dashboard', 'menuSetupSheets')
    .addItem('2. Simpan Link Web App / Frontend', 'menuSetWebAppUrl')
    .addItem('3. Lihat Link Survei', 'menuShowWebAppUrl')
    .addSeparator()
    .addItem('Reset Bersih Spreadsheet (Hapus Sheet Lama)', 'menuResetSpreadsheetBersih')
    .addToUi();
}

/**
 * Menyiapkan sheet rekap & dashboard tanpa menghapus data respon.
 * Aman dijalankan dari Apps Script Editor.
 */
function setupSheets() {
  setupAllSheets_();
  Logger.log('Seluruh sheet rekap & dashboard Web App berhasil disiapkan.');
}

/**
 * Reset total Spreadsheet ke versi Web App terbaru (menghapus sheet lama & data uji coba lama).
 */
function resetSpreadsheetBersih() {
  const res = resetSpreadsheetForWebApp_();
  Logger.log('Reset bersih selesai.');
  if (res.deleted.length > 0) {
    Logger.log('Sheet lama dihapus: ' + res.deleted.join(', '));
  }
  if (res.hiddenLinkedForms.length > 0) {
    Logger.log('Sheet terhubung Google Form lama disembunyikan: ' + res.hiddenLinkedForms.join(', '));
  }
  return res;
}

function menuSetupSheets() {
  setupSheets();
  SpreadsheetApp.getUi().alert(
    'Berhasil',
    'Sheet Rekap_Responden, Rekap_HR, Rekap_GS, Rekap_Security, Ringkasan_Dashboard, dan Info & Link Survei berhasil disiapkan/diperbarui.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

function menuResetSpreadsheetBersih() {
  const ui = SpreadsheetApp.getUi();
  const confirm = ui.alert(
    'Reset Bersih Spreadsheet?',
    'Tindakan ini akan menghapus seluruh sheet lama bekas Google Form serta mengosongkan data uji coba lama, lalu membuat ulang 6 sheet baru untuk Survei HRGA (skala 1-10).\n\nLanjutkan?',
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) {
    return;
  }

  const res = resetSpreadsheetBersih();
  let msg = 'Spreadsheet berhasil di-reset bersih ke struktur terbaru!';
  if (res.deleted.length > 0) {
    msg += '\n\nSheet lama dihapus:\n- ' + res.deleted.join('\n- ');
  }
  if (res.hiddenLinkedForms.length > 0) {
    msg += '\n\nSheet bekas Google Form yang masih tertaut otomatis disembunyikan:\n- ' + res.hiddenLinkedForms.join('\n- ');
  }
  ui.alert('Reset Selesai', msg, ui.ButtonSet.OK);
}

function menuSetWebAppUrl() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt(
    'Simpan Link Survei',
    'Tempelkan URL Survei (mis. URL Vercel/GitHub Pages atau URL Web App /exec):',
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() !== ui.Button.OK) {
    return;
  }
  const url = String(res.getResponseText() || '').trim();
  if (!url) {
    return;
  }
  PropertiesService.getScriptProperties().setProperty(SURVEY_CONFIG.propKeys.webAppUrl, url);
  writeInfoSheet_(SpreadsheetApp.getActiveSpreadsheet(), url);
  ui.alert('Tersimpan', 'Link Survei berhasil disimpan ke sheet "Info & Link Survei".', ui.ButtonSet.OK);
}

function menuShowWebAppUrl() {
  const ui = SpreadsheetApp.getUi();
  const url = getStoredWebAppUrl_();
  if (!url) {
    ui.alert('Belum Tersedia', 'Link Survei belum disimpan. Pilih menu "2. Simpan Link Web App / Frontend".', ui.ButtonSet.OK);
    return;
  }
  ui.alert('Link Survei', url, ui.ButtonSet.OK);
}
