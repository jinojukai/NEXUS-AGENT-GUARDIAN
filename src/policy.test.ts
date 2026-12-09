import test from "node:test";
import assert from "node:assert/strict";
import {shouldSuspendOverlord} from "./policy.js";
test("policy only auto-suspends for critical or tamper/bypass events from Overlord",()=>{assert.equal(shouldSuspendOverlord({source:"NEXUS-OVERLORD",severity:"CRITICAL",code:"FAULT"}),true);assert.equal(shouldSuspendOverlord({source:"MANAGE-CODEX-MASTER",severity:"CRITICAL",code:"FAULT"}),false);assert.equal(shouldSuspendOverlord({source:"NEXUS-OVERLORD",severity:"LOW",code:"NORMAL"}),false);});
