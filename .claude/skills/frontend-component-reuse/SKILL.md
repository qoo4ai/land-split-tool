---
name: frontend-component-reuse
description: 要在土地規劃工具加新的互動元件（表格排序篩選、浮動選單或提示、通知、拖拽排序、日期選擇、輪播／左右滑動、命令面板、檔案拖放、數字動畫、驗證碼欄位）之前使用。先查專案已有的寫法與瀏覽器原生功能，再評估成熟的開源元件，不要從零手刻底層互動；採用時套 DESIGN.md 的 tokens，並實測手機與鍵盤操作。
---

# 前端元件重用

先讀 `DESIGN.md` 與 `.claude/skills/frontend-design/SKILL.md`。這份 Skill 只管「要不要用現成元件、用哪個、怎麼接」。
元件能力與適用情境的索引在同一資料夾的 `components.md`。

## 這個專案的限制（先看）

- 整個工具是一個 HTML 檔（`土地分割工具.html`），**沒有 React、沒有打包工具、沒有 package.json**。不要為了用元件把它改成框架專案。
- 頁面有 CSP：`default-src 'none'; script-src 'unsafe-inline'`，而且註解寫明「禁止任何對外連線：圖資只留在本機」。
  所以 **不能用 CDN 載入**。要用套件只能把它的瀏覽器版（ESM／IIFE）原始碼內嵌進檔案，並保留授權聲明。
- 因此只有「不依賴 React、能在瀏覽器直接跑」的元件才可能採用；React 專用的元件（cmdk、Sonner、React Dropzone、DayPicker、Input OTP）在這裡只能參考它們的互動設計，自己用原生 HTML／CSS 做到同等效果。

## 判斷流程（照順序）

1. **專案裡已經有嗎？** 先在 `土地分割工具.html` 搜尋類似功能（例如拖放檔案已有 `dragover/drop`、提示已有 `#tip`、浮動工具列已有 `#float`）。已有就沿用、修它，不要再加一套。
2. **瀏覽器原生做得到嗎？** 例如 `<details>` 收合、`<dialog>`、`<input type="date">`、`autocomplete="one-time-code"`、CSS `scroll-snap`、`position: sticky`。原生能做到就用原生，零體積、零授權問題。
3. **原生做不到、而且手刻容易出錯**（大量資料表格的排序篩選、鍵盤可操作的拖拽排序、會撞到畫面邊緣的浮層定位）時，才評估 `components.md` 裡的元件：
   - 有沒有不依賴 React 的版本（vanilla／DOM 套件）？
   - 授權是否允許內嵌（MIT 等）？
   - 內嵌後增加多少檔案大小？值不值得？
   - 它解決的是這個工具「真的遇到的問題」嗎？沒有實際問題就不要加。
4. **決定要用時**，先到官方文件核對「目前版本」的 API（版本常大改，例如 TanStack Table v9 改成 `constructTable` 與 opt-in features），不要照記憶寫。

## 接入規則

- 內嵌的第三方程式碼放在獨立的 `<script>` 區塊，開頭註明套件名稱、版本、來源網址、授權全文或 SPDX 與著作權行。
- 樣式一律改成 `DESIGN.md` 的 tokens（顏色、字級、圓角、間距、尺寸），不要留套件預設的配色或間距；`node tools/check-design.js` 要通過。
- 不改既有元素的 id（程式靠 id 綁事件），不改功能。
- 動畫要尊重 `prefers-reduced-motion`。

## 完成後必做

1. `node test.js`、`node tools/check-design.js` 都通過。
2. 依 frontend-design Skill 渲染桌機 1440×900、手機 390×844 截圖並檢查。
3. 實測互動邊界：
   - **鍵盤**：Tab 能到、Enter／Space 能用、Esc 能關、方向鍵（若適用）能捲動或移動。
   - **觸控**：手機上可點區域 ≥ 44px、滑動不會誤觸地圖拖曳。
   - **邊界**：0 筆、1 筆、最多筆（例如方案比較最多 6 案）、超長名稱。
4. 在 PR 說明寫清楚：用了哪個元件或原生做法、為什麼、沒用的為什麼不用。
