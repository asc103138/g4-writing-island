# -*- coding: utf-8 -*-
"""一鍵從 index.html 同步產生教師／開發者快速檢核副本 preview-dev.html"""
import os

base_dir = os.path.dirname(os.path.abspath(__file__))
src_path = os.path.join(base_dir, "index.html")
dst_path = os.path.join(base_dir, "preview-dev.html")

with open(src_path, "r", encoding="utf-8") as f:
    s = f.read()

# 1. 標題與醒目檢核模式標記（新增「嚴格驗證 ⇄ 免驗證直通」一鍵切換鈕＋高品質示範填入）
s = s.replace(
    "<title>海底探險・《我最○○的人》3D 作文潛水站與大白鯊神殿</title>",
    "<title>🧪 [檢核副本] 海底探險・《我最○○的人》全站解鎖檢核版</title>"
)
dev_badge = '''      <span style="background:#ef4444; color:#fff; font-size:12px; font-weight:900; padding:4px 10px; border-radius:999px; white-space:nowrap; letter-spacing:0.5px;">🧪 檢核副本・全站解鎖</span>
      <button class="btn-top" id="devValidationToggleBtn" style="background:#dc2626; color:#fff; border-color:#b91c1c; font-weight:900;" onclick="window.islandApp.toggleDevValidationMode()" title="切換防敷衍驗證：預設開啟嚴格攔截以便實測學生體驗，點一下即可改為免驗證快速跳頁">🛡️ 防敷衍驗證：嚴格中</button>
      <button class="btn-top" style="background:#10b981; color:#fff; border-color:#059669; font-weight:900;" onclick="window.islandApp.devAutoFillCurrent()" title="一鍵填入符合防敷衍標準的示範作答（Step 1～3 與 PIRLS 4/4），方便快速測試後續流程">⚡ 一鍵填示範</button>
'''
assert '<button class="btn-top" id="ooTopicBtn"' in s, "ooTopicBtn anchor not found"
s = s.replace(
    '<button class="btn-top" id="ooTopicBtn"',
    dev_badge + '      <button class="btn-top" id="ooTopicBtn"',
    1
)

# 2. 獨立 localStorage key 並全面停用雲端同步（避免檢核測試汙染正式班級試算表）
import re
s = s.replace("g4_ocean_person_state_v1", "g4_ocean_preview_dev_v1")
s = re.sub(
    r'const DEFAULT_GAS_API_URL = "[^"]*";',
    'const DEFAULT_GAS_API_URL = ""; // 🧪 檢核副本停用正式試算表同步',
    s,
    count=1
)
s = re.sub(
    r'(<input type="text" id="gasApiUrlInput" )value="[^"]*" ',
    r'\1value="" ',
    s,
    count=1
)
s = s.replace(
    "if (!skipCloud && this.currentUser && this.gasApiUrl) {",
    "if (false && !skipCloud && this.currentUser && this.gasApiUrl) {"
)
s = s.replace(
    "      syncToCloud(debounceMs = 0) {",
    "      syncToCloud(debounceMs = 0) {\n        return Promise.resolve(false); // 🧪 檢核副本全面停用雲端寫入"
)
s = s.replace(
    "      async loadFromCloud(userId) {",
    "      async loadFromCloud(userId) {\n        return false; // 🧪 檢核副本全面停用雲端讀取"
)

# 3. 預設全站解鎖、迷霧全散、教師模式開啟
s = s.replace("this.teacherMode = false;", "this.teacherMode = true;")
s = s.replace(
    "this.teacherApprovals = [false, false, false, false];",
    "this.teacherApprovals = [true, true, true, true];"
)
s = s.replace(
    "this.teacherApprovals = data.teacherApprovals || [false, false, false, false];",
    "this.teacherApprovals = [true, true, true, true];"
)
s = s.replace(
    "this.teacherMode = data.teacherMode !== undefined ? data.teacherMode : false;",
    "this.teacherMode = true;"
)

# 4. Step 1、Step 2、Step 3 驗證開關（預設開啟與學生相同之嚴格防敷衍攔截；可一鍵切換為免驗證直通）
assert "      validateStep1Required() {" in s
assert "      validateStep2Required() {" in s
assert "      validateStep3Required() {" in s

s = s.replace(
    "      validateStep1Required() {",
    '''      toggleDevValidationMode() {
        this.devBypassValidation = !this.devBypassValidation;
        const btn = document.getElementById("devValidationToggleBtn");
        if (btn) {
          if (this.devBypassValidation) {
            btn.style.background = "#0284c7";
            btn.style.borderColor = "#0369a1";
            btn.textContent = "🔓 防敷衍驗證：免驗證直通";
          } else {
            btn.style.background = "#dc2626";
            btn.style.borderColor = "#b91c1c";
            btn.textContent = "🛡️ 防敷衍驗證：嚴格中";
          }
        }
        this.showToast(
          this.devBypassValidation
            ? "🔓 已切換為【免驗證直通】，可自由跳看各步驟畫面！"
            : "🛡️ 已切換為【學生嚴格防敷衍模式】，可直接測試短答與抄襲攔截！",
          2800
        );
      }
      validateStep1Required() {
        if (this.devBypassValidation) return true;
        return this._origValidateStep1Required();
      }
      _origValidateStep1Required() {''',
    1
)

