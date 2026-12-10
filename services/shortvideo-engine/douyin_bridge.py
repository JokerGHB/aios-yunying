#!/usr/bin/env python3
"""抖音有头扫码登录 + 本账号作品同步（本地 127.0.0.1 小服务）。"""
from __future__ import annotations

import argparse
import asyncio
import importlib.util
import json
import re
import sys
import threading
import types
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

HERE = Path(__file__).resolve().parent
UPSTREAM = HERE / "upstream"
UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)
LOGIN_COOKIES = {"sessionid", "sessionid_ss", "sid_tt", "uid_tt", "sid_guard"}
_SEC_UID_RE = re.compile(r"sec_uid=([\w\-]+)")
_USER_PATH_RE = re.compile(r"/user/([\w\-]+)")
_SHORT_RE = re.compile(r"https?://v\.douyin\.com/[\w\-]+/?")
_AWEME_RE = re.compile(r"/(?:video|note|slides)/(\d+)")
_MODAL_RE = re.compile(r"modal_id=(\d+)")
_HTTP_URL_RE = re.compile(r"https?://[^\s]+")

SESSIONS: dict[str, dict[str, Any]] = {}
LOCK = threading.Lock()


def _load_modules():
    if "app.platforms.douyin.client" in sys.modules:
        return

    def ensure_pkg(name: str, path: Path):
        mod = sys.modules.get(name)
        if mod is None:
            mod = types.ModuleType(name)
            mod.__path__ = [str(path)]
            sys.modules[name] = mod
        return mod

    def load(name: str, file_path: Path):
        spec = importlib.util.spec_from_file_location(name, file_path)
        if spec is None or spec.loader is None:
            raise RuntimeError(f"无法加载模块 {name}")
        mod = importlib.util.module_from_spec(spec)
        sys.modules[name] = mod
        spec.loader.exec_module(mod)
        return mod

    ensure_pkg("app", UPSTREAM / "app")
    ensure_pkg("app.platforms", UPSTREAM / "app" / "platforms")
    ensure_pkg("app.platforms.douyin", UPSTREAM / "app" / "platforms" / "douyin")
    signing = ensure_pkg("app.platforms.douyin.signing", UPSTREAM / "app" / "platforms" / "douyin" / "signing")
    load("app.netfp", UPSTREAM / "app" / "netfp.py")
    for fname in ("sm3.py", "rc4.py", "abogus.py", "mstoken.py"):
        load(
            f"app.platforms.douyin.signing.{fname[:-3]}",
            UPSTREAM / "app" / "platforms" / "douyin" / "signing" / fname,
        )
    from app.platforms.douyin.signing.abogus import ABogus, sign_url
    from app.platforms.douyin.signing.mstoken import gen_false_ms_token, gen_real_ms_token
    signing.ABogus = ABogus
    signing.sign_url = sign_url
    signing.gen_false_ms_token = gen_false_ms_token
    signing.gen_real_ms_token = gen_real_ms_token
    load("app.platforms.douyin.client", UPSTREAM / "app" / "platforms" / "douyin" / "client.py")


def _cookie_header(cookies: list[dict]) -> str:
    parts = []
    for item in cookies:
        name, value = item.get("name"), item.get("value")
        if name and value is not None:
            parts.append(f"{name}={value}")
    return "; ".join(parts)


async def _headed_login(timeout_seconds: int = 180) -> dict:
    from patchright.async_api import async_playwright

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=False,
            args=[
                "--disable-blink-features=AutomationControlled",
                "--start-maximized",
            ],
        )
        context = await browser.new_context(
            user_agent=UA,
            viewport={"width": 1280, "height": 860},
            locale="zh-CN",
        )
        page = await context.new_page()
        try:
            await page.goto("https://creator.douyin.com/", wait_until="domcontentloaded", timeout=45000)
            for _ in range(3):
                try:
                    await page.bring_to_front()
                except Exception:
                    pass
                await page.wait_for_timeout(300)
            for sel in ('text=登录', '[data-e2e="login-button"]', 'button:has-text("登录")', 'text=扫码登录'):
                try:
                    await page.click(sel, timeout=2500)
                    break
                except Exception:
                    continue

            waited = 0.0
            logged = False
            while waited < timeout_seconds:
                if page.is_closed():
                    break
                try:
                    cookies = await context.cookies()
                except Exception:
                    break
                names = {c.get("name") for c in cookies}
                if names & LOGIN_COOKIES:
                    # 创作中心登录成功后通常会留下 session cookie；不再过度依赖 URL 文案
                    logged = True
                    break
                await asyncio.sleep(0.5)
                waited += 0.5

            if not logged:
                return {"ok": False, "status": "expired", "error": "登录超时或窗口已关闭，请重试"}

            await page.wait_for_timeout(1200)
            cookies = await context.cookies()
            cookie = _cookie_header(cookies)
            nickname = ""
            try:
                nickname = await page.evaluate(
                    """() => {
                      const el = document.querySelector('[class*=nickname], [class*=user-name], [class*=username]');
                      return (el && el.textContent || '').trim();
                    }"""
                )
            except Exception:
                nickname = ""
            return {
                "ok": True,
                "status": "confirmed",
                "cookie": cookie,
                "nickname": nickname or "",
                "message": "扫码成功",
            }
        finally:
            try:
                await context.close()
            except Exception:
                pass
            try:
                await browser.close()
            except Exception:
                pass


