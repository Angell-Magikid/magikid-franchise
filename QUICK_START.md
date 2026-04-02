# 快速入门 Quick Start

> 给新加入的同事：按这份文档操作，30 分钟内跑通本地环境。

---

## 第 1 步：获取访问权限

把你的 **GitHub 用户名** 发给凯戈 → 等待仓库邀请邮件 → 接受邀请

同时向凯戈索取以下三个密钥（后面配置本地环境要用）：
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `RESEND_API_KEY`

---

## 第 2 步：克隆并安装

```bash
git clone https://github.com/kaigeliao2018/magikid-franchise.git
cd magikid-franchise
npm install
```

---

## 第 3 步：配置本地密钥

```bash
cp .env.example .dev.vars
```

打开 `.dev.vars`，填入凯戈给你的密钥：

```env
SUPABASE_URL="填入凯戈给你的值"
SUPABASE_SERVICE_KEY="填入凯戈给你的值"
RESEND_API_KEY="填入凯戈给你的值"
```

> ⚠️ `.dev.vars` 已加入 `.gitignore`，不会被 git 提交，放心填写。

---

## 第 4 步：启动本地服务器

```bash
npx wrangler pages dev . --compatibility-flag nodejs_compat
```

看到类似输出说明启动成功：
```
⛅️ wrangler 3.x.x
...
[wrangler:inf] Ready on http://localhost:8788
```

---

## 第 5 步：验证环境

```bash
curl -X POST http://localhost:8788/functions/inquiry \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","phone":"123456","city":"Studio City"}'
```

返回 `{"ok":true}` = 环境正常 ✅

---

## 第 6 步：必读文档（花 10 分钟）

按顺序读：

1. `CLAUDE.md` — 项目规则和 AI 使用规范
2. `CLAUDE_TASK.md` — **当前任务和风险点**（每次上线必读）
3. `dev_log.md` — 近期改动历史和背景

---

## 第 7 步：启动 Claude Code

```bash
claude
```

---

## 线上地址参考

| 页面 | 地址 |
|------|------|
| 首页 | https://franchise.magikid.com |
| 后台 | https://franchise.magikid.com/admin-v04.html |
| 赛队查询（另一个项目） | https://vex-competition-tracker.pages.dev/lookup |

---

## 遇到问题？

查看 `magikid-franchise_Team_Collaboration_Guide.md` 的「常见问题排查」章节，或直接问凯戈。
