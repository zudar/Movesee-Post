"""请求级前置外部脚本（Python 3.8+）

用法：在「请求 → 脚本 → 请求前命令行」里填：
    python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_pre.py" {reqDataFile}

拿到的是当前请求（已应用集合/文件夹脚本与命令后的状态）：
{
  "type": "http", "method": "POST", "url": "...",
  "headers": {"Accept": "..."},
  "cookies": {"k": "v"},
  "body": {"mode": "raw", "rawType": "json", "text": "...", "params": []},
  "env": {"baseUrl": "...", "token": "..."}
}

本示例做的事：
  1. 读环境变量 token，放到 Authorization 头；
  2. 修改查询参数 page / size（不存在就加，存在就改）；
  3. 设置 Cookie：sid / lang；
  4. 如果是 JSON body，把 body 里 tenant / requestId 补上（对象改动也能回写）；
  5. 计算 sign 并写回环境变量，供后续请求复用。
"""

import hashlib
import json
import sys
import time
import uuid


def main() -> int:
    payload = {}
    if len(sys.argv) > 1:
        with open(sys.argv[1], "r", encoding="utf-8") as fp:
            payload = json.load(fp)

    env = payload.get("env") or {}
    headers = dict(payload.get("headers") or {})
    cookies = dict(payload.get("cookies") or {})
    body = payload.get("body") or {}

    token = env.get("token") or ""
    if token:
        headers["Authorization"] = token if " " in token else "Bearer " + token

    cookies["sid"] = env.get("sessionId") or uuid.uuid4().hex[:16]
    cookies["lang"] = env.get("lang") or "zh-CN"

    body_out = {"text": body.get("text")} if body.get("mode") == "raw" else {}
    if body.get("mode") == "raw" and body.get("rawType") == "json" and body.get("text"):
        try:
            obj = json.loads(body["text"])
            if isinstance(obj, dict):
                obj.setdefault("tenant", env.get("tenant") or "demo")
                obj["requestId"] = uuid.uuid4().hex
                body_out["text"] = json.dumps(obj, ensure_ascii=False, indent=2)
        except json.JSONDecodeError:
            pass  # body 不是合法 JSON 就原样传下去

    sign_src = f"{payload.get('method')}|{payload.get('url')}|{int(time.time() // 60)}"
    sign = hashlib.md5(sign_src.encode("utf-8")).hexdigest()

    result = {
        "request": {
            "headers": headers,
            "cookies": cookies,
            "query": {"page": env.get("page") or "1", "size": "20"},
            "body": body_out,
        },
        "env": {"sign": sign, "sessionId": cookies["sid"]},
    }
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
