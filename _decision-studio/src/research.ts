import { z } from "zod";
import type { Doc } from "./domain.ts";

const stepSchema = z.enum([
  "decision_started",
  "key_point_confirmed",
  "comparison_viewed",
  "scenario_viewed",
  "stance_saved",
  "returned",
  "revision_created",
  "action_completed",
  "review_saved",
]);
export type Step = z.infer<typeof stepSchema>;
const eventSchema = z.object({
  eventId: z.uuid(),
  analyticsDecisionId: z.uuid(),
  version: z.literal(2),
  mode: z.literal("personal"),
  step: stepSchema,
  at: z.iso.datetime(),
  needsVerification: z.boolean().optional(),
  reviewDate: z.iso.date().optional(),
});
const storageSchema = z.object({
  consent: z.literal(true),
  decisions: z.record(z.string(), z.uuid()),
  events: z.array(eventSchema),
});
export type Study = z.infer<typeof storageSchema>;
type StudyEvent = Study["events"][number];

export function readStudy(raw: string | null): Study | null {
  if (!raw) return null;
  try {
    const result = storageSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
export function researchExport(study: Study) {
  return { version: 2, events: z.array(eventSchema).parse(study.events) };
}
export function append(
  study: Study | null,
  d: Doc,
  step: Step,
  at = new Date().toISOString(),
) {
  if (!study || d.mode !== "personal" || d.sample !== -1) return;
  const key = "d/" + d.id;
  let analyticsDecisionId = study.decisions[key];
  if (step === "decision_started") {
    if (analyticsDecisionId || d.history.length || d.stance) return;
    analyticsDecisionId = crypto.randomUUID();
    study.decisions[key] = analyticsDecisionId;
  }
  // Never reconstruct progress for decisions started before opt-in.
  if (!analyticsDecisionId) return;
  const event: StudyEvent = {
    analyticsDecisionId,
    eventId: crypto.randomUUID(),
    mode: "personal",
    step,
    at,
    version: 2,
  };
  if (step === "stance_saved") {
    const tasks = d.stance?.actions.filter((a) => a.status !== "放弃") || [];
    event.needsVerification = tasks.some((a) => a.status === "待办");
    const first = tasks
      .map((a) => a.date)
      .filter(Boolean)
      .sort()[0];
    if (first) event.reviewDate = first;
  }
  study.events.push(eventSchema.parse(event));
}
export function eraseStudy(study: Study, id: string) {
  const key = "d/" + id,
    tag = study.decisions[key];
  delete study.decisions[key];
  study.events = study.events.filter((e) => e.analyticsDecisionId !== tag);
}

export function changedSteps(before: Doc, after: Doc): Step[] {
  if (
    before.id !== after.id ||
    after.mode !== "personal" ||
    after.sample !== -1
  )
    return [];
  const steps: Step[] = [];
  const last = after.history.at(-1);
  if (after.rev !== before.rev && last?.note.startsWith("恢复第 ")) return [];
  if (!before.input.doubt.trim() && after.input.doubt.trim())
    steps.push("key_point_confirmed");
  const s = after.stance;
  const revised =
    after.rev !== before.rev &&
    last?.id === before.rev &&
    last.note.startsWith("回访 · ");
  if (
    s &&
    s !== before.stance &&
    s.actions.some((a) => a.question.trim()) &&
    (revised || JSON.stringify(s) !== JSON.stringify(before.stance))
  ) {
    const old = before.stance;
    // First-time completion, importing a record or restoring history cannot
    // retroactively establish a saved action.
    if (old) {
      if (
        s.actions.some(
          (a) =>
            a.status === "已完成" &&
            old.actions.some((b) => b.id === a.id && b.status === "待办"),
        )
      )
        steps.push("action_completed");
      if (revised) steps.push("revision_created");
    }
    if (!after.input.doubt.trim() && (s.cost.trim() || s.change.trim()))
      steps.push("key_point_confirmed");
    steps.push("stance_saved");
  }
  if (after.reviews.length > before.reviews.length) steps.push("review_saved");
  return steps;
}

function shanghai(at: string) {
  return new Date(Date.parse(at) + 8 * 3600000).toISOString().slice(0, 10);
}
function monday(day: string) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
export function summarize(events: StudyEvent[], at = new Date().toISOString()) {
  const today = shanghai(at),
    week = monday(today);
  const seen = new Set<string>();
  const decisions = new Map<
    string,
    {
      key: boolean;
      saved: boolean;
      ready: boolean;
      needs: boolean;
      returned?: string;
      done: boolean;
      revised: boolean;
      due?: string;
      weeks: Set<string>;
    }
  >();
  for (const e of events) {
    if (
      seen.has(e.eventId) ||
      e.mode !== "personal" ||
      Date.parse(e.at) > Date.parse(at)
    )
      continue;
    seen.add(e.eventId);
    const id = e.analyticsDecisionId;
    if (e.step === "decision_started" && !decisions.has(id))
      decisions.set(id, {
        key: false,
        saved: false,
        ready: false,
        needs: false,
        done: false,
        revised: false,
        weeks: new Set(),
      });
    const state = decisions.get(id);
    if (!state) continue;
    if (e.step === "key_point_confirmed") state.key = true;
    if (e.step === "returned") state.returned = shanghai(e.at);
    if (e.step === "stance_saved") {
      state.saved = true;
      state.ready = state.key;
      state.needs ||= !!e.needsVerification;
      state.due = e.reviewDate;
    }
    if (!state.saved) continue;
    if (e.step === "action_completed") state.done = true;
    if (e.step === "revision_created" && state.needs) state.revised = true;
    if (
      state.ready &&
      (e.step === "action_completed" || e.step === "revision_created")
    )
      state.weeks.add(monday(shanghai(e.at)));
  }
  const rows = [...decisions.values()];
  const due = rows.filter((s) => s.due && s.due <= today);
  return {
    week,
    progressed: rows.filter((s) => s.weeks.has(week)).length,
    started: rows.length,
    key: rows.filter((s) => s.key).length,
    saved: rows.filter((s) => s.saved).length,
    due: due.length,
    completed: due.filter((s) => s.done).length,
    undated: rows.filter((s) => s.saved && !s.due).length,
    noSignal: due.filter(
      (s) => !s.done && !s.revised && (!s.returned || s.returned < s.due!),
    ).length,
    needs: rows.filter((s) => s.needs).length,
    updated: rows.filter((s) => s.revised).length,
  };
}
