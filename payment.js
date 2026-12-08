// The checks that keep a wallet from paying the wrong party or more than asked. They live apart
// from index.js so tests can run them without starting the server or touching the network.

// ChainK9's own receiving wallet, the same address on every EVM network it takes payments on.
// A payment request naming anyone else is refused, even one that comes from api.chaink9.com.
export const PAY_TO = "0x4724711c9d43084f9FBAe24d83a1bB4F21C5ec07";

/** An x402 policy that keeps only the payment options that pay ChainK9. */
export const onlyChainK9 = (_version, accepts) => accepts.filter((a) => typeof a.payTo === "string" && a.payTo.toLowerCase() === PAY_TO.toLowerCase());

/**
 * A catalog path the server may call: one plain segment such as /scan or /scan-lite. Anything else
 * (another host after an "@", "..", a query) could send the call, and its payment, somewhere else.
 */
export const isToolPath = (path) => typeof path === "string" && /^\/[a-z][a-z0-9-]*$/.test(path);

/**
 * A dollar limit from the environment. Unset or empty means the default; anything that isn't a
 * positive number ("1,5", "one", "-1") gives NaN, and callers must treat NaN as "pay nothing".
 */
export function usdLimit(raw, fallback) {
  if (raw === undefined || String(raw).trim() === "") return fallback;
  const n = Number(String(raw).trim());
  return Number.isFinite(n) && n > 0 ? n : NaN;
}

/** Whether a call costing price fits under the daily limit. NaN anywhere answers no. */
export const withinDaily = (spent, price, limit) => spent + price <= limit;
