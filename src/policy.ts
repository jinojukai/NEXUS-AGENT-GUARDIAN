import type { IncidentSeverity, SystemId } from "./types.js";
export const POLICY_VERSION = "guardian-policy-v1";
export const POLICY = Object.freeze({heartbeatMaxAgeMs:90000,maxAuditEvents:500,maxIncidents:200,requireHumanForResume:true,guardianCanReadSecrets:false,guardianCanExecuteAgentTasks:false,guardianCanModifyExternalPermissions:false,guardianCanSuspendOverlord:true,rootCanDisableGuardian:false});
export function shouldSuspendOverlord(input:{source:SystemId|"GUARDIAN";severity:IncidentSeverity;code:string}):boolean {
 return input.source==="NEXUS-OVERLORD" && (input.severity==="CRITICAL" || input.code==="POLICY_BYPASS_ATTEMPT" || input.code==="GUARDIAN_TAMPER_ATTEMPT");
}
