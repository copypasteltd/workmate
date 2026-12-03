# 当前推进缺口（226暂停检查点）

已暂停开发；271项客户端和20构建步骤已通过，106项原生回归只完成38项。本列表不把已实现代码当完整验收。

1. **226团队修正整批验证**（P0；代码已提交前检查点，原生验证未完成）：补完106项原生SQL/HTTP回归，重点团队成员/协调者修正、兄弟进度、撤销、实际费用及两阶段结算；当前仅38项完成，团队新增用例未运行到。

2. **NATIVE03-SPECIAL-LINEAGES**（P1；尚未完整实现）：团队startup2、GEO、solution、handoff、schedule、delivery revision、nested workflow及混合治理来源的精确原任务修正；226团队startup1仍须完整原生验证。

3. **NATIVE03-UNRESOLVED-PRIOR**（P1；策略及验收未闭合）：早先失败链已知结算后，同会话独立新任务的准入策略与验收；不得借后任务成功清除旧失败或借用其预算。

4. **NATIVE-PIN**（P0；外部工件不匹配，保持拒绝）：公司固定Codex SHA00c与官方同版本工件f7a不匹配；取得匹配工件后完成真实固定内核E2E、完整工具链与客户端安装/OS矩阵。

5. **LOCAL-RELIABILITY**（P1；代码与可靠性边界仍开放）：同用户主动目录交换TOCTOU；任意断电/存储丢失/恶意回滚；遗弃guard恢复、旧peer混用及任意崩溃自动恢复。已有进程重启证明不替代这些条件。

6. **CUSTOMER-PROFESSIONAL**（P1；专业/客户验收未完成）：原专业业务范围、至少12类真实客户角色签收；排版字形ink bounds、外部Office一致性、Unicode塑形、字体许可、跨机器签收与GlobalFonts隔离。

7. **CLIENT-VISUAL**（P1；视觉与端到端验收未完成）：Admin修正fixture的最终真实截图复采；完整品牌/主题/viewport/OS/读屏/安装包矩阵。原图不能视为最终完整签收。

8. **PRODUCTION-IDP**（P1；外部配置/生产验收未完成）：真实企业IdP/SSO与客户环境、生产部署验收；已授权网络配置保持不改。

9. **FINANCE-UNKNOWN**（P0；外部回执待核对）：3笔历史供应商unknown请求须原始账单/用量/回执对账；不重复发起付费探针，也不能将unknown当零费用。

10. **NFR-DR-SLA**（P1；非功能/运维证据未完成）：固定负载P95/渲染响应/并发SLA；备份恢复与灾备演练、长期运行证据；PortableZIP跨机器签收及历史Presentation422根因核实。

11. **ORIGINAL-ACCEPTANCE**（P1；原完整条件仍保留）：89项mandatory均有有界源码切片，不等于89项完成验收；原102项/32组，REQ084完整字段隐私验收、原混合API/native模板准入及全部原owner/remaining/closecriteria仍有效；061–072为12项未定建议，059可选，REQ095原十二条件有界accepted保留。

原owner与closecriteria以[完整剩余范围](<remaining-work.json>)为准，未在此被替换。
