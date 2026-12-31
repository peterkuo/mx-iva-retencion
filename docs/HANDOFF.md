# mx-iva-retencion 接手紀錄

## 發布狀態與歸類（重要）

- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="MX"`（Mexico）。
- **目前版本**：`v003 · Beta`（`version.js = 'v003'`，已完成 A 軌 `calculator-kit` 同位取代）。
- **目前狀態**：已完成 `calculator-kit` 換代、2,000+ 組三方對拍、硬防線全綠、雙端截圖自評（93/100，0 P0/P1），已提交並推送至 `origin/main`，並透過 `publish-app.mjs --sync --queue` 投遞 `directory-queue`。
- **公開目錄（`webApps`）18 語系名稱**：已填妥於 `tools/directory-names.json`。

## A 軌 `calculator-kit` 同位取代紀錄（2027-01-01，v003）

- **R0 雙核確認**：`node tools/check-law-spec.mjs mx-iva-retencion --require-r0-verified` → `R0-VERIFIED`（2 筆官方來源、5 筆獨立抽檢、2 筆日誌）。
- **基準封存**：原 `calc.js` 封存於 `tools/calculator-kit/legacy-calc-baseline.cjs`（原 `HEAD = 3460f86`、`v002`）。
- **Parity Matrix（零功能閹割）**：
  - `preserved`：正算（`Subtotal → Net`）、反推（`Target net → Subtotal` ±1 centavo 揭露 `#roundingNote`）、PFAE 10% / RESICO 1.25% ISR、2/3 IVA 預扣與剩餘 1/3 SAT 說明、Persona Física 0% 預扣、8% 邊境區 IVA、10 億 MXN 小計上限與分稅制獨立反推上限阻斷、備註與列印日期、快選／±1k／範例／重設／復原 Toast、手機黏貼摘要與雙分頁、桌機雙欄、`[es, en]` 雙語與 `?` 彈窗配置、雙快取 `sw.js`、`offline.html`、`history/`、GoatCounter `/mx-iva-retencion/`、`mx-iva-retencion.state.v1` 與 `language` 儲存鍵。
  - `improved`：`calc.js` 改為 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)`（233 節點純 BigInt DAG、`calc-kit.js` + `calc-descriptor.js` + 雜湊鎖檔 `calculator-kit.lock.json`），零手寫公式重複；將 `[hidden] { display: none !important; }` 移出 `@media screen` 以消除既有 `css-print-hidden-guard` WARN（R202）；`.toast-undo` 最小高度提升至 `44px`。
- **驗收實測結果**：
  - `node tools/prepare-preview.mjs`：`Preview v003`
  - `node --test tools/verify.mjs`：`25/25 pass`（含 ≥2,000 組三方對拍零差異、性質守恆、`state.v1 ↔ v2` 雙向回退演練、巢狀四捨五入與上限突變測試、語系數值不變性）
  - `node tools/verify-calc-app.mjs mx-iva-retencion --require-law-spec --smoke`：`ok: true`，12 組獨立 Oracle、6 項 R230 探針、`check-browser-policy` PASS、`stability-lint --strict` `0 error(s), 0 warn(s), 2 info`、`stability-smoke` `8/8 gates`
  - 雙端截圖自評（評審團 2.1）：**`93 / 100`（0 P0 / 0 P1）**——桌機 `1280×800` `shRatio=1.00`、手機 `390×844` 頂列 `44px`、`tinyButtons=[]`、R202 列印 `[hidden]` 全隱、R203 最短路徑（RESICO 切換／反推 `$10,000 → $10,489.51`／超限阻斷與復原）全綠、`file://offline.html` 正常顯示 `v003`。
