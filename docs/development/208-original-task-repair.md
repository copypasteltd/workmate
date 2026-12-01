# 208 · 原任务原预算内的受控修正

## 范围

对应NATIVE03第一版，仅首次独立root本机执行。Backend0.5.15/schema168、Desktop0.7.21。总目标没有完成；既有102/32身份与207/206全部未闭合验收继承。

1. 主进程提交权威native completed及严格ledger最小ref证明，不以模型“我完成了”或交付gate状态替代。
2. task-bound schema3/hash/原grant；normalclose不额外无效seal改revision。JSONB refs校验采用固定投影/去重/排序，wire语义不受键序影响。
3. 后端先持久围栏旧credential、等待公司/上游关闭，独立确认已知累计费用和原hold，无inflight/unknown，再waiting；当前权限/来源/role/skills/容量/deadline各阶段复核。
4. 用户显式修正最多一次，原task/attempt/reservation不变。persist consumption先于启动，startup第一次turnkey不重置，丢ACK不自动第二次turn。
5. heartbeat/结束/撤权/过期/恢复/两阶段finish保留收费与不确定性，不从旧终态复活，不以newbudget修旧ref。
6. v18当前测试入口与受控siblinglayout保留原33case/210断言（全文仅一处harness import差异）；固定内核SHA与version先校验，不能用官方SRI替代公司锁。

## 实证

[208报告](<../quality/development-round-208/README.md>)、[精确计数](<../quality/development-round-208/evidence/summary.json>)和[原字节清单](<../quality/development-round-208/evidence/manifest.json>)。Desktop完整430、layout14、原生PG19，不重复合计463；六端build20steps。原19/18/1心跳视图权限失败、类型失败与浏览器major mismatch保留，不冒视觉验收；原生PG复验exactstop/fixturecleanupconfirmed，未迁移生产。

## 下一批

[剩余开发／验收边界](<../quality/development-round-208/remaining-work.json>)含非首次root／team／workflow/GEO等续接、固定内核认证与真实E2E、M208-MEM-01幂等正确性、closed早取消revision观察、原89mandatory完整收敛、全部外部专业与生产范围。未读项不标无缺口；不清TODO来换完成。
