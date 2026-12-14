"""Local, read-only Channels proof of concept. Run with Python + Playwright."""
from __future__ import annotations

import argparse
import asyncio
import csv
import io
import json
import os
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

BASE = "https://channels.weixin.qq.com"
ROUTES = ["/platform/post/list", "/platform/post/finderNewLifePostList"]


def pick(data, *keys):
    for key in keys:
        if isinstance(data, dict) and data.get(key) is not None:
            return data[key]
    return None


def number(value):
    # Missing or abbreviated values are unknown, never silently zero.
    if isinstance(value, bool) or value is None:
        return None
    try:
        result = int(str(value).replace(",", ""))
        return result if result >= 0 else None
    except (TypeError, ValueError):
        return None


def normalize(item):
    oid = pick(item, "objectId", "exportId", "id")
    if oid is None or str(oid) == "":
        return None
    desc = pick(item, "objectDesc", "desc")
    desc = desc if isinstance(desc, dict) else {}
    result = {"id": str(oid)}
    title = pick(desc, "description", "shortTitle") or pick(item, "title", "description")
    if isinstance(title, str):
        result["title"] = title
    for field, keys in {
        "play": ("readCount", "playCount", "viewCount"),
        "like": ("likeCount", "like_count"),
        "comment": ("commentCount", "comment_count"),
        "publishedAt": ("createtime", "createTime"),
    }.items():
        value = number(pick(item, *keys))
        if value is not None:
            result[field] = value
    return result


def parse_posts(payload):
    if not isinstance(payload, dict):
        raise ValueError("响应不是对象")
    code = pick(payload, "errCode", "err_code", "ret")
    if code not in (None, 0, "0"):
        raise ValueError(f"后台错误码 {code}")
    data = payload.get("data", payload)
    if not isinstance(data, dict):
        raise ValueError("响应 data 不是对象")
    for key in ("list", "post_list", "object_list", "objectList", "feeds", "posts"):
        rows = data.get(key)
        if isinstance(rows, list):
            return [r for item in rows if isinstance(item, dict) and (r := normalize(item))], number(pick(data, "totalCount", "total_count")), sorted(data.keys())
    raise ValueError("响应中没有识别到作品数组")


HTML = r'''<!doctype html><meta charset="utf-8"><title>视频号单账号验证</title>
<style>body{font:16px system-ui;max-width:1250px;margin:35px auto;padding:0 25px;color:#16332a;background:#f5faf7}button,a{margin:5px;padding:10px;cursor:pointer}table{border-collapse:collapse;background:white;width:100%;margin-top:20px}td,th{border:1px solid #dce8e0;padding:10px;text-align:left}input{width:85px;padding:7px}small{color:#567}#status{white-space:pre-wrap}h1{font-size:26px}</style>
<h1>视频号 · 单账号真实数据验证</h1>
<p>① 在另一个视频号助手标签页用微信扫码，确认账号。② 点“读取作品”。③ 对照后台，在下表填写数字。</p>
<p>仅读取本人作品，不执行发布、回复或删除。空缺字段显示“未读到”；“已读取”不代表已核对通过。</p>
<button id="sync">读取作品 / 再次同步</button><a href="/export.csv">导出已读取数据 CSV</a><button id="save">保存人工核对结果</button>
<p id="status">等待连接…</p><div id="summary"></div>
<p><small>请在视频号助手选择相同作品、相同累计指标。作品总数：后台显示 <input id="manualTotal" type="number" min="0">（请确认是否包括视频与图文）</small></p>
<table><thead><tr><th>作品 / ID</th><th>程序：播放 / 赞 / 评论</th><th>后台：播放</th><th>后台：赞</th><th>后台：评论</th><th>核对结果</th></tr></thead><tbody id="rows"></tbody></table>
<p id="notice"></p><details><summary>采集诊断（接口路径与字段名）</summary><pre id="diag"></pre></details>
<script>
const $=id=>document.getElementById(id), manual={}; let revision='',latest={};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function post(path,data){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const d=await r.json();if(!r.ok)throw Error(d.error);return d;}
function compare(row){const m=manual[row.id]||{};const fields=['play','like','comment'];if(fields.some(k=>m[k]===undefined||m[k]===''||row[k]===undefined))return '待核对 / 字段不全';return fields.every(k=>Number(m[k])===row[k])?'一致':'有差异，请检查时间和口径';}
async function refresh(){try{const d=await(await fetch('/status')).json();latest=d;$('status').textContent=d.message+'\n账号：'+(d.nickname||'未识别，请在助手中确认')+'\n最近采集：'+(d.capturedAt||'尚未采集');$('sync').disabled=d.busy;$('summary').textContent='本次已读取 '+d.works.length+' 条作品（不保证全量）。后台返回的列表总数：'+JSON.stringify(d.totals);$('diag').textContent=JSON.stringify(d.diagnostics,null,2);if(revision!==d.revision){revision=d.revision;$('rows').innerHTML=d.works.map(r=>'<tr data-id="'+esc(r.id)+'"><td>'+esc(r.title||'标题未读到')+'<br><small>'+esc(r.id)+'</small></td><td>'+['play','like','comment'].map(k=>r[k]??'未读到').join(' / ')+'</td>'+['play','like','comment'].map(k=>'<td><input type="number" min="0" data-field="'+k+'" value="'+esc((manual[r.id]||{})[k]??'')+'"></td>').join('')+'<td data-result>'+compare(r)+'</td></tr>').join('');}}catch(e){$('status').textContent='连接失败：'+e.message;}}
$('rows').oninput=e=>{const tr=e.target.closest('tr');if(!tr)return;const id=tr.dataset.id;(manual[id]??={})[e.target.dataset.field]=e.target.value;tr.querySelector('[data-result]').textContent=compare(latest.works.find(r=>r.id===id));};
$('sync').onclick=async()=>{try{await post('/sync',{});await refresh();}catch(e){$('notice').textContent=e.message;}};
$('save').onclick=async()=>{try{const d=await post('/comparison',{capturedAt:latest.capturedAt,manualTotal:$('manualTotal').value,manual});$('notice').textContent='核对结果已保存到本机：'+d.path;}catch(e){$('notice').textContent=e.message;}};
refresh();setInterval(refresh,2000);
</script>'''


