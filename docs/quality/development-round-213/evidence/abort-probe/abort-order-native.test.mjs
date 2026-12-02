import {test} from 'node:test';import assert from 'node:assert/strict';
import {createPackageOperation} from '../../workmate/backend/src/creative-package-operation.ts';
for (const implementation of ['native','package']) test(implementation+' mock timeout ordering', t=>{
 const deadline=new AbortController(),disconnected=new AbortController();
 const mock=t.mock.method(AbortSignal,'timeout',()=>deadline.signal);
 const operation=implementation==='native'?{signal:AbortSignal.any([disconnected.signal,AbortSignal.timeout(180000)])}:createPackageOperation(disconnected.signal);
 const reason=new DOMException('expired','TimeoutError');
 console.log({implementation,calls:mock.mock.callCount(),sameResult:mock.mock.calls[0].result===deadline.signal});
 deadline.abort(reason);
 console.log({implementation,afterDeadline:operation.signal.aborted,reason:operation.signal.reason===reason,deadline:deadline.signal.aborted});
 disconnected.abort(new Error('closed'));
 console.log({implementation,final:operation.signal.reason===reason});
 assert.equal(operation.signal.reason,reason);
});
