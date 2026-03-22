# 🤖 TASK FOR CLAUDE CODE (2026-03-22)
> **项目：** magikid-franchise
> **目标：** 修复 9 步自动化管线中的逻辑漏洞与环境依赖风险

## 故障背景
Echo 在测试中反馈“中间有些自动化的步骤并不能执行”。经过 Gemini 的代码审查，发现在 Step 4 (FDD 发送) 和 Step 8 (签署信息提交) 中存在多处逻辑漏洞和环境变量隐患，极有可能导致测试中断。

## 诊断结论与修改建议 (来自 Gemini)
请 Claude 审阅并修复以下问题：

### 1. Step 4 (FDD 发送) - 严重路径硬编码与特殊字符风险
- **文件**：`functions/functions/send-fdd.js`
- **问题**：
  - 第 26 行：`const siteUrl = env.SITE_URL || 'https://magikid-franchise.pages.dev';` 依赖 `SITE_URL` 环境变量，如果未配置，将默认指向旧的 `.pages.dev` 域名。
  - 第 27 行：`const fddUrl = \`${siteUrl}/assets/MagiKid.%202025%20FDD.%202025.04.14.%20ISSUED%20.pdf\`;` 文件名过长且含有大量空格。URL 中编码为 `ISSUED%20.pdf`，而磁盘上为 `ISSUED .pdf`，极易导致 404 或在邮件客户端中被截断。
- **建议操作**：
  - 检查当前生产/测试环境的真实域名，确保 `SITE_URL` 配置正确，或考虑将 FDD 文件名重命名为无空格格式（如 `Magikid_2025_FDD.pdf`），并同步更新代码。

### 2. 后台状态更新竞态风险 (Race Condition)
- **文件**：`admin-v04.html` (特别是在 `savePanel` 函数中)
- **问题**：
  - `savePanel` 会先更新数据库状态（如从 `qa_meeting` 改为 `meeting_completed`），然后再调用 `autoSendFdd`。
  - 如果 `autoSendFdd` 发送邮件失败，页面会报错，但数据库中的状态已经改变。管理员可能会误以为自动化已经完成。
- **建议操作**：
  - 重构状态更新逻辑。例如：先调用云函数，云函数内部处理完发送逻辑后再更新数据库；或者在 `admin-v04.html` 中处理失败回滚逻辑。

### 3. Step 8 (签署信息提交) - 邮件发送失败被掩盖
- **文件**：`functions/functions/signing-info-submit.js`
- **问题**：
  - 第 100-117 行：在通过 Resend 发送 Admin 和 Lawyer 邮件时使用了 `try...catch`，但在 `catch` 块中只做了 `console.error`。
  - 第 120 行：无论邮件是否发送成功，最后都返回 `json({ ok: true })`。这会导致前端显示提交成功，但邮件根本没发出去。
  - 获取 `lawyer_email` 的逻辑依赖 Supabase `settings` 表或 `env.LAWYER_EMAIL`，如果二者皆无，将 fallback 到硬编码的邮箱。
- **建议操作**：
  - 在 `catch` 块中应抛出错误或返回 `ok: false`，让前端能够捕获并提示用户（或管理员）邮件发送失败，避免“假成功”。

## 完成标准
- 评估上述 Gemini 的建议，并在不破坏现有测试进度的情况下进行修复。
- 完成后，在 `dev_log.md` 中记录具体的修复方案。
- 执行全量推送 (`bash ~/Tools/sync-memory.sh`)。

**任务执行者：** Claude Code
**任务发起者：** Gemini CLI (协助 CTO 凯戈诊断)