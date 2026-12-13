/**
 * MATH-HUB-AI LMS — Google Apps Script Backend (Phiên bản Hợp nhất Đa năng v3)
 * Kết nối đồng bộ 2 chiều với Google Sheets (MATHHUB_LMS_Data) & Google Drive
 * Hỗ trợ: Bài giảng nhiều phần (sections), Thảo luận chuẩn MeetingSystem (reply, đính kèm Drive, sửa giữ link cũ),
 * Kiểm tra nhanh theo từng phần & Kiểm tra định kỳ (PDF + 4 dạng + LockService chống nộp trùng + biên nhận),
 * Chấm tự luận, Xuất CSV, Đối chiếu ghép cặp và Quản lý HS.
 */

const SHEETS = {
  USERS: 'Users',
  CLASSES: 'Classes',
  LESSONS: 'Lessons',
  COMMENTS: 'Comments',
  EXAMS: 'Exams',
  SUBMISSIONS: 'Submissions',
  SUPPORT: 'SupportTasks'
};

function doGet(e) {
  return handleRequest(e, null);
}

function doPost(e) {
  var body = {};
  try {
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
  } catch (err) {
    return jsonOut({ ok: false, error: 'Dữ liệu JSON không hợp lệ: ' + err.message });
  }
  return handleRequest(e, body);
}

function handleRequest(e, body) {
  try {
    var action = (body && body.action) || (e && e.parameter && e.parameter.action) || 'ping';
    if (action === 'ping') {
      return jsonOut({ ok: true, service: 'MATH-HUB-AI LMS Apps Script v3', time: new Date().toISOString() });
    }
    if (action === 'login') return jsonOut(apiLogin(body || e.parameter));
    if (action === 'bootstrap') return jsonOut(apiBootstrap(body || e.parameter));
    if (action === 'createLesson') return jsonOut(apiCreateLesson(body));
    if (action === 'updateLessonSections') return jsonOut(apiUpdateLessonSections(body));
    if (action === 'toggleLessonLock') return jsonOut(apiToggleLessonLock(body));
    if (action === 'postComment') return jsonOut(apiPostComment(body));
    if (action === 'editComment') return jsonOut(apiEditComment(body));
    if (action === 'toggleCommentPin') return jsonOut(apiToggleCommentPin(body));
    if (action === 'createExam') return jsonOut(apiCreateExam(body));
    if (action === 'submitExam') return jsonOut(apiSubmitExam(body));
    if (action === 'gradeSubmission') return jsonOut(apiGradeSubmission(body));
    if (action === 'createSupportTask') return jsonOut(apiCreateSupportTask(body));
    if (action === 'completeSupportTask') return jsonOut(apiCompleteSupportTask(body));
    if (action === 'upsertUser') return jsonOut(apiUpsertUser(body));
    if (action === 'bulkImportUsers') return jsonOut(apiBulkImportUsers(body));
    if (action === 'uploadBoardAsset') return jsonOut(apiUploadBoardAsset(body));
    if (action === 'contestBootstrap') return jsonOut(apiContestBootstrap(body));
    if (action === 'contestSaveConfig') return jsonOut(apiContestSaveConfig(body));
    if (action === 'contestSubmitScore') return jsonOut(apiContestSubmitScore(body));
    if (action === 'contestUnlockScore') return jsonOut(apiContestUnlockScore(body));
    if (action === 'resourcesList') return jsonOut(apiResourcesList(body));
    if (action === 'resourcesSave') return jsonOut(apiResourcesSave(body));
    if (action === 'resourcesBulkSave') return jsonOut(apiResourcesBulkSave(body));
    if (action === 'resourcesDelete') return jsonOut(apiResourcesDelete(body));
    if (action === 'resourcesTrack') return jsonOut(apiResourcesTrack(body));
    return jsonOut({ ok: false, error: 'Không hỗ trợ hành động: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message || String(err) });
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function ss() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureColumns(sheetName, requiredCols) {
  var sheet = ss().getSheetByName(sheetName);
  if (!sheet) return;
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) return;
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  requiredCols.forEach(function (col) {
    if (headers.indexOf(col) === -1) {
      lastCol++;
      sheet.getRange(1, lastCol).setValue(col);
      headers.push(col);
    }
  });
}

function readRows(sheetName) {
  var sheet = ss().getSheetByName(sheetName);
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (row.join('').trim() === '') continue;
    var obj = { _rowIndex: i + 1 };
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j];
    }
    rows.push(obj);
  }
  return rows;
}

function appendRowObj(sheetName, obj) {
  var sheet = ss().getSheetByName(sheetName);
  if (!sheet) throw new Error('Không tìm thấy tab ' + sheetName);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var row = headers.map(function (h) {
    return obj[h] !== undefined && obj[h] !== null ? obj[h] : '';
  });
  sheet.appendRow(row);
}

