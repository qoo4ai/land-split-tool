// 用法：node test.js [本機.dxf]　— 只印數量與面積，不印圖面內容
const fs = require('fs');
const assert = require('assert');
const html = fs.readFileSync(__dirname + '/土地分割工具.html', 'utf8');
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const G = new Function(core + ';return {findFaces,signedArea,sides,depthOf,areaWithin,distForArea,offsetLine,splitPolygon,parseDxf,toDxf,toCsv,toShp,to97,shift,zipStore,toPlan,parsePlan,mergePolygons,cutsAfterMerge,buildingLot,rectOptions,rectsOverlap,placeBuilding,nearestSide,parseShp,datumOffset,imgToWorld,worldToImg,solveImg,turnImg,parseProject,lotNeed,bNeed,buildingStatus,rotateRect,snapRect,rectAt,resizeRect,fitInside,cutForBuilding,lotStats,planStats,niceScale}')();
const near = (a, b, e = 0.01) => assert(Math.abs(a - b) < e, `${a} != ${b}`);
const ring = pts => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);
const total = ps => ps.reduce((s, p) => s + G.signedArea(p), 0);

// 100×50 矩形（大座標），底邊中間多一個節點
const O = [200000, 2500000];
const rect = [[0, 0], [40, 0], [100, 0], [100, 50], [0, 50]].map(p => [p[0] + O[0], p[1] + O[1]]);
const [face] = G.findFaces(ring(rect));
near(G.signedArea(face), 5000);
const sides = G.sides(face);
assert.strictEqual(sides.length, 4);
const bottom = sides.find(s => Math.abs(s.a[1] - O[1]) < 1e-6 && Math.abs(s.b[1] - O[1]) < 1e-6);
near(bottom.length, 100);
near(G.depthOf(face, bottom), 50);
near(G.areaWithin(face, bottom, 10), 1000);
near(G.distForArea(face, bottom, 1234), 12.34, 0.001);
const cut = G.splitPolygon(face, ...G.offsetLine(bottom, 10), false);
assert.strictEqual(cut.pieces.length, 2);
assert.deepStrictEqual(cut.pieces.map(p => Math.round(G.signedArea(p))).sort((a, b) => a - b), [1000, 4000]);

// 凹形（U 字）：一條線切成三塊，總面積不變
const U = G.findFaces(ring([[0, 0], [30, 0], [30, 30], [20, 30], [20, 10], [10, 10], [10, 30], [0, 30]]))[0];
const u = G.splitPolygon(U, [-5, 20], [35, 20], false);
assert.strictEqual(u.pieces.length, 3);
near(total(u.pieces), G.signedArea(U));
// 畫線只切到畫的範圍
assert.strictEqual(G.splitPolygon(U, [-5, 20], [15, 20], true).pieces.length, 2);
// 沒穿過土地就不切
assert.strictEqual(G.splitPolygon(U, [-5, 20], [5, 20], true).pieces.length, 1);
// 線剛好通過轉角
near(total(G.splitPolygon(face, rect[0], rect[3], false).pieces), 5000);

// 匯出 DXF 再匯入，區塊與面積不變
const parts = cut.pieces.map((poly, i) => ({ name: i ? '停車場' : '=1+1', color: '#cfe3ff', poly }));
const back = G.parseDxf(G.toDxf(parts));
const again = G.findFaces(back.segs);
assert.strictEqual(again.length, 2);
near(total(again), 5000);
assert(back.texts.some(x => x.t === '停車場'));
// 方案檔存讀一致，壞檔要拒絕
const plan = G.parsePlan(G.toPlan(parts, [{ side: bottom, dist: 10 }], back.texts));
assert.deepStrictEqual(plan.parcels, parts);
near(plan.cuts[0].dist, 10);
assert.throws(() => G.parsePlan('{}'));
assert.throws(() => G.parsePlan(G.toPlan([{ name: 'x', color: 'red', poly: face }], [], [])));
assert(G.toCsv(parts).includes("\"'=1+1\""));

