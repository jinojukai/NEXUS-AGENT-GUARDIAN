import type { SystemId } from "./types.js";
export interface SystemRegistration { id: SystemId; role: string; guardianMonitored: boolean; guardianMaySuspend: boolean }
export const SYSTEMS: readonly SystemRegistration[] = [
 {id:"NEXUS-OVERLORD",role:"Root orchestration",guardianMonitored:true,guardianMaySuspend:true},
 {id:"MANAGE-ABOVE-ALL",role:"Bot operations management",guardianMonitored:true,guardianMaySuspend:false},
 {id:"MANAGE-CODEX-MASTER",role:"Task and approval control",guardianMonitored:true,guardianMaySuspend:false},
 {id:"NEXUS-AI-TEAM-CONTROL",role:"Agent control plane",guardianMonitored:true,guardianMaySuspend:false}
] as const;
export function isSystemId(value:string):value is SystemId { return SYSTEMS.some(system=>system.id===value); }