function updateCellByKey(sheetName, keyCol, keyVal, updates) {
  var sheet = ss().getSheetByName(sheetName);
  if (!sheet) throw new Error('Không tìm thấy tab ' + sheetName);
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return false;
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var keyIdx = headers.indexOf(keyCol);
  if (keyIdx === -1) return false;
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][keyIdx]).trim() === String(keyVal).trim()) {
      Object.keys(updates).forEach(function (col) {
        var colIdx = headers.indexOf(col);
        if (colIdx !== -1) {
          sheet.getRange(i + 1, colIdx + 1).setValue(updates[col]);
        }
      });
      return true;
    }
  }
  return false;
}

function toBool(v) {
  return v === true || String(v).toUpperCase() === 'TRUE';
}

function parseJsonSafe(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (e) {
    return fallback;
  }
}

function apiLogin(payload) {
  var uid = String(payload.user_id || '').trim();
  var pin = String(payload.pin || '').trim();
  var users = readRows(SHEETS.USERS);
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].user_id).trim() === uid) {
      found = users[i];
      break;
    }
  }
  if (!found) return { ok: false, error: 'Không tìm thấy mã tài khoản "' + uid + '" trong tab Users.' };
  if (String(found.pin).trim() !== '' && String(found.pin).trim() !== pin) {
    return { ok: false, error: 'Mã PIN không đúng.' };
  }
  return {
    ok: true,
    user: {
      user_id: String(found.user_id).trim(),
      full_name: String(found.full_name).trim(),
      role: String(found.role).trim(),
      class_ids: String(found.class_ids || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean)
    }
  };
}

