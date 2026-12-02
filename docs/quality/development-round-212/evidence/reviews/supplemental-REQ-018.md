# 212 Supplemental — REQ-018

## 结论

**partial / 0candidate / unknown，finding=0；不宣布整条REQ accepted。** 本次只读独立单REQ，8分钟以内收口；未执行DB、tests、FFmpeg、font、render、API、services、browser、网络、虚拟化或push。没有修改产品、测试、脚本或catalog。

## 权威原文与身份

[01-srs.md:140](<../../workmate/main/docs/requirements/01-srs.md#L140>)：视频基础生产：脚本、分镜和模板工程分别保存，输出可播放成片，含字幕、品牌元素及约定音轨。

身份只从 [current-scope.json:6153–6464](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L6153-L6464>) 的 `requirements.find(r => r.id === "REQ-018")` 提取：`confirmed_mandatory` / `existing_requirement` / mandatory=true / optional=false；group 10。Owner 原样：**设计/媒体负责人＋客户**。原 original_bounded=open，full_scope=open，closed_this_round=false。

原 close criteria 原样保留：
> 约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。

原 remaining 原样保留：
> 字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。
> 模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。
> ‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。

**102 / 32 / 89 口径不变；REQ-095 原十二条件 bounded acceptance 不改写、不降级、不重跑。** source1100hash冻结是caller提供前提，本人未做全目录hash认证；lead实跑42render不归于本审阅者，也不借其替代全专业验收。

## 实际 caller → callee / SQL 链（只读）

1. [video-projects.tsx:846–893](<../../workmate/web/src/video-projects.tsx#L846-L893>) 使用expected_version入队并显示版本；HTTP create/edit/queue 的parse、身份及事务入口见 [video-projects.ts:810–905](<../../workmate/backend/src/video-projects.ts#L810-L905>)。
2. create/edit→insertVersion→fixedSources/source→参数化版本/来源SQL，P1；edit旧版本检测见 [video-projects.ts:397–440](<../../workmate/backend/src/video-projects.ts#L397-L440>)。P2显示数据库层的历史保护声明。
3. [worker.ts:295–307](<../../workmate/backend/src/worker.ts#L295-L307>) 默认调用advanceVideoProjects；P3按render.version而非当前项目版本取输入；verifyInput核对definition/sources/profile hash，发布前再验（P5）。
4. [video-render.ts:218–240](<../../workmate/backend/src/video-render.ts#L218-L240>) 实画品牌颜色、label及可选固定logo；[video-render.ts:287–300](<../../workmate/backend/src/video-render.ts#L287-L300>) 与 [video-render.ts:342–360](<../../workmate/backend/src/video-render.ts#L342-L360>) 在普通帧和转场帧画字幕；[video-render.ts:583–673](<../../workmate/backend/src/video-render.ts#L583-L673>) 以固定WAV/MP3版本、区间/gain及rights声明编码约定音轨。P4检查成片且全量解码。未调用这些函数。
5. renderer返回manifest/script/storyboard/subtitles，P5将MP4、工程、脚本、分镜、VTT及probe分存并绑定succeeded；saveAsset callee见 [storage.ts:310–317](<../../workmate/backend/src/storage.ts#L310-L317>) 与 [storage.ts:431–454](<../../workmate/backend/src/storage.ts#L431-L454>)。P6是六件全部可用才available的交付回执；桌面UI门控见 [local-video.tsx:70–85](<../../workmate/desktop/renderer/src/local-video.tsx#L70-L85>)。
6. P7仅是已存在450frames断言，P8仅是旧版本冻结断言；测试没有运行。[video-projects.test.ts:380–427](<../../workmate/backend/tests/video-projects.test.ts#L380-L427>)另有六件下载/90frames断言，本轮同样只读。

## Proof（恰8条实际snippet/testassert；全部未执行）

### P1 — save→insertVersion：定义、来源版本/摘要及 renderer profile 一起冻结后插入独立版本和来源记录。

[video-projects.ts:191–217](<../../workmate/backend/src/video-projects.ts#L191-L217>)

```ts
    inputHash = hash(
      canonical({
        definition,
        sources: [...sources].sort((a, b) =>
          (a.asset_id + ":" + a.version).localeCompare(
            b.asset_id + ":" + b.version,
          ),
        ),
        renderer_profile: profile,
      }),
    );
  await tx.query(
    "INSERT INTO video_project_versions(video_id,tenant_id,project_id,version,definition,input_hash,renderer_profile,actor_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
    [
      p.id,
      p.tenant_id,
      p.project_id,
      p.version,
      definition,
      inputHash,
      profile,
      actor,
    ],
  );
  for (const s of sources)
    await tx.query(
      "INSERT INTO video_project_sources(video_id,version,tenant_id,project_id,asset_id,asset_version,sha256,mime_type,bytes) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
```

### P2 — SQL guard：版本/来源不可改写，完成 render 记录不可变；此为源码声明，不是本轮数据库执行证明。

[070-template-video-projects.sql:40–64](<../../workmate/backend/migrations/070-template-video-projects.sql#L40-L64>)

```sql
CREATE FUNCTION guard_video_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='video_project_versions' THEN
  IF current_user='cp_control' AND current_setting('app.erasing_content',true)='true'
   AND EXISTS(SELECT 1 FROM creative_projects WHERE id=OLD.video_id AND content_state='deleted')
   AND TG_OP='UPDATE' AND NEW.definition='{}'::jsonb AND (to_jsonb(NEW)-'definition')=(to_jsonb(OLD)-'definition') THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'Video project versions are immutable' USING ERRCODE='23514';
 ELSIF TG_TABLE_NAME='video_project_sources' THEN
  RAISE EXCEPTION 'Fixed video source references are immutable' USING ERRCODE='23514';
 END IF;
 IF current_user='cp_control' AND current_setting('app.erasing_content',true)='true'
  AND EXISTS(SELECT 1 FROM creative_projects WHERE id=OLD.video_id AND content_state='deleted')
  AND TG_OP='UPDATE' AND NEW.probe='{}'::jsonb AND (to_jsonb(NEW)-'probe')=(to_jsonb(OLD)-'probe') THEN RETURN NEW; END IF;
 IF TG_OP='DELETE' OR OLD.state NOT IN('queued','rendering') THEN RAISE EXCEPTION 'Finished video renders are immutable' USING ERRCODE='23514'; END IF;
 IF NEW.revision<>OLD.revision+1 OR (OLD.state='queued' AND NEW.state NOT IN('rendering','failed','cancelled'))
   OR (OLD.state='rendering' AND NEW.state NOT IN('succeeded','failed','cancelled')) THEN RAISE EXCEPTION 'Invalid video state transition' USING ERRCODE='23514'; END IF;
 IF (to_jsonb(NEW)-ARRAY['revision','state','lease_token','lease_until','error_code','mp4_asset_id','project_asset_id','script_asset_id','storyboard_asset_id','subtitles_asset_id','probe_asset_id','probe','elapsed_ms','output_bytes','started_at','finished_at']) IS DISTINCT FROM
    (to_jsonb(OLD)-ARRAY['revision','state','lease_token','lease_until','error_code','mp4_asset_id','project_asset_id','script_asset_id','storyboard_asset_id','subtitles_asset_id','probe_asset_id','probe','elapsed_ms','output_bytes','started_at','finished_at'])
  OR (OLD.state='rendering' AND (NEW.lease_token,NEW.lease_until,NEW.started_at) IS DISTINCT FROM (OLD.lease_token,OLD.lease_until,OLD.started_at)) THEN
  RAISE EXCEPTION 'Video render identity is immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER video_version_history BEFORE UPDATE OR DELETE ON video_project_versions FOR EACH ROW EXECUTE FUNCTION guard_video_history();
CREATE TRIGGER video_source_history BEFORE UPDATE OR DELETE ON video_project_sources FOR EACH ROW EXECUTE FUNCTION guard_video_history();
CREATE TRIGGER video_render_history BEFORE UPDATE OR DELETE ON video_renders FOR EACH ROW EXECUTE FUNCTION guard_video_history();
```

### P3 — worker claim 按 render.version 读取固定输入，重新验证当前 actor 与输入。

[video-projects.ts:1153–1166](<../../workmate/backend/src/video-projects.ts#L1153-L1166>)

```ts
      if (!r) return null;
      const input = await inputRow(tx, r.video_id, r.version),
        row = {
          ...input,
          ...r,
          definition: input.definition,
          renderer_profile: input.renderer_profile,
        };
      await tx.query("SAVEPOINT video_claim_validation");
      try {
        if (originError) throw originError;
        await parent(tx, row.tenant_id, row.project_id, row.video_id, db);
        await currentActor(tx, row);
        await verifyInput(tx, row);
```

### P4 — 生产 renderer 检查冻结帧数/帧率/画幅/音轨并用 -xerror 全量解码，而非仅 metadata。

[video-render.ts:715–752](<../../workmate/backend/src/video-render.ts#L715-L752>)

```ts
    if (
      v?.codec_name !== "h264" ||
      v.pix_fmt !== "yuv420p" ||
      v.width !== definition.width ||
      v.height !== definition.height ||
      v.r_frame_rate !== fps ||
      Number(v.nb_read_frames) !== definition.duration_frames ||
      Math.abs(Number(v.duration) - duration) >
        1 / Number(definition.frame_rate.numerator) ||
      Math.abs(Number(info.format?.duration) - duration) > 0.1 ||
      !!a !== !!definition.audio ||
      (a && (a.codec_name !== "aac" || a.sample_rate !== "48000"))
    )
      throw new Problem(
        422,
        "VIDEO_PROBE_MISMATCH",
        "The encoded file does not match the frozen timeline",
      );
    // Probe metadata alone is insufficient: decode every frame and audio packet.
    await processFile(
      ffmpeg(),
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-nostdin",
        "-xerror",
        "-threads",
        "2",
        "-i",
        out,
        "-f",
        "null",
        "-",
      ],
      signal,
      60000,
    );
```

### P5 — 发布前复验输入；六类真实结果分别经 saveAsset 持久化，随后 UPDATE succeeded 绑定六个 ID。

[video-projects.ts:1310–1356](<../../workmate/backend/src/video-projects.ts#L1310-L1356>)

```ts
        await verifyInput(tx, claim);
        const outputs: [string, string, Buffer][] = [
          ["mp4", "video/mp4", result.bytes],
          [
            "project.json",
            "application/json",
            Buffer.from(canonical(result.manifest)),
          ],
          ["script.md", "text/markdown", Buffer.from(result.script)],
          [
            "storyboard.json",
            "application/json",
            Buffer.from(canonical(result.storyboard)),
          ],
          ["subtitles.vtt", "text/vtt", Buffer.from(result.subtitles)],
          [
            "probe.json",
            "application/json",
            Buffer.from(canonical(result.probe)),
          ],
        ];
        const ids = [];
        for (const [extension, mime, bytes] of outputs) {
          const a = await saveAsset(tx, storage, {
            tenant: claim.tenant_id,
            project: claim.project_id,
            user: claim.actor_id,
            name: `video-${claim.video_id}-v${claim.version}-${claim.id}.${extension}`,
            kind: "video_project_output",
            mime,
            bytes,
            metadata: {
              video_project: claim.video_id,
              video_version: claim.version,
              render_id: claim.id,
              input_hash: claim.input_hash,
              ai_cost_micros: "0",
              cost_source: "local_composition_no_ai",
              ...(claim.origin_task_id
                ? { task_id: claim.origin_task_id }
                : {}),
            },
          });
          ids.push(a.id);
        }
        await tx.query(
          "UPDATE video_renders SET state='succeeded',revision=revision+1,mp4_asset_id=$2,project_asset_id=$3,script_asset_id=$4,storyboard_asset_id=$5,subtitles_asset_id=$6,probe_asset_id=$7,probe=$8,elapsed_ms=$9,output_bytes=$10,finished_at=clock_timestamp() WHERE id=$1",
```

### P6 — 交付回执必须有六个当前有效、未过期、源可用的 assets；否则 delivery_state unavailable。

[video-projects.ts:540–587](<../../workmate/backend/src/video-projects.ts#L540-L587>)

```ts
    const rows = (
      await tx.query(
        `SELECT a.id,a.name,v.id AS version_id,v.version,v.mime_type,v.bytes::text,v.sha256
       FROM assets a JOIN asset_versions v ON v.asset_id=a.id AND v.version=1
       WHERE a.id=ANY($1::uuid[]) AND a.project_id=$2 AND a.state='active' AND a.retention_expires_at>clock_timestamp()
       AND v.erased_at IS NULL AND task_asset_version_sources_available(v.id)`,
        [ids, project],
      )
    ).rows;
    if (rows.length === 6)
      assets = ids.map((id) => {
        const a = rows.find((a) => a.id === id)!;
        return {
          id: a.id,
          name: a.name,
          version: {
            id: a.version_id,
            version: a.version,
            mime_type: a.mime_type,
            bytes: a.bytes,
            sha256: a.sha256,
          },
        };
      });
  }
  const pending = ["queued", "rendering"].includes(r.state);
  return videoStatus.parse({
    project: { id: p.id, name: p.name, version: p.version },
    render: {
      id: r.id,
      version: r.version,
      revision: r.revision,
      state: r.state,
      error_code: r.error_code,
      probe: r.probe,
    },
    delivery_state: pending
      ? r.state
      : r.state === "succeeded"
        ? assets.length === 6
          ? "available"
          : "unavailable"
        : r.state,
    requires_render_completion: pending,
    retry_after_ms: pending ? 1000 : 0,
    ai_cost_micros: "0",
    cost_source: "local_composition_no_ai",
    assets,
```

### P7 — 仅阅读现有 TC018 断言：450frames/15s/full decode/AAC/3 cues/非静音/固定来源；本轮未执行。

[video-render.test.ts:174–188](<../../workmate/backend/tests/video-render.test.ts#L174-L188>)

```ts
  assert.equal(result.probe.duration_frames, 450);
  assert.equal(result.probe.duration_seconds, 15);
  assert.equal(result.probe.fully_decoded, true);
  assert.equal(result.probe.audio_codec, "aac");
  assert.equal(result.probe.audio?.generated, false);
  assert.equal(result.probe.subtitles.cues, 3);
  assert.equal(result.probe.audio?.silent, false);
  assert.equal(result.probe.audio?.measured_after_encode, true);
  assert.ok(result.probe.audio?.mean_volume_db > -50);
  assert.equal(result.manifest.sources[0].sha256, audio.sha256);
  assert.equal(result.manifest.definition.audio?.source.version, 1);
  assert.ok(result.bytes.length > 10000);
  assert.notEqual(hash(result.firstFrame), hash(result.lastFrame));
  assert.ok(result.script.includes("Narration text is not synthesized audio"));
  assert.deepEqual(await readdir(path.join(directory, "video-render")), []);
```

### P8 — 仅阅读现有旧版本冻结断言：当前 v2，in-flight render v1，导出工程仍旧 headline；本轮未执行。

[video-projects.test.ts:458–470](<../../workmate/backend/tests/video-projects.test.ts#L458-L470>)

```ts
  assert.equal((await pending)?.state, "succeeded");
  const d = await detail(f, id);
  assert.equal(d.version, 2);
  assert.equal(d.renders[0].version, 1);
  assert.equal(d.renders[0].id, q.id);
  const source = ok(
    await call(
      f.owner,
      "GET",
      `${f.base}/assets/${d.renders[0].project_asset_id}/download`,
    ),
  );
  assert.equal(source.definition.storyboard[0].headline, "創意開始");
```

## 未闭合与范围限制

- 本轮没有重新生成、解码、播放或下载任何媒体；450帧测试内容不等于本轮执行结果。
- 跨承诺环境恢复/真实重渲染、全约定字幕/音轨/画幅/帧率输入矩阵及专业视觉/听觉质量未验收；保留原owner及close criteria。
- 未完整遍历SQL迁移、RLS、asset下载全调用链或做竞态执行；不输出全安全通过。
- 未查看外部正式账户、production验收或专业签收；不据此推断代码absent。

没有合法候选可送独立反证；已向lead通知0candidate。没有从专业、外部或生产open推导absent；不作whole-REQ accepted或全安全通过结论。所有既有owner、close criteria、原验收状态和范围保持原样。本补充只证明读到的有界链和断言内容。
