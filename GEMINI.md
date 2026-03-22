> **强制前置指令 (CRITICAL INSTRUCTION)**
> **在执行任何任务前，必须优先查阅并遵守全局规则库: `~/kaige-brain/system-prompt.md` 和 `~/kaige-brain/coding-standards.md`**

# Magikid Franchise (加盟项目) - 规则与规范
> 这是该项目的核心系统指令文件。Gemini CLI 必须在进行任何代码修改前遵循这些规则。

## 项目概览
- **名称**: Magikid Franchise
- **类型**: Web 应用，包含前端页面和可能的 Netlify Functions (基于 `netlify.toml` 和 `functions/` 目录判断)
- **主要文件**: 多版本 HTML (如 `index.html`, `admin.html`), `styles.css`, `script.js`, `i18n.js`

## ⚡ 启动必读（两步）
1. **`CLAUDE_TASK.md`** — Claude + Gemini 共用交接文件，记录当前任务、测试进度、遗留风险。每次启动必读，完成任务后更新。
2. **`dev_log.md`** — 完整修改历史，了解改动背景时查阅。

## 编码规范
- **包管理**: 使用 `npm` (存在 `package.json`)。
- **前端页面**: 注意多版本的 HTML 和 CSS (带有 `v0x` 后缀)。修改前必须确认目标版本。
- **多语言**: 关注 `i18n.js`。

## Gemini CLI 特定工作流规则
1. **先读后改 (Read Before Edit)**: 在修改文件前，必须使用 `read_file` 或 `grep_search` 阅读相关代码。
2. **版本确认**: 遇到多个版本文件（如 `index-v01.html`, `index-v02.html`）时，修改前务必向用户确认或基于上下文确定最新/活跃版本。
3. **强制验证**: 修改代码后，如果适用，尝试运行本地构建或预览命令验证。
4. **最小化更改**: 只修改被要求的相关部分。不要进行不相关的“清理”或重构。
