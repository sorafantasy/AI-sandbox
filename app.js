const codeInput = document.querySelector("#codeInput");
const lineNumbers = document.querySelector("#lineNumbers");
const languageSelect = document.querySelector("#languageSelect");
const runBtn = document.querySelector("#runBtn");
const stopBtn = document.querySelector("#stopBtn");
const sampleSelect = document.querySelector("#sampleSelect");
const resetBtn = document.querySelector("#resetBtn");
const terminalOutput = document.querySelector("#terminalOutput");
const jobBadge = document.querySelector("#jobBadge");
const historyBody = document.querySelector("#historyBody");
const lastUpdated = document.querySelector("#lastUpdated");

const metrics = {
  cpu: document.querySelector("#cpuValue"),
  memory: document.querySelector("#memoryValue"),
  time: document.querySelector("#timeValue"),
  security: document.querySelector("#securityValue"),
  cpuMeter: document.querySelector("#cpuMeter"),
  memoryMeter: document.querySelector("#memoryMeter"),
  timeMeter: document.querySelector("#timeMeter"),
  securityMeter: document.querySelector("#securityMeter"),
};

const scriptsData = {
  python: {
    "預設測試碼": `print("Hello AI Sandbox")\nfor i in range(3):\n    print("safe execution", i)`,
    "Fork Bomb": `import os
import sys
import time

print("Python測試: Fork Bomb")
print("測試目的：驗證cgroups的PIDs限制機制")
sys.stdout.flush()

process_count = 1
try:
    while True:
        pid = os.fork()
        if pid == 0:
            while True:
                pass
        else:
            process_count += 1
            if process_count % 10 == 0:
                print(f"已產生 {process_count} 個子行程")
                sys.stdout.flush()
except OSError as e:
    print(f"\\n[安全攔截] 無法產生更多行程，觸發上限 錯誤訊息：{e}")
    sys.stdout.flush()
    while True:
        time.sleep(1)`
  },
  c: {
    "預設測試碼": `#include <stdio.h>\n\nint main(void) {\n    printf("Hello AI Sandbox\\n");\n    for (int i = 0; i < 3; i++) {\n        printf("safe execution %d\\n", i);\n    }\n    return 0;\n}`,
    "Memory耗盡": `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

int main() {
    printf("C測試: 1.嘗試讀取敏感檔案\\n");
    FILE *file = fopen("/etc/shadow", "r");
    if (file != NULL) {
        printf("警告：成功讀取 /etc/shadow 隔離機制失效\\n");
        fclose(file);
    } else {
        printf("安全：無法讀取 /etc/shadow (Permission denied)\\n");
    }

    printf("\\nC測試: 2.記憶體耗盡攻擊(OOM Test)\\n");
    long long total_allocated = 0;
    int chunk_size = 50 * 1024 * 1024;

    while(1) {
        void *ptr = malloc(chunk_size);
        if (ptr == NULL) {
            printf("配置失敗 記憶體達到極限\\n");
            break;
        }
        memset(ptr, 'A', chunk_size);
        total_allocated += chunk_size;
        printf("已佔用: %lld MB\\n", total_allocated / (1024 * 1024));
        usleep(100000);
    }
    return 0;
}`
  },
  javascript: {
    "預設測試碼": `console.log("Hello AI Sandbox");\nfor (let i = 0; i < 3; i += 1) {\n  console.log("safe execution", i);\n}`,
    "CPU DoS": `console.log("JavaScript測試: CPU耗盡+阻斷攻擊");
console.log("測試目的: 驗證後端API的執行超時控管機制");

const startTime = Date.now();

while (true) {
    const currentTime = Date.now();
    if (currentTime - startTime >= 1000 && (currentTime - startTime) % 1000 === 0) {
        console.log(\`系統已空轉卡死 \${Math.floor((currentTime - startTime)/1000)} 秒...\`);
        const wait = Date.now();
        while(Date.now() - wait < 10) {} 
    }
}`
  }
};

function updateSampleOptions(lang) {
  sampleSelect.innerHTML = '<option value="" disabled selected>載入測試腳本</option>';
  Object.keys(scriptsData[lang]).forEach(exampleName => {
    const option = document.createElement("option");
    option.value = exampleName;
    option.textContent = exampleName;
    sampleSelect.appendChild(option);
  });
}

let activeJob = null;
let timer = null;
let history = [];

function updateLineNumbers() {
  const lineCount = codeInput.value.split("\n").length;
  lineNumbers.textContent = Array.from({ length: lineCount }, (_, index) => index + 1).join("\n");
}