function apiBootstrap(payload) {
  var uid = String(payload.user_id || '').trim();
  var users = readRows(SHEETS.USERS);
  var actor = users.filter(function (u) { return String(u.user_id).trim() === uid; })[0];
  if (!actor) return { ok: false, error: 'Tài khoản không tồn tại.' };

  var role = String(actor.role).trim();
  var allowedClasses = String(actor.class_ids || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);

  var classes = readRows(SHEETS.CLASSES).filter(function (c) {
    return role === 'board' || allowedClasses.indexOf(String(c.class_id).trim()) !== -1;
  }).map(function (c) {
    return {
      class_id: String(c.class_id).trim(),
      class_name: String(c.class_name).trim(),
      subject: String(c.subject).trim(),
      school_year: String(c.school_year).trim(),
      teacher_id: String(c.teacher_id).trim(),
      student_ids: String(c.student_ids || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean)
    };
  });

  var classSet = {};
  classes.forEach(function (c) { classSet[c.class_id] = true; });

  var lessons = readRows(SHEETS.LESSONS).filter(function (l) {
    var cid = String(l.class_id).trim();
    if (!classSet[cid]) return false;
    return role !== 'student' || toBool(l.published);
  }).map(function (l) {
    var sections = parseJsonSafe(l.sections_json, null);
    if (!sections || !sections.length) {
      sections = [{
        section_id: 'sec_1',
        title: 'Phần 1: Nội dung trọng tâm',
        body: String(l.body || ''),
        drive_url: String(l.drive_url || '').trim(),
        resource_type: String(l.resource_type || 'pdf').trim(),
        locked: toBool(l.locked)
      }];
    }
    return {
      lesson_id: String(l.lesson_id).trim(),
      class_id: String(l.class_id).trim(),
      topic: String(l.topic).trim(),
      title: String(l.title).trim(),
      body: String(l.body || ''),
      drive_url: String(l.drive_url || '').trim(),
      resource_type: String(l.resource_type || 'link').trim(),
      sections: sections,
      published: toBool(l.published),
      locked: toBool(l.locked),
      updated_at: String(l.updated_at || '')
    };
  });

  var comments = readRows(SHEETS.COMMENTS).filter(function (cm) {
    return classSet[String(cm.class_id).trim()];
  }).map(function (cm) {
    return {
      comment_id: String(cm.comment_id).trim(),
      lesson_id: String(cm.lesson_id).trim(),
      section_id: String(cm.section_id || 'sec_1').trim(),
      parent_id: String(cm.parent_id || '').trim(),
      class_id: String(cm.class_id).trim(),
      user_id: String(cm.user_id).trim(),
      user_name: String(cm.user_name).trim(),
      role: String(cm.role).trim(),
      content: String(cm.content || ''),
      attachments: parseJsonSafe(cm.attachments_json, []),
      pinned: toBool(cm.pinned),
      edited_at: String(cm.edited_at || ''),
      created_at: String(cm.created_at || '')
    };
  });

  var exams = readRows(SHEETS.EXAMS).filter(function (ex) {
    var cid = String(ex.class_id).trim();
    if (!classSet[cid]) return false;
    return role !== 'student' || toBool(ex.published);
  }).map(function (ex) {
    var qs = parseJsonSafe(ex.questions_json, []);
    if (role === 'student') {
      qs = qs.map(function (q) {
        return { id: q.id, text: q.text, skill: q.skill, kind: q.kind, points: q.points, opt: q.opt || [] };
      });
    }
    return {
      exam_id: String(ex.exam_id).trim(),
      class_id: String(ex.class_id).trim(),
      lesson_id: String(ex.lesson_id || '').trim(),
      section_id: String(ex.section_id || '').trim(),
      title: String(ex.title).trim(),
      questions: qs,
      published: toBool(ex.published),
      close_at: String(ex.close_at || ''),
      compare_exam_id: String(ex.compare_exam_id || '').trim(),
      pdf_url: String(ex.pdf_url || '').trim(),
      duration_minutes: Number(ex.duration_minutes || 0)
    };
  });

  var submissions = readRows(SHEETS.SUBMISSIONS).filter(function (s) {
    var cid = String(s.class_id).trim();
    if (!classSet[cid]) return false;
    if (role === 'student') return String(s.user_id).trim() === uid;
    return true;
  }).map(function (s) {
    var st = String(s.status || 'submitted').trim();
    var hideGradeForStudent = (role === 'student' && st !== 'released');
    return {
      sub_id: String(s.sub_id).trim(),
      exam_id: String(s.exam_id).trim(),
      class_id: String(s.class_id).trim(),
      user_id: String(s.user_id).trim(),
      user_name: String(s.user_name).trim(),
      status: st,
      answers: parseJsonSafe(s.answers_json, {}),
      marks: hideGradeForStudent ? {} : parseJsonSafe(s.marks_json, {}),
      auto_score: hideGradeForStudent ? null : Number(s.auto_score || 0),
      total_score: hideGradeForStudent ? null : Number(s.total_score || 0),
      teacher_note: hideGradeForStudent ? '' : String(s.teacher_note || ''),
      receipt_code: String(s.receipt_code || '').trim(),
      submitted_at: String(s.submitted_at || ''),
      graded_at: String(s.graded_at || '')
    };
  });

  var supports = readRows(SHEETS.SUPPORT).filter(function (sp) {
    var cid = String(sp.class_id).trim();
    if (!classSet[cid]) return false;
    if (role === 'student') return String(sp.user_id).trim() === uid;
    return true;
  }).map(function (sp) {
    return {
      task_id: String(sp.task_id).trim(),
      class_id: String(sp.class_id).trim(),
      user_id: String(sp.user_id).trim(),
      lesson_id: String(sp.lesson_id).trim(),
      skill: String(sp.skill).trim(),
      note: String(sp.note || ''),
      status: String(sp.status || 'open').trim(),
      created_at: String(sp.created_at || '')
    };
  });

  var students = users.filter(function (u) {
    return String(u.role).trim() === 'student';
  }).map(function (u) {
    return { user_id: String(u.user_id).trim(), full_name: String(u.full_name).trim(), class_ids: String(u.class_ids || '') };
  });

  return {
    ok: true,
    user: {
      user_id: String(actor.user_id).trim(),
      full_name: String(actor.full_name).trim(),
      role: role,
      class_ids: allowedClasses
    },
    classes: classes,
    lessons: lessons,
    comments: comments,
    exams: exams,
    submissions: submissions,
    supports: supports,
    students: students
  };
}


function getOrCreateMediaFolder() {
  var folderName = 'LMS_Media_Uploads';
  try {
    var ssFile = DriveApp.getFileById(ss().getId());
    var parents = ssFile.getParents();
    if (parents.hasNext()) {
      var parent = parents.next();
      var subs = parent.getFoldersByName(folderName);
      if (subs.hasNext()) return subs.next();
      return parent.createFolder(folderName);
    }
  } catch (e) {}
  var rootSubs = DriveApp.getFoldersByName(folderName);
  if (rootSubs.hasNext()) return rootSubs.next();
  return DriveApp.createFolder(folderName);
}

function saveBase64ImageToDrive(dataUrl, fileName) {
  if (!dataUrl || String(dataUrl).indexOf('data:image/') !== 0) return dataUrl;
  try {
    var m = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!m) return dataUrl;
    var mime = m[1];
    var b64 = m[2];
    var ext = mime.split('/')[1] || 'jpg';
    if (ext === 'jpeg') ext = 'jpg';
    var safeName = (fileName || ('lms_img_' + new Date().getTime() + '.' + ext)).replace(/[^a-zA-Z0-9._-]/g, '_');
    var bytes = Utilities.base64Decode(b64);
    var blob = Utilities.newBlob(bytes, mime, safeName);
    var folder = getOrCreateMediaFolder();
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1600';
  } catch (err) {
    return dataUrl;
  }
}

