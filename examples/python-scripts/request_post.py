"""请求级后置外部脚本（Python 3.8+）

用法：在「请求 → 脚本 → 请求后命令行」里填：
    python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_post.py" {resDataFile}

拿到的是响应：
{
  "status": 200, "statusText": "OK",
  "headers": {"content-type": "application/json"},
  "body": "原始文本",
  "json": {...} 或 null,
  "timeMs": 23, "size": 512
}

打印 {"env": {...}} 即可把结果写回环境变量（会标「脚本」并记入变量历史），
后续请求就能直接 {{token}} 引用；打印别的格式只会显示在「脚本结果」里。

本示例做的事：
  1. 从响应 JSON 里取 token / access_token / data.token，写回环境变量 token；
  2. 记录最后一次的状态码与耗时；
  3. 失败（非 2xx）时把错误信息写进环境变量 lastError，方便下一个请求判断。
"""

import json
import sys


def pick_token(obj):
    if not isinstance(obj, dict):
        return None
    for key in ("token", "access_token", "accessToken"):
        if isinstance(obj.get(key), str) and obj[key]:
            return obj[key]
    for key in ("data", "result"):
        got = pick_token(obj.get(key))
        if got:
            return got
    return None


def main() -> int:
    res = {}
    if len(sys.argv) > 1:
        with open(sys.argv[1], "r", encoding="utf-8") as fp:
            res = json.load(fp)

    status = res.get("status") or 0
    env = {
        "lastStatus": str(status),
        "lastTimeMs": str(res.get("timeMs") or 0),
    }

    body_json = res.get("json")
    if body_json is None and res.get("body"):
        try:
            body_json = json.loads(res["body"])
        except (json.JSONDecodeError, TypeError):
            body_json = None

    token = pick_token(body_json)
    if token:
        env["token"] = token
        env["lastError"] = ""
    elif not (200 <= int(status) < 300):
        message = ""
        if isinstance(body_json, dict):
            message = str(body_json.get("message") or body_json.get("error") or "")
        env["lastError"] = message or f"HTTP {status}"

    print(json.dumps({"env": env}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
