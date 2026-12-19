/**
 * ════════════════════════════════════════════════════════════════
 *  Design in Circulation — Google Apps Script 백엔드
 *  Google Forms + Sheets + Drive 로 포트폴리오 작품을 관리합니다.
 *
 *  이 스크립트는 "Google Sheets 스프레드시트에 연결된(바인딩된)" 스크립트로
 *  붙여 넣어 사용합니다. (스프레드시트 → 확장 프로그램 → Apps Script)
 *
 *  하는 일
 *   1) 시트 구조 만들기 (Projects / Profile / Log)
 *   2) 관리자용 Google Form 만들기 (파일 업로드 질문은 수동 추가 — README 참고)
 *   3) 폼 제출 → 신규 등록 / 수정 / 비공개 처리
 *   4) 공개 작품만 JSON으로 제공하는 읽기 전용 데이터 API (doGet)
 *   5) 공개 작품 이미지에 한해 동작하는 이미지 프록시 (doGet?action=image)
 * ════════════════════════════════════════════════════════════════
 */

/* ───────────── 설정 ───────────── */

var CONFIG = {
  SHEET_PROJECTS: 'Projects',
  SHEET_PROFILE: 'Profile',
  SHEET_LOG: 'Log',
  IMAGE_FOLDER_NAME: 'Portfolio Images', // 업로드 이미지를 정리해 둘 Drive 폴더
  IMAGE_WIDTH: 1800, // 홈페이지에 보낼 이미지 최대 너비(px)
  CACHE_SECONDS: 300, // API 응답 캐시 (작품 등록·시트 수정 시 자동 초기화)
  PROXY_MAX_BYTES: 8 * 1024 * 1024, // 이미지 프록시가 보낼 수 있는 최대 원본 크기
  NOTIFY_ON_ERROR: true, // 처리 오류 시 소유자에게 메일 알림
  ID_PATTERN: /^[a-z0-9][a-z0-9-]{1,48}$/,
};

/** Projects 시트 열 순서 — 열 이름을 바꾸면 홈페이지가 데이터를 찾지 못합니다. */
var PROJECT_COLUMNS = [
  'id', 'title', 'categories', 'display', 'order', 'visible', 'color',
  'year', 'duration', 'teamType', 'role', 'tools',
  'summary', 'overview', 'intent', 'research', 'concept', 'process', 'outcome', 'reflection',
  'coverId', 'mainImageId', 'finalImageIds', 'processImageIds',
  'videoUrl', 'links', 'createdAt', 'updatedAt', 'sample',
];

/**
 * 폼 질문 제목 → 데이터 필드
 * " (수정)"으로 끝나는 제목은 자동으로 같은 필드로 처리됩니다.
 * 질문 제목을 바꾸려면 여기도 함께 바꿔 주세요.
 */
var FIELD_MAP = {
  '요청 유형': 'requestType',
  '프로젝트 고유 ID': 'id',
  '프로젝트 제목': 'title',
  '프로젝트 카테고리': 'categories',
  '전시 위치': 'display',
  '앨범 커버 이미지': 'coverId',
  '상세 페이지 메인 이미지': 'mainImageId',
  '추가 결과물 이미지': 'finalImageIds',
  '디자인 과정 이미지': 'processImageIds',
  '짧은 프로젝트 설명': 'summary',
  '상세 프로젝트 설명': 'overview',
  '기획 의도': 'intent',
  '문제 정의 및 리서치': 'research',
  '디자인 콘셉트': 'concept',
  '디자인 과정 설명': 'process',
  '최종 결과물 설명': 'outcome',
  '작업 후기': 'reflection',
  '작업 연도': 'year',
  '작업 기간': 'duration',
  '작업 형태': 'teamType',
  '담당 역할': 'role',
  '사용 프로그램': 'tools',
  '대표 컬러 HEX 코드': 'color',
  '영상 링크': 'videoUrl',
  '외부 링크': 'links',
  '표시 순서': 'order',
  '공개 여부': 'visibility',
};

var IMAGE_FIELDS = ['coverId', 'mainImageId', 'finalImageIds', 'processImageIds'];
var MULTI_IMAGE_FIELDS = ['finalImageIds', 'processImageIds'];