function processAttachmentsForSave(atts) {
  if (!atts || !atts.length) return [];
  return atts.map(function (a, idx) {
    var url = String(a.url || '');
    if (url.indexOf('data:image/') === 0) {
      url = saveBase64ImageToDrive(url, a.fileName || ('disc_' + new Date().getTime() + '_' + idx + '.jpg'));
    }
    return {
      url: url,
      fileName: a.fileName || 'Hình ảnh',
      type: a.type || (url.indexOf('data:image/') === 0 || url.indexOf('drive.google.com/thumbnail') !== -1 ? 'image' : 'drive')
    };
  });
}

function processRichHtmlImagesForSave(html) {
  if (!html) return '';
  return String(html).replace(/src=["'](data:image\/[^"']+)["']/gi, function (full, dataUrl) {
    var savedUrl = saveBase64ImageToDrive(dataUrl, 'lesson_img_' + new Date().getTime() + '.jpg');
    return 'src="' + savedUrl + '"';
  });
}

function apiCreateLesson(b) {
  ensureColumns(SHEETS.LESSONS, ['sections_json']);
  var lid = 'les_' + new Date().getTime();
  var sections = (b.sections && b.sections.length) ? b.sections : [{
    section_id: 'sec_1',
    title: 'Phần 1: Nội dung trọng tâm',
    body: b.body || '',
    drive_url: b.drive_url || '',
    resource_type: b.resource_type || 'pdf',
    locked: false
  }];
  sections = sections.map(function (s) {
    s.body = processRichHtmlImagesForSave(s.body || '');
    return s;
  });
  appendRowObj(SHEETS.LESSONS, {
    lesson_id: lid,
    class_id: b.class_id,
    topic: b.topic || 'Chuyên đề mới',
    title: b.title,
    body: sections[0].body || '',
    drive_url: sections[0].drive_url || '',
    resource_type: sections[0].resource_type || 'pdf',
    sections_json: JSON.stringify(sections),
    published: b.published !== false ? 'TRUE' : 'FALSE',
    locked: 'FALSE',
    updated_at: new Date().toISOString()
  });
  return { ok: true, lesson_id: lid };
}

function apiUpdateLessonSections(b) {
  ensureColumns(SHEETS.LESSONS, ['sections_json']);
  var sections = (b.sections || []).map(function (s) {
    s.body = processRichHtmlImagesForSave(s.body || '');
    return s;
  });
  updateCellByKey(SHEETS.LESSONS, 'lesson_id', b.lesson_id, {
    sections_json: JSON.stringify(sections),
    body: sections[0] ? sections[0].body : '',
    drive_url: sections[0] ? sections[0].drive_url : '',
    updated_at: new Date().toISOString()
  });
  return { ok: true };
}

function apiToggleLessonLock(b) {
  updateCellByKey(SHEETS.LESSONS, 'lesson_id', b.lesson_id, {
    locked: b.locked ? 'TRUE' : 'FALSE',
    updated_at: new Date().toISOString()
  });
  return { ok: true };
}

function apiPostComment(b) {
  ensureColumns(SHEETS.COMMENTS, ['section_id', 'parent_id', 'attachments_json', 'edited_at']);
  var cid = 'cm_' + new Date().getTime();
  appendRowObj(SHEETS.COMMENTS, {
    comment_id: cid,
    lesson_id: b.lesson_id,
    section_id: b.section_id || 'sec_1',
    parent_id: b.parent_id || '',
    class_id: b.class_id,
    user_id: b.user_id,
    user_name: b.user_name,
    role: b.role,
    content: b.content,
    attachments_json: JSON.stringify(processAttachmentsForSave(b.attachments || [])),
    pinned: 'FALSE',
    edited_at: '',
    created_at: new Date().toISOString()
  });
  return { ok: true, comment_id: cid };
}

function apiEditComment(b) {
  ensureColumns(SHEETS.COMMENTS, ['attachments_json', 'edited_at']);
  var rows = readRows(SHEETS.COMMENTS);
  var found = rows.filter(function (r) { return String(r.comment_id).trim() === String(b.comment_id).trim(); })[0];
  if (!found) return { ok: false, error: 'Không tìm thấy ý kiến cần sửa.' };
  var oldAtts = parseJsonSafe(found.attachments_json, []);
  var newAtts = processAttachmentsForSave(b.new_attachments || []);
  var merged = oldAtts.concat(newAtts);
  updateCellByKey(SHEETS.COMMENTS, 'comment_id', b.comment_id, {
    content: b.content,
    attachments_json: JSON.stringify(merged),
    edited_at: new Date().toISOString()
  });
  return { ok: true };
}

function apiToggleCommentPin(b) {
  updateCellByKey(SHEETS.COMMENTS, 'comment_id', b.comment_id, {
    pinned: b.pinned ? 'TRUE' : 'FALSE'
  });
  return { ok: true };
}

