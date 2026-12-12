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
            time: { part1: "柔和的早晨", part2: "四年級時光" },
            place: { part1: "明亮教室", part2: "明亮的實驗桌" },
            person: { part1: "戴著眼鏡的", part2: "自然王老師" },
            object: { part1: "微舊的教鞭", part2: "專注地示範" },
            event: { part1: "耐心地教導", part2: "微笑地鼓勵" }
          },
          {
            time: { part1: "微笑整教具", part2: "討論卡關時" },
            place: { part1: "明亮講台前" },
            person: { part1: "方正親切的臉", part2: "明亮如繁星", part3: "俐落的短髮", part4: "高大如大樹" },
            object: { part1: "親切的微笑", part2: "像暖陽安心" },
            event: { part1: "細心地指導", part2: "熱心地關懷" }
          },
          {
            time: { part1: "大雨的週三" },
            place: { part1: "安靜只剩雨聲", part2: "走廊轉角" },
            person: { part1: "急得快哭出來", part2: "撐傘的老師" },
            object: { part1: "遞來乾爽毛巾", part2: "別慌，我們一起想辦法！" },
            event: { part1: "溫柔陪伴幫忙", part2: "擦乾眼淚安心", part3: "像冬日暖陽" }
          },
          {
            time: { part1: "歡笑的時光" },
            place: { part1: "夾楓葉的獎狀", part2: "啟發我的良師" },
            person: { part1: "緊張不敢舉手", part2: "微笑舉手分享" },
            object: { part1: "冷靜地找原因", part2: "珍貴的勇氣" },
            event: { part1: "傳溫暖給大家", part2: "照亮別人的榜樣" }
          }
        ];
        const sampleTails = [
          [
            "像陽光般亮起",
            "佩服他教學熱情",
            "彎腰調整顯微鏡",
            "鼓勵我勇敢發問"
          ],
          [
            "散發安心的氣場",
            "微笑像彎彎月牙",
            "皺眉讓全班安靜",
            "拿粉筆畫圖講解"
          ],
          [
            "報告淋濕發抖",
            "立刻脫外套擋雨",
            "鼓勵像暖流穿胸",
            "把溫暖銘記在心"
          ],
          [
            "化成成長的甘霖",
            "微笑迎接每次挑戰",
            "像種子長出新芽",
            "感謝您當我北極星"
          ]
        ];
        const sampleExtraStep3 = [
          "他微笑說別怕。",
          "那雙手充滿敬意。",
          "我抱報告。",
          "我微笑傳遞勇氣！"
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
