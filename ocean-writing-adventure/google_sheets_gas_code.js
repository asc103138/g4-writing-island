/**
 * ==============================================================================
 * 115四上作文《我最○○的人》海底探險- 學生 Google 帳號作文進度試算表資料庫 API (Google Apps Script)
 * ==============================================================================
 * 
 * 📋 快速部署教學（只需 3 分鐘）：
 * 
 * 1. 打開 Google 雲端硬碟 (https://drive.google.com/)。
 * 2. 點擊左上角「＋新增」➔「Google 試算表」，將試算表命名為：
 *    《115四上作文_我最OO的人_雲端進度庫》
 * 3. 點選頂部功能表的「擴充功能」➔「Apps Script」。
 * 4. 把 Apps Script 編輯器內原本預設的程式碼全部刪除，貼上本檔案全部程式碼。
 * 5. 點擊右上角藍色按鈕「部署」➔「新增部署」。
 * 6. 在左側齒輪選擇類型「網頁應用程式 (Web App)」：
 *    - 說明：可填「學生作文自動儲存 API」
 *    - 執行身分：選擇「我 (您的 Google 帳號)」
 *    - 存取權限：選擇「任何人 (Anyone)」  <--- 【關鍵！必須選任何人，學生才能免驗證直接存檔】
 * 7. 點擊「部署」，若出現授權畫面，點擊「審查權限」➔ 選擇您的 Google 帳號 ➔ 點「進階」➔「前往 (不安全)」➔ 點「允許」。
 * 8. 複製產生的「網頁應用程式網址 (Web App URL)」（格式如：https://script.google.com/macros/s/AKfycb.../exec）。
 * 9. 將該網址貼入《我最○○的人》海底探險網頁頂部的「Google 雲端同步」設定中即可！
 * 
 * ✨ 教師批閱排版升級（2026-11-13）：
 * - 若您先前已建立試算表，更新貼上本程式碼並「部署新版本」後，
 *   可於試算表上方選單點選「🌊 海底作文試算表工具」➔「✨ 一鍵整理所有排版與批閱分頁」，
 *   立即將舊資料全面套用自動換行、最適欄寬／列高，並產生「教師批閱閱讀版」分頁！
 */

var MAIN_SHEET_NAME = "學生作文進度總表";
var REVIEW_SHEET_NAME = "教師批閱閱讀版";
var ROSTER_SHEET_NAME = "學生名冊對照";
var AI_WORKBENCH_SHEET_NAME = "🤖 AI 教師批閱工作台";
var AI_CACHE_SHEET_NAME = "_AI初審快取";
var DAILY_TRACKER_SHEET_NAME = "📈 每日成長追蹤";
var PROP_DAILY_STUDENT_SNAPSHOT = "DAILY_STUDENT_APPROVAL_SNAPSHOT";

// 🤖 Gemini AI 初審設定（金鑰絕不寫在程式碼中，僅存於 Apps Script Script Properties）
var PROP_GEMINI_API_KEY = "GEMINI_API_KEY";
var PROP_GEMINI_MODEL = "GEMINI_MODEL";
var DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
var AI_MIN_PARAGRAPH_CHARS = 30;
var AI_MAX_PARAGRAPH_ZH = 85; // 單段純中文字數上限（對齊前端 85 字規範，超過直接通知老師退回）
var AI_MAX_TOTAL_ZH = 300;    // 四段純中文字數總上限（對齊前端 300 字規範，超過直接通知老師退回）
var AI_COOLDOWN_MS = 45000;   // 同位學生同一段 45 秒冷卻，避免打字自動存檔連發爆額度
var AI_BATCH_LIMIT = 8;       // 單次手動／排程批次上限 8 筆（防 GAS 6 分鐘逾時與限流）
var AI_BATCH_SLEEP_MS = 500;  // 批次呼叫間隔 0.5 秒

// 4年3班 帳號 ↔ 班級座號對照表（僅記錄班級座號，不儲存真實姓名與密碼）
var ACCOUNT_SEAT_MAP = {
  "359991": "4年3班 01號 (40301)", "112-112003": "4年3班 01號 (40301)",
  "344351": "4年3班 02號 (40302)", "112-112029": "4年3班 02號 (40302)",
  "976225": "4年3班 03號 (40303)", "112-112111": "4年3班 03號 (40303)",
  "548271": "4年3班 04號 (40304)", "112-112191": "4年3班 04號 (40304)",
  "735831": "4年3班 05號 (40305)", "112-112084": "4年3班 05號 (40305)",
  "588430": "4年3班 06號 (40306)", "112-112085": "4年3班 06號 (40306)",
  "854580": "4年3班 07號 (40307)", "112-112224": "4年3班 07號 (40307)",
  "533272": "4年3班 08號 (40308)", "112-112033": "4年3班 08號 (40308)",
  "086025": "4年3班 09號 (40309)", "112-112088": "4年3班 09號 (40309)",
  "553023": "4年3班 10號 (40310)", "112-112060": "4年3班 10號 (40310)",
  "972137": "4年3班 11號 (40311)", "112-112115": "4年3班 11號 (40311)",
  "585099": "4年3班 12號 (40312)", "112-112169": "4年3班 12號 (40312)",
  "189573": "4年3班 13號 (40313)", "112-112037": "4年3班 13號 (40313)",
  "786339": "4年3班 14號 (40314)", "112-112146": "4年3班 14號 (40314)",
  "799530": "4年3班 15號 (40315)", "112-112015": "4年3班 15號 (40315)",
  "593180": "4年3班 16號 (40316)", "112-112016": "4年3班 16號 (40316)",
  "356249": "4年3班 17號 (40317)", "112-112097": "4年3班 17號 (40317)",
  "577547": "4年3班 18號 (40318)", "112-112204": "4年3班 18號 (40318)",
  "561382": "4年3班 19號 (40319)", "112-112125": "4年3班 19號 (40319)",
  "890861": "4年3班 20號 (40320)", "112-112205": "4年3班 20號 (40320)",
  "365962": "4年3班 21號 (40321)", "112-112070": "4年3班 21號 (40321)",
  "372424": "4年3班 22號 (40322)", "112-112050": "4年3班 22號 (40322)",
  "194665": "4年3班 23號 (40323)", "112-112078": "4年3班 23號 (40323)",
  "098586": "4年3班 24號 (40324)", "112-112025": "4年3班 24號 (40324)",
  "394375": "4年3班 25號 (40325)", "112-112185": "4年3班 25號 (40325)",
  "532259": "4年3班 26號 (40326)", "112-112187": "4年3班 26號 (40326)",
  "339489": "4年3班 27號 (40327)", "112-112214": "4年3班 27號 (40327)",
  "276252": "4年3班 28號 (40328)", "112-112237": "4年3班 28號 (40328)"
};

function resolveStudentSeatLabel(ss, userId, fallbackName) {
  var raw = String(userId || "").trim().toLowerCase();
  var prefix = raw.replace(/@st\.tc\.edu\.tw$/i, "");

  // 1. 優先讀取教師私人試算表內的「學生名冊對照」分頁（若教師自行匯入名冊）
  if (ss) {
    var rosterSheet = ss.getSheetByName(ROSTER_SHEET_NAME);
    if (rosterSheet) {
      var rData = rosterSheet.getDataRange().getValues();
      if (rData.length > 1) {
        var hdr = rData[0].map(function(h) { return String(h || "").trim(); });
        var idxSeat = hdr.indexOf("座號");
        var idxCls = hdr.indexOf("班級");
        var idxAcct = hdr.indexOf("帳號");
        var idxGLearn = hdr.indexOf("Google學習帳號");
        var idxGFull = hdr.indexOf("Google帳號(完整)");
        for (var i = 1; i < rData.length; i++) {
          var row = rData[i];
          var candidates = [
            idxAcct >= 0 ? String(row[idxAcct] || "").trim().toLowerCase() : "",
            idxGLearn >= 0 ? String(row[idxGLearn] || "").trim().toLowerCase() : "",
            idxGFull >= 0 ? String(row[idxGFull] || "").trim().toLowerCase() : ""
          ];
          if (candidates.indexOf(raw) >= 0 || candidates.indexOf(prefix) >= 0) {
            var seatNum = idxSeat >= 0 ? Number(row[idxSeat]) : 0;
            var clsNum = idxCls >= 0 ? Number(row[idxCls]) : 3;
            if (seatNum > 0) {
              var sPad = seatNum < 10 ? "0" + seatNum : String(seatNum);
              return "4年" + clsNum + "班 " + sPad + "號 (40" + clsNum + sPad + ")";
            }
          }
        }
      }
    }
  }

  // 2. 內建 4-3 帳號對應座號表（含試算表吃掉前導零之 6 碼補零備援）
  if (ACCOUNT_SEAT_MAP[raw]) return ACCOUNT_SEAT_MAP[raw];
  if (ACCOUNT_SEAT_MAP[prefix]) return ACCOUNT_SEAT_MAP[prefix];
  if (/^\d{1,5}$/.test(prefix)) {
    var padded6 = ("000000" + prefix).slice(-6);
    if (ACCOUNT_SEAT_MAP[padded6]) return ACCOUNT_SEAT_MAP[padded6];
  }

  return String(fallbackName !== undefined && fallbackName !== null && fallbackName !== "" ? fallbackName : (prefix || raw));
}

function onOpen() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss) {
      var mainSheet = ss.getSheetByName(MAIN_SHEET_NAME);
      if (mainSheet) {
        ensureTeacherPassCheckboxColumn(mainSheet);
      }
    }
  } catch (e) {}

  try {
    SpreadsheetApp.getUi()
      .createMenu("🌊 海底作文試算表工具")
      .addItem("✨ 一鍵整理所有排版與批閱分頁", "formatAllRowsForGrading")
      .addItem("☑️ 建立／跳至「逐段勾選通過」欄（M～P欄）", "setupAndFocusPassCheckboxColumn")
      .addItem("📋 檢查全班 28 人登入狀態", "checkClassLoginStatus")
      .addItem("✏️ 立即同步教師修訂至學生雲端", "syncAllTeacherEditsToState")
      .addSeparator()
      .addItem("🤖 AI 批次初審／補審未完成項目（每次最多 8 筆）", "runBatchAiPreReviewMenu")
      .addItem("🔄 重新整理「🤖 AI 教師批閱工作台」版面", "refreshAiWorkbenchSheet")
      .addSeparator()
      .addItem("🔑 設定 Gemini API Key（安全存於 Script Properties）", "configureGeminiApiKey")
      .addItem("⚙️ 設定 Gemini 模型（支援 Gemini 4 / 3 / 2.5）", "configureGeminiModel")
      .addItem("📋 查詢本金鑰可用模型清單", "listAvailableGeminiModels")
      .addItem("🧪 測試 Gemini API 連線", "testGeminiConnection")
      .addItem("⏱️ 開啟自動背景補審排程（每 5 分鐘補審）", "enableAutoAiTrigger")
      .addItem("⏹️ 關閉自動背景補審排程", "disableAutoAiTrigger")
      .addSeparator()
      .addItem("📊 立即執行今日進度統計與圖表", "runDailyProgressCheckMenu")
      .addItem("📈 開啟每日 20:00 自動進度統計＋寄信", "enableDailyProgressTrigger")
      .addItem("⏹️ 關閉每日自動進度統計", "disableDailyProgressTrigger")
      .addToUi();
  } catch (e) {
    // Web App 背景執行時無 UI 上下文，忽略即可
  }
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "check";
  var userId = e && e.parameter && e.parameter.user_id;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet(ss);

  if (action === "load" && userId) {
    var result = loadUserData(sheet, userId);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    appName: "115四上作文《我最○○的人》海底探險學生雲端進度庫",
    time: new Date()
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet(ss);

  try {
    var rawText = e.postData.contents;
    var postData = JSON.parse(rawText);
    var userId = postData.user_id;

    if (!userId) {
      return ContentService.createTextOutput(JSON.stringify({ success: false, error: "缺少 user_id 學生識別" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (postData.action === "save") {
      // ① 先以短鎖安全寫入學生主表，確保 28 人併發不互踩且絕不因 AI 延遲影響存檔成功
      var lock = LockService.getScriptLock();
      var locked = lock.tryLock(10000);
      var saveResult = null;
      try {
        saveResult = saveUserData(sheet, userId, postData);
      } finally {
        if (locked) lock.releaseLock();
      }

      // ② 後端靜默觸發教師專用 AI 初審（對學生完全不可見；受 Hash 快取與 45 秒冷卻保護，失敗不影響存檔回應）
      try {
        if (getGeminiApiKey()) {
          processStudentAiPreReview(ss, userId, postData, {
            source: "auto",
            maxCalls: 2
          });
        }
      } catch (aiErr) {
        // 隔離任何 AI 例外，確保學生端永遠收到 success: true
      }

      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        updated_at: new Date().toISOString(),
        hasTeacherRevision: !!(saveResult && saveResult.hasTeacherRevision),
        teacherRevisedAt: (saveResult && saveResult.teacherRevisedAt) || 0,
        teacherRevisedFlags: (saveResult && saveResult.teacherRevisedFlags) || [false, false, false, false],
        paragraphs: (saveResult && saveResult.paragraphs) || postData.paragraphs || ["", "", "", ""]
      })).setMimeType(ContentService.MimeType.JSON);
    } else if (postData.action === "load") {
      var loadRes = loadUserData(sheet, userId);
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        data: loadRes
      })).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({ success: false, error: "未知的 action" }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

var TEACHER_CHECKBOX_HEADERS = [
  "☑️ 第一段(起)通過",
  "☑️ 第二段(承)通過",
  "☑️ 第三段(轉)通過",
  "☑️ 第四段(合)通過"
];

function ensureTeacherPassCheckboxColumn(sheet) {
  if (!sheet) return;
  try {
    var curHeaders = sheet.getRange(1, 13, 1, 4).getValues()[0];
    var needsHeaderUpdate = false;
    for (var h = 0; h < 4; h++) {
      if (String(curHeaders[h] || "").trim() !== TEACHER_CHECKBOX_HEADERS[h]) {
        needsHeaderUpdate = true;
        break;
      }
    }
    if (needsHeaderUpdate) {
      sheet.getRange(1, 13, 1, 4)
        .setValues([TEACHER_CHECKBOX_HEADERS])
        .setFontWeight("bold")
        .setBackground("#fef08a")
        .setFontColor("#854d0e")
        .setVerticalAlignment("middle")
        .setHorizontalAlignment("center")
        .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
      for (var c = 13; c <= 16; c++) {
        sheet.setColumnWidth(c, 105);
      }
    }
    var lastRow = sheet.getLastRow();
    if (lastRow >= 2) {
      var cbRange = sheet.getRange(2, 13, lastRow - 1, 4);
      if (typeof cbRange.insertCheckboxes === "function") {
        cbRange.insertCheckboxes();
      }
      cbRange.setHorizontalAlignment("center").setVerticalAlignment("middle");
    }
  } catch (e) {}
}

function setupAndFocusPassCheckboxColumn() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet(ss);
  ensureTeacherPassCheckboxColumn(sheet);
  SpreadsheetApp.flush();
  try {
    ss.setActiveSheet(sheet);
    var targetCell = sheet.getLastRow() >= 2 ? "M2:P2" : "M1:P1";
    sheet.setActiveSelection(targetCell);
    ss.toast("✅ 已跳至 M～P 欄「逐段勾選通過」，可針對起／承／轉／合個別打勾！", "🌊 海底作文試算表工具", 5);
  } catch (e) {}
}

function getOrCreateSheet(ss) {
  var sheet = ss.getSheetByName(MAIN_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(MAIN_SHEET_NAME);
    var headers = [
      "學生帳號 / 信箱",
      "學生代號",
      "最後更新時間",
      "難度層級",
      "第一段（起）",
      "第二段（承）",
      "第三段（轉）",
      "第四段（合）",
      "全文總字數",
      "教師過關進度",
      "教師評語紀錄",
      "完整狀態JSON",
      "☑️ 第一段(起)通過",
      "☑️ 第二段(承)通過",
      "☑️ 第三段(轉)通過",
      "☑️ 第四段(合)通過"
    ];
    sheet.appendRow(headers);
    applyMainSheetLayout(sheet);
  } else {
    ensureTeacherPassCheckboxColumn(sheet);
  }
  return sheet;
}

function formatTierLabel(tier) {
  if (tier === "beginner") return "初探者";
  if (tier === "master") return "大師級";
  return "挑戰者";
}

function applyMainSheetLayout(sheet) {
  var headerRange = sheet.getRange(1, 1, 1, 16);
  headerRange
    .setFontWeight("bold")
    .setBackground("#dcfce7")
    .setFontColor("#14532d")
    .setVerticalAlignment("middle")
    .setHorizontalAlignment("center")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  sheet.getRange(1, 13, 1, 4)
    .setBackground("#fef08a")
    .setFontColor("#854d0e");

  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(2);

  // 設定各欄最適閱覽寬度（E~H 四段落欄寬設為 360px 並自動折行，M~P 為逐段勾選通過）
  var widths = [200, 100, 145, 95, 360, 360, 360, 360, 85, 190, 260, 110, 105, 105, 105, 105];
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i]);
  }
}