function apiCreateExam(b) {
  ensureColumns(SHEETS.EXAMS, ['pdf_url', 'duration_minutes', 'lesson_id', 'section_id']);
  var eid = 'ex_' + new Date().getTime();
  appendRowObj(SHEETS.EXAMS, {
    exam_id: eid,
    class_id: b.class_id,
    lesson_id: b.lesson_id || '',
    section_id: b.section_id || '',
    title: b.title,
    questions_json: JSON.stringify(b.questions || []),
    published: 'TRUE',
    close_at: b.close_at || '',
    compare_exam_id: b.compare_exam_id || '',
    pdf_url: b.pdf_url || '',
    duration_minutes: Number(b.duration_minutes || 0)
  });
  return { ok: true, exam_id: eid };
}

function normalizeAns(s) {
  return String(s || '').trim().toLocaleLowerCase('vi').replace(/\s+/g, ' ');
}

function apiSubmitExam(b) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureColumns(SHEETS.SUBMISSIONS, ['receipt_code']);
    var exams = readRows(SHEETS.EXAMS);
    var exam = exams.filter(function (ex) { return String(ex.exam_id).trim() === String(b.exam_id).trim(); })[0];
    if (!exam) return { ok: false, error: 'Không tìm thấy đề thi.' };
    if (exam.close_at && new Date().getTime() > new Date(exam.close_at).getTime()) {
      return { ok: false, error: 'Đã quá hạn nộp bài.' };
    }

    var existing = readRows(SHEETS.SUBMISSIONS).filter(function (s) {
      return String(s.exam_id).trim() === String(b.exam_id).trim() && String(s.user_id).trim() === String(b.user_id).trim();
    })[0];
    if (existing && String(existing.status).trim() !== 'draft') {
      return {
        ok: false,
        error: 'Bạn đã nộp bài kiểm tra này rồi (Mã biên nhận: ' + (existing.receipt_code || existing.sub_id) + ').'
      };
    }

    var qs = parseJsonSafe(exam.questions_json, []);
    var answers = b.answers || {};
    var marks = {};
    var autoScore = 0;
    var hasEssay = false;
    var numRe = /^[-+]?\d+(?:[.,]\d+)?$/;

    qs.forEach(function (q) {
      if (q.kind === 'essay') {
        hasEssay = true;
        marks[q.id] = null;
      } else {
        var a = normalizeAns(answers[q.id]);
        var k = normalizeAns(q.key);
        var ok = false;
        if (a !== '') {
          if (q.kind === 'short' && numRe.test(a) && numRe.test(k)) {
            ok = Number(a.replace(',', '.')) === Number(k.replace(',', '.'));
          } else {
            ok = (a === k);
          }
        }
        var pts = ok ? Number(q.points || 0) : 0;
        marks[q.id] = pts;
        autoScore += pts;
      }
    });
    autoScore = Math.round(autoScore * 100) / 100;

    var status = b.isDraft ? 'draft' : (hasEssay ? 'waiting_grade' : 'released');
    var nowIso = new Date().toISOString();
    var receiptCode = b.isDraft ? '' : ('BN-' + String(new Date().getTime()).slice(-6));

    if (existing) {
      updateCellByKey(SHEETS.SUBMISSIONS, 'sub_id', existing.sub_id, {
        status: status,
        answers_json: JSON.stringify(answers),
        marks_json: JSON.stringify(marks),
        auto_score: autoScore,
        total_score: autoScore,
        receipt_code: receiptCode,
        submitted_at: nowIso,
        graded_at: status === 'released' ? nowIso : ''
      });
      return { ok: true, sub_id: existing.sub_id, status: status, receipt_code: receiptCode, submitted_at: nowIso };
    }

    var sid = 'sub_' + new Date().getTime();
    appendRowObj(SHEETS.SUBMISSIONS, {
      sub_id: sid,
      exam_id: b.exam_id,
      class_id: b.class_id,
      user_id: b.user_id,
      user_name: b.user_name,
      status: status,
      answers_json: JSON.stringify(answers),
      marks_json: JSON.stringify(marks),
      auto_score: autoScore,
      total_score: autoScore,
      teacher_note: '',
      receipt_code: receiptCode,
      submitted_at: nowIso,
      graded_at: status === 'released' ? nowIso : ''
    });
    return { ok: true, sub_id: sid, status: status, receipt_code: receiptCode, submitted_at: nowIso };
  } finally {
    lock.releaseLock();
  }
}

