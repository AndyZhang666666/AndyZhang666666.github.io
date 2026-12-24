export function centCheck(outcome) {
  if (!Number.isFinite(outcome?.net?.marginLift)) return null;
  const before = outcome.net.marginLift;
  return {before, after:before - 0.01, flips:before > 0 && before < 0.01};
}