function formatMainRowRange(sheet, rowIndex) {
  if (rowIndex < 2) return;
  var rowRange = sheet.getRange(rowIndex, 1, 1, 16);
  var bg = (rowIndex % 2 === 0) ? "#ffffff" : "#f8fafc";

  rowRange
    .setBackground(bg)
    .setVerticalAlignment("top")
    .setFontSize(10.5)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);

  // A~D：基本資料
  sheet.getRange(rowIndex, 1, 1, 4).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  sheet.getRange(rowIndex, 3).setNumberFormat("yyyy/mm/dd hh:mm");
  sheet.getRange(rowIndex, 4).setHorizontalAlignment("center");

  // E~H：四段作文內容（自動換行＋舒適閱讀行高）
  sheet.getRange(rowIndex, 5, 1, 4)
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP)
    .setHorizontalAlignment("left");

  // I：總字數置中
  sheet.getRange(rowIndex, 9).setHorizontalAlignment("center").setFontWeight("bold");

  // J~K：過關進度與教師評語（自動換行）
  sheet.getRange(rowIndex, 10, 1, 2).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  // L：完整狀態 JSON（截斷顯示＋淡灰小字，避免撐爆版面）
  sheet.getRange(rowIndex, 12)
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP)
    .setFontColor("#94a3b8")
    .setFontSize(9);

  // M~P：逐段教師勾選通過核取方塊
  var cbCell = sheet.getRange(rowIndex, 13, 1, 4);
  if (typeof cbCell.insertCheckboxes === "function") {
    cbCell.insertCheckboxes();
  }
  cbCell.setHorizontalAlignment("center").setVerticalAlignment("middle");

  sheet.autoResizeRows(rowIndex, 1);
}

function formatParagraphReadingText(p) {
  var labels = ["【第一段・起】", "【第二段・承】", "【第三段・轉】", "【第四段・合】"];
  var blocks = [];
  for (var i = 0; i < 4; i++) {
    var content = String((p && p[i]) || "").trim();
    blocks.push(labels[i] + "\n" + (content || "（尚未填寫）"));
  }
  return blocks.join("\n\n");
}

var PERSON_ROLE_LABELS = {
  family: "家人長輩",
  teacher: "校園師長",
  friend: "同學朋友",
  community: "校外社區人物",
  distant: "遠方／久別親友"
};

function parseStudentReviewMeta(jsonStr, totalChars) {
  var meta = {
    topicLabel: "尚未選題",
    roleLabel: "",
    offTopicNote: ""
  };
  if (!jsonStr) return meta;
  try {
    var parsed = JSON.parse(String(jsonStr));
    if (parsed && parsed.ooWord) {
      meta.topicLabel = "我最" + String(parsed.ooWord) + "的人";
    }
    if (parsed && parsed.personRole && PERSON_ROLE_LABELS[parsed.personRole]) {
      meta.roleLabel = PERSON_ROLE_LABELS[parsed.personRole];
    }
    if (parsed && Object.prototype.toString.call(parsed.offTopicWarnings) === "[object Array]") {
      var stageNames = ["第1段", "第2段", "第3段", "第4段"];
      var warnParts = [];
      for (var wIdx = 0; wIdx < parsed.offTopicWarnings.length; wIdx++) {
        var w = parsed.offTopicWarnings[wIdx];
        if (w && w.triggered) {
          var tag = w.confirmed ? "已自我確認" : "待確認";
          var reason = w.summary || (w.labels && w.labels.join("、")) || "疑似跑題";
          warnParts.push(stageNames[wIdx] + "(" + reason + "・" + tag + ")");
        }
      }
      if (warnParts.length > 0) {
        meta.offTopicNote = "⚠️ 跑題提醒紀錄：" + warnParts.join("；");
      } else if (Number(totalChars || 0) > 0) {
        meta.offTopicNote = "✅ 跑題檢核：全段扣題";
      }
    }
  } catch (err) {
    // 舊格式或非 JSON 忽略即可
  }
  return meta;
}

function extractDraftCommentFromAiText(aiText) {
  var raw = String(aiText || "").trim();
  if (!raw) return "";

  var markerRegex = /【\s*💬[^】]*】\s*\n?([\s\S]*?)(?=\n【|$)/;
  var m = raw.match(markerRegex);
  var picked = m && m[1] ? m[1].trim() : "";

  if (!picked) {
    var adviceMatch = raw.match(/・\s*處置建議：\s*([^\n]+)/);
    if (adviceMatch && adviceMatch[1]) {
      picked = adviceMatch[1].trim();
    }
  }

  if (!picked) {
    var lines = raw.split(/\r?\n/).map(function(l) { return l.trim(); }).filter(Boolean);
    picked = lines.length > 0 ? lines[lines.length - 1] : raw;
  }

  picked = picked.replace(/^「+/, "").replace(/」+$/, "").trim();
  return picked;
}

function buildCopyableAiAdviceForStudent(aiRec) {
  if (!aiRec) {
    return "（尚未產生 AI 初審建議，請先執行「🤖 AI 批次初審／補審」）";
  }
  var blocks = [];
  if (aiRec.fullReview) {
    var fullDraft = extractDraftCommentFromAiText(aiRec.fullReview);
    if (fullDraft) {
      blocks.push("【全篇總評建議】\n" + fullDraft);
    }
  }
  var segNames = ["第一段（起）", "第二段（承）", "第三段（轉）", "第四段（合）"];
  var paraReviews = Array.isArray(aiRec.paraReviews) ? aiRec.paraReviews : [];
  for (var i = 0; i < 4; i++) {
    if (paraReviews[i]) {
      var pDraft = extractDraftCommentFromAiText(paraReviews[i]);
      if (pDraft) {
        blocks.push("【" + segNames[i] + "】" + pDraft);
      }
    }
  }
  if (blocks.length === 0) {
    return "（尚未產生 AI 初審建議，請先執行「🤖 AI 批次初審／補審」）";
  }
  return blocks.join("\n\n");
}

function syncTeacherReviewSheet(ss, mainSheet) {
  var reviewSheet = ss.getSheetByName(REVIEW_SHEET_NAME);
  if (!reviewSheet) {
    reviewSheet = ss.insertSheet(REVIEW_SHEET_NAME);
  }

  var mainData = mainSheet.getDataRange().getValues();
  var aiCacheMap = loadAllAiCaches(ss);
  var headers = [
    "學生帳號 / 代號",
    "主題・對象 / 批閱狀態",
    "完整四段作文（教師直式批閱版）",
    "教師評語紀錄",
    "💬 AI 初審給學生建議（可直接複製）",
    "最後更新時間"
  ];

  var hRange = reviewSheet.getRange(1, 1, 1, headers.length);
  hRange.setValues([headers])
    .setFontWeight("bold")
    .setBackground("#dbeafe")
    .setFontColor("#1e3a8a")
    .setVerticalAlignment("middle")
    .setHorizontalAlignment("center");
  reviewSheet.getRange(1, 5)
    .setBackground("#ede9fe")
    .setFontColor("#4c1d95");

  reviewSheet.setFrozenRows(1);
  reviewSheet.setFrozenColumns(1);

  var colWidths = [180, 235, 620, 240, 340, 145];
  for (var c = 0; c < colWidths.length; c++) {
    reviewSheet.setColumnWidth(c + 1, colWidths[c]);
  }

  var prevLastRow = reviewSheet.getLastRow();
  if (mainData.length <= 1) {
    if (prevLastRow > 1) {
      reviewSheet.getRange(2, 1, prevLastRow - 1, headers.length).clearContent();
    }
    return;
  }

  var rowsOut = [];
  for (var i = 1; i < mainData.length; i++) {
    var r = mainData[i];
    if (!r[0]) continue;
    var cleanId = String(r[0] || "").trim().toLowerCase();
    var seatLabel = String(resolveStudentSeatLabel(ss, r[0], r[1]) || "");
    var userLabel = seatLabel + "\n(" + r[0] + ")";
    var meta = parseStudentReviewMeta(r[11], r[8]);
    var topicLine = "主題：" + meta.topicLabel + (meta.roleLabel ? "（" + meta.roleLabel + "）" : "");
    var statusLines = [
      topicLine,
      "層級：" + (r[3] || "挑戰者") + "｜總字數：" + (r[8] || 0) + " 字",
      (r[9] || "")
    ];
    if (meta.offTopicNote) {
      statusLines.push(meta.offTopicNote);
    }
    var statusLabel = statusLines.join("\n");
    var essayText = formatParagraphReadingText([r[4], r[5], r[6], r[7]]);
    var aiEntry = aiCacheMap[cleanId];
    var copyableAdvice = buildCopyableAiAdviceForStudent(aiEntry ? aiEntry.record : null);
    var sortKey = (seatLabel.match(/\((\d+)\)/) || ["", "99999"])[1];
    rowsOut.push({ sortKey: sortKey, vals: [userLabel, statusLabel, essayText, r[10] || "", copyableAdvice, r[2] || ""] });
  }

  rowsOut.sort(function(a, b) {
    return a.sortKey.localeCompare(b.sortKey);
  });
  var sortedVals = rowsOut.map(function(item) { return item.vals; });

  if (sortedVals.length > 0) {
    var bodyRange = reviewSheet.getRange(2, 1, sortedVals.length, 6);
    bodyRange.setValues(sortedVals);

    var bgMatrix = [];
    for (var j = 0; j < sortedVals.length; j++) {
      var bg = (j % 2 === 0) ? "#ffffff" : "#f8fafc";
      bgMatrix.push([bg, bg, bg, bg, "#faf5ff", bg]);
    }

    bodyRange
      .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP)
      .setVerticalAlignment("top")
      .setFontSize(11)
      .setFontWeight("normal")
      .setBackgrounds(bgMatrix)
      .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);

    reviewSheet.getRange(2, 2, sortedVals.length, 1).setHorizontalAlignment("left");
    reviewSheet.getRange(2, 6, sortedVals.length, 1).setNumberFormat("yyyy/mm/dd hh:mm");
    reviewSheet.autoResizeRows(2, sortedVals.length);
  }

  var newLastRow = 1 + sortedVals.length;
  if (prevLastRow > newLastRow) {
    reviewSheet.getRange(newLastRow + 1, 1, prevLastRow - newLastRow, 6).clearContent().clearFormat();
  }
}

/**
 * 教師可於試算表選單「🌊 海底作文試算表工具」➔「✨ 一鍵整理所有排版與批閱分頁」手動執行，
 * 使用批次 Range 操作一次套用所有格式與列高，避免畫面跳動閃爍。
 */