function apiGradeSubmission(b) {
  var subs = readRows(SHEETS.SUBMISSIONS);
  var sub = subs.filter(function (s) { return String(s.sub_id).trim() === String(b.sub_id).trim(); })[0];
  if (!sub) return { ok: false, error: 'Không tìm thấy bài nộp.' };
  var marks = parseJsonSafe(sub.marks_json, {});
  var essayMarks = b.essay_marks || {};
  Object.keys(essayMarks).forEach(function (qid) {
    marks[qid] = Number(essayMarks[qid] || 0);
  });
  var total = 0;
  Object.keys(marks).forEach(function (qid) {
    if (marks[qid] !== null && marks[qid] !== '') total += Number(marks[qid]);
  });
  total = Math.round(total * 100) / 100;

  updateCellByKey(SHEETS.SUBMISSIONS, 'sub_id', b.sub_id, {
    marks_json: JSON.stringify(marks),
    total_score: total,
    teacher_note: b.teacher_note || '',
    status: 'released',
    graded_at: new Date().toISOString()
  });
  return { ok: true, total_score: total };
}

function apiCreateSupportTask(b) {
  var tid = 'sp_' + new Date().getTime();
  appendRowObj(SHEETS.SUPPORT, {
    task_id: tid,
    class_id: b.class_id,
    user_id: b.user_id,
    lesson_id: b.lesson_id || '',
    skill: b.skill || '',
    note: b.note || '',
    status: 'open',
    created_at: new Date().toISOString()
  });
  return { ok: true, task_id: tid };
}

function apiCompleteSupportTask(b) {
  updateCellByKey(SHEETS.SUPPORT, 'task_id', b.task_id, {
    status: 'closed'
  });
  return { ok: true };
}

function apiUpsertUser(b) {
  var uid = String(b.user_id || '').trim();
  if (!uid) return { ok: false, error: 'Thiếu mã tài khoản.' };
  var users = readRows(SHEETS.USERS);
  var existing = users.filter(function (u) { return String(u.user_id).trim() === uid; })[0];
  var classIdsStr = String(b.class_ids || '').trim();
  if (existing) {
    var updates = {};
    if (b.full_name) updates.full_name = String(b.full_name).trim();
    if (b.pin !== undefined && String(b.pin).trim() !== '') updates.pin = String(b.pin).trim();
    if (classIdsStr) updates.class_ids = classIdsStr;
    updateCellByKey(SHEETS.USERS, 'user_id', uid, updates);
  } else {
    appendRowObj(SHEETS.USERS, {
      user_id: uid,
      full_name: String(b.full_name || uid).trim(),
      role: String(b.role || 'student').trim(),
      class_ids: classIdsStr,
      pin: String(b.pin || '1111').trim()
    });
  }
  if (b.class_id) syncStudentToClass(b.class_id, uid);
  return { ok: true, user_id: uid };
}

function apiBulkImportUsers(b) {
  var rows = b.users || [];
  var count = 0;
  rows.forEach(function (r) {
    if (r && r.user_id) {
      apiUpsertUser({
        user_id: r.user_id,
        full_name: r.full_name,
        role: r.role || 'student',
        class_ids: r.class_id || b.class_id || '',
        class_id: r.class_id || b.class_id || '',
        pin: r.pin || '1111'
      });
      count++;
    }
  });
  return { ok: true, count: count };
}