def _run_login_job(sid: str):
    try:
        result = asyncio.run(_headed_login())
        with LOCK:
            session = SESSIONS.get(sid)
            if not session:
                return
            session.update(result)
            if result.get("ok"):
                session["status"] = "confirmed"
            else:
                session["status"] = result.get("status") or "error"
                session["message"] = result.get("error") or "登录失败"
    except Exception as exc:
        with LOCK:
            session = SESSIONS.get(sid)
            if session:
                session["status"] = "error"
                session["ok"] = False
                session["error"] = str(exc)
                session["message"] = f"打开扫码窗口失败：{exc}"


def qr_start() -> dict:
    sid = str(uuid.uuid4())
    session = {
        "id": sid,
        "ok": True,
        "status": "waiting",
        "message": "已打开抖音创作平台窗口，请在弹出的浏览器中扫码登录",
        "loginStyle": "browser-window",
    }
    with LOCK:
        SESSIONS[sid] = session
    threading.Thread(target=_run_login_job, args=(sid,), daemon=True).start()
    return {
        "ok": True,
        "id": sid,
        "status": "waiting",
        "loginStyle": "browser-window",
        "message": session["message"],
    }


def qr_poll(sid: str) -> dict:
    with LOCK:
        session = SESSIONS.get(sid)
        if not session:
            return {"ok": False, "error": "登录会话不存在", "code": "LOGIN_NOT_FOUND"}
        return dict(session)


async def _fetch_creator_works(cookie: str, max_pages: int = 8) -> list[dict]:
    """公开 aweme/post 常被 Argus 403；改走创作者中心作品管理接口。"""
    from curl_cffi.requests import AsyncSession

    headers = {
        "User-Agent": UA,
        "Cookie": cookie,
        "Referer": "https://creator.douyin.com/creator-micro/content/manage",
        "Accept": "application/json, text/plain, */*",
    }
    out: list[dict] = []
    seen: set[str] = set()
    cursor = 0
    async with AsyncSession(impersonate="chrome131") as session:
        for _ in range(max(1, min(20, int(max_pages or 1)))):
            url = (
                "https://creator.douyin.com/web/api/media/aweme/post/"
                f"?scene=star_atlas&status=0&count=12&max_cursor={cursor}"
            )
            try:
                response = await session.get(url, headers=headers, timeout=20)
            except Exception:
                break
            if response.status_code != 200:
                break
            try:
                data = response.json()
            except Exception:
                break
            items = data.get("aweme_list") or []
            if not items:
                break
            for item in items:
                aid = str(item.get("aweme_id") or "")
                if aid and aid not in seen:
                    seen.add(aid)
                    out.append(item)
            if not data.get("has_more"):
                break
            nxt = int(data.get("max_cursor") or 0)
            if not nxt or nxt == cursor:
                break
            cursor = nxt
    return out


