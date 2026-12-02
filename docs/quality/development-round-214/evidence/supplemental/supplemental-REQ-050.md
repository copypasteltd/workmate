# REQ-050 supplemental bounded static review — FINAL

**结论：partial；确认新增 finding 0；不是 whole-pass，不关闭原验收。** 本次只核查一条 Desktop 本机推理凭证链，未运行任何测试/构建、DB/API/runtime/browser/network、Docker/WSL；未读 vault/实际 token，未 hash 全树。

## 权威和不可变基线

- [01-srs.md:172](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L172>)：凭证与数据边界：供应商主密钥不下发，平台 OAuth 保存在服务端密钥域；本地文件与云推理数据流向有可理解说明。
- [03-client-execution-amendment.md:54–75](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L54-L75>)：Desktop Agent/文件/命令在客户电脑；模型 API 仍经公司；完整本机权限不授予平台企业资料/账单权限。
- [additional-authority-bindings.json:5–397](<D:/dev/copypaste/企业agent/analysis/development-214/additional-authority-bindings.json#L5-L397>)完整 REQ-050 row（包括 owner/current.remaining/current.close_criteria/acceptance/历史更新）原样结构保存在同名 [supplemental-REQ-050.json](<D:/dev/copypaste/企业agent/analysis/development-214/supplemental-REQ-050.json>) 的 source_authority.row。源文件未改。
- 原102/32/89、未定061–072、optional059、REQ095原十二条件accepted均不重分类/不重算；original_bounded=open、full_scope=open保持。

## 最强实际 caller → callee → enforcement 链

1. **发行/返回**：[desktop-executions.ts:915–945](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L915-L945>)为任务发行 token()+TTL，seal(MASTER_KEY,secret)/hash/expiry存储；[desktop-executions.ts:601–631](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L601-L631>)返回固定公司推理路径与该scope凭证，非供应商API key。
2. **真实Desktop调用端**：[local-agent.ts:1702–1756](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1702-L1756>)验证runtime与固定路径、从journal去掉credential，profile.baseURL=companyOrigin+inference_path；[local-agent.ts:1925–1934](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1925-L1934>)调用startup.start并重新authorize。**进口startup adapter本体未读，因此receipt→runtime.start的精确转换保留cut-edge，不伪造端到端完备性。**
3. **本机enforcement**：[local-codex.ts:260–264](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L260-L264>)拒绝非同公司origin、非HTTPS（仅loopback可HTTP）等；[local-codex.ts:399–443](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L399-L443>)config仅写env_key，token进Codex child env，408与435双重排除普通shell继承token/proxy；spawn前再次authorize、检查撤销及过期。
4. **已读闭合服务端链**：[desktop-executions.ts:1313–1415](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1313-L1415>)精确Bearer→凭证hash→锁行重查当前hash→authorize→startScopedInferenceGateway(authorize:inferenceAuthority)；[desktop-executions.ts:1435–1452](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1435-L1452>)仅转到该scope loopback gateway。[internal-ai-gateway.ts:688–726](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L688-L726>)另行随机scope secret/TTL/operation限制；[internal-ai-gateway.ts:490–564](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L490-L564>)provider key只作服务端Authorization，authorize(info)/permit.dispatch先于upstream调用。
5. **范围/撤权门**：[desktop-executions.ts:333–392](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L333-L392>)当前desktop family/session、过期、取消、运行状态、content/lease与预算；[desktop-executions.ts:397–467](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L397-L467>)再次锁行并校验task/tenant/project/actor/attempt/fence/capability/model。底层permit与授权helper未读，不推定完整在途矩阵。

## 合法seq、负向/撤回seq与反证

- 合法seq：本人获本机授权→启动本人平台任务→取得该task临时scope token→本机Codex用公司provider推理→平台当前task/会话/预算门通过→服务端才使用上游API key。
- 负向seq：保留旧scope token后撤销desktop登录family/session，或取消任务/令牌到期→当前session查询333–340、state/lease/expiry374–383及hash重查1360拒绝；改模型/范围/fence→433–442拒绝。这是静态分支，不是运行验证。
- 本机撤回：[local-agent.ts:2738–2779](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2738-L2779>)设置revoked并abort、调用runtime.revoke；[local-codex.ts:1037–1086](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L1037-L1086>)关闭/中断、停止owned child、清空内存凭证。退出UI到invalidate的上游caller未查完。
- 最强candidate“本机env有token即主key下发/无限平台权限”**不成立为当前finding**：随机task token发行不同于[model-connections.ts:96–114](<D:/dev/copypaste/企业agent/workmate/backend/src/model-connections.ts#L96-L114>)API key seal和[model-connections.ts:196–216](<D:/dev/copypaste/企业agent/workmate/backend/src/model-connections.ts#L196-L216>)服务端unseal；普通shell有排除，平台有当前任务范围校验。本机客户完整OS权限可查看自己进程不等同平台admin/供应商主key权限。
- 未确认缺门：选定链观察到门，不能仅推函数名声称完整。seal/token/permit及startup helper未读；不做crypto/global安全断言。已向lead发送具体合法seq、exactline和反证，无独立refutation-agent结论。

## 保留unknown / 不扩称

- **OAuth服务端加密/脱敏：unknown。** model-connections是模型API key，不是OAuth证据；八文件预算不再展开OAuth。
- 真实公司域名配置来源、所有可选upstream/地区、Extension上传链、UI数据流向说明、所有撤权/离线/在途/角色字段矩阵均未验；不能用CLIENT01规范替代UI实证。
- 对所读路径的供应商主key分离、scope和撤回有静态支持；0 finding不代表REQ-050整体implemented/验收闭合。原remaining和close_criteria全部保留。

## 有界账本

8个source/spec审查目标：SRS、CLIENT01、desktop local-codex/local-agent/main、backend desktop-executions/internal-ai-gateway/model-connections；main只作定向grep，另有authority JSON（非actual源码/规格）。backend *desktop*.ts发现搜索返回了其他候选行，未继续打开/作为结论依据。预算按上述8目标计；不把发现搜索当全树覆盖。已到限额，停在partial/unknown。

初始工具limit参数被拒、authority全JSON重组因输出截断失败，随后精确5–397 row成功解析；glob超时及一次regex错误后转直接已知路径/合法pattern；所有失败/0match不当absence。只新建本报告与配套JSON，不改产品/tests/旧证据。
