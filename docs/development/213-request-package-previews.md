# 213 · 请求内预览复用与明确期限

同一次可编辑工程导出原先在归档前、归档后各执行一次完整editable renderer。213只复用本次请求首次生成的PNG；第二次仍执行当前成员和项目权限、active/retention/version查询、真实源字节长度与SHA、图表值、品牌/Logo/字体许可、固定VF与两种静态字重/profile核验，再比较完整manifest，才允许送出归档。不存在跨请求授权缓存。

复用器绑定actor/tenant/project/creative/version，依赖身份包含clean input、data mode、实际资源与font/license摘要、chart/image值和brand要求。私有Buffer copy-in/copy-out；生成中、清理后和消费后拒绝重新取值，clear与异步返回不使旧值复活。默认调用者不复用，仅GET工厂在同一请求传递两次。字体和版权bytes与当前profile声明逐项一致，完整来源读取不能被fingerprint命中替代。

180000ms预算保持。每个昂贵阶段前后合作检查，Date.now补偿同步原生工作阻塞timer时的截止；明确本次deadline→504 CREATIVE_PACKAGE_TIMEOUT，断连→499 CREATIVE_PACKAGE_INTERRUPTED，不按DOMException名字猜来源，不宣称抢占同步native代码。实际Node24.21独立probe发现未观察AbortSignal.any在连续取消时可能按source顺序取原因；现用addAbortListener显式记录首因，退出释放监听器，原first-deadline/first-disconnect断言不放宽。

ZIP reader由应用自持原生FileHandle，记录目录read与其callback链、成员流和在途open；取消先保留首因，再join底层IO和真实handle.close后交还目录。非法open也由外层finally关闭句柄；清理失败用单独503 CREATIVE_PACKAGE_CLEANUP_INCOMPLETE保留直接primary并保留临时目录，不冒称已关闭。原entry policy、schema、checksum、路径、角色、字体、图表及字节检查保留。

原ZIP/restore测试完整字节保留。新隔离副本只将已有synthetic model case的template admission替换为公共agents route，并精确验证selected-role/tool/Skill/hash/version/installation/runtime/capability集合，其他断言由机器inverse恢复原字节。它不构成真实Codex或原template-ready资格。固定公司内核摘要不改。

原102项、32组、89mandatory、061–072未定建议、059optional与REQ095十二条件有界接受不变。本轮8份独立源码核查把local slice覆盖增加至49，REQ034仍spec-only，39条mandatory仍无local source slice；这不是49条完整验收。侧栏按站点授权和NativeHost会话/设备定义维持INCONCLUSIVE，无新增确认安全漏洞；原专业、外部、跨机器与生产验收不闭合。

最终运行结果和失败历史见[213证据](<../quality/development-round-213/README.md>)；首次类型Buffer泛型、取消首因失败和渲染能力探测失败均保留，首次原生整批超时、Presentation重送422及unknown回收保留；该422在同原ZIP离线CRC/manifest校验、产品reader三次、单项与最终34case中未复现，不能倒填根因。最终53生命周期＋34完整业务／ZIP＋42原生渲染＝129限定case与六端20步骤通过，仍非完整产品验收。