def _normalize_works(works_raw: list[dict], account_id: str = "") -> list[dict]:
    works = []
    for item in works_raw:
        stats = item.get("statistics") or {}
        cover_lists = (
            ((item.get("video") or {}).get("cover") or {}).get("url_list")
            or ((item.get("video") or {}).get("origin_cover") or {}).get("url_list")
            or ((item.get("Cover") or {}).get("url_list") if isinstance(item.get("Cover"), dict) else None)
            or []
        )
        if not cover_lists and isinstance(item.get("cover_image_url"), str):
            cover_lists = [item["cover_image_url"]]
        works.append({
            "id": str(item.get("aweme_id") or item.get("item_id") or ""),
            "platform": "douyin",
            "accountId": account_id or "",
            "title": str(item.get("desc") or item.get("title") or item.get("caption") or "未命名作品")[:120],
            "cover": cover_lists[0] if cover_lists else "",
            "playCount": int(stats.get("play_count") or item.get("play_count") or 0),
            "diggCount": int(stats.get("digg_count") or item.get("digg_count") or 0),
            "commentCount": int(stats.get("comment_count") or item.get("comment_count") or 0),
            "shareCount": int(stats.get("share_count") or item.get("share_count") or 0),
            "createTime": int(item.get("create_time") or 0),
            "status": "published",
        })
    return [w for w in works if w["id"]]


async def sync_account(cookie: str, account_id: str = "", name: str = "") -> dict:
    _load_modules()
    from app.platforms.douyin.client import DouyinClient

    cookie = (cookie or "").strip()
    if not cookie:
        return {"ok": False, "error": "缺少 Cookie", "code": "NO_COOKIE"}

    client = DouyinClient(cookie=cookie, user_agent=UA)
    async with client.session_scope():
        profile = await client.fetch_self_profile()
        if not profile:
            return {
                "ok": False,
                "error": client.last_error or "无法读取本账号资料，登录态可能已失效",
                "code": "PROFILE_FAILED",
            }
        sec_uid = str(profile.get("sec_uid") or "")
        works_raw = await client.fetch_all_video_list(sec_uid, max_pages=20) if sec_uid else []

    source = "web"
    if not works_raw:
        works_raw = await _fetch_creator_works(cookie, max_pages=8)
        source = "creator"

    nickname = str(profile.get("nickname") or name or "抖音账号")
    follower = int(profile.get("follower_count") or profile.get("mplatform_followers_count") or 0)
    following = int(profile.get("following_count") or 0)
    total_favorited = int(profile.get("total_favorited") or 0)
    aweme_count = int(profile.get("aweme_count") or len(works_raw) or 0)
    works = _normalize_works(works_raw, account_id=account_id)
    if aweme_count < len(works):
        aweme_count = len(works)

    snapshot = {
        "accountId": account_id or "",
        "platform": "douyin",
        "followerCount": follower,
        "followingCount": following,
        "totalFavorited": total_favorited,
        "awemeCount": aweme_count,
        "capturedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    return {
        "ok": True,
        "profile": {
            "nickname": nickname,
            "secUid": sec_uid,
            "uid": str(profile.get("uid") or ""),
            "uniqueId": str(profile.get("unique_id") or profile.get("short_id") or ""),
            "avatar": ((profile.get("avatar_thumb") or {}).get("url_list") or [None])[0] or "",
            "followerCount": follower,
            "awemeCount": aweme_count,
        },
        "works": works,
        "snapshot": snapshot,
        "synced": len(works),
        "source": source,
        "message": f"已同步 {len(works)} 条作品" + ("" if source == "web" else "（创作者中心）"),
    }


def _avatar_url(user: dict) -> str:
    for key in ("avatar_thumb", "avatar_medium", "avatar_168x168", "avatar_300x300"):
        urls = ((user.get(key) or {}).get("url_list") or [])
        if urls:
            return str(urls[0])
    return ""


