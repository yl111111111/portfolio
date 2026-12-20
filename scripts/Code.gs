/**
 * INNER SPACE — Google Forms → Sheets → GitHub Pages publisher (Apps Script)
 *
 * Paste this file into the Apps Script project of the response spreadsheet
 * (Extensions → Apps Script). Set the Script Properties listed below, run
 * setup() once, then every form submission publishes the public works.
 *
 * Script Properties (Project Settings → Script Properties):
 *   GITHUB_TOKEN   fine-grained token, this repository only, Contents: Read and write
 *   GITHUB_OWNER   your GitHub user name
 *   GITHUB_REPO    repository name (e.g. portfolio)
 *   GITHUB_BRANCH  optional, default "main"
 *   SITE_DIR       optional, folder of the site inside the repository, default "" (root)
 *
 * What it writes to the repository, in ONE commit (nothing changes if any step fails):
 *   data/projects.json   data/projects.manual.json + the public works from the form
 *   data/projects.js     the same list for opening the site as a local file
 *   assets/projects/form/<id>/...   web copies of the images of public works
 * Images of works that became private or were deleted are removed in the same commit.
 */

/* ---------- form questions → fields (match by the start of the question title) ---------- */
var FIELDS = [
  ['작품 제목', 'title'], ['부제목', 'subtitle'], ['카테고리', 'category'], ['제작 연도', 'year'],
  ['한 줄 소개', 'concept'], ['프로젝트 소개', 'description'], ['디자인 콘셉트', 'designConcept'],
  ['제작 과정', 'process'], ['제작 도구', 'tools'], ['역할', 'role'],
  ['대표 이미지', 'cover'], ['상세 이미지', 'images'], ['이미지 캡션', 'captions'], ['외부 링크', 'link'],
  ['레이아웃', 'layout'], ['작품 유형', 'mediaType'], ['Vimeo 영상 주소', 'vimeoUrl'], ['영상 비율', 'videoRatio'],
  ['영상 설명', 'videoDescription'], ['오브제 형태', 'objectKind'], ['첫 화면', 'featured'], ['공개 여부', 'visibility']
];
/* columns the script adds and manages on the response sheet */
var COL = { id: 'ID', updated: '수정 시간', order: '순서', status: '발행 상태' };
var CATEGORY = { 'product': 'Product', 'campaign': 'Campaign', 'motion': 'Motion', 'ui': 'UI', 'visual': 'Visual', 'branding': 'Branding' };
var MAX_IMAGE_BYTES = 10 * 1024 * 1024;   // larger uploads are refused
var KEEP_ORIGINAL_BYTES = 1200 * 1024;     // up to this size the original file is published (keeps PNG transparency)
var WEB_WIDTH = 1800;                       // larger files are published as a JPEG copy of this width

/* ---------- menu and triggers ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('포트폴리오')
    .addItem('전체 동기화 (지금 발행)', 'publishAll')
    .addItem('GitHub 연결 확인', 'testConnection')
    .addItem('처음 설정 (트리거 만들기)', 'setup')
    .addToUi();
}

/** Run once: checks the settings and creates the installable triggers. */
function setup() {
  var ss = SpreadsheetApp.getActive();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['onFormSubmitPublish', 'onSheetEdit'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onFormSubmitPublish').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('onSheetEdit').forSpreadsheet(ss).onEdit().create();
  ensureColumns_(responseSheet_());
  config_(); // throws with a clear message if something is missing
  log_('설정 완료', '폼 제출 트리거와 수정 시간 트리거를 만들었습니다.');
  try { SpreadsheetApp.getUi().alert('설정 완료. 이제 폼을 제출하면 자동으로 발행됩니다. 시트를 고친 뒤에는 메뉴 → 전체 동기화.'); } catch (e) {}
}

/** Installable trigger: a new form response. */
function onFormSubmitPublish(e) {
  var sh = responseSheet_(); ensureColumns_(sh);
  var row = e && e.range ? e.range.getRow() : sh.getLastRow();
  stampRow_(sh, row);
  publishAll('폼 제출 (행 ' + row + ')');
}

/** Installable trigger: someone edited the sheet → stamp the edit time (publish with the menu). */
function onSheetEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet(); if (sh.getName() !== responseSheet_().getName() || e.range.getRow() < 2) return;
  var h = headers_(sh), col = h.indexOf(COL.updated) + 1, st = h.indexOf(COL.status) + 1;
  if (!col || e.range.getColumn() === col || e.range.getColumn() === st) return;
  for (var r = e.range.getRow(); r < e.range.getRow() + e.range.getNumRows(); r++) {
    sh.getRange(r, col).setValue(new Date());
    if (st) sh.getRange(r, st).setValue('수정됨 — 전체 동기화 필요');
  }
}

