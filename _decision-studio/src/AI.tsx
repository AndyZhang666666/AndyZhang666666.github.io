// Public-only build. No session token, HTTP client, invitation form or model request.
import { needsProfessional, type Doc } from "./domain";
import type { RequestData } from "./schema";
export type Update = (fn: (d: Doc) => Doc) => void;
export function cancelRuns(_id: string) {
  // Nothing is sent to a server in this build.
}
const manual = {
  draft: "可直接把原文按条款分开，确认归属后再加入材料。",
  experience: "可以自己写下两个选择下普通的一天，各自最期待什么、要承担什么。",
  "next-step": "先写一句能改变你判断的问题，再选一个能答复的人。",
  challenge: "想想哪个假设一旦不成立，你就会改变倾向。",
  communication: "可以直接编辑上方的消息草稿，复制后自行发送。",
};

type Props = {
  d: Doc;
  task: RequestData["task"];
  pair?: string[];
  update: Update;
  position?: string;
  onAsk?: (
    optionId: string,
    target: string,
    question: string,
    who?: string,
    change?: string,
  ) => void;
  onMessage?: (text: string) => void;
};

export function AI({ d, task }: Props) {
  if (d.mode === "demo") return null;
  if (needsProfessional(d.input)) {
    return (
      <p className="notice">
        请记录准备向专业人士核实的问题。这个主题仅支持手动整理材料与待咨询事项。
      </p>
    );
  }
  return (
    <div className="ai">
      <details className="ai-offline">
        <summary>本机演练与 AI 示例</summary>
        <p>
          官网仅提供本机演练，不接入真实模型，不上传材料或手记。无需邀请码。
        </p>
        <p>{manual[task]}</p>
        <a href="method.html#replay" target="_blank" rel="noopener">
          查看预写的 AI 流程示例 ↗
        </a>
      </details>
    </div>
  );
}
