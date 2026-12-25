// 用法：node tools/check-design.js
// 檢查 土地分割工具.html 是否遵守 DESIGN.md：樣式只能用 :root 裡的 Design Tokens，
// 不准直接寫 px、不准寫 style="..."。有違規就列出行號並以代碼 1 結束。
const fs = require('fs');
const file = __dirname + '/../土地分割工具.html';
const lines = fs.readFileSync(file, 'utf8').split('\n');
const problems = [];
let inStyle = false, inRoot = false;
lines.forEach((line, i) => {
  const n = i + 1;
  if (line.includes('<style>')) { inStyle = true; return; }
  if (line.includes('</style>')) { inStyle = false; return; }
  if (inStyle) {
    if (/^\s*:root\s*\{/.test(line)) inRoot = true;
    if (inRoot) { if (/^\s*\}/.test(line)) inRoot = false; return; }   // token 定義區可以寫 px
    if (/^\s*@media/.test(line)) return;                                 // 斷點（CSS 變數不能放進 media query）
    if (/^\s*:root\s*\{.*\}/.test(line)) return;                         // 斷點內覆寫 token
    const code = line.replace(/\/\*.*?\*\//g, '').replace(/var\([^)]*\)/g, '');
    const raw = code.match(/(?<![\w.-])\d*\.?\d+px\b/g);
    if (raw) problems.push(`${n}: 樣式直接寫了 ${raw.join(', ')}，請改用 :root 的 token`);
    const hex = code.match(/#[0-9a-fA-F]{3,8}\b(?![\w-])/g);
    if (hex && !/^\s*#/.test(code.trim()) ) {
      const colors = (code.split('{')[1] || '').match(/#[0-9a-fA-F]{3,8}\b/g);
      if (colors) problems.push(`${n}: 樣式直接寫了顏色 ${colors.join(', ')}，請改用 --color-* token`);
    }
    return;
  }
  if (/\sstyle="/.test(line)) problems.push(`${n}: HTML 有 style="…"，請改用 class（w-2xs…w-xl、grow、pre、full）`);
  const js = line.match(/\.style\.(margin|padding|gap|fontSize|borderRadius|width|height)\w*\s*=\s*['"`][^'"`]*\d+px/);
  if (js) problems.push(`${n}: JS 直接設定 ${js[1]} 的 px，請用 token('--…') 讀取`);
});
if (problems.length) { console.log(problems.join('\n')); console.log(`\n共 ${problems.length} 處不符合 DESIGN.md`); process.exit(1); }
console.log('設計規範檢查通過：樣式全部使用 Design Tokens');