function syncStudentToClass(classId, userId) {
  var classes = readRows(SHEETS.CLASSES);
  var cls = classes.filter(function (c) { return String(c.class_id).trim() === String(classId).trim(); })[0];
  if (!cls) return;
  var list = String(cls.student_ids || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  if (list.indexOf(userId) === -1) {
    list.push(userId);
    updateCellByKey(SHEETS.CLASSES, 'class_id', classId, { student_ids: list.join(', ') });
  }
}

function apiUploadBoardAsset(b) {
  var dataUrl = b && b.data_url ? String(b.data_url) : '';
  if (!dataUrl || dataUrl.indexOf('data:image/') !== 0) {
    return { ok: false, error: 'Thiếu dữ liệu ảnh bảng giảng.' };
  }
  var fileName = (b && b.file_name) ? String(b.file_name) : ('EduBoard_' + new Date().getTime() + '.jpg');
  var url = saveBase64ImageToDrive(dataUrl, fileName);
  return { ok: true, url: url, file_name: fileName };
}

function ensureSheetWithHeaders(sheetName, headers) {
  var book = ss();
  var sheet = book.getSheetByName(sheetName);
  if (!sheet) {
    sheet = book.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    ensureColumns(sheetName, headers);
  }
  return sheet;
}

function apiContestBootstrap(b) {
  ensureSheetWithHeaders('Contests', ['contest_id', 'title', 'org_name', 'scoring_mode', 'criteria_json', 'entries_json', 'judges_json', 'awards_json', 'updated_at']);
  ensureSheetWithHeaders('ContestScores', ['score_id', 'contest_id', 'entry_id', 'judge_id', 'judge_name', 'scores_json', 'total', 'note', 'locked', 'updated_at']);
  var contests = readRows('Contests').map(function (c) {
    return {
      contest_id: String(c.contest_id || '').trim(),
      title: String(c.title || '').trim(),
      org_name: String(c.org_name || '').trim(),
      scoring_mode: String(c.scoring_mode || 'avg').trim(),
      criteria: parseJsonSafe(c.criteria_json, []),
      entries: parseJsonSafe(c.entries_json, []),
      judges: parseJsonSafe(c.judges_json, []),
      awards: parseJsonSafe(c.awards_json, { first: 1, second: 2, third: 3, consolation: 4 }),
      updated_at: String(c.updated_at || '')
    };
  });
  var scores = readRows('ContestScores').map(function (s) {
    return {
      score_id: String(s.score_id || '').trim(),
      contest_id: String(s.contest_id || '').trim(),
      entry_id: String(s.entry_id || '').trim(),
      judge_id: String(s.judge_id || '').trim(),
      judge_name: String(s.judge_name || '').trim(),
      scores: parseJsonSafe(s.scores_json, {}),
      total: Number(s.total || 0),
      note: String(s.note || ''),
      locked: toBool(s.locked),
      updated_at: String(s.updated_at || '')
    };
  });
  return { ok: true, contests: contests, scores: scores };
}

function apiContestSaveConfig(b) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureSheetWithHeaders('Contests', ['contest_id', 'title', 'org_name', 'scoring_mode', 'criteria_json', 'entries_json', 'judges_json', 'awards_json', 'updated_at']);
    var c = b.contest || {};
    var cid = String(c.contest_id || ('ct_' + new Date().getTime())).trim();
    var obj = {
      contest_id: cid,
      title: String(c.title || 'Hội thi mới').trim(),
      org_name: String(c.org_name || '').trim(),
      scoring_mode: String(c.scoring_mode || 'avg').trim(),
      criteria_json: JSON.stringify(c.criteria || []),
      entries_json: JSON.stringify(c.entries || []),
      judges_json: JSON.stringify(c.judges || []),
      awards_json: JSON.stringify(c.awards || { first: 1, second: 2, third: 3, consolation: 4 }),
      updated_at: new Date().toISOString()
    };
    var updated = updateCellByKey('Contests', 'contest_id', cid, obj);
    if (!updated) appendRowObj('Contests', obj);
    return { ok: true, contest_id: cid };
  } finally {
    lock.releaseLock();
  }
}

function apiContestSubmitScore(b) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureSheetWithHeaders('ContestScores', ['score_id', 'contest_id', 'entry_id', 'judge_id', 'judge_name', 'scores_json', 'total', 'note', 'locked', 'updated_at']);
    var sid = String(b.contest_id) + '__' + String(b.entry_id) + '__' + String(b.judge_id);
    var rows = readRows('ContestScores');
    var existing = rows.filter(function (r) { return String(r.score_id).trim() === sid; })[0];
    if (existing && toBool(existing.locked) && !b.force_admin) {
      return { ok: false, error: 'Phiếu chấm này đã được khóa. Liên hệ Ban tổ chức để mở khóa nếu cần sửa.' };
    }
    var obj = {
      score_id: sid,
      contest_id: String(b.contest_id || ''),
      entry_id: String(b.entry_id || ''),
      judge_id: String(b.judge_id || ''),
      judge_name: String(b.judge_name || ''),
      scores_json: JSON.stringify(b.scores || {}),
      total: Number(b.total || 0),
      note: String(b.note || ''),
      locked: b.locked ? 'TRUE' : 'FALSE',
      updated_at: new Date().toISOString()
    };
    if (existing) updateCellByKey('ContestScores', 'score_id', sid, obj);
    else appendRowObj('ContestScores', obj);
    return { ok: true, score_id: sid };
  } finally {
    lock.releaseLock();
  }
}

function apiContestUnlockScore(b) {
  ensureSheetWithHeaders('ContestScores', ['score_id', 'contest_id', 'entry_id', 'judge_id', 'judge_name', 'scores_json', 'total', 'note', 'locked', 'updated_at']);
  updateCellByKey('ContestScores', 'score_id', String(b.score_id || ''), {
    locked: 'FALSE',
    updated_at: new Date().toISOString()
  });
  return { ok: true };
}

/* ============================================================
   KHO HỌC LIỆU SỐ (TOANMATH STYLE) — AUTO SHEET: Resources
   ============================================================ */
var RESOURCE_HEADERS = [
  'id', 'title', 'url', 'grade', 'category', 'format',
  'author', 'department', 'tags', 'description',
  'created_at', 'updated_at', 'views', 'downloads', 'pinned', 'status'
];

