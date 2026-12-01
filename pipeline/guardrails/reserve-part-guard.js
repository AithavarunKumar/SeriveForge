const BASE_URL = process.env.SERVICEFORGE_BASE_URL ?? 'http://localhost:8080';

/**
 * Guardrail 1: block reserve_part without explicit human approval.
 * reserve_part deducts stock immediately and cannot be undone.
 */
export function checkReservePart(hasHumanApproval = false) {
  if (!hasHumanApproval) {
    return {
      allowed: false,
      reason: 'reserve_part requires explicit human approval — it deducts stock immediately and cannot be undone.',
      requiresHumanApproval: true,
    };
  }
  return { allowed: true };
}

/**
 * Guardrail 2: verify enough stock exists before reserving.
 * Makes a live GET /api/parts/{partId} call to the backend.
 * Returns { allowed, stockAvailable, reason } — non-blocking if backend is down.
 */
export async function checkStockBeforeReserve(partId, quantity) {
  try {
    const res = await fetch(`${BASE_URL}/api/parts/${encodeURIComponent(partId)}`);
    if (res.status === 404) {
      return { allowed: false, reason: `Part '${partId}' not found in inventory.` };
    }
    if (!res.ok) {
      return { allowed: true, warning: `Stock check skipped — backend returned HTTP ${res.status}.` };
    }
    const part = await res.json();
    const stock = part.stockQuantity ?? 0;
    if (stock < quantity) {
      return {
        allowed: false,
        stockAvailable: stock,
        reason: `Insufficient stock: requested ${quantity} but only ${stock} available for '${partId}'.`,
      };
    }
    return { allowed: true, stockAvailable: stock };
  } catch {
    // Backend unreachable — allow through so the MCP call itself surfaces the error.
    return { allowed: true, warning: 'Stock check skipped — backend is unreachable.' };
  }
}