- **待後續可選打磨（P2，未阻擋發布）**：`.currency-wrap input` 在桌機與手機有既有內外雙層邊框，可於下次 UI 打磨合併移除；另 `LAW_META.reviewDue = '2027-01-01'` 依規定不因換代自動順延，進入 UTC 2027-01-01 後將顯示低調黃條提示核對 2027 SAT 新公告。
- **跨專案共通母版缺口回報（供 `webapp-kit` 維護者評估；本案未註冊 `audit.mjs`，故不代投他案 slug）**：
  1. `compile.mjs` 生成之 `r230Probes.inverses` 直接以 `String(target)` 傳入 `engine.evaluate()`，若 `format.moneyDigits > 0` 且輸入欄位為 `type: "money"` 會發生 100× 尺度錯位（本案採 `type: "integer"` centavos + `format.moneyDigits: 2` 正確迴避）。
  2. `solve.monotoneLinear` 僅支援單層線性四捨五入項，不支援巢狀四捨五入（如本案 `round2(round2(sub*16%)*2/3)` 與單層式在 0..200k 區間差 64,001 筆）；本案採 9 候選平衡二元樹純 BigInt DAG 達成 100% 精確解。

## 驗收紀錄（2026-12-28）

- **評審團 2.1（Jury 2.1）實機雙端審查**：
  - R1（初審）：`84 / 100`（抓出 `.card` 層疊覆蓋 `.mobile-summary` 與 `computeReverseFromNet` 在 `MAX_CENTAVOS` 邊界可能為 `null` 的 2 項 P1，當場修繕）。
  - R2（複驗）：**`93 / 100`（PASS，零 P0 / P1，六項合規底線燈號全數 Pass）**；隨後完成 R2 所提 3 項 P2 打磨（`#toast` 改頂部安全區 R137、手機 `.cfdi-sheet` 微調使複製／列印鈕完整露於 `390×844` 首屏、`#heroSub` 統一排版減號與淨變動措辭），並重跑全套自動化與截圖驗證通過。
- **硬防線實測**：
  - `node tools/prepare-preview.mjs`：`Preview v001`
  - `node --test tools/verify.mjs`：`20/20` 通過（含 `LAW_META`、`isLawReviewDue`、PFAE/RESICO/8%/Persona Física 正算與反推零尾差測試、雙語 `[es, en]` 與英文回退、`offline.html` 白名單、`sw.js` 資產一致、18 語 `directory-names.json`、無孤兒控件）
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：`0 error(s), 0 warn(s)`
  - `node ../webapp-kit/tools/stability-smoke.mjs .`：`8/8 gates` 全綠
  - 實機視口指標：`1280×800` `shRatio=1.00`、`390×844` 頂列 `44px`、`scrollW === innerW`。

## 18 語系一句話自然簡介草稿（R040，供公開目錄使用）

