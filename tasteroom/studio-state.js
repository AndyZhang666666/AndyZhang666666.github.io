// UI-only state: neither a preference nor an artwork revision.
export function hasUnappliedCopy(current, details, draft, draftDetails) {
  const normal = value => String(value ?? '').replace(/<br\s*\/?\s*>/gi, '\n').trim();
  return !!(draft && draft.some((value, index) => normal(value) !== normal(current[index]))) ||
    !!(draftDetails && ['when','where','action'].some(key => normal(draftDetails[key]) !== normal(details[key])));
}
export function validateCopy(values) {
  if (!values[1].trim() || !values[2].trim()) return '请填写标题和副文案，活动信息可以留空。';
  if (values[1].split('\n').length > 4 || values[2].split('\n').length > 4) return '标题和副文案最多四行；内容已保留，请调整换行。';
  return null;
}


// The renderer prefers draftContent. A preview must supply the candidate there
// too, so layout, visible text, export and adoption use the same source.
export function withBrief(room, {copy, details}) {
  return {...room, draftContent: [...copy], artwork:{...room.artwork, details:{...details}}};
}

// Keep field provenance, never infer it by comparing a person's words to ours.
export const optionalIds = ['editCategory','editFooter','editWhen','editWhere','editAction'];
export function exampleIds(saved, isSample) {
  return Array.isArray(saved) ? optionalIds.filter(id=>saved.includes(id)) : isSample ? [...optionalIds] : [];
}
