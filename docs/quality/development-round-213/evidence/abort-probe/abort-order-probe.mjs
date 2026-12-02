const { createPackageOperation } = await import('../../workmate/backend/src/creative-package-operation.ts');
const original = AbortSignal.timeout;
for (const winner of ['deadline','disconnect']) {
  const deadline = new AbortController(), disconnected = new AbortController();
  AbortSignal.timeout = () => deadline.signal;
  try {
    const operation = createPackageOperation(disconnected.signal);
    const a = new DOMException('budget expired','TimeoutError'), b = new Error('connection closed');
    const result = { winner, before: operation.signal.aborted };
    if (winner === 'deadline') { deadline.abort(a); result.afterFirst = { aborted: operation.signal.aborted, deadline: operation.signal.reason === a }; disconnected.abort(b); }
    else { disconnected.abort(b); result.afterFirst = { aborted: operation.signal.aborted, disconnect: operation.signal.reason === b }; deadline.abort(a); }
    result.final = { deadline: operation.signal.reason === a, disconnect: operation.signal.reason === b };
    try { operation.check(); } catch (e) { result.problem = { status:e.status, code:e.code }; }
    console.log(result);
  } finally { AbortSignal.timeout = original; }
}
