import {createHmac} from "node:crypto";
const baseUrl=process.env.OVERLORD_CONTROL_URL??"";
const sharedKey=process.env.NEXUS_GUARDIAN_LINK_KEY??"";
export async function sendOverlordControl(action:"suspend"|"resume",reason:string):Promise<{delivered:boolean;detail:string}> {
 if(!baseUrl||sharedKey.length<32) return {delivered:false,detail:"Guardian-to-Overlord link is not configured"};
 const path="/guardian/"+action, body=JSON.stringify({reason}), timestamp=String(Date.now()), nonce=crypto.randomUUID();
 const canonical=[timestamp,nonce,"POST",path,body].join(".");
 const signature=createHmac("sha256",sharedKey).update(canonical).digest("hex");
 try {
  const response=await fetch(new URL(path,baseUrl),{method:"POST",headers:{"content-type":"application/json","x-nexus-timestamp":timestamp,"x-nexus-nonce":nonce,"x-nexus-signature":signature},body,signal:AbortSignal.timeout(5000)});
  return response.ok?{delivered:true,detail:"Overlord acknowledged control request"}:{delivered:false,detail:"Overlord rejected control request (HTTP "+response.status+")"};
 } catch { return {delivered:false,detail:"Overlord endpoint unreachable"}; }
}
