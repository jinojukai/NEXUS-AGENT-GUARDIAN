import {createServer} from "node:http";
import {timingSafeEqual} from "node:crypto";
import {Guardian} from "./guardian.js";
import {isSystemId} from "./registry.js";
import {sendOverlordControl} from "./overlord-link.js";
const host=process.env.GUARDIAN_HOST??"127.0.0.1"; const port=Number(process.env.GUARDIAN_PORT??"8790"); const token=process.env.GUARDIAN_OPERATOR_TOKEN??"";
function authorized(header:string|undefined):boolean { if(token.length<32||!header?.startsWith("Bearer "))return false; const a=Buffer.from(header.slice(7)),b=Buffer.from(token); return a.length===b.length&&timingSafeEqual(a,b); }
const guardian=new Guardian();
const server=createServer(async(req,res)=>{
 res.setHeader("content-type","application/json; charset=utf-8"); res.setHeader("cache-control","no-store");
 if(req.method==="GET"&&req.url==="/health"){res.writeHead(200).end(JSON.stringify({service:"NEXUS-AGENT-GUARDIAN",status:"ready",execution_enabled:false}));return;}
 if(!authorized(req.headers.authorization)){res.writeHead(401).end(JSON.stringify({error:"Unauthorized"}));return;}
 try {
  if(req.method==="GET"&&req.url==="/snapshot"){res.writeHead(200).end(JSON.stringify(guardian.evaluate()));return;}
  if(req.method==="POST"&&req.url==="/heartbeat"){const b=await readBody(req);if(typeof b.systemId!=="string"||!isSystemId(b.systemId)||typeof b.healthy!=="boolean")throw new Error("Invalid heartbeat payload");guardian.heartbeat({systemId:b.systemId,healthy:b.healthy});res.writeHead(202).end(JSON.stringify({accepted:true}));return;}
  if(req.method==="POST"&&req.url==="/incidents"){const b=await readBody(req);const levels=["LOW","MEDIUM","HIGH","CRITICAL"];if((b.source!=="GUARDIAN"&&(typeof b.source!=="string"||!isSystemId(b.source)))||typeof b.code!=="string"||typeof b.summary!=="string"||typeof b.severity!=="string"||!levels.includes(b.severity))throw new Error("Invalid incident payload");const incident=guardian.raiseIncident({source:b.source as any,severity:b.severity as any,code:b.code,summary:b.summary});res.writeHead(201).end(JSON.stringify(incident));return;}
  if(req.method==="POST"&&req.url==="/overlord/suspend"){const b=await readBody(req);if(typeof b.reason!=="string"||b.reason.trim().length<8)throw new Error("A meaningful reason is required");guardian.suspendOverlord(b.reason);const link=await sendOverlordControl("suspend",b.reason);res.writeHead(link.delivered?202:503).end(JSON.stringify({accepted:true,localSuspended:true,overlordEnforced:link.delivered,detail:link.detail}));return;}
  if(req.method==="POST"&&req.url==="/overlord/resume"){const b=await readBody(req);if(typeof b.reason!=="string")throw new Error("Reason is required");guardian.resumeOverlord("HUMAN_OPERATOR",b.reason);const link=await sendOverlordControl("resume",b.reason);res.writeHead(link.delivered?202:503).end(JSON.stringify({accepted:true,localSuspended:false,overlordResumed:link.delivered,detail:link.detail}));return;}
  res.writeHead(404).end(JSON.stringify({error:"Not found"}));
 } catch(e){res.writeHead(400).end(JSON.stringify({error:e instanceof Error?e.message:"Bad request"}));}
});
async function readBody(req:import("node:http").IncomingMessage):Promise<Record<string,unknown>> {let raw="";for await(const chunk of req){raw+=chunk.toString();if(raw.length>16384)throw new Error("Request body too large");}const x:unknown=JSON.parse(raw||"{}");if(!x||typeof x!=="object"||Array.isArray(x))throw new Error("JSON object required");return x as Record<string,unknown>;}
server.listen(port,host,()=>process.stdout.write("NEXUS-AGENT-GUARDIAN listening on http://"+host+":"+port+"\\n"));
