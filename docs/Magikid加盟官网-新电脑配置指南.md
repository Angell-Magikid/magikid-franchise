---
title: "Magikid 加盟官网 — Mac mini M4 配置指南"
---

# Magikid 加盟官网 — Mac mini M4 配置指南

**适用机器：** Mac mini（M4 芯片 · 16GB · 256GB）
**GitHub 仓库：** github.com/kaigeliao2018/magikid-franchise（私有）
**预计完成时间：** 约 30–40 分钟
**文档版本：** 2026-03-06

---

## 准备工作：打开终端

按 `Command + 空格`，搜索 **Terminal**，回车打开。

> 本文所有命令均在终端输入，输完按回车执行。命令前的 `$` 不用输入。

---

## 第一阶段：系统工具安装

### 第一步：确认系统信息

```bash
sw_vers
```

✅ 正常输出：
```
ProductName:    macOS
ProductVersion: 15.x.x
```

```bash
uname -m
```

✅ 正常输出：`arm64`（M4 芯片固定为此，确认即可）

---

### 第二步：安装 Xcode 命令行工具

所有开发工具的前提依赖，必须第一个装。

```bash
xcode-select --install
```

弹出安装窗口后点「安装」，等待完成（约 5 分钟）。

**验证：**
```bash
xcode-select -p
```
✅ 输出：`/Library/Developer/CommandLineTools`

---

### 第三步：安装 Homebrew

Mac 上的软件包管理器，后续工具都通过它安装。

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

安装过程中输入 Mac 登录密码时，**光标不动属于正常现象**，输完回车即可。

**M4 芯片必须执行以下两行**（安装结束后终端也会提示你执行）：

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

**验证：**
```bash
brew --version
```
✅ 输出：`Homebrew 4.x.x`

---

### 第四步：安装 Git 并配置身份

```bash
brew install git
```

**验证：**
```bash
git --version
```
✅ 输出：`git version 2.x.x`

**配置身份信息（commit 记录会显示这个，必填）：**
```bash
git config --global user.name "团队成员名字"
git config --global user.email "新注册的GitHub邮箱"
```

**验证：**
```bash
git config --global --list
```
✅ 看到 `user.name` 和 `user.email` 两行即为成功。

---

### 第五步：安装 Node.js

```bash
brew install node
```

**验证：**
```bash
node --version
npm --version
```
✅ 两行都有版本号（如 `v20.x.x` / `10.x.x`）即为成功。

---

### 第六步：注册新 GitHub 账号

在浏览器打开 **github.com**，点右上角「Sign up」注册新账号。

注册完成后，**将新账号名告知凯戈**，由凯戈在仓库中添加你为协作者：

> 凯戈操作路径：
> GitHub → magikid-franchise 仓库 → Settings → Collaborators → Add people → 输入新账号名

你会收到一封邀请邮件，点击邮件中的「Accept invitation」接受邀请。

**确认已收到邀请并接受后，再进行下一步。**

---

### 第七步：安装 GitHub CLI 并登录新账号

```bash
brew install gh
```

**验证：**
```bash
gh --version
```
✅ 输出：`gh version 2.x.x`

**登录新注册的 GitHub 账号：**
```bash
gh auth login
```

交互步骤：
1. 选 `GitHub.com` → 回车
2. 选 `HTTPS` → 回车
3. 选 `Login with a web browser` → 回车
4. 终端显示 8 位验证码，**先复制这个码**
5. 浏览器打开 GitHub 授权页，粘贴验证码 → 点授权（用新注册的账号登录）

**验证：**
```bash
gh auth status
```
✅ 输出中看到新账号名已登录即为成功：
```
github.com
  ✓ Logged in to github.com account （你的新账号名）
  - Active account: true
```

---

### 第八步：安装 Netlify CLI

```bash
npm install -g netlify-cli
```

**验证：**
```bash
netlify --version
```
✅ 输出：`netlify-cli/17.x.x`

---

### 第九步：安装 Claude Code（AI 开发助手）

Claude Code 是团队开发的 AI 助手，帮助编写代码、理解项目上下文。

```bash
npm install -g @anthropic-ai/claude-code
```

**验证：**
```bash
claude --version
```
✅ 输出：`claude-code x.x.x`

**登录 Claude 账号（首次启动时会引导）：**
```bash
claude
```

按提示在浏览器完成 Anthropic 账号授权。输入 `/exit` 退出。

---

## 第二阶段：项目文件夹结构搭建

Magikid 所有项目统一放在 `~/projects/` 下，方便管理。

### 第十步：创建项目目录

```bash
mkdir -p ~/projects
cd ~/projects
```

**克隆加盟官网仓库（需已接受第六步的协作者邀请）：**
```bash
git clone https://github.com/kaigeliao2018/magikid-franchise.git
```

**进入项目，验证文件：**
```bash
cd magikid-franchise
ls
```

✅ 应看到：
```
index-v03.html   admin-v03.html   i18n.js
styles-v03.css   netlify/         netlify.toml   package.json
```

> **未来其他 Magikid 项目也放在 ~/projects/ 下：**
> ```
> ~/projects/magikid-franchise/    ← 加盟官网（本项目）
> ~/projects/magicode-website/     ← MagiCode 官网
> ~/projects/vexiq-ai-coder/       ← MagiCode App
> ```

---

### 第十一步：安装项目依赖

```bash
npm install
```

**验证：**
```bash
ls node_modules | head -5
```
✅ 看到若干文件夹名即为成功。

---

### 第十二步：配置环境变量

