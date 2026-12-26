# 外部 Python 脚本示例（集合脚本 + 请求前后脚本）

MoveSee Post 支持在 **集合 / 文件夹 / 请求** 三级都挂「脚本（JS）」和「命令行（外部程序）」，

执行顺序固定：



```
前置：集合 → 文件夹 → 本请求
后置：本请求 → 文件夹 → 集合
```

`examples/python-scripts` 里的三个 Python 脚本演示了外部程序能做的四件事：

**改环境变量、设置参数、修改参数、设置 Cookie**。

## 一、外部脚本的输入 / 输出约定



| 阶段     | 占位符                           | 传给脚本的内容                                                                         |
| ------ | ----------------------------- | ------------------------------------------------------------------------------- |
| 请求前命令行 | `{reqDataFile}` / `{reqData}` | 当前请求：`type, method, url, headers, cookies, body{mode,rawType,text,params}, env` |
| 请求后命令行 | `{resDataFile}` / `{resData}` | 响应：`status, statusText, headers, body, json, timeMs, size`                      |

脚本往 **stdout 打印一个 JSON**，MoveSee Post 按下面的字段应用（只写要改的部分）：



```
{
  "request": {
    "url": "https://api.example.com/v2/orders",
    "method": "PUT",
    "headers": { "X-Sign": "abc" },
    "cookies": { "sid": "9f3c", "lang": "zh-CN" },
    "body": { "text": "{\"a\":1}" }
  },
  "query": { "page": "2", "size": "20" },
  "env": { "token": "fresh-token", "sign": "abc" }
}
```



* `query` 会合并进 URL 查询串（同名覆盖，其余保留），也可以写在 `request.query`；

* `cookies` 会拼成 `Cookie` 头；

* `env` 写回**当前环境变量**，环境面板里会标上「脚本」并记入变量历史；

* 打印的不是 JSON 也不报错，只是把输出显示在「脚本结果」弹窗里。

## 二、三个脚本各自做什么



| 文件                  | 挂在哪         | 作用                                                                                                                     |
| ------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| `collection_pre.py` | 集合 → 请求前命令行 | 生成 / 复用 `traceId` 写回环境变量；给所有请求加 `X-Collection`、`X-Trace-Id` 头；URL 追加 `trace`、`_t` 参数                                   |
| `request_pre.py`    | 请求 → 请求前命令行 | 用环境变量 `token` 设 `Authorization`；改查询参数 `page/size`；设 Cookie `sid/lang`；给 JSON body 补 `tenant/requestId`；算 `sign` 写回环境变量 |
| `request_post.py`   | 请求 → 请求后命令行 | 从响应 JSON 取 `token/access_token/data.token` 写回环境变量；记录 `lastStatus/lastTimeMs`；失败时写 `lastError`                          |

JS 版本（`collection_pre.js` / `request_pre.js` / `request_post.js`）是等价实现，

不想起 Python 进程时可以直接粘到「脚本」框里。

## 三、在界面里怎么配



1. 新建或选中集合 → 右键「脚本」→ **请求前命令行** 填：



```
python "D:\Doubao\MiniPost\examples\python-scripts\collection_pre.py" {reqDataFile}
```



1. 打开目标请求 → **Scripts** 页 →「请求前命令行」填：



```
python "D:\Doubao\MiniPost\examples\python-scripts\request_pre.py" {reqDataFile}
```

「请求后命令行」填：



```
python "D:\Doubao\MiniPost\examples\python-scripts\request_post.py" {resDataFile}
```



1. 环境里准备 `token`（可空）、`tenant`、`page` 等变量；请求 URL 里正常写 `{{baseUrl}}/path`。

2. 发送请求 → 「脚本已执行」提示里可点开看每段脚本 / 命令的输出。

> Scripts 页的两个示例按钮（
>
> `{reqData}`
>
>  / 
>
> `{resData}`
>
> ）点一下就会把这两条命令填进去。

## 四、注意



* Windows 上命令行走 PowerShell，路径含空格一定要加引号（上面模板已加）；

* 单条命令超时 20 秒，脚本里别做长阻塞；

* `python` 必须在 PATH 里，或用绝对路径（如 `C:\Python313\python.exe`）；

* 想跳过集合脚本：请求 → **Options** → 勾「不应用集合 / 文件夹的脚本与命令行」。