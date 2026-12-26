"""集合级前置外部脚本（Python 3.8+）

用法：在「集合」的脚本/命令行里填：
    python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\collection_pre.py" {reqDataFile}

MiniPost 会把当前请求（含当前环境变量）写成临时 JSON 文件，路径作为第一个参数传进来。
脚本往 stdout 打印一个 JSON，MiniPost 会按下面的约定应用：
{
  "request": { "headers": {...}, "cookies": {...}, "query": {...}, "body": {...}, "url": "...", "method": "..." },
  "query":   {...},       # 等价于 request.query，合并进 URL 查询串
  "env":     {...}        # 写回当前环境变量（会标「脚本」并记入变量历史）
}
只打印需要改的部分即可，没写到的字段保持原样。

本示例做的事：
  1. 生成/复用 traceId 并写回环境变量；
  2. 给所有请求加 X-Collection / X-Trace-Id 头；
  3. 给 URL 追加 trace、_t 两个查询参数。
"""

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
    trace_id = env.get("traceId") or uuid.uuid4().hex[:12]

    headers = dict(payload.get("headers") or {})
    headers["X-Collection"] = env.get("collectionName") or "example-collection"
    headers["X-Trace-Id"] = trace_id

    result = {
        "request": {"headers": headers},
        "query": {"trace": trace_id, "_t": int(time.time())},
        "env": {"traceId": trace_id},
    }
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
