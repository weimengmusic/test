# WeiMeng Starlight GT 5000 (v4)

- **拍照功能已徹底移除**：不包含快門、相簿、預覽彈窗或相關權限提示，將 UI 與算力集中於真人賽車儀表與駕駛手感。
- **真人賽車級儀表板與座艙回饋**：支援弧形/數位轉速表、10 顆換檔燈（Shift Lights）、G 力向量盤、煞車燈與 KERBS 路肩回饋、多視角切換（追尾 / 低角度帥尾 / 座艙）。
- **三段式帥尾衝刺（Tail Boost）**：`IGNITE`（點火＋震動）→ `SURGE`（速度線收斂＋雙出尾焰＋增壓）→ `TAIL_EXIT`（回火放砲 Pop & Bang＋車尾微擺尾）。
- **模組化架構（v4 擴充）**：
  - `index.html`：無拍照 UI 的座艙畫布、遙測面板與觸控控制器
  - `styles/main.css`：高對比轉播 HUD、換檔燈、G 力圓盤、省電模式與行動端防縮放樣式
  - `src/config.js`：物理常數、檔位齒比、三段式衝刺參數、賽道曲線與遙測閾值
  - `src/audio.js`：Web Audio 引擎合成、渦輪嘶鳴、KERBS 顆粒摩擦與回火放砲（Pop & Bang）
  - `src/textures.js`：程式化柏油、紅白路肩、碳纖維與速度線紋理產生器
  - `src/characters.js`：雙子車手/吉祥物座艙與維修區狀態表現
  - `src/vehicle.js`：甩尾 Yaw Lag、抓地彈射、Near Miss 判定、碰撞與三段式衝刺狀態機
  - `src/telemetry-catalog.js`：完整遙測賽段目錄、彎道提示、最佳圈速與事件紀錄器
  - `src/main.js`：主迴圈、偽 3D 投影、小地圖、省電降級與本地最佳成績儲存
