# REQ-020 — 212轮独立补充静态核查

**结论：partial / 0 finding / 0 candidate；未知保留，不宣告 whole REQ accepted。**

本次只读 bounded caller→callee/SQL 与现有断言源码；未运行 DB、tests、FFmpeg、font/render、API、服务、浏览器、网络、虚拟化或 push。仅写本报告及配套 JSON。未改产品、tests、scripts 或 catalog，未干扰 lead 即将独占的 native API。source1100hash 冻结由 caller 给定，本审阅未重算，不把他人 42render / 20build passed 冒认成自己的运行。

## 1. 原文与身份

[01-srs.md:142–142](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L142-L142>) 原文：

> 特效目录：把转场、文字动效、抠像、修复等按独立能力与输入规格开放；每个效果有示例及验收口径。

[current-scope.json:6756–7067](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L6756-L7067>) 仅选 `requirements.find(r => r.id === "REQ-020")`：P1、confirmed_mandatory。Owner 原样保留：**设计/媒体负责人＋客户**。原 bounded/open 与 full_scope/open 均不关闭。

原 close criterion 原样保留：

> 约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。

REQ-102/032/089 原 owner/close criteria 与 REQ-095 bounded acceptance 不在本次重判范围，不改写，沿用 lead 基线。专业抠像/修复须先明确是否超出现有色键/确定性清理；不推定必须新增 AI 服务，不把专业/外部/production open 写成代码 absent。

## 2. 已读有界链

### catalog version and bounded params

[media-effects-model.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-model.ts>) `4-94` → [media-effects-model.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-model.ts>) `184-251` → [media-effects.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects.ts>) `77-124` → [task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts>) `297-344`

10 discriminated effect IDs across transition/text/key/cleanup. Literal 1.0.0, strict objects, source count, bounded durations/sizes/colors/text; definition/catalog hashes; frozenEffect revalidates request and current catalog.

### source authority

[media-effects.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects.ts>) `77-118` → [access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts>) `7-78` → [media-effects-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-tools.ts>) `74-127` → [task-private-asset-scope.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-private-asset-scope.ts>) `8-88` → [media-effects-render.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-render.ts>) `290-334`

Authenticated write-project entry; tenant/project/private-owner/liveness exact-version SQL. Then saved digest, allowed MIME/size and stored bytes length/hash checks. Static helper parameter numbers only. Preflight source ordering checked before admission. SQL/function execution and all RLS internals not independently verified.

### approved budget/review mapping

[media-effects.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/media-effects.tsx>) `177-239,631-705` → [media-effects.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects.ts>) `85-143` → [access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts>) `99-137` → [task-service.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts>) `242-338` → [plans.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts>) `72-90` → [billing.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/billing.ts>) `81-170` → [task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts>) `1919-1924` → [media-effects-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-tools.ts>) `170-197`

UI confirms sources/params/silent output and Agent budget; exact attempt persisted before dispatch. Server replay hashes body including budget/payer; frozen request/catalog/profile stored in input_context, budget and plan passed to task admission and reservation. Approved task exposes catalog plus execute-only effect_render and compares exact digest. Current receipt database protections remain runtime unknown.

### UI demo labels and acceptance mapping

[main.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx>) `890` → [media-effects.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/media-effects.tsx>) `60-72,302-387,551-655` → [media-effects-model.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-model.ts>) `150-181` → [media-effects-demo.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-demo.ts>) `57-77` → [media-effects-render.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/media-effects-render.test.ts>) `105-220` → [media-effects-tools.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/media-effects-tools.test.ts>) `281-440` → [media-effects-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-tools.ts>) `154-168` → [worker.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts>) `974-990`

Web route points to actual component. Example URL is pinned to /effects/1.0.0/, uses original-test-artwork label, Silent MP4/24fps/version and honest chroma/cleanup captions. Existing tests encode temporal/spatial assertions and reviewed mismatch behavior, but read-only asserts are not test pass receipts or signed professional acceptance. Desktop renderer entry slice and bounded search are insufficient to conclude native workflow coverage or absence.

