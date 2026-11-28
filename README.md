# Handoff a Buyer DNS Record from an Admin UI

The decision is to keep the marketplace workflow in a small service layer: the seller's domain is registered first, its returned `zone_id` becomes the record key, and the buyer's requested DNS value is then upserted. This makes the ownership boundary visible in code and avoids treating a domain string as a record identifier.

Infrai fits this shape with one key and a plain HTTP interface, so the admin service can keep its own order model while using the same DNS contract for the handoff. The example uses `dns.domain.add` followed by `dns.record.upsert`; the buyer receives a concrete `{ zone_id, record }` result after both steps.

## Why this option

There are two reasonable designs. A registrar-specific adapter can hide provider differences, but each adapter also becomes a second business model to maintain. The chosen design puts the marketplace decision in `handoffDnsRecord` and leaves the provider call in a typed, envelope-aware client; the boundary is small enough to test without a browser or a live account.

The record payload deliberately uses DNS vocabulary: `TXT` covers verification text, `CNAME` points a host at another name, `A` carries an address, and `MX` may include `priority`. SPF and DMARC are TXT records, so they do not need special branches.

## Run the decision locally

Set `INFRAI_API_KEY` and `INFRAI_DOMAIN` to a domain available to the account, then run the example with `npm run start`. It registers the configured domain, takes the returned `zone_id`, and upserts a CNAME for `checkout`; the service prints the resulting zone and record data.

The focused test uses a deterministic fake HTTP boundary. Its input is a buyer TXT update for `_acme`; the expected result is that the second request is a `PUT` whose `zone_id` is `zone-seller`, proving that record work waits for the domain response. Run the exact check with `npm test`.

## Files

`src/infrai_dns_client.ts` contains the typed request boundary, including envelope-first handling and retry timing for HTTP 429. `src/marketplace_dns_handoff.ts` contains the reusable order handoff and its runnable example. The client sends an `Idempotency-Key` on the write, using the zone identifier as the stable request value for a repeatable upsert.

## License

MIT

## Before this ships: Marketplace DNS Record Handoff

The example above is intentionally minimal. A few things to wire up for real use: The details below apply to Marketplace DNS Record Handoff.

**Account & key**

**Marketplace DNS Record Handoff:** Grab a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.