/** Menu: check that the token can read the repository. */
function testConnection() {
  var c = config_(), repo = gh_(c, 'get', '');
  var msg = '연결됨: ' + repo.full_name + ' (기본 브랜치 ' + repo.default_branch + ', 쓰기 권한 ' + (repo.permissions && repo.permissions.push ? '있음' : '없음') + ')';
  log_('연결 확인', msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
}

/* ---------- publishing ---------- */
function publishAll(reason) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(60000)) { log_('건너뜀', '다른 발행이 진행 중입니다.'); return; }
  var sh = responseSheet_();
  try {
    ensureColumns_(sh);
    var c = config_();
    var rows = readRows_(sh);
    var head = gh_(c, 'get', '/git/ref/heads/' + c.branch);
    var headSha = head.object.sha;
    var headCommit = gh_(c, 'get', '/git/commits/' + headSha);
    var tree = gh_(c, 'get', '/git/trees/' + headCommit.tree.sha + '?recursive=1');
    if (tree.truncated) throw new Error('저장소 파일이 너무 많아 목록이 잘렸습니다.');
    var existing = {}; tree.tree.forEach(function (t) { if (t.type === 'blob') existing[t.path] = t.sha; });

    // works kept by hand in the repository (data/projects.manual.json)
    var manual = [];
    var manualPath = c.dir + 'data/projects.manual.json';
    if (existing[manualPath]) manual = JSON.parse(blobText_(c, existing[manualPath]));
    if (!Array.isArray(manual)) throw new Error('data/projects.manual.json 이 배열이 아닙니다.');

    var entries = [], needed = {}, fromForm = [], seen = {};
    rows.forEach(function (r) {
      var res;
      try { res = buildProject_(c, r, existing, entries, needed); }
      catch (err) { r.status = '오류: ' + err.message; return; }
      if (!res) return; // private or incomplete: status already set
      if (seen[res.id]) { r.status = '오류: ID 중복'; return; }
      seen[res.id] = 1; fromForm.push(res); r.status = '발행됨';
    });

    // images of works that are no longer public are deleted
    var formDir = c.dir + 'assets/projects/form/';
    Object.keys(existing).forEach(function (p) { if (p.indexOf(formDir) === 0 && !needed[p]) entries.push({ path: p, mode: '100644', type: 'blob', sha: null }); });

    // merged list: hand-kept works first, form works replace hand-kept ones with the same id
    var ids = {}; fromForm.forEach(function (p) { ids[p.id] = 1; });
    var all = manual.filter(function (p) { return p && !ids[p.id]; }).concat(fromForm);
    var json = JSON.stringify(all, null, 2) + '\n';
    addText_(c, entries, existing, c.dir + 'data/projects.json', json);
    addText_(c, entries, existing, c.dir + 'data/projects.js', 'window.PROJECTS = ' + JSON.stringify(all, null, 2) + ';\n');

    if (!entries.length) { writeStatus_(sh, rows); log_('변경 없음', (reason || '전체 동기화') + ' — 저장소가 이미 최신입니다.'); return; }

    var newTree = gh_(c, 'post', '/git/trees', { base_tree: headCommit.tree.sha, tree: entries });
    var commit = gh_(c, 'post', '/git/commits', { message: 'Portfolio: publish ' + fromForm.length + ' form works (' + (reason || 'sync') + ')', tree: newTree.sha, parents: [headSha] });
    gh_(c, 'patch', '/git/refs/heads/' + c.branch, { sha: commit.sha, force: false });
    writeStatus_(sh, rows, commit.sha.slice(0, 7));
    log_('발행 완료', (reason || '전체 동기화') + ' — 공개 ' + fromForm.length + '개, 파일 변경 ' + entries.length + '개, 커밋 ' + commit.sha.slice(0, 7) + '. GitHub Pages 반영까지 몇 분 걸릴 수 있습니다.');
  } catch (err) {
    log_('발행 실패 (이전 공개 상태 유지)', String(err && err.message || err));
    try { rowsStatus_(sh, '발행 실패 — 발행 로그 시트 확인'); } catch (e) {}
    throw err;
  } finally { lock.releaseLock(); }
}

