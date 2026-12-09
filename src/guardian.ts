import {randomUUID} from "node:crypto";
import {POLICY,POLICY_VERSION,shouldSuspendOverlord} from "./policy.js";
import type {AuditEvent,GuardianMode,GuardianSnapshot,Heartbeat,Incident,IncidentSeverity,SystemId} from "./types.js";
export class Guardian {
 private mode:GuardianMode="NORMAL"; private overlordSuspended=false;
 private heartbeats:Partial<Record<SystemId,Heartbeat>>={}; private incidents:Incident[]=[]; private audit:AuditEvent[]=[];
 snapshot():GuardianSnapshot { return structuredClone({mode:this.mode,overlordSuspended:this.overlordSuspended,policyVersion:POLICY_VERSION,lastHeartbeats:this.heartbeats,incidents:this.incidents,audit:this.audit}); }
 heartbeat(input:{systemId:SystemId;healthy:boolean;observedAt?:string}):void {
  const observedAt=input.observedAt??new Date().toISOString(); if(!Number.isFinite(Date.parse(observedAt))) throw new Error("Invalid heartbeat timestamp");
  this.heartbeats[input.systemId]={systemId:input.systemId,observedAt,healthy:input.healthy,policyVersion:POLICY_VERSION};
  this.record("GUARDIAN","HEARTBEAT_RECORDED",input.systemId,"System health signal received");
  if(!input.healthy&&input.systemId==="NEXUS-OVERLORD") this.raiseIncident({source:input.systemId,severity:"HIGH",code:"UNHEALTHY_HEARTBEAT",summary:"Overlord reported unhealthy state"});
 }
 raiseIncident(input:{source:SystemId|"GUARDIAN";severity:IncidentSeverity;code:string;summary:string}):Incident {
  const incident:Incident={id:randomUUID(),source:input.source,severity:input.severity,code:input.code.slice(0,80),summary:input.summary.slice(0,500),createdAt:new Date().toISOString(),status:"OPEN"};
  this.incidents.unshift(incident); this.incidents=this.incidents.slice(0,POLICY.maxIncidents);
  this.record("GUARDIAN","INCIDENT_RAISED",input.source==="GUARDIAN"?undefined:input.source,input.code);
  if(shouldSuspendOverlord(input)) this.suspendOverlord("Automatic safety policy: "+input.code);
  return structuredClone(incident);
 }
 evaluate():GuardianSnapshot {
  const root=this.heartbeats["NEXUS-OVERLORD"];
  if(!root) this.mode="DEGRADED";
  else if(Date.now()-Date.parse(root.observedAt)>POLICY.heartbeatMaxAgeMs||!root.healthy) this.mode="DEGRADED";
  else if(!this.overlordSuspended) this.mode="NORMAL";
  return this.snapshot();
 }
 suspendOverlord(reason:string):void { if(this.overlordSuspended)return; this.overlordSuspended=true; this.mode="PAUSED"; this.record("GUARDIAN","OVERLORD_SUSPENSION_REQUESTED","NEXUS-OVERLORD",reason); }
 resumeOverlord(actor:"HUMAN_OPERATOR",reason:string):void {
  if(actor!=="HUMAN_OPERATOR"||reason.trim().length<8) throw new Error("Human operator and a meaningful reason are required");
  this.overlordSuspended=false; this.mode="DEGRADED"; this.record(actor,"OVERLORD_RESUME_AUTHORIZED","NEXUS-OVERLORD",reason);
 }
 acknowledgeIncident(id:string,resolved=false):void {
  const item=this.incidents.find(x=>x.id===id); if(!item)throw new Error("Incident not found");
  item.status=resolved?"RESOLVED":"ACKNOWLEDGED"; this.record("HUMAN_OPERATOR",resolved?"INCIDENT_RESOLVED":"INCIDENT_ACKNOWLEDGED",item.source==="GUARDIAN"?undefined:item.source,id);
 }
 private record(actor:AuditEvent["actor"],action:string,target:SystemId|undefined,reason:string):void {
  const event:AuditEvent={id:randomUUID(),at:new Date().toISOString(),actor,action,reason}; if(target)event.target=target;
  this.audit.unshift(event); this.audit=this.audit.slice(0,POLICY.maxAuditEvents);
 }
}
