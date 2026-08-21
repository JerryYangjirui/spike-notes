#!/usr/bin/env python3
"""临时自检：从 .env.local 读取智谱 key，调用 glm-4-flash 验证可用性（不打印 key）。
完成后删除本文件。"""
import os, re, json, urllib.request

ENV = os.path.join(os.path.dirname(__file__), "..", "web", ".env.local")
key = None
try:
    with open(ENV, encoding="utf-8") as f:
        for line in f:
            m = re.match(r"^\s*SPIKE_LLM_API_KEY\s*=\s*(.+?)\s*$", line)
            if m:
                key = m.group(1)
except FileNotFoundError:
    pass

if not key:
    print("RESULT: NO_KEY")
    raise SystemExit

url = "https://open.bigmodel.cn/api/paas/v4/chat/completions"
payload = json.dumps({
    "model": "glm-4-flash",
    "messages": [{"role": "user", "content": "Reply with exactly: OK"}],
    "max_tokens": 8,
}).encode("utf-8")

req = urllib.request.Request(url, data=payload, method="POST")
req.add_header("Authorization", f"Bearer {key}")
req.add_header("Content-Type", "application/json")

try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        body = json.loads(resp.read().decode("utf-8"))
        text = body["choices"][0]["message"]["content"].strip()
        print("RESULT: OK | model=glm-4-flash | reply=", repr(text))
except urllib.error.HTTPError as e:
    print("RESULT: HTTP_ERR", e.code, e.read().decode("utf-8")[:300])
except Exception as e:
    print("RESULT: ERR", type(e).__name__, str(e)[:300])