function formatAllRowsForGrading() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet(ss);
  applyMainSheetLayout(sheet);

  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var rowCount = lastRow - 1;
    var idAndName = sheet.getRange(2, 1, rowCount, 2).getValues();
    var updatedNames = [];
    var bgMatrix = [];

    for (var i = 0; i < rowCount; i++) {
      var uid = idAndName[i][0];
      var curLabel = idAndName[i][1];
      var nextLabel = uid ? resolveStudentSeatLabel(ss, uid, curLabel) : curLabel;
      updatedNames.push([nextLabel]);

      var bg = (i % 2 === 0) ? "#ffffff" : "#f8fafc";
      bgMatrix.push([bg, bg, bg, bg, bg, bg, bg, bg, bg, bg, bg, bg, bg, bg, bg, bg]);
    }

    sheet.getRange(2, 2, rowCount, 1).setValues(updatedNames);

    var allBody = sheet.getRange(2, 1, rowCount, 16);
    allBody
      .setBackgrounds(bgMatrix)
      .setVerticalAlignment("top")
      .setFontSize(10.5)
      .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);

    sheet.getRange(2, 1, rowCount, 4).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    sheet.getRange(2, 3, rowCount, 1).setNumberFormat("yyyy/mm/dd hh:mm");
    sheet.getRange(2, 4, rowCount, 1).setHorizontalAlignment("center");
    sheet.getRange(2, 5, rowCount, 4)
      .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP)
      .setHorizontalAlignment("left");
    sheet.getRange(2, 9, rowCount, 1)
      .setHorizontalAlignment("center")
      .setFontWeight("bold");
    sheet.getRange(2, 10, rowCount, 2).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    sheet.getRange(2, 12, rowCount, 1)
      .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP)
      .setFontColor("#94a3b8")
      .setFontSize(9);

    var cbAll = sheet.getRange(2, 13, rowCount, 4);
    if (typeof cbAll.insertCheckboxes === "function") {
      cbAll.insertCheckboxes();
    }
    cbAll.setHorizontalAlignment("center").setVerticalAlignment("middle");

    sheet.autoResizeRows(2, rowCount);
  }

  syncTeacherReviewSheet(ss, sheet);
  SpreadsheetApp.flush();
  try {
    ss.toast("✅ 已完成排版與「教師批閱閱讀版」更新！", "🌊 海底作文試算表工具", 4);
  } catch (e) {}
}

/**
 * 檢查全班 28 位學生是否皆已在試算表留下登入／同步紀錄，
 * 更新「全班登入狀態檢核」分頁並彈出摘要提示。
 */
function checkClassLoginStatus() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var mainSheet = getOrCreateSheet(ss);
  var data = mainSheet.getDataRange().getValues();

  // 收集全班 28 位標準座號標籤並依代碼排序
  var seatSet = {};
  for (var key in ACCOUNT_SEAT_MAP) {
    if (Object.prototype.hasOwnProperty.call(ACCOUNT_SEAT_MAP, key)) {
      seatSet[ACCOUNT_SEAT_MAP[key]] = true;
    }
  }
  var allSeats = Object.keys(seatSet).sort();

  // 統計試算表內已出現的座號紀錄
  var loggedMap = {};
  for (var i = 1; i < data.length; i++) {
    var uid = String(data[i][0] || "").trim();
    if (!uid) continue;
    var resolved = resolveStudentSeatLabel(ss, uid, data[i][1]);
    loggedMap[resolved] = {
      userId: uid,
      updatedAt: data[i][2] ? String(data[i][2]) : ""
    };
  }

  var loggedInSeats = [];
  var missingSeats = [];
  var reportRows = [["班級座號", "登入狀態", "最後同步時間", "登入帳號"]];

  for (var j = 0; j < allSeats.length; j++) {
    var seatLabel = allSeats[j];
    var rec = loggedMap[seatLabel];
    if (rec) {
      loggedInSeats.push(seatLabel);
      reportRows.push([seatLabel, "✅ 已登入", rec.updatedAt, rec.userId]);
    } else {
      missingSeats.push(seatLabel);
      reportRows.push([seatLabel, "⬜ 尚未登入", "", ""]);
    }
  }

  var statusSheetName = "全班登入狀態檢核";
  var statusSheet = ss.getSheetByName(statusSheetName);
  if (!statusSheet) {
    statusSheet = ss.insertSheet(statusSheetName);
  }
  statusSheet.clear();
  statusSheet.getRange(1, 1, reportRows.length, 4).setValues(reportRows);
  statusSheet.getRange(1, 1, 1, 4)
    .setFontWeight("bold")
    .setBackground("#e8f0fe")
    .setHorizontalAlignment("center");
  statusSheet.setFrozenRows(1);
  statusSheet.setColumnWidth(1, 190);
  statusSheet.setColumnWidth(2, 120);
  statusSheet.setColumnWidth(3, 180);
  statusSheet.setColumnWidth(4, 240);

  // 高亮尚未登入列
  for (var r = 2; r <= reportRows.length; r++) {
    var statusCell = statusSheet.getRange(r, 2);
    if (statusCell.getValue() === "⬜ 尚未登入") {
      statusSheet.getRange(r, 1, 1, 4).setBackground("#fff3cd");
    } else {
      statusSheet.getRange(r, 1, 1, 4).setBackground("#ffffff");
    }
  }

  var summary = "全班共 " + allSeats.length + " 人：\n" +
    "✅ 已登入：" + loggedInSeats.length + " 人\n" +
    "⬜ 尚未登入：" + missingSeats.length + " 人";
  if (missingSeats.length > 0) {
    summary += "\n\n尚未登入名單：\n" + missingSeats.join("\n");
  } else {
    summary += "\n\n🎉 全班 28 位同學皆已登入！";
  }

  try {
    SpreadsheetApp.getUi().alert("📋 全班登入狀態檢查", summary, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    // 非 UI 環境執行時忽略彈窗
  }
  return summary;
}

function normalizeParagraphForCompare(text) {
  return String(text != null ? text : "").replace(/\r\n/g, "\n");
}

function detectSheetParagraphEdits(sheetRow, parsed) {
  var obj = (parsed && typeof parsed === "object") ? parsed : {};
  var jsonParagraphs = Array.isArray(obj.paragraphs) ? obj.paragraphs : ["", "", "", ""];
  var existingFlags = Array.isArray(obj.teacherRevisedFlags)
    ? [!!obj.teacherRevisedFlags[0], !!obj.teacherRevisedFlags[1], !!obj.teacherRevisedFlags[2], !!obj.teacherRevisedFlags[3]]
    : [false, false, false, false];

  var mergedParagraphs = ["", "", "", ""];
  var mergedFlags = existingFlags.slice();
  var anyChanged = false;

  for (var idx = 0; idx < 4; idx++) {
    var sheetVal = normalizeParagraphForCompare(sheetRow ? sheetRow[4 + idx] : "");
    var jsonVal = normalizeParagraphForCompare(jsonParagraphs[idx]);
    if (sheetRow && sheetVal !== jsonVal) {
      mergedParagraphs[idx] = sheetVal;
      mergedFlags[idx] = true;
      anyChanged = true;
    } else {
      mergedParagraphs[idx] = jsonVal;
    }
  }

  var baseRevAt = Number(obj.teacherRevisedAt || 0);
  var effectiveRevAt = anyChanged ? Math.max(baseRevAt + 1, Date.now()) : baseRevAt;

  return {
    changed: anyChanged,
    paragraphs: mergedParagraphs,
    teacherRevisedAt: effectiveRevAt,
    teacherRevisedFlags: mergedFlags
  };
}

function syncRowTeacherParagraphEdits(sheet, rowIndex) {
  if (!sheet || rowIndex < 2) return false;
  var rowVals = sheet.getRange(rowIndex, 1, 1, 12).getValues()[0];
  var userId = String(rowVals[0] || "").trim();
  if (!userId) return false;

  var parsed = {};
  var rawJson = rowVals[11];
  if (rawJson) {
    try {
      parsed = JSON.parse(rawJson);
    } catch (e) {
      parsed = {};
    }
  }

  var detected = detectSheetParagraphEdits(rowVals, parsed);
  if (!detected.changed) return false;

  parsed.paragraphs = detected.paragraphs;
  parsed.teacherRevisedAt = detected.teacherRevisedAt;
  parsed.teacherRevisedFlags = detected.teacherRevisedFlags;

  var totalChars = detected.paragraphs.join("").replace(/[\s\r\n]/g, "").length;
  sheet.getRange(rowIndex, 3).setValue(new Date());
  sheet.getRange(rowIndex, 9).setValue(totalChars);
  sheet.getRange(rowIndex, 12).setValue(JSON.stringify(parsed));
  return true;
}

function onEdit(e) {
  try {
    if (!e || !e.range) return;
    var sheet = e.range.getSheet();
    if (!sheet || sheet.getName() !== MAIN_SHEET_NAME) return;

    var startRow = e.range.getRow();
    var numRows = e.range.getNumRows();
    var startCol = e.range.getColumn();
    var endCol = startCol + e.range.getNumColumns() - 1;

    // 僅偵測「第一段（起）」(E=5) 到「第四段（合）」(H=8)
    if (endCol < 5 || startCol > 8) return;
    var lastRow = startRow + numRows - 1;
    if (lastRow < 2) return;

    var fromRow = Math.max(2, startRow);
    for (var r = fromRow; r <= lastRow; r++) {
      syncRowTeacherParagraphEdits(sheet, r);
    }
  } catch (err) {
    // 靜默保護，避免影響教師在試算表輸入
  }
}

function syncAllTeacherEditsToState() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getOrCreateSheet(ss);
  var lastRow = sheet.getLastRow();
  var updatedCount = 0;

  for (var r = 2; r <= lastRow; r++) {
    if (syncRowTeacherParagraphEdits(sheet, r)) {
      updatedCount++;
    }
  }

  try {
    var msg = updatedCount > 0
      ? "已偵測並同步 " + updatedCount + " 位學生的段落修訂至雲端同步狀態！學生重新整理或切換至最終批改頁面即可看到老師修改後的內容。"
      : "目前沒有偵測到新的試算表段落修訂（E～H 欄與雲端 JSON 已是最新一致狀態）。";
    SpreadsheetApp.getUi().alert("✏️ 同步教師修訂結果", msg, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    // 非 UI 環境執行時忽略
  }
  return updatedCount;
}

function loadUserData(sheet, userId) {
  var data = sheet.getDataRange().getValues();
  var cleanId = String(userId).trim().toLowerCase();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim().toLowerCase() === cleanId) {
      var jsonStr = data[i][11];
      try {
        var parsed = JSON.parse(jsonStr);
        var detected = detectSheetParagraphEdits(data[i], parsed);
        parsed.paragraphs = detected.paragraphs;
        parsed.teacherRevisedAt = detected.teacherRevisedAt;
        parsed.teacherRevisedFlags = detected.teacherRevisedFlags;
        return {
          found: true,
          state: parsed,
          lastUpdated: data[i][2],
          teacherRevisedAt: detected.teacherRevisedAt,
          teacherRevisedFlags: detected.teacherRevisedFlags
        };
      } catch (err) {
        return { found: true, raw: jsonStr, lastUpdated: data[i][2] };
      }
    }
  }
  return { found: false };
}

function saveUserData(sheet, userId, payload) {
  var data = sheet.getDataRange().getValues();
  var cleanId = String(userId).trim().toLowerCase();
  var rowIndex = -1;

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim().toLowerCase() === cleanId) {
      rowIndex = i + 1; // 1-based index
      break;
    }
  }

  var hasTeacherRevision = false;
  var effectiveRevAt = Number(payload.teacherRevisedAt || 0);
  var effectiveFlags = Array.isArray(payload.teacherRevisedFlags)
    ? [!!payload.teacherRevisedFlags[0], !!payload.teacherRevisedFlags[1], !!payload.teacherRevisedFlags[2], !!payload.teacherRevisedFlags[3]]
    : [false, false, false, false];

  if (rowIndex > 0) {
    var existingRow = data[rowIndex - 1];
    var existingParsed = {};
    if (existingRow[11]) {
      try {
        existingParsed = JSON.parse(existingRow[11]);
      } catch (parseErr) {
        existingParsed = {};
      }
    }
    var detected = detectSheetParagraphEdits(existingRow, existingParsed);
    var studentAckAt = Number(payload.teacherRevisedAckAt || 0);
    if (detected.teacherRevisedAt > studentAckAt) {
      hasTeacherRevision = true;
      effectiveRevAt = detected.teacherRevisedAt;
      effectiveFlags = detected.teacherRevisedFlags;
      payload.paragraphs = detected.paragraphs.slice();
      payload.teacherRevisedAt = effectiveRevAt;
      payload.teacherRevisedFlags = effectiveFlags.slice();
    } else {
      effectiveRevAt = Math.max(effectiveRevAt, Number(existingParsed.teacherRevisedAt || 0));
      payload.teacherRevisedAt = effectiveRevAt;
      if (!Array.isArray(payload.teacherRevisedFlags) && Array.isArray(existingParsed.teacherRevisedFlags)) {
        effectiveFlags = existingParsed.teacherRevisedFlags.slice();
        payload.teacherRevisedFlags = effectiveFlags;
      }
    }
  }

  var p = payload.paragraphs || ["", "", "", ""];
  var totalChars = p.join("").replace(/[\s\r\n]/g, "").length;
  
  var approvals = (payload.teacherApprovals || []).map(function(appr, idx) {
    var names = ["起", "承", "轉", "合"];
    return names[idx] + ": " + (appr ? "✅過關" : "⏳未過");
  }).join(" | ");

  var comments = (payload.teacherComments || []).filter(function(c) { return !!c; }).join(" ； ");

  var ss = sheet.getParent();
  var resolvedSeatLabel = resolveStudentSeatLabel(ss, userId, payload.user_name);

  var rowData = [
    userId,
    resolvedSeatLabel,
    new Date(),
    formatTierLabel(payload.tier || "intermediate"),
    p[0] || "",
    p[1] || "",
    p[2] || "",
    p[3] || "",
    totalChars,
    approvals,
    comments,
    JSON.stringify(payload)
  ];

  var targetRow = rowIndex;
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
  } else {
    sheet.appendRow(rowData);
    targetRow = sheet.getLastRow();
    // 僅在新增學生列時套用該列基礎格式，避免學生自動存檔期間整表重繪跳動
    formatMainRowRange(sheet, targetRow);
  }

  return {
    hasTeacherRevision: hasTeacherRevision,
    teacherRevisedAt: effectiveRevAt,
    teacherRevisedFlags: effectiveFlags,
    paragraphs: p.slice()
  };
}

