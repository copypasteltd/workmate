import type { BrowserOwner } from "./browser-contract.js";
import { LocalProgramError } from "./program-contract.js";
import type { LocalProgramController } from "./local-programs.js";

/** Only the main-process LocalAgent trusted factory may supply this context.
 * No IPC or tool payload can choose an execution session or its approval parent. */
export function createProgramSession(
  controller: LocalProgramController,
  owner: BrowserOwner & { approvalSessionId: string },
  authorize: () => Promise<void>,
) {
  const parent = Object.freeze({ ...owner });
  return controller.session({ approvalSessionId: parent.approvalSessionId, executionSessionId: parent.sessionId, taskId: parent.taskId }, authorize,
    async (invocation, current) => {
      // The child/task were admitted by LocalAgent before entering this factory.
      // Independently compare their parent identity with the current root grant.
      if (invocation.approvalSessionId !== parent.approvalSessionId || invocation.executionSessionId !== parent.sessionId || invocation.taskId !== parent.taskId
        || current.actorId !== parent.actorId || current.epoch !== parent.epoch || current.tenant !== parent.tenantId
        || current.project !== parent.projectId || current.workspace !== parent.workspace) throw new LocalProgramError("LOCAL_PROGRAM_PARENT_CONTEXT_CHANGED", false);
    });
}