// 合併：左右兩塊（共用邊上有一方多一個轉折點）
const L1 = [[0, 0], [10, 0], [10, 5], [10, 10], [0, 10]];
const R1 = [[10, 0], [30, 0], [30, 10], [10, 10]];
const m = G.mergePolygons([L1, R1]);
near(G.signedArea(m.poly), 300);
near(m.seams.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0), 10);
// 合併後以左邊平移 15，跨過原地界
const left = G.sides(m.poly).find(s => s.a[0] === 0 && s.b[0] === 0);
near(G.areaWithin(m.poly, left, 15), 150);
assert.strictEqual(G.splitPolygon(m.poly, ...G.offsetLine(left, 15), false).pieces.length, 2);
// 分割過的兩塊可併回原狀
near(G.signedArea(G.mergePolygons(cut.pieces).poly), 5000);
// 平移分割後再把兩塊併回去：那條平移標示要跟著消失；併的是別的鄰地就保留
const mark = { side: bottom, dist: 10 };
assert.strictEqual(G.cutsAfterMerge([mark], G.mergePolygons(cut.pieces).poly).length, 0);
const nb = [[100, 0], [130, 0], [130, 50], [100, 50]].map(p => [p[0] + O[0], p[1] + O[1]]);
const upper = cut.pieces.find(p => Math.round(G.signedArea(p)) === 4000);
assert.strictEqual(G.cutsAfterMerge([mark], G.mergePolygons([upper, nb]).poly).length, 1);
// 基準邊被併進去也一樣拿掉
const below = [[0, -20], [100, -20], [100, 0], [0, 0]].map(p => [p[0] + O[0], p[1] + O[1]]);
const lower = cut.pieces.find(p => Math.round(G.signedArea(p)) === 1000);
assert.strictEqual(G.cutsAfterMerge([mark], G.mergePolygons([lower, below]).poly).length, 0);
// 不相鄰、只碰一角：拒絕
const box = (x, y) => [[x, y], [x + 10, y], [x + 10, y + 10], [x, y + 10]];
assert.strictEqual(G.mergePolygons([box(0, 0), box(20, 0)]), null);
assert.strictEqual(G.mergePolygons([box(0, 0), box(10, 10)]), null);
// 方案檔保留原地界，舊版方案檔也能開
assert.strictEqual(G.parsePlan(G.toPlan(parts, [], [], m.seams)).seams.length, m.seams.length);

// 建地：左邊是斜的梯形地，底邊為基準
const Z = { front: 0, back: 0, left: 0, right: 0 }, S = (f, b, l, r) => ({ front: f, back: b, left: l, right: r });
const T = G.findFaces(ring([[0, 0], [100, 0], [100, 60], [30, 60]]))[0];
const base = G.sides(T).find(s => s.a[1] === 0 && s.b[1] === 0);
const lot = G.buildingLot(T, base, 20, 30, Z, false);
assert.strictEqual(lot.pieces.length, 2);
assert.strictEqual(G.sides(lot.pieces[0]).length, 4);
near(G.signedArea(lot.pieces[0]), (35 + 20) / 2 * 30, 0.5);
near(total(lot.pieces), G.signedArea(T), 0.5);
near(G.signedArea(G.buildingLot(T, base, 20, 30, Z, true).pieces[0]), 600, 0.5);
// 四邊都退 2：靠直角側（另一端），建地 24×34
const e2 = G.buildingLot(T, base, 20, 30, S(2, 2, 2, 2), true);
near(G.signedArea(e2.pieces[0]), 24 * 34, 0.5);
// 靠斜邊側：建物到斜邊的垂直距離要 ≥ 2，所以左緣在 16+√5
const s2 = G.buildingLot(T, base, 20, 30, S(2, 2, 2, 2), false);
near(s2.building.rect[0][0], 16 + Math.sqrt(5), 0.02);
near(G.signedArea(s2.pieces[0]), ((16 + Math.sqrt(5) + 22) + (16 + Math.sqrt(5) + 22 - 17)) / 2 * 34, 1);
// 前後左右不同：站在底邊面向土地看，左＝世界座標的 x 較小側。靠起點端時左退縮決定建物離斜邊多遠
const lr = G.buildingLot(T, base, 20, 30, S(1, 1, 6, 0), false);
const lr2 = G.buildingLot(T, base, 20, 30, S(1, 1, 0, 6), false);
assert(lr.building.rect[0][0] > lr2.building.rect[0][0] + 5);
// 前退縮 5：建物離底邊 5
near(G.buildingLot(T, base, 20, 30, S(5, 0, 0, 0), true).building.rect[0][1], 5);
// 深度等於整塊地、面寬等於整塊地
assert.strictEqual(G.buildingLot(T, base, 20, 60, Z, true).pieces.length, 2);
assert.strictEqual(G.buildingLot(face, bottom, 100, 50, Z, false).pieces.length, 1);
// 放不下
assert.strictEqual(G.buildingLot(T, base, 20, 61, Z, false), null);
assert.strictEqual(G.buildingLot(T, base, 90, 60, Z, false), null);
assert.strictEqual(G.buildingLot(face, bottom, 98, 48, S(2, 2, 2, 2), false), null);
// 建物存檔、匯出 DXF 後再匯入不會變成地界
assert.strictEqual(G.parsePlan(G.toPlan(parts, [], [], [], [lot.building], { bcr: 60, far: 180 })).zoning.far, 180);
assert.strictEqual(G.parsePlan(G.toPlan(parts, [], [], [], [lot.building])).buildings.length, 1);
assert.throws(() => G.parsePlan(G.toPlan(parts, [], [], [], [], { bcr: -5 })));
const lotParts = lot.pieces.map(poly => ({ name: 'x', poly }));
assert.strictEqual(G.findFaces(G.parseDxf(G.toDxf(lotParts, [lot.building])).segs).length, 2);
assert(G.toCsv(parts, { bcr: 60, far: 180 }).includes('建築面積上限'));

