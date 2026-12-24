import {inventory} from '../assets/work-inventory.mjs?v=20261224-flight';

const aliases={rag:'rag-lab',agent:'agent-bench',group:'suibianju'};
const curatedStudios={'studio-script':'scene-revision','studio-menu':'menu-search','studio-credits':'generation-quote'};

// Search terms describe the public task. A display category alone is not a match.
const categoryTags=new Set(['产品','product','ai 产品','ai product','增长','growth','agent']);
const taskTerms={
  eval:['LLM-as-judge','LLM as a judge','LLM judge','evals','evaluations','模型裁判','裁判校准','大模型评估','复核评分'],
  taste:['compare designs','visual designs','design preferences'],
  agent:['数字员工','智能员工','工具调用','人工审批','审批节点','操作回执','幂等','digital worker','digital employee','digital workforce','tool calling','tool use','human approval','agentic','agents','idempotency'],
  'studio-script':['视频创作','视频制作','剧本','分镜','创作工具','视频生成','角色一致性','video creation','creative tools','screenwriting','script revision','storyboard'],
  'studio-credits':['视频创作','生成预算','生成计费','失败重试费用','积分扣费','video creation','generation costs','generation budget'],
  growth:['用户增长','增长产品','用户激活','获客成本','拉新转化','转化实验','转化率','增量实验',
    'growth','user growth','growth experiments','customer acquisition','user acquisition','experimentation','user activation'],
  pricing:['定价策略','定价方案','定价与打包','pricing model','pricing and packaging','pricing plans'],
  bundle:['商业化','商业变现','monetization','monetisation'],
  rag:['检索增强','检索问答','引文溯源','retrieval augmented generation','grounded answers']
};
const term=value=>value.trim().replaceAll(' ','_');

// Editorial search vocabulary can differ from a product's public name. Resolve the
// destination from the catalog, while retaining whether a curated task opens a case.
export function catalogTasks(curated){
  const byId=new Map(inventory.map(p=>[p.id,p])), included=new Set();
  const mapped=curated.map(task=>{
    if(task.owner)return task;
    const p=byId.get(aliases[task.id]||curatedStudios[task.id]||task.id);
    if(!p)return task;
    included.add(p.id);
    const words=[...task.words.split(' '), ...p.name.map(term), ...(taskTerms[task.id]||[]).map(term)];
    return {...task, url:task.url.startsWith('/cases/')?p.method:p.url, words:[...new Set(words.filter(Boolean))].join(' ')};
  });
  for(const p of inventory){
    if(included.has(p.id))continue;
    const kind=p.group==='cases'?['实践案例','Case study']:['作品','Portfolio work'];
    const tags=[...p.tags,...p.tagsEn].filter(v=>typeof v==='string'&&v.trim().length>1&&!categoryTags.has(v.trim().toLowerCase()));
    const terms=[...p.name,...tags];
    if(p.id==='first-flight'){
      mapped.push({id:'catalog-'+p.id,title:p.title,name:p.name,url:p.url,related:'pmax',
        kind:['独立模拟','Independent simulation'],
        desc:['改掉错误承诺，找回被裁掉的条件。看过对照组，再决定要不要加预算。',
          'Fix the claim, bring the offer terms back into view, then check the control group before raising the budget.'],
        words:terms.filter(t=>!['独立项目','Independent demo'].includes(t)).map(term).join(' ')});
      continue;
    }
    if(p.id==='research-agent')terms.push('投研 Agent','投研Agent','research agent');
    mapped.push({id:'catalog-'+p.id,title:p.title,name:p.name,kind,desc:p.title,url:p.url,words:terms.map(term).join(' ')});
  }
  return mapped;
}