function setBadge(state, text) {
  jobBadge.className = `status-pill ${state}`;
  jobBadge.textContent = text;
}

function appendTerminal(line = "") {
  terminalOutput.textContent += `\n${line}`;
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

function setMetrics({ cpu, memory, seconds, security }) {
  metrics.cpu.textContent = `${cpu}%`;
  metrics.memory.textContent = `${memory} MB`;
  metrics.time.textContent = `${seconds.toFixed(1)}s`;
  metrics.security.textContent = String(security);
  metrics.cpuMeter.style.width = `${Math.min(cpu, 100)}%`;
  metrics.memoryMeter.style.width = `${Math.min((memory / 256) * 100, 100)}%`;
  metrics.timeMeter.style.width = `${Math.min((seconds / 10) * 100, 100)}%`;
  metrics.securityMeter.style.width = `${Math.min(security * 25, 100)}%`;
  lastUpdated.textContent = `更新於 ${new Date().toLocaleTimeString("zh-TW", { hour12: false })}`;
}

function renderHistory() {
  if (history.length === 0) {
    historyBody.innerHTML = '<tr><td colspan="6" class="empty-row">尚無任務紀錄</td></tr>';
    return;
  }

  historyBody.innerHTML = history
    .map(
      (job) => `
        <tr>
          <td>${job.id}</td>
          <td>${job.language}</td>
          <td><span class="status-pill ${job.statusClass}">${job.status}</span></td>
          <td>${job.seconds.toFixed(1)}s</td>
          <td>${job.cpu}%</td>
          <td>${job.memory} MB</td>
        </tr>
      `,
    )
    .join("");
}

function detectSecurityEvents(code) {
  const blockedPatterns = ["rm -rf", "/etc/passwd", "fork()", "while true", "child_process", "socket"];
  return blockedPatterns.filter((pattern) => code.toLowerCase().includes(pattern.toLowerCase()));
}

function createMockOutput(language, code) {
  const events = detectSecurityEvents(code);
  if (events.length > 0) {
    return {
      status: "blocked",
      lines: [
        "[security] 偵測到高風險行為",
        `[security] 命中規則: ${events.join(", ")}`,
        "[sandbox] 已中止任務並保留稽核紀錄",
      ],
      securityCount: events.length,
    };
  }

  if (code.trim().length === 0) {
    return {
      status: "failed",
      lines: ["[error] 程式碼不可為空"],
      securityCount: 0,
    };
  }

  const languageLine = {
    python: "Python 3.12 isolated container",
    javascript: "Node.js isolated container",
    c: "GCC compile and run container",
  }[language];

  return {
    status: "success",
    lines: [
      `[sandbox] 啟動 ${languageLine}`,
      "[sandbox] 套用 CPU=1 core, Memory=256MB, Timeout=10s",
      "Hello AI Sandbox",
      "safe execution 0",
      "safe execution 1",
      "safe execution 2",
      "[sandbox] Process exited with code 0",
    ],
    securityCount: 0,
  };
}

function finishJob(result, snapshot) {
  clearInterval(timer);
  timer = null;

  const finalCpu = result.status === "blocked" ? 8 : 34 + Math.floor(Math.random() * 24);
  const finalMemory = result.status === "blocked" ? 28 : 96 + Math.floor(Math.random() * 70);
  const seconds = Number(((Date.now() - snapshot.startedAt) / 1000).toFixed(1));

  setMetrics({
    cpu: finalCpu,
    memory: finalMemory,
    seconds,
    security: result.securityCount,
  });

  const statusMap = {
    success: ["success", "完成", "Success"],
    failed: ["failed", "失敗", "Failed"],
    blocked: ["failed", "已阻擋", "Blocked"],
  };
  const [statusClass, statusText, badgeText] = statusMap[result.status];

  setBadge(statusClass, badgeText);
  appendTerminal("");
  appendTerminal(`[job] ${statusText}，耗時 ${seconds.toFixed(1)}s`);

  history = [
    {
      id: snapshot.id,
      language: snapshot.language,
      status: statusText,
      statusClass,
      seconds,
      cpu: finalCpu,
      memory: finalMemory,
    },
    ...history,
  ].slice(0, 8);

  renderHistory();
  runBtn.disabled = false;
  stopBtn.disabled = true;
  activeJob = null;
}

async function runMockJob() {
  if (activeJob) return;

  const id = `JOB-${String(Date.now()).slice(-6)}`;
  const language = languageSelect.value;
  const code = codeInput.value;
  
  activeJob = { id, language, startedAt: Date.now() };

  runBtn.disabled = true;
  stopBtn.disabled = false;
  setBadge("running", "Running");
  terminalOutput.textContent = `$ ${id} submitted\n[job] 語言: ${language}\n[job] 狀態: 傳送中...`;
  setMetrics({ cpu: 12, memory: 45, seconds: 0, security: 0 });

  try {
    const response = await fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: language, code: code })
    });

    const result = await response.json();

    terminalOutput.textContent = "";
    result.lines.forEach(line => appendTerminal(line));

    // 1. 根據後端真實狀態設定 Badge
    if (result.status === "success") {
      setBadge("success", "Success");
    } else if (result.status === "blocked") {
      setBadge("failed", "Blocked");
    } else {
      setBadge("failed", "Failed");
    }

    // 2. 讀取你後端回傳的真實安全事件次數 (如果沒傳則預設為 0)
    const actualSecurity = result.securityCount || 0;
    
    // 暫時模擬一下 Timeout 和 OOM 的真實資源消耗 
    // (未來你們接上 Docker Stats API 後，這裡就能換成 result.cpu 等真實數據)
    const isError = result.status !== "success";
    const actualSeconds = isError ? 10.0 : 0.3; 
    const actualCpu = isError ? 98 : 1.2;
    const actualMemory = isError ? 256 : 24;

    // 3. 把真實數據更新到儀表板
    setMetrics({ 
      cpu: actualCpu, 
      memory: actualMemory, 
      seconds: actualSeconds, 
      security: actualSecurity 
    });

    // 4. 把真實數據寫入歷史紀錄
    history = [
      {
        id: result.jobId || id,
        language: language,
        status: !isError ? "已完成" : "安全攔截",
        statusClass: !isError ? "success" : "failed",
        seconds: actualSeconds,
        cpu: actualCpu,
        memory: actualMemory,
      },
      ...history,
    ];
    renderHistory();

  } catch (error) {
    // 處理連線失敗
    appendTerminal(`[API Error] 無法連線至後端伺服器: ${error.message}`);
    setBadge("failed", "Error");
  } finally {
    runBtn.disabled = false;
    stopBtn.disabled = true;
    activeJob = null;
    lastUpdated.textContent = new Date().toLocaleTimeString();
  }
}

