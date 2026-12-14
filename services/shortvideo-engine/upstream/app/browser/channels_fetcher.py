"""视频号 Web 抓取(浏览器自动化 + 拦截 mmfinderassistant-bin 响应),对标 ks_fetcher.py。

视频号创作者助手(channels.weixin.qq.com)所有数据都打在
`cgi-bin/mmfinderassistant-bin/*` 这组 POST 接口上,依赖 `_finder_auth` 登录态。
用账号持久 profile 打开助手页,拦截它自身发出的响应即可拿到本账号数据(免签名):
  - 打开 /platform            -> auth/get_auth_info / auth/auth_data(本账号资料)
  - 打开 /platform/post/list  -> post/post_list(本账号作品 + 统计)
  - 打开作品评论管理           -> comment/*(评论)

⚠️ 视频号只有「本账号」数据,没有对外公开作品接口 —— 不支持监控别人。
⚠️ 接口路径 / 响应字段需用真实账号校准:所有函数拿不到数据时会打印 [channels_*]
   api_seen 诊断(看到的 mmfinderassistant 接口清单 + 样本),照它把下面的 *_API
   常量和 _dig_* 候选键固化即可(与项目 README 的「接口标定」流程一致)。
"""
from __future__ import annotations

import json
from typing import Dict, List, Optional, Set, Tuple

from .identity import Identity
from .manager import BrowserManager

BASE = "https://channels.weixin.qq.com"
PLATFORM_URL = BASE + "/platform"
# 视频和图文在助手里是两个独立路由，且都会请求 post/post_list，只是
# userpageType 分别为 Video(11) / Photo(10)。只打开 /post/list 会漏掉
# 账号的全部图文作品。
POST_VIDEO_LIST_URL = BASE + "/platform/post/list"
POST_IMAGE_LIST_URL = BASE + "/platform/post/finderNewLifePostList"
POST_LIST_URL = POST_VIDEO_LIST_URL  # 向后兼容旧引用
POST_LIST_URLS = (POST_VIDEO_LIST_URL, POST_IMAGE_LIST_URL)

# 拦截用的接口 URL 片段(子串匹配;micro/content、micro/statistic 前缀也一并覆盖)
AUTH_API = "mmfinderassistant-bin/auth/"          # get_auth_info / auth_data
POST_LIST_API = "mmfinderassistant-bin/post/post_list"
STAT_API = "mmfinderassistant-bin/statistic/post_list"
WORKS_APIS = (POST_LIST_API, STAT_API)
COMMENT_API = "mmfinderassistant-bin/comment/"


def _rf(d: dict, *keys, default=""):
    for k in keys:
        v = (d or {}).get(k)
        if v not in (None, "", [], {}):
            return v
    return default


def _dig_data(data: dict) -> dict:
    """mmfinderassistant 统一包一层 {errCode, data:{...}};取出 data。"""
    if not isinstance(data, dict):
        return {}
    d = data.get("data")
    return d if isinstance(d, dict) else data


async def _response_json(resp):
    """Read Creator Center responses with a text fallback for nonstandard JSON."""
    try:
        return await resp.json(), ""
    except Exception as first_error:
        raw = ""
        try:
            raw = await resp.text()
            cleaned = raw.lstrip("\ufeff\r\n \t")
            if cleaned.startswith(")]}'"):
                cleaned = cleaned.split("\n", 1)[1] if "\n" in cleaned else ""
            return json.loads(cleaned), f"json_fallback:{type(first_error).__name__}"
        except Exception as second_error:
            content_type = ""
            try:
                content_type = str((await resp.all_headers()).get("content-type", ""))
            except Exception:
                pass
            sample = ""
            try:
                sample = (raw if isinstance(raw, str) else "")[:160].replace("\r", " ").replace("\n", " ")
            except Exception:
                pass
            return None, (f"json_failed:{type(first_error).__name__}/{type(second_error).__name__} "
                          f"status={resp.status} content_type={content_type!r} "
                          f"body_len={len(raw) if isinstance(raw, str) else 0} sample={sample!r}")