/* one sheet row → one project object (or null when it should not be public) */
function buildProject_(c, r, existing, entries, needed) {
  var v = r.values;
  var vis = String(v.visibility || '').trim();
  if (vis && vis.indexOf('비공개') >= 0 || /private/i.test(vis)) { r.status = '비공개 (발행 안 함)'; return null; }
  var title = String(v.title || '').trim(), desc = String(v.description || '').trim();
  if (!title || !desc) { r.status = '오류: 작품 제목과 프로젝트 소개가 필요합니다'; return null; }
  var id = r.id;
  var mediaType = /이미지\s*\+|mixed/i.test(v.mediaType) ? 'mixed' : /동영상|video/i.test(v.mediaType) ? 'video' : 'image';
  var vimeo = vimeoEmbed_(v.vimeoUrl);
  if (mediaType !== 'image' && !vimeo) throw new Error('올바른 Vimeo 영상 주소가 필요합니다');
  var ratio = ['16:9', '9:16', '1:1'].indexOf(String(v.videoRatio || '').trim()) >= 0 ? String(v.videoRatio).trim() : '16:9';
  var cat = categoryOf_(v.category);
  var base = c.dir + 'assets/projects/form/' + id + '/', web = 'assets/projects/form/' + id + '/';

  var coverIds = driveIds_(v.cover), imgIds = driveIds_(v.images).slice(0, 5);
  if (!coverIds.length && mediaType !== 'video') throw new Error('대표 이미지가 필요합니다');
  var cover = coverIds.length ? addImage_(c, entries, existing, needed, coverIds[0], base, web, 'cover') : '';
  var caps = String(v.captions || '').split(/\r?\n/).map(function (s) { return s.trim(); });
  var media = [];
  if (mediaType === 'video') media.push({ type: 'vimeo', src: vimeo, ratio: ratio, role: 'Video', caption: String(v.videoDescription || '').trim() });
  else media.push({ type: 'image', src: cover, role: 'Main' });
  if (mediaType === 'mixed') media.push({ type: 'vimeo', src: vimeo, ratio: ratio, role: 'Video', caption: String(v.videoDescription || '').trim(), orient: ratio === '9:16' ? 'portrait' : ratio === '1:1' ? 'square' : 'landscape' });
  imgIds.forEach(function (fid, k) { media.push({ type: 'image', src: addImage_(c, entries, existing, needed, fid, base, web, 'detail-' + (k + 1)), caption: caps[k] || '' }); });

  var kindText = String(v.objectKind || '');
  var kind = /스마트폰|phone/i.test(kindText) ? 'phone' : /영상|frame/i.test(kindText) ? 'frame' : /투명|cutout/i.test(kindText) ? 'cutout' : (cat === 'UI' ? 'phone' : cat === 'Motion' ? 'frame' : 'cutout');
  var layout = String(v.layout || '').trim().charAt(0).toUpperCase();
  var p = {
    id: id, title: title, subtitle: String(v.subtitle || '').trim(), category: cat,
    type: '', year: String(v.year || '').trim(), visibility: 'public', source: 'form',
    featured: !/아니|no/i.test(String(v.featured || '')), order: Number(r.order) || 100 + r.row,
    concept: String(v.concept || '').trim() || firstSentence_(desc), description: desc,
    designConcept: String(v.designConcept || '').trim(), process: String(v.process || '').trim(),
    tools: String(v.tools || '').split(',').map(function (s) { return s.trim(); }).filter(String),
    role: String(v.role || '').trim(), link: httpsLink_(v.link), layout: /^[ABC]$/.test(layout) ? layout : 'A',
    cover: cover || '', object: { kind: kind, src: cover || '' }, media: media,
    created: r.created, updated: r.updated
  };
  Object.keys(p).forEach(function (k) { if (p[k] === '' || (Array.isArray(p[k]) && !p[k].length)) delete p[k]; });
  return p;
}