// 可建長方形：100×50 退縮 2 → 96×46；指定面寬 30 → 深度 46；指定深度 20 → 面寬 96
const ro = G.rectOptions(face, bottom, S(2, 2, 2, 2), false);
near(ro.w, 96, 0.5); near(ro.d, 46, 0.5);
near(ro.depthFor(30), 46, 0.5); near(ro.widthFor(20), 96, 0.5);
assert.strictEqual(ro.depthFor(99), 0);
// 梯形：最大長方形必須通過精確條件（用獨立的取樣檢查距離）
const rt = G.rectOptions(T, base, S(3, 1, 4, 2), false);
const distTo = (pt) => Math.min(...T.map((a, i) => { const b = T[(i + 1) % T.length], e = [b[0] - a[0], b[1] - a[1]]; const k = Math.max(0, Math.min(1, ((pt[0] - a[0]) * e[0] + (pt[1] - a[1]) * e[1]) / (e[0] * e[0] + e[1] * e[1]))); return Math.hypot(pt[0] - a[0] - k * e[0], pt[1] - a[1] - k * e[1]); }));
let minD = Infinity;
for (let k = 0; k <= 40; k++) for (const [a, b] of rt.rect.map((p, i) => [p, rt.rect[(i + 1) % 4]])) minD = Math.min(minD, distTo([a[0] + (b[0] - a[0]) * k / 40, a[1] + (b[1] - a[1]) * k / 40]));
assert(minD >= 1 - 0.01, 'min distance ' + minD);  // 最小退縮為後邊的 1
assert(G.signedArea(T) > rt.w * rt.d);


