# 209 · 記憶幂等範圍、目錄根身分與終態回執 / Scoped repairs

**Backend0.5.16、Desktop0.7.22，schema仍168。目標 active，objective_complete=false，full_acceptance=false。** 本頁不宣稱全部開發缺口已解決。全部102／32身份、89mandatory／12未確認建議／1optional及REQ095原有界接受，沿[208剩餘範圍](<../development-round-208/remaining-work.json>)與[206當前台帳](<../development-round-206/verified-audio/current-scope.md>)保留。

## 1. 本批實作

| ID | 改動 | 不擴大的界線 |
|---|---|---|
| M208-MEM-01 | 原幂等namespace/key/body不變；project-scoped cached錯URL409；sameproject原v1快照重送；同tx查當前scope/identity/source/expiry/moderation | revoked墓碑不遷移、不fallback重建；tenant/personal null全局scope保持；原撤權越權主張已被manage前置反證，不包裝成已證安全漏洞 |
| M209-MEM-LOCK | B/C父物件先SHARE，再M SHARE，取得鎖後獨立statement讀accepted/current versions | 不新增request_replays行鎖、不反轉刪除鎖序；權限、RLS與原input前置優先級不放寬 |
| O1-TERMINAL | 合法closed revision1–4只讀；已知checkpoint不倒退/復活；closed不能bind/start/admit，已結束卡僅核對 | waiting/preparing/admitted仍嚴格1/2/3，原task/ref/grant/budget/deadline證明不刪 |
| M209-FILE-ROOT01 | grant時capture canonical/dev/ino；precache與postIO/postsave核根身分；root被junction或普通新目錄替換拒絕 | 不擴LocalAgent full-access；loaded legacy無pin不補授權，新同步issuance兼容 |
| ROOT-SAVEFAULT | 晚期未知寫先同步Map fence，再存unknown；保存失敗阻新write，同ID不回舊success/不重IO，unknown不被prune | 僅同LocalFiles實例保證；跨實例/重啟且全部持久化失敗仍非durability證明 |

## 2. 實際驗證

- 六端類型與源碼構建 **20步驟通過**；根保存故障補修後另做Desktop完整type/build/test最終receipt。
- 完整Desktop現行57文件 **467/467、0fail/skip/cancel**，含舊Native Host／removal真本機夾具，新根FS14（含2保存故障）及terminal/UI23。
- 記憶嚴格回應domain **4/4**；真實nativePG／Fastify inject三完整文件 **20/20**（memory10＋retained repair9＋schema1），精確stop／3fixture回收confirmed，fsync/full_page_writes/synchronous_commit全on。
- 不重複限定通過數 **491＝467＋4＋20**。rootfocused46、修前desktop465與較早focused44不另外累加。

[精確計數](<evidence/summary.json>) · [原字節manifest](<evidence/manifest.json>) · [當前組件源碼身份](<component-sources.json>)。

## 3. 保留反證與修前快照

獨立review找出初稿conversation鎖環（S(M)→S(C)對DELETE U(C)→U(M)）與治理版本覆蓋後仍可回v1的缺口，已按父→子與moderation guard修正；原review／修後讀回均保留。終審再找出unknown保存失敗可回退舊success，已補同步process fence/latch及2真FS＋保存函數故障注入測試。修前通過receipt只說明其具名範圍，不能移作新故障用例通過。沒有刪舊測試、放寬RLS、把unknown當未執行或把原模型錯誤變成功。

## 4. 未閉合

[剩餘工程／驗證清單](<remaining-work.json>)明示強主動同用戶swap/restore TOCTOU、跨實例／重啟且全持久化失敗、非首次本機／團隊流程續接、固定Codex資格、本輪實圖和全部mandatory收斂。209新增4條source slices只覆蓋局部：REQ033／037／019／048；不等於4條完整驗收，更非89條皆通過。

Browser bridge上輪已證major2.0/CLI1.9不兼容，本輪沒有偽造209截圖或借其他後端繞控制限制；終態UI是類型／SSR回歸，不冒充畫面簽收。沒有啟動產品生產服務、改伺服器網絡或發布安裝包。

English:491 unique scoped checks pass. Memory replay remains under the original legacy identity and tombstones, with current source and scope validation. Selected-root identities and terminal review are corrected without granting execution rights. The same-instance write-fault fence is not arbitrary crash durability. All remaining original requirements and external/professional/production close criteria remain open; this is verified source delivery, not global completion.
