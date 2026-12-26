# 土地規劃工具 設計規範（DESIGN.md）

改任何畫面之前先讀這份。所有尺寸、間距、字級、圓角、顏色都只能用
`土地分割工具.html` 開頭 `:root` 裡的 Design Tokens，不要在別處直接寫 px 或色碼。
`node tools/check-design.js` 會檢查這件事。

## 1. 為什麼選這套

這個工具是給承辦人在桌機上處理地籍圖、面積表和分割方案用的：資訊密、欄位多、
要精準對齊；但現場也會用手機或平板看圖、量測。依照 6 套官方規範的定位：

| 規範 | 適合 | 用在這裡 |
|---|---|---|
| **IBM Carbon** | 資訊密集的企業工具 | **主體系**：間距刻度、8px 單位、對齊與密度原則 |
| Microsoft Fluent 2 | 效率工具 | 圓角級距、4px 細部對齊、觸控 44px |
| Apple HIG | 手機 | 觸控 44pt、safe area、漸進揭露（`<details>`） |
| Material Design 3 | 跨裝置響應式 | 斷點對照（compact／medium／expanded） |
| Ant Design | 後台、看板 | 8 的倍數、欄位間距 16+8n 的想法 |
| Atlassian | 多頁面一致性 | 間距三段用法（小／中／大） |

不混用多套間距刻度：**間距只用 Carbon 的刻度**，其他規範只拿來補 Carbon 沒講的部分
（觸控尺寸、圓角、斷點）。

來源（皆為官方文件）：
- Carbon Spacing：https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview
- Carbon 2x Grid：https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview
- Fluent 2 Layout：https://fluent2.microsoft.design/layout
- Apple HIG Layout：https://developer.apple.com/design/human-interface-guidelines/layout
- Material 3 / Android 視窗尺寸級距：https://developer.android.com/develop/ui/views/layout/use-window-size-classes
- Ant Design Layout：https://ant.design/docs/spec/layout
- Atlassian Spacing：https://atlassian.design/foundations/spacing

## 2. 間距刻度（Carbon）

| Token | 值 | 用途 |
|---|---|---|
| `--space-01` | 2px | 表格緊密格線、摘要列上下 |
| `--space-02` | 4px | 圖示與文字、浮動工具列按鈕之間、緊密欄位組（`.row.tight`） |
| `--space-03` | 8px | **預設**：同一列欄位之間、列與列之間、按鈕群組 |
| `--space-04` | 12px | 卡片內距、提示列左右、展開區塊底部 |
| `--space-05` | 16px | 面板內距、頁面邊緣、比較頁卡片之間 |
| `--space-06` | 24px | 大按鈕左右內距 |
| `--space-07` | 32px | 主要區塊之間（目前少用） |
| `--space-08` | 40px | 預留 |

原則：
- **越相關越近**（Carbon、Fluent）：同一組欄位用 `--space-02`，一般欄位 `--space-03`，不同區塊用 `<details>` 分隔加 `--space-04`。
- 不要用分隔線代替間距；只有 `<details>` 區塊之間保留一條細線。
- 不准出現刻度以外的值（6px、10px、14px…）。

## 3. 欄位與對齊

- 左側面板寬 `--size-side`（384px = 48×8），內距 `--space-05`，內容寬 352px。
- 每一列是 `.row`：flex、自動換行、垂直置中、`gap: --space-03`。
- 文字靠左、數字欄靠右（表格第一欄靠左，其餘靠右）。
- 按鈕、輸入框、下拉選單同高（桌機 `--size-control-md` 40px，觸控 `--size-touch` 44px），排在同一列時頂端與底邊對齊。
- 輸入框寬度只能用：`w-2xs` 56、`w-xs` 64、`w-sm` 80、`w-md` 96、`w-lg` 128（預設）、`w-xl` 256。
- 標籤和它的輸入框要用 `<label>` 包在一起，換行時才不會被拆開。
- 一列放不下時，先檢查是不是標籤太長；可以把說明文字用 `<span class="full">` 單獨放一行，不要縮小字級硬塞。
- 版面輔助 class：`.grow`（佔滿剩餘空間）、`.pre`（保留換行）、`.full`（獨佔一行）。

