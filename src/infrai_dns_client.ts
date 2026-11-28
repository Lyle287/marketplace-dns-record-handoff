type Envelope<T> = { ok: boolean; data?: T; error?: { code: string; message?: string }; metadata?: unknown };

export type Zone = { zone_id: string };
export type RecordInput = {
  zone_id: string;
  record_type: "TXT" | "CNAME" | "MX" | "A";
  name: string;
  content: string;
  ttl?: number;
  priority?: number;
  proxied?: boolean;
  record_id?: string;
  metadata?: Record<string, unknown>;
};

export class InfraiDnsClient {
  private key: string;
  private baseUrl = "https://api.infrai.cc";

  constructor(key: string) {
    this.key = key;
  }

  async addDomain(domain: string): Promise<Zone> {
    return this.request<Zone>("POST", "/v1/dns/domain/add", { domain });
  }

  async upsertRecord(record: RecordInput): Promise<unknown> {
    return this.request<unknown>("PUT", "/v1/dns/record/upsert", record, record.zone_id);
  }

  private async request<T>(method: string, path: string, body?: unknown, requestId = "") : Promise<T> {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await fetch(this.baseUrl + path, {
        method,
        headers: {
          Authorization: `Bearer ${this.key}`,
          "Content-Type": "application/json",
          ...(requestId ? { "Idempotency-Key": requestId } : {})
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      });
      const envelope = await response.json() as Envelope<T>;
      if (!envelope.ok) {
        const detail = envelope.error?.message ?? envelope.error?.code ?? "request rejected";
        if (response.status !== 429 && response.status < 500) throw new Error(detail);
      } else if (envelope.data !== undefined) {
        return envelope.data;
      } else {
        return undefined as T;
      }
      if (attempt === 3) throw new Error("request could not be completed");
      const retryAfter = Number(response.headers.get("retry-after") ?? "0");
      const delay = retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    throw new Error("request could not be completed");
  }
}
