# 211 · 普通连续本机会话的原任务修正

Backend0.5.18／Desktop0.7.24；新SQL169，不改SQL001–168。

## 真实 caller 与身份

同local_session第二task B不是独立root：create选取上一个已finished execution并给B.parent_id=A。startup_attempt=1是每个task/execution首次启动，不是会话序号。因此本轮保留真实parent，新增严格普通sequential谓词，不以mock parent=null证明资格，也不取消所有parent门。最初独立复核遗漏该create事实的判断已明确撤回，历史与最终限定复核分别保留。

## 有界实现

- 同B及最多64层无环祖先：普通桌面来源、相同tenant/project/owner/role/hash/nativefamily/device/session/workspace/runtime；全部祖先succeeded/finished/active且没有cancel/未知结算，正费用settled／零费用released。特殊工作流/团队/GEO/solution/handoff等及其后代拒绝。
- 祖先task/exe按root→leaf SHARE，再取得各祖先既有实际source锁，之后才锁B。所有修正状态与付费admission/revalidation再验父及source；B自己的原reservation/attempt/累计费用/预算/绝对deadline/一次permit和turn保持。
- SQL169新增control-onlyscope函数，从168guard唯一锚点派生新函数并换trigger，原168函数及SQL133startupturnkey规则保持；scopeguard不倒取祖先锁。普通终止/结账不依赖祖先仍活跃，来源撤销后仍可取消/结算。
- schema169与当前v19测试入口同步；旧168upgrade/discovery测试原字节保留，新版本只调整明确版本期望和入口，固定Codex／音频原断言不放宽。

[本批证据与结果](<../quality/development-round-211/README.md>)、[剩余范围](<../quality/development-round-211/remaining-work.json>)继续区分source、合成协议preflight、真实nativePG和真实固定Codex。controller/preflight不启动任何binary，使用明显无效sentinel及pre-spawn硬授权边界；真实PG使用loopbacksyntheticprovider，绝非公司内核E2E。

[来源/父链上下文](<../quality/development-round-211/evidence/reviews/native-context.md>)与独立审查记录祖先source撤权初稿遗漏及修后读回；A任务active不能替代其动态来源仍可用。全33local需求slice不是33条complete，原102/32/89及REQ095有界接受保持。
