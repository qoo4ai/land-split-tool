---
name: frontend-design
description: 新增或修改土地規劃工具（土地分割工具.html）的任何畫面、樣式、版面時使用。先讀 DESIGN.md，只用 Design Tokens，改完實際渲染截圖檢查對齊、留白、層級與手機版，有問題自己修正。
---

# 前端設計規範與視覺檢查

這個專案的畫面全部在 `土地分割工具.html`（單一檔案、沒有外部函式庫、CSP 禁止對外連線）。

## 動手前

1. 讀 `DESIGN.md`（全文）。
2. 看 `土地分割工具.html` 開頭 `<style>` 的 `:root`，確認有哪些 token。
3. 需要的值沒有 token：先在 `:root` 新增（符合 DESIGN.md 的刻度），並在 DESIGN.md 補一行說明，再使用。

## 寫樣式的規則

- 間距、字級、圓角、元件尺寸、顏色一律 `var(--…)`；不准直接寫 px、色碼，也不准 `style="…"`。
- 輸入框寬度用 `w-2xs`／`w-xs`／`w-sm`／`w-md`／`w-lg`／`w-xl`；版面輔助用 `.grow`、`.pre`、`.full`、`.row.tight`。
- JS 要用間距時：`token('--space-03')`。
- 斷點只有一個 `@media`（見 DESIGN.md 第 7 節），不要新增。
- 不改功能、不改元素 id（程式靠 id 綁定事件）。

## 改完一定要做

1. `node test.js` → 要印出「合成案例全部通過」。
2. `node tools/check-design.js` → 要印出「設計規範檢查通過」。
3. 渲染截圖（用手邊有的瀏覽器工具，例如 Playwright MCP）：
   - 開 `土地分割工具.html`（file:// 或 `npx serve .`）。
   - 視窗 1440×900 截一張、390×844 截一張。
   - 要看有地塊時的畫面，在頁面執行：
     ```js
     const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
     const O = [302000, 2770000];
     load(toDxf([R(0, 0, 60, 40), R(60, 0, 40, 40), R(0, 40, 100, 30)]
       .map((p, i) => ({ name: '範例' + i, color: '#cfe3ff', poly: p.map(q => [q[0] + O[0], q[1] + O[1]]) }))));
     document.querySelectorAll('#side details').forEach(d => d.open = true);
     ```
     再把 `#side` 往下捲，分段截圖；必要時點「成果頁」看列印版。
   - 在頁面執行這段找出超出面板的元素與太小的按鈕：
     ```js
     const s = document.querySelector('#side').getBoundingClientRect();
     [[...document.querySelectorAll('#side *')].filter(e => e.offsetParent && e.getBoundingClientRect().right > s.right + 1).map(e => e.id || e.tagName),
      [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < (innerWidth <= 800 ? 44 : 32)).map(b => b.id || b.textContent)]
     ```
4. 看截圖逐項檢查 DESIGN.md 第 9 節第 4 點；有問題就修、重跑 1–4。
5. 回報時附上改前／改後截圖重點，以及兩個檢查指令的結果。截圖檔（*.png）已被 .gitignore 排除，不要提交。