// ==============================================================================
// 🤖 教師專用 AI 初審副駕駛（Gemini API 後端安全代理 ＋ Hash 快取 ＋ 分批續跑 ＋ 獨立批閱工作台）
// ※ 對學生端完全不可見、絕不將 API Key 寫入程式碼、絕不傳送學生真實姓名或信箱給 Gemini
// ==============================================================================

function getGeminiApiKey() {
  try {
    var props = PropertiesService.getScriptProperties();
    return String(props.getProperty(PROP_GEMINI_API_KEY) || "").trim();
  } catch (e) {
    return "";
  }
}

function getGeminiModel() {
  try {
    var props = PropertiesService.getScriptProperties();
    var m = String(props.getProperty(PROP_GEMINI_MODEL) || "").trim();
    return m || DEFAULT_GEMINI_MODEL;
  } catch (e) {
    return DEFAULT_GEMINI_MODEL;
  }
}

function configureGeminiApiKey() {
  var ui = SpreadsheetApp.getUi();
  var current = getGeminiApiKey();
  var hint = current
    ? "（目前已有設定金鑰，尾碼：..." + current.slice(-4) + "；輸入新金鑰將覆蓋，輸入 CLEAR 可清除）"
    : "（尚未設定；可至 Google AI Studio 取得 Gemini API Key）";
  var res = ui.prompt(
    "🔑 安全設定 Gemini API Key",
    "請貼上您的 Gemini API Key，將安全存入 Apps Script 專屬屬性（Script Properties），絕不會出現在公開程式碼中。\n" + hint,
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() !== ui.Button.OK) return;
  var val = String(res.getResponseText() || "").trim();
  var props = PropertiesService.getScriptProperties();
  if (!val || val.toUpperCase() === "CLEAR") {
    props.deleteProperty(PROP_GEMINI_API_KEY);
    ui.alert("🔑 已清除 Gemini API Key", "已停用自動 AI 初審功能。", ui.ButtonSet.OK);
    return;
  }
  props.setProperty(PROP_GEMINI_API_KEY, val);
  ui.alert(
    "✅ Gemini API Key 儲存成功",
    "金鑰已安全寫入 Script Properties（尾碼：..." + val.slice(-4) + "）。\n目前模型：" + getGeminiModel() + "\n\n建議點選「🧪 測試 Gemini API 連線」確認運作正常！",
    ui.ButtonSet.OK
  );
}

function configureGeminiModel() {
  var ui = SpreadsheetApp.getUi();
  var cur = getGeminiModel();
  var res = ui.prompt(
    "⚙️ 設定 Gemini 模型名稱",
    "請輸入模型名稱（目前為：" + cur + "）\n\n" +
    "【Gemini 4 系列】（自動套用低思考深度 thinkingLevel=low 與防截斷配額）：\n" +
    "• gemini-4-hydrogen（快速、適合日常逐段初審）\n" +
    "• gemini-4-argon（高效推理、成本親民）\n" +
    "• gemini-4-neon / gemini-4-carbon（深度批閱與進階推理）\n\n" +
    "【Gemini 3 / 2.5 系列】：\n" +
    "• gemini-3.5-flash / gemini-3.8-flash / gemini-2.5-flash\n\n" +
    "※ 不確定自己帳號支援哪些名稱，可先點選單「📋 查詢本金鑰可用模型清單」。",
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() !== ui.Button.OK) return;
  var val = String(res.getResponseText() || "").trim().replace(/^models\//i, "");
  if (!val) return;
  PropertiesService.getScriptProperties().setProperty(PROP_GEMINI_MODEL, val);
  ui.alert("✅ 已切換 Gemini 模型", "目前模型已更新為：" + val + "\n建議點選「🧪 測試 Gemini API 連線」確認正常回應！", ui.ButtonSet.OK);
}

function listAvailableGeminiModels() {
  var ui = SpreadsheetApp.getUi();
  var key = getGeminiApiKey();
  if (!key) {
    ui.alert("⚠️ 尚未設定 Gemini API Key", "請先點選「🔑 設定 Gemini API Key」輸入您的金鑰。", ui.ButtonSet.OK);
    return;
  }
  try {
    var resp = UrlFetchApp.fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", {
      method: "get",
      headers: { "x-goog-api-key": key },
      muteHttpExceptions: true
    });
    var code = resp.getResponseCode();
    if (code < 200 || code >= 300) {
      ui.alert("❌ 查詢模型失敗", "HTTP " + code + "：" + String(resp.getContentText() || "").slice(0, 200), ui.ButtonSet.OK);
      return;
    }
    var data = JSON.parse(resp.getContentText());
    var models = (data && data.models) || [];
    var usable = [];
    for (var i = 0; i < models.length; i++) {
      var m = models[i];
      var methods = m.supportedGenerationMethods || [];
      if (methods.indexOf("generateContent") >= 0 && m.name) {
        var shortId = String(m.name).replace(/^models\//i, "");
        if (/^gemini-/i.test(shortId)) usable.push(shortId);
      }
    }
    usable.sort().reverse();
    ui.alert(
      "📋 目前金鑰可用的 Gemini 模型（共 " + usable.length + " 個）",
      "目前使用中：" + getGeminiModel() + "\n\n可直接複製下列任一 ID 填入「⚙️ 設定 Gemini 模型」：\n" + usable.slice(0, 25).join("\n"),
      ui.ButtonSet.OK
    );
  } catch (err) {
    ui.alert("❌ 查詢模型發生例外", err.toString(), ui.ButtonSet.OK);
  }
}

function testGeminiConnection() {
  var ui = SpreadsheetApp.getUi();
  var key = getGeminiApiKey();
  if (!key) {
    ui.alert("⚠️ 尚未設定 Gemini API Key", "請先點選「🔑 設定 Gemini API Key」輸入您的金鑰。", ui.ButtonSet.OK);
    return;
  }
  var res = callGeminiApi("請用繁體中文回覆一句不超過 15 字的測試成功招呼語，確認你是國小四年級作文批閱小幫手。", {
    maxOutputTokens: 120,
    temperature: 0.2
  });
  if (res.ok) {
    ui.alert("✅ Gemini API 連線成功！", "使用模型：" + getGeminiModel() + "\n\nAI 回覆：\n" + res.text, ui.ButtonSet.OK);
  } else {
    ui.alert("❌ Gemini API 連線失敗", "使用模型：" + getGeminiModel() + "\n錯誤代碼：" + (res.status || "未知") + "\n說明：" + res.error, ui.ButtonSet.OK);
  }
}

function computeTextHash(rawText) {
  var clean = String(rawText || "").replace(/\s+/g, "").trim();
  if (!clean) return "";
  var h1 = 0x811c9dc5;
  var h2 = 5381;
  for (var i = 0; i < clean.length; i++) {
    var ch = clean.charCodeAt(i);
    h1 ^= ch;
    h1 = (h1 + ((h1 << 1) + (h1 << 4) + (h1 << 7) + (h1 << 8) + (h1 << 24))) >>> 0;
    h2 = (((h2 << 5) + h2) ^ ch) >>> 0;
  }
  return "h_" + clean.length + "_" + h1.toString(16) + "_" + h2.toString(16);
}

function isParagraphReadyForAi(text) {
  var s = String(text || "").trim();
  if (!s) return false;
  if (s.indexOf("【______】") >= 0) return false;
  var compactLen = s.replace(/\s+/g, "").length;
  return compactLen >= AI_MIN_PARAGRAPH_CHARS;
}

function countChineseChars(text) {
  var m = String(text || "").match(/[\u4e00-\u9fff]/g);
  return m ? m.length : 0;
}

function analyzeWordLimitStatus(paragraphs) {
  var p = paragraphs || ["", "", "", ""];
  var paraZh = [];
  var totalZh = 0;
  var overParaDetails = [];
  var stageNames = ["第1段", "第2段", "第3段", "第4段"];
  for (var i = 0; i < 4; i++) {
    var cnt = countChineseChars(p[i]);
    paraZh.push(cnt);
    totalZh += cnt;
    if (cnt > AI_MAX_PARAGRAPH_ZH) {
      overParaDetails.push(stageNames[i] + " " + cnt + "/" + AI_MAX_PARAGRAPH_ZH + "字(超" + (cnt - AI_MAX_PARAGRAPH_ZH) + ")");
    }
  }
  var totalOver = totalZh > AI_MAX_TOTAL_ZH;
  if (totalOver) {
    overParaDetails.push("全篇總計 " + totalZh + "/" + AI_MAX_TOTAL_ZH + "字(超" + (totalZh - AI_MAX_TOTAL_ZH) + ")");
  }
  return {
    paraZh: paraZh,
    totalZh: totalZh,
    totalOver: totalOver,
    overParaDetails: overParaDetails,
    hasOverLimit: overParaDetails.length > 0,
    summaryText: overParaDetails.join("、")
  };
}

function buildOverLimitParaRejection(paraIdx, zhCount) {
  var stageNames = ["第一段（起）", "第二段（承）", "第三段（轉）", "第四段（合）"];
  var overBy = zhCount - AI_MAX_PARAGRAPH_ZH;
  return [
    "【建議結論】🔴 建議退回（字數超過限制）",
    "【系統檢核通知老師】",
    "・字數超標：" + (stageNames[paraIdx] || ("第" + (paraIdx + 1) + "段")) + "純中文字數達 " + zhCount + " 字，超過單段 " + AI_MAX_PARAGRAPH_ZH + " 字上限（超出 " + overBy + " 字）。",
    "・處置建議：已跳過 AI 批閱以節省額度，請老師直接退回請學生精簡至 " + AI_MAX_PARAGRAPH_ZH + " 字以內後再重審。",
    "【💬 給學生叮嚀草稿（老師可複製修改）】",
    "「這一段寫了 " + zhCount + " 個中文字，超過每段最多 " + AI_MAX_PARAGRAPH_ZH + " 字的規定囉！請刪掉重複或囉唆的詞句，留下最精采的畫面再重新送出。」"
  ].join("\n");
}

function buildOverLimitFullRejection(limitStatus) {
  return [
    "【全文總評結論】🔴 建議直接退回修改（字數超過限制）",
    "【字數超限檢核通知老師】",
    "・目前四段純中文字數合計：" + limitStatus.totalZh + " 字（總長上限 " + AI_MAX_TOTAL_ZH + " 字；單段上限 " + AI_MAX_PARAGRAPH_ZH + " 字）。",
    "・超標明細：" + limitStatus.summaryText + "。",
    "・處置建議：請老師直接退回超標段落，待學生精簡符合字數規範後系統將自動補審。",
    "【💬 給學生總評草稿（老師可複製修改）】",
    "「整篇文章字數超過限制囉（" + limitStatus.summaryText + "）！請先回到超字的段落精簡句子，符合每段不超過 " + AI_MAX_PARAGRAPH_ZH + " 字、全篇不超過 " + AI_MAX_TOTAL_ZH + " 字，老師就能幫你繼續批改！」"
  ].join("\n");
}

function createEmptyAiCacheRecord() {
  return {
    paraHashes: ["", "", "", ""],
    paraReviews: ["", "", "", ""],
    paraTimes: [0, 0, 0, 0],
    paraPending: [false, false, false, false],
    fullHash: "",
    fullReview: "",
    fullTime: 0,
    fullPending: false,
    lastError: ""
  };
}

function normalizeAiCacheRecord(raw) {
  var base = createEmptyAiCacheRecord();
  if (!raw || typeof raw !== "object") return base;
  for (var i = 0; i < 4; i++) {
    if (raw.paraHashes && raw.paraHashes[i]) base.paraHashes[i] = String(raw.paraHashes[i]);
    if (raw.paraReviews && raw.paraReviews[i]) base.paraReviews[i] = String(raw.paraReviews[i]);
    if (raw.paraTimes && raw.paraTimes[i]) base.paraTimes[i] = Number(raw.paraTimes[i]) || 0;
    if (raw.paraPending && raw.paraPending[i]) base.paraPending[i] = !!raw.paraPending[i];
  }
  if (raw.fullHash) base.fullHash = String(raw.fullHash);
  if (raw.fullReview) base.fullReview = String(raw.fullReview);
  if (raw.fullTime) base.fullTime = Number(raw.fullTime) || 0;
  if (raw.fullPending) base.fullPending = !!raw.fullPending;
  if (raw.lastError) base.lastError = String(raw.lastError);
  return base;
}

function getOrCreateAiCacheSheet(ss) {
  var sheet = ss.getSheetByName(AI_CACHE_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(AI_CACHE_SHEET_NAME);
    sheet.appendRow(["user_id", "最後更新時間", "AI初審快取JSON"]);
    try {
      sheet.hideSheet();
    } catch (e) {}
  }
  return sheet;
}

function loadAiCacheForUser(ss, userId) {
  var cacheSheet = getOrCreateAiCacheSheet(ss);
  var data = cacheSheet.getDataRange().getValues();
  var cleanId = String(userId || "").trim().toLowerCase();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0] || "").trim().toLowerCase() === cleanId) {
      try {
        return { rowIndex: i + 1, record: normalizeAiCacheRecord(JSON.parse(String(data[i][2] || "{}"))) };
      } catch (e) {
        return { rowIndex: i + 1, record: createEmptyAiCacheRecord() };
      }
    }
  }
  return { rowIndex: -1, record: createEmptyAiCacheRecord() };
}

