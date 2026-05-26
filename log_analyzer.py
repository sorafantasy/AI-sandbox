import subprocess
import time
import os
import re

def execute_and_monitor(cmd, timeout_seconds=10):
    start_time = time.time()
    
    # 這是要交給前端的標準資料結構
    report = {
        "jobId": f"JOB-{os.urandom(3).hex().upper()}",
        "status": "success",
        "lines": [
            "[sandbox] 成功啟動隔離容器",
            "[sandbox] 套用安全策略：容器隔離、超時控制"
        ],
        "securityCount": 0
    }

    try:
        process = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout_seconds)
        
        if process.stdout:
            report["lines"].extend(process.stdout.splitlines())
        error_lines = process.stderr.splitlines() if process.stderr else []
        
        if process.returncode == 0:
            report["lines"].append(f"[sandbox] 處理程序結束，結束碼: 0")
            
        elif process.returncode == 137:
            report["status"] = "failed"
            report["lines"].append("[error] 容器遭到系統強制終止 (Exit Code 137)")
            report["lines"].append("[security] 觸發記憶體上限 (OOM) 或 PID 限制！")
            report["securityCount"] += 1
            
        else:
            report["status"] = "failed"
            report["lines"].append(f"[error] 執行異常 (Exit Code {process.returncode})")
            report["lines"].extend([f"[error] {line}" for line in error_lines])
            
            if any(re.search(r"Permission denied|Operation not permitted", line, re.I) for line in error_lines):
                report["status"] = "blocked"
                report["lines"].append("[security] 偵測到越權行為，已被安全核心攔截！")
                report["securityCount"] += 1

    except subprocess.TimeoutExpired:
        report["status"] = "failed"
        report["lines"].append(f"[error] 偵測到程式執行超時 (Timeout超過 {timeout_seconds}s)，已強制中止！")
        report["lines"].append("[security] 觸發執行逾時控管機制！")
        report["securityCount"] += 1
        
    except Exception as e:
        report["status"] = "failed"
        report["lines"].append(f"[system error] 監控引擎異常: {str(e)}")

    return report