# 225 · Exact workflow-child correction after verified startup recovery

Backend0.5.26／Desktop0.7.27／schema172。组合既有223恢复证明与224普通workflow-child修正来源；只允许taskattempt1/startup2已ready的原首轮明确未执行失败。客户明确纠正后继续同child、session、thread、grant，原budget/hold/contract/deadline不变。

SQL172保留已发布001–171和oldcore224，从已安装函数经三个独一literal anchor派生core225。startup1摘要不增加null键以保持旧活动行兼容。startup2要求startup_source223严格true，并在私有hash payload追加精确readyrecoverydigest；外部七字段workflow_source不变，恢复来源固定B而不是修正currentC。source223及recoverydigest不反调workflowhelper，不能形成循环。live/finish wrapper分别固定false/true；cp_app仍只有当前owner scoped boolean，private source/digest/newcore只control可执行。

The main-process candidate reads actual startup.recovery.ready. The journal saves explicit source attempt2 and requires the existing server recovery hash; restore cross-checks the original recovery request, consumed launch2 and original turn key, source fenceB, contract and exact deadline. Downgrade to1 or missing metadata fails closed. Repair restart reconciliation is separate and never becomes new startup authority.

Exact parent workflow_run remains pending while the original child waits/corrects; original run revision/cursor/active child/results and source contracts remain frozen. No additional task, hold, deadline, third startup or second corrective turn is admitted. Unknown/partial and lost-response/restart work is reconciled through original receipts, never replayed.

[本轮证据与准确结果](<../quality/development-round-225/README.md>) · [原剩余范围](<../quality/development-round-225/remaining-work.json>)。原完整专业／客户／固定Codex／生产条件保持，不以本轮合成provider或controller协议用例替代。
