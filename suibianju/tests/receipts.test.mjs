import {test} from 'node:test';
import assert from 'node:assert/strict';
import {issue,invitation,parseInvitation,respond,inspectReceipt,receive,agreed,restoreTable} from '../receipts.mjs';
const now=1800000000000,room=issue('r1','85',null,now,'a'.repeat(24)),a=invitation(room,'A',now),b=invitation(room,'B',now);
test('separate answers, preflight, withdrawal, duplicates and explicit re-confirmation',()=>{
 const one=receive(room,respond(a,'yes',now),now);
 const raw=respond(b,'yes',now+50);
 assert.equal(inspectReceipt(one,raw,now+60).seat,'B');assert.equal(agreed(one,now+60),false);
 const both=receive(one,raw,now+60);assert.ok(agreed(both,now+60));
 assert.throws(()=>receive(both,raw,now+100),/older/);
 const removed=receive(both,respond(b,'withdraw',now+100),now+100);assert.equal(agreed(removed,now+100),false);
 assert.throws(()=>receive(removed,raw,now+101),/older/);
 assert.ok(agreed(restoreTable(JSON.stringify(both),now+500),now+500));
 assert.equal(agreed(both,now+86400000),false);
});
test('price changes, other rooms and altered receipts do not cross the boundary',()=>{
 const changed=issue('r1','86',room,now,'b'.repeat(24));
 assert.throws(()=>receive(changed,respond(a,'yes',now),now),/stale/);
 assert.throws(()=>receive(room,respond(a.replace('.85.','.86.'),'yes',now),now),/stale/);
 assert.throws(()=>receive(room,respond(a,'yes',now)+'.extra',now),/invalid/);
 assert.throws(()=>parseInvitation(a,now+86400000),/expired/);
 assert.throws(()=>issue('r1','',null,now,'a'.repeat(24)),/price/);
 assert.equal(agreed(receive(room,respond(b,'no',now),now),now),false);
 assert.deepEqual(Object.keys(parseInvitation(a,now).offer).sort(),['ceiling','dish','id','time','version']);
});