def _dig_posts(data: dict) -> list:
    """从视频号响应中找作品数组。

    接口在不同账号/版本下会把列表包在 data、result、postList 等多层
    对象中，不能只依赖一个固定字段名。
    """
    d = _dig_data(data)
    names = {"list", "post_list", "postList", "object_list", "objectList",
             "feeds", "posts", "items", "itemsList", "contentList",
             "finderObjectList", "finder_object_list"}

    def walk(value, depth=0, allow_generic_id=False):
        if depth > 7:
            return []
        if isinstance(value, list):
            # Prefer arrays whose entries look like finder objects. This avoids
            # accidentally treating pagination/label arrays as works.
            if any(isinstance(item, dict) and (
                    any(key in item for key in (
                        "objectId", "object_id", "finderObjectId", "exportId",
                        "export_id", "object"))
                    or (allow_generic_id and "id" in item))
                   for item in value):
                return value
            for item in value:
                found = walk(item, depth + 1, allow_generic_id)
                if found:
                    return found
            return []
        if not isinstance(value, dict):
            return []
        for key, child in value.items():
            if key in names and isinstance(child, list):
                found = walk(child, depth + 1, True)
                if found:
                    return found
        for child in value.values():
            found = walk(child, depth + 1)
            if found:
                return found
        return []

    return walk(d)


def _dig_comments(data: dict) -> list:
    d = _dig_data(data)
    for key in ("comment", "comments", "commentList", "list", "root_comments"):
        v = d.get(key)
        if isinstance(v, list):
            return v
    return []


def _obj_id(it: dict) -> str:
    nested = _rf(it, "object", "finderObject", "post", default=None)
    if isinstance(nested, dict):
        it = {**nested, **it}
    return str(_rf(it, "objectId", "object_id", "finderObjectId", "finder_object_id",
                   "exportId", "export_id", "id", default="") or "")


async def fetch_channels_self_profile(mgr: BrowserManager, identity: Identity,
                                      block_media: bool = False
                                      ) -> Tuple[dict, str]:
    """拿登录账号(视频号)的资料。打开助手首页,拦截 auth/get_auth_info(或 auth_data)。
    返回 (finder info dict, error);error == "logged_out" 表示登录态失效。"""
    result: dict = {}
    error = ""
    api_seen: list = []
    page = await mgr.new_page(identity, block_media)

    async def on_response(resp):
        nonlocal result
        url = resp.url
        if "mmfinderassistant-bin" in url and len(api_seen) < 40:
            p = url.split("?")[0].split("mmfinderassistant-bin")[-1]
            api_seen.append(f"{resp.status} {p}")
        if AUTH_API not in url:
            return
        try:
            data = await resp.json()
        except Exception:
            return
        d = _dig_data(data)
        # finder 信息可能在 data.finderUser / data.finder / data 本身
        finder = _rf(d, "finderUser", "finder", "finderInfo", default=None) or d
        if isinstance(finder, dict) and (finder.get("nickname") or finder.get("nickName")):
            result = d       # 交 parse_self_user 归一(它会再兜底找 finderUser)

    page.on("response", on_response)
    final_url = ""
    has_login_btn = None
    try:
        await page.goto(PLATFORM_URL, wait_until="domcontentloaded", timeout=30000)
        await page.wait_for_timeout(3500)
        final_url = page.url
        if "/login" in final_url or "login.html" in final_url:
            error = "logged_out"
        try:
            has_login_btn = await page.get_by_text(
                "登录", exact=True).first.is_visible(timeout=1200)
        except Exception:
            has_login_btn = None
        if has_login_btn is True:
            result = {}
            error = "logged_out"
    except Exception as e:
        error = f"{e!r}"
    finally:
        try:
            await page.close()
        except Exception:
            pass

    if not result and not error:
        error = "no_profile_data"
    if not result:
        print(f"[channels_self_profile] err={error} final_url={final_url} login_btn={has_login_btn} "
              f"api_seen({len(api_seen)})={api_seen[:40]}")
    return result, error


