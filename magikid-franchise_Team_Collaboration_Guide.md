# magikid-franchise 团队协作执行指南

> 生成日期：2026-04-01 | 适用角色：新加入的开发同事

---

## 📋 项目快速信息

| 属性 | 值 |
|------|-----|
| **项目** | Magikid AI Robotics Lab 加盟官网 |
| **线上地址** | https://franchise.magikid.com |
| **部署平台** | Cloudflare Pages（⚠️ 不是 Netlify，不是 Vercel） |
| **数据库** | Supabase（PostgreSQL） |
| **邮件服务** | Resend |
| **代码仓库** | https://github.com/kaigeliao2018/magikid-franchise（私有） |
| **主分支** | `main` |
| **技术栈** | HTML + 原生 JS + Cloudflare Pages Functions（Node.js） |

---

## 🚀 同事快速入门（5 分钟）

### 第 1 步：获取仓库访问权限

把你的 GitHub 用户名发给凯戈，等待收到仓库邀请邮件后接受邀请。

### 第 2 步：克隆项目

```bash
git clone https://github.com/kaigeliao2018/magikid-franchise.git
cd magikid-franchise
```

### 第 3 步：安装依赖

```bash
npm install
```

### 第 4 步：配置本地环境变量

```bash
# 复制环境变量模板
cp .env.example .dev.vars
```

用文本编辑器打开 `.dev.vars`，向凯戈索取以下三个密钥并填入：

```env
SUPABASE_URL="向凯戈索取"
SUPABASE_SERVICE_KEY="向凯戈索取"
RESEND_API_KEY="向凯戈索取"
```

### 第 5 步：启动本地开发服务器

```bash
npx wrangler pages dev . --compatibility-flag nodejs_compat
```

启动成功后访问：`http://localhost:8788`

### 第 6 步：验证环境正常

```bash
curl -X POST http://localhost:8788/functions/inquiry \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","phone":"123456","city":"Studio City"}'
```

预期返回：`{"ok":true}`

### 第 7 步：启动 Claude Code（AI 编程助手）

```bash
claude
```

---

## 📁 项目结构说明

```
magikid-franchise/
├── index.html                      # 首页（营销着陆页）
├── admin.html / admin-v04.html     # 后台管理面板（生产版用 admin-v04.html）
├── consideration-form.html         # RFC 申请表（加盟意向长表单）
├── signing-info.html               # 签约信息提交页
├── fdd-receipt.html                # FDD 收据签名页
├── styles-v03.css                  # 主样式文件（当前生产版）
├── script.js                       # 前端逻辑（地图、表单、状态管理）
├── i18n.js                         # 多语言（英文/中文）
├── functions/functions/            # 后端 Serverless 函数（Cloudflare Pages）
│   ├── inquiry.js                  # Step 1：首页表单提交
│   ├── rfc-submit.js               # Step 2：RFC 长表单提交
│   ├── send-qa-meeting.js          # Step 3：发送 Q&A 会议邮件
│   ├── send-fdd.js                 # Step 4：发送 FDD 文件
│   ├── fdd-receipt-submit.js       # Step 6：FDD 签名回执
│   ├── signing-info-submit.js      # Step 8：签约信息提交（最复杂，232行）
│   ├── send-signing-request.js     # 发送签约邀请给律师
│   ├── send-reminder.js            # 发送提醒邮件
│   ├── cron-reminder.js            # 定时提醒（14天签约倒计时）
│   └── meeting-scheduled.js        # 会议日程同步
├── data/locations.json             # 全球城市 GPS 坐标数据
├── assets/                         # PDF 文档（招商册、FDD）
├── wrangler.toml                   # Cloudflare Pages 配置
├── package.json                    # npm 依赖（Supabase SDK）
├── .env.example                    # 环境变量模板（不含真实密钥）
├── .gitignore                      # 已屏蔽 .dev.vars / .wrangler/
├── CLAUDE.md                       # Claude Code 启动规则（必读）
├── CLAUDE_TASK.md                  # 当前任务、进度、风险点（必读）
├── dev_log.md                      # 完整修改日志
└── ECHO_BUG_REPORT.md              # Bug 追踪档案
```

> ⚠️ **多版本文件说明**：项目中存在 `admin-v01.html`、`v02`、`v03`、`v04` 等历史版本，当前生产版是 `admin-v04.html`。修改前务必确认目标文件版本。

---

## 🔄 核心业务流程（9 步加盟管线）

整个加盟流程是一个**状态机**，每个状态变更会自动触发邮件和数据库操作：

| 步骤 | 数据库状态 | 触发方式 | 自动执行 |
|------|-----------|---------|--------|
| 1 | `new` | 客户填首页表单 | 发欢迎邮件 + 通知管理员 |
| 2 | `rfc_submitted` | 客户填 RFC 长表单 | 发 Calendly 会议邀请 |
| 3 | `qa_meeting` | 后台手动切换 | 发 Q&A 会议邮件 |
| 4 | `meeting_completed` | 后台手动切换 | 发送 FDD 文件 🔴 |
| 5 | `fdd_sent` | Step 4 自动触发 | 中间过渡状态 |
| 6 | `receipt_received` | 客户签名提交 | 存签名 + 通知管理员 |
| 7 | `signed` | 后台确认签名 | 启动 14 天倒计时 |
| 8 | `ready_to_sign` | 后台手动切换 | 发签约邮件给律师 🔴 |
| 9 | `closed` | 后台手动切换 | 终结状态 |

> 🔴 = 高风险节点，触发后无法撤回邮件