var CATEGORY_CHOICES = ['BRANDING', 'EDITORIAL', 'GRAPHIC', 'ILLUSTRATION', 'CHARACTER', 'UI/UX', 'MOTION', 'EXPERIMENTAL', 'PACKAGING', 'TYPOGRAPHY', 'POSTER'];

/** Profile 시트 기본 항목 */
var PROFILE_ROWS = [
  ['name', 'Gyuri Kim', '영문 이름 (필수)'],
  ['nameKo', '김규리', '한글 이름'],
  ['initials', 'GK', '왼쪽 위 로고 이니셜'],
  ['siteTitle', 'Design in Circulation', '사이트 제목 (첫 단어 / 둘째 단어 / 나머지 로 나뉘어 표시)'],
  ['tagline', 'Visual Design Portfolio', '로고 옆 작은 문구'],
  ['heroIntro', '', 'WORK 페이지 왼쪽 소개 문구 (영문 권장)'],
  ['major', '시각디자인 전공', '전공'],
  ['portrait', '', '프로필 이미지: Drive 파일 ID 또는 이미지 URL'],
  ['bio', '', '자기소개'],
  ['values', '', '디자인에 대한 가치관'],
  ['interests', '', '관심 분야 (쉼표 또는 줄바꿈으로 구분)'],
  ['skills', '', '보유 기술 (쉼표 또는 줄바꿈)'],
  ['tools', '', '사용 프로그램 (쉼표 또는 줄바꿈)'],
  ['education', '', '학력 — 한 줄에 하나: 2022 — OO대학교 시각디자인과 — 재학'],
  ['experience', '', '경험·활동 — 한 줄에 하나: 2025 — 활동명 — 설명'],
  ['awards', '', '수상 — 한 줄에 하나: 2025 — 상 이름 — 주최'],
  ['email', '', '연락용 이메일'],
  ['resume', '', '이력서 PDF: Drive 파일 ID 또는 URL'],
  ['links', '', '외부 링크 — 한 줄에 하나: Instagram | https://instagram.com/...'],
  ['location', 'Seoul, KR', '활동 지역'],
  ['portraitDate', '', '프로필 사진 날짜 (예: 2026-12-19) — ABOUT 사진 캡션'],
];

/* ───────────── 메뉴 ───────────── */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('포트폴리오')
    .addItem('① 시트 초기 설정', 'setupSheets')
    .addItem('② 관리자용 폼 만들기', 'createPortfolioForm')
    .addItem('③ 폼 제출 트리거 설치', 'installTrigger')
    .addSeparator()
    .addItem('샘플 작품 모두 숨기기', 'hideAllSamples')
    .addSeparator()
    .addItem('이미지 공개 권한 다시 적용', 'reapplyAllSharing')
    .addItem('API 캐시 비우기', 'clearApiCache')
    .addItem('API 응답 미리보기 (로그)', 'testApi')
    .addToUi();
}

/** 시트를 직접 수정해도 홈페이지에 바로 반영되도록 캐시 초기화 */
function onEdit() {
  clearApiCache();
}

/* ───────────── ① 시트 설정 ───────────── */

function setupSheets() {
  var ss = SpreadsheetApp.getActive();

  var p = ss.getSheetByName(CONFIG.SHEET_PROJECTS) || ss.insertSheet(CONFIG.SHEET_PROJECTS);
  if (p.getLastRow() === 0) {
    p.getRange(1, 1, 1, PROJECT_COLUMNS.length).setValues([PROJECT_COLUMNS]).setFontWeight('bold');
    p.setFrozenRows(1);
  } else {
    ensureProjectColumns_(p);
  }

  var pr = ss.getSheetByName(CONFIG.SHEET_PROFILE) || ss.insertSheet(CONFIG.SHEET_PROFILE);
  if (pr.getLastRow() === 0) {
    pr.getRange(1, 1, 1, 3).setValues([['key', 'value', '설명']]).setFontWeight('bold');
    pr.getRange(2, 1, PROFILE_ROWS.length, 3).setValues(PROFILE_ROWS);
    pr.setFrozenRows(1);
    pr.setColumnWidth(2, 420);
    pr.getRange(2, 2, PROFILE_ROWS.length, 1).setWrap(true);
  }

  var lg = ss.getSheetByName(CONFIG.SHEET_LOG) || ss.insertSheet(CONFIG.SHEET_LOG);
  if (lg.getLastRow() === 0) {
    lg.getRange(1, 1, 1, 6).setValues([['time', 'requestType', 'id', 'result', 'message', 'respondent']]).setFontWeight('bold');
    lg.setFrozenRows(1);
  }
  toast_('시트 준비 완료: Projects / Profile / Log');
}

