# 211 mandatory只读核查：4个新增局部source slice

## 结论与范围

**confirmed new=0；strong candidate=0；absent=0。** 没有建立真实新缺陷的合法失效序列，不硬找、不虚构独立反证或运行验证。唯一输出为本表及[inventory.json](<D:/dev/copypaste/企业agent/analysis/development-211/inventory.json>)；不改源码/测试，不执行测试、服务、API、浏览器、虚拟化或push，无shell或root glob。两skill已加载；受depth1与人类4-slice/8min约束，未运行全量逐REQ fanout，不冒称完整审计。

先读[inventory.md:1–78](<D:/dev/copypaste/企业agent/analysis/development-210/inventory.md#L1-L78>)及[inventory.json:728–873](<D:/dev/copypaste/企业agent/analysis/development-210/inventory.json#L728-L873>)、原[current-scope.md:1–100](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L1-L100>)，再选此前21条局部source slices之外的REQ012/022/003/096。原102条/32组/89 mandatory/12未确认建议/1 optional不变；059 optional、061–072 unconfirmed、079 mandatory、095原十二条件bounded accepted保持。各项原owner/remaining/close_criteria均按下面206 scope行号原样继承，不重写关闭标准。

**21+4=25 local不等于25条complete；REQ034仍spec-only，原67 source-not_assessed作为210历史身份完整保留。** 本轮只加4条局部读取，派生“尚无局部source slice”63条；89条整需求、32整组均未评完，完整需求通过=0、完整组通过=0。full open/未配置/未签收/not-run不是缺代码。时间从02:20:31起，写入时间2026-12-01T18:29:23.458Z；最多4 slices，报告写入即停止。

## REQ-012：资产版本与永久删除

规格：实际文件关联任务；历史版本、修改和交付状态一致（[01-srs.md:134](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L134>)）；身份及原责任/remaining/close见[current-scope.md:371–387](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L371-L387>)。

- **actual caller → callee：** [main.tsx:1663–1675](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L1663-L1675>)读版本历史；[deletions.tsx:93–139](<D:/dev/copypaste/企业agent/workmate/web/src/deletions.tsx#L93-L139>)提交资产/project删除且明示独立副本需另删。[assets.ts:159–244](<D:/dev/copypaste/企业agent/workmate/backend/src/assets.ts#L159-L244>)上传前write校验、事务内重验，[storage.ts:337–467](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts#L337-L467>)锁active head并CAS expectedVersion，新版追加不覆盖旧版。[deletions.ts:71–187](<D:/dev/copypaste/企业agent/workmate/backend/src/deletions.ts#L71-L187>)锁目标、当前project动作校验、软删并返回job；[erasure.ts:148–208](<D:/dev/copypaste/企业agent/workmate/backend/src/erasure.ts#L148-L208>)逐对象清理并记失败/进度，其他live引用保留bytes而非伪造删除成功。
- **existing test assertion（read，未运行）：** [platform.test.ts:1174–1291](<D:/dev/copypaste/企业agent/workmate/backend/tests/platform.test.ts#L1174-L1291>)v1/v2删除后restore/metadata/quarantine为409 CONTENT_DELETED、body/download410、跨企业job404，advance后completed且原version对象ENOENT，独立copy保留。该test走admin content action，不充当用户删除全矩阵证明。
- **unknown：** 完整RLS/触发器/迁移、版本上传与删除/过期/恢复竞争、全部缓存/衍生/外部副本、完整预览/下载包与生产期限未评。

## REQ-022：评论协作与交付审阅

规格：可评论、接受、要求修改及下载（[01-srs.md:144](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L144>)）；原身份/责任/remaining/close见[current-scope.md:576–593](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L576-L593>)。实际细合同[78-business-delivery-quality.md:7–15](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/78-business-delivery-quality.md#L7-L15>)区分强制项目表单与canonical兼容入口。

- **actual caller → callee：** [delivery-quality.tsx:21–71](<D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx#L21-L71>)发version/hash/decision/comment；[business-quality.ts:11–65](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L11-L65>)taskAccess查当前approve和来源、锁task，snapshot再锁asset head，审阅绑定准确交付hash与选定artifacts，追加review/event/audit并推进版本；[business-quality.ts:140–183](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L140-L183>)实际项目route强制版本/hash，鉴权后replay。canonical省略可选headers时审阅提交时当前交付由合同L13明确允许，**不是缺检查的强candidate**。
- **existing test assertion（read，未运行）：** [business-quality.test.ts:88–107](<D:/dev/copypaste/企业agent/workmate/backend/tests/business-quality.test.ts#L88-L107>)同key四次201一份原回执，改body/旧version409、并发201/409，换版后pending_review且旧comment=null、旧hash409；[business-quality.test.ts:131–156](<D:/dev/copypaste/企业agent/workmate/backend/tests/business-quality.test.ts#L131-L156>)成员撤销后404、删除task清comment/snapshot并标erased。
- **unknown：** 完整导出/编辑描述/多端专业质量、部分选择交付合并规则及全部SQL/兼容路径未完整评估。不以本slice代替whole REQ022。

## REQ-003：邀请与席位竞争

规格：邀请/登录/会话撤销，过期邀请与移除成员失效（[01-srs.md:125](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L125>)）；原身份/责任/remaining/close见[current-scope.md:185–203](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L185-L203>)。

- **actual caller → callee：** [main.tsx:604](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L604>)真实accept调用；[membership.ts:315–504](<D:/dev/copypaste/企业agent/workmate/backend/src/membership.ts#L315-L504>)create按当前manage/privileged owner/project权限，accept锁双方user authority与members、当前用户/email/expiry/issuer精确版本/幂等后才insert。[invitation-delivery.ts:6–26](<D:/dev/copypaste/企业agent/workmate/backend/src/invitation-delivery.ts#L6-L26>)验证issuer当前活跃/原membership版及项目；[058-enterprise-seat-and-storage-quotas.sql:9–96](<D:/dev/copypaste/企业agent/workmate/backend/migrations/058-enterprise-seat-and-storage-quotas.sql#L9-L96>)按tenant有效固定方案和时段算seat，BEFORE trigger以members/tenant-resources advisory锁串行化容量；拒绝与邀请消费处于同事务。不能看到TS无seat判断就误判缺配额。
- **existing test assertion（read，未运行）：** [resource-quotas.test.ts:368–407](<D:/dev/copypaste/企业agent/workmate/backend/tests/resource-quotas.test.ts#L368-L407>)两invite争最后一seat仅201/409，loser PLAN_SEAT_LIMIT且consumed_at=null，移除winner后同key retry201，used2；[membership.test.ts:252–318](<D:/dev/copypaste/企业agent/workmate/backend/tests/membership.test.ts#L252-L318>)移除后GET404、旧accept MEMBERSHIP_CHANGED，新邀请可加入、旧remove回执不撤新grant，issuer改版则accept409/邮件cancelled。
- **unknown：** 全OTP/设备会话/真实IdP和跨端竞争、全部邀请交付竞态未评；seat局部保证不闭合REQ003或商业权益全范围。

## REQ-096：Admin审批撤销/冻结参数

规格：按版本策略MFA或独立审批、不可改审批参数（[01-srs.md:218](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L218>)）；原身份/责任/remaining/close见[current-scope.md:2126–2142](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L2126-L2142>)；细合同[43-shared-admin-approval-requests.md:25–55](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/43-shared-admin-approval-requests.md#L25-L55>)。

- **actual caller → callee：** [server.ts:586](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L586>)注册实际入口。[admin-approvals.ts:281–404](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-approvals.ts#L281-L404>)canonical/费用兼容决定锁AdminAccess及请求/操作，当前审批与业务权限双检、幂等前重验，pending/version/hash/expiry检查；[admin-memberships.ts:288–378](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-memberships.ts#L288-L378>)重建原actor原session/authVersion并重验权限/MFA，锁目标，核对command hash/current policy/before才apply；[admin-approval-decision.ts:8–22](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-approval-decision.ts#L8-L22>)同事务写decision/request/audit。
- **existing test assertion（read，未运行）：** [admin-approvals.test.ts:370–410](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-approvals.test.ts#L370-L410>)错误version/hash409、只有审批无business权限403、缺冻结身份400且无decision；[admin-memberships.test.ts:484–538](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-memberships.test.ts#L484-L538>)原requester撤权approve403，deadline/target/policy变化409且未获admin，可明确reject为cancelled。
- **不硬造发现：** [admin-execution-policy.ts:7–21](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-execution-policy.ts#L7-L21>)及decision代码有显式highest-admin direct分支，按当前server身份/敏感权限建事务context并审计super_admin_direct，不伪造独立审核人。本slice未完整追踪最新策略和SQL，不从旧文单行直接确认新的自批漏洞；普通admin不能由browser flag伪造该分支。
- **unknown：** 所有业务分派/SQL guard/过期/并发取消、Admin UI与全部敏感审计保留未评；本slice不是全面REQ096通过。

## 收口

四条均记录spec→实际caller/callee guarantee→现存test body→unknown；只读不等于测试通过。无qualified新candidate，因此没有独立反证结果可声称。先前210已确认事项不重复计为211新发现。原范围状态、外部责任及034/67基线保持，完整验收不闭合。
