> **强制前置指令 (CRITICAL INSTRUCTION)**
> **在执行任何任务前，必须优先查阅并遵守全局规则库: `~/kaige-brain/system-prompt.md` 和 `~/kaige-brain/coding-standards.md`**

# Magikid Franchise (加盟项目) - 规则与规范

---

## 🚨🚨🚨 平台铁律 — 违者即为重大错误 🚨🚨🚨

**此项目部署在 Cloudflare Pages，与 Netlify 完全无关。**

- ✅ 部署平台：**Cloudflare Pages**（`franchise.magikid.com`）
- ✅ 函数格式：**Cloudflare Pages Functions**（`export async function onRequestPost(context)`）
- ✅ 函数目录：`functions/functions/*.js` → 对应路由 `/functions/*`
- ✅ 环境变量：在 Cloudflare Pages dashboard 设置，通过 `context.env` 访问
- ❌ **`netlify.toml` 已删除，永远不要重建**
- ❌ **不要修改任何 Netlify 相关配置**
- ❌ **不要在代码或文档中出现 "Netlify" 字样**

**背景**：2026-03-07 已从 Netlify 迁移至 Cloudflare Pages。之后 Gemini 和 Claude 多次犯错，仍在修改 `netlify.toml`，导致函数从未正常运行。2026-03-25 凯戈确认并要求彻底纠正。

---

## 项目概览

- **名称**: Magikid Franchise
- **部署**: Cloudflare Pages，域名 `franchise.magikid.com`
- **类型**: 静态前端 + Cloudflare Pages Functions（后端）
- **主要文件**: `index.html`, `admin.html`, `script.js`, `functions/functions/*.js`
- **CF Pages 兼容性配置**: `wrangler.toml`（根目录，`nodejs_compat` 已启用）

## ⚡ 启动必读（两步）

1. **`CLAUDE_TASK.md`** — Claude + Gemini 共用交接文件，记录当前任务、测试进度、遗留风险。每次启动必读，完成任务后更新。
2. **`dev_log.md`** — 完整修改历史，了解改动背景时查阅。

## 编码规范

- **包管理**: 使用 `npm`（`package.json` 存在）。
- **前端页面**: 注意多版本 HTML（带 `v0x` 后缀）。修改前确认目标版本。
- **多语言**: 关注 `i18n.js`。
- **函数环境变量**: 通过 `context.env.SUPABASE_URL` 等访问，不是 `process.env`。

## Gemini CLI 特定工作流规则

1. **先读后改**: 修改文件前必须先读取相关代码。
2. **版本确认**: 遇到多版本文件时，修改前确认目标版本。
3. **最小化更改**: 只修改被要求的部分，不做不相关的重构。
4. **函数修改后**: 提醒凯戈在 Cloudflare Pages dashboard 检查 Functions 日志验证。
