import assert from "node:assert/strict";
import { handoffDnsRecord } from "./marketplace_dns_handoff.ts";

const calls: Array<{ url: string; init: RequestInit }> = [];
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  calls.push({ url: String(input), init });
  if (calls.length === 1) return new Response(JSON.stringify({ ok: true, data: { zone_id: "zone-seller" } }), { status: 200 });
  return new Response(JSON.stringify({ ok: true, data: { record_id: "record-buyer" } }), { status: 200 });
};

process.env.INFRAI_API_KEY = "test-key";
const result = await handoffDnsRecord({
  sellerDomain: "shop.example",
  buyerRecord: { record_type: "TXT", name: "_acme", content: "buyer-proof", ttl: 120 }
});

assert.equal(result.zone_id, "zone-seller");
assert.equal(calls[0].init.method, "POST");
assert.equal(calls[1].init.method, "PUT");
assert.equal(JSON.parse(String(calls[1].init.body)).zone_id, "zone-seller");
assert.equal(JSON.parse(String(calls[1].init.body)).content, "buyer-proof");
globalThis.fetch = originalFetch;
console.log("buyer update receives the seller zone_id before record handoff");