function ensureProjectColumns_(sheet) {
  var header = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
  PROJECT_COLUMNS.forEach(function (c) {
    if (header.indexOf(c) === -1) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue(c).setFontWeight('bold');
    }
  });
}

/* ───────────── ② 폼 만들기 ───────────── */

/**
 * 질문 구성과 섹션 이동을 자동으로 만듭니다.
 * Apps Script는 "파일 업로드" 질문을 만들 수 없으므로,
 * 실행 후 README의 안내대로 업로드 질문 4종(+수정용 1종)을 직접 추가해 주세요.
 */
function createPortfolioForm() {
  var ss = SpreadsheetApp.getActive();
  var form = FormApp.create('Design in Circulation — 작품 관리 (관리자 전용)');
  form.setDescription('포트폴리오 소유자 전용 입력 폼입니다. 홈페이지 방문자에게 공유하지 마세요.');
  try {
    form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED);
  } catch (err) {
    form.setCollectEmail(true);
  }
  form.setLimitOneResponsePerUser(false);
  form.setAllowResponseEdits(false);
  form.setProgressBar(true);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  // ── 섹션 1: 요청 정보
  var typeItem = form.addMultipleChoiceItem().setTitle('요청 유형').setRequired(true);
  form.addTextItem()
    .setTitle('프로젝트 고유 ID')
    .setHelpText('영문 소문자·숫자·하이픈만 (예: tidal-index). 한 번 정하면 바꾸지 마세요. 주소가 /work/ID 가 됩니다.')
    .setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^[a-z0-9][a-z0-9-]{1,48}$').setHelpText('영문 소문자, 숫자, 하이픈(-)만 2~49자').build());

  // ── 섹션 2: 신규 등록 필수 정보
  var pageNew = form.addPageBreakItem().setTitle('신규 등록 — 필수 정보').setHelpText('새 작품을 만들 때 꼭 필요한 정보입니다.');
  form.addTextItem().setTitle('프로젝트 제목').setRequired(true);
  form.addCheckboxItem().setTitle('프로젝트 카테고리').setChoiceValues(CATEGORY_CHOICES).showOtherOption(true).setRequired(true);
  form.addMultipleChoiceItem().setTitle('전시 위치').setChoiceValues(['WORK', 'ARCHIVE', 'BOTH']).setHelpText('WORK: 앨범 선반 / ARCHIVE: 아카이브 그리드 / BOTH: 둘 다').setRequired(true);
  // ※ 여기에 [파일 업로드] "앨범 커버 이미지" (필수, 1개, 이미지) 를 직접 추가

  // ── 섹션 3: 수정
  var pageEdit = form.addPageBreakItem().setTitle('기존 작품 수정 — 바꿀 항목만 입력').setHelpText('비워 둔 항목은 기존 내용이 그대로 유지됩니다. 이미지는 새로 올린 경우에만 교체됩니다.');
  form.addTextItem().setTitle('프로젝트 제목 (수정)');
  form.addCheckboxItem().setTitle('프로젝트 카테고리 (수정)').setChoiceValues(CATEGORY_CHOICES).showOtherOption(true);
  form.addMultipleChoiceItem().setTitle('전시 위치 (수정)').setChoiceValues(['WORK', 'ARCHIVE', 'BOTH']);
  // ※ 여기에 [파일 업로드] "앨범 커버 이미지 (수정)" (선택, 1개, 이미지) 를 직접 추가

  // ── 섹션 4: 상세 정보 (모두 선택)
  var pageDetail = form.addPageBreakItem().setTitle('상세 정보 (모두 선택 입력)').setHelpText('비워 둔 항목은 홈페이지에서 자동으로 숨겨집니다.');
  // 섹션 2(신규)를 마치면 섹션 3(수정)을 건너뛰고 섹션 4로
  pageEdit.setGoToPage(pageDetail);
  // ※ 여기에 [파일 업로드] "상세 페이지 메인 이미지"(1개), "추가 결과물 이미지"(최대 10개), "디자인 과정 이미지"(최대 10개) 직접 추가
  form.addParagraphTextItem().setTitle('짧은 프로젝트 설명').setHelpText('WORK 페이지 오른쪽에 보이는 1~2문장');
  form.addParagraphTextItem().setTitle('상세 프로젝트 설명').setHelpText('상세 페이지 "Overview"');
  form.addParagraphTextItem().setTitle('기획 의도');
  form.addParagraphTextItem().setTitle('문제 정의 및 리서치');
  form.addParagraphTextItem().setTitle('디자인 콘셉트');
  form.addParagraphTextItem().setTitle('디자인 과정 설명');
  form.addParagraphTextItem().setTitle('최종 결과물 설명');
  form.addParagraphTextItem().setTitle('작업 후기');
  form.addTextItem().setTitle('작업 연도').setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^\\d{4}$').setHelpText('예: 2026').build());
  form.addTextItem().setTitle('작업 기간').setHelpText('예: 8주, 2025.03–2025.06');
  form.addMultipleChoiceItem().setTitle('작업 형태').setChoiceValues(['개인 작업', '팀 프로젝트']).showOtherOption(true);
  form.addTextItem().setTitle('담당 역할').setHelpText('팀 프로젝트라면 기여 범위까지 (예: 아이덴티티 디자인 70%, 패키지 전체)');
  form.addTextItem().setTitle('사용 프로그램').setHelpText('쉼표로 구분 (예: Illustrator, Figma)');
  form.addTextItem().setTitle('대표 컬러 HEX 코드').setHelpText('예: #E45C28 — 배경 조명과 LP 라벨 색이 됩니다').setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^#?[0-9A-Fa-f]{6}$').setHelpText('#RRGGBB 형식').build());
  form.addTextItem().setTitle('영상 링크').setHelpText('YouTube 또는 Vimeo 주소면 상세 페이지에 영상이 바로 보입니다');
  form.addParagraphTextItem().setTitle('외부 링크').setHelpText('한 줄에 하나: 라벨 | https://주소');
  form.addTextItem().setTitle('표시 순서').setHelpText('작은 숫자가 앞에 옵니다. 비우면 신규 작품은 맨 뒤').setValidation(FormApp.createTextValidation().requireNumber().build());
  form.addMultipleChoiceItem().setTitle('공개 여부').setChoiceValues(['공개', '비공개']).setHelpText('신규 등록 시 비우면 "공개"');

  // 요청 유형 → 섹션 이동
  typeItem.setChoices([
    typeItem.createChoice('신규 등록', pageNew),
    typeItem.createChoice('기존 작품 수정', pageEdit),
    typeItem.createChoice('작품 비공개 처리', FormApp.PageNavigationType.SUBMIT),
  ]);

  PropertiesService.getScriptProperties().setProperty('FORM_ID', form.getId());
  Logger.log('폼 편집 주소: ' + form.getEditUrl());
  Logger.log('폼 응답 주소(본인만 사용): ' + form.getPublishedUrl());
  alert_(
    '폼을 만들었습니다.\n\n편집 주소:\n' + form.getEditUrl() +
    '\n\n다음 단계: README의 "파일 업로드 질문 추가" 안내대로 업로드 질문을 넣은 뒤, 메뉴 ③ 트리거 설치를 실행하세요.'
  );
  return form;
}

