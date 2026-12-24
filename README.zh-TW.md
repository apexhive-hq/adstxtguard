# adstxtguard

> **[English](README.md) | 繁體中文**

離線 CLI，檢查本機 `ads.txt`、`app-ads.txt` 與 `sellers.json` 的 IAB 語法、必填欄，以及僅當兩者都在同一掃描範圍時的交叉一致性。本工具只讀取本機目錄並產生報告：不改寫被掃檔、不爬網、不抓對方網域的 `sellers.json`、不開埠、不打套件登錄庫或 OpenSincera 之類 registry、不呼叫 Git，也不下載 IAB 認證機構名單來「證明 ID 真實存在」。

adstxtguard **不是**保證金合約或鏈上託管工具，**不是**廣告爬蟲，**不是** OpenRTB bid 檢查器，也**不是**通用密文掃描器。職責只限本機清單與本機 sellers.json 的語法、必填欄與同樹交叉比對。

套件授權為 MIT。聯絡：ApexHive Labs（apexhive.hq@proton.me）。

## 需求

- Node.js 24 或以上（開發與 CI 鎖定 Node v24.20.0）
- pnpm 12.5.1（開發、測試、`build:prod` 與 CI）
- 零執行期 npm 依賴；只用 Node 內建模組。不需要網路，也不需要 `.git`。

## 安裝

```bash
npx -y adstxtguard --demo
```

或從原始碼目錄執行：

```bash
pnpm install --frozen-lockfile --ignore-scripts
node bin/adstxtguard.js --help
```

若要全域安裝：

- `npm install -g adstxtguard`
- 或在套件根目錄執行：`npm install -g .`

不安裝也可以直接執行 `node bin/adstxtguard.js`。

## CLI

```
adstxtguard 1.0.0

Offline checker for local ads.txt, app-ads.txt, and sellers.json files.
It validates IAB record syntax and required fields, and cross-checks
inventory against sellers.json only when both are present in the same
local scan. It does not rewrite files, crawl the web, fetch a remote
sellers.json, open ports, call a registry, or invoke Git. It is not an
escrow or on-chain custody tool, not an advertising crawler, not an
OpenRTB bid inspector, and not a general secret scanner.

Usage:
  adstxtguard <command> [options]
  adstxtguard --demo
  adstxtguard --help
  adstxtguard --version

Commands:
  check [dir]        Scan ads.txt, app-ads.txt, and sellers.json under [dir] (default: current directory)

Options:
  --json             Print the report as JSON
  --help, -h         Show this help
  --version, -v      Show the version
  --demo             Run the built-in good / bad fixture walkthrough

Exit codes:
  0   No specification errors (warnings are allowed), including an empty
      tree with scanned=0, or --help / --version / --demo succeeded
  1   One or more specification errors or unreadable target files,
      or --demo did not observe the expected good pass and bad failures
  2   Usage error (missing command, missing path, unknown option, or
      conflicting arguments)

Examples:
  adstxtguard check
  adstxtguard check .
  adstxtguard check ./examples/good
  adstxtguard check ./examples/bad --json
  adstxtguard --demo
```

上述圍欄與 `adstxtguard --help`（以及 `node bin/adstxtguard.js --help`）的輸出 1:1 相同，包含用法、旗標與 exit code。請以該輸出為準。

`--json` 適用於 `check` 與 `--demo`。單獨執行 `adstxtguard`（沒有命令）會寫入用法錯誤並以 exit code 2 結束，不會默默掃描目前工作目錄。目標路徑不存在或不是目錄，同樣以 exit code 2 結束。

## 掃描範圍與略過規則

`check [dir]` 只收檔名為 `ads.txt`、`app-ads.txt` 或 `sellers.json` 的檔（檔名大小寫不敏感），並遞迴走訪目錄。其他檔名不會被掃描。

無法以 UTF-8 解碼、含 NUL、或不是合法 JSON 的 `sellers.json` 會記為該檔 `parse-error`，並以 exit code 1 失敗；不會 silently 跳過以致綠燈但沒掃到。超過 32 MiB 的檔案記為 `file-too-large`（同樣是錯誤）。`ads.txt`／`app-ads.txt` 是列導向：單一資料列的規格錯誤是該列的 finding，不是整檔無法解析。

預設略過下列路徑（大小寫不敏感）：

- 目錄片段：`node_modules`、`.git`、`.hg`、`.svn`、`dist`、`build`、`out`、`coverage`、`target`、`.next`、`.nuxt`、`.output`、`.tmp`、`.cache`、`.turbo`、`.vercel`、`.parcel-cache`
- lockfile 檔名：`package-lock.json`、`npm-shrinkwrap.json`、`yarn.lock`、`pnpm-lock.yaml`、`bun.lock`、`Cargo.lock` 等
- 作業系統中繼檔：`.DS_Store`、`Thumbs.db`
- 打包產物後綴：`.tgz`、`.tar.gz`、`.tar`、`.zip`

不會跟隨符號連結。略過的目錄即使裡面放了無效 `ads.txt`，也不會被檢查。

空目錄（或目錄內找不到任何目標檔）以 exit code 0 結束，報告 `scanned=0`，不會留下新檔，也不會把這種情況當成用法錯誤。

## 檢查規則

**ads.txt／app-ads.txt 資料列**為「交換網域, 帳號 ID, DIRECT|RESELLER[, 認證機構 ID]」。網域與帳號 ID 不可空；網域做基本主機名檢查（拒絕 URL、路徑、埠號、IP 字面值，且至少兩個標籤）。關係只能是 `DIRECT` 或 `RESELLER`（大小寫不敏感；非大寫正式寫法記 warning）。第四欄認證機構 ID 可選，缺省記 warning。同一帳號（網域大小寫不敏感 + 帳號 ID）同時列為 DIRECT 與 RESELLER 記 warning。警告不單獨導致 exit code 1。

