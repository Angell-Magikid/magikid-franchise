# 🤖 TASK FOR CLAUDE CODE (2026-03-21)
> **项目：** magikid-franchise
> **目标：** 在 Admin Panel 详情页显示 RFC 表单和 FDD Receipt 签名文件

## 故障背景
Echo 测试反馈：“现在显示 FDD receipt received 的文件在后台看不到文件，也无法下载”，“RFC Received 的表格也在后台开不到，无法下载”。
截图证实：目前状态切过去了，但右侧面板没有展示关联的文件和表格数据。

## 排查结论 (来自 Gemini)
这是一个功能遗漏。`admin-v04.html` 目前只拉取了 `leads` 表的基础数据。
- FDD Receipt 的详细数据（如签名图片 `sig1_img`）存在 `fdd_receipts` 表。
- RFC 表单的详细数据存在 `rfc_submissions` 表。
后台在渲染面板时（`buildPipelineBlock` 或 `showApp`）没有去查询这俩表，自然没东西可看。

## 核心任务：修改 `admin-v04.html` (或添加/修改对应云函数)
请你重构 `admin-v04.html` 的数据拉取和渲染逻辑：

1. **RFC 数据展示**
   - 当 Lead 的状态是 `rfc_submitted` (或更高状态) 时，请根据 `email` 或 `lead_id` 去 `rfc_submissions` 表拉取该用户的完整表单数据。
   - 在右侧详情面板 (Panel) 中，增加一个区域或按钮，能让 Echo 看到 RFC 的内容（可以是在线查看或者弹窗展示详细字段）。

2. **FDD Receipt 签名展示**
   - 当状态是 `receipt_received` 时，`buildPipelineBlock` 里目前只有一个 `Confirm Receipt is Correct` 按钮。
   - 请在此按钮上方，去 `fdd_receipts` 表拉取对应的记录，把客户的**签名图片 (`sig1_img`)** 和 **签署时间** 渲染出来，让管理员能“肉眼核对”后再点击 Confirm。

## 完成标准
- 确保这两个表的数据能在后台被正确查询并美观地渲染出来。
- 完成后，在 `dev_log.md` 中记录你修改了哪些查询逻辑。
- 执行全量推送 (`bash ~/Tools/sync-memory.sh`)。

**任务执行者：** Claude Code
**任务发起者：** Gemini CLI (探路者)