/* ───────────── ③ 트리거 ───────────── */

function installTrigger() {
  var formId = PropertiesService.getScriptProperties().getProperty('FORM_ID');
  if (!formId) {
    var ui = SpreadsheetApp.getUi(); // 스크립트 편집기에서 실행했다면 FORM_ID 스크립트 속성을 먼저 넣어 주세요
    var res = ui.prompt('폼 ID 입력', '폼 편집 주소의 /d/ 와 /edit 사이 문자열을 붙여 넣으세요.', ui.ButtonSet.OK_CANCEL);
    if (res.getSelectedButton() !== ui.Button.OK) return;
    formId = res.getResponseText().trim();
    PropertiesService.getScriptProperties().setProperty('FORM_ID', formId);
  }
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onFormSubmit') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onFormSubmit').forForm(formId).onFormSubmit().create();
  toast_('폼 제출 트리거를 설치했습니다.');
}

/* ───────────── 폼 제출 처리 ───────────── */

function onFormSubmit(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  var req = { requestType: '', id: '' };
  var respondent = '';
  try {
    respondent = (e.response.getRespondentEmail && e.response.getRespondentEmail()) || '';
    var owner = Session.getEffectiveUser().getEmail();
    var allowed = (PropertiesService.getScriptProperties().getProperty('ALLOWED_EDITORS') || owner)
      .split(',').map(function (s) { return s.trim().toLowerCase(); });
    if (respondent && allowed.indexOf(respondent.toLowerCase()) === -1) {
      throw new Error('허용되지 않은 응답자입니다: ' + respondent);
    }

    req = parseResponse_(e.response);
    var result = applyRequest_(req);
    log_(req.requestType, req.id, 'OK', result, respondent);
  } catch (err) {
    log_(req.requestType, req.id, 'ERROR', String(err && err.message || err), respondent);
    if (CONFIG.NOTIFY_ON_ERROR) {
      try {
        MailApp.sendEmail(Session.getEffectiveUser().getEmail(), '[포트폴리오] 작품 처리 오류 — ' + (req.id || '?'), String(err && err.message || err) + '\n\n스프레드시트 Log 시트를 확인하세요.');
      } catch (mailErr) { /* 메일 권한이 없으면 무시 */ }
    }
  } finally {
    clearApiCache();
    lock.releaseLock();
  }
}

