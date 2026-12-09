import test from "node:test";
import assert from "node:assert/strict";
import {Guardian} from "./guardian.js";
test("critical Overlord incident requests suspension",()=>{const g=new Guardian();g.raiseIncident({source:"NEXUS-OVERLORD",severity:"CRITICAL",code:"ROOT_FAILURE",summary:"critical fault"});assert.equal(g.snapshot().overlordSuspended,true);assert.equal(g.snapshot().mode,"PAUSED");});
test("Overlord cannot resume itself; operator reason is required",()=>{const g=new Guardian();g.suspendOverlord("test suspension");assert.throws(()=>g.resumeOverlord("HUMAN_OPERATOR","short"));g.resumeOverlord("HUMAN_OPERATOR","operator reviewed incident");assert.equal(g.snapshot().overlordSuspended,false);});
test("stale heartbeat degrades Guardian state",()=>{const g=new Guardian();g.heartbeat({systemId:"NEXUS-OVERLORD",healthy:true,observedAt:"2000-01-01T00:00:00.000Z"});assert.equal(g.evaluate().mode,"DEGRADED");});