- `en`: Calculate Mexico freelancer CFDI 4.0 net bank deposits with +16% IVA, 2/3 IVA retention, and 10% PFAE or 1.25% RESICO ISR retention offline.
- `zh-TW`: 墨西哥自由業 CFDI 4.0 發票試算（+16% IVA、扣 2/3 IVA 與 10% PFAE／1.25% RESICO ISR 預扣），即時算出實領淨額，完全離線。
- `zh-CN`: 墨西哥自由职业者 CFDI 4.0 发票试算（+16% IVA、扣 2/3 IVA 与 10% PFAE／1.25% RESICO ISR 预扣），离线计算净实领额。
- `ja`: メキシコ個人事業主のCFDI 4.0請求書（IVA 16%・IVA 2/3源泉徴収・ISR 10%/1.25%控除）の手取り入金額をオフライン試算。
- `ko`: 멕시코 프리랜서 CFDI 4.0 인보이스(+16% IVA, 2/3 IVA 원천징수, PFAE 10%·RESICO 1.25% ISR) 실수령액을 오프라인 계산합니다.
- `es`: Calcula en México el depósito neto de tu CFDI 4.0 con +16% IVA, retención de 2/3 de IVA y retención de ISR (10% PFAE o 1.25% RESICO) sin conexión.
- `pt`: Calcule no México o valor líquido do CFDI 4.0 com +16% de IVA, retenção de 2/3 do IVA e ISR (10% PFAE ou 1,25% RESICO) offline.
- `fr`: Calculez au Mexique le montant net d’une facture CFDI 4.0 avec +16 % de TVA, retenue des 2/3 de TVA et ISR (10 % PFAE ou 1,25 % RESICO) hors ligne.
- `de`: Berechne in Mexiko den Netto-Zahlungseingang für CFDI-4.0-Rechnungen mit +16 % MwSt., 2/3-MwSt.-Einbehalt und 10 % PFAE bzw. 1,25 % RESICO ISR offline.
- `it`: Calcola in Messico l’importo netto della fattura CFDI 4.0 con +16% IVA, ritenuta di 2/3 dell’IVA e ISR (10% PFAE o 1,25% RESICO) offline.
- `ru`: Офлайн-расчёт чистой выплаты по мексиканскому счёту CFDI 4.0 (+16% НДС, удержание 2/3 НДС и НДФЛ 10% PFAE или 1,25% RESICO).
- `tr`: Meksika CFDI 4.0 faturalarında +%16 KDV, 2/3 KDV stopajı ve %10 PFAE veya %1,25 RESICO gelir vergisi kesintisi sonrası net tutarı çevrimdışı hesaplayın.
- `ar`: احسب صافي الإيداع البنكي لفاتورة CFDI 4.0 في المكسيك مع ضريبة IVA 16% واستقطاع ثلثي الضريبة و10% PFAE أو 1.25% RESICO دون اتصال.
- `hi`: मेक्सिको फ्रीलांसर CFDI 4.0 चालान में +16% IVA, 2/3 IVA कटौती और 10% PFAE या 1.25% RESICO ISR के बाद शुद्ध राशि ऑफ़लाइन गणना करें।
- `bn`: মেক্সিকো ফ্রিল্যান্সার CFDI 4.0 ইনভয়েসে +16% IVA, 2/3 IVA কর্তন ও 10% PFAE বা 1.25% RESICO ISR বাদে নিট জমা অফলাইনে হিসাব করুন।
- `id`: Hitung setoran bersih faktur CFDI 4.0 pekerja lepas Meksiko dengan +16% PPN, potongan 2/3 PPN, serta ISR 10% PFAE atau 1,25% RESICO secara luring.
- `vi`: Tính tiền thực nhận hóa đơn CFDI 4.0 tại Mexico (+16% IVA, khấu trừ 2/3 IVA và 10% PFAE hoặc 1,25% RESICO ISR) hoàn toàn ngoại tuyến.
- `th`: คำนวณยอดเงินสุทธิใบแจ้งหนี้ CFDI 4.0 ของฟรีแลนซ์เม็กซิโก (+16% IVA หัก 2/3 IVA และ ISR 10% PFAE หรือ 1.25% RESICO) แบบออฟไลน์

## 後續轉正與維護待辦

- 摘除 `Beta` 轉正前須補齊全 18 語系 UI 與 `PERSONA-QA` 黑盒驗收。
- `LAW_META.reviewDue` 設為 `2027-01-01`（若需檢核跨年新公告請更新 `calc.js` 常數與 `locales.js` 條文說明）。
- 正式站發布後（由 GH 發布員執行建倉、推送與啟用 Pages），補測實機 iOS Safari / Android Chrome 主畫面安裝與 GoatCounter `/mx-iva-retencion/` 計數。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-28T01:11:57.320Z
- **GitHub 儲存庫**：https://github.com/peterkuo/mx-iva-retencion（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/mx-iva-retencion/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs mx-iva-retencion --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 反推上限

PFAE、公司、16% 的最高實收 953,333,333.33。超一分阻斷，另驗 RESICO 比較與自然人。見 tools/verify.mjs。