function parseResponse_(response) {
  var out = {};
  response.getItemResponses().forEach(function (ir) {
    var title = ir.getItem().getTitle().replace(/\s*\(수정\)\s*$/, '').trim();
    var key = FIELD_MAP[title];
    if (!key) return;
    var v = ir.getResponse();
    if (v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) return;
    out[key] = v;
  });
  out.id = String(out.id || '').trim().toLowerCase();
  out.requestType = String(out.requestType || '').trim();
  return out;
}

function applyRequest_(req) {
  if (!CONFIG.ID_PATTERN.test(req.id)) throw new Error('프로젝트 ID 형식이 올바르지 않습니다: ' + req.id);
  var sheet = getProjectsSheet_();
  var table = readTable_(sheet);
  var rowIndex = findRow_(table, req.id);
  var now = new Date().toISOString();

  if (req.requestType === '작품 비공개 처리') {
    if (rowIndex < 0) throw new Error('존재하지 않는 ID입니다: ' + req.id);
    var hidden = table.rows[rowIndex];
    hidden.visible = false;
    hidden.updatedAt = now;
    writeRow_(sheet, table, rowIndex, hidden);
    applySharing_(hidden); // 이미지 공개 링크 해제 (파일은 삭제하지 않음)
    return '비공개 처리됨';
  }

  var fields = normalizeFields_(req);

  if (req.requestType === '신규 등록') {
    if (rowIndex >= 0) throw new Error('이미 존재하는 ID입니다 (중복 등록 거부): ' + req.id + ' — 수정하려면 "기존 작품 수정"을 선택하세요.');
    var missing = ['title', 'categories', 'display', 'coverId'].filter(function (k) { return !fields[k]; });
    if (missing.length) throw new Error('신규 등록 필수 항목 누락: ' + missing.join(', '));
    var row = {};
    PROJECT_COLUMNS.forEach(function (c) { row[c] = ''; });
    Object.keys(fields).forEach(function (k) { row[k] = fields[k]; });
    row.id = req.id;
    row.visible = fields.visible === undefined ? true : fields.visible;
    if (row.order === '' || row.order === undefined) row.order = nextOrder_(table);
    row.color = row.color || '#E45C28';
    row.createdAt = now;
    row.updatedAt = now;
    organizeImages_(row, IMAGE_FIELDS);
    sheet.appendRow(PROJECT_COLUMNS.map(function (c) { return toCell_(row[c]); }));
    applySharing_(row);
    return '신규 등록됨';
  }

  if (req.requestType === '기존 작품 수정') {
    if (rowIndex < 0) throw new Error('존재하지 않는 ID입니다: ' + req.id + ' — 새 작품이면 "신규 등록"을 선택하세요.');
    var current = table.rows[rowIndex];
    var changed = [];
    Object.keys(fields).forEach(function (k) {
      if (fields[k] === undefined || fields[k] === '') return; // 입력하지 않은 항목은 유지
      current[k] = fields[k];
      changed.push(k);
    });
    organizeImages_(current, IMAGE_FIELDS.filter(function (f) { return fields[f]; }));
    current.updatedAt = now;
    writeRow_(sheet, table, rowIndex, current);
    applySharing_(current);
    return '수정됨: ' + (changed.join(', ') || '변경 없음');
  }

  throw new Error('알 수 없는 요청 유형: ' + req.requestType);
}