async def sync_social(cookie: str, kinds: list[str] | None = None) -> dict:
    _load_modules()
    from app.platforms.douyin.client import DouyinClient

    cookie = (cookie or "").strip()
    if not cookie:
        return {"ok": False, "error": "缺少 Cookie", "code": "NO_COOKIE"}
    want = set(kinds or ["fans", "following", "messages"])
    client = DouyinClient(cookie=cookie, user_agent=UA)
    async with client.session_scope():
        profile = await client.fetch_self_profile()
        if not profile:
            return {
                "ok": False,
                "error": client.last_error or "无法读取本账号资料，登录态可能已失效",
                "code": "PROFILE_FAILED",
            }
        uid = str(profile.get("uid") or "")
        sec_uid = str(profile.get("sec_uid") or "")
        fans_raw = []
        following_raw = []
        messages_raw = []
        if "fans" in want:
            fans_raw = await client.fetch_all_follows(uid, sec_uid, "fan", max_pages=3, count=20)
        if "following" in want:
            following_raw = await client.fetch_all_follows(uid, sec_uid, "following", max_pages=3, count=20)
        if "messages" in want:
            try:
                messages_raw = await client.fetch_dm_conversations()
            except Exception as exc:
                messages_raw = []
                client.last_error = str(exc)

    fans = [{
        "id": str(u.get("uid") or u.get("sec_uid") or ""),
        "nickname": str(u.get("nickname") or "未命名用户"),
        "uniqueId": str(u.get("unique_id") or u.get("short_id") or ""),
        "secUid": str(u.get("sec_uid") or ""),
        "avatar": _avatar_url(u),
        "followerCount": int(u.get("follower_count") or 0),
        "signature": str(u.get("signature") or "")[:80],
    } for u in fans_raw if (u.get("uid") or u.get("sec_uid"))]

    following = [{
        "id": str(u.get("uid") or u.get("sec_uid") or ""),
        "nickname": str(u.get("nickname") or "未命名用户"),
        "uniqueId": str(u.get("unique_id") or u.get("short_id") or ""),
        "secUid": str(u.get("sec_uid") or ""),
        "avatar": _avatar_url(u),
        "followerCount": int(u.get("follower_count") or 0),
        "signature": str(u.get("signature") or "")[:80],
    } for u in following_raw if (u.get("uid") or u.get("sec_uid"))]

    messages = []
    for item in messages_raw or []:
        if not isinstance(item, dict):
            continue
        messages.append({
            "id": str(item.get("conv_id") or item.get("peer_uid") or ""),
            "nickname": str(item.get("peer_nickname") or "会话"),
            "avatar": str(item.get("peer_avatar") or ""),
            "lastText": str(item.get("last_text") or "")[:120],
            "lastTime": item.get("last_time") or 0,
            "unread": int(item.get("unread_count") or 0),
            "peerUid": str(item.get("peer_uid") or ""),
        })

    return {
        "ok": True,
        "profile": {
            "nickname": str(profile.get("nickname") or ""),
            "uid": uid,
            "secUid": sec_uid,
            "followerCount": int(profile.get("follower_count") or profile.get("mplatform_followers_count") or 0),
            "followingCount": int(profile.get("following_count") or 0),
        },
        "fans": fans,
        "following": following,
        "messages": messages,
        "counts": {
            "fans": len(fans),
            "following": len(following),
            "messages": len(messages),
        },
        "message": f"已同步粉丝 {len(fans)} · 关注 {len(following)} · 私信 {len(messages)}",
    }


async def _expand_short_url(url: str) -> str:
    from curl_cffi.requests import AsyncSession

    try:
        async with AsyncSession(impersonate="chrome131") as session:
            response = await session.get(url, headers={"User-Agent": UA}, timeout=15, allow_redirects=True)
            return str(getattr(response, "url", "") or url)
    except Exception:
        return url


async def _search_user_by_nickname(client: Any, keyword: str) -> dict | None:
    """昵称模糊匹配：取搜索结果中昵称完全相等或包含关键词的第一条。"""
    import urllib.parse

    raw = str(keyword or "").strip().lstrip("@")
    if not raw:
        return None
    payload = await client._get_json(
        "/aweme/v1/web/discover/search/",
        {
            "keyword": raw,
            "search_channel": "aweme_user_web",
            "search_source": "normal_search",
            "query_correct_type": "1",
            "is_filter_search": "0",
            "offset": 0,
            "count": 20,
        },
        referer=f"https://www.douyin.com/search/{urllib.parse.quote(raw, safe='')}?type=user",
    )
    if not payload:
        return None
    rows: list = []
    containers = [payload]
    for key in ("data", "result"):
        if isinstance(payload.get(key), dict):
            containers.append(payload[key])
    for container in containers:
        for key in ("user_list", "users", "data"):
            value = container.get(key)
            if isinstance(value, list):
                rows.extend(value)
    exact = None
    partial = None
    for row in rows:
        if not isinstance(row, dict):
            continue
        user = row.get("user_info") or row.get("user") or row.get("aweme_user") or row
        if not isinstance(user, dict):
            continue
        nick = str(user.get("nickname") or "").strip()
        sec = str(user.get("sec_uid") or user.get("sec_user_id") or "")
        if not sec:
            continue
        item = {
            "uid": str(user.get("uid") or user.get("user_id") or ""),
            "sec_uid": sec,
            "unique_id": str(user.get("unique_id") or ""),
            "short_id": str(user.get("short_id") or ""),
            "nickname": nick,
        }
        if nick == raw:
            exact = item
            break
        if raw.lower() in nick.lower() and partial is None:
            partial = item
    return exact or partial


