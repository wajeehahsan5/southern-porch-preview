import { hmacHex, same } from './crypto.js';

/** Clover's hosted payment page. Docs: docs.clover.com/dev/docs/creating-a-hosted-checkout-session */
export function createClover(env, fetcher = fetch) {
  return {
    async checkout(order, taxRate) {
      const [firstName, ...rest] = order.name.split(' ');
      const taxRates = taxRate > 0 ? [{ name: 'Sales tax', rate: Math.round(taxRate * 100000) }] : undefined;
      const res = await fetcher(`${env.CLOVER_BASE || 'https://api.clover.com'}/invoicingcheckoutservice/v1/checkouts`, {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: {
          accept: 'application/json', 'content-type': 'application/json',
          authorization: `Bearer ${env.CLOVER_PRIVATE_KEY}`, 'X-Clover-Merchant-Id': env.CLOVER_MERCHANT_ID,
        },
        body: JSON.stringify({
          customer: { firstName, lastName: rest.join(' ') || undefined, email: order.email, phoneNumber: order.phone },
          redirectUrls: {
            success: `${env.SITE_URL}/thanks?order=${order.id}`,
            failure: `${env.SITE_URL}/?payment=failed#order`,
          },
          shoppingCart: {
            lineItems: order.items.map((i) => ({
              name: `Kettle corn, ${i.name}`, price: i.price, unitQty: i.qty, note: `Order ${order.number}, pickup`, taxRates,
            })),
          },
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.href || !out.checkoutSessionId) throw new Error(`Clover checkout failed: ${res.status}`);
      return { url: out.href, checkoutId: out.checkoutSessionId };
    },

    /** Returns {approved, checkoutId} for a genuine message, or null. */
    async readWebhook(header, raw) {
      const parts = Object.fromEntries((header || '').split(',').map((p) => p.trim().split('=')));
      if (!env.CLOVER_WEBHOOK_SECRET || !parts.t || !parts.v1) return null;
      if (!(await same(parts.v1, await hmacHex(env.CLOVER_WEBHOOK_SECRET, `${parts.t}.${raw}`)))) return null;
      let body;
      try { body = JSON.parse(raw); } catch { return null; }
      const b = Object.fromEntries(Object.entries(body).map(([k, v]) => [k.toLowerCase(), v]));
      return { approved: String(b.status).toUpperCase() === 'APPROVED', checkoutId: String(b.data || '') };
    },
  };
}