```bash
cp .env.example .env
open -e .env
```

在打开的文件中填入以下值：
```
SUPABASE_URL=（由团队指定负责人注册 supabase.com 后获取，在 Settings → API 中）
SUPABASE_SERVICE_KEY=（同上，supabase.com → Settings → API → service_role key）
RESEND_API_KEY=（由团队指定负责人注册 resend.com 后生成，在 API Keys 中）
FROM_EMAIL=noreply@magikid.com
NOTIFY_EMAIL=echo@magikid.com
```

> **说明：**
> - Supabase 和 Resend 由团队内**一人负责注册**，注册完将以上三个 KEY 发给所有成员填写
> - 两边共用同一套 KEY，确保表单数据统一汇入同一个数据库
> - `FROM_EMAIL` 和 `NOTIFY_EMAIL` 直接填写，无需注册
> - `.env` 文件不会上传 GitHub，只存在本地，安全

---

### 第十三步：本地预览验证

```bash
netlify dev
```

✅ 看到：`◈ Netlify Dev ✔ Ready on http://localhost:8888`

打开浏览器，访问 `http://localhost:8888`，确认网站正常显示。

按 `Control + C` 停止服务。

---

## 第三阶段：Claude Code 记忆与知识库配置

Claude Code 的记忆功能让它记住 Magikid 项目背景，不需要每次重新解释。

### 第十四步：初始化 Claude Code 记忆目录

```bash
cd ~/projects/magikid-franchise
claude
```

首次启动后输入 `/exit` 退出，Claude Code 会自动创建记忆目录。

**找到记忆目录路径：**
```bash
ls ~/.claude/projects/
```

看到一个哈希命名的文件夹（如 `-Users-xxx`），记下完整名字：
```bash
ls ~/.claude/projects/（文件夹名）/memory/
```

---

### 第十五步：同步 Magikid 知识库文件

向上海凯戈索取以下四个文件，按路径放置：

| 文件 | 存放路径 | 内容说明 |
|------|---------|---------|
| `MEMORY.md` | `~/.claude/projects/（哈希）/memory/MEMORY.md` | Magikid 全局项目索引 |
| `dev_rules.md` | `~/.claude/projects/（哈希）/memory/dev_rules.md` | 开发规范与常见错误 |
| `franchise-site.md` | `~/.claude/projects/（哈希）/memory/projects/franchise-site.md` | 加盟官网技术规范 |

**创建子目录：**
```bash
mkdir -p ~/.claude/projects/（哈希）/memory/projects
```

文件放好后，重新进入 Claude Code 验证：
```bash
cd ~/projects/magikid-franchise
claude
```

Claude Code 启动时会自动读取记忆文件，无需额外操作。

---

## 第四阶段：日常开发流程

### 每次开始开发前（必做）

```bash
cd ~/projects/magikid-franchise
git pull
```

✅ 拉取最新代码，保证和上海版本一致。

### 开发完成后推送

```bash
git add .
git commit -m "说明改了什么"
git push
```

### Commit 说明规范

| 前缀 | 用途 | 示例 |
|------|------|------|
| `feat:` | 新功能 | `feat: 后台新增搜索功能` |
| `fix:` | 修复问题 | `fix: 表单提交报错` |
| `update:` | 内容更新 | `update: 更新中文翻译` |
| `style:` | 样式调整 | `style: 手机端按钮间距` |
| `chore:` | 杂项 | `chore: 更新依赖` |

### 两地协作推送时间约定

| 地点 | 推送时间 | 说明 |
|------|---------|------|
| 上海（凯戈）| 每天晚上 22:00 前 | 当天开发完成后推送 |
| 美国（团队）| 每天上午 | 上班后推送，时差天然错开 |

> **核心原则：每次推送前必须先执行 `git pull`。**

---

## 常见问题

**Q：`brew: command not found`**
A：需要执行第三步的两行 `echo` 和 `eval` 命令，重新打开一个终端窗口再试。

**Q：clone 仓库时提示 `Repository not found`**
A：确认已接受协作者邀请（查收邮件）。若已接受仍报错，联系凯戈确认账号是否已添加。

**Q：`git pull` 提示冲突**
A：联系凯戈，确认保留哪一方的修改后，手动修改文件，重新 commit 推送。

**Q：`netlify dev` 启动报错**
A：检查 `.env` 文件格式，每行 `KEY=value`，等号两侧不要有空格，文件开头不要有 BOM。

**Q：Claude Code 不认识项目背景**
A：确认记忆文件已按第十五步正确放置，路径中的哈希值要和实际目录一致。

---

## 配置完成检查清单

全部完成后逐项勾选：

- [ ] `brew --version` 有输出
- [ ] `git --version` 有输出，user.name / user.email 已配置
- [ ] `node --version` 和 `npm --version` 均有输出
- [ ] 新 GitHub 账号已注册，已接受仓库协作者邀请
- [ ] `gh auth status` 显示新账号已登录
- [ ] `netlify --version` 有输出
- [ ] `claude --version` 有输出
- [ ] `~/projects/magikid-franchise/` 已克隆成功
- [ ] `npm install` 已执行，`node_modules` 存在
- [ ] `.env` 文件已配置真实 key
- [ ] `netlify dev` 能正常启动，浏览器能看到页面
- [ ] Claude Code 记忆文件已从上海同步

**全部勾选 = 配置完成，可以开始开发。**

---

*Magikid AI Robotics Lab · 内部文档 · 2026-03-06*
*Mac mini M4 · 16GB · 256GB · arm64*
