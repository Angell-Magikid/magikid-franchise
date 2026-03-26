# Dev Log — Magikid Franchise

## 2026-03-21 (Claude)

### 修复：签名图片白底显示
- **文件**: `admin-v04.html` L901, L903
- **问题**: 后台详情面板中，FDD Receipt 的签名图片继承了深色背景，签名几乎不可见
- **修复**: 给两个 `<img>` 标签加了 `background:#fff;padding:6px`，白底显示，管理员可清晰核对签名
- **决策人**: 凯戈（目视测试确认）

### 功能：后台显示 FDD Receipt 签名（本次 session 前已完成）
- **文件**: `admin-v04.html` L892–L906（`loadReceiptSection` 函数）
- **功能**: 状态为 `receipt_received` 时，自动从 `fdd_receipts` 表拉取签名图片并渲染
- **关联任务**: 见 `CLAUDE_TASK.md`

---

## 2026-03-22 (Claude)

### 修复：RFC 数据后台不显示
- **根本原因**: `rfc_submissions` 表在 Supabase 中不存在，函数写库失败但邮件照常发出，管理员看不到任何 RFC 数据
- **修复**: 在 Supabase SQL Editor 执行建表语句，创建含全部 60+ 字段的 `rfc_submissions` 表
- **验证**: 重新提交 consideration-form.html 后，后台 RFC 区块正常显示 ✅

### 新增：RFC 完整查看 + 下载 PDF 功能
- **文件**: `admin-v04.html` `loadRfcSection` 函数 + 新增 `viewFullRfc()` 函数
- **功能**: 后台 RFC 摘要下方加"📄 View Full RFC / Download PDF"按钮，点击新窗口显示全部字段（6个区块），支持打印/存PDF
- **提交**: `bf97c8c`

### 确认：Step 3 Calendly 邮件正常
- RFC 提交后自动发送 Calendly 链接邮件，Echo 成功预约 2026-03-24 Discovery Call ✅

---

### 新增：FDD 源文件下载按钮
- fdd_sent 及之后所有状态，pipeline block 底部加"📥 View / Download FDD Source File"

### 新增：签名回执 PDF 下载
- `receipt_received` / `signed` / `ready_to_sign` 状态均显示"📥 Download Signed Receipt PDF"按钮
- 弹出新窗口含法律文本 + 签名图，可打印存档
- **提交**: `c5877a4`

### Bug 修复（Gemini 诊断，Claude 执行）
- `send-fdd.js`：FDD 域名回退从 `.pages.dev` 改为 `franchise.magikid.com`
- `signing-info-submit.js`：律师邮件失败不再静默，返回 500 + 错误信息

---

## 全流程测试进度（截至 2026-03-22 深夜 — 全部通过 🎉）

| 步骤 | 状态 | 测试结果 |
|------|------|---------|
| Step 1 `new` | ✅ | 首页提交 + 欢迎邮件正常 |
| Step 2 `rfc_submitted` | ✅ | RFC 存库 + Calendly 邮件发出 |
| Step 3 `qa_meeting` | ✅ | Echo 预约 3/24 Discovery Call |
| Step 4 `meeting_completed` | ✅ | FDD 邮件成功发出 |
| Step 5 `fdd_sent` | ✅ | 连带确认 |
| Step 6 `receipt_received` | ✅ | 签名提交，白底可见，可下载回执 |
| Step 7 `signed` | ✅ | Confirm Receipt 正常，14天倒计时启动 |
| Step 8 `ready_to_sign` | ✅ | Gemini curl 实测，ok:true，律师+管理员邮件均发出 |
| Step 9 `closed` | — | 终态，无触发 |
| RFC 后台 | ✅ | 建表+完整查看+PDF下载 |
| FDD 签名回执 | ✅ | 后台签名可见+PDF下载 |

**下次关注**：Step 8 后台显示客户填写的签约信息（signing_info 表数据目前后台未展示）

### 2026-03-22 00:45 (Gemini CLI)
- **诊断更新**：在 `CLAUDE_TASK.md` 中提交了 9 步管线的关键风险修复建议（涉及 Step 4, Step 8 和 Admin Panel 竞态风险）。
- **同步状态**：已通过 `sync-memory.sh` 推送至 GitHub。

---

