# Pao 首頁

主站的個人品牌首頁，於 2026-12-09 正式上線。平常從 [www.chihpao.com](https://www.chihpao.com/) 開啟，瀏覽器會轉到 [chihpao.com](https://chihpao.com/)。GitHub 的預設分支和發布分支都是 `main`。

## 2026-12-22｜TATA 暖陽窗台互動首頁

取代舊紙箱怪與初版單圖試作，以使用者選定的 `TATA-04-1plus4.png` 色鉛筆插畫為角色基準，重建為可互動的窗台生活空間：

- **無接縫分層角色骨架**（[tata.js](src/home/tata.js)、[physics.js](src/home/physics.js)）：透過邊緣去背與顏色反混合將 TATA 拆為 6 張透明 WebP 圖層（`body`、`tail`、`paw`、`head`、`ear-l`、`ear-r`），搭配二階彈簧慣性、錨定胸腔呼吸、10 點樣條曲線尾巴擺動、2.5D 頭部視差、瞳孔追視與縮放、柔順眨眼與「慢眨眼飛吻」、自主生活狀態機（主動提醒、打瞌睡、午睡、醒來伸懶腰），以及完整部位觸摸反應（鼻尖點點、耳朵抖動、下巴呼嚕＋踏踏、摸頭蹭蹭、握手、甩尾、摸背）。
- **日夜光影與窗邊互動**（[atmosphere.js](src/home/atmosphere.js)）：依訪客當地時間切換清晨／午後／黃昏／夜晚（夜晚含星空、彎月、螢火蟲與暖黃室內燈光）；可互動物件與背景像素鎖定（點天空換光線、撥窗簾微風與花瓣、點茶杯冒熱氣、點書堆直達作品集、點黃金葛驚起小飛蛾），另附前景竹製羽毛 **逗貓棒** 與低調呼嚕／鳥鳴／瓷杯／銅鈴合成音效（[sound.js](src/home/sound.js)，預設靜音）。
- **訪客熟悉度與鍵盤彩蛋**（[main.js](src/main.js)、[commands.js](src/home/commands.js)）：保留離線意圖解析與未來 Gemini 代理擴充接口（無文字輸入框、無金鑰）；本機 `localStorage` 記錄來訪與親密度；支援快捷鍵（`1`–`4`、`D`、`M`、方向鍵、`Esc`）與鍵盤盲打 `tata` 彩蛋；移除舊 `0–4.webp` 並將紙箱怪 favicon 全面更換為手繪 TATA 圖示（[pao.svg](public/pao-assets/pao.svg)）。
- **正式發布紀錄**：已於 2026-12-22 合併至 `main`（合併提交 `70318d8`，設計分支 `design/tata-home-20261222` 提交 `9d943c1`），透過 [GitHub Actions 50885241455](https://github.com/chihpao/pao-homepage/actions/runs/50885241455) 部署至 Cloudflare Pages `6ebf907a`（`https://6ebf907a.chihpao-home.pages.dev`）。正式站 `chihpao.com`、`www.chihpao.com`、`chihpao-home.pages.dev` 皆 HTTP 200 且載入 `app.f02d997c.js`；Playwright 正式站桌機／手機模擬驗證通過。回滾基準：`e210fe4`（前版正式內容 `fd5168b`、部署 `1d9372b0`）。
- **本機驗證**：`pnpm run lint --no-fix` 0 錯誤、4 組測試套件 9/9 通過、`pnpm run build` 成功（`dist/` 已排除 `TATA_*.jpg` 與 `0–4.webp`）；Playwright 涵蓋 9 種視窗尺寸、動畫中段接縫、手機觸控模擬、鍵盤操作、音效開關與減少動態模式皆通過。

## 之後怎麼改首頁

1. 從 [首頁程式碼的 main 分支](https://github.com/chihpao/pao-homepage/tree/main) 開始。在 GitHub 上可以打開檔案、按鉛筆編輯，先存到新分支再開 Pull Request。需要同時改多個檔案或先看畫面時，可以在本機從 `main` 開分支，依下方的本機操作開預覽。
2. 要改名字、自介、作品集按鈕的文字或連結，就改 [public/index.html](public/index.html)。要改社群或聯絡方式，就改 [src/data/socials.json](src/data/socials.json)。要改配色、字體或手機版，就改 [home.css](src/assets/styles/home.css)。要調整 TATA 的互動、音效及觸控位置，請改 [src/main.js](src/main.js)、[src/home/tata.js](src/home/tata.js) 或 [src/home/atmosphere.js](src/home/atmosphere.js)。
3. 確認改動後，把 Pull Request 合併到 `main`。如果直接推送到 `main`，也會開始發布。首頁改動時，順手更新這份 README 或相關說明，讓下次找得到入口。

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
- 配色、字體與版面見 [home.css](src/assets/styles/home.css)。[插畫、字體與分享圖](public/pao-assets/tata/) 使用 `window.webp`、`tata.webp` 與 6 張去背動作圖層（`body`、`tail`、`paw`、`head`、`ear-l`、`ear-r`），以及 `share.jpg`。保留 `OFL.txt`。原始 JPG 不納入 Git 與 `dist/`。

## 怎麼發布與確認成功

1. **把改動合併到 `main`。** GitHub Actions 會先檢查程式、跑測試，再產出網站成品。全部通過，才把 `dist/` 上傳到 Cloudflare Pages 的 `chihpao-home` 正式環境。
2. **到 [GitHub Actions](https://github.com/chihpao/pao-homepage/actions/workflows/publish-home.yml) 看最新一筆。** 找到這次提交，點進 **Publish Pao homepage**。看到整筆綠勾，且 **Publish to chihpao-home** 和 **Verify the public homepage** 都成功，代表已上傳且公開網址已提供新版。
3. **打開 [正式首頁](https://www.chihpao.com/) 看這次改的地方。** 確認新文字或連結有出現，並點一次作品集入口。想查 Cloudflare 的上傳紀錄，可到 **Workers 和 Pages → chihpao-home → 部署 → Production**，看最新一筆。 [Cloudflare 管理頁](https://dash.cloudflare.com/)
4. **看到紅叉時，先點開失敗的步驟。** 建置或測試失敗時，修正後再合併到 `main`。上傳失敗時，看該步驟的錯誤。若上傳成功、公開驗證失敗，先核對正式首頁實際顯示哪一版，再決定是否重跑。需要退回上一版時，在 `main` 反轉對應的提交，讓同一套流程發布回退版。

目前發布方式是 GitHub 建置後直接上傳成品，Cloudflare Pages 接收檔案。工作流程見 [publish-home.yml](.github/workflows/publish-home.yml)。GitHub repo 已設定 `PAO_PAGES_API_TOKEN` 和 `PAO_CLOUDFLARE_ACCOUNT_ID`。平常改首頁沿用這兩筆 **Actions Secrets**。 [GitHub Secrets 設定](https://github.com/chihpao/pao-homepage/settings/secrets/actions)

## 2026-12-22 Taste Skill 首頁動效候選

本輪分支 `design/taste-motion-20261222` 以正式首頁 `6ca37da` 為基底，2026-12-22 本人已確認正式發布。保留阿保／Pao、深炭色與橘色紙箱怪、作品集主按鈕及六個社群連結。發布進度與結果依 [GitHub Actions](https://github.com/chihpao/pao-homepage/actions/workflows/publish-home.yml) 紀錄。

- [場景](src/home/paper-box-scene.js)：滑鼠追視、直接拖曳紙箱怪旋轉、點擊或鍵盤招呼時跳起微笑與揮手。作品集按鈕聚焦／懸停時表情連動。手機載入場景即監聽傾斜資料，無網站開關。
- [樣式](src/assets/styles/home.css)：暖光背景、浮動投影、依序進場、作品集按鈕按壓和社群圖示回饋；保留減少動態、無 WebGL 及無 JavaScript 靜態入口。
- 驗證：Taste Skill 本機瀏覽器檢查 1440、390、1024、768、320px，桌機及手機模擬招呼步驟各 2/2 通過。另以背景 Chromium 測試實際滑鼠／觸控拖曳、拖曳不誤觸招呼、Tab／Enter、320px 減少動態與無橫向溢出；既有 5 筆單元測試、lint 與 build 通過。手機實機未驗。
- 本機預覽：建置後在 `dist/` 執行 `python -m http.server 4361 --bind 127.0.0.1`，開啟 [互動候選](http://127.0.0.1:4361/)。

### 12/22 本人審閱後修正

- 作品集按鈕改為置中的純文字，移除右側箭頭與分隔區，保留按壓回饋及角色連動。
- 移除紙箱怪下方操作提示文字，保留點擊、拖曳與鍵盤操作。
- 以紙箱怪不對稱像素雙眼、橘色紙片及紙箱折面設計新 [品牌圖示](public/pao-assets/pao.svg)。同一造型輸出 16/32px favicon、180px Apple Touch、192/512px 安裝圖示及多尺寸 ICO。
- 同步改善本人審閱的 510×449 窄橫向畫面，主標與紙箱怪分開，Taste Skill 於此尺寸及 1440/390px 複驗招呼互動各 2/2 通過；build、lint 與既有 5 項測試通過。

### 12/22 傾斜控制修正

- 手機載入場景時直接監聽裝置方向事件，移除「啟用傾斜控制」按鈕。需要瀏覽器原生感測器授權的裝置，第一次點擊紙箱怪時才由瀏覽器申請一次；若已有方向資料則略過授權請求。日常互動可直接拖曳或點擊，待機及系統減少動態模式沿用原行為。

## 2026-12-09 維護紀錄

### 紙盒怪與手機傾斜控制

- 首頁移除播放／暫停控制、作品集按鈕的右箭頭與場景角標。阿保和 Pao 共用字級，作品集跑馬燈等速銜接。紙盒怪在待機時約 9 秒一輪，背面有封箱膠帶和橘色貼紙。
- 桌機左右移動滑鼠可轉一圈，上下移動會微微抬頭或低頭。手機左右傾斜可連續轉圈，前後傾斜會抬頭或低頭。把手機拿回一開始的角度，紙盒就停在目前朝向並繼續待機動作。手機走裝置方向感測 `DeviceOrientationEvent`。如果瀏覽器顯示「啟用傾斜控制」，點一下並允許即可。有些瀏覽器會直接啟用。缺少感測資料或拒絕授權時，紙盒怪繼續自動演出。
- 正式發布提交 `3cd4c0e`，在 [GitHub Actions 本次發布](https://github.com/chihpao/pao-homepage/actions/runs/48296806766) 完成建置、測試、Cloudflare Pages 上傳及公開驗證。主網域與 Pages 網址均提供新版資產。在正式網址以無視窗 Edge 模擬桌機滑鼠與手機直向、橫向傾斜，驗證可完整轉圈、前後抬頭低頭、允許和拒絕權限。手機實機尚未測試。

### 首次正式發布

- 首頁改成單屏的「阿保 / Pao」，「↑↑看看我的作品集↑↑」直接開 `/portfolio`。折面與跑馬燈共用暫停控制。已測空網址略過、停用 JavaScript、減少動態、Three.js 分包延遲或失敗、WebGL 不可用、WebGL context lost、隱藏／離開視口、手動暫停、旋轉與頁面卸載。
- 改版前已核對正式首頁與 `chihpao-home.pages.dev` 的資產一致，當時的首頁來源可重現至 `9cc1583`。已由 Cloudflare Production 與建置設定截圖確認，該 Pages 專案採 Direct Upload。
- 正式站 `/portfolio/` 與 `/portfolio/en/` 實測 HTTP 200 且保留 `noindex, nofollow`。FlowNest、Dinner Picker 與 Stupid Cat 代表路徑實測 HTTP 200。[首次正式發布](https://github.com/chihpao/pao-homepage/actions/runs/48259548170) 在第二次執行成功，發布的是 `ee8c93d`。正式網址以無視窗 Edge 在 390×844 與 1280×800 重驗，折面背景載入、六個社群入口顯示，作品集按鈕指到 `/portfolio`。

### 這台電腦的驗證環境

- Windows 上以背景 Edge Chromium 執行 360×640、390×844、768×1024、1280×800、1920×1080、844×390，以及補測 320×568。各尺寸在首屏可完成主要行動，320px 的社群列換成兩排。WebGL 使用軟體渲染，手機熱量與電池用量仍待實機驗證。
- 2026-12-09 的最終建置、lint（無自動修復）與 5 筆既有單元測試通過。webpack 仍提示 Three.js 非同步檔案的未壓縮大小超過 244 KiB，並提示 Browserslist 資料較舊。
- 6 組指定尺寸的 axe 掃描未報違規。對自動規則無法判讀的繪圖背景，另從 7 組截圖取樣實際字形區域。普通文字最低 7.14:1，社群圖示 9.86:1。無 JavaScript 時，按 Tab 能聚焦作品集連結且焦點清楚可見。
- 每幀 4 次 draw call。畫布像素預算桌機／平板 330,000，手機 130,000，DPR 上限分別是 2 與 1.25。首屏 HTML、CSS 與啟動 JS 合計 6.6 KiB gzip，非同步 Three.js 136.3 KiB gzip。390×844、4 倍 CPU 降速的單次無視窗取樣為 30.1 FPS，影格間距 P95 49 ms，載入期間觀察到 124 ms 與 115 ms 的長工作。