async def resolve_monitor_target(raw: str) -> dict:
    """解析分享文案 / 主页 / 作品链接 → secUid 或 awemeId（对齐开源 resolve.py）。"""
    text = str(raw or "").strip()
    if not text:
        return {"ok": False, "error": "缺少监控目标", "code": "TARGET_REQUIRED"}

    urls = _HTTP_URL_RE.findall(text)
    blob = " ".join(urls) if urls else text

    if re.fullmatch(r"\d{15,}", text):
        return {"ok": True, "kind": "aweme", "awemeId": text, "display": text}

    aweme = _AWEME_RE.search(blob) or _MODAL_RE.search(blob)
    if aweme:
        return {"ok": True, "kind": "aweme", "awemeId": aweme.group(1), "display": aweme.group(1)}

    if re.fullmatch(r"MS4w[\w\-]{20,}", text):
        return {"ok": True, "kind": "user", "secUid": text, "display": text[:18] + "…"}

    sec = _SEC_UID_RE.search(blob) or _USER_PATH_RE.search(blob)
    if sec:
        return {"ok": True, "kind": "user", "secUid": sec.group(1), "display": sec.group(1)[:18] + "…"}

    short = _SHORT_RE.search(blob)
    if short:
        final = await _expand_short_url(short.group(0))
        aweme = _AWEME_RE.search(final) or _MODAL_RE.search(final)
        if aweme:
            return {"ok": True, "kind": "aweme", "awemeId": aweme.group(1), "display": aweme.group(1)}
        sec = _SEC_UID_RE.search(final) or _USER_PATH_RE.search(final)
        if sec:
            return {"ok": True, "kind": "user", "secUid": sec.group(1), "display": sec.group(1)[:18] + "…"}

    # 抖音号 / 昵称搜索
    keyword = text.lstrip("@").strip()
    if keyword and " " not in keyword and len(keyword) <= 40:
        return {"ok": True, "kind": "search", "keyword": keyword, "display": keyword}

    return {"ok": False, "error": "无法识别监控目标，请粘贴抖音主页/作品链接或短链", "code": "TARGET_INVALID"}


def _normalize_comment(raw: dict, aweme_id: str) -> dict | None:
    cid = str(raw.get("cid") or raw.get("comment_id") or "")
    if not cid:
        return None
    user = raw.get("user") or {}
    return {
        "id": cid,
        "awemeId": aweme_id,
        "text": str(raw.get("text") or "")[:300],
        "diggCount": int(raw.get("digg_count") or 0),
        "createTime": int(raw.get("create_time") or 0),
        "nickname": str(user.get("nickname") or "用户"),
        "uniqueId": str(user.get("unique_id") or user.get("short_id") or ""),
        "avatar": _avatar_url(user),
        "replyId": str(raw.get("reply_id") or ""),
    }