function loadAllAiCaches(ss) {
  var cacheSheet = getOrCreateAiCacheSheet(ss);
  var data = cacheSheet.getDataRange().getValues();
  var map = {};
  for (var i = 1; i < data.length; i++) {
    var uid = String(data[i][0] || "").trim().toLowerCase();
    if (!uid) continue;
    try {
      map[uid] = { rowIndex: i + 1, record: normalizeAiCacheRecord(JSON.parse(String(data[i][2] || "{}"))) };
    } catch (e) {
      map[uid] = { rowIndex: i + 1, record: createEmptyAiCacheRecord() };
    }
  }
  return map;
}

function saveAiCacheForUser(ss, userId, rowIndex, record) {
  var cacheSheet = getOrCreateAiCacheSheet(ss);
  var rowVals = [String(userId || "").trim(), new Date(), JSON.stringify(record)];
  if (rowIndex > 1) {
    cacheSheet.getRange(rowIndex, 1, 1, 3).setValues([rowVals]);
    return rowIndex;
  }
  var existing = loadAiCacheForUser(ss, userId);
  if (existing.rowIndex > 1) {
    cacheSheet.getRange(existing.rowIndex, 1, 1, 3).setValues([rowVals]);
    return existing.rowIndex;
  }
  cacheSheet.appendRow(rowVals);
  return cacheSheet.getLastRow();
}

function buildParagraphReviewPrompt(meta, paraIdx, paragraphText) {
  var stageGuides = [
    "第一段（起・對象與相遇）：應自然介紹主角是誰、相處場域、代表物品與開頭譬喻／情感定調。",
    "第二段（承・外貌與優點）：應聚焦描寫主角的外貌五官、神態表情、動作習慣與個性優點（注意：本段重點為外貌與特質描寫，請勿苛求重複題目情感詞）。",
    "第三段（轉・具體難忘事件）：應寫出單一具體事件經過、生動動作神態與人物對話引號（「……」），並呈現情感轉折。",
    "第四段（合・影響與結尾）：應呼應題目《" + meta.topicLabel + "》，寫出對方帶給自己的成長改變或未來期許，自然收尾。"
  ];
  var lines = [
    "你是一位臺灣國小四年級資深國語科教師，正在協助班導師進行作文「初審」。",
    "※ 本回覆僅供教師在後台批閱參考，不會直接顯示給學生。",
    "※ 請使用繁體中文（臺灣用語與教育部標準字體，如「汙染」而非「污染」），語氣簡明精準。",
    "※ 嚴禁替學生代寫整段範例作文。",
    "",
    "【題目與對象設定】",
    "- 作文題目：《" + (meta.topicLabel || "我最○○的人") + "》",
    "- 對象身分場域：" + (meta.roleLabel || "未指定"),
    "- 本段任務：" + (stageGuides[paraIdx] || stageGuides[0]),
    meta.offTopicNote ? ("- 系統規則檢核註記：" + meta.offTopicNote) : "",
    "",
    "【學生本段作品】",
    String(paragraphText || "").trim(),
    "",
    "請嚴格依以下精簡格式回覆（總字數控制在 180～260 字內，方便教師在試算表儲存格快速閱讀）：",
    "【建議結論】✅ 建議過關 ／ 🟡 建議微調 ／ 🔴 建議退回（三選一，並加註建議等第：甲上／甲／甲下／乙上）",
    "【教師診斷】",
    "・扣題與段落任務：（一句話精準評析）",
    "・修辭與具體細節：（指出亮點或空泛敷衍處）",
    "・錯別字／標點／語病：（列出具體字句修正；若無寫「無明顯錯漏」）",
    "【💬 給學生叮嚀草稿（老師可複製修改）】",
    "「（1～2 句適合四年級的溫柔鼓勵＋1 個具體提問引導修改，絕不幫寫整句）」"
  ];
  return lines.filter(function(l) { return l !== null && l !== undefined; }).join("\n");
}

function buildFullEssayReviewPrompt(meta, paragraphs) {
  var labels = ["【第一段・起】", "【第二段・承】", "【第三段・轉】", "【第四段・合】"];
  var essayBlocks = [];
  for (var i = 0; i < 4; i++) {
    essayBlocks.push(labels[i] + "\n" + String((paragraphs && paragraphs[i]) || "").trim());
  }
  var lines = [
    "你是一位臺灣國小四年級資深國語科教師，正在進行全篇四段記敘文的「AI 全文總檢」，提供教師終審定等第參考。",
    "※ 本回覆僅供教師閱讀；使用繁體中文（臺灣用語與標準字體），嚴禁代寫全文。",
    "",
    "【題目與對象設定】",
    "- 作文題目：《" + (meta.topicLabel || "我最○○的人") + "》",
    "- 對象身分場域：" + (meta.roleLabel || "未指定"),
    meta.offTopicNote ? ("- 系統規則檢核註記：" + meta.offTopicNote) : "",
    "",
    "【學生完整四段作文】",
    essayBlocks.join("\n\n"),
    "",
    "請嚴格依以下精簡格式回覆（總字數控制在 220～300 字內）：",
    "【全文總評結論】✅ 建議終審通過 ／ 🟡 建議小修後通過 ／ 🔴 建議面談指導（加註建議總等第：甲上／甲／甲下／乙上）",
    "【起承轉合連貫檢核】",
    "・前後呼應與一致度：（檢查主角、場域、物品、優點與事件是否前後呼應或矛盾）",
    "・全篇最大亮點：（指出最動人的一處描寫）",
    "・教師面談最關鍵 1 點：（若只能點撥一處，建議老師提醒什麼）",
    "【💬 給學生總評草稿（老師可複製修改）】",
    "「（2 句溫暖鼓勵＋下一次寫作可更精進的方向）」"
  ];
  return lines.join("\n");
}

function sendGeminiRequest(key, model, promptText, opts) {
  var cleanModel = String(model || DEFAULT_GEMINI_MODEL).replace(/^models\//i, "");
  var endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(cleanModel) + ":generateContent";
  var isGemini4 = /^gemini-4/i.test(cleanModel);
  var baseMaxTokens = (opts && opts.maxOutputTokens) ? opts.maxOutputTokens : 650;
  // Gemini 4 強制啟用內建推理，thinking tokens 會計入輸出預算，故自動調配 thinkingLevel=low 並放大配額避免正文被截斷
  var genConfig = {
    temperature: (opts && opts.temperature !== undefined) ? opts.temperature : 0.35,
    maxOutputTokens: isGemini4 ? Math.max(baseMaxTokens, 2048) : Math.max(baseMaxTokens, 1024)
  };
  if (isGemini4) {
    genConfig.thinkingConfig = {
      thinkingLevel: (opts && opts.thinkingLevel) || "low",
      includeThoughts: false
    };
  }
  var bodyObj = {
    contents: [
      {
        role: "user",
        parts: [{ text: String(promptText || "") }]
      }
    ],
    generationConfig: genConfig
  };

  var resp = UrlFetchApp.fetch(endpoint, {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-goog-api-key": key
    },
    payload: JSON.stringify(bodyObj),
    muteHttpExceptions: true
  });
  var code = resp.getResponseCode();
  var rawText = resp.getContentText();
  if (code === 429 || code === 503) {
    return { ok: false, status: code, transientBusy: true, rateLimited: (code === 429), error: "HTTP " + code + "（模型暫時忙碌）" };
  }
  if (code < 200 || code >= 300) {
    return { ok: false, status: code, transientBusy: false, rateLimited: false, error: "HTTP " + code + "：" + String(rawText || "").slice(0, 180) };
  }
  var parsed = JSON.parse(rawText);
  var text = "";
  if (parsed && parsed.candidates && parsed.candidates.length > 0) {
    var parts = (parsed.candidates[0].content && parsed.candidates[0].content.parts) || [];
    for (var i = 0; i < parts.length; i++) {
      // 略過 Gemini 4 / 2.5 之內部思考區塊（thought: true），只擷取正式回覆文字
      if (parts[i] && parts[i].text && !parts[i].thought) {
        text += parts[i].text;
      }
    }
  }
  text = String(text || "").trim();
  if (!text) {
    return { ok: false, status: code, transientBusy: false, rateLimited: false, error: "Gemini 回傳空白內容" };
  }
  return { ok: true, status: code, transientBusy: false, rateLimited: false, modelUsed: cleanModel, text: text };
}

