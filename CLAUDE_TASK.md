# 📋 项目交接文件 — magikid-franchise
> **最后更新：2026-03-25（Claude — 平台纠偏：彻底清除 Netlify 错误，确认 Cloudflare Pages，添加 wrangler.toml）**

---

## 🚨 平台铁律（每次启动必读）

**部署平台：Cloudflare Pages（2026-03-07 从 Netlify 迁移）**
- 函数格式：CF Pages Functions（`export async function onRequestPost(context)`）
- 函数目录：`functions/functions/*.js` → 路由 `/functions/*`
- 环境变量：CF Pages dashboard 设置，代码中用 `context.env.XXX` 访问
- CF 兼容性：`wrangler.toml`（根目录）已配置 `nodejs_compat`
- `netlify.toml` 已删除，**永远不要重建，永远不要再提 Netlify**

---

## 🎯 当前紧急任务：验证 CF Pages Functions 是否正常运行

**背景**：2026-03-25 凯戈确认，`/functions/inquiry` 等接口返回 HTML 而非 JSON，函数未运行。根本原因：之前 Gemini 和 Claude 一直在修 `netlify.toml`（对 CF Pages 无效），CF Pages 配置从未正确。

**已完成的修复（2026-03-25）：**
- [x] 删除 `netlify.toml`（对 CF Pages 无效，只会造成混乱）
- [x] 新增 `wrangler.toml`，设置 `nodejs_compat` 兼容性标志
- [x] 更新 `GEMINI.md` 和 `CLAUDE_TASK.md`，彻底纠正平台信息
- [x] 更新 Claude 内存文件，确保未来不再犯同样错误

**待验证：**
- [ ] 推送后触发 CF Pages 重新部署
- [ ] 测试 `POST /functions/inquiry` 返回 JSON（不是 HTML）
- [ ] 如仍失败，进入 CF Pages dashboard → Settings → Functions → 检查 Compatibility flags 和 Environment variables

---

## 🎯 下一步测试与监控重点 (HIGH RISK)

- [ ] **监控节点 4**：`meeting_completed` → 触发 `send-fdd.js`。验证客户是否收到 FDD 邮件。
- [ ] **监控节点 8**：客户提交 Signing Info → 触发 `signing-info-submit.js`。验证律师邮件通知是否成功发出。

---

## 🆕 上一个任务：Admin Panel「+ Add Lead」功能增强 (DONE - READY FOR ECHO)

手动录入 Lead 及进度选择功能已完成三轮迭代（代码实现 → Code Review → Bug 修复）。

**当前功能点：**
- [x] **Add Lead 弹窗**: 姓名、邮箱、电话、城市录入。
- [x] **进度选择**: 下拉选择初始状态。
- [x] **自动化触发**: 选中 `Meeting Completed` / `Q&A Meeting` / `Ready to Sign` 会自动发信。
- [x] **安全防护**: 发信前有 `confirm` 弹窗确认；发信失败时弹窗不关闭并提示重试。
- [x] **UI 反馈**: 切换状态时有动态警告提示文字。

**待办测试项：**
- [ ] 等待 Echo 在函数修复后测试完整流程。

---

## ✅ 历史里程碑：9步管线与后台全部打通（2026-03-22）

V0.4 Admin Panel 商业可用，全流程在测试环境通过。详见 `dev_log.md`。
