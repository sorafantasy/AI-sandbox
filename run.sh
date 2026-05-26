#!/bin/bash
source venv/bin/activate
powershell.exe -Command "Start-Process http://localhost:8000"
uvicorn main:app --reload --host 0.0.0.0 --port 8000
