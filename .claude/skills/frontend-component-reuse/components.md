# 元件索引（2026-12 依官方文件整理）

「這個工具」指土地規劃工具：單一 HTML、無 React、CSP 禁止外部腳本。採用前一律再到官方文件核對最新版本。

| 元件 | 解決什麼 | 框架需求 | 授權 | 原生替代做法 | 在這個工具 |
|---|---|---|---|---|---|
| [cmdk](https://github.com/dip/cmdk) | Ctrl/⌘+K 命令面板：搜尋功能、跳頁、執行動作 | React 18（`Command`、`Command.Input`、`Command.List`、`Command.Item`、`Command.Dialog`） | MIT | `<dialog>` + `<input>` + 篩選清單 | 不採用：功能都在左側面板的分區裡，數量不多，目前沒有找不到功能的問題 |
| [Sonner](https://github.com/emilkowalski/sonner) | 堆疊式通知、自動消失、載入狀態 | React（`<Toaster />` + `toast()`） | MIT | `role="status"` 的提示區 | 不採用：已有上方提示列 `#tip`（內容區 `#hint` 是 `role="status"`，有一般／錯誤／成功三種狀態），操作提示需要一直顯示，不適合自動消失 |
| [Floating UI](https://floating-ui.com/docs/computeposition) | 浮層定位：自動翻面、避開畫面邊緣 | 不需要框架（`@floating-ui/dom`：`computePosition(ref, floating, { middleware: [offset(), flip(), shift()] })`、`autoUpdate()`） | MIT | 自己算位置 | 暫不採用：建物的浮動工具列 `#float` 已會在下方放不下時翻到上方、並夾在畫面內；它跟著畫布上的建物而不是 DOM 元素，換成 Floating UI 要另做虛擬參考元素，目前沒有定位錯誤 |
| [NumberFlow](https://github.com/barvian/number-flow) | 數字變化時的滾動動畫 | React／Vue／Svelte／TS-JS（`number-flow`） | MIT | CSS 動畫 | 不採用：面積主要畫在 canvas 上，面積表是精確數值，動畫反而干擾核對 |
| [Embla Carousel](https://www.embla-carousel.com/docs/get-started/module) | 觸控滑動、慣性、循環輪播 | 不需要框架（`EmblaCarousel(viewport, options, plugins)`，需要 viewport／container／slide 結構） | MIT | **CSS `scroll-snap`** | 用原生替代：方案比較在手機上改成左右滑動、停在每一案開頭（`#cmpBody` 的 `scroll-snap`）。不需要循環、自動播放或外掛，原生就夠 |
| [TanStack Table](https://tanstack.com/table/latest/docs/framework/vanilla/quick-start) | 排序、篩選、分頁、分組、欄位控制 | 不需要框架（v9：`@tanstack/table-core` 的 `constructTable({ features, columns, data })`，須自己渲染） | MIT | 自己寫排序 | 不採用：面積表通常只有幾到幾十筆，沒有排序篩選需求；headless 仍要自己畫表格，引入成本大於效益。若日後要排序大量地號，再評估 |
| [dnd kit](https://github.com/clauderic/dnd-kit) | 拖拽排序、看板、卡片移動，含鍵盤與螢幕報讀支援 | 有原生 DOM 版（`@dnd-kit/dom`），也有 React／Vue／Svelte／Solid | MIT | HTML Drag and Drop | 不採用：工具裡的拖曳（移動建物、移動底圖、量測）都在 canvas 上，dnd kit 處理的是 DOM 元素，用不上 |
| [React Dropzone](https://github.com/react-dropzone/react-dropzone) | 檔案拖放上傳、類型與大小限制 | React 18+（`useDropzone`） | MIT | `dragover`／`drop` + `<input type="file" accept>` | 不採用：已有拖放到地圖區匯入檔案（`#main.drop`）與檔案選擇欄位（底圖、SHP 欄位有 `accept` 限制） |
| [DayPicker](https://github.com/gpbl/react-day-picker) | 單日、區間、多日選擇與國際化 | React 16.8+（v10 起套件為 `@daypicker/react`） | MIT | `<input type="date">` | 不採用：工具沒有日期欄位（成果頁日期自動帶入） |
| [Input OTP](https://github.com/guilhermerodz/input-otp) | 驗證碼格子：貼上、自動填入、焦點切換 | React（`OTPInput`、`maxLength`、`render`） | MIT | 單一 `<input autocomplete="one-time-code" inputmode="numeric">` | 不採用：工具沒有登入或驗證碼 |

## 什麼情況要重新評估

- 面積表要支援大量地號的排序、篩選、分頁 → TanStack Table（vanilla）。
- 加入一般 DOM 的浮動選單或提示，且會遇到邊緣遮擋 → Floating UI（`@floating-ui/dom`）。
- 方案清單、建物清單要能拖拽排序，且需要鍵盤操作 → dnd kit（`@dnd-kit/dom`）。
- 功能多到需要搜尋才能找到 → 參考 cmdk 的互動，用 `<dialog>` 原生實作。
