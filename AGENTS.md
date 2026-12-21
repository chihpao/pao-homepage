# AGENTS.md — pao-linktree

> 繼承上層 [../../AGENTS.md](../../AGENTS.md) 的繁體中文、誠實與安全原則；本檔補充本專案專屬邊界。

## 專案快照
- 名稱：pao-linktree（個人連結頁）
- 技術棧：Vue 3（Vue CLI `@vue/cli-service`）、Vue Router、Vuex、GSAP、FontAwesome、Sass
- 部署與狀態：Netlify 部署（`netlify.toml` 設定 Node `22.12.0`、`pnpm run build`、輸出 `dist/`，含 SPA redirect）；`../../../PROJECTS.md` 標記為暫留維護來源

## 核心目錄與入口
- `src/`：頁面、連結卡片元件、樣式與狀態管理
- `tests/`：Jest 單元測試
- `public/`：靜態資源
- `netlify.toml`、`vue.config.js`、`package.json`

## 常用指令（從 `package.json` 與 `README.md` 讀取，未於本輪實跑）
```powershell
pnpm install
pnpm run serve       # vue-cli-service serve
pnpm run build       # vue-cli-service build
pnpm run test:unit   # vue-cli-service test:unit
pnpm run lint        # vue-cli-service lint
```

## 開發與安全邊界
- **套件管理工具**：依 `pnpm-lock.yaml` 與 `netlify.toml`，優先使用 `pnpm`。
- **注意分支與 Worktree**：本倉庫預設分支為 `master`，且可能存在 `design/*` 相關分支與外部 worktree；操作前先確認當前分支與遠端狀態。
- **嚴禁暴露環境秘密**：本目錄含 `.env`，絕不輸出或提交任何憑證內容。

## 上層同步提醒
- 若調整主視覺、連結內容或決定封存，同步更新 `../../../PROJECTS.md` 與 `../../../README.md`。