---

## 👥 团队协作工作流

### 日常开发流程

```
凯戈提需求
    ↓
读 CLAUDE_TASK.md（了解任务与风险）
    ↓
创建特性分支
    ↓
开发 + 本地测试
    ↓
git commit + push
    ↓
Cloudflare 自动部署（1-5分钟）
    ↓
Echo 线上验收
    ↓
更新 CLAUDE_TASK.md / dev_log.md
```

### 方案 A：单人顺序开发

```bash
git checkout -b feat/your-feature-name
# 开发...
git add <具体文件>
git commit -m "feat: 功能描述"
git push origin feat/your-feature-name
```

### 方案 B：并行开发（Git Worktrees，推荐多人同时开发时使用）

```bash
# 主开发者：创建并行工作目录
git worktree add ../magikid-franchise-feature feat/new-feature

# 在独立目录中开发，不影响主目录
cd ../magikid-franchise-feature
# 开发...
git commit -m "feat: 并行功能"

# 完成后合并并清理
cd ../magikid-franchise
git merge feat/new-feature
git worktree remove ../magikid-franchise-feature
```

---

## ⚠️ 重要规则（务必遵守）

### 1. 环境变量访问方式

```javascript
// ✅ 正确：Cloudflare Pages Functions 环境
const url = context.env.SUPABASE_URL;
const key = context.env.SUPABASE_SERVICE_KEY;

// ❌ 错误：会返回 undefined
const url = process.env.SUPABASE_URL;
```

### 2. 部署平台确认

- 生产环境：**Cloudflare Pages**（不是 Netlify、不是 Vercel）
- 密钥配置位置：Cloudflare Pages Dashboard → Settings → Environment Variables
- 本地开发密钥位置：`.dev.vars`（已加入 .gitignore，不会被提交）

### 3. 修改文件前必做

```bash
git status        # 检查当前改动状态
git diff          # 查看未提交的差异
```

### 4. 提交规范

```bash
git add functions/functions/inquiry.js    # 指定文件，不要 git add -A
git commit -m "fix: 修复邮件发送逻辑"
git push origin main
```

---

## 🗄️ 数据库表结构速查

| 表名 | 用途 | 关键字段 |
|------|------|--------|
| `leads` | 核心客户表 | `id`, `name`, `email`, `status`, `city` |
| `rfc_submissions` | RFC 申请详情（60+字段） | `lead_id`, 公司信息, 股东信息 |
| `fdd_receipts` | FDD 签名回执 | `lead_id`, `signed_image`, `created_at` |
| `signing_info` | 签约信息 | `lead_id`, 公司名, Lab City, 签署人 |

---

## 🛡️ 数据保护与恢复

### 常规保护

```bash
# 开始工作前先备份当前状态
git stash                          # 暂存未提交改动
git checkout -b backup/$(date +%Y%m%d)  # 创建备份分支
```

### 快速恢复命令

```bash
# 撤销最近一次 commit（保留文件改动）
git reset HEAD~1

# 撤销文件修改（回到最近一次 commit）
git checkout -- <文件名>

# 查看最近 5 条提交记录
git log --oneline -5

# 回退到某个特定 commit
git checkout <commit-hash> -- <文件名>
```

### 数据库恢复

- Supabase Dashboard 可查看完整操作日志
- 联系凯戈获取 Supabase 管理权限

---

## 🆘 常见问题排查

**Q1：后端函数返回 500 或 undefined**

```bash
# 检查 .dev.vars 是否正确配置
cat .dev.vars

# 检查函数是否使用了 context.env（而不是 process.env）
grep -r "process.env" functions/
```

**Q2：`row violates row-level security policy`（Supabase 报错）**

原因：Supabase 表缺少 INSERT 权限策略。联系凯戈在 Supabase Dashboard 执行策略配置。

**Q3：Cloudflare 部署后改动没生效**

原因：CF 有缓存或部署延迟（通常 1-5 分钟）。等待后刷新，或在 CF Dashboard → Deployments 查看部署状态。

**Q4：本地 wrangler 启动报错**

```bash
# 重新安装依赖
rm -rf node_modules
npm install

# 确认 wrangler 版本
npx wrangler --version
```

**Q5：签名图片在后台显示全黑**

原因：图片继承了深色背景。给 `<img>` 标签加 `background:#fff; padding:6px`（此问题已修复，见 dev_log.md）。

---

## 📝 新同事入职检查清单

- [ ] 收到 GitHub 仓库邀请并接受
- [ ] 克隆仓库成功
- [ ] 安装依赖（`npm install`）成功
- [ ] 向凯戈获取密钥，配置 `.dev.vars`
- [ ] 本地启动成功（`npx wrangler pages dev .`）
- [ ] 验证接口正常（`curl /functions/inquiry` 返回 `{"ok":true}`）
- [ ] 阅读 `CLAUDE.md`、`CLAUDE_TASK.md`、`dev_log.md`
- [ ] Claude Code 启动成功（`claude`）
- [ ] 创建特性分支完成第一个小修改
- [ ] 成功提交并推送到 GitHub

---

## 👨‍💻 团队联系

| 角色 | 负责 |
|------|------|
| **凯戈（CTO）** | 产品决策、Supabase 配置、密钥管理 |
| **Claude（AI）** | 代码实现、架构设计 |
| **Gemini（AI）** | 本地测试、故障诊断 |
| **Echo（QA）** | 线上验收测试 |

---

*本文档由 Claude Code 基于项目实际代码自动生成 — 2026-04-01*