// 在土地內直接放建物：貼邊、退縮、重疊都要擋下來
{
  const sq = G.findFaces(ring([[0, 0], [30, 0], [30, 20], [0, 20]].map(p => [p[0] + O[0], p[1] + O[1]])))[0];
  const bot = G.sides(sq).find(s => Math.abs(s.a[1] - s.b[1]) < 1e-6 && s.a[1] < O[1] + 1);
  const S0 = { front: 0, back: 0, left: 0, right: 0 };
  const c = (x, y) => [O[0] + x, O[1] + y];
  const ok = G.placeBuilding(sq, bot, c(10, 8), 10, 6, S0, []);
  assert.strictEqual(ok.err, null);
  near(Math.abs(G.signedArea(ok.rect)), 60);
  assert.strictEqual(G.placeBuilding(sq, bot, c(2, 8), 10, 6, S0, []).err, 'bounds');          // 超出左界
  assert.strictEqual(G.placeBuilding(sq, bot, c(10, 8), 10, 6, { front: 6, back: 0, left: 0, right: 0 }, []).err, 'bounds'); // 前退縮
  assert.strictEqual(G.placeBuilding(sq, bot, c(14, 8), 10, 6, S0, [ok.rect]).err, 'overlap'); // 重疊
  assert.strictEqual(G.placeBuilding(sq, bot, c(20, 8), 10, 6, S0, [ok.rect]).err, null);       // 剛好貼邊不算重疊
  assert.strictEqual(G.rectsOverlap(ok.rect, ok.rect), true);
  { const ns = G.nearestSide(sq, c(15, 1)); near(ns.a[1], O[1]); near(ns.b[1], O[1]); }
  assert.strictEqual(G.parsePlan(G.toPlan([{ name: 'a', color: '#cfe3ff', poly: sq }], [], [], [], [{ ...ok, w: 10, d: 6, floors: 3 }])).buildings[0].floors, 3);
  assert.strictEqual(G.parsePlan(G.toPlan([{ name: 'a', color: '#cfe3ff', poly: sq }], [], [], [], [{ ...ok, w: 10, d: 6 }])).buildings[0].floors, 1);
}
// SHP：長度欄位、外環順時針、面積欄位
{
  const f = G.toShp(parts), v = new DataView(f.shp.buffer), x = new DataView(f.shx.buffer), d = new DataView(f.dbf.buffer);
  assert.strictEqual(v.getInt32(24) * 2, f.shp.length);
  assert.strictEqual(x.getInt32(24) * 2, f.shx.length);
  assert.strictEqual(d.getUint32(4, true), 2);
  assert.strictEqual(f.dbf.length, d.getUint16(8, true) + 2 * d.getUint16(10, true) + 1);
  for (let i = 0; i < 2; i++) {
    const c = x.getInt32(100 + 8 * i) * 2 + 8, n = v.getInt32(c + 40, true);
    const ring = Array.from({ length: n }, (_, k) => [v.getFloat64(c + 48 + 16 * k, true), v.getFloat64(c + 56 + 16 * k, true)]);
    assert.deepStrictEqual(ring[0], ring[n - 1]);
    near(G.signedArea(ring.slice(0, -1)), -G.signedArea(parts[i].poly));
  }
  if (process.env.SHP_OUT) fs.writeFileSync(process.env.SHP_OUT, G.zipStore(Object.entries(f).map(([e, b]) => ['測試.' + e, b])));
}
// TWD67 → TWD97：對照 pyproj 的結果，且不改到原資料
{
  const src = [{ name: 'a', poly: [[332780.13, 2749592.17]] }], [out] = G.to97(src);
  near(out.poly[0][0], 333608.719, 0.001); near(out.poly[0][1], 2749385.255, 0.001);
  near(src[0].poly[0][0], 332780.13);
}
// 套圖微調：整體平移且不改原資料
{
  const src = [{ name: 'a', poly: [[333721.28, 2749471.92]] }], [out] = G.shift(src, 3, 3);
  near(out.poly[0][0], 333724.28, 0.001); near(out.poly[0][1], 2749474.92, 0.001);
  near(src[0].poly[0][0], 333721.28);
}
// SHP 讀回、座標系判斷、底圖定位
{
  const back = G.parseShp(G.toShp([{ name: 'a', poly: face }]).shp.buffer);
  assert.strictEqual(back.length, 1);
  assert.strictEqual(back[0].length, face.length + 1);
  near(Math.abs(G.signedArea(back[0].slice(0, -1))), 5000);
  assert.throws(() => G.parseShp(new ArrayBuffer(200)));
  assert.deepStrictEqual(G.datumOffset(back, face), [0, 0]);
  const moved = back.map(r => r.map(([x, y]) => [x + 828.589, y - 206.915]));
  assert.deepStrictEqual(G.datumOffset(moved, face), [-828.589, 206.915]);

  // 已知縮放 0.25、轉 30°：由兩點解回，第三點也要一致
  const k = 0.25, r = Math.PI / 6, t0 = { a: k * Math.cos(r), b: k * Math.sin(r), tx: O[0], ty: O[1] };
  const p1 = [100, 200], p2 = [900, 650], p3 = [400, 30];
  const t = G.solveImg(p1, G.imgToWorld(t0, p1), p2, G.imgToWorld(t0, p2));
  [0, 1].forEach(i => near(G.imgToWorld(t, p3)[i], G.imgToWorld(t0, p3)[i], 1e-6));
  [0, 1].forEach(i => near(G.worldToImg(t, G.imgToWorld(t, p3))[i], p3[i], 1e-6));
  assert.strictEqual(G.solveImg(p1, [0, 0], [101, 200], [50, 0]), null);
  const u = G.turnImg(t, p3, 2, 90); // 軸心不動、倍率與角度正確
  [0, 1].forEach(i => near(G.imgToWorld(u, p3)[i], G.imgToWorld(t, p3)[i], 1e-6));
  near(Math.hypot(u.a, u.b), 2 * k, 1e-9);
  near(Math.atan2(u.b, u.a) * 180 / Math.PI, 120, 1e-6);
}
// 專案檔檢查
{
  const plan = G.toPlan([{ name: 'a', color: '#cfe3ff', poly: face }], [], [], [], [], { bcr: 0, far: 0 });
  const img = { type: 'image/png', data: 'AAAA', t: { a: 1, b: 0, tx: 2, ty: 3 } };
  const make = extra => JSON.stringify({ kind: 'land-project', name: 'n', plan, img, refRings: [], ...extra });
  assert.strictEqual(G.parseProject(make()).img.t.ty, 3);
  assert.strictEqual(G.parseProject(make({ img: null })).img, null);
  for (const bad of [{ kind: 'x' }, { plan: '{}' }, { refRings: [[[1, 'a'], [2, 3]]] }, { img: { ...img, type: 'text/html' } }, { img: { ...img, t: { a: 0, b: 0, tx: 0, ty: 0 } } }])
    assert.throws(() => G.parseProject(make(bad)));
}
// 建物規劃：所需土地、切地、位置檢查
{
  near(G.lotNeed(300, 1200, 0.6, 2), 600);
  near(G.lotNeed(300, 450, 0.5, 2), 600);
  assert.strictEqual(G.lotNeed(300, 450, 0, 0), 0);
  const sb = { front: 0, back: 0, left: 0, right: 0 };
  const strip = [[0, 0], [100, 0], [100, 6], [0, 6]];
  assert.strictEqual(G.fitInside(strip, G.sides(strip)[0], 20, 15, sb, []), null); // 深度只有 6 m
  const fit = G.fitInside(face, bottom, 20, 15, { ...sb, front: 3 }, []);
  const parcels = [{ poly: face }];
  assert.strictEqual(G.buildingStatus(fit, parcels, [], { ...sb, front: 3 }).err, null);
  assert.strictEqual(G.buildingStatus(fit, parcels, [], { ...sb, front: 5 }).err, 'bounds');
  assert.strictEqual(G.buildingStatus(fit, parcels, [fit], sb).err, 'overlap');
  assert.strictEqual(G.buildingStatus({ rect: G.rotateRect(fit.rect, 30) }, parcels, [], sb).err, 'bounds');
  const mid = G.rectAt(bottom, [O[0] + 50, O[1] + 25], 20, 15);
  assert.strictEqual(G.buildingStatus({ rect: G.rotateRect(mid, 37) }, parcels, [], sb).err, null);
  assert.strictEqual(G.buildingStatus({ rect: G.rectAt(bottom, [0, 0], 5, 5) }, parcels, [], sb).err, 'outside');
  // 周遭留設：到地界與兩棟之間
  const a = { rect: G.rectAt(bottom, [O[0] + 25, O[1] + 25], 20, 15) }, b = { rect: G.rectAt(bottom, [O[0] + 50, O[1] + 25], 20, 15) }; // 相距 5 m
  assert.strictEqual(G.buildingStatus(a, parcels, [b], sb).err, null);
  assert.strictEqual(G.buildingStatus({ ...a, gap: 4 }, parcels, [b], sb).err, null);
  assert.strictEqual(G.buildingStatus({ ...a, gap: 6 }, parcels, [b], sb).err, 'overlap');
  assert.strictEqual(G.buildingStatus(a, parcels, [{ ...b, gap: 6 }], sb).err, 'overlap');
  assert.strictEqual(G.buildingStatus({ ...a, gap: 18 }, parcels, [], sb).err, 'bounds'); // 距地界 15～17.5 m
  // 吸附：單邊、角落、從界外拉回、斜放、太遠不吸
  {
    const put = (x, y, deg = 0) => G.rotateRect(G.rectAt(bottom, [O[0] + x, O[1] + y], 20, 15), deg);
    const low = r => Math.min(...r.map(q => q[1])) - O[1], left = r => Math.min(...r.map(q => q[0])) - O[0];
    const one = G.snapRect(put(50, 12), 3, face, sb, 2); // 離下界 4.5 m
    assert.strictEqual(one.edges.length, 1); near(low(one.rect), 3, 1e-6); near(left(one.rect), 40, 1e-6);
    const two = G.snapRect(put(14, 11.5), 3, face, sb, 2);
    assert.strictEqual(two.edges.length, 2); near(low(two.rect), 3, 1e-6); near(left(two.rect), 3, 1e-6);
    near(low(G.snapRect(put(50, 9), 3, face, sb, 2).rect), 3, 1e-6); // 留設已超出 1.5 m
    near(low(G.snapRect(put(50, 12), 0, face, { ...sb, front: 5 }, 2).rect), 5, 1e-6); // 退縮較大時以退縮為準
    const tilt = G.snapRect(put(50, 17, 30), 3, face, sb, 3);
    near(low(tilt.rect), 3, 1e-6);
    for (const r of [one, two, tilt]) assert.strictEqual(G.buildingStatus({ rect: r.rect, gap: 3 }, parcels, [], sb).err, null);
    assert.strictEqual(G.snapRect(put(50, 25), 3, face, sb, 2), null);
  }
  near(G.bNeed({ w: 20, d: 15, foot: 300, total: 300, gap: 5 }, 0.6, 2, sb), 30 * 25);
  near(G.bNeed({ w: 20, d: 15, foot: 300, total: 1200 }, 0.6, 2, sb), 600);
  const spaced = G.fitInside(face, bottom, 20, 15, sb, [], 5);
  assert.strictEqual(G.buildingStatus({ ...spaced, gap: 5 }, parcels, [], sb).err, null);
  // 角地：面積剛好、建物放得下、其餘土地仍是一整塊
  for (const fromEnd of [false, true]) {
    const c = G.cutForBuilding(face, bottom, fromEnd, 644, 20, 15, sb, [], 4);
    assert.strictEqual(c.pieces.length, 2);
    near(G.signedArea(c.pieces[0]), 644, 0.1);
    near(total(c.pieces), 5000);
    assert.strictEqual(G.buildingStatus({ ...c.fit, gap: 4 }, [{ poly: c.pieces[0] }], [], sb).err, null);
  }
  const wide = G.cutForBuilding(face, bottom, false, 3000, 20, 15, sb, []); // 需求大：仍切到剛好
  near(G.signedArea(wide.pieces[0]), 3000, 0.1);
  const tight = G.cutForBuilding(face, bottom, false, 100, 20, 10, sb, [], 3); // 需求小於建物含留設：放大到放得下
  assert(G.signedArea(tight.pieces[0]) > 415 && G.signedArea(tight.pieces[0]) < 440);
  assert.strictEqual(G.cutForBuilding(face, bottom, false, 416, 200, 200, sb, []), null);
  assert.strictEqual(G.cutForBuilding(face, bottom, false, 6000, 20, 15, sb, []), null);
  const turned = G.rotateRect(mid, 37), sized = G.resizeRect(turned, 30, 10);
  near(Math.hypot(sized[1][0] - sized[0][0], sized[1][1] - sized[0][1]), 30, 1e-6);
  near(Math.hypot(sized[3][0] - sized[0][0], sized[3][1] - sized[0][1]), 10, 1e-6);
  [0, 1].forEach(k => near(sized[0][k] + sized[2][k], turned[0][k] + turned[2][k], 1e-6));
  // 分地檢討、方案比較、比例尺
  {
    const box = (x, w, h) => [[x, 0], [x + w, 0], [x + w, h], [x, h]], P = [{ name: 'A', poly: box(0, 20, 20) }, { name: 'B', poly: box(20, 30, 20) }];
    const B = [{ id: 1, pid: 1, name: 'x', foot: 100, total: 900, w: 10, d: 10, rect: [[5, 5], [15, 5], [15, 15], [5, 15]] }];
    const [a, b] = G.lotStats(P, B, 0.5, 2);
    assert(!a.overB && a.overF && !b.overF && b.mine.length === 0);
    const st = G.planStats({ parcels: P, buildings: B, plans: [{ id: 1, name: 'x' }, { id: 2, name: 'y' }] }, 0.5, 2, { front: 0, back: 0, left: 0, right: 0 });
    near(st.used, 400); near(st.rest, 600);
    assert.deepStrictEqual([st.over, st.waiting, st.bad], [['A'], ['y'], []]);
    assert.strictEqual(G.niceScale(100, 60, 170, 100), 600);
    assert.strictEqual(G.niceScale(170, 10, 170, 100), 1000);
    const one = G.toPlan([{ name: 'a', color: '#cfe3ff', poly: face }], [], []);
    const many = G.toPlan([{ name: 'a', color: '#cfe3ff', poly: face }], [], [], [], [], {}, [], [{ name: '甲案', json: one }]);
    assert.strictEqual(G.parsePlan(many).schemes[0].name, '甲案');
    assert.strictEqual(G.parsePlan(one).schemes.length, 0);
    assert.throws(() => G.parsePlan(many.replace('land-split\\\"', 'x\\\"')));
  }
  const saved = G.parsePlan(G.toPlan([{ name: 'a', color: '#cfe3ff', poly: face }], [], [], [], [{ ...fit, floors: 4, name: 'A', pid: 1, foot: 300, total: 1200 }], {}, [{ id: 1, name: 'A', foot: 300, total: 1200, w: 20 }]));
  assert.strictEqual(saved.buildings[0].total, 1200);
  assert.strictEqual(saved.plans[0].w, 20);
  assert(G.toCsv([{ name: 'a', poly: face }], { bcr: 60, far: 200 }, saved.buildings).includes('600.00'));
}
console.log('合成案例全部通過');

