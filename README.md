# AI Sandbox 安全沙盒系統

這是一個專為安全隔離程式碼執行而設計的 AI Sandbox 系統。本專案結合前端動態監控儀表板、FastAPI 後端 API 服務，以及 Docker 容器技術，建立輕量級且安全的程式碼執行環境，可有效降低惡意程式碼對宿主機造成的風險與資源耗盡問題。

---

## 📂 專案目錄結構

```text
├── index.html            # 前端主要 UI 介面 (HTML5)
├── styles.css            # 前端樣式表 (CSS3)
├── app.js                # 前端互動邏輯與 API 請求
├── main.py               # FastAPI 後端主程式與 API 路由
├── log_analyzer.py       # 容器監控與安全日誌分析模組
├── run.sh                # 一鍵啟動腳本
├── requirements.txt      # Python 套件依賴清單
├── security_tests/       # 安全測試腳本
└── README.md             # 專案說明文件
```

---

## ✨ 系統核心功能

### 1. 前端程式碼編輯器與 Web 終端

- 支援 Python、JavaScript、C 語言範例切換
- 動態行號顯示
- Web 終端模擬器
- 即時顯示：
  - 任務提交狀態
  - 標準輸出（stdout）
  - 標準錯誤（stderr）
  - 安全攔截訊息

---

### 2. 後端安全隔離執行引擎（FastAPI + Docker）

#### 容器化隔離

後端接收到程式碼後，會動態建立獨立的 Docker 容器執行環境：

```text
python:3.9-alpine
```

確保惡意程式碼只能在容器內部運行。

#### 執行逾時控制

系統內建超時中止機制（預設 10 秒），可防止：

- 無窮迴圈
- CPU 資源耗盡攻擊
- Fork Bomb 類型攻擊

#### 安全日誌分析

`log_analyzer.py` 可分析：

- Exit Code 137（OOM 記憶體耗盡）
- Permission denied
- 容器異常終止事件

並即時回報安全攔截結果。

---

### 3. 系統監控與稽核功能

#### 即時監控指標

系統會動態更新：

- CPU 使用率
- 記憶體消耗
- 執行時間
- 安全攔截次數

#### 任務稽核紀錄

保留最近任務執行歷史，包含：

- 任務 ID
- 使用語言
- 執行狀態
- 資源消耗
- 安全事件紀錄

方便管理員進行稽核與追蹤。

---

# 🚀 快速開始

## 1️⃣ 安裝依賴環境

請先安裝：

- Docker
- Python 3.9+

建立虛擬環境並安裝依賴：

```bash
# 建立虛擬環境
python3 -m venv venv

# 啟用虛擬環境
source venv/bin/activate

# Windows
venv\Scripts\activate

# 安裝套件
pip install -r requirements.txt
```

---

## 2️⃣ 啟動系統

執行以下指令：

```bash
chmod +x run.sh
./run.sh
```

啟動完成後，開啟瀏覽器：

```text
http://localhost:8000
```

即可進入安全沙盒工作區。

---

# 🛡️ 安全測試腳本說明

`security_tests/` 內包含多種資安測試腳本，可用於驗證系統防禦能力。

---

## 1. CPU DoS 攻擊（Fork Bomb / 無窮迴圈）

### 原理

利用：

- 無限迴圈
- 無限建立子程序

導致 CPU 資源被耗盡。

### 防禦機制

系統透過：

- Timeout 超時控制
- Docker cgroups PIDs 限制

在指定時間內強制終止程序。

---

## 2. OOM（Out Of Memory）記憶體耗盡

### 原理

連續配置大量記憶體造成系統資源耗盡。

### 防禦機制

Docker 容器記憶體限制會：

- 強制終止容器
- 回傳 Exit Code 137
- 觸發安全攔截事件

---

## 3. 越權敏感檔案讀取

### 原理

嘗試存取宿主機敏感檔案：

```text
/etc/shadow
/etc/passwd
```

### 防禦機制

Docker 權限隔離會：

- 阻擋敏感檔案存取
- 回傳 `Permission denied`
- 記錄安全事件

---

# 🛠️ 未來優化方向

## 1. 多語言後端支援

目前主要支援 Python，後續將加入：

- Node.js
- GCC / C
- 更多語言執行環境

---

## 2. Docker Stats API 串接

目前前端資源數據為模擬值，後續將：

- 直接串接 Docker Stats API
- 顯示真實 CPU / Memory 使用率

---

## 3. WebSocket 即時輸出

將目前輪詢式輸出改為：

- WebSocket 串流
- 字元級即時終端輸出

---

# 📢 專題展示亮點

展示時可強調以下特點：

> 本系統透過 Docker 容器建立安全隔離執行環境，當使用者提交具有潛在風險的程式碼時，後端的安全分析模組會即時偵測異常行為，並透過前端監控儀表板動態顯示安全攔截事件。
>
> 系統同時保留完整稽核紀錄，兼顧開發者體驗（DX）與資安營運（SecOps）需求。
