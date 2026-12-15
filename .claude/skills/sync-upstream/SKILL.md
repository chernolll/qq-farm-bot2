---
name: sync-upstream
description: 同步上游仓库 muyuewang/qq-farm-bot-404 的 main 到本地 bot1 分支。用户说"同步上游/同步这个仓库的代码到bot1分支"时使用。
---

# 同步上游代码到 bot1 分支

上游：`https://github.com/muyuewang/qq-farm-bot-404`（git remote 名 `upstream`），目标分支：`bot1`。

## 步骤

1. 确认当前在 `bot1` 且工作区干净：`git status --short`、`git branch --show-current`。
   不干净先询问用户（提交或 stash），不要丢弃改动。
2. 确认 remote 存在，缺失则添加：
   `git remote get-url upstream || git remote add upstream https://github.com/muyuewang/qq-farm-bot-404.git`
3. 拉取：`git fetch upstream`
4. 查看差异：`git rev-list --left-right --count bot1...upstream/main`，
   `git log --oneline bot1..upstream/main`
5. 合并（用 merge，不 rebase，不 force push）：
   `git merge upstream/main --no-edit`
6. 有冲突时：逐个文件解决，保留 bot1 的本地定制，同时吸收上游修复；解决后 `git add` 并 `git commit`。
   冲突含义不明确时询问用户，不要整文件取一边。
7. 合并后验证：`cd core && npm test`、`cd web && npm run build`（或项目对应的类型检查/测试命令），
   汇报结果；失败如实说明。
8. 推送 `git push origin bot1` 属对外操作，仅在用户明确要求时执行。

## 注意

- 不对 `main` 分支操作，不 force push，不 reset 丢弃本地提交。
- 如上游更新了 TSDK/客户端版本，参考 `core/docs/tsdk-update-runbook.md`。