function callGeminiApi(promptText, opts) {
  var key = getGeminiApiKey();
  if (!key) {
    return { ok: false, status: 0, rateLimited: false, error: "尚未設定 Gemini API Key" };
  }
  var primaryModel = String((opts && opts.model) || getGeminiModel()).replace(/^models\//i, "");
  try {
    var res = sendGeminiRequest(key, primaryModel, promptText, opts);
    if (res.ok) return res;

    // 遇 HTTP 503 / 429 尖峰忙碌：先短暫等候 1.2 秒重試一次主模型
    if (res.transientBusy) {
      try { Utilities.sleep(1200); } catch (e) {}
      res = sendGeminiRequest(key, primaryModel, promptText, opts);
      if (res.ok) return res;

      // 若仍 503 滿載，自動以預設穩定模型（gemini-2.5-flash）備援接手，不讓班級批閱卡關
      if (res.status === 503 && primaryModel !== DEFAULT_GEMINI_MODEL) {
        var fbRes = sendGeminiRequest(key, DEFAULT_GEMINI_MODEL, promptText, opts);
        if (fbRes.ok) {
          fbRes.text = fbRes.text + "\n（備註：" + primaryModel + " 尖峰忙碌，本次由 " + DEFAULT_GEMINI_MODEL + " 備援初審）";
          return fbRes;
        }
      }
    }
    return res;
  } catch (err) {
    return { ok: false, status: 0, rateLimited: false, error: err.toString() };
  }
}

function processStudentAiPreReview(ss, userId, payload, opts) {
  opts = opts || {};
  var source = opts.source || "auto";
  var maxCalls = (opts.maxCalls !== undefined) ? opts.maxCalls : 2;
  var nowMs = (opts.nowMs !== undefined) ? opts.nowMs : new Date().getTime();
  var sleepBetweenCalls = !!opts.sleepBetweenCalls;

  var p = (payload && payload.paragraphs) ? payload.paragraphs : ["", "", "", ""];
  var totalChars = p.join("").replace(/[\s\r\n]/g, "").length;
  var limitStatus = analyzeWordLimitStatus(p);
  var meta = parseStudentReviewMeta(JSON.stringify(payload || {}), totalChars);

  var cacheEntry = opts.cacheEntry || loadAiCacheForUser(ss, userId);
  var rec = cacheEntry.record;
  var callsMade = 0;
  var rateLimited = false;
  var cacheChanged = false;
  var anyAiUpdated = false;
  var pendingCount = 0;

  // 1. 逐段初審（第 0～3 段；字數超過 85 純中文字直接產出退回通知，不浪費 Gemini 額度）
  for (var idx = 0; idx < 4; idx++) {
    var paraText = String(p[idx] || "").trim();
    if (!isParagraphReadyForAi(paraText)) {
      if (rec.paraPending[idx]) {
        rec.paraPending[idx] = false;
        cacheChanged = true;
      }
      continue;
    }
    var h = computeTextHash(paraText);
    var alreadyFresh = (h === rec.paraHashes[idx] && !!rec.paraReviews[idx]);
    if (alreadyFresh) {
      if (rec.paraPending[idx]) {
        rec.paraPending[idx] = false;
        cacheChanged = true;
      }
      continue;
    }

    // 🚨 單段純中文字數超過 85 字：直接通知老師退回，不送 Gemini API
    if (limitStatus.paraZh[idx] > AI_MAX_PARAGRAPH_ZH) {
      rec.paraHashes[idx] = h;
      rec.paraReviews[idx] = buildOverLimitParaRejection(idx, limitStatus.paraZh[idx]);
      rec.paraTimes[idx] = nowMs;
      rec.paraPending[idx] = false;
      rec.lastError = "";
      cacheChanged = true;
      anyAiUpdated = true;
      continue;
    }

    // 45 秒冷卻保護（僅限學生自動存檔 auto 模式，且該段先前已審過一次時才套用；首度成段直接審）
    var withinCooldown = (source === "auto" && rec.paraTimes[idx] > 0 && (nowMs - rec.paraTimes[idx]) < AI_COOLDOWN_MS);
    if (withinCooldown || rateLimited || callsMade >= maxCalls) {
      if (!rec.paraPending[idx]) {
        rec.paraPending[idx] = true;
        cacheChanged = true;
      }
      pendingCount++;
      continue;
    }

    if (sleepBetweenCalls && callsMade > 0) {
      try { Utilities.sleep(AI_BATCH_SLEEP_MS); } catch (e) {}
    }
    var prompt = buildParagraphReviewPrompt(meta, idx, paraText);
    var apiRes = callGeminiApi(prompt, {});
    callsMade++;
    cacheChanged = true;
    if (apiRes.ok) {
      rec.paraHashes[idx] = h;
      rec.paraReviews[idx] = apiRes.text;
      rec.paraTimes[idx] = nowMs;
      rec.paraPending[idx] = false;
      rec.lastError = "";
      anyAiUpdated = true;
    } else {
      rec.paraPending[idx] = true;
      rec.lastError = apiRes.error || "初審暫時失敗";
      pendingCount++;
      if (apiRes.rateLimited) rateLimited = true;
    }
  }

  // 2. 四段皆完成後自動觸發「AI 全文總檢」
  var allFourReady = isParagraphReadyForAi(p[0]) && isParagraphReadyForAi(p[1]) && isParagraphReadyForAi(p[2]) && isParagraphReadyForAi(p[3]);
  if (allFourReady) {
    var fullHash = computeTextHash([p[0], p[1], p[2], p[3]].join("\n||\n"));
    var fullFresh = (fullHash === rec.fullHash && !!rec.fullReview);
    if (fullFresh) {
      if (rec.fullPending) {
        rec.fullPending = false;
        cacheChanged = true;
      }
    } else if (limitStatus.hasOverLimit) {
      // 🚨 有任何段落超過 85 字或全篇超過 300 字：直接通知老師退回，不送 Gemini API
      rec.fullHash = fullHash;
      rec.fullReview = buildOverLimitFullRejection(limitStatus);
      rec.fullTime = nowMs;
      rec.fullPending = false;
      rec.lastError = "";
      cacheChanged = true;
      anyAiUpdated = true;
    } else {
      var fullCooldown = (source === "auto" && rec.fullTime > 0 && (nowMs - rec.fullTime) < AI_COOLDOWN_MS);
      if (fullCooldown || rateLimited || callsMade >= maxCalls) {
        if (!rec.fullPending) {
          rec.fullPending = true;
          cacheChanged = true;
        }
        pendingCount++;
      } else {
        if (sleepBetweenCalls && callsMade > 0) {
          try { Utilities.sleep(AI_BATCH_SLEEP_MS); } catch (e) {}
        }
        var fullPrompt = buildFullEssayReviewPrompt(meta, p);
        var fullRes = callGeminiApi(fullPrompt, { maxOutputTokens: 800 });
        callsMade++;
        cacheChanged = true;
        if (fullRes.ok) {
          rec.fullHash = fullHash;
          rec.fullReview = fullRes.text;
          rec.fullTime = nowMs;
          rec.fullPending = false;
          rec.lastError = "";
          anyAiUpdated = true;
        } else {
          rec.fullPending = true;
          rec.lastError = fullRes.error || "全文總檢暫時失敗";
          pendingCount++;
          if (fullRes.rateLimited) rateLimited = true;
        }
      }
    }
  } else if (rec.fullPending) {
    rec.fullPending = false;
    cacheChanged = true;
  }

  if (cacheChanged) {
    saveAiCacheForUser(ss, userId, cacheEntry.rowIndex, rec);
  }

  // 更新獨立分頁「🤖 AI 教師批閱工作台」（絕不更動老師手填的終審狀態／等第／評語欄）
  if (!opts.skipWorkbenchUpsert && (anyAiUpdated || cacheChanged || opts.forceWorkbenchSync)) {
    upsertSingleWorkbenchRow(ss, userId, payload, rec, meta, totalChars);
  }

  return {
    callsMade: callsMade,
    anyAiUpdated: anyAiUpdated,
    pendingCount: pendingCount,
    rateLimited: rateLimited,
    lastError: rec.lastError || "",
    record: rec
  };
}

function getOrCreateAiWorkbenchSheet(ss) {
  var wb = ss.getSheetByName(AI_WORKBENCH_SHEET_NAME);
  var headers = [
    "學生代號 / 帳號",
    "主題・對象 / 進度與跑題狀態",
    "🤖 第一段（起）AI 初審建議",
    "🤖 第二段（承）AI 初審建議",
    "🤖 第三段（轉）AI 初審建議",
    "🤖 第四段（合）AI 初審建議",
    "🏆 AI 全文總檢（四段完成）",
    "✏️ 教師終審狀態",
    "✏️ 教師終審等第 / 評語",
    "AI 初審狀態 / 更新時間"
  ];
  if (!wb) {
    wb = ss.insertSheet(AI_WORKBENCH_SHEET_NAME);
    wb.getRange(1, 1, 1, headers.length).setValues([headers]);
    applyAiWorkbenchLayout(wb);
  }
  return wb;
}

function applyAiWorkbenchLayout(wb) {
  var headerRange = wb.getRange(1, 1, 1, 10);
  headerRange
    .setFontWeight("bold")
    .setBackground("#ede9fe")
    .setFontColor("#4c1d95")
    .setVerticalAlignment("middle")
    .setHorizontalAlignment("center")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  wb.setFrozenRows(1);
  wb.setFrozenColumns(2);

  var widths = [175, 210, 340, 340, 340, 340, 360, 135, 260, 180];
  for (var c = 0; c < widths.length; c++) {
    wb.setColumnWidth(c + 1, widths[c]);
  }
}

function formatAiCellDisplay(paraText, reviewText, isPending) {
  if (!isParagraphReadyForAi(paraText)) {
    var len = String(paraText || "").replace(/\s+/g, "").length;
    return len > 0 ? ("（目前 " + len + " 字，達 30 字完整段落後自動初審）") : "（尚未填寫）";
  }
  if (reviewText && isPending) {
    return "⏳【偵測到新改寫，待補審】\n\n" + reviewText;
  }
  if (reviewText) {
    return reviewText;
  }
  return isPending ? "⏳ 待補審（可點選「🤖 AI 批次初審／補審」立即完成）" : "⏳ 等待 AI 初審";
}

function buildAiStatusSummary(p, rec, limitStatus) {
  var readyCount = 0;
  var reviewedCount = 0;
  var pendingParts = [];
  var names = ["第1段", "第2段", "第3段", "第4段"];
  for (var i = 0; i < 4; i++) {
    if (isParagraphReadyForAi(p[i])) {
      readyCount++;
      if (rec.paraReviews[i] && !rec.paraPending[i]) reviewedCount++;
      else if (rec.paraPending[i]) pendingParts.push(names[i]);
    }
  }
  var fullReady = (readyCount === 4);
  if (fullReady && rec.fullPending) pendingParts.push("全文總檢");
  var lines = [];
  if (limitStatus && limitStatus.hasOverLimit) {
    lines.push("🚨 通知老師直接退回：" + limitStatus.summaryText);
  }
  lines.push("逐段初審：" + reviewedCount + " / " + readyCount + " 段");
  lines.push("全文總檢：" + (fullReady ? (rec.fullReview && !rec.fullPending ? "✅ 已完成" : "⏳ 待補審") : "（四段完成後觸發）"));
  if (pendingParts.length > 0) {
    lines.push("⏳ 待補審：" + pendingParts.join("、"));
  }
  if (rec.lastError) {
    lines.push("⚠️ 最近訊息：" + rec.lastError);
  }
  var lastTs = Math.max(rec.paraTimes[0] || 0, rec.paraTimes[1] || 0, rec.paraTimes[2] || 0, rec.paraTimes[3] || 0, rec.fullTime || 0);
  if (lastTs > 0) {
    var d = new Date(lastTs);
    lines.push("更新：" + d.getFullYear() + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + ("0" + d.getDate()).slice(-2) + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2));
  }
  return lines.join("\n");
}

function buildWorkbenchRowObject(ss, userId, fallbackName, tierLabel, p, totalChars, approvalsText, jsonStr, rec) {
  var seatLabel = String(resolveStudentSeatLabel(ss, userId, fallbackName) || "");
  var userLabel = seatLabel + "\n(" + userId + ")";
  var meta = parseStudentReviewMeta(jsonStr, totalChars);
  var limitStatus = analyzeWordLimitStatus(p);
  var readyCount = 0;
  for (var i = 0; i < 4; i++) {
    if (isParagraphReadyForAi(p[i])) readyCount++;
  }
  var infoLines = [
    "主題：" + meta.topicLabel + (meta.roleLabel ? "（" + meta.roleLabel + "）" : ""),
    "層級：" + (tierLabel || "挑戰者") + "｜" + readyCount + "/4 段｜純中文 " + limitStatus.totalZh + "/" + AI_MAX_TOTAL_ZH + " 字",
    approvalsText || ""
  ];
  if (limitStatus.hasOverLimit) {
    infoLines.unshift("🚨【字數超限・請直接退回】" + limitStatus.summaryText);
  }
  if (meta.offTopicNote) infoLines.push(meta.offTopicNote);

  var fullDisplay = readyCount < 4
    ? (limitStatus.hasOverLimit
      ? ("🚨【字數超限・建議直接退回】" + limitStatus.summaryText)
      : "（四段皆達 30 字後自動產出全文總檢）")
    : (rec.fullReview
      ? (rec.fullPending ? ("⏳【段落已更新，全文待重檢】\n\n" + rec.fullReview) : rec.fullReview)
      : (limitStatus.hasOverLimit ? buildOverLimitFullRejection(limitStatus) : "⏳ 待補審（可點選「🤖 AI 批次初審／補審」立即完成）"));

  var sortKey = (seatLabel.match(/\((\d+)\)/) || ["", "99999"])[1];
  return {
    cleanId: String(userId || "").trim().toLowerCase(),
    sortKey: sortKey,
    hasOverLimit: limitStatus.hasOverLimit,
    paraOverFlags: [
      limitStatus.paraZh[0] > AI_MAX_PARAGRAPH_ZH,
      limitStatus.paraZh[1] > AI_MAX_PARAGRAPH_ZH,
      limitStatus.paraZh[2] > AI_MAX_PARAGRAPH_ZH,
      limitStatus.paraZh[3] > AI_MAX_PARAGRAPH_ZH
    ],
    leftCols: [
      userLabel,
      infoLines.join("\n"),
      formatAiCellDisplay(p[0], rec.paraReviews[0], rec.paraPending[0]),
      formatAiCellDisplay(p[1], rec.paraReviews[1], rec.paraPending[1]),
      formatAiCellDisplay(p[2], rec.paraReviews[2], rec.paraPending[2]),
      formatAiCellDisplay(p[3], rec.paraReviews[3], rec.paraPending[3]),
      fullDisplay
    ],
    statusCol: buildAiStatusSummary(p, rec, limitStatus)
  };
}

function applyWorkbenchRowStyling(wb, startRow, numRows) {
  if (numRows <= 0) return;
  var fullRange = wb.getRange(startRow, 1, numRows, 10);
  fullRange
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP)
    .setVerticalAlignment("top")
    .setFontSize(10.5)
    .setBorder(true, true, true, true, true, true, "#cbd5e1", SpreadsheetApp.BorderStyle.SOLID);

  // 標示教師終審專屬區（第 8～9 欄淡暖黃底，視覺一眼區分 AI 建議 vs 老師終審）
  wb.getRange(startRow, 8, numRows, 2).setBackground("#fffbeb");

  // 為第 8 欄加上教師終審狀態下拉選單
  try {
    var rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(["⏳ 待老師終審", "✅ 終審通過", "🔄 需修改再交"], true)
      .setAllowInvalid(true)
      .build();
    wb.getRange(startRow, 8, numRows, 1).setDataValidation(rule);
  } catch (e) {}
}

function extractUserIdFromWorkbenchLabel(cellText) {
  var s = String(cellText || "");
  var m = s.match(/\(([^()\s]+@[^()\s]+|[^()\s]+)\)\s*$/);
  return m ? m[1].trim().toLowerCase() : s.trim().toLowerCase();
}

function upsertSingleWorkbenchRow(ss, userId, payload, rec, meta, totalChars) {
  var wb = getOrCreateAiWorkbenchSheet(ss);
  var cleanId = String(userId || "").trim().toLowerCase();
  var p = (payload && payload.paragraphs) ? payload.paragraphs : ["", "", "", ""];
  var approvals = ((payload && payload.teacherApprovals) || []).map(function(appr, idx) {
    var names = ["起", "承", "轉", "合"];
    return names[idx] + ": " + (appr ? "✅過關" : "⏳未過");
  }).join(" | ");

  var rowObj = buildWorkbenchRowObject(
    ss,
    userId,
    payload && payload.user_name,
    formatTierLabel((payload && payload.tier) || "intermediate"),
    p,
    totalChars,
    approvals,
    JSON.stringify(payload || {}),
    rec
  );

  var lastRow = wb.getLastRow();
  var targetRow = -1;
  if (lastRow >= 2) {
    var colA = wb.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < colA.length; i++) {
      if (extractUserIdFromWorkbenchLabel(colA[i][0]) === cleanId) {
        targetRow = i + 2;
        break;
      }
    }
  }

  if (targetRow > 0) {
    // ⚠️ 嚴格保護第 8、9 欄（教師終審狀態／評語）：僅更新第 1～7 欄與第 10 欄！
    wb.getRange(targetRow, 1, 1, 7).setValues([rowObj.leftCols]);
    wb.getRange(targetRow, 10, 1, 1).setValues([[rowObj.statusCol]]);
  } else {
    var fullRow = rowObj.leftCols.concat(["⏳ 待老師終審", "", rowObj.statusCol]);
    wb.appendRow(fullRow);
    targetRow = wb.getLastRow();
    applyWorkbenchRowStyling(wb, targetRow, 1);
  }
  // 字數超限直接以淡紅底色醒目標註通知老師退回（恢復正常時自動復原白底，絕不覆蓋第 8～9 欄）
  try {
    var alertBg = rowObj.hasOverLimit ? "#fee2e2" : "#ffffff";
    wb.getRange(targetRow, 2, 1, 1).setBackground(alertBg);
    wb.getRange(targetRow, 10, 1, 1).setBackground(alertBg);
    wb.getRange(targetRow, 7, 1, 1).setBackground(alertBg);
    for (var pi = 0; pi < 4; pi++) {
      wb.getRange(targetRow, 3 + pi, 1, 1).setBackground(rowObj.paraOverFlags[pi] ? "#fee2e2" : "#ffffff");
    }
  } catch (e) {}
}

