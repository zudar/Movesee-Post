const WebSocket = require("ws");
const paths = ["/ws", "/chat?name=probe", "/tick?interval=500", "/binary", "/secure?token=demo-token", "/secure?token=bad"];
let done = 0;
paths.forEach((p) => {
  const ws = new WebSocket("ws://127.0.0.1:8790" + p);
  const got = [];
  ws.on("open", () => {
    if (p.indexOf("tick") < 0 && p.indexOf("secure") < 0) ws.send(p.indexOf("binary") >= 0 ? Buffer.from("binhi") : JSON.stringify({ action: "ping" }));
  });
  ws.on("message", (d, bin) => got.push(bin ? "BIN:" + d.length : d.toString().slice(0, 90)));
  ws.on("close", (code) => { console.log(p, "close", code, JSON.stringify(got.slice(0, 3))); if (++done === paths.length) process.exit(0); });
  setTimeout(() => { try { ws.close(); } catch (e) {} }, 1600);
});
setTimeout(() => process.exit(0), 4000);
