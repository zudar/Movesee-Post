## 创建订单接口

`POST`&nbsp;&nbsp;`http://127.0.0.1:8787/echo?name=张三&page=2`

| 项目 | 内容 |
| --- | --- |
| 接口名称 | 创建订单接口 |
| 请求方法 | `POST` |
| 请求地址 | `http://127.0.0.1:8787/echo?name=张三&page=2` |
| 预期状态 | `200 OK` |

### 请求参数

| 参数名 | 类型 | 必填 | 示例值 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | string | 否 | 张三 | 查询参数 |
| `page` | string | 否 | 2 | 查询参数 |

### 请求头

| Header | 值 |
| --- | --- |
| `X-Token` | tk_1 |

### 请求体示例

```json
{
  "n": 1
}
```

### 请求示例（cURL）

```bash
curl -X POST 'http://127.0.0.1:8787/echo?name=%E5%BC%A0%E4%B8%89&page=2' \
  -H 'X-Token: tk_1' \
  -H 'Content-Type: application/json' \
  -H 'User-Agent: MiniPost/1.0 (Electron)' \
  -H 'Accept: */*' \
  -H 'Accept-Encoding: gzip, deflate, br' \
  -d '{"n":1}'
```

### 响应字段

| 字段名称 | 类型 | 值 |
| --- | --- | --- |
| method | string | POST |
| url | string | /echo?name=%E5%BC%A0%E4%B8%89&page=2 |
| ct | string | application/json |
| headers | object | {"x-token":"tk_1","content-type":"application/json","content-length":"12","user-… |
| 　x-token | string | tk_1 |
| 　content-type | string | application/json |
| 　content-length | string | 12 |
| 　user-agent | string | MiniPost/1.0 (Electron) |
| 　accept | string | */* |
| 　accept-encoding | string | gzip, deflate, br |
| 　connection | string | keep-alive |
| 　host | string | 127.0.0.1:8787 |
| body | string | {<br>  "n": 1<br>} |

### 响应示例（200 OK）

```json
{
  "method": "POST",
  "url": "/echo?name=%E5%BC%A0%E4%B8%89&page=2",
  "ct": "application/json",
  "headers": {
    "x-token": "tk_1",
    "content-type": "application/json",
    "content-length": "12",
    "user-agent": "MiniPost/1.0 (Electron)",
    "accept": "*/*",
    "accept-encoding": "gzip, deflate, br",
    "connection": "keep-alive",
    "host": "127.0.0.1:8787"
  },
  "body": "{\n  \"n\": 1\n}"
}
```