async def fetch_channels_works(mgr: BrowserManager, identity: Identity,
                               known_ids: Set[str], max_scrolls: int = 8,
                               settle_ms: int = 1800, block_media: bool = True,
                               diagnostics: Optional[dict] = None
                               ) -> Tuple[List[dict], Optional[dict], str]:
    """依次打开视频号助手的视频/图文管理页，拦截 post/post_list 收集作品。
    返回 (新作品列表, author(视频号无独立 author,返回 None), error)。"""
    collected: Dict[str, dict] = {}
    error = ""
    api_seen: list = []
    sample: list = []
    works_response_count = 0
    post_totals: list = []
    post_errors: list = []
    works_api_seen: list = []
    route_counts = {}
    route_totals = {}
    current_route = ""
    page = await mgr.new_page(identity, block_media)

    async def on_response(resp):
        nonlocal works_response_count
        url = resp.url
        lowered_url = url.lower()
        is_finder_api = "mmfinderassistant-bin" in lowered_url
        if is_finder_api and len(api_seen) < 80:
            p = url.split("?")[0].split("mmfinderassistant-bin")[-1]
            api_seen.append(f"{resp.status} {p}")
        api_path = next((api for api in WORKS_APIS if api in lowered_url), None)
        if not api_path:
            return
        works_response_count += 1
        if len(works_api_seen) < 30:
            works_api_seen.append(f"{resp.status} {url.split('?')[0]}")
        data, read_error = await _response_json(resp)
        if read_error.startswith("json_failed:"):
            post_errors.append(read_error)
            return
        if data is None:
            return
        d = _dig_data(data)
        total = _rf(d, "totalCount", "total_count", default=None)
        if total is not None:
            post_totals.append(total)
        err_code = _rf(data, "errCode", "err_code", default=0)
        if err_code not in (0, "0", None, ""):
            post_errors.append(str(err_code))
            return
        posts = _dig_posts(data)
        # Endpoint names have changed across Creator Center releases. Inspect
        # every first-party API response and accept only rows with work IDs.
        if posts:
            route_counts.setdefault(current_route, set()).update(
                _obj_id(it) for it in posts
                if isinstance(it, dict) and _obj_id(it))
            try:
                if total is not None:
                    route_totals[current_route] = int(total)
            except (ValueError, TypeError):
                pass
        for it in posts:
            if not isinstance(it, dict):
                continue
            oid = _obj_id(it)
            if not oid:
                continue
            # 统计接口的项可能只带增量字段:与已收集项浅合并
            if oid in collected:
                collected[oid].update(it)
            else:
                collected[oid] = it
            if not sample:
                sample.append(str(it)[:1200])

    page.on("response", on_response)

    async def inspect_page() -> str:
        try:
            return await page.evaluate("""() => JSON.stringify({
              title: document.title,
              url: location.href,
              text: (document.body?.innerText || '').slice(0, 1800),
              links: [...document.querySelectorAll('a')].map(a => ({text:(a.innerText||a.getAttribute('aria-label')||'').trim(),href:a.href})).filter(a=>a.text||/post|manage|content/i.test(a.href)).slice(0,50),
              buttons: [...document.querySelectorAll('button,[role=button]')].map(a => (a.innerText||a.getAttribute('aria-label')||'').trim()).filter(Boolean).slice(0,50),
              frames: [...document.querySelectorAll('iframe')].map(f=>({title:f.title,src:f.src})).slice(0,20)
            })""")
        except Exception as exc:
            return f"inspect_failed:{type(exc).__name__}"

    async def open_works_page(image: bool) -> str:
        """Enter the SPA's work manager through its UI before using a URL fallback."""
        labels = ("图文", "作品", "内容", "管理") if image else ("视频", "作品", "内容", "管理")
        for root in [page, *page.frames]:
            for label in labels:
                try:
                    loc = root.get_by_text(label, exact=False).first
                    if await loc.is_visible(timeout=500):
                        before = works_response_count
                        await loc.click(timeout=1800)
                        for _ in range(16):
                            await page.wait_for_timeout(500)
                            if works_response_count > before or "/post/" in page.url or "finderNewLifePostList" in page.url:
                                break
                        if works_response_count > before or "/post/" in page.url or "finderNewLifePostList" in page.url:
                            return page.url
                except Exception:
                    continue
        return ""

    final_url = ""
    final_urls: list = []
    navigation_errors: list = []
    try:
        # 视频和图文是两套列表。即使第一套已经遇到 known_ids，也必须继续打开
        # 第二套，否则“只有图文”的账号会被误判为没有作品。
        await page.goto(PLATFORM_URL, wait_until="domcontentloaded", timeout=30000)
        await page.wait_for_timeout(settle_ms)
        page_inspection = await inspect_page()
        for index, list_url in enumerate(POST_LIST_URLS):
            current_route = list_url
            try:
                opened_url = await open_works_page(index == 1)
                if not opened_url:
                    await page.goto(list_url, wait_until="domcontentloaded", timeout=30000)
                    await page.wait_for_timeout(settle_ms)
                stagnant = 0
                for _ in range(max_scrolls):
                    before = len(collected)
                    try:
                        await page.mouse.wheel(0, 4000)
                    except Exception:
                        pass
                    await page.wait_for_timeout(settle_ms)
                    if len(collected) == before:
                        stagnant += 1
                        if stagnant >= 2:
                            break
                    else:
                        stagnant = 0
                final_url = page.url
                final_urls.append(final_url)
            except Exception as e:
                navigation_errors.append(f"{list_url}: {e!r}")
                continue

        if not collected:
            print(f"[channels_works] page_inspection={page_inspection}")
            if any("/login" in u or "login.html" in u for u in final_urls):
                error = "logged_out:登录态失效,请重新登录"
            elif (works_response_count and post_totals
                  and all(str(n) in ("0", "0.0") for n in post_totals)):
                error = "当前账号没有已发布的视频或图文作品"
            elif any("/platform" in u and "/post/" not in u for u in final_urls):
                error = "视频号助手作品管理页被重定向回首页；请检查当前账号的创作者助手会话和作品管理权限"
            elif works_response_count:
                error = "作品列表接口已响应，但响应中没有可识别的作品 ID；请查看作品接口诊断日志"
            elif api_seen:
                error = "已访问视频号助手，但未触发作品列表接口；作品管理页面路由可能已变化"
            elif navigation_errors:
                error = "打开作品页失败: " + "; ".join(navigation_errors)
            else:
                error = "未拦截到作品数据(视频号只支持本账号;或未登录/页面改版)"
    finally:
        try:
            await page.close()
        except Exception:
            pass

    if not collected:
        print(f"[channels_works] final_urls={final_urls or [final_url]} "
              f"works_responses={works_response_count} totals={post_totals} "
              f"works_errors={post_errors} works_api_seen={works_api_seen} "
              f"api_seen({len(api_seen)})={api_seen[:80]}")
    elif sample:
        print(f"[channels_works] sample={sample[0]}")

    new_items = [it for oid, it in collected.items() if oid not in known_ids]
    if diagnostics is not None:
        complete = not navigation_errors and not post_errors and all(
            route in route_totals and route in route_counts
            and len(route_counts[route]) >= route_totals[route]
            for route in POST_LIST_URLS)
        diagnostics.update(
            complete=complete,
            totalCount=(sum(route_totals.values())
                        if len(route_totals) == len(POST_LIST_URLS) else None),
            routes={route: {"read": len(route_counts.get(route, set())),
                            "total": route_totals.get(route)}
                    for route in POST_LIST_URLS},
            finalUrls=final_urls,
            worksApiSeen=works_api_seen,
            apiSeen=api_seen,
        )
        if complete and not collected:
            error = ""
    return new_items, None, error


