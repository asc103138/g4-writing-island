---
rdq_version: 1
task: 升級《我最○○的人》雙維度客製引導與雙階段跑題提醒系統
domain: lesson
date: 2026-12-04
status: confirmed
telemetry:
  mode: full
  rounds: 2
  questions: 8
  q4_adopted: 5
  revisions: 0
downstream: self
---

# RDQ 需求規格：《我最○○的人》雙維度客製引導與跑題提醒

## 一句話任務
將 [ocean-writing-adventure/index.html](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/index.html) 升級為「**6 大情感主題 × 5 大對象身分**」全客製寫作系統，加入 **Step 1＋Step 3 雙階段跑題提醒與一鍵自我確認**，並於 [google_sheets_gas_code.js](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/google_sheets_gas_code.js) 同步呈現主題、身分與跑題紀錄。

## ✅ 已確認
- **雙維度選擇閘門（無自由打字）**（Ⅰ、Ⅲ）：大綱後必選 **① 情感主題**（鎖定 **敬佩、感謝、喜歡、難忘、欣賞、想念** 6 類）與 **② 對象身分場域**（**家人長輩、校園師長、同學朋友、校外社區人物、遠方／久別親友** 5 類）。
- **四段全層級交叉客製**（Ⅲ）：依「主題 × 身分」動態驅動 **起、承、轉、合** 四站之提問、填空句框（`guidedFrames`）、成語詞庫（`words`）、參考晶片（`chips`）、Step 2 連接句骨架與修辭、Step 3 PIRLS 四層與高分範文（`peer`），為**下個班級／下次作文啟用**，可直接重構句框。
- **雙階段跑題偵測與控管**（Ⅲ）：於 **Step 1 填寫時即時提醒 ＋ Step 3 完稿複檢**，偵測三大歪樓：**① 情感錯位**、**② 段落任務跑偏**（第 2 段寫成整件故事／第 4 段未點題）、**③ 對象身分與場景衝突**（校外或遠方親友卻寫校園場景）；採 **「一鍵自我確認」**（勾選「我已重讀並確認有扣緊《我最○○的人》」即可送出，防略過但不硬退）。
- **既有關卡與相容保留**（Ⅰ）：保留防敷衍 v2、預設 GAS 網址、座號隱私隔離與四上適齡審查，並同步 [preview-dev.html](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/preview-dev.html)。

## ❓ 假設（未確認，已採預設值，隨時可推翻）
- **資料持久化欄位** → 新增 `state.personRole` 與 `state.offTopicWarnings`（紀錄各段曾觸發之提醒類型與是否帶提醒確認送出）存入 `localStorage` 與 GAS JSON。
- **Step 1 即時提醒呈現** → 於各格輸入失焦或切換步驟時，在該格下方或區塊頂部顯示柔和黃色提醒卡（不阻擋進 Step 2）；「一鍵自我確認」核取方塊設在 **Step 3 送出前**（需與 PIRLS 4/4 一併勾選）。
- **推送節奏** → 本機完成實作並通過 **ego lite** 實測後回報，待您檢視確認再一併推送 GitHub Pages（含前次預設網址防呆修正）。

## ➕ 已採納（象限Ⅳ）
- **24 組具體修補引導句**：為 **6 主題 × 4 段落** 各附 1 句具體修改建議於跑題提醒卡中。
- **第 2 段專屬外貌規則**：第 2 段（承）改檢核外貌／神態／特質描寫，不硬追情感關鍵詞，降低假警報。
- **試算表批閱版整合**：更新 [google_sheets_gas_code.js](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/google_sheets_gas_code.js)，於「教師批閱閱讀版」顯示「**最○○的人（對象身分）**」標籤與「**帶跑題提醒送出**」註記（需老師重新部署新版本生效）。

## ❌ 排除項（明確不做）
- **關閉自由輸入自訂詞語**（鎖定 6 大正向主題）。
- **不實作**「漏掉主角變流水帳」獨立偵測規則（聚焦上述三大歪樓）。
- **不加**切換主題時的「保護確認彈窗」、**不做**詞庫「常用詞／進階成語」分級標籤。
- 不更動主專案《考試前後》`index.html` 與 3D 海洋場景模型。

## 📋 一段式需求規格
針對 [ocean-writing-adventure/index.html](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/index.html) 進行雙維度客製引導與跑題提醒重構：大綱完成後強制執行 **6 大正向主題（敬佩、感謝、喜歡、難忘、欣賞、想念；移除自由輸入框）× 5 大對象身分（家人長輩、校園師長、同學朋友、校外社區人物、遠方／久別親友）** 兩步選擇，寫入 `state.ooWord` 與 `state.personRole`，全面改寫起承轉合四站之主題羅盤、Step 1 填空句框（`guidedFrames`）、逐格提問、成語詞庫（`words`）、參考晶片（`chips`）、各主題範文（`peer`）、Step 2 連接句骨架與修辭方向、Step 3 PIRLS 四層檢核。同步建置純前端規則式「雙階段跑題提醒引擎」：於 **Step 1 即時提示＋Step 3 完稿複檢** 偵測「情感錯位、段落任務跑偏、身分場景衝突」三類問題（第 2 段採外貌／神態／特質專屬規則防誤判），提醒卡附上 **6×4＝24 組具體修補引導句**，Step 3 若觸發提醒須勾選「一鍵自我確認」方可送出且將觸發／確認紀錄寫入 `state.offTopicWarnings` 同步上雲。同步更新 [sync_preview.py](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/sync_preview.py)、[preview-dev.html](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/preview-dev.html) 與 [google_sheets_gas_code.js](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/google_sheets_gas_code.js)（「教師批閱閱讀版」顯示主題、對象身分與跑題提醒標記）；不加入切換主題彈窗、不做詞庫難度分級、不做主角漏提偵測、不動《考試前後》與 3D 模型。完稿後須通過四上適齡審查、`node --check` 與 **ego lite (`ego-browser`)** 實機驗證。

## ✔ 驗收條件
- [ ] 大綱後必選 **6 主題（無自由打字）× 5 身分**，四站句框、詞庫、`chips`、Step 2 連接句與範文皆精準連動、零校園錯位
- [ ] Step 1 即時與 Step 3 複檢可準確辨識三類跑題並顯示對應修補引導句；第 2 段認真寫外貌不被誤判；Step 3 須勾「一鍵自我確認」才可送出
- [ ] [google_sheets_gas_code.js](file:///g:/我的雲端硬碟/115四上作文/ocean-writing-adventure/google_sheets_gas_code.js) 於「教師批閱閱讀版」正確呈現主題、對象身分與跑題確認註記
- [ ] `node --check` 0 錯誤，且 **ego lite** 實測多組「主題 × 身分」與跑題確認全流程通過
