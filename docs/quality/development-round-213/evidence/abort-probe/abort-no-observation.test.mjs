import {test} from 'node:test';import assert from 'node:assert/strict';
for(const observe of [false,true])test('any first cancellation, observe='+observe,()=>{
 const deadline=new AbortController(),disconnect=new AbortController(),combined=AbortSignal.any([disconnect.signal,deadline.signal]);
 const reason=new DOMException('expired','TimeoutError');deadline.abort(reason);
 if(observe)assert.equal(combined.aborted,true);
 disconnect.abort(new Error('closed'));
 console.log({observe,firstReasonPreserved:combined.reason===reason});assert.equal(combined.reason,reason);
});
