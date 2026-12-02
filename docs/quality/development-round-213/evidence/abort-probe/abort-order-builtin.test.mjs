import {test} from 'node:test';import assert from 'node:assert/strict';
for(const mode of ['mock','assign'])test(mode+' native any',t=>{
 const deadline=new AbortController(),disconnected=new AbortController(),original=AbortSignal.timeout;
 if(mode==='mock')t.mock.method(AbortSignal,'timeout',()=>deadline.signal);else AbortSignal.timeout=()=>deadline.signal;
 try{const signal=AbortSignal.any([disconnected.signal,AbortSignal.timeout(180000)]),a=new DOMException('expired','TimeoutError'),b=new Error('closed');deadline.abort(a);const after={aborted:signal.aborted,reason:signal.reason===a};disconnected.abort(b);console.log({mode,after,final:signal.reason===a});assert.equal(signal.reason,a);}finally{if(mode==='assign')AbortSignal.timeout=original;}
});
