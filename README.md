# Pao 首頁

主站根目錄的個人品牌入口。正式入口是 [chihpao.com](https://chihpao.com/)，開發候選從 `9cc1583` 的首頁原始碼分出。

## 本機操作

使用 Node.js 22.12.0 與 pnpm 10。從本工作樹執行以下命令，並開啟開發伺服器顯示的 `127.0.0.1` 網址。

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd run serve -- --host 127.0.0.1
```

正式輸出在 `dist/`，首頁資產使用 `/pao-assets/`。本機 Vue CLI 只提供主站首頁，作品集與子站入口由正式網域路由轉送。要核對作品集，使用 [公開作品集](https://chihpao.com/portfolio/)。

```powershell
pnpm.cmd run lint --no-fix
pnpm.cmd run test:unit --runInBand
pnpm.cmd run build
```

## 首頁內容與資產

- 名稱、自介、作品集連結及分享資料見 [HTML 樣板](public/index.html)。內容在建置時輸出，關閉 JavaScript 仍可閱讀及操作。
- 社群 URL、標籤和 SVG 路徑集中在 [socials.json](src/data/socials.json)。空白 `url` 在建置時略過。六個 SVG 使用 [Pixelarticons 2.4.2](https://github.com/halfmage/pixelarticons/releases/tag/v2.4.2) 的 `users`、`camera`、`code`、`headphone`、`phone`、`mail`，部署產物附 [MIT 授權和著作權通知](public/pao-assets/pixelarticons-license.txt)。
- 配色、字體、靜態折面與版面見 [home.css](src/assets/styles/home.css)。[入口程式](src/main.js) 控制暫停與載入，[Three.js 場景](src/home/fold-scene.js) 負責鏡頭、低頻迴圈及資源釋放。[OG 圖](public/pao-assets/og-pao.png) 是以首頁原創靜態版面輸出的 1200×630 PNG。

## 自動發布正式首頁

`main` 是這份 repo 的首頁發布分支。每次推送或合併到 `main`，GitHub Actions 會在 Node.js 22.12.0 與 pnpm 10.9.0 執行 lint、單元測試及建置。全部通過後，才以 Direct Upload 將 `dist/` 傳到 Cloudflare Pages 的 `chihpao-home` Production，再核對 Pages 網址與主網域已提供本次建置的首頁資產。工作流程見 [publish-home.yml](.github/workflows/publish-home.yml)。

首次啟用時，在 GitHub repo 的 **Settings → Secrets and variables → Actions** 新增以下 repository secrets。

| Secret | 值 |
| --- | --- |
| `PAO_PAGES_API_TOKEN` | Cloudflare API Token，權限為 Account → Cloudflare Pages → Edit，帳戶範圍限 `chihpao-home` 所屬帳戶。 |
| `PAO_CLOUDFLARE_ACCOUNT_ID` | 同一 Cloudflare 帳戶的 Account ID。 |

若第一次執行因缺少 secrets 而失敗，填好後到 GitHub **Actions → Publish Pao homepage** 重跑該次工作流程。推送 `main` 或重跑發布流程會更新正式首頁。其他分支可以先用本機建置檢查，既有 `master` 維持原本用途。作業失敗時在 GitHub Actions 確認是檢查、上傳還是公開驗證未通過。需要回到上一版時，在 `main` 反轉對應提交，讓流程重新建置並發布。

## 2026-12-09 維護紀錄

- 首頁改成單屏的「阿保 / Pao」，「↑↑看看我的作品集↑↑」直接開 `/portfolio`。折面與跑馬燈共用暫停控制。已測空網址略過、停用 JavaScript、減少動態、Three.js 分包延遲或失敗、WebGL 不可用、WebGL context lost、隱藏／離開視口、手動暫停、旋轉與頁面卸載。
- 正式首頁與 `chihpao-home.pages.dev` 提供的 HTML、兩個 JS 和 CSS 相符。以 `9cc1583` 的鎖檔重建後，兩個 JS 僅差 webpack 模組編號，CSS 相同。已由 Cloudflare Production 與建置設定截圖確認，該 Pages 專案採 Direct Upload。
- 正式站 `/portfolio/` 與 `/portfolio/en/` 實測 HTTP 200 且保留 `noindex, nofollow`。FlowNest、Dinner Picker 與 Stupid Cat 代表路徑實測 HTTP 200。候選留在本機工作樹。

### 這台電腦的驗證環境

- Windows 上以背景 Edge Chromium 執行 360×640、390×844、768×1024、1280×800、1920×1080、844×390，以及補測 320×568。各尺寸在首屏可完成主要行動，320px 的社群列換成兩排。WebGL 使用軟體渲染，手機熱量與電池用量仍待實機驗證。
- 2026-12-09 的最終建置、lint（無自動修復）與 5 筆既有單元測試通過。webpack 仍提示 Three.js 非同步檔案的未壓縮大小超過 244 KiB，並提示 Browserslist 資料較舊。
- 6 組指定尺寸的 axe 掃描未報違規。對自動規則無法判讀的繪圖背景，另從 7 組截圖取樣實際字形區域。普通文字最低 7.14:1，社群圖示 9.86:1。無 JavaScript 時，按 Tab 能聚焦作品集連結且焦點清楚可見。
- 每幀 4 次 draw call。畫布像素預算桌機／平板 330,000，手機 130,000，DPR 上限分別是 2 與 1.25。首屏 HTML、CSS 與啟動 JS 合計 6.6 KiB gzip，非同步 Three.js 136.3 KiB gzip。390×844、4 倍 CPU 降速的單次無視窗取樣為 30.1 FPS，影格間距 P95 49 ms，載入期間觀察到 124 ms 與 115 ms 的長工作。
