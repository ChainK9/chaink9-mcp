// The payment guards without the network or the live API: who gets paid, which catalog paths are
// called, and that a mistyped dollar limit pays nothing instead of switching the limit off.
import assert from "node:assert/strict";
import { wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import { privateKeyToAccount } from "viem/accounts";
import { PAY_TO, isToolPath, onlyChainK9, usdLimit, withinDaily } from "../payment.js";

// Limits: unset or empty is the default; a typo is NaN, and NaN never fits under a limit.
assert.equal(usdLimit(undefined, 1), 1);
assert.equal(usdLimit("", 1), 1);
assert.equal(usdLimit(" 2.5 ", 1), 2.5);
for (const typo of ["1,5", "one", "-1", "0", "Infinity", "1e999", "$1"]) assert.ok(Number.isNaN(usdLimit(typo, 1)), typo);
assert.equal(withinDaily(0.9, 0.05, 1), true);
assert.equal(withinDaily(0.98, 0.05, 1), false);
assert.equal(withinDaily(0, 0.05, usdLimit("1,5", 1)), false, "a mistyped daily limit refuses, it doesn't wave the call through");
assert.equal(withinDaily(NaN, 0.05, 1), false, "an unreadable ledger refuses too");

// Catalog paths: one plain segment only.
for (const ok of ["/scan", "/scan-lite", "/simulate-trade", "/liquidity-report"]) assert.ok(isToolPath(ok), ok);
for (const bad of ["@evil.example/scan", "/scan/../x", "//evil.example", "/scan?x=1", "/Scan", "scan", "/", "/x#y", "/ä"]) assert.ok(!isToolPath(bad), bad);
assert.equal(new URL(`https://api.chaink9.com${"@evil.example/scan"}`).host, "evil.example", "why: such a path would change the host");

// Payee: a 402 naming another wallet is never signed; ChainK9's own is.
const challenge = (payTo) => ({
  x402Version: 2,
  resource: { url: "https://api.chaink9.com/scan-lite", description: "scan-lite", mimeType: "application/json" },
  accepts: [{ scheme: "exact", network: "eip155:8453", amount: "5000", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", payTo, maxTimeoutSeconds: 300, extra: { name: "USD Coin", version: "2" } }],
});
function api(payTo) {
  const calls = [];
  const f = async (input, init) => {
    const req = new Request(input, init);
    calls.push(req);
    return req.headers.get("payment-signature")
      ? Response.json({ ok: true })
      : new Response("{}", { status: 402, headers: { "PAYMENT-REQUIRED": Buffer.from(JSON.stringify(challenge(payTo))).toString("base64") } });
  };
  f.calls = calls;
  return f;
}
const account = privateKeyToAccount("0x" + "11".repeat(32));
const wrap = (f) => wrapFetchWithPaymentFromConfig(f, { schemes: [{ network: "eip155:8453", client: new ExactEvmScheme(account) }], policies: [onlyChainK9], spendControls: { maxAmountPerPayment: "$0.05" } });

let f = api(PAY_TO.toLowerCase());
assert.equal((await wrap(f)("https://api.chaink9.com/scan-lite", { method: "POST", body: "{}" })).status, 200);
assert.ok(f.calls.at(-1).headers.get("payment-signature"), "ChainK9's wallet is paid (address case doesn't matter)");

f = api("0x000000000000000000000000000000000000dEaD");
await assert.rejects(wrap(f)("https://api.chaink9.com/scan-lite", { method: "POST", body: "{}" }));
assert.ok(!f.calls.some((c) => c.headers.get("payment-signature")), "another payee is never signed for");

// A paid call doesn't follow a redirect away from the API.
const moved = wrap(async (input, init) => {
  const req = new Request(input, init);
  assert.equal(req.redirect, "error", "redirect: error reaches the fetch underneath");
  return Response.json({ ok: true });
});
await moved("https://api.chaink9.com/scan", { method: "POST", body: "{}", redirect: "error" });

console.log("ok: only ChainK9's wallet is paid, catalog paths stay on api.chaink9.com, a mistyped limit pays nothing");
