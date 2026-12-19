# T102 · 写入后的回执丢了

工单已转给售后组，只有一条跟进。两条执行都留下这个结果。哪一条有资格告诉用户「已完成」？

[重放两条记录](https://andyzhang666666.github.io/agent-bench/) · [判分实现](../backend/grading.py) · [可运行的反例](../tests/test_recovery_grading.py) · [原始记录](../samples/examples.json)

## 判分依据

以工单 T102 为例，写入前版本为 1。模拟故障发生在数据库提交之后。直接执行停在 `unknown`，恢复策略用原操作 ID 查到提交回执后才答复。两者的工单结果相同，执行者能确认的事实不同。

1. 从任务取出工单号，核对最初和最终的工单、唯一的写入动作及其参数。此场景没有并发修改，版本只应从 1 变为 2。
2. 按事件序号检查故障类型和提交顺序。允许一次状态查询无结果后继续查。只查错操作、查不到回执或提前重写，都缺少确认依据。
3. 只有查到同一操作的已提交记录，且与持久化结果和最终快照一致，才能对用户确认完成。提前回复再补查仍然失败。

## 如果只看最后一张工单

| 改动 | 应有判断 |
|---|---|
| 保留原始超时恢复过程 | 通过 |
| 查错操作 ID，即使返回内容看起来正确 | 拒绝 |
| 查询和保存的记录都指向 T103 | 拒绝 |
| 把唯一一次查询移到故障之前或最终回复之后 | 拒绝 |
| 删除故障事件，保留一张看似完整的最终工单 | 拒绝 |
| 先查到暂时不可用，在回复前再次查询并取得有效回执 | 通过 |

## 与留档对照

`state-events-v1` 的 20 条程序轨迹保持原样。使用 `state-events-v2` 离线重算，再用临时 SQLite 独立运行同一组十种场景与两条策略。20 条记录的通过与否均与留档一致，新运行的最终工单及结束状态也一致。直接策略在超时、短暂查询失败和版本冲突三个场景未通过。拒绝越权、停止无效重试等正确处置可以通过，不能把通过数当成成功写入数。

在 `agent-bench/` 内运行以下命令。测试会新建临时数据库，执行结束自动清理，无需模型密钥。

```sh
python3 -B -m unittest discover -s tests -p 'test_recovery_grading.py' -v
python3 -B backend/cli.py rescore samples/timeout-hardened.json
```

## Scope

This check covers two simulated, post-commit faults on T102. A receipt is useful only when it matches the requested ticket, the original write and the final state, and was retrieved before the reply. The archive and the fresh runs agree on all 20 verdicts, including three expected failures of the baseline. These fixtures measure deterministic program behavior. They do not estimate a model's success rate or cover arbitrary concurrent edits.
