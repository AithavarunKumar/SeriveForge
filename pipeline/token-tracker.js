/**
 * Token economics for the agent pipeline.
 *
 * Estimation: 1 token ≈ 4 characters (same heuristic used in memory/src/budget.js, ±15%).
 * Pricing:    Claude Sonnet 4.6 — $3.00/M input tokens, $15.00/M output tokens.
 * Budget:     100,000 tokens or $2.00 or 15 LLM calls per task — whichever trips first.
 *
 * Pass actualMetadata = { input_tokens, output_tokens } from the provider response when
 * available; the tracker uses exact counts and marks isEstimate: false.
 */

const PRICING = { input: 3.00, output: 15.00 };   // $ per million tokens

export const BUDGET = {
  maxTokensPerTask: 100_000,
  maxCostPerTask:   2.00,
  maxLlmCalls:      15,
};

export function estimateTokens(text) {
  return Math.ceil((text ?? '').length / 4);  // estimate — not exact
}

export function estimateCost(inputTok, outputTok) {
  return (inputTok * PRICING.input + outputTok * PRICING.output) / 1_000_000;
}

export function createTracker(taskId) {
  return { taskId, totalTokens: 0, totalCost: 0, calls: 0, tripped: false, tripReason: null };
}

export function recordCall(tracker, inputText, outputText, actualMetadata = null) {
  const inTok  = actualMetadata?.input_tokens  ?? estimateTokens(inputText);
  const outTok = actualMetadata?.output_tokens ?? estimateTokens(outputText ?? '');
  const isEstimate = !actualMetadata;

  tracker.totalTokens += inTok + outTok;
  tracker.totalCost   += estimateCost(inTok, outTok);
  tracker.calls       += 1;

  if (tracker.totalTokens >= BUDGET.maxTokensPerTask)
    { tracker.tripped = true; tracker.tripReason = `Token budget exceeded (${tracker.totalTokens}/${BUDGET.maxTokensPerTask})`; }
  else if (tracker.totalCost >= BUDGET.maxCostPerTask)
    { tracker.tripped = true; tracker.tripReason = `Cost budget exceeded ($${tracker.totalCost.toFixed(4)}/$${BUDGET.maxCostPerTask})`; }
  else if (tracker.calls >= BUDGET.maxLlmCalls)
    { tracker.tripped = true; tracker.tripReason = `LLM call limit reached (${tracker.calls}/${BUDGET.maxLlmCalls})`; }

  return { inTok, outTok, isEstimate };
}

export function checkBudget(tracker) {
  if (tracker.tripped)
    return { allowed: false, reason: `Circuit breaker tripped — ${tracker.tripReason}. Escalate to human.` };
  return { allowed: true };
}

export function summary(tracker) {
  const note = tracker.tripped ? ' [TRIPPED]' : '';
  return `Task ${tracker.taskId}: ${tracker.totalTokens} tokens (est.), $${tracker.totalCost.toFixed(6)}, ${tracker.calls} LLM calls${note}`;
}