async def monitor_scan(
    cookie: str,
    target: str,
    monitor_type: str = "work",
    max_count: int = 20,
    max_comment_pages: int = 5,
) -> dict:
    """立即抓取：作品监控拉公开作品；评论监控拉公开评论。"""
    _load_modules()
    from app.platforms.douyin.client import DouyinClient

    cookie = (cookie or "").strip()
    if not cookie:
        return {"ok": False, "error": "缺少 Cookie", "code": "NO_COOKIE"}

    resolved = await resolve_monitor_target(target)
    if not resolved.get("ok"):
        return resolved

    want_comments = str(monitor_type or "work") == "comment"
    client = DouyinClient(cookie=cookie, user_agent=UA)
    async with client.session_scope():
        self_profile = await client.fetch_self_profile()
        if not self_profile:
            return {
                "ok": False,
                "error": client.last_error or "登录态失效，请重新扫码",
                "code": "PROFILE_FAILED",
            }

        sec_uid = ""
        nickname = ""
        unique_id = ""
        aweme_id = ""

        if resolved.get("kind") == "aweme":
            aweme_id = str(resolved.get("awemeId") or "")
            detail = await client.fetch_video_detail(aweme_id) if aweme_id else None
            if not detail:
                return {"ok": False, "error": client.last_error or "作品不存在或不可见", "code": "AWEME_NOT_FOUND"}
            author = detail.get("author") or {}
            sec_uid = str(author.get("sec_uid") or "")
            nickname = str(author.get("nickname") or "")
            unique_id = str(author.get("unique_id") or author.get("short_id") or "")
            if not want_comments:
                # 单作品也作为一条作品记录入库
                works = _normalize_works([detail])
                return {
                    "ok": True,
                    "kind": "work",
                    "resolved": {
                        "secUid": sec_uid,
                        "nickname": nickname or works[0]["title"][:20],
                        "uniqueId": unique_id,
                        "awemeId": aweme_id,
                        "display": nickname or aweme_id,
                    },
                    "works": works,
                    "comments": [],
                    "newWorks": len(works),
                    "newComments": 0,
                    "message": f"已抓取作品 1 条",
                }
        elif resolved.get("kind") == "search":
            keyword = str(resolved.get("keyword") or "")
            user, err = await client.resolve_user_identifier(keyword)
            if not user:
                # 开源 exact unique_id 匹配失败时，按昵称兜底（运营常贴昵称而非抖音号）
                user = await _search_user_by_nickname(client, keyword)
            if not user:
                return {"ok": False, "error": err or "未找到匹配用户，请改用主页链接", "code": "USER_NOT_FOUND"}
            sec_uid = str(user.get("sec_uid") or "")
            nickname = str(user.get("nickname") or "")
            unique_id = str(user.get("unique_id") or user.get("short_id") or "")
        else:
            sec_uid = str(resolved.get("secUid") or "")
            profile = await client.fetch_profile(sec_uid) if sec_uid else None
            if profile:
                nickname = str(profile.get("nickname") or "")
                unique_id = str(profile.get("unique_id") or profile.get("short_id") or "")
            if not nickname:
                nickname = resolved.get("display") or sec_uid[:12]

        if want_comments:
            if not aweme_id:
                # 账号型评论监控：先取最新若干作品再拉评论
                if not sec_uid:
                    return {"ok": False, "error": "评论监控需要作品链接或可解析的账号", "code": "NEED_AWEME"}
                pages = max(1, min(3, (int(max_count or 20) + 19) // 20))
                works_raw = await client.fetch_all_video_list(sec_uid, max_pages=pages, count=20)
                works_raw = works_raw[: max(1, min(10, int(max_count or 20)))]
                comments: list[dict] = []
                for item in works_raw:
                    aid = str(item.get("aweme_id") or "")
                    if not aid:
                        continue
                    raw_comments = await client.fetch_all_comments(
                        aid,
                        max_pages=max(1, min(8, int(max_comment_pages or 5))),
                        with_replies=False,
                    )
                    for c in raw_comments:
                        norm = _normalize_comment(c, aid)
                        if norm:
                            comments.append(norm)
                works = _normalize_works(works_raw)
                return {
                    "ok": True,
                    "kind": "comment",
                    "resolved": {
                        "secUid": sec_uid,
                        "nickname": nickname,
                        "uniqueId": unique_id,
                        "display": nickname or unique_id or sec_uid[:12],
                    },
                    "works": works,
                    "comments": comments,
                    "newWorks": len(works),
                    "newComments": len(comments),
                    "message": f"已抓取 {len(works)} 条作品下的 {len(comments)} 条评论",
                }

            raw_comments = await client.fetch_all_comments(
                aweme_id,
                max_pages=max(1, min(15, int(max_comment_pages or 5))),
                with_replies=True,
            )
            comments = [c for c in (_normalize_comment(x, aweme_id) for x in raw_comments) if c]
            if not comments and client.last_error:
                return {
                    "ok": False,
                    "error": f"评论抓取失败：{client.last_error}。平台可能拦截了公开评论接口，请稍后重试",
                    "code": "COMMENTS_BLOCKED",
                    "resolved": {
                        "secUid": sec_uid,
                        "nickname": nickname,
                        "uniqueId": unique_id,
                        "awemeId": aweme_id,
                        "display": nickname or aweme_id,
                    },
                }
            return {
                "ok": True,
                "kind": "comment",
                "resolved": {
                    "secUid": sec_uid,
                    "nickname": nickname,
                    "uniqueId": unique_id,
                    "awemeId": aweme_id,
                    "display": nickname or aweme_id,
                },
                "works": [],
                "comments": comments,
                "newWorks": 0,
                "newComments": len(comments),
                "message": f"已抓取评论 {len(comments)} 条",
            }

        if not sec_uid:
            return {"ok": False, "error": "无法解析创作者 sec_uid", "code": "NO_SEC_UID"}
        limit = max(1, min(50, int(max_count or 20)))
        pages = max(1, min(5, (limit + 19) // 20))
        works_raw = await client.fetch_all_video_list(sec_uid, max_pages=pages, count=20)
        source = "web"
        self_sec = str(self_profile.get("sec_uid") or "")
        # 公开 aweme/post 常被 Argus 403；本账号改走创作者中心接口
        if not works_raw and self_sec and sec_uid == self_sec:
            works_raw = await _fetch_creator_works(cookie, max_pages=max(2, pages))
            source = "creator"
        works = _normalize_works(works_raw)[:limit]
        if not works:
            err = client.last_error or ""
            tip = "平台拦截了公开作品列表"
            if "403" in str(err) or not err:
                tip += "（Argus/403）。可改贴单条作品链接，或对本账号用「同步数据」后监控本号"
            return {
                "ok": False,
                "error": tip,
                "code": "WORKS_BLOCKED",
                "resolved": {
                    "secUid": sec_uid,
                    "nickname": nickname,
                    "uniqueId": unique_id,
                    "display": nickname or unique_id or sec_uid[:12],
                },
            }
        return {
            "ok": True,
            "kind": "work",
            "resolved": {
                "secUid": sec_uid,
                "nickname": nickname,
                "uniqueId": unique_id,
                "display": nickname or unique_id or sec_uid[:12],
            },
            "works": works,
            "comments": [],
            "newWorks": len(works),
            "newComments": 0,
            "source": source,
            "message": f"已抓取作品 {len(works)} 条" + ("" if source == "web" else "（创作者中心）"),
        }


def _read_json(handler: BaseHTTPRequestHandler) -> dict:
    length = int(handler.headers.get("content-length") or 0)
    if length <= 0:
        return {}
    raw = handler.rfile.read(length)
    try:
        return json.loads(raw.decode("utf-8"))
    except Exception:
        return {}


def _send(handler: BaseHTTPRequestHandler, status: int, payload: dict):
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("content-type", "application/json; charset=utf-8")
    handler.send_header("cache-control", "no-store")
    handler.send_header("content-length", str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):  # noqa: A003
        sys.stderr.write("[douyin-bridge] " + (fmt % args) + "\n")

    def do_GET(self):  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path in ("/health", "/api/health"):
            return _send(self, 200, {"ok": True, "engine": "douyin-bridge"})
        if parsed.path.startswith("/api/qr/") and parsed.path.endswith("/poll"):
            sid = parsed.path[len("/api/qr/"):-len("/poll")]
            payload = qr_poll(sid)
            return _send(self, 200 if payload.get("ok", True) or payload.get("status") else 404, payload)
        return _send(self, 404, {"error": "Not Found"})

    def do_POST(self):  # noqa: N802
        parsed = urlparse(self.path)
        body = _read_json(self)
        if parsed.path == "/api/qr/start":
            payload = qr_start()
            return _send(self, 200 if payload.get("ok") else 400, payload)
        if parsed.path == "/api/sync":
            payload = asyncio.run(sync_account(
                cookie=str(body.get("cookie") or ""),
                account_id=str(body.get("accountId") or ""),
                name=str(body.get("name") or ""),
            ))
            return _send(self, 200 if payload.get("ok") else 400, payload)
        if parsed.path == "/api/social":
            kinds = body.get("kinds")
            if not isinstance(kinds, list):
                kinds = None
            payload = asyncio.run(sync_social(
                cookie=str(body.get("cookie") or ""),
                kinds=kinds,
            ))
            return _send(self, 200 if payload.get("ok") else 400, payload)
        if parsed.path == "/api/monitor/scan":
            payload = asyncio.run(monitor_scan(
                cookie=str(body.get("cookie") or ""),
                target=str(body.get("target") or ""),
                monitor_type=str(body.get("type") or body.get("monitorType") or "work"),
                max_count=int(body.get("maxCount") or body.get("recentCount") or 20),
                max_comment_pages=int(body.get("maxCommentPages") or 5),
            ))
            return _send(self, 200 if payload.get("ok") else 400, payload)
        return _send(self, 404, {"error": "Not Found"})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=18911)
    args = parser.parse_args()
    if not UPSTREAM.exists():
        raise SystemExit("缺少 upstream 目录")
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(json.dumps({"ok": True, "host": args.host, "port": args.port}), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
