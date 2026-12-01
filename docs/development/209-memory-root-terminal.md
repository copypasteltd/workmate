# 209 · 記憶回放、目錄根身分與終態契約

Backend0.5.16／Desktop0.7.22；schema保持168。

- 記憶建立不切幂等namespace，舊actor/tenant/key/body與revoked墓碑保全。合法sameproject回原接受v1，錯project409不建P2；同tx從cp_app RLS下核對目前memory identity、expiry、moderation與accepted/current content，B/C父先鎖，再M SHARE，再freshstatement版本讀取。
- closed1..4為terminal-only安全回執，savedcheckpoint不可倒退／復活，waiting/preparing/admitted1/2/3原權限不變；已結束卡只核對。
- 私密目錄grant固定canonical+bigintdev/ino，命令前含cache和IO後核根，舊loaded無pin重選，新syncissuance兼容。晚期write unknown不回success，保存失敗先同步Map封ID並鎖新write，原unknown不裁剪；全保存故障跨實例重啟和強同用戶TOCTOU不冒耐久／完整防禦。

[本批報告](<../quality/development-round-209/README.md>)、[精確491項限定計數](<../quality/development-round-209/evidence/summary.json>)和[原字節清單](<../quality/development-round-209/evidence/manifest.json>)保存467Desktop+4domain+20nativePG，六端build20steps。修前465與focused不重複累加；修前獨立finding、修後readback及faultinject14真FS用例證據分列。

總目標仍active，[未閉合範圍](<../quality/development-round-209/remaining-work.json>)保留全部102/32身份與原89mandatory剩餘收斂、原生延伸場景、固定Codex原件與E2E、視覺資格及外部專業生產closecriteria。當批4source slices不是4完整驗收；不清TODO或放寬權限來宣稱全部解決。未部署生產、未改伺服器網絡、未發安裝包；本輪沒有編造209畫面。
