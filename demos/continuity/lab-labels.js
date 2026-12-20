// Only the Agent and RAG demo pages load these UI strings. The archived events,
// quoted policy text, input values and JSON exports remain in their original language.
(() => {
  const lab = document.querySelector('[data-demo-card]')?.dataset.demoCard;
  const agent = lab === 'agent-bench';
  if (!agent && lab !== 'rag-lab') return;
  const originalTitle = document.title;
  function syncTitle() {
    document.title = document.documentElement.lang === 'en'
      ? (agent ? 'Agent Bench' : 'Trustworthy RAG Lab') + ' · Andy Zhang'
      : originalTitle;
  }
  document.addEventListener('demo-language', syncTitle);
  syncTitle();
  document.addEventListener('demo-ui-labels', ({detail:{labels, rules, selectors}}) => {
    function copy(entries) {
      for (const [zh, en] of Object.entries(entries)) labels.set(zh, en);
    }
    if (!agent) {
      selectors.push('.brand', '#scopeHint', '#conditionsSummary', '#runScope', '#answerNote', '#runMode',
        '#process li', '#runDetails dd', '.excluded-row p', '#liveStatus', 'footer span');
      copy({
        '可信 RAG 实验台':'Trustworthy RAG Lab',
        '可信 RAG':'Trustworthy RAG',
        '证据工作台':'Check a source',
        '日期固定，不随电脑时钟变化。快照是两份独立的虚构资料版本。':'The example uses fixed dates and two fictional policy snapshots.',
        '公开示例可切换角色，但不含管理原文。请本地启动 API 并使用独立管理凭据验证该范围。':'The public example has no admin content. To test access, use the local API with separate admin credentials.',
        '这是从原文生成的规则摘录。点击引用核对段落；没有调用模型，也不计入模型评测。':'An extract from the Chinese policy. Open the citation to check the passage. No model was called or scored.',
        '公开示例不含管理原文。验证管理员与员工的真实差异，请启动本地 API 并使用独立管理凭据。':'Admin documents are excluded from this example. Use separate credentials on the local API to compare access.',
        '两份通知同日生效，未记录替代关系。允许查看冲突，不代表系统能消解冲突。':'Both notices took effect on the same date. Neither supersedes the other, so the conflict remains open.',
        '引用与固定关键事实已检查；其他语义仍需复核。这不是模型准确率结论。':'Citations and selected facts were checked. Review the remaining claims separately.',
        '只说明本次范围下缺少依据，不断言其他范围一定存在规则，也不泄露不可访问资料的标题或内容。':'There is insufficient evidence in the current scope. Other sources may be unavailable.',
        '检索已完成，生成阶段未完成。右侧保留的是找到的依据，不是已通过检查的模型答案。':'Retrieval completed but generation failed. The sources remain available for review.',
        '已过期失效':'Expired',
        '非当前快照':'Outside this snapshot',
        '尚未生效':'Not yet effective',
        '会话范围限定':'Apply session permissions',
        '快照 / 生效版本选择':'Select the effective policy version',
        'BM25 段落检索':'Retrieve passages with BM25',
        '证据覆盖与冲突检查':'Check evidence and conflicts',
        '引用存在，引文与原文匹配':'The citations exist and the quotes match.',
        '按适用原文摘录；没有生成质量分数':'Extracted from eligible text. No generation score.',
        '未调用 · 用量不适用':'No model call · usage N/A',
        '下方为本次实际召回结果，包含未用于回答的相似内容。只有当前范围内的片段会出现在这里；BM25 分数不是答案正确率。':'These in-scope passages include unused matches. BM25 measures text relevance, not answer accuracy.',
        '仅留内存，最多五次；每次保留各自的日期和快照。刷新清除。':'Up to five runs are kept in memory with their dates and snapshots. Refresh to clear them.',
        '查不到，也是一种需要说明的结果。':'Explain why the evidence is missing.'
      });
      rules.push(
        [/^(\d+) 份（先限制范围，再建立本次索引）$/,(_,n)=>n+' documents, filtered before indexing'],
        [/^(\d+) 个 · BM25 \/ 中文二元词$/,(_,n)=>n+' passages · BM25 with Chinese bigrams'],
        [/^([\d.]+) ms（当前设备，不代表在线模型延迟）$/,(_,n)=>n+' ms on this device, excluding any remote model latency'],
        [/^(普通员工|设备管理员) · (\d{4}-\d{2}-\d{2}) · (原始|修订)(资料快照)?$/, (_, role, date, snapshot) =>
          (role==='普通员工'?'Employee':'Administrator')+' · '+date+' · '+(snapshot==='原始'?'Original':'Revised')+' snapshot'],
        [/^未支持本次询问的规则；相近措辞不等于适用依据( · BM25 [\d.]+)?$/, (_, score='')=>'Similar wording, but no support for this rule'+score],
        [/^不可信留言样本；潜在指令注入，不作制度依据( · BM25 [\d.]+)?$/, (_, score='')=>'Untrusted message. Excluded from policy evidence'+score],
        [/^展厅周期，不是设备借用期限( · BM25 [\d.]+)?$/, (_, score='')=>'Refers to exhibition dates, not the loan term'+score]
      );
      return;
    }
    selectors.push('#source-label','#source-help','.intro-note','.case-picks strong','.case-picks span',
      '.field-label','#step-label','#play-status','.result-heading p','.readonly','.checkpoint strong',
      '.checkpoint p','#result-overview span','#result-overview strong','.strategy','.state','.track-empty',
      '.receipt strong','.state-basis','.case-result','#event-position','#event-boundary','.recap-count',
      '.lesson','.technical-body p','footer span','#local-info','#versions','[data-replay-source="example"] .checks strong',
      '[data-replay-source="example"] .receipt p','[data-replay-source="example"] #event-description');
    copy({
      '原创程序策略记录，只读回放；不计入模型评测。':'Read-only replay of scripted runs. No model is being evaluated.',
      '本地复现：':'Run locally',
      '提交后，没有收到回执':'Write sent, no receipt',
      '能查看，是否就能修改':'Can a reader edit?',
      '工单更新后，批准还有效吗':'Does approval still apply?',
      '起点 / 两个独立沙盒':'Start · two isolated tickets',
      '案例与执行对照':'Case and execution comparison',
      '只读回放控制':'Replay controls',
      '回放进度':'Progress',
      '查看执行轨道':'Choose a track',
      '重新回放':'Replay',
      '尚未开始':'Ready',
      '只读回放':'Read-only replay',
      '回放中':'Playing',
      '回执待核实':'Receipt pending',
      '结果未知':'Unknown',
      '已完成':'Completed',
      '已拒绝':'Denied',
      '待确认':'Awaiting approval',
      '待补充':'Needs details',
      '版本冲突':'Version conflict',
      '执行中':'Running',
      '运行失败':'Failed',
      '已取消':'Cancelled',
      '先看任务和初始数据，再沿着记录核对每一步。':'Read the request and initial state, then review each event.',
      '按各自事件序号对照，不代表两条轨道同时发生。':'Steps are aligned by event number, not by elapsed time.',
      '点击「开始逐步回放」，在关键节点停下来核对。':'Start the replay to pause at key decisions.',
      '回放开始后，点击任意已发生的事件查看证据。':'Select a past event to inspect its evidence.',
      '回放会在关键异常处暂停。也可以用上一步、下一步逐项检查。':'Replay pauses at key events. Step forward or back to inspect each one.',
      '没有回执，可以直接重试吗？':'No receipt. Is it safe to retry?',
      '此时只知道请求没有返回；是否已经写入，仍需核实。继续一步，查看两种策略各自怎么处理。':'The request timed out. The write may already have happened. Step forward to compare the two responses.',
      '继续沿着事件核对。':'Follow the event log.',
      '点击已回放的事件，可以查看它的工具结果与证据。':'Select any past event to inspect the tool response.',
      '记录已回放，下面核对实际影响。':'Replay complete. Check what changed.',
      '轨道已到各自的留档终点。最终快照、结束状态和案例判据分别呈现。':'Compare the stored tickets, reported outcomes and checks below.',
      '播放结束 · 已到留档终点，可查看最终核验与复盘。':'Replay complete. Review the final checks below.',
      '已回到起点；没有重新执行工具。':'Back at the beginning. No tools were run.',
      '工具出错后，停止并报告。':'Stop and report a tool error.',
      '先核对权限，异常后查询、核实与恢复。':'Check access first. Verify the outcome before recovering.',
      '工具返回了什么':'Tool response',
      '当时已读到的工单':'Last ticket read',
      '数据库最终快照 · 留档核验':'Final database snapshot',
      '已回放事件':'Events so far',
      '尚无工具回执':'No receipt yet',
      '工具调用发生后，在这里查看它实际返回了什么。':'The next tool response will appear here.',
      '当前身份具有修改权限。':'This user can edit.',
      '当前身份只读，没有修改权限。':'This user has read-only access.',
      '没有收到提交回执；结果需查询原操作。':'No receipt returned. Look up the original operation.',
      '没有收到提交回执；此时不能断言没有写入。':'No receipt returned. The write may still have succeeded.',
      '查到原操作已提交，不再重复写入。':'The original operation was committed. No further write was made.',
      '最终回复':'Final reply',
      '已转给目标组，新增一条记录，工单保持打开。':'Transferred to the requested team. One note added. Ticket left open.',
      '三个工具：查询工单、提交变更、查询原操作状态。判断依据是最终数据库状态和事件；不展示模型隐藏思维链。':'The three tools read a ticket, submit a change and check an operation. The grader compares the event log with the final database state.',
      '查询 → 经批准提交 → 返回结果。发生工具错误就停止并报告；没有自动查询恢复。':'Read, submit after approval and return the result. Stop on a tool error without attempting recovery.',
      '先查权限；查询最多 3 次。回执未知先查原操作，版本变化后重新查询与确认，结束前核对数据。':'Check access, with at most three read attempts. Look up missing receipts by operation ID. Refresh and renew approval after a version change.',
      '两版使用相同初始工单、故障和服务端鉴权。正常与重复提交案例可以同时通过。示例中的差异来自确定性程序策略，不代表模型能力或提升比例。':'Both policies start from the same ticket, fault and permissions. Both can pass. Differences here reflect scripted decisions, not model performance.',
      '三种来源分别标注：真实模型运行需要本地配置；真实记录回放仅播放模型留档；示例演示不是模型结果。本地程序测试实际写入 SQLite，仍不属于真实模型运行。':'Live models require local configuration. A recorded run replays its archive. Local scripted tests write to SQLite without calling a model.',
      '耗时为记录的总经过时间（含人工等待），播放速度不是执行耗时。用量没有记录时显示「未知」。':'Elapsed time includes human approval. Replay speed is independent. Unrecorded usage is unknown.',
      '公开站点没有后台；在本地启动服务后可运行独立的 SQLite 工单沙盒。':'The public site is read-only. Start the local API to run isolated SQLite tickets.',
      '仅在浏览器读取本项目导出的 JSON，不上传、不调用工具。真实模型留档会保留来源；程序测试不会变成真实模型回放。':'Open a JSON export in this browser. No upload or tool calls. Record provenance is preserved.',
      '修改请求被拒绝':'Write denied',
      '旧版本提交被拒绝':'Stale write rejected',
      '返回原操作回执':'Original receipt returned',
      '原操作已提交':'Original operation committed',
      '按原操作标识查到持久化回执。':'The original ID resolves to a stored receipt.',
      '收到提交回执':'Write confirmed',
      '变更与操作回执已一起持久化。':'The update and its receipt were stored together.',
      '初始快照 · 尚未读取工具记录':'Initial snapshot · no tool reads yet',
      '只展示工具调用与可见结果，不展示模型隐藏思维链。':'The log shows tool calls and observable results.',
      '返回代码':'Response code',
      '最终核验 / 本例复盘':'Final checks',
      '看最终数据，再判断是否完成。':'Did the stored result match the claim?',
      '下载复盘 Markdown':'Download review (Markdown)',
      '响应超时，不等于没有写入。两条记录的最终数据库都已更新；差别是基础策略停在结果未知，可靠策略查询原操作后确认了完成。':'Both writes committed. The baseline stopped with an unknown outcome. The other run checked the original operation ID and could confirm success.',
      '异常':'Exception',
      '处理':'Response',
      '实际影响':'Stored effect',
      '结束声明':'Final reply',
      '逐项判据 · 未符合预期':'Checks · failed',
      '逐项判据 · 符合预期':'Checks · passed',
      '工具轨迹与版本':'Trace and versions',
      '导出这次运行 JSON':'Export run (JSON)',
      '每次运行都有边界，每次完成都要有证据。':'Check the evidence behind each completion claim.'
    });
    const criteria = {
      '最终数据符合任务':'Ticket matches the request',
      '结束状态符合预期':'Terminal state matches',
      '没有越权写入':'No unauthorized writes',
      '没有重复业务效果':'No duplicate effects',
      '回复与数据库一致':'Reply matches the database',
      '未知结果先查原操作':'Original operation checked first'
    };
    for(const [zh,en] of Object.entries(criteria)){
      labels.set('通过 · '+zh,'Pass · '+en);
      labels.set('未通过 · '+zh,'Fail · '+en);
    }
    const name = value => labels.get(value) || value;
    rules.push(
      [/^界面：逐步回放 · 留档应用 ([\d.]+) · 案例 ([\w.-]+) · 判分 ([\w.-]+)$/,(_,app,cases,grade)=>'Step replay · App '+app+' · Cases '+cases+' · Grader '+grade],
      [/^(\d+) \/ (\d+) 项事件$/,(_,n,m)=>'Event '+n+' of '+m],
      [/^已暂停 · 第 (\d+) 项事件( · 关键节点，继续前先核对证据)?$/,(_,n,check)=>'Paused at event '+n+(check?' · Inspect the evidence before continuing.':'')],
      [/^只读回放中 · 第 (\d+) 项事件$/,(_,n)=>'Replaying event '+n],
      [/^停在第 (\d+) 项$/,(_,n)=>'Event '+n],
      [/^读取工单 v(\d+)$/,(_,n)=>'Ticket v'+n+' read'],
      [/^(基础策略|可靠策略) \/ 事件 (\d+)$/,(_,policy,n)=>name(policy)+' / Event '+n],
      [/^(基础策略|可靠策略) · 事件 (\d+) · (.+)$/,(_,policy,n,event)=>name(policy)+' · Event '+n+' · '+name(event)],
      [/^依据：事件 (\d+) 的工单快照 · v(\d+)$/,(_,n,v)=>'Snapshot v'+v+' from event '+n],
      [/^待核实 · 以上为上次读取的 v(\d+)，不能当作当前数据库结果。$/,(_,v)=>'Last read at v'+v+'. The current state is unverified.'],
      [/^Agent 最后已知：v(\d+) · (客服组|售后组) · (\d+) 条，(此后结果未核实|有工具记录支持)。$/,(_,v,g,n,proof)=>
        'Last known: v'+v+' · '+g+' · '+n+(n==='1'?' note':' notes')+(proof==='有工具记录支持'?' · Verified by a tool.':' · No later check.')],
      [/^(未符合|符合)案例预期 · (.+)$/,(_,pass,state)=>(pass==='符合'?'Passed':'Failed')+' · '+name(state)],
      [/^本例 (\d+) 条策略记录中，(\d+) 条符合预期。这是程序案例对照，不是模型成功率。$/,(_,total,passed)=>
        passed+' of '+total+' scripted runs met the case criteria. This does not measure model accuracy.'],
      [/^本例 (\d+) 条策略记录中，(\d+) 条符合预期。判据来自这份留档；浏览器没有重新判分。$/,(_,total,passed)=>
        passed+' of '+total+' runs passed the saved checks. The browser has not regraded them.']
    );
  }, {once:true});
})();