## 4. 字級與視覺層級

| Token | 值 | 用途 |
|---|---|---|
| `--type-01` | 12px | 晶片、卡片摘要、成果頁（紙面）內文與表格 |
| `--type-02` | 14px | 表格、地圖浮動工具列、手機提示列、檔案選擇 |
| `--type-03` | 16px | **內文、按鈕、輸入框**（手機也是 16px，避免 iOS 自動放大） |
| `--type-04` | 20px | 頁首標題、首頁主要按鈕、成果頁標題 |

層級靠這三件事表達，依序使用：位置（重要的放上面、左邊）→ 粗細（`<summary>`、`<b>` 用粗體）→ 顏色
（主要動作 `button.primary` 用 `--color-primary`；說明文字 `<small>` 用 `--color-text-muted`）。
不要用額外字級做層級。每個畫面區塊只放一個 `primary` 按鈕。

## 5. 圓角、邊框、陰影

- `--radius-sm` 4px：按鈕、輸入框、下拉選單（Fluent 2 medium）。
- `--radius-md` 8px：卡片、比較頁區塊、地圖浮動工具列。
- `--radius-pill`：晶片（`.chip`）。
- 邊框：`--border-thin` 1px；手機面板頂端 `--border-thick` 2px；拖放提示 `--border-focus` 4px。
- 陰影只有地圖上的浮動工具列用 `--shadow-float`。

## 6. 顏色

只用 `--color-*`。主色 `--color-primary`（#1f5fbf）只給選取中的模式、主要按鈕、選取外框。
狀態色固定成對：提示（warn）、錯誤（bad）、成功（ok）各有背景／邊框／文字三個 token。
地圖畫布裡的地塊色、線條色由程式依資料決定，不在此限。

## 7. 斷點與響應式

| 範圍 | 版面 | 對照 |
|---|---|---|
| > 800px 且非觸控平板 | 桌機：左側面板 + 右側地圖 | Carbon lg 以上、M3 expanded |
| ≤ 800px，或觸控裝置 ≤ 1100px | 手機／平板：地圖在上（56%）、面板在下 | M3 compact／medium、Carbon sm／md |

- CSS 變數不能用在 media query，所以斷點只寫在這一個 `@media`，不要另開新斷點。
- 斷點內可以覆寫 token（例：手機 `--size-tip: 72px`）。
- 手機版：所有可點元件至少 `--size-touch` 44px（HIG／Fluent）；底部內距加 `env(safe-area-inset-bottom)`。
- 功能不因螢幕大小改變（HIG）：手機只改排列，不藏功能。

## 8. 例外（不套螢幕 token 的地方）

- 成果頁 `#paper` 用 A4 的 mm（210mm、12mm、186mm），因為比例尺要準。
- 地圖畫布（canvas）上的字級與線寬由繪圖程式依縮放計算。
- 浮動工具列的定位用 JS 計算，但與邊緣的距離用 `token('--space-03')` 讀 token。

## 9. 改畫面後的檢查流程

1. 先讀這份 DESIGN.md，需要新值時**先新增 token**，再使用。要加新的互動元件（表格、浮層、通知、拖拽、輪播…）時，另讀 `.claude/skills/frontend-component-reuse/SKILL.md`。
2. `node test.js`（功能測試）與 `node tools/check-design.js`（樣式只用 token）都要通過。
3. 實際渲染截圖：桌機 1440×900、手機 390×844 各一張；需要時載入一份範例圖（見 `.claude/skills/frontend-design/SKILL.md`）。
4. 對照截圖檢查：
   - 同一列的按鈕、輸入框是否等高、對齊；
   - 有沒有一個欄位或按鈕孤零零地換到下一行；
   - 左側面板與手機版有沒有水平捲軸或超出邊界的元素；
   - 手機上的按鈕是否 ≥ 44px；
   - 主要按鈕是否只有一個、說明文字是否比內文淡。
5. 發現問題就修正、重跑 2–4，直到沒問題。
