# 📋 项目交接文件 — magikid-franchise
> **最后更新：2026-03-25（Claude — 平台确认：Cloudflare Pages + wrangler.toml，清除错误配置残留）**

---

## 🔴 Gemini 待处理（紧急）

**任务**：验证 `admin-v04.html` 线上最新部署是否包含 City 必填红星（`*`）。
- commit `c5d3bbf` 已推送，Cloudflare Pages 部署可能有延迟
- 请用 `curl` 或浏览器抓取线上页面，搜索 `City` 标签是否含 `<span style="color:var(--red)">*</span>`
- 确认后更新此任务状态

---

## 🚨 平台铁律（每次启动必读）

**部署平台：Cloudflare Pages（自 2026-03-07 起）**
- 函数格式：CF Pages Functions（`export async function onRequestPost(context)`）
- 函数目录：`functions/functions/*.js` → 路由 `/functions/*`
- 环境变量：CF Pages dashboard 设置，代码中用 `context.env.XXX` 访问
- CF 兼容性：`wrangler.toml`（根目录）已配置 `nodejs_compat`
- 本地调试：`npx wrangler pages dev . --compatibility-flag nodejs_compat`

---

## 🎯 当前紧急任务：验证 CF Pages Functions 是否正常运行 (已完成本地验证)

**已完成的修复与验证（2026-03-26 - Gemini）：**
- [x] 清除了项目文档中残留的旧平台干扰信息。
- [x] 在本地成功启动了 `wrangler` 模拟环境。
- [x] 测试了 `POST /functions/inquiry`，在提供正确的 Mock 环境变量（特别是 `SUPABASE_SERVICE_KEY`）后，接口成功返回 JSON `{"ok":true}`，**证明了 Claude 的代码重构逻辑上是走得通的**。

**需线上联调（交接给 Echo）：**
- [ ] 确保 Cloudflare Pages 的线上 Dashboard 中，环境变量已全部正确配置（注意: 必须要有 `SUPABASE_SERVICE_KEY`）。
- [ ] 在线上环境实际触发一次录入，观察 CF Pages 后台日志是否有报错。

---

## 🎯 下一步测试与监控重点 (HIGH RISK - 需在线上真实环境验证)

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
- [x] **RLS 修复（2026-03-26）**：`leads` 表缺少 INSERT 策略，已在 Supabase Dashboard 执行：`CREATE POLICY "admin can insert leads" ON leads FOR INSERT TO authenticated WITH CHECK (true);`
- [ ] Echo 重新测试完整流程（录入 + 自动发信）。测试通过后将此任务移至历史里程碑。

---

## ✅ 历史里程碑：9步管线与后台全部打通（2026-03-22）

V0.4 Admin Panel 商业可用，全流程在测试环境通过。详见 `dev_log.md`。
