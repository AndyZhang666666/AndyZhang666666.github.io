import { rating, selectedInput, type Input } from "./domain.ts";
import type { RequestData } from "./schema.ts";

// Build a separate, minimal copy for both the preview and the request.
// Source names may contain identifiers. Salary worksheets are never sent.
export function aiInput(
  input: Input,
  ids: string[],
  task: RequestData["task"],
  pair: string[],
) {
  const request = selectedInput(input, ids);
  const focused = task === "communication" || task === "experience";
  for (const option of request.options) {
    delete option.career;
    if (
      task === "communication" ||
      (task === "experience" && !pair.includes(option.id))
    ) {
      option.name = "";
      option.detail = "";
    }
  }
  request.facts = request.facts.filter(
    (f) =>
      f.confirmed &&
      f.kind !== "未知" &&
      !!f.text.trim() &&
      (task !== "experience" || !f.option || pair.includes(f.option)),
  );
  for (const fact of request.facts) fact.source = "";
  if (focused) {
    request.hard = [];
    request.doubt = "";
    request.deadline = "";
    if (task === "communication") request.question = "";
  }
  const visible = new Set(request.facts.map((f) => f.id));
  for (const criterion of request.criteria) {
    if (focused) {
      criterion.anchors = "";
      criterion.label = "";
      criterion.weight = 0;
      criterion.confirmed = false;
    }
    for (const [id, score] of Object.entries(criterion.ratings)) {
      if (focused || (score.factId && !visible.has(score.factId)))
        criterion.ratings[id] = rating();
    }
  }
  return request;
}