/** 폼 값 → 시트 값 */
function normalizeFields_(req) {
  var f = {};
  var copy = ['title', 'year', 'duration', 'teamType', 'role', 'summary', 'overview', 'intent', 'research', 'concept', 'process', 'outcome', 'reflection', 'videoUrl', 'links'];
  copy.forEach(function (k) { if (req[k] !== undefined) f[k] = String(req[k]).trim(); });
  if (req.categories) f.categories = [].concat(req.categories).map(function (c) { return String(c).trim().toUpperCase(); }).filter(String).join(', ');
  if (req.display) f.display = String(req.display).toUpperCase();
  if (req.tools) f.tools = String(req.tools).split(/[,\n]/).map(function (s) { return s.trim(); }).filter(String).join(', ');
  if (req.color) {
    var c = String(req.color).trim();
    if (!/^#?[0-9a-fA-F]{6}$/.test(c)) throw new Error('대표 컬러 형식 오류: ' + c);
    f.color = (c.charAt(0) === '#' ? c : '#' + c).toUpperCase();
  }
  if (req.order !== undefined && String(req.order).trim() !== '') f.order = Number(req.order);
  if (req.visibility) f.visible = req.visibility === '공개';
  IMAGE_FIELDS.forEach(function (k) {
    if (!req[k]) return;
    var ids = [].concat(req[k]).map(String).filter(String);
    f[k] = MULTI_IMAGE_FIELDS.indexOf(k) >= 0 ? ids.join(', ') : ids[0];
  });
  return f;
}

/** 업로드된 이미지를 작품별 폴더로 옮기고 이름 정리 (삭제하지 않음) */
function organizeImages_(row, fields) {
  if (!fields.length) return;
  var root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.IMAGE_FOLDER_NAME);
  var folder = getOrCreateFolder_(root, row.id);
  fields.forEach(function (f) {
    splitIds_(row[f]).forEach(function (id, i) {
      if (/^(https?|sample):/i.test(id)) return;
      try {
        var file = DriveApp.getFileById(id);
        file.moveTo(folder);
        var ext = (file.getName().match(/\.[a-z0-9]+$/i) || [''])[0];
        file.setName(row.id + '_' + f.replace('Ids', '').replace('Id', '') + (i ? '_' + (i + 1) : '') + ext);
      } catch (err) {
        // 이동 실패해도 데이터 처리는 계속
      }
    });
  });
}

/** 공개 작품의 이미지만 "링크가 있는 사용자 보기"로, 비공개 작품은 다시 비공개로 */
function applySharing_(row) {
  var isPublic = row.visible === true || String(row.visible).toUpperCase() === 'TRUE';
  IMAGE_FIELDS.forEach(function (f) {
    splitIds_(row[f]).forEach(function (id) {
      if (/^(https?|sample):/i.test(id)) return; // Drive 파일이 아닌 이미지 주소
      try {
        var file = DriveApp.getFileById(id);
        if (isPublic) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        else file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      } catch (err) {
        // 조직(학교) 계정은 외부 공유가 막혀 있을 수 있음 → 이미지 프록시로 표시됨
        log_('sharing', row.id, 'WARN', '공유 설정 실패(' + id + '): ' + err.message, '');
      }
    });
  });
}

function reapplyAllSharing() {
  var table = readTable_(getProjectsSheet_());
  table.rows.forEach(applySharing_);
  var profile = readProfile_();
  ['portrait', 'resume'].forEach(function (k) {
    var id = driveIdOf_(profile[k]);
    if (id) {
      try { DriveApp.getFileById(id).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) { /* ignore */ }
    }
  });
  clearApiCache();
  toast_('공개 권한을 다시 적용했습니다.');
}