function syncAiWorkbenchSheet(ss, mainSheet) {
  var wb = getOrCreateAiWorkbenchSheet(ss);
  applyAiWorkbenchLayout(wb);

  // ① 先快照保存所有教師手填的第 8、9 欄（以學生帳號為鍵，重排絕不覆蓋！）
  var preservedTeacherCols = {};
  var prevLastRow = wb.getLastRow();
  if (prevLastRow >= 2) {
    var existingVals = wb.getRange(2, 1, prevLastRow - 1, 10).getValues();
    for (var k = 0; k < existingVals.length; k++) {
      var uidKey = extractUserIdFromWorkbenchLabel(existingVals[k][0]);
      if (uidKey) {
        preservedTeacherCols[uidKey] = [
          existingVals[k][7] || "⏳ 待老師終審",
          existingVals[k][8] || ""
        ];
      }
    }
  }

  var mainData = mainSheet.getDataRange().getValues();
  if (mainData.length <= 1) return;

  var allCaches = loadAllAiCaches(ss);
  var rowsOut = [];
  for (var i = 1; i < mainData.length; i++) {
    var r = mainData[i];
    if (!r[0]) continue;
    var cleanId = String(r[0]).trim().toLowerCase();
    var rec = (allCaches[cleanId] && allCaches[cleanId].record) || createEmptyAiCacheRecord();
    var rowObj = buildWorkbenchRowObject(
      ss,
      r[0],
      r[1],
      r[3],
      [r[4], r[5], r[6], r[7]],
      r[8],
      r[9],
      r[11],
      rec
    );
    var savedTeacher = preservedTeacherCols[cleanId] || ["⏳ 待老師終審", ""];
    rowsOut.push({
      sortKey: rowObj.sortKey,
      rowObj: rowObj,
      vals: rowObj.leftCols.concat([savedTeacher[0], savedTeacher[1], rowObj.statusCol])
    });
  }

  rowsOut.sort(function(a, b) {
    return a.sortKey.localeCompare(b.sortKey);
  });

  if (rowsOut.length > 0) {
    var matrix = rowsOut.map(function(item) { return item.vals; });
    wb.getRange(2, 1, matrix.length, 10).setValues(matrix);
    applyWorkbenchRowStyling(wb, 2, matrix.length);
    for (var ri = 0; ri < rowsOut.length; ri++) {
      var ro = rowsOut[ri].rowObj;
      if (ro && ro.hasOverLimit) {
        wb.getRange(2 + ri, 2, 1, 1).setBackground("#fee2e2");
        wb.getRange(2 + ri, 7, 1, 1).setBackground("#fee2e2");
        wb.getRange(2 + ri, 10, 1, 1).setBackground("#fee2e2");
        for (var pj = 0; pj < 4; pj++) {
          if (ro.paraOverFlags[pj]) wb.getRange(2 + ri, 3 + pj, 1, 1).setBackground("#fee2e2");
        }
      }
    }
    try { wb.autoResizeRows(2, matrix.length); } catch (e) {}
  }

  var newLastRow = 1 + rowsOut.length;
  if (prevLastRow > newLastRow) {
    wb.getRange(newLastRow + 1, 1, prevLastRow - newLastRow, 10).clearContent().clearFormat();
  }
}

function refreshAiWorkbenchSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var mainSheet = getOrCreateSheet(ss);
  syncAiWorkbenchSheet(ss, mainSheet);
  syncTeacherReviewSheet(ss, mainSheet);
  SpreadsheetApp.flush();
  try {
    ss.toast("✅ 已更新「🤖 AI 教師批閱工作台」與「教師批閱閱讀版」之 AI 建議欄！", "🌊 海底作文試算表工具", 4);
  } catch (e) {}
}

function runBatchAiPreReview(isSilent) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var key = getGeminiApiKey();
  if (!key) {
    if (!isSilent) {
      try {
        SpreadsheetApp.getUi().alert("⚠️ 尚未設定 Gemini API Key", "請先點選選單「🔑 設定 Gemini API Key」輸入您的金鑰後再執行批次初審。", SpreadsheetApp.getUi().ButtonSet.OK);
      } catch (e) {}
    }
    return { ok: false, error: "no_api_key", callsMade: 0, remainingPending: 0 };
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    if (!isSilent) {
      try {
        SpreadsheetApp.getUi().alert("⏳ 另一批 AI 初審正在執行中", "請稍候幾秒後再試。", SpreadsheetApp.getUi().ButtonSet.OK);
      } catch (e) {}
    }
    return { ok: false, error: "busy", callsMade: 0, remainingPending: 0 };
  }

  var totalCalls = 0;
  var totalUpdatedStudents = 0;
  var remainingPending = 0;
  var rateLimitedHit = false;
  var errorSamples = [];

  try {
    var mainSheet = getOrCreateSheet(ss);
    var mainData = mainSheet.getDataRange().getValues();
    var allCaches = loadAllAiCaches(ss);
    var nowMs = new Date().getTime();

    for (var i = 1; i < mainData.length; i++) {
      var r = mainData[i];
      var uid = String(r[0] || "").trim();
      if (!uid) continue;

      var parsedPayload = null;
      try { parsedPayload = JSON.parse(String(r[11] || "{}")); } catch (e) { parsedPayload = {}; }
      parsedPayload.user_id = uid;
      parsedPayload.user_name = parsedPayload.user_name || r[1];
      parsedPayload.paragraphs = [r[4] || "", r[5] || "", r[6] || "", r[7] || ""];

      var cleanId = uid.toLowerCase();
      var cacheEntry = allCaches[cleanId] || { rowIndex: -1, record: createEmptyAiCacheRecord() };
      var budgetLeft = rateLimitedHit ? 0 : Math.max(0, AI_BATCH_LIMIT - totalCalls);

      var res = processStudentAiPreReview(ss, uid, parsedPayload, {
        source: "batch",
        maxCalls: budgetLeft,
        nowMs: nowMs,
        sleepBetweenCalls: true,
        skipWorkbenchUpsert: true,
        cacheEntry: cacheEntry
      });

      totalCalls += res.callsMade;
      if (res.anyAiUpdated) totalUpdatedStudents++;
      remainingPending += res.pendingCount;
      if (res.rateLimited) rateLimitedHit = true;
      if (res.lastError && errorSamples.length < 3) errorSamples.push(uid + "：" + res.lastError);
    }

    syncAiWorkbenchSheet(ss, mainSheet);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  var summary = "🤖 AI 批次初審結果（使用模型：" + getGeminiModel() + "）\n\n" +
    "• 本次呼叫 Gemini：" + totalCalls + " 筆（單次上限 " + AI_BATCH_LIMIT + " 筆）\n" +
    "• 更新學生數：" + totalUpdatedStudents + " 位\n" +
    "• 尚餘待補審項目：" + remainingPending + " 筆";
  if (rateLimitedHit) {
    summary += "\n\n⚠️ 偵測到 Gemini 速率上限 (429)，已安全保留已完成進度，請約 1 分鐘後再點一次接續！";
  } else if (remainingPending > 0) {
    summary += "\n\n💡 為避免超過執行時間限制，本次最多處理 " + AI_BATCH_LIMIT + " 筆；再點一次「🤖 AI 批次初審／補審」即可自動接續剩餘項目！";
  } else {
    summary += "\n\n🎉 所有已達 30 字的段落與完稿作文皆已完成 AI 初審！請切換至「🤖 AI 教師批閱工作台」檢視並進行老師終審。";
  }
  if (errorSamples.length > 0) {
    summary += "\n\n最近錯誤摘錄：\n" + errorSamples.join("\n");
  }

  if (!isSilent) {
    try {
      SpreadsheetApp.getUi().alert("🤖 AI 批次初審完成", summary, SpreadsheetApp.getUi().ButtonSet.OK);
    } catch (e) {}
  }

  return {
    ok: true,
    callsMade: totalCalls,
    updatedStudents: totalUpdatedStudents,
    remainingPending: remainingPending,
    rateLimited: rateLimitedHit
  };
}

function runBatchAiPreReviewMenu() {
  return runBatchAiPreReview(false);
}

function runScheduledAiPreReview() {
  return runBatchAiPreReview(true);
}

function enableAutoAiTrigger() {
  var ui = SpreadsheetApp.getUi();
  if (!getGeminiApiKey()) {
    ui.alert("⚠️ 請先設定 Gemini API Key", "請先執行「🔑 設定 Gemini API Key」，再開啟自動背景補審排程。", ui.ButtonSet.OK);
    return;
  }
  disableAutoAiTrigger(true);
  ScriptApp.newTrigger("runScheduledAiPreReview")
    .timeBased()
    .everyMinutes(5)
    .create();
  ui.alert(
    "⏱️ 已開啟自動背景補審排程",
    "系統每 5 分鐘會自動檢查並補審因冷卻或併發暫緩的段落（每次最多 8 筆，無變動零呼叫），不影響學生端存檔！",
    ui.ButtonSet.OK
  );
}

function disableAutoAiTrigger(silent) {
  var triggers = ScriptApp.getProjectTriggers();
  var removed = 0;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "runScheduledAiPreReview") {
      ScriptApp.deleteTrigger(triggers[i]);
      removed++;
    }
  }
  if (!silent) {
    try {
      SpreadsheetApp.getUi().alert("⏹️ 已關閉自動背景補審排程", "共移除 " + removed + " 個排程。", SpreadsheetApp.getUi().ButtonSet.OK);
    } catch (e) {}
  }
}

// ==============================================================================
// 📈 每日完成段落數量與人數自動化追蹤、原生圖表與教師摘要日報
// ※ 僅統計正式座號清單（排除測試帳號），僅使用班級座號（絕不輸出真實姓名）
// ==============================================================================

function getOfficialSeatRegistry(ss) {
  var seatSet = {};
  for (var key in ACCOUNT_SEAT_MAP) {
    if (Object.prototype.hasOwnProperty.call(ACCOUNT_SEAT_MAP, key)) {
      seatSet[ACCOUNT_SEAT_MAP[key]] = true;
    }
  }

  if (ss) {
    var rosterSheet = ss.getSheetByName(ROSTER_SHEET_NAME);
    if (rosterSheet) {
      var rData = rosterSheet.getDataRange().getValues();
      if (rData.length > 1) {
        var hdr = rData[0].map(function(h) { return String(h || "").trim(); });
        var idxSeat = hdr.indexOf("座號");
        var idxCls = hdr.indexOf("班級");
        for (var i = 1; i < rData.length; i++) {
          var seatNum = idxSeat >= 0 ? Number(rData[i][idxSeat]) : 0;
          var clsNum = idxCls >= 0 ? Number(rData[i][idxCls]) : 3;
          if (seatNum > 0) {
            var sPad = seatNum < 10 ? "0" + seatNum : String(seatNum);
            seatSet["4年" + clsNum + "班 " + sPad + "號 (40" + clsNum + sPad + ")"] = true;
          }
        }
      }
    }
  }

  return {
    seatSet: seatSet,
    allSeats: Object.keys(seatSet).sort()
  };
}

function formatShortSeatCode(seatLabel) {
  var m = String(seatLabel || "").match(/(\d{2})號/);
  if (m) return m[1] + "號";
  return String(seatLabel || "").slice(0, 12);
}

function formatLocalDateYmd(dateObj) {
  var d = dateObj || new Date();
  try {
    return Utilities.formatDate(d, Session.getScriptTimeZone() || "Asia/Taipei", "yyyy-MM-dd");
  } catch (e) {
    var y = d.getFullYear();
    var m = ("0" + (d.getMonth() + 1)).slice(-2);
    var day = ("0" + d.getDate()).slice(-2);
    return y + "-" + m + "-" + day;
  }
}

function parseApprovalsFromRow(row) {
  var approvals = [false, false, false, false];
  var rawJson = row && row[11];
  if (rawJson) {
    try {
      var parsed = JSON.parse(rawJson);
      if (parsed && Array.isArray(parsed.teacherApprovals)) {
        for (var i = 0; i < 4; i++) {
          approvals[i] = !!parsed.teacherApprovals[i];
        }
        return approvals;
      }
    } catch (e) {}
  }

  var textCol = String((row && row[9]) || "");
  if (textCol) {
    var segNames = ["起", "承", "轉", "合"];
    for (var j = 0; j < 4; j++) {
      if (textCol.indexOf(segNames[j] + ": ✅") >= 0) {
        approvals[j] = true;
      }
    }
  }
  return approvals;
}

function loadPreviousDailySnapshot() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(PROP_DAILY_STUDENT_SNAPSHOT);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch (e) {}
  return { date: "", counts: {}, completedStudents: 0, completedParagraphs: 0 };
}

function saveCurrentDailySnapshot(snapshotObj) {
  try {
    PropertiesService.getScriptProperties().setProperty(
      PROP_DAILY_STUDENT_SNAPSHOT,
      JSON.stringify(snapshotObj)
    );
  } catch (e) {}
}

