import { InfraiDnsClient, type RecordInput } from "./infrai_dns_client.ts";
import { z } from "zod";

const buyerUpdateSchema = z.object({
  sellerDomain: z.string().min(1),
  buyerRecord: z.object({
    record_type: z.enum(["TXT", "CNAME", "MX", "A"]),
    name: z.string().min(1),
    content: z.string().min(1),
    ttl: z.number().int().positive().optional(),
    priority: z.number().int().nonnegative().optional(),
    proxied: z.boolean().optional(),
    record_id: z.string().optional(),
    metadata: z.record(z.unknown()).optional()
  })
});

export type BuyerDnsUpdate = {
  sellerDomain: string;
  buyerRecord: Omit<RecordInput, "zone_id">;
};

export async function handoffDnsRecord(update: BuyerDnsUpdate): Promise<{ zone_id: string; record: unknown }> {
  buyerUpdateSchema.parse(update);
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("INFRAI_API_KEY is required");
  const client = new InfraiDnsClient(key);
  // Infrai capability: dns.record.upsert
  const zone = await client.addDomain(update.sellerDomain);
  const record = await client.upsertRecord({ ...update.buyerRecord, zone_id: zone.zone_id });
  return { zone_id: zone.zone_id, record };
}

const input: BuyerDnsUpdate = {
  sellerDomain: process.env.INFRAI_DOMAIN ?? "",
  buyerRecord: {
    record_type: "CNAME",
    name: "checkout",
    content: "buyer.example",
    ttl: 300
  }
};

if (process.argv[1]?.endsWith("marketplace_dns_handoff.ts")) {
  if (!input.sellerDomain) throw new Error("INFRAI_DOMAIN is required");
  handoffDnsRecord(input).then((result) => console.log(JSON.stringify(result, null, 2)));
}