/* ───────────── ④ 데이터 API ───────────── */

/**
 * GET {웹앱 URL}?action=site       → 공개 작품 + 프로필 JSON
 * GET {웹앱 URL}?action=image&id=… → 공개 작품 이미지(base64 JSON) — 프록시
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || 'site';
  try {
    if (action === 'image') return json_(imageProxy_(String(e.parameter.id || '')));
    if (action === 'site') return json_(getSiteDataCached_());
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function getSiteDataCached_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('site_v1');
  if (hit) return JSON.parse(hit);
  var data = buildSiteData_();
  var s = JSON.stringify(data);
  if (s.length < 95000) cache.put('site_v1', s, CONFIG.CACHE_SECONDS);
  return data;
}

function clearApiCache() {
  CacheService.getScriptCache().remove('site_v1');
}

function buildSiteData_() {
  var table = readTable_(getProjectsSheet_());
  var api = apiUrl_();
  var latest = '';
  var projects = table.rows
    .filter(function (r) { return r.id && r.title && (r.visible === true || String(r.visible).toUpperCase() === 'TRUE'); })
    .map(function (r) {
      if (String(r.updatedAt) > latest) latest = String(r.updatedAt);
      // ⚠ 공개 API에 내보낼 필드만 명시적으로 선택 (createdAt, 응답자 정보 등은 제외)
      return {
        id: String(r.id),
        title: String(r.title),
        categories: splitList_(r.categories),
        display: String(r.display || 'WORK'),
        order: r.order === '' ? null : Number(r.order),
        color: String(r.color || '#E45C28'),
        year: str_(r.year),
        duration: str_(r.duration),
        teamType: str_(r.teamType),
        role: str_(r.role),
        tools: splitList_(r.tools),
        summary: str_(r.summary),
        overview: str_(r.overview),
        intent: str_(r.intent),
        research: str_(r.research),
        concept: str_(r.concept),
        process: str_(r.process),
        outcome: str_(r.outcome),
        reflection: str_(r.reflection),
        cover: imageObj_(r.coverId, api, r.title + ' 앨범 커버'),
        mainImage: imageObj_(r.mainImageId, api, r.title + ' 메인 이미지'),
        finalImages: splitIds_(r.finalImageIds).map(function (id, i) { return imageObj_(id, api, r.title + ' 결과물 ' + (i + 1)); }),
        processImages: splitIds_(r.processImageIds).map(function (id, i) { return imageObj_(id, api, r.title + ' 과정 ' + (i + 1)); }),
        videoUrl: str_(r.videoUrl),
        links: str_(r.links),
        isSample: r.sample === true || String(r.sample).toUpperCase() === 'TRUE',
      };
    });

  var p = readProfile_();
  var profile = {
    name: p.name, nameKo: p.nameKo, initials: p.initials, siteTitle: p.siteTitle, tagline: p.tagline,
    heroIntro: p.heroIntro, major: p.major, bio: p.bio, values: p.values,
    interests: p.interests, skills: p.skills, tools: p.tools,
    education: p.education, experience: p.experience, awards: p.awards,
    email: p.email, links: p.links, location: p.location, portraitDate: p.portraitDate,
    portrait: p.portrait ? (driveIdOf_(p.portrait) ? imageObj_(driveIdOf_(p.portrait), api, p.name + ' 프로필') : { src: p.portrait }) : null,
    resumeUrl: p.resume ? (driveIdOf_(p.resume) ? 'https://drive.google.com/uc?export=download&id=' + driveIdOf_(p.resume) : p.resume) : '',
  };

  return { ok: true, updatedAt: latest, profile: profile, projects: projects };
}

/** 이미지 주소: 1순위 Google 이미지 CDN, 2순위 이 스크립트의 프록시 */
function imageObj_(id, api, alt) {
  id = String(id || '').trim();
  if (!id) return null;
  if (/^(https?:\/\/|sample:)/i.test(id)) return { src: id, alt: alt }; // 시트에 이미지 주소를 직접 넣은 경우 (샘플 등)
  return {
    src: 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w' + CONFIG.IMAGE_WIDTH,
    fallback: api ? api + '?action=image&id=' + encodeURIComponent(id) : '',
    alt: alt,
  };
}

