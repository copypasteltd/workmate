# Development-220 fixture correction 独立反证复核

- 审查人：r220-fixture-refuter；技能：security-review / fp-check。
- 范围：仅六个源文件、静态只读；仅写本报告及同名JSON。不启动DB、测试、应用、进程、网络、浏览器或虚拟环境。
- **结论：0 个已证产品缺陷；4 个失败均为针对产品缺陷主张的 FALSE POSITIVE，归为3类fixture correction。不得把原结果改报为通过。**

## 实际结果（原始证据）

[tests.stdout.log:1056-1065](<D:/dev/copypaste/企业agent/analysis/development-220/native-v1-b5730a2d-a0d4-4019-a202-b31a4cb121b6/tests.stdout.log#L1056-L1065>) 明确为 **52 tests / 48 pass / 4 fail / 0 skipped / 0 cancelled**，不是53；duration157218.7679ms。日志末尾只证明owned fixture reclamation exit_code0；四DB正常停止为委托上下文，本审查未独立复验。原日志不覆盖、不追加、不改名。

| 失败 | 直接观测 | 独立判定与限定修正 |
|---|---|---|
| #1 | [tests.stdout.log:172-186](<D:/dev/copypaste/企业agent/analysis/development-220/native-v1-b5730a2d-a0d4-4019-a202-b31a4cb121b6/tests.stdout.log#L172-L186>)：ENOENT，错误定位根docs | [admin-accounts.test.ts:203-211](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L203-L211>)：只将旧相对字面量 `../../../docs/contracts/openapi.json` 改为 `../../main/docs/contracts/openapi.json`；glob已找到 [openapi.json](<D:/dev/copypaste/企业agent/workmate/main/docs/contracts/openapi.json>)，未读取其内容；schema深相等断言保留。 |
| #7 | [tests.stdout.log:218-241](<D:/dev/copypaste/企业agent/analysis/development-220/native-v1-b5730a2d-a0d4-4019-a202-b31a4cb121b6/tests.stdout.log#L218-L241>)：succeeded ≠ pending_approval | [admin-accounts.test.ts:503-549](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L503-L549>)：只改本case发起actor a及fresh为copy super permissions的不同key且非builtin角色，reviewer保持super_admin；pending/self403/session全不动。 |
| #9 | [tests.stdout.log:249-272](<D:/dev/copypaste/企业agent/analysis/development-220/native-v1-b5730a2d-a0d4-4019-a202-b31a4cb121b6/tests.stdout.log#L249-L272>)：succeeded ≠ pending_approval | [admin-accounts.test.ts:577-633](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L577-L633>)：只改本case actor a同上；bulk原义务及reviewer不动。 |
| #21 | [tests.stdout.log:509-530](<D:/dev/copypaste/企业agent/analysis/development-220/native-v1-b5730a2d-a0d4-4019-a202-b31a4cb121b6/tests.stdout.log#L509-L530>)：UPDATE name后version2 ≠1 | [admin-contact-projection-220.test.ts:199-206](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-contact-projection-220.test.ts#L199-L206>)：原负控违背真实版本触发器；改真实非版本且非投影源字段，保留version/publicalias恒定及PREVIEW_STALE，不禁触发器。 |

## 独立政策 / 触发器反证

1. [160-highest-admin-direct-execution.sql:3-10](<D:/dev/copypaste/企业agent/workmate/backend/migrations/160-highest-admin-direct-execution.sql#L3-L10>)：最高管理员要求active/enrolled且auth_version匹配、角色**精确key super_admin且builtin**、global allow/null scope且有效绑定；仅复制权限的不同非builtin role不满足。因此“权限相同”不等于最高管理员身份。不得改产品政策或删审批断言来让旧case通过。
2. [160-highest-admin-direct-execution.sql:16-29](<D:/dev/copypaste/企业agent/workmate/backend/migrations/160-highest-admin-direct-execution.sql#L16-L29>)：直接执行context还需live admin session、未撤销未过期、同auth revision及10分钟内MFA；[admin-accounts.ts:433-479](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L433-L479>)仍保留非highest自审403、期限、原actor权限/会话重检、payload/policy/target一致性。[admin-accounts.ts:580-657](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L580-L657>)将live approval结果决定pending或apply；与两处实际succeeded一致。导入的执行策略helper正文未在六文件预算中另读，不能声称审计了其所有内部逻辑。
3. [039-admin-account-lifecycle.sql:11-20](<D:/dev/copypaste/企业agent/workmate/backend/migrations/039-admin-account-lifecycle.sql#L11-L20>)：user_revision的BEFORE UPDATE比较 `name, locale, status, auth_version, labels, admin_closed_at`；tuple变化令version=OLD.version+1。大写改name必定触发，原“version不变”前提错误。last_login_at不在此tuple，但这**不等于**它适合隔离raw source hash。

## 第四失败的最终候选（root后续消息，二手，未扩第7文件）

root明确指出last_login_at已进入users导出row，其变动也会改变投影fingerprint，故**不采纳last_login_at**；选择 `registration_source=admin`，root称161允许、039 tuple不含且导出row不投影。root并增加fresh sample与old sample深相同，保留version不变、public alias不变和409 PREVIEW_STALE，使该负控真正区分原始源变化与投影变化。

本子代理独立证实039不含registration_source；未读161或data导出实现，字段可写性、导出排除及最终patch事实均标记**root提供、未独立验证**，不得从本报告推导新测试已通过。测试标题应改为stored source/metadata，不再声称changed stored names。[admin-contact-projection-220.test.ts:101-127](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-contact-projection-220.test.ts#L101-L127>)的危险名称分类、重命名alias稳定性和 [admin-contact-projection-220.test.ts:181-197](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-contact-projection-220.test.ts#L181-L197>)的历史原始name预览PREVIEW_STALE继续完整保留，因此纠正负控不删除name安全义务。

## 原义务保全门（交root集成验证）

- 两旧case只更actor fixture；reviewer仍不同principal builtin super_admin；审批assert不得改为succeeded。
- [admin-accounts.test.ts:509-544](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L509-L544>)的pending/self403/原session撤销拒绝/取消不变；[admin-accounts.test.ts:547-549](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L547-L549>)的fresh-session成功断言不变。
- [admin-accounts.test.ts:593-632](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L593-L632>)的bulk成功、幂等、auth_version、pending closure及ACCOUNT_CLOSED不变。
- [admin-accounts.test.ts:744-797](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L744-L797>)的target/policy/deadline/original authority失败且不应用命令，保持原字节。
- 新负控必须真实改变源字段且不影响version和完整投影sample，之后仍要求409 PREVIEW_STALE；不得禁用guard/trigger、重设version、改生产SQL或减少断言。
- root接管限定修正后需仅逆转白名单fixture edits，所得两test原始字节sha256必须逐一回到下表。此子代理**未运行inverse验证、未检查最终patch、未重跑任何测试**；root已报告限定actor修改及inverse保全，属于二手跟进。

## 六源文件原始字节SHA-256

| 文件 | bytes | SHA-256 |
|---|---:|---|
| [admin-accounts.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts>) | 28102 | `681b618238e1de0a7a14c2baa5815a27625af06a4221ed7dc2fbc7d47246283a` |
| [admin-contact-projection-220.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-contact-projection-220.test.ts>) | 16974 | `40c8fa7072491a873b86e28d843c51c45751f2782073e27fb434cfa52fcafa4e` |
| [tests.stdout.log](<D:/dev/copypaste/企业agent/analysis/development-220/native-v1-b5730a2d-a0d4-4019-a202-b31a4cb121b6/tests.stdout.log>) | 51574 | `e586acd444a13bc60d94d51ae901475bd02ab51d319ac2c4906c7ba5a4e053c6` |
| [160-highest-admin-direct-execution.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/160-highest-admin-direct-execution.sql>) | 8356 | `e81221562d22fafdc3a07b9d09c25e455094fafe3254ee2b65448b04a23123d0` |
| [039-admin-account-lifecycle.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/039-admin-account-lifecycle.sql>) | 1585 | `6fcc732540bb833dbb4422e7988cf47eda9ececf1ac6ea302507500837e1fda9` |
| [admin-accounts.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts>) | 27831 | `918e01045b64038db5943e6798aa7ada03c94e22a54da43dae53d446f47086e8` |

所有源文件为LF。保护段摘要（原行号，包含换行的原字节，不是最终patch行号）：

- [admin-accounts.test.ts:509-544](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L509-L544>)：`e19c1bcd6632c4a3f68fc55218908d55bc43757fa1377cd9aa6c56af6f30a6d8`
- [admin-accounts.test.ts:547-549](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L547-L549>)：`1844d71d499e4e50fbd82181ad390bbb52612454192b3fac7e88a461ad590335`
- [admin-accounts.test.ts:593-632](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L593-L632>)：`13a58c7bf054d4d9291155f12b1e7b171f630846096521663584d83a665a5948`
- [admin-accounts.test.ts:744-797](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-accounts.test.ts#L744-L797>)：`d90a34266b3da30e23881a9d53c25d4d83c6e03a16b367f1aa58dadf3b60a254`

同结构化证据见 [fixture-correction-review.json](<D:/dev/copypaste/企业agent/analysis/development-220/fixture-correction-review.json>)。报告时间：2026-12-02T13:56:28.844Z。