function apiResourcesList(b) {
  ensureSheetWithHeaders('Resources', RESOURCE_HEADERS);
  var rows = readRows('Resources').filter(function (r) {
    return String(r.id || '').trim() !== '' && String(r.status || 'active').toLowerCase() !== 'deleted';
  });
  var items = rows.map(function (r) {
    return {
      id: String(r.id || '').trim(),
      title: String(r.title || '').trim(),
      url: String(r.url || '').trim(),
      grade: String(r.grade || 'Chung').trim(),
      category: String(r.category || 'Tài liệu').trim(),
      format: String(r.format || 'Link').trim(),
      author: String(r.author || '').trim(),
      department: String(r.department || '').trim(),
      tags: String(r.tags || '').trim(),
      description: String(r.description || '').trim(),
      created_at: String(r.created_at || ''),
      updated_at: String(r.updated_at || ''),
      views: Number(r.views || 0),
      downloads: Number(r.downloads || 0),
      pinned: toBool(r.pinned),
      status: String(r.status || 'active')
    };
  });
  return { ok: true, items: items };
}

function apiResourcesSave(b) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureSheetWithHeaders('Resources', RESOURCE_HEADERS);
    var now = new Date().toISOString();
    var id = String(b.id || '').trim() || ('HL_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
    var rows = readRows('Resources');
    var existing = rows.filter(function (r) { return String(r.id || '').trim() === id; })[0];
    var obj = {
      id: id,
      title: String(b.title || '').trim(),
      url: String(b.url || '').trim(),
      grade: String(b.grade || 'Lớp 12').trim(),
      category: String(b.category || 'Chuyên đề').trim(),
      format: String(b.format || 'PDF').trim(),
      author: String(b.author || '').trim(),
      department: String(b.department || '').trim(),
      tags: String(b.tags || '').trim(),
      description: String(b.description || '').trim(),
      created_at: existing && existing.created_at ? String(existing.created_at) : (String(b.created_at || '') || now),
      updated_at: now,
      views: existing ? Number(existing.views || 0) : Number(b.views || 0),
      downloads: existing ? Number(existing.downloads || 0) : Number(b.downloads || 0),
      pinned: b.pinned ? 'TRUE' : 'FALSE',
      status: 'active'
    };
    if (!obj.title || !obj.url) return { ok: false, error: 'Thiếu tiêu đề hoặc đường dẫn học liệu.' };
    if (existing) updateCellByKey('Resources', 'id', id, obj);
    else appendRowObj('Resources', obj);
    return { ok: true, id: id, item: obj };
  } finally {
    lock.releaseLock();
  }
}

function apiResourcesBulkSave(b) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    ensureSheetWithHeaders('Resources', RESOURCE_HEADERS);
    var list = Array.isArray(b.items) ? b.items : [];
    var now = new Date().toISOString();
    var added = 0;
    for (var i = 0; i < list.length; i++) {
      var it = list[i] || {};
      var title = String(it.title || '').trim();
      var url = String(it.url || '').trim();
      if (!title || !url) continue;
      var id = 'HL_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 1000);
      appendRowObj('Resources', {
        id: id,
        title: title,
        url: url,
        grade: String(it.grade || 'Lớp 12').trim(),
        category: String(it.category || 'Chuyên đề').trim(),
        format: String(it.format || 'Link').trim(),
        author: String(it.author || '').trim(),
        department: String(it.department || '').trim(),
        tags: String(it.tags || '').trim(),
        description: String(it.description || '').trim(),
        created_at: String(it.created_at || '') || now,
        updated_at: now,
        views: 0,
        downloads: 0,
        pinned: 'FALSE',
        status: 'active'
      });
      added++;
    }
    return { ok: true, added: added };
  } finally {
    lock.releaseLock();
  }
}

function apiResourcesDelete(b) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensureSheetWithHeaders('Resources', RESOURCE_HEADERS);
    var id = String(b.id || '').trim();
    if (!id) return { ok: false, error: 'Thiếu mã học liệu.' };
    updateCellByKey('Resources', 'id', id, {
      status: 'deleted',
      updated_at: new Date().toISOString()
    });
    return { ok: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

function apiResourcesTrack(b) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    ensureSheetWithHeaders('Resources', RESOURCE_HEADERS);
    var id = String(b.id || '').trim();
    var field = String(b.field || 'views') === 'downloads' ? 'downloads' : 'views';
    var rows = readRows('Resources');
    var existing = rows.filter(function (r) { return String(r.id || '').trim() === id; })[0];
    if (!existing) return { ok: false, error: 'Không tìm thấy học liệu.' };
    var nextVal = Number(existing[field] || 0) + 1;
    var patch = {};
    patch[field] = nextVal;
    updateCellByKey('Resources', 'id', id, patch);
    return { ok: true, id: id, field: field, value: nextVal };
  } finally {
    lock.releaseLock();
  }
}