/** 공개 작품에 속한 이미지 ID만 응답 — 그 외 Drive 파일은 절대 내보내지 않음 */
function imageProxy_(id) {
  if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return { ok: false, error: 'bad id' };
  var allowed = {};
  getSiteDataCached_().projects.forEach(function (p) {
    [p.cover, p.mainImage].concat(p.finalImages, p.processImages).forEach(function (im) {
      if (im && im.src) {
        var m = im.src.match(/\/d\/([^=]+)=/);
        if (m) allowed[decodeURIComponent(m[1])] = true;
      }
    });
  });
  var portraitId = driveIdOf_(readProfile_().portrait);
  if (portraitId) allowed[portraitId] = true;
  if (!allowed[id]) return { ok: false, error: 'not public' };
  var file = DriveApp.getFileById(id);
  if (file.getSize() > CONFIG.PROXY_MAX_BYTES) return { ok: false, error: 'file too large — 이미지를 줄여 다시 올려 주세요' };
  var blob = file.getBlob();
  return { ok: true, mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

function testApi() {
  var data = buildSiteData_();
  Logger.log(JSON.stringify(data, null, 2).slice(0, 8000));
  toast_('공개 작품 ' + data.projects.length + '개 — 실행 로그에서 JSON을 확인하세요.');
}

/* ───────────── 유틸 ───────────── */

function getProjectsSheet_() {
  var s = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_PROJECTS);
  if (!s) throw new Error('Projects 시트가 없습니다. 메뉴 ① 시트 초기 설정을 먼저 실행하세요.');
  return s;
}

function readTable_(sheet) {
  var values = sheet.getDataRange().getValues();
  var header = values.shift() || [];
  var rows = values.map(function (v) {
    var o = {};
    header.forEach(function (h, i) { o[h] = v[i]; });
    return o;
  });
  return { header: header, rows: rows };
}

function writeRow_(sheet, table, rowIndex, row) {
  var line = table.header.map(function (h) { return toCell_(row[h]); });
  sheet.getRange(rowIndex + 2, 1, 1, line.length).setValues([line]);
}

function findRow_(table, id) {
  for (var i = 0; i < table.rows.length; i++) {
    if (String(table.rows[i].id).trim().toLowerCase() === id) return i;
  }
  return -1;
}

function nextOrder_(table) {
  var max = 0;
  table.rows.forEach(function (r) { if (Number(r.order) > max) max = Number(r.order); });
  return max + 1;
}

function readProfile_() {
  var s = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_PROFILE);
  var out = {};
  if (!s) return out;
  s.getDataRange().getValues().slice(1).forEach(function (r) {
    if (r[0]) out[String(r[0]).trim()] = String(r[1] || '').trim();
  });
  return out;
}

function driveIdOf_(v) {
  v = String(v || '').trim();
  if (!v) return '';
  var m = v.match(/\/d\/([A-Za-z0-9_-]{10,})/) || v.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{20,}$/.test(v) ? v : '';
}

function apiUrl_() {
  return PropertiesService.getScriptProperties().getProperty('PUBLIC_API_URL') || (function () {
    try { return ScriptApp.getService().getUrl() || ''; } catch (err) { return ''; }
  })();
}

function getOrCreateFolder_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function splitIds_(v) {
  return String(v || '').split(/[,\s]+/).map(function (s) { return s.trim(); }).filter(String);
}
function splitList_(v) {
  return String(v || '').split(/[,\n]/).map(function (s) { return s.trim(); }).filter(String);
}
function str_(v) {
  var s = v === null || v === undefined ? '' : String(v).trim();
  return s || null;
}
function toCell_(v) {
  if (v === undefined || v === null) return '';
  return v;
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function log_(type, id, result, message, respondent) {
  try {
    var s = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_LOG);
    if (s) s.appendRow([new Date(), type || '', id || '', result, message || '', respondent || '']);
  } catch (err) { /* ignore */ }
}
function alert_(msg) {
  try { SpreadsheetApp.getUi().alert(msg); } catch (err) { Logger.log(msg); }
}
function toast_(msg) {
  try { SpreadsheetApp.getActive().toast(msg, '포트폴리오', 5); } catch (err) { Logger.log(msg); }
}
