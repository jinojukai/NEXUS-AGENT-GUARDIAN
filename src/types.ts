export type SystemId = "NEXUS-OVERLORD" | "MANAGE-ABOVE-ALL" | "MANAGE-CODEX-MASTER" | "NEXUS-AI-TEAM-CONTROL";
export type GuardianMode = "NORMAL" | "DEGRADED" | "PAUSED";
export type IncidentSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type IncidentStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
export interface Heartbeat { systemId: SystemId; observedAt: string; healthy: boolean; policyVersion: string }
export interface Incident { id: string; source: SystemId | "GUARDIAN"; severity: IncidentSeverity; code: string; summary: string; createdAt: string; status: IncidentStatus }
export interface AuditEvent { id: string; at: string; actor: "GUARDIAN" | "HUMAN_OPERATOR"; action: string; target?: SystemId; reason: string }
export interface GuardianSnapshot { mode: GuardianMode; overlordSuspended: boolean; policyVersion: string; lastHeartbeats: Partial<Record<SystemId, Heartbeat>>; incidents: Incident[]; audit: AuditEvent[] }