async def run(data_dir: Path, port: int):
    from playwright.async_api import async_playwright

    data_dir.mkdir(parents=True, exist_ok=True)
    state = {"message": "请先在视频号助手扫码登录，再点击读取作品。", "nickname": "", "works": [], "totals": {}, "diagnostics": [], "busy": False, "capturedAt": "", "revision": "0"}
    works = {}
    tasks = set()
    active = False
    view = ""
    loop = asyncio.get_running_loop()

    def persist():
        (data_dir / "latest.json").write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")

    async with async_playwright() as p:
        options = dict(headless=False, locale="zh-CN", timezone_id="Asia/Shanghai", viewport={"width": 1400, "height": 900})
        context = await p.chromium.launch_persistent_context(str(data_dir / "profile"), **options)
        storage = data_dir / "session.json"
        if storage.exists():
            saved = json.loads(storage.read_text(encoding="utf-8"))
            await context.add_cookies(saved.get("cookies", []))
        page = await context.new_page()

        async def response_received(response):
            path = urlsplit(response.url).path
            if "mmfinderassistant-bin" not in path:
                return
            try:
                payload = await response.json()
                if not isinstance(payload, dict):
                    return
                if "/auth/" in path:
                    d = payload.get("data", payload)
                    if isinstance(d, dict):
                        for candidate in [d, d.get("finderUser"), d.get("finder"), d.get("finderInfo")]:
                            nickname = pick(candidate, "nickname", "nickName")
                            if isinstance(nickname, str) and nickname:
                                state["nickname"] = nickname
                if not active or not ("/post/post_list" in path or "/statistic/post_list" in path):
                    return
                try:
                    rows, total, keys = parse_posts(payload)
                    for row in rows:
                        works[row["id"]] = {**works.get(row["id"], {}), **row}
                    if total is not None:
                        state["totals"][view] = total
                    diagnostic = {"path": path, "http": response.status, "fields": keys, "parsed": len(rows)}
                except ValueError as e:
                    diagnostic = {"path": path, "http": response.status, "error": str(e), "fields": sorted(payload.keys())}
                state["diagnostics"] = (state["diagnostics"] + [diagnostic])[-40:]
            except Exception:
                pass

        def on_response(response):
            task = asyncio.create_task(response_received(response))
            tasks.add(task)
            task.add_done_callback(tasks.discard)

        page.on("response", on_response)

        async def sync():
            nonlocal active, view
            if state["busy"]:
                return
            state.update(busy=True, message="正在读取视频和图文列表，请保持视频号助手窗口打开。", diagnostics=[], totals={})
            works.clear()
            active = True
            try:
                for route in ROUTES:
                    view = "视频" if route == ROUTES[0] else "图文"
                    await page.goto(BASE + route, wait_until="domcontentloaded", timeout=45000)
                    await page.wait_for_timeout(3500)
                    for _ in range(3):
                        await page.mouse.wheel(0, 3000)
                        await page.wait_for_timeout(1500)
                    if tasks:
                        await asyncio.gather(*list(tasks), return_exceptions=True)
                state["works"] = list(works.values())
                state["capturedAt"] = datetime.now(timezone.utc).astimezone().isoformat()
                if works:
                    state["message"] = f"已读取 {len(works)} 条作品，请在验证页核对。列表可能尚未翻完，不能将已读取数量当成账号总数。"
                    await context.storage_state(path=str(storage))
                else:
                    state["message"] = "未读到作品。请确认已登录且有作品；如果仍为空，查看诊断以判断登录、接口或字段问题。"
                state["revision"] = state["capturedAt"]
            except Exception as e:
                state["message"] = "采集失败：" + str(e)
            finally:
                active = False
                state["busy"] = False
                persist()

        async def request(method, path, body):
            if method == "GET" and path == "/":
                return 200, "text/html; charset=utf-8", HTML.encode()
            if method == "GET" and path == "/status":
                return 200, "application/json; charset=utf-8", json.dumps(state, ensure_ascii=False).encode()
            if method == "GET" and path == "/export.csv":
                out = io.StringIO()
                writer = csv.writer(out)
                writer.writerow(["作品ID", "标题", "播放", "点赞", "评论", "采集时间"])
                for row in state["works"]:
                    cells = [row.get(k, "") for k in ("id", "title", "play", "like", "comment")] + [state["capturedAt"]]
                    writer.writerow(["'" + v if isinstance(v, str) and v.startswith(("=", "+", "-", "@")) else v for v in cells])
                return 200, "text/csv; charset=utf-8", out.getvalue().encode("utf-8-sig")
            if method == "POST" and path == "/sync":
                if state["busy"]:
                    return 409, "application/json", b'{"error":"Already syncing"}'
                asyncio.create_task(sync())
                return 202, "application/json", b'{"ok":true}'
            if method == "POST" and path == "/comparison":
                comparison = json.loads(body)
                report = {"savedAt": datetime.now(timezone.utc).isoformat(), "program": json.loads(json.dumps(state)), "comparison": comparison}
                target = data_dir / ("comparison-" + datetime.now().strftime("%Y%m%d-%H%M%S") + ".json")
                target.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
                return 200, "application/json; charset=utf-8", json.dumps({"path": str(target)}, ensure_ascii=False).encode()
            return 404, "application/json", b'{}'

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def handle_request(self):
                if self.headers.get("Host") != f"127.0.0.1:{server.server_port}":
                    self.send_error(403)
                    return
                body = b""
                if self.command == "POST":
                    if self.headers.get("Origin") != origin or self.headers.get("Content-Type") != "application/json":
                        self.send_error(403)
                        return
                    length = int(self.headers.get("Content-Length", "0"))
                    if not 0 <= length <= 1024 * 1024:
                        self.send_error(413)
                        return
                    body = self.rfile.read(length)
                try:
                    status, mime, payload = asyncio.run_coroutine_threadsafe(request(self.command, urlsplit(self.path).path, body), loop).result(timeout=10)
                    self.send_response(status)
                    self.send_header("Content-Type", mime)
                    self.send_header("Cache-Control", "no-store")
                    self.send_header("Content-Length", str(len(payload)))
                    self.end_headers()
                    self.wfile.write(payload)
                except Exception:
                    self.send_error(500)

            do_GET = handle_request
            do_POST = handle_request

        server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        origin = f"http://127.0.0.1:{server.server_port}"
        threading.Thread(target=server.serve_forever, daemon=True).start()
        control = await context.new_page()
        await control.goto(origin)
        try:
            await page.goto(BASE, wait_until="domcontentloaded", timeout=45000)
            await page.bring_to_front()
            print(json.dumps({"url": origin, "dataDir": str(data_dir), "status": "ready"}, ensure_ascii=False), flush=True)
            while context.pages:
                await asyncio.sleep(1)
        finally:
            server.shutdown()
            await context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=18906)
    parser.add_argument("--data-dir", type=Path, default=Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "YunyingWorkbench" / "channels-verification")
    args = parser.parse_args()
    asyncio.run(run(args.data_dir, args.port))