async def fetch_channels_comments(mgr: BrowserManager, identity: Identity,
                                  object_id: str, known_cids: Set[str],
                                  max_scrolls: int = 6, settle_ms: int = 1600,
                                  block_media: bool = True
                                  ) -> Tuple[List[dict], str]:
    """打开某条本账号作品的评论管理,拦截 comment 接口收集评论。
    返回 (新评论原始列表, error)。⚠️ 评论管理页 URL 需校准(下面用 query 传 objectId 兜底)。"""
    collected: Dict[str, dict] = {}
    error = ""
    api_seen: list = []
    page = await mgr.new_page(identity, block_media)

    async def on_response(resp):
        url = resp.url
        if "mmfinderassistant-bin" in url and len(api_seen) < 40:
            p = url.split("?")[0].split("mmfinderassistant-bin")[-1]
            api_seen.append(f"{resp.status} {p}")
        if COMMENT_API not in url:
            return
        try:
            data = await resp.json()
        except Exception:
            return
        for c in _dig_comments(data):
            cid = str(_rf(c, "commentId", "comment_id", "id", default="") or "")
            if cid:
                collected[cid] = c

    page.on("response", on_response)
    try:
        # 评论管理页路径未定,先落作品管理页(其内可展开评论),URL 需真机校准
        await page.goto(f"{POST_LIST_URL}?objectId={object_id}",
                        wait_until="domcontentloaded", timeout=30000)
        await page.wait_for_timeout(settle_ms)
        stagnant = 0
        for _ in range(max_scrolls):
            before = len(collected)
            try:
                await page.mouse.wheel(0, 3000)
            except Exception:
                pass
            await page.wait_for_timeout(settle_ms)
            if len(collected) == before:
                stagnant += 1
                if stagnant >= 2:
                    break
            else:
                stagnant = 0
    except Exception as e:
        error = f"打开评论页失败: {e!r}"
    finally:
        try:
            await page.close()
        except Exception:
            pass

    if not collected and not error:
        error = "未拦截到评论(评论管理页 URL 需校准,见 api_seen 日志)"
        print(f"[channels_comments] object_id={object_id} "
              f"api_seen({len(api_seen)})={api_seen[:40]}")
    new = [c for cid, c in collected.items() if cid not in known_cids]
    return new, error