## 3. Proof（8条，actualsnippet / testassert，均仅 read）

### P01 · actualsnippet

[media-effects-model.ts:32–41](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-model.ts#L32-L41>) — 每个 effect_id 的输入独立判别，固定版本和 schema，来源数量与参数对象严格约束。

```tsx
  return z
    .object({
      schema: z.literal(effectsSchema),
      effect_id: z.literal(id),
      version: z.literal(effectsVersion),
      sources: z.array(source).length(count),
      output,
      parameters: z.object(parameters).strict(),
    })
    .strict();
```

### P02 · actualsnippet

[media-effects-model.ts:65–77](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-model.ts#L65-L77>) — 抠像与修复开放的是有界色键和确定性 cleanup，不等同专业 AI 抠像/重建承诺。

```tsx
  base("key.chroma", {
    key_color: color,
    similarity: z.number().min(0.05).max(0.5),
    blend: z.number().min(0).max(0.25),
    background: color,
  }),
  base("cleanup.denoise", { strength: z.number().min(0.5).max(8) }),
  base("cleanup.sharpen", { amount: z.number().min(0.1).max(1.5) }),
  base("cleanup.exposure", {
    brightness: z.number().min(-0.25).max(0.25),
    contrast: z.number().min(0.5).max(1.5),
    gamma: z.number().min(0.5).max(2),
  }),
```

### P03 · actualsnippet

[media-effects-tools.ts:84–96](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-tools.ts#L84-L96>) — 精确版本查询含 tenant/project、存续、私有拥有者和固定 scope 条件；调用参数绑定而非用户 SQL。

```tsx
        `SELECT v.* FROM asset_versions v JOIN assets a ON a.id=v.asset_id
      WHERE v.id=$1 AND a.tenant_id=$2 AND a.project_id=$3 AND a.state='active' AND a.retention_expires_at>clock_timestamp() AND v.erased_at IS NULL
        AND (a.private_owner IS NULL OR (a.private_owner=$4 AND a.private_owner=$5 AND ${taskPrivateAssetScopeSQL(6, 7)}))
        AND task_asset_version_sources_available(v.id) FOR SHARE OF a NOWAIT`,
        [
          ref.asset_version_id,
          t.tenant_id,
          t.project_id,
          t.created_by,
          t.private_owner ?? null,
          t.conversation_id ?? null,
          t.id ?? null,
        ],
```

### P04 · actualsnippet

[media-effects.ts:119–142](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects.ts#L119-L142>) — 任务 admission 将 request/catalog/profile 固定并将同次预算送入 enqueueTask；不是只依赖 UI 标签。

```tsx
            const binding = {
              request,
              request_sha256: effectDigest(request),
              catalog_sha256: effectsCatalog().catalog_sha256,
              renderer_profile,
            };
            const task = await enqueueTask(
              tx,
              db,
              catalog,
              req.principal,
              tenant,
              project,
              {
                title: b.title,
                role_key: role.role_key,
                budget_micros: b.budget_micros,
                mode: "execute",
                prompt:
                  "Run the exact reviewed media effect with effects_catalog followed by effect_render. Do not change any parameters or sources. Deliver the actual MP4, preview, source JSON and ZIP; audio is omitted.\n\n" +
                  canonical(binding),
              },
              key(req),
              { media_effect: binding, billing_account_id: payer },
```

### P05 · actualsnippet

[media-effects-tools.ts:178–186](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-tools.ts#L178-L186>) — 执行时对批准请求重新取 frozenEffect 并比较整个请求 digest，参数/来源变更拒绝。

```tsx
  const input = parseEffect(value),
    digest = effectDigest(input),
    approved = frozenEffect(t);
  if (approved && digest !== effectDigest(approved))
    throw new Problem(
      409,
      "EFFECT_APPROVAL_MISMATCH",
      "Use exactly the customer's reviewed effect parameters and source versions",
    );
```

### P06 · testassert

[media-effects-tools.test.ts:294–307](<D:/dev/copypaste/企业agent/workmate/backend/tests/media-effects-tools.test.ts#L294-L307>) — 已有测试源码断言：相同 key 重试保持任务 ID，修改预算且重用 key 返回409。只读，未执行。

```tsx
  const a = await ok(f.owner, "POST", f.base + "/effects/tasks", f.body, key),
    b = await ok(f.owner, "POST", f.base + "/effects/tasks", f.body, key);
  assert.equal(a.id, b.id);
  assert.equal(
    (
      await call(
        f.owner,
        "POST",
        f.base + "/effects/tasks",
        { ...f.body, budget_micros: 2_000_000 },
        key,
      )
    ).status,
    409,
```

### P07 · actualsnippet

[media-effects.tsx:366–387](<D:/dev/copypaste/企业agent/workmate/web/src/media-effects.tsx#L366-L387>) — 实际 Web 组件声明可播放示例、原創測試圖形标签、24fps/静音和效果版本；不冒认浏览器或示例媒体成功。

```tsx
                  <video
                    key={definition.id}
                    controls
                    playsInline
                    preload="metadata"
                    poster={sample(definition.id, "png")}
                    src={sample(definition.id, "mp4")}
                    aria-label={name(definition) + t("示例", " example")}
                  />
                  <p>
                    {t(
                      "示例使用原創測試圖形。你的成果將由下方選定的素材製作。",
                      "This example uses original test artwork. Your result will use the materials selected below.",
                    )}
                  </p>
                  <div className="effect-spec">
                    <span>
                      <Film size={16} />
                      24 fps
                    </span>
                    <span>{t("無音訊 MP4", "Silent MP4")}</span>
                    <span>v{definition.version}</span>
```

### P08 · testassert

[media-effects-tools.test.ts:389–397](<D:/dev/copypaste/企业agent/workmate/backend/tests/media-effects-tools.test.ts#L389-L397>) — 已有测试源码断言更改 transition_seconds 后执行拒绝 EFFECT_APPROVAL_MISMATCH。只读，未执行。

```tsx
    await assert.rejects(
      tool(ctx, "effect_render").run(
        {
          request: { ...f.request, parameters: { transition_seconds: "0.5" } },
        },
        randomUUID(),
      ),
      (e: any) => e.code === "EFFECT_APPROVAL_MISMATCH",
    );
```

## 4. 未闭合 / 未核验

- **U1 runtime and actual example delivery**：No browser or network, media playback, DB execution, test, font loading, render or capability invocation performed. Actual example media existence/content/availability and full effect matrix not validated here.
- **U2 professional/input/environment acceptance**：Original owner and full-scope close criteria remain open. Professional keying/repair beyond existing chroma-key/deterministic cleanup must first be agreed; no missing AI service inferred.
- **U3 review-to-acceptance mapping**：Read request/catalog/profile freezing and existing machine-test assertions, not an independent signed full-catalog customer/professional acceptance record. No whole-REQ accepted verdict.
- **U4 bounded chain coverage**：Not an exhaustive security audit. DB RLS/content-source functions, budget settlement internals, native/Desktop behavior and every source-lifecycle branch are not fully proved by these slices.

## 5. 收口

未形成可提交独立反证的新候选（0），因此不存在需要 lead 反证后再确认的 finding；此 0 不是全部路径无缺陷保证。已通知 lead 有界 partial 状态；不得将本报告累计源码切片、既有断言或 lead 运行记录合并为 REQ-020 全量验收。唯一输出为本报告及 [supplemental-REQ-020.json](<D:/dev/copypaste/企业agent/analysis/development-212/supplemental-REQ-020.json>)。
