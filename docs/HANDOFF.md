# mx-iva-retencion 接手紀錄

## 發布狀態與歸類（重要）

- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="MX"`（Mexico）。
- **目前版本**：`v001 · Beta`（`version.js = 'v001'`）。
- **目前狀態**：**已完成首發開發、硬防線全綠與獨立評審團 2.1 驗收並本機提交，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`（R181 單線解耦）。**
- **公開目錄（`webApps`）18 語系名稱**：已填妥於 `tools/directory-names.json`。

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