# 视频号评论回复输入框/发送按钮选择器(评论管理页,需校准)
_COMMENT_INPUT = [
    'textarea[placeholder*="回复"]',
    'div[contenteditable="true"][placeholder*="评论"]',
    '.comment-reply-input textarea',
    'textarea',
]
_COMMENT_SUBMIT = [
    'button:has-text("发送")',
    'button:has-text("回复")',
    '.weui-desktop-btn_primary',
]


async def post_channels_comment(mgr: BrowserManager, identity: Identity, object_id: str,
                                content: str, reply_to_text: str = "", headed: bool = True,
                                settle_ms: int = 1800, timeout_ms: int = 12000
                                ) -> Tuple[bool, str]:
    """在视频号评论管理页回复本账号作品的评论。
    ⚠️ 视频号「主动去别人作品下评论」在助手端不可行 —— 只支持回复自己作品的评论(auto_reply)。
    选择器需校准,集中在 _COMMENT_INPUT / _COMMENT_SUBMIT。返回 (ok, error)。"""
    content = (content or "").strip()
    if not content:
        return False, "空文案"
    ctx = None
    if headed:
        ctx = await mgr.open_headed(identity)
        page = await ctx.new_page()
    else:
        page = await mgr.new_page(identity, block_media=False)
    try:
        await page.goto(f"{POST_LIST_URL}?objectId={object_id}",
                        wait_until="domcontentloaded", timeout=30000)
        await page.wait_for_timeout(settle_ms)
        if "/login" in page.url or "login.html" in page.url:
            return False, "logged_out:视频号未登录,无法回复评论"

        editor = None
        for sel in _COMMENT_INPUT:
            loc = page.locator(sel).first
            try:
                if await loc.count():
                    editor = loc
                    break
            except Exception:
                continue
        if editor is None:
            return False, "未找到评论回复框(评论管理页选择器需校准)"
        await editor.click(timeout=timeout_ms)
        await page.keyboard.type(content, delay=40)
        await page.wait_for_timeout(500)
        sent = False
        for sel in _COMMENT_SUBMIT:
            try:
                btn = page.locator(sel).first
                if await btn.count() and await btn.is_enabled():
                    await btn.click(timeout=3000)
                    sent = True
                    break
            except Exception:
                continue
        if not sent:
            return False, "未找到发送按钮(选择器需校准)"
        await page.wait_for_timeout(1500)
        return True, ""
    except Exception as e:
        return False, f"回复评论异常: {e!r}"
    finally:
        try:
            if ctx is not None:
                await ctx.close()
            else:
                await page.close()
        except Exception:
            pass