/* a Drive file → a web copy in the commit; returns the site path */
function addImage_(c, entries, existing, needed, fileId, base, web, name) {
  var file = DriveApp.getFileById(fileId), mime = file.getMimeType(), size = file.getSize();
  if (!/^image\/(png|jpeg|webp|gif)$/.test(mime)) throw new Error(file.getName() + ': 이미지 파일(PNG, JPG, WebP, GIF)만 사용할 수 있습니다');
  if (size > MAX_IMAGE_BYTES) throw new Error(file.getName() + ': 10MB 이하로 올려 주세요');
  var bytes, ext;
  if (size <= KEEP_ORIGINAL_BYTES) { bytes = file.getBlob().getBytes(); ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }[mime]; }
  else {
    var res = UrlFetchApp.fetch('https://drive.google.com/thumbnail?sz=w' + WEB_WIDTH + '&id=' + encodeURIComponent(fileId),
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (res.getResponseCode() === 200 && /^image\//.test(res.getHeaders()['Content-Type'] || res.getBlob().getContentType())) { bytes = res.getBlob().getBytes(); ext = 'jpg'; }
    else { log_('알림', file.getName() + ': 축소 사본을 만들지 못해 원본을 발행합니다 (' + res.getResponseCode() + ')'); bytes = file.getBlob().getBytes(); ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }[mime]; }
  }
  var path = base + name + '.' + ext; needed[path] = 1;
  if (existing[path] !== gitSha_(bytes)) entries.push({ path: path, mode: '100644', type: 'blob', sha: blobSha_(c, bytes) });
  return web + name + '.' + ext;
}
function addText_(c, entries, existing, path, text) {
  var bytes = Utilities.newBlob(text, 'text/plain', 'x').getBytes();
  if (existing[path] !== gitSha_(bytes)) entries.push({ path: path, mode: '100644', type: 'blob', sha: blobSha_(c, bytes) });
}
function blobSha_(c, bytes) { return gh_(c, 'post', '/git/blobs', { content: Utilities.base64Encode(bytes), encoding: 'base64' }).sha; }
function blobText_(c, sha) { var b = gh_(c, 'get', '/git/blobs/' + sha); return Utilities.newBlob(Utilities.base64Decode(b.content.replace(/\n/g, ''))).getDataAsString('UTF-8'); }
/* the SHA-1 Git gives a file, so unchanged files are not uploaded again */
function gitSha_(bytes) {
  var head = Utilities.newBlob('blob ' + bytes.length).getBytes().concat([0]);
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_1, head.concat(bytes)).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