if (process.argv[2]) {
  const d = G.parseDxf(fs.readFileSync(process.argv[2], 'utf8'));
  const faces = G.findFaces(d.segs);
  console.log('線段', d.segs.length, '文字', d.texts.length, '區塊', faces.length, '總面積', total(faces).toFixed(1));
  let n = 0, bad = 0;
  for (const f of faces) for (const s of G.sides(f)) {
    const depth = G.depthOf(f, s);
    if (depth < 1) continue;
    const r = G.splitPolygon(f, ...G.offsetLine(s, depth / 3), false);
    n++;
    if (r.pieces.length < 2 || Math.abs(total(r.pieces) - G.signedArea(f)) > 1) bad++;
  }
  console.log('逐邊平移分割', n, '次，異常', bad);
  let pairs = 0, wrong = 0;
  for (let i = 0; i < faces.length; i++) for (let j = i + 1; j < faces.length; j++) {
    const r = G.mergePolygons([faces[i], faces[j]]);
    if (!r) continue;
    pairs++;
    if (Math.abs(G.signedArea(r.poly) - total([faces[i], faces[j]])) > 1) wrong++;
  }
  console.log('可兩兩合併', pairs, '組，面積異常', wrong);
  let tried = 0, fit = 0, off = 0;
  for (const f of faces) for (const s of G.sides(f)) for (const end of [false, true]) {
    tried++;
    const r = G.buildingLot(f, s, 15, 10, S(2, 1, 1, 1), end);
    if (!r) continue;
    fit++;
    if (Math.abs(total(r.pieces) - G.signedArea(f)) > 1) off++;
  }
  let rects = 0; const t0 = Date.now();
  for (const f of faces) for (const s of G.sides(f)) if (G.rectOptions(f, s, S(5, 3, 2, 2), false)) rects++;
  console.log('可建長方形', rects, '組，耗時', Date.now() - t0, 'ms');
  console.log('試放 15×10 建物', tried, '次，放得下', fit, '，面積異常', off);
}