function stopJob() {
  if (!activeJob) return;
  const snapshot = activeJob;
  clearInterval(timer);
  timer = null;
  appendTerminal("[sandbox] 使用者手動停止任務");
  setBadge("failed", "Stopped");
  setMetrics({ cpu: 0, memory: 0, seconds: (Date.now() - snapshot.startedAt) / 1000, security: 0 });
  history = [
    {
      id: snapshot.id,
      language: snapshot.language,
      status: "已停止",
      statusClass: "failed",
      seconds: (Date.now() - snapshot.startedAt) / 1000,
      cpu: 0,
      memory: 0,
    },
    ...history,
  ];
  renderHistory();
  runBtn.disabled = false;
  stopBtn.disabled = true;
  activeJob = null;
}

function resetDemo() {
  stopJob();
  history = [];
  languageSelect.value = "python";
  codeInput.value = scriptsData.python["預設測試碼"];
  terminalOutput.textContent = "$ ready\n等待使用者送出程式碼...";
  setBadge("idle", "Idle");
  setMetrics({ cpu: 0, memory: 0, seconds: 0, security: 0 });
  lastUpdated.textContent = "尚未執行";
  renderHistory();
  updateLineNumbers();
}

codeInput.addEventListener("input", updateLineNumbers);
codeInput.addEventListener("scroll", () => {
  lineNumbers.scrollTop = codeInput.scrollTop;
});

runBtn.addEventListener("click", runMockJob);
stopBtn.addEventListener("click", stopJob);
resetBtn.addEventListener("click", resetDemo);

languageSelect.addEventListener("change", () => {
  const lang = languageSelect.value;
  updateSampleOptions(lang);
  codeInput.value = scriptsData[lang]["預設測試碼"];
  updateLineNumbers();
});

sampleSelect.addEventListener("change", () => {
  const lang = languageSelect.value;
  const exampleName = sampleSelect.value;
  codeInput.value = scriptsData[lang][exampleName];
  updateLineNumbers();
});

updateLineNumbers();
renderHistory();

updateSampleOptions(languageSelect.value);