/* ---------- GitHub API ---------- */
function gh_(c, method, path, body) {
  var opt = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  var res = UrlFetchApp.fetch('https://api.github.com/repos/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.repo) + path, opt);
  var code = res.getResponseCode(), text = res.getContentText();
  if (code >= 300) {
    var m = ''; try { m = JSON.parse(text).message; } catch (e) { m = text.slice(0, 200); }
    var hint = code === 401 ? ' (토큰이 틀렸거나 만료됨)' : code === 403 ? ' (토큰 권한 부족: Contents Read and write 필요)' : code === 404 ? ' (저장소·브랜치 이름 확인, 또는 토큰에 이 저장소 권한 없음)' : code === 422 ? ' (다른 곳에서 먼저 바뀌었을 수 있음 — 다시 동기화)' : '';
    throw new Error('GitHub ' + method.toUpperCase() + ' ' + path.split('?')[0] + ' → ' + code + ' ' + m + hint);
  }
  return text ? JSON.parse(text) : {};
}

/* ---------- sheet helpers ---------- */
function responseSheet_() {
  var ss = SpreadsheetApp.getActive();
  var name = PropertiesService.getScriptProperties().getProperty('SHEET_NAME');
  var sh = name ? ss.getSheetByName(name) : ss.getSheets().filter(function (s) { return s.getFormUrl && s.getFormUrl(); })[0] || ss.getSheets()[0];
  if (!sh) throw new Error('응답 시트를 찾지 못했습니다.');
  return sh;
}
function headers_(sh) { return sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String); }
function ensureColumns_(sh) {
  var h = headers_(sh);
  [COL.id, COL.updated, COL.order, COL.status].forEach(function (name) { if (h.indexOf(name) < 0) { sh.getRange(1, h.length + 1).setValue(name); h.push(name); } });
}
function stampRow_(sh, row) {
  var h = headers_(sh), idc = h.indexOf(COL.id) + 1, upc = h.indexOf(COL.updated) + 1;
  if (!sh.getRange(row, idc).getValue()) sh.getRange(row, idc).setValue(newId_());
  sh.getRange(row, upc).setValue(new Date());
}
function newId_() { return 'w-' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd') + '-' + Utilities.getUuid().slice(0, 6); }
function readRows_(sh) {
  var data = sh.getDataRange().getValues(); if (data.length < 2) return [];
  var h = data[0].map(String), norm = function (s) { return String(s).replace(/[\s*()（）]/g, '').toLowerCase(); };
  var map = {}; FIELDS.forEach(function (f) { var i = h.map(norm).findIndex(function (x) { return x.indexOf(norm(f[0])) === 0; }); if (i >= 0) map[f[1]] = i; });
  ['title', 'description'].forEach(function (k) { if (!(k in map)) throw new Error('시트에 "' + FIELDS.filter(function (f) { return f[1] === k; })[0][0] + '" 질문 열이 없습니다.'); });
  var idc = h.indexOf(COL.id), upc = h.indexOf(COL.updated), orc = h.indexOf(COL.order), tsc = 0;
  var rows = [];
  for (var r = 1; r < data.length; r++) {
    var row = data[r]; if (row.every(function (x) { return x === '' || x === null; })) continue;
    var id = String(row[idc] || '').trim();
    if (!/^[\w-]{3,60}$/.test(id)) { id = newId_(); sh.getRange(r + 1, idc + 1).setValue(id); }
    var v = {}; Object.keys(map).forEach(function (k) { v[k] = row[map[k]]; });
    rows.push({ row: r + 1, id: id, values: v, order: row[orc], status: '',
      created: row[tsc] instanceof Date ? row[tsc].toISOString() : '', updated: row[upc] instanceof Date ? row[upc].toISOString() : '' });
  }
  return rows;
}
function writeStatus_(sh, rows, commit) {
  var st = headers_(sh).indexOf(COL.status) + 1, t = Utilities.formatDate(new Date(), 'Asia/Seoul', 'MM-dd HH:mm');
  rows.forEach(function (r) { sh.getRange(r.row, st).setValue(r.status === '발행됨' ? '발행됨 ' + t + (commit ? ' (' + commit + ')' : '') : r.status); });
}
function rowsStatus_(sh, text) {
  var st = headers_(sh).indexOf(COL.status) + 1, last = sh.getLastRow(); if (st && last > 1) sh.getRange(2, st, last - 1, 1).setValue(text);
}
function log_(what, msg) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('발행 로그') || ss.insertSheet('발행 로그');
  if (sh.getLastRow() === 0) sh.appendRow(['시간', '내용', '메모']);
  sh.appendRow([new Date(), what, msg]); Logger.log(what + ' — ' + msg);
}

/* ---------- small helpers ---------- */
function config_() {
  var p = PropertiesService.getScriptProperties();
  var c = { token: p.getProperty('GITHUB_TOKEN'), owner: p.getProperty('GITHUB_OWNER'), repo: p.getProperty('GITHUB_REPO'), branch: p.getProperty('GITHUB_BRANCH') || 'main', dir: (p.getProperty('SITE_DIR') || '').replace(/^\/+|\/+$/g, '') };
  if (c.dir) c.dir += '/';
  ['token', 'owner', 'repo'].forEach(function (k) { if (!c[k]) throw new Error('Script Properties에 GITHUB_' + k.toUpperCase() + ' 가 없습니다.'); });
  return c;
}
function driveIds_(v) { var out = [], re = /[-\w]{25,}/g, m, s = String(v || ''); while ((m = re.exec(s))) out.push(m[0]); return out; }
function categoryOf_(v) { var s = String(v || '').toLowerCase(); for (var k in CATEGORY) if (s.indexOf(k) >= 0) return CATEGORY[k]; return 'Visual'; }
function firstSentence_(s) { var m = String(s).match(/^.{1,140}?[.!?。](\s|$)/); return m ? m[0].trim() : String(s).slice(0, 120); }
function httpsLink_(v) { var s = String(v || '').trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : ''; }
function vimeoEmbed_(raw) {
  var s = String(raw || '').trim(), m;
  if ((m = s.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d+)(?:\/([a-zA-Z0-9]+))?\/?(?:\?h=([a-zA-Z0-9]+))?$/))) return 'https://player.vimeo.com/video/' + m[1] + ((m[2] || m[3]) ? '?h=' + (m[2] || m[3]) : '');
  if ((m = s.match(/^https:\/\/player\.vimeo\.com\/video\/(\d+)\/?(?:\?h=([a-zA-Z0-9]+))?$/))) return 'https://player.vimeo.com/video/' + m[1] + (m[2] ? '?h=' + m[2] : '');
  return '';
}
