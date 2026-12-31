# mx-iva-retencion 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `mx-iva-retencion` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後維持 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 讓墨西哥自由業（Persona Física: PFAE / RESICO）開立 CFDI 4.0 服務發票給墨西哥企業（Persona Moral）時，1 秒看懂「+16% IVA 減 2/3 IVA 預扣（10.6667%）再減 ISR 預扣（10% 或 1.25%）」後的實際入帳金額，或從目標實領金額精確反推應開 Subtotal，完全離線零上傳。

### 🏛️ 不可動憲法原則
- 屬 **(A) 類硬法規地區限定 App（`data-region="MX"`）**：所有金額運算必採整數 centavo（`1 MXN = 100 centavos`），嚴禁浮點尾差。
- 必備 `LAW_META` 與 `reviewDue` 跨年度低調黃條（維持開放試算）及雙錨點免責三要素（`#disclaimerShort` 與「？」彈窗內）。
- 守住無印極簡品味（`TASTE.md`）與 `R127`/`R110`/`R053`：`<header>` 不放 `#language`，`#share` 與 `#moreApps` 收進「？」彈窗內。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」（出廠前必先在 AI 內部完成硬防線全綠 ⇄ 獨立唯讀評審團 2.1 ≥ 90 分閉環）。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-28`｜2/3 IVA 預扣四捨五入基準｜實務上 `16% * 2/3 = 10.6666...%` 是循環小數，本工具以 `Math.round(ivaCents * 2 / 3)` 計算預扣，確保 `subtotal + iva === gross` 與 `gross - retIsr - retIva === net` 嚴格守恆；若與特定 PAC 系統（採用 4 位截斷小數 `0.106667`）在大額上差 1 centavo，屬四捨五入進位定義差異。
- `2026-12-28`｜Target Net 反推偶發 1 centavo 跳階｜因發票金額皆須為整數 centavo，當乘數（如 PFAE `0.953333...`）略小於 1 時，少數實領淨額可能有最接近但差 ±1 centavo 的 Subtotal；程式採 ±5 centavo 區間搜尋並自動顯示 `#roundingNote` 揭露實際入帳金額。
- `2026-12-28`｜Beta 期雙語豁免｜本版依 `(A)` 類規則僅實作 `[es, en]`（其餘語系回退 `en`），摘除 `Beta` 轉正前必須補齊全 18 語系 UI 字典。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-28`｜將「Persona Física（0% 預扣）」、「8% 邊境區 IVA」與「列印 Concepto」收進折疊 `<details id="fiscalOptions">`｜80% 墨西哥自由業情境為「16% IVA 開給 Persona Moral」，預設直顯該口徑並同時顯示 PFAE vs RESICO 現金流差額對照，低頻例外不干擾首屏。
- `2026-12-28`｜`#toast` 改固定頂部安全區（R137）｜避免「複製」或「重設／復原」Toast 在手機 `390×844` 遮住底部操作按鈕。

### 踩坑與解法（防重踩）
- `2026-12-28`｜CSS `.card` 與 `.mobile-summary` 同權重層疊覆蓋｜`.card { display: grid; }` 寫在 `.mobile-summary` 與 `@media (min-width: 960px) { .mobile-summary { display: none; } }` 後方時，會同時破壞手機橫向 flex 摘要列與桌機隱藏規則；解法是將基礎 `.card` 置於變體與媒體查詢之前。`[promote:global]`
- `2026-12-28`｜反推上限 `MAX_CENTAVOS` 邊界 `approxSub > hi` 導致空迴圈 `null` 崩潰｜當 `netMultiplier < 1` 且輸入最大值時 `targetNet / m > MAX_CENTAVOS`，`lo = approxSub - 5 > hi` 使迴圈不執行；解法是先 `clampCentavos(Math.round(...), MAX_CENTAVOS)` 再展開搜尋窗。`[promote:family]`

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-28`｜不內建 RFC / 銀行帳號 / PAC 金鑰或 XML 產生器｜維持純計算器隱私底線（零個資、零上傳、不取代正式 PAC 軟體）。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`｜A 軌 `calculator-kit` 同位取代完成（`v003`）｜以 `tools/calculator-kit/descriptor.json`（233 節點純 BigInt DAG）＋獨立 `tools/oracles/index.json`（12 案例＋6 項 R230 探針）產出 `calc-kit.js` / `calc-descriptor.js`；`calc.js` 轉為零公式薄適配層，保留 `mx-iva-retencion.state.v1` 與 `reviewDue: '2027-01-01'`。
- `2027-01-01`｜踩坑：巢狀四捨五入不可用 `solve.monotoneLinear`｜墨西哥 2/3 IVA 預扣需依 `LAW-SPEC` 先算 `iva = round2(sub * rate)` 再算 `retIva = round2(iva * 2/3)`，若誤改單層 `round2(sub * rate * 2/300)` 在 0..200k 區間會產生 64,001 筆 1 centavo 偏差；解法是在 `descriptor.json` 以精確斜率 `netSlopeNum/30000` 展開 `[-4..+4]` 9 候選並以平衡二元樹挑選（深度 29 ≤ 32）。`[promote:family]`
- `2027-01-01`｜踩坑：`compile.mjs` `r230Probes.inverses` 尺度假設｜`batch-probes.mjs` 以 `String(target)` 傳入欄位，當 `moneyDigits > 0` 若使用 `type: "money"` 會導致 100× 偏差；輸入欄位採 `type: "integer"`（centavos）搭配 `format.moneyDigits: 2` 可兼顧精確整數探針與 CSV 顯示。`[promote:family]`

## v002 反推

工具小計上限十億 MXN，正推可達上限隨稅制、IVA 與客戶而異。主方案不可達時停列及停印。比較方案單獨判斷，不能把超限差額說成分位誤差。未改稅表。

```knowledge-links
{"app":"mx-iva-retencion","domain":"財務／稅務／法規試算","secondary":["稅務"],"families":["docs/KNOWLEDGE-CALC-FINANCE.md"],"links":[]}
```
