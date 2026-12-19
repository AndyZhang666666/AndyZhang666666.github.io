# 三个可以带走结果的实验

[English](README.en.md) · [返回作品集](../README.md)

## 一道菜，三种拼法

[比较菜单](https://andyzhang666666.github.io/studio/menu/?example=compare) · [检索规则](menu/search.mjs) · [界面代码](menu/)

搜 `shawerma chicken wrap`，先看同一道菜怎样从没找到变成第一，再被另一种卷挤到第二。顶部的三种排序只针对当前输入。要复核整组结果，把候选规则从「补上音译别名」改为「放宽卷类，热销优先」，再导出 **JSON**。里面有完整菜单、两套规则、逐条目标菜和排序，能重算 18 条原创标注的结果。也可以自定义菜品或别名。

## 改一场戏

[把揭晓推迟到第 5 场](https://andyzhang666666.github.io/studio/script/) · [剧情规则](script/story.mjs) · [界面代码](script/)

阿禾还不知道寄信人是谁，哪句台词却已经说漏了嘴？逐句改成猜测、删掉对白或提前交代线索，再导出 **Markdown**。里面有修订稿、未处理的对白和修改记录。自带剧本时，需要作者标出知情对白。

<a name="writer-control"></a>

### 为什么把改写权留给编剧

第 3 场里，阿禾说「寄信的人是林岚」。把揭晓推迟到第 5 场，这句话就泄了底。她是在猜，还是已经看见了落款？两种改法会把故事带向不同的方向。

我选择只标出台词冲突，由作者决定怎么改。代价是作者要先标记哪些对白需要知道这个事实。没标的暗示可能漏掉，只改一句时，标记甚至可能比重写更慢。

| 同一份五场剧本 | 待处理的标记 |
| --- | ---: |
| 第 3 场揭晓寄信人 | 0 |
| 推迟到第 5 场 | 2 |
| 把第一句改成猜测 | 1 |
| 删去第二句 | 0 |

[复现这组操作](../scripts/test-studio.mjs)。计数只表示这份虚构剧本里还有几处标记待处理。全部处理完，仍要靠作者判断剧情是否成立。这个例子没有测量实际生产工时。

## 开拍前，这批生成要花多少？

[模拟第 2 镜失败重试](https://andyzhang666666.github.io/studio/credits/) · [记账规则](credits/ledger.mjs) · [界面代码](credits/)

点「模拟第 2 镜失败重试」，在独立示例里核对实扣 36 CR 和到期作废的 6 CR。要导出自己的 **JSON** 账本，先返回报价，确认预留，再逐镜结算、失败或重试。账本列出负责人、预留、扣款、退回与到期积分。CR 是示例单位，不涉及真实扣费。

三个实验在浏览器中运行。下载由你手动发起，无需密钥。

## 本地开发

在根目录运行 `node scripts/test-studio.mjs` 核对规则、账目与索引。启动本地预览后，`scripts/review-studio-browser.mjs` 可以使用 Playwright 与 Chrome 验证实际操作和下载。环境变量 `STUDIO_CAPTURE` 指定截图目录，`PLAYWRIGHT_MODULE` 可指定现有 Playwright 安装。

<details>
<summary>本地对照与演示说明</summary>

要查看当前代码，在仓库根目录运行 `node scripts/preview.mjs`，再打开 `http://127.0.0.1:8860/studio/script/`。在线试用可直接进入[改一场戏](https://andyzhang666666.github.io/studio/script/)。

要和早期设计对照，在 macOS 上双击 [studio-preview.command](../studio-preview.command)。它需要本地 Git 历史包含 `f1677dc`，会在本机启动两个服务，打开 `http://127.0.0.1:8971/studio-review.html`。对照底稿固定为该次提交。

官网首页的人像下方可以打开三张纸签。进入「90 秒投屏」，选择 AI 产品、策略产品或增长商业化后，用上一幕、下一幕或左右方向键放映。Escape 返回原位置。学术区域的控件分别演示姿态反馈和盘口深度，数据用于说明交互机制。

</details>