function collectDailyProgressMetrics(ss, todayStr) {
  var mainSheet = getOrCreateSheet(ss);
  var data = mainSheet.getDataRange().getValues();
  var registry = getOfficialSeatRegistry(ss);
  var allSeats = registry.allSeats;
  var seatSet = registry.seatSet;

  // 僅統計正式座號清單內學生（排除測試帳號）；M～P 欄任一段落有打勾即視為該段通過
  var seatApprovalsMap = {};
  for (var i = 1; i < data.length; i++) {
    var uid = String(data[i][0] || "").trim();
    if (!uid) continue;
    var seatLabel = resolveStudentSeatLabel(ss, uid, data[i][1]);
    if (!seatSet[seatLabel]) continue;
    var baseApprovals = parseApprovalsFromRow(data[i]);
    var effectiveApprovals = [false, false, false, false];
    for (var k = 0; k < 4; k++) {
      var cellChecked = (data[i][12 + k] === true || String(data[i][12 + k] || "").trim().toUpperCase() === "TRUE");
      effectiveApprovals[k] = !!(baseApprovals[k] || cellChecked);
    }
    seatApprovalsMap[seatLabel] = effectiveApprovals;
  }

  var prevSnap = loadPreviousDailySnapshot();
  var prevCounts = (prevSnap && prevSnap.counts) || {};
  var hasPrevDifferentDay = !!(prevSnap && prevSnap.date && prevSnap.date !== todayStr);

  var completedStudents = 0;
  var completedParagraphs = 0;
  var paraCompletedCounts = [0, 0, 0, 0];
  var incompleteSeats = [];
  var stagnantSeats = [];
  var currentCounts = {};

  for (var s = 0; s < allSeats.length; s++) {
    var label = allSeats[s];
    var appr = seatApprovalsMap[label] || [false, false, false, false];
    var studentDoneCount = 0;
    for (var p = 0; p < 4; p++) {
      if (appr[p]) {
        studentDoneCount++;
        paraCompletedCounts[p]++;
      }
    }
    currentCounts[label] = studentDoneCount;
    completedParagraphs += studentDoneCount;

    if (studentDoneCount === 4) {
      completedStudents++;
    } else {
      incompleteSeats.push(formatShortSeatCode(label) + "(" + studentDoneCount + "/4)");
      if (hasPrevDifferentDay) {
        var prevDone = Number(prevCounts[label] || 0);
        if (studentDoneCount <= prevDone) {
          stagnantSeats.push(formatShortSeatCode(label) + "(" + studentDoneCount + "/4)");
        }
      }
    }
  }

  var totalOfficialStudents = allSeats.length;
  var maxPossibleParagraphs = totalOfficialStudents * 4;
  var completionRatePct = maxPossibleParagraphs > 0
    ? Math.round((completedParagraphs / maxPossibleParagraphs) * 1000) / 10
    : 0;

  var deltaStudents = hasPrevDifferentDay ? (completedStudents - Number(prevSnap.completedStudents || 0)) : 0;
  var deltaParagraphs = hasPrevDifferentDay ? (completedParagraphs - Number(prevSnap.completedParagraphs || 0)) : 0;

  return {
    date: todayStr,
    totalOfficialStudents: totalOfficialStudents,
    completedStudents: completedStudents,
    completedParagraphs: completedParagraphs,
    paraCompletedCounts: paraCompletedCounts,
    completionRatePct: completionRatePct,
    incompleteSeats: incompleteSeats,
    stagnantSeats: stagnantSeats,
    hasPrevDifferentDay: hasPrevDifferentDay,
    deltaStudents: deltaStudents,
    deltaParagraphs: deltaParagraphs,
    currentCounts: currentCounts
  };
}

function getOrCreateDailyTrackerSheet(ss) {
  var sheet = ss.getSheetByName(DAILY_TRACKER_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(DAILY_TRACKER_SHEET_NAME);
  }
  var headers = [
    "日期",
    "全班應到人數",
    "四段全過關人數",
    "累計完成段落數",
    "第一段(起)過關人數",
    "第二段(承)過關人數",
    "第三段(轉)過關人數",
    "第四段(合)過關人數",
    "全班段落完成率(%)",
    "尚未全過關座號",
    "進度停滯提醒座號"
  ];
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#0f766e")
      .setFontColor("#ffffff")
      .setHorizontalAlignment("center")
      .setVerticalAlignment("middle")
      .setWrap(true);
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 110);
    for (var c = 2; c <= 9; c++) {
      sheet.setColumnWidth(c, 125);
    }
    sheet.setColumnWidth(10, 260);
    sheet.setColumnWidth(11, 240);
  }
  return sheet;
}

function upsertDailyTrackerRow(trackerSheet, metrics) {
  var sheetLastRow = trackerSheet.getLastRow();
  var targetRow = -1;
  var lastDateRow = 1;

  if (sheetLastRow >= 2) {
    var dateVals = trackerSheet.getRange(2, 1, sheetLastRow - 1, 1).getValues();
    for (var i = 0; i < dateVals.length; i++) {
      var cellVal = dateVals[i][0];
      var cellDateStr = (cellVal instanceof Date)
        ? formatLocalDateYmd(cellVal)
        : String(cellVal || "").trim();
      if (cellDateStr) {
        lastDateRow = i + 2;
        if (cellDateStr === metrics.date) {
          targetRow = i + 2;
        }
      }
    }
  }

  var rowValues = [
    metrics.date,
    metrics.totalOfficialStudents,
    metrics.completedStudents,
    metrics.completedParagraphs,
    metrics.paraCompletedCounts[0],
    metrics.paraCompletedCounts[1],
    metrics.paraCompletedCounts[2],
    metrics.paraCompletedCounts[3],
    metrics.completionRatePct,
    metrics.incompleteSeats.length > 0 ? metrics.incompleteSeats.join("、") : "🎉 全班全數過關！",
    metrics.stagnantSeats.length > 0
      ? metrics.stagnantSeats.join("、")
      : (metrics.hasPrevDifferentDay ? "✅ 今日無人停滯" : "（首次紀錄，明日開始比對停滯）")
  ];

  if (targetRow < 0) {
    targetRow = lastDateRow + 1;
    lastDateRow = targetRow;
  }
  trackerSheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);

  trackerSheet.getRange(targetRow, 1).setNumberFormat("@").setHorizontalAlignment("center");
  trackerSheet.getRange(targetRow, 2, 1, 8).setHorizontalAlignment("center");
  trackerSheet.getRange(targetRow, 10, 1, 2).setWrap(true);

  // 右側 M1:N5 寫入最新各段完成人數分布，供長條圖繪製
  var stageDist = [
    ["段落", "最新過關人數"],
    ["第一段(起)", metrics.paraCompletedCounts[0]],
    ["第二段(承)", metrics.paraCompletedCounts[1]],
    ["第三段(轉)", metrics.paraCompletedCounts[2]],
    ["第四段(合)", metrics.paraCompletedCounts[3]]
  ];
  trackerSheet.getRange(1, 13, 5, 2).setValues(stageDist);
  trackerSheet.getRange(1, 13, 1, 2)
    .setFontWeight("bold")
    .setBackground("#1d4ed8")
    .setFontColor("#ffffff")
    .setHorizontalAlignment("center");
  trackerSheet.setColumnWidth(13, 115);
  trackerSheet.setColumnWidth(14, 115);

  return Math.max(2, lastDateRow);
}

function updateDailyProgressCharts(trackerSheet, lastDataRow) {
  try {
    if (!trackerSheet || typeof trackerSheet.newChart !== "function") return;
    var existing = trackerSheet.getCharts();
    for (var i = 0; i < existing.length; i++) {
      trackerSheet.removeChart(existing[i]);
    }

    var chartAnchorRow = Math.max(lastDataRow + 2, 7);

    // 圖表 1：每日完成人數與完成段落數成長折線圖
    var growthChart = trackerSheet.newChart()
      .setChartType(Charts.ChartType.LINE)
      .addRange(trackerSheet.getRange(1, 1, lastDataRow, 1))
      .addRange(trackerSheet.getRange(1, 3, lastDataRow, 2))
      .setNumHeaders(1)
      .setOption("title", "📈 每日完成人數與完成段落數成長趨勢")
      .setOption("legend", { position: "top" })
      .setOption("pointSize", 6)
      .setOption("curveType", "none")
      .setOption("hAxis", { title: "日期" })
      .setOption("vAxis", { title: "人數 / 段落數", minValue: 0 })
      .setOption("width", 560)
      .setOption("height", 320)
      .setPosition(chartAnchorRow, 1, 0, 0)
      .build();
    trackerSheet.insertChart(growthChart);

    // 圖表 2：最新各段（起／承／轉／合）完成人數分布長條圖
    var stageChart = trackerSheet.newChart()
      .setChartType(Charts.ChartType.COLUMN)
      .addRange(trackerSheet.getRange(1, 13, 5, 2))
      .setNumHeaders(1)
      .setOption("title", "📊 最新各段（起／承／轉／合）完成人數分布")
      .setOption("legend", { position: "none" })
      .setOption("hAxis", { title: "文章段落" })
      .setOption("vAxis", { title: "過關人數", minValue: 0 })
      .setOption("width", 480)
      .setOption("height", 320)
      .setPosition(chartAnchorRow, 7, 0, 0)
      .build();
    trackerSheet.insertChart(stageChart);
  } catch (chartErr) {
    // 非圖表支援環境略過
  }
}

function sendDailyProgressEmail(ss, metrics) {
  try {
    var recipient = "";
    try {
      recipient = Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail() || "";
    } catch (e) {}
    if (!recipient) return false;

    var deltaStudentsTxt = metrics.hasPrevDifferentDay
      ? "（較前日 " + (metrics.deltaStudents >= 0 ? "+" + metrics.deltaStudents : metrics.deltaStudents) + " 人）"
      : "";
    var deltaParasTxt = metrics.hasPrevDifferentDay
      ? "（較前日 " + (metrics.deltaParagraphs >= 0 ? "+" + metrics.deltaParagraphs : metrics.deltaParagraphs) + " 段）"
      : "";

    var subject = "📊 [115四上作文] " + metrics.date + " 寫作進度日報（完成 " +
      metrics.completedStudents + "/" + metrics.totalOfficialStudents + " 人・共 " +
      metrics.completedParagraphs + " 段）";

    var sheetUrl = ss && typeof ss.getUrl === "function" ? ss.getUrl() : "";
    var lines = [
      "老師您好，這是今日（" + metrics.date + "）《我最○○的人》班級寫作進度自動統計摘要：",
      "",
      "• 全班正式人數：" + metrics.totalOfficialStudents + " 人（已排除測試帳號）",
      "• 四段全過關完成人數：" + metrics.completedStudents + " 人 " + deltaStudentsTxt,
      "• 累計完成段落數（已蓋章過關）：" + metrics.completedParagraphs + " / " + (metrics.totalOfficialStudents * 4) + " 段（完成率 " + metrics.completionRatePct + "%） " + deltaParasTxt,
      "",
      "【各段過關人數分布】",
      "  - 第一段（起）：" + metrics.paraCompletedCounts[0] + " 人",
      "  - 第二段（承）：" + metrics.paraCompletedCounts[1] + " 人",
      "  - 第三段（轉）：" + metrics.paraCompletedCounts[2] + " 人",
      "  - 第四段（合）：" + metrics.paraCompletedCounts[3] + " 人",
      "",
      "【課堂提醒名單（僅顯示座號，不含真名）】",
      "• 尚未四段全過關座號：" + (metrics.incompleteSeats.length > 0 ? metrics.incompleteSeats.join("、") : "全班已全數過關！"),
      "• 進度停滯座號：" + (metrics.stagnantSeats.length > 0
        ? metrics.stagnantSeats.join("、")
        : (metrics.hasPrevDifferentDay ? "今日無人停滯" : "首次紀錄，明日開始比對"))
    ];
    if (sheetUrl) {
      lines.push("");
      lines.push("📈 查看試算表與每日成長圖表：" + sheetUrl);
    }

    MailApp.sendEmail(recipient, subject, lines.join("\n"));
    return true;
  } catch (mailErr) {
    return false;
  }
}

function runDailyProgressCheck(options) {
  var opts = options || {};
  var shouldSendEmail = opts.sendEmail !== false;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var todayStr = opts.dateOverride || formatLocalDateYmd(new Date());

  var metrics = collectDailyProgressMetrics(ss, todayStr);
  var trackerSheet = getOrCreateDailyTrackerSheet(ss);
  var lastDataRow = upsertDailyTrackerRow(trackerSheet, metrics);
  updateDailyProgressCharts(trackerSheet, lastDataRow);

  saveCurrentDailySnapshot({
    date: todayStr,
    counts: metrics.currentCounts,
    completedStudents: metrics.completedStudents,
    completedParagraphs: metrics.completedParagraphs
  });

  var emailSent = false;
  if (shouldSendEmail) {
    emailSent = sendDailyProgressEmail(ss, metrics);
  }

  return {
    metrics: metrics,
    emailSent: emailSent
  };
}

function runDailyProgressCheckMenu() {
  var res = runDailyProgressCheck({ sendEmail: true });
  var m = res.metrics;
  var msg = "日期：" + m.date + "\n" +
    "• 四段全過關完成人數：" + m.completedStudents + " / " + m.totalOfficialStudents + " 人\n" +
    "• 累計完成段落數：" + m.completedParagraphs + " / " + (m.totalOfficialStudents * 4) + " 段（" + m.completionRatePct + "%）\n" +
    "• 各段過關：起 " + m.paraCompletedCounts[0] + "｜承 " + m.paraCompletedCounts[1] + "｜轉 " + m.paraCompletedCounts[2] + "｜合 " + m.paraCompletedCounts[3] + "\n" +
    "• 尚未全過關座號：" + (m.incompleteSeats.length ? m.incompleteSeats.join("、") : "全數過關") + "\n" +
    "• 每日成長圖表已更新於「" + DAILY_TRACKER_SHEET_NAME + "」分頁！\n" +
    (res.emailSent ? "✉️ 已同步寄送日報至您的 Gmail 信箱。" : "ℹ️ 本次未寄出 Email（可能尚未授權寄信權限或非有效信箱）。");
  try {
    SpreadsheetApp.getUi().alert("📊 今日進度統計完成", msg, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {}
  return res;
}

function enableDailyProgressTrigger() {
  disableDailyProgressTrigger(true);
  ScriptApp.newTrigger("runDailyProgressCheck")
    .timeBased()
    .everyDays(1)
    .atHour(20)
    .create();

  // 立即建立今日快照與成長圖表（不重複寄信打擾，並確認權限）
  runDailyProgressCheck({ sendEmail: false });

  try {
    SpreadsheetApp.getUi().alert(
      "📈 已開啟每日自動進度追蹤與寄信排程",
      "系統將於每天 20:00～21:00 自動統計正式座號的「完成人數」與「完成段落數」，更新「" +
        DAILY_TRACKER_SHEET_NAME + "」分頁與成長圖表，並寄送摘要日報到您的信箱。\n\n✨ 已同步為您產生今日第一筆快照與圖表！",
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  } catch (e) {}
}

function disableDailyProgressTrigger(silent) {
  var triggers = ScriptApp.getProjectTriggers();
  var removed = 0;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "runDailyProgressCheck") {
      ScriptApp.deleteTrigger(triggers[i]);
      removed++;
    }
  }
  if (!silent) {
    try {
      SpreadsheetApp.getUi().alert("⏹️ 已關閉每日自動進度追蹤排程", "共移除 " + removed + " 個排程。", SpreadsheetApp.getUi().ButtonSet.OK);
    } catch (e) {}
  }
}