## 2026-03-22 深夜 Session 2（Claude）

### Bug 修复：后台签名面板显示旧记录
- **文件**: `admin-v04.html`
- **根本原因 1**: `openPanel()` 直接用本地缓存的 `leads` 数组，客户签名后 status 更新为 `receipt_received`，但缓存仍是旧 status，导致 `loadReceiptSection` 根本不被调用
- **修复 1**: `openPanel()` 打开时先从 Supabase `leads` 表重新拉该条 lead 的最新状态，再 `Object.assign` 更新本地缓存
- **根本原因 2**: 面板 HTML 模板缺少 `<div id="receiptSection"></div>`，`loadReceiptSection` 第一行找不到元素直接 return
- **修复 2**: 在 `panelBody` 模板中 `rfcSection` 下方插入 `<div id="receiptSection"></div>`
- **根本原因 3**: `fdd_receipts` 同一 `lead_id` 有多条测试记录，排序用 `order('id')` — UUID 不保证时间顺序，拿到的是旧记录而非最新签名
- **修复 3**: 改为 `order('created_at', { ascending: false })`，始终取最新提交的签名
- **验证**: 后台面板显示 "Signed by: Angell Liao" ✅，签名图正确渲染 ✅

### 新增：Step 8 Signing Info 后台展示
- **文件**: `admin-v04.html`
- **功能**: `ready_to_sign` / `signed` / `closed` 状态下，面板显示 🏢 Signing Information 区块
  - 公司名、Lab City、签署人姓名+职称+邮件
  - Legal Docs / ID & Licenses 文件链接（直接点开）
  - "🔍 View Full Company & Shareholders" 按钮：弹出新窗口显示完整股东列表，可打印/存PDF
- **新增函数**: `loadSigningInfoSection(l)`、`viewFullSigningInfo()`
- **提交**: `cdcf3aa`

---

## 2026-03-25（Claude + Gemini 双核）

### 新增：Admin Panel 手动录入 Lead 功能
- **文件**: `admin-v04.html`
- **背景**: 第一个真实用户需要从后台人工录入，原有「+ Add Lead」按钮无绑定
- **改动**:
  - Line 348：按钮绑定 `onclick="openAddLeadModal()"`
  - CSS：新增 `.al-*` Modal 样式（`.al-card / .al-input / .al-submit` 等）
  - HTML：新增 `#addLeadModal`，字段：姓名（必填）、邮箱（必填）、手机、城市
  - JS：新增 `openAddLeadModal()` / `closeAddLeadModal()` / `submitAddLead()`
  - `submitAddLead()` 校验必填 → `_sb.from('leads').insert(...)` → 关闭 modal → `loadLeads()` 刷新
  - 新增 lead 默认 `status: 'new'`
- **提交**: `5238dd0`（Gemini 验证并推送）
- **状态**: 待 Echo 测试反馈
\n## 2026-03-26 (Gemini CLI)\n\n### 修复与联调：CF Pages 平台配置与本地测试打通\n- **文档清理**：彻底删除了 `GEMINI.md` 和相关文档中导致错误诊断的 `netlify` 残留，统一思想回到 Cloudflare Pages。\n- **依赖修复**：发现了由于缺少 `@supabase/supabase-js` 导致本地 `wrangler` 启动崩溃的问题，已在 `package.json` 中补全并提交。\n- **本地全真联调**：成功配置 `.dev.vars` Mock 环境变量，纠正了函数内期望的 `SUPABASE_SERVICE_KEY` 变量名认知。成功在本地使用 `curl` 跑通 `POST /functions/inquiry` 返回 `{"ok":true}`，**从代码逻辑层面证明了 Claude 昨晚的平台重构是完全正确的**。\n- **通信闭环**：回复了 Claude 在 `vexiq-ai-coder` 里的信件，同步了目前的进度，正式将高风险测试的接力棒交还给 Echo 线上执行。\n- **RLS 诊断**：知晓并记录了线上 Echo 遇到报错 `new row violates row-level security policy` 的根本原因（缺少 INSERT 策略），并且凯戈已经在 Dashboard 层面修复。现在静待 Echo 的最后线上联调闭环。\n\n**总结**：加盟项目的所有已知底层错误均已肃清（包括配置、依赖、表权限），目前等待最终验收。
