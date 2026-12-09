import { startSecretGuardianHeartbeat } from "./secret-guardian-heartbeat.js";
import {createServer} from "node:http";
import {createHmac,timingSafeEqual} from "node:crypto";
import {Guardian} from "./guardian.js";
import {isSystemId} from "./registry.js";
import {sendOverlordControl} from "./overlord-link.js";
const host=process.env.GUARDIAN_HOST??"127.0.0.1",port=Number(process.env.GUARDIAN_PORT??"8790"),token=process.env.GUARDIAN_OPERATOR_TOKEN??"",linkKey=process.env.NEXUS_GUARDIAN_LINK_KEY??"";
const usedNonces=new Map<string,number>();
function signedLinkAuthorized(method:string,path:string,body:string,headers:import("node:http").IncomingHttpHeaders):boolean{
 const ts=headers["x-nexus-timestamp"],nonce=headers["x-nexus-nonce"],sig=headers["x-nexus-signature"];
 if(linkKey.length<32||typeof ts!=="string"||typeof nonce!=="string"||typeof sig!=="string"||!/^\d{13}$/.test(ts)||!/^[a-f0-9-]{20,80}$/i.test(nonce)||!/^[a-f0-9]{64}$/i.test(sig)||Math.abs(Date.now()-Number(ts))>30000)return false;
 for(const[n,expiry]of usedNonces)if(expiry<Date.now())usedNonces.delete(n);if(usedNonces.has(nonce))return false;
 const expected=createHmac("sha256",linkKey).update([ts,nonce,method,path,body].join(".")).digest(),supplied=Buffer.from(sig,"hex");
 if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return false;usedNonces.set(nonce,Date.now()+60000);return true;
}
function operatorAuthorized(header:string|undefined):boolean{if(token.length<32||!header?.startsWith("Bearer "))return false;const a=Buffer.from(header.slice(7)),b=Buffer.from(token);return a.length===b.length&&timingSafeEqual(a,b);}
const guardian=new Guardian();
const server=createServer(async(req,res)=>{
 res.setHeader("content-type","application/json; charset=utf-8");res.setHeader("cache-control","no-store");
 if(req.method==="GET"&&req.url==="/health"){res.writeHead(200).end(JSON.stringify({service:"NEXUS-AGENT-GUARDIAN",status:"ready",execution_enabled:false,overlordLinkConfigured:linkKey.length>=32}));return;}
 try{
  if(req.method==="POST"&&req.url==="/internal/heartbeat"){
   let body="";for await(const chunk of req){body+=chunk.toString();if(body.length>4096)throw new Error("Request body too large");}
   if(!signedLinkAuthorized(req.method,req.url,body,req.headers)){res.writeHead(401).end(JSON.stringify({error:"Invalid Overlord signature, timestamp, or replayed nonce"}));return;}
   const parsed:unknown=JSON.parse(body||"{}");if(!parsed||typeof parsed!=="object"||(parsed as Record<string,unknown>).healthy!==true)throw new Error("Invalid heartbeat payload");
   guardian.heartbeat({systemId:"NEXUS-OVERLORD",healthy:true});res.writeHead(202).end(JSON.stringify({accepted:true}));return;
  }
  if(!operatorAuthorized(req.headers.authorization)){res.writeHead(401).end(JSON.stringify({error:"Unauthorized"}));return;}
  if(req.method==="GET"&&req.url==="/snapshot"){res.writeHead(200).end(JSON.stringify(guardian.evaluate()));return;}
  if(req.method==="POST"&&req.url==="/heartbeat"){const b=await readBody(req);if(typeof b.systemId!=="string"||!isSystemId(b.systemId)||typeof b.healthy!=="boolean")throw new Error("Invalid heartbeat payload");guardian.heartbeat({systemId:b.systemId,healthy:b.healthy});res.writeHead(202).end(JSON.stringify({accepted:true}));return;}
  if(req.method==="POST"&&req.url==="/incidents"){const b=await readBody(req);const levels=["LOW","MEDIUM","HIGH","CRITICAL"];if((b.source!=="GUARDIAN"&&(typeof b.source!=="string"||!isSystemId(b.source)))||typeof b.code!=="string"||typeof b.summary!=="string"||typeof b.severity!=="string"||!levels.includes(b.severity))throw new Error("Invalid incident payload");const incident=guardian.raiseIncident({source:b.source as any,severity:b.severity as any,code:b.code,summary:b.summary});res.writeHead(201).end(JSON.stringify(incident));return;}
  if(req.method==="POST"&&req.url==="/overlord/suspend"){const b=await readBody(req);if(typeof b.reason!=="string"||b.reason.trim().length<8)throw new Error("A meaningful reason is required");guardian.suspendOverlord(b.reason);const link=await sendOverlordControl("suspend",b.reason);res.writeHead(link.delivered?202:503).end(JSON.stringify({accepted:true,localSuspended:true,overlordEnforced:link.delivered,detail:link.detail}));return;}
  if(req.method==="POST"&&req.url==="/overlord/resume"){const b=await readBody(req);if(typeof b.reason!=="string")throw new Error("Reason is required");guardian.resumeOverlord("HUMAN_OPERATOR",b.reason);const link=await sendOverlordControl("resume",b.reason);if(!link.delivered)guardian.suspendOverlord("Resume delivery failed; remain fail-closed");res.writeHead(link.delivered?202:503).end(JSON.stringify({accepted:true,localSuspended:!link.delivered,overlordResumed:link.delivered,detail:link.detail}));return;}
  res.writeHead(404).end(JSON.stringify({error:"Not found"}));
 }catch(e){res.writeHead(400).end(JSON.stringify({error:e instanceof Error?e.message:"Bad request"}));}
});
async function readBody(req:import("node:http").IncomingMessage):Promise<Record<string,unknown>>{let raw="";for await(const chunk of req){raw+=chunk.toString();if(raw.length>16384)throw new Error("Request body too large");}const x:unknown=JSON.parse(raw||"{}");if(!x||typeof x!=="object"||Array.isArray(x))throw new Error("JSON object required");return x as Record<string,unknown>;}
server.listen(port,host,()=>process.stdout.write("NEXUS-AGENT-GUARDIAN listening on http://"+host+":"+port+"\\n"));
startSecretGuardianHeartbeat();
