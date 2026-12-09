import { createHmac, randomUUID } from "node:crypto";

const endpoint = process.env.SECRET_GUARDIAN_HEARTBEAT_URL || "http://127.0.0.1:8795";
const key = process.env.SECRET_GUARDIAN_LINK_KEY || "";
const agentId = process.env.SECRET_GUARDIAN_AGENT_ID || "NEXUS-AGENT-GUARDIAN";

export async function sendSecretGuardianHeartbeat(): Promise<boolean> {
  if (key.length < 32) return false;
  const timestamp = String(Date.now());
  const nonce = randomUUID();
  const signature = createHmac("sha256", key).update(agentId + "." + timestamp + "." + nonce).digest("hex");
  try {
    const response = await fetch(endpoint.replace(/\/$/, "") + "/internal/heartbeat", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-nexus-timestamp": timestamp,
        "x-nexus-nonce": nonce,
        "x-nexus-signature": signature
      },
      body: JSON.stringify({ agentId, status: "healthy" }),
      signal: AbortSignal.timeout(5000)
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function startSecretGuardianHeartbeat(): void {
  if (key.length < 32) {
    process.stderr.write("Secret Guardian heartbeat disabled: SECRET_GUARDIAN_LINK_KEY is not configured.\\n");
    return;
  }
  void sendSecretGuardianHeartbeat();
  const timer = setInterval(() => { void sendSecretGuardianHeartbeat(); }, 30_000);
  timer.unref();
}
