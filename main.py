import os
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from log_analyzer import execute_and_monitor 

app = FastAPI()

class CodePayload(BaseModel):
    language: str
    code: str

@app.post("/api/run")
async def run_code(payload: CodePayload):
    if payload.language != "python":
        return {
            "jobId": "JOB-ERROR",
            "status": "failed",
            "lines": ["[error] 目前沙盒僅支援 Python 執行"],
            "securityCount": 0
        }
    
    cmd = ["docker", "run", "--rm", "python:3.9-alpine", "python3", "-c", f"{payload.code}"]
    
    report = execute_and_monitor(cmd, timeout_seconds=10)
    
    return report

app.mount("/", StaticFiles(directory=".", html=True), name="static")