s = s.replace(
    "      validateStep2Required() {",
    '''      validateStep2Required() {
        if (this.devBypassValidation) return true;
        return this._origValidateStep2Required();
      }
      _origValidateStep2Required() {''',
    1
)

s = s.replace(
    "      validateStep3Required() {",
    '''      validateStep3Required() {
        if (this.devBypassValidation) return true;
        return this._origValidateStep3Required();
      }
      devAutoFillCurrent() {
        const idx = this.currentIsland ?? 0;
        const d = CURRICULUM_DATA[idx];
        if (!d || idx >= 4) return;
        if (!state.isTopicSetupComplete()) {
          state.ooWord = "感謝";
          state.ooWordChosen = true;
          state.personRole = "teacher";
          state.personRoleChosen = true;
          this.refreshOoTopicPreview(state.ooWord);
        }
        this.renderTopicGuidanceBanner(idx);
        const sampleStep1 = [
          {
            time: { part1: "充滿歡笑與陽光灑落的小學四年級早晨", part2: "小學四年級成長旅程" },
            place: { part1: "飄著淡淡書香且陽光灑落的明亮自然教室", part2: "自然教室實驗長桌旁" },
            person: { part1: "戴著細框眼鏡又溫柔耐心", part2: "自然科王老師" },
            object: { part1: "被粉筆灰沾染邊角的木頭教鞭", part2: "他低頭耐心示範實驗步驟的專注神情" },
            event: { part1: "每天耐心地一步步帶領我們操作實驗", part2: "在我遇到瓶頸時用溫暖笑容為我打氣加油" }
          },
          {
            time: { part1: "提早十分鐘到班微笑整理教具", part2: "全班討論實驗陷入安靜卡關" },
            place: { part1: "陽光灑落、擺滿燒杯與試管的講台前方" },
            person: { part1: "方正輪廓帶著和藹笑意", part2: "清澈明亮像繁星般閃耀", part3: "整齊烏黑又俐落清爽的短髮", part4: "高大挺拔彷彿大樹般可靠" },
            object: { part1: "嘴角微揚、親切得像春風般的微笑", part2: "彷彿被暖陽包圍一樣格外安心" },
            event: { part1: "細心仔細又絕不馬虎", part2: "熱心主動關懷每位同學" }
          },
          {
            time: { part1: "窗外下著傾盆大雨、空氣微涼的週三放學" },
            place: { part1: "漸漸安靜下來、只剩雨滴拍打聲", part2: "三年級走廊盡頭轉角處" },
            person: { part1: "雙手發抖、額頭直冒冷汗且急得快哭出來", part2: "撐著大傘快步奔來的親切自然老師" },
            object: { part1: "輕輕蹲下身遞給我一條乾爽溫熱的毛巾", part2: "別慌張，雨很快就會停，我們一起慢慢想辦法！" },
            event: { part1: "毫不猶豫伸出援手的溫柔陪伴", part2: "瞬間擦乾眼淚並放下心中大石頭", part3: "彷彿冬日暖陽般的甜甜暖流" }
          },
          {
            time: { part1: "這兩年充滿歡笑、實驗與溫暖陪伴的校園時光" },
            place: { part1: "書桌前那張夾著乾燥楓葉的科學獎狀合照", part2: "總是細心啟發我的良師好榜樣" },
            person: { part1: "容易緊張退縮又不敢舉手", part2: "主動舉起雙手微笑分享自己的觀察心得" },
            object: { part1: "面對失敗時冷靜尋找原因的科學精神", part2: "比閃亮寶石更珍貴的自信與勇氣" },
            event: { part1: "把這份溫暖與耐心繼續傳遞給需要幫助的學弟妹", part2: "像您一樣散發柔和光芒、照亮別人的好榜樣" }
          }
        ];
        const sampleTails = [
          [
            "每當微風拂過窗簾，總會有一道彷彿晨曦般溫柔的身影在我心頭亮起",
            "他用真誠與專業帶領全班探索未知世界，讓我由衷佩服他的教學熱情",
            "彎著腰仔細調整顯微鏡角度、雙眼閃爍著對知識渴望的動人側臉",
            "讓我明白學習不只是背誦課本，而是帶著好奇心勇敢發問與探索"
          ],
          [
            "總能從他俐落的手勢與明亮眼神裡，感受到一股令人安心的沉穩氣場",
            "每當他講到精彩處眉飛色舞，笑起來眼角還會彎成兩道可愛的弧線",
            "不過當同學胡鬧嬉戲時，他微微皺起眉頭的嚴肅模樣也立刻讓全班安靜下來",
            "無論遇到多複雜的疑問，他都會拿著彩色粉筆一步步畫圖講解到大家懂為止"
          ],
          [
            "我的自然實驗報告突然被大雨淋濕糊成一團，整個人呆站在原地不知所措",
            "他二話不說脫下乾爽外套幫我擋雨，還用堅定又溫柔的目光拍肩安撫我",
            "那句低沉又充滿力量的鼓勵像一道暖流穿過胸口，讓我發抖的手漸漸平靜下來",
            "望著他陪我重新謄寫筆記的背影，我的眼眶一陣溫熱，把這份恩情深記心底"
          ],
          [
            "那些在教室裡一起驚呼與歡笑的片刻，早已化成滋養我茁壯成長的珍貴甘霖",
            "以前遇到難題總想轉身逃跑的我，現在學會深呼吸並微笑迎接每一次挑戰",
            "就像一顆埋在心田深處的希望種子，隨著日積月累的努力悄悄長出嫩綠新芽",
            "謝謝您成為我成長途中最明亮的北極星，我一定會帶著您的教導勇敢向前奔跑"
          ]
        ];
        const sampleExtraStep3 = [
          "記得每次分組實驗前，他都會蹲在各組桌旁輕聲叮嚀：「別害怕弄錯，動手觀察就是最棒的開始！」那親切溫柔的嗓音總讓我原本緊張的心情立刻放鬆下來。",
          "每當我對著顯微鏡皺起眉頭時，他總會輕輕調整焦距並笑著指給我看，那雙佈滿粉筆痕跡的雙手讓我心頭湧起一股暖暖的敬意。",
          "離開教室時雨已經轉小，夕陽從雲縫灑在濕漉漉的走廊上，我緊緊抱著重寫好的報告，心裡悄悄發誓要把這份溫暖記一輩子。",
          "現在每當看見學弟妹在走廊上慌張掉眼淚，我也會像老師當年那樣輕輕拍拍他們的肩膀，把這份溫柔的力量一直延續下去！"
        ];
        const curSample1 = sampleStep1[idx] || sampleStep1[0];
        if (!state.guidedSelections[idx]) state.guidedSelections[idx] = {};
        if (!state.elementSelections[idx]) state.elementSelections[idx] = { time: 0, place: 0, person: 0, object: 0, event: 0 };
        ['time', 'place', 'person', 'object', 'event'].forEach(k => {
          const blanksObj = curSample1[k] || {};
          state.guidedSelections[idx][k] = { patternIdx: 0, blanks: { ...blanksObj } };
          const joined = Object.values(blanksObj).join("，");
          state.elementSelections[idx][`${k}_custom`] = joined.length >= 12 ? joined : (joined + "，總是帶著微笑溫柔鼓勵我");
        });
        if (!state.step2ExplicitChosen) state.step2ExplicitChosen = [[false,false,false,false],[false,false,false,false],[false,false,false,false],[false,false,false,false]];
        state.step2ExplicitChosen[idx] = [true, true, true, true];
        if (!state.step2StudentTails) state.step2StudentTails = [{}, {}, {}, {}];
        state.step2StudentTails[idx] = { 0: sampleTails[idx][0], 1: sampleTails[idx][1], 2: sampleTails[idx][2], 3: sampleTails[idx][3] };
        if (!state.pirlsCheckedState) state.pirlsCheckedState = [[false,false,false,false],[false,false,false,false],[false,false,false,false],[false,false,false,false]];
        state.pirlsCheckedState[idx] = [true, true, true, true];
        const draft = this.getCombinedStep2Text(d);
        state.paragraphs[idx] = draft + sampleExtraStep3[idx];
        state.saveState(true);
        this.renderStep1Pickers(d);
        this.renderStep2Sentences(d);
        this.renderStep3Editor(d);
        this.showToast(`⚡ 已一鍵填入【${d.shortName}】達標示範作答（Step 1～3 與 PIRLS 4/4）！`);
      }
      _origValidateStep3Required() {''',
    1
)

# 5. 關閉啟動自動彈出大綱視窗與首次點擊強制全螢幕（方便檢核切換視窗）
s = s.replace("this.openOutlineModal();", "// 🧪 檢核副本：啟動不自動彈出大綱視窗")
s = s.replace("this.setupAutoFullscreenAndScaleLock();", "// 🧪 檢核副本：不強制鎖定全螢幕")

with open(dst_path, "w", encoding="utf-8") as f:
    f.write(s)

print("Generated preview-dev.html (with Anti-Lazy v2 & live validation toggle) successfully!")
