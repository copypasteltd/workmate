# 210 · 写前意图、协作锁与步骤审批

Backend0.5.17／Desktop0.7.23／Web0.5.15；schema168不变。

## 实际实现

1. 新文件write先保存并读回metadata-only prepared（request/digest/grant/rootHash），再重验权限／根／子路径并执行create-only I/O。stage-two结果仍prepared，经根复核后才最终succeeded commit/readback。最终ACK丢失只能核只读exactcommitproof，不重做文件；中断prepared／unknown不能被completed升级。注销保留intent及legacy成功写最小unknown墓碑，不保留read/list正文，不伪造历史意图。
2. 普通锁acquire／stale回收／release统一在短期独占guard中，阻断双回收删除新锁。owner token核验，不递归删除未知内容。单调5秒等待预算包含FS用时，已持guard必须安全收尾；不是总执行硬时限。guard本身不自动按deadPID回收，崩溃故障安全拒绝需人工核实。
3. 共享workflow审批绑定当前cursor/revision/冻结版本/definition摘要，actor/run/key/body幂等，当前ACL／共享active范围在replay前复核。旧副本仅原receipt，换key旧binding拒绝；private路由不被legacy入口旁路。Web和Desktop renderer两个实际caller只提交观察到的步骤，不自算hash或自动重试；会话／scope／data刷新后旧promise不写新范围。

## 证据与边界

[本批报告](<../quality/development-round-210/README.md>)保存实际构建、完整当前回归、nativePG及修前失败。[剩余清单](<../quality/development-round-210/remaining-work.json>)不因本批而清空。

首轮nativePG为23/22/1：新test误访问RLS已隐藏的隔离行；改为公开GET明确无行后原23完整复跑23/23，生产source逐hash未变。旧根14用例全部case和assert保留，210仅可逆映射调整prepared新增保存后的故障hook触发时机；原209字节与证据保留。TS7宿主API兼容、锁单调时限、WebSSR props重载和discovery语法首轮失败也保留，不降低断言换绿。

这是升级协作进程下的有界源代码交付，不是掉电耐久、恶意同用户回滚、强TOCTOU、混跑旧nativeHost或全场景验收；全102条／32组、89mandatory与REQ095原有界接受保持。固定Codex原件、真实视觉、非首次／团队流程修正及所有外部专业生产closecriteria仍开放。未部署生产、未改服务器网络或发布安装包。