**變數列**（`CONTACT=`、`OWNERDOMAIN=`、`MANAGERDOMAIN=`、`SUBDOMAIN=`、`INVENTORYPARTNERDOMAIN=`）按 IAB ads.txt／app-ads.txt 規格做語法檢查：值不可空；網域類變數使用與交換網域相同的基本主機名檢查。未列在此集合的變數名記 warning，不當成資料列。

**sellers.json** 必須是嚴格 JSON 物件，且具有 `version` 與 `sellers` 陣列。`seller_id` 不可重複，且必須為非空字串。`seller_type` 只能是 `PUBLISHER`、`INTERMEDIARY` 或 `BOTH`。`domain` 若存在則做基本主機名檢查。`version` 必須為非空字串；不是 `"1.0"` 時記 warning。`is_confidential` 若存在只能是 `0` 或 `1`。

**交叉檢查**只在同一掃描範圍裡同時有至少一份成功讀取的清單（ads.txt 或 app-ads.txt）與至少一份成功解析的 sellers.json 時才做。預設不會為了交叉檢查去抓 `https://{exchange}/sellers.json`。規則：

- 以本機所有成功解析的 sellers.json 建立 `seller_id` 索引，比對清單資料列的帳號 ID（精確字串，不做遠端查詢）。
- 找不到：warning `seller-not-found`（本機檔可能屬於另一個廣告系統；找不到不是錯誤）。
- 找得到但關係與 `seller_type` 不一致：error `seller-type-mismatch`。`DIRECT` 只與 `PUBLISHER` 或 `BOTH` 相容；`RESELLER` 只與 `INTERMEDIARY` 或 `BOTH` 相容。
- 只有清單或只有 sellers.json 時不做交叉檢查。

結束碼 0 表示沒有錯誤級發現（可含警告）；結束碼 1 表示至少一筆錯誤或無法解析的檔。

## 本機 examples

交付原始碼含 `examples/good`（應通過：合法 ads.txt、app-ads.txt、sellers.json，且本機交叉一致；內含必須被跳過的 `node_modules` 與 lockfile）、`examples/bad`（應失敗：空／非法網域、非法關係、sellers.json 缺 version、重複 seller_id、非法 seller_type、DIRECT 對 INTERMEDIARY 交叉不一致）、`examples/corrupt`（應以無法解析的檔失敗）、`examples/skip`（僅有非目標檔與被跳過的 `node_modules`，應 `scanned=0` 且 exit 0）以及 `examples/warning`（缺認證機構 ID、同一帳號兼列 DIRECT／RESELLER、未知變數、本機找不到 seller；應 exit 0）。請用這些目錄驗收：

```bash
node bin/adstxtguard.js check ./examples/good
node bin/adstxtguard.js check ./examples/bad
node bin/adstxtguard.js check ./examples/corrupt
node bin/adstxtguard.js check ./examples/skip
node bin/adstxtguard.js check ./examples/warning
node bin/adstxtguard.js --demo
```

`examples/` 刻意不列入 `package.json` 的 `files`。`--demo` 若在已 pack 的安裝中找不到 examples，會在暫時目錄重建 good／bad fixture，結束後刪除，不留 `adstxtguard-demo-*` 殘目錄。公開 demo 輸出使用 `examples/good`／`examples/bad` 標籤，不印出宿主絕對路徑。檢查不得改寫目標檔。

對空目錄執行 `adstxtguard check <empty-dir>` 應以 exit code 0 結束、報告 `scanned=0`，且該目錄不得留下新檔。

在套件根目錄執行 `adstxtguard check`（未指定 dir、預設目前目錄）時，若樹內含 `examples/bad` 與 `examples/corrupt`，可能以 exit code 1 結束。官方演練以 `examples/*` 為準。

## 產品自身衛生

adstxtguard 的 `files` 只包含 `bin`、`src`、`LICENSE`、`README.md`、`SECURITY.md`、`CHANGELOG.md`（以及隨 README 自動收錄的 `README.zh-TW.md`）。測試、examples、CI 與 lockfile 留在原始碼樹，不打進 npm pack。`--demo` 使用 `src/example-fixtures.js` 內嵌夾具，此檔必須進 pack。本工具不宣稱 tarball 位元級可重現。可用：

```bash
pnpm pack --dry-run
```

確認清單不含 `dist`、`test`／`tests`、`examples` 與 `node_modules`。本產品沒有 Cloudflare Worker 表面。

## 開發與驗收指令

在套件根目錄：

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm run typecheck
pnpm run build:prod
pnpm test
pnpm run test:e2e
```

`typecheck` 執行 `tsc --noEmit -p tsconfig.json`（`allowJs`／`checkJs`，`noImplicitAny` 與 `strictNullChecks` 為 true）。`build:prod` 在 `dist/` 寫入可執行複本與本機 tarball（`pnpm pack`，失敗時改嘗試本機 `npm pack`），並檢查 tarball 清單乾淨。交測前應刪除 `dist/` 與 `node_modules/`，交付樹不包含預建產物。`pnpm test` 執行單元測試；`pnpm run test:e2e` 對 examples 真跑 CLI。兩者都使用 `node --test`，且必須分開執行。

`.github/workflows/ci.yml` 鎖定 Node 24.20.0 與 pnpm 12.5.1，步驟為 `pnpm install --frozen-lockfile --ignore-scripts`、`typecheck`、`build:prod`、`test`、獨立的 `test:e2e`，沒有 publish。

## 授權

MIT。完整條款見根目錄 `LICENSE`。
