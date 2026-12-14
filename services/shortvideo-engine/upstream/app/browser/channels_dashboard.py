"""Measured dashboard fields; missing metrics must never become zero."""


def pick(data, *keys):
    if not isinstance(data, dict):
        return None
    return next((data[k] for k in keys if data.get(k) is not None), None)


def number(value):
    if value is None or isinstance(value, bool):
        return None
    try:
        result = int(str(value).replace(",", ""))
        return result if result >= 0 else None
    except (ValueError, TypeError):
        return None


def dashboard_work(item):
    nested = pick(item, "object", "finderObject", "post")
    if isinstance(nested, dict):
        item = {**nested, **item}
    oid = pick(item, "objectId", "object_id", "finderObjectId", "finder_object_id",
               "exportId", "export_id", "id")
    if oid is None or str(oid) == "":
        return None
    desc = pick(item, "objectDesc", "object_desc", "desc", "descriptionInfo")
    title = pick(desc, "description", "shortTitle", "title", "text") or pick(item, "title", "description", "caption")
    media = pick(desc, "media")
    first_media = media[0] if isinstance(media, list) and media and isinstance(media[0], dict) else {}
    cover = (pick(item, "coverUrl", "cover_url", "cover", "thumbUrl", "thumbnail")
             or pick(first_media, "coverUrl", "thumbUrl", "fullCoverUrl"))
    if isinstance(cover, dict):
        cover = pick(cover, "url", "urlDefault", "url_default")
    ts = number(pick(item, "createtime", "createTime", "create_time", "publishTime"))
    return {"id": str(oid), "title": title if isinstance(title, str) else "",
            "createTime": int(ts / 1000) if ts and ts > 1e12 else ts,
            "playCount": number(pick(item, "readCount", "read_count", "playCount", "viewCount")),
            "diggCount": number(pick(item, "likeCount", "like_count", "diggCount")),
            "commentCount": number(pick(item, "commentCount", "comment_count", "commentNum")),
            "shareCount": number(pick(item, "forwardCount", "forward_count", "shareCount")),
            "cover_url": str(cover or ""),
            "status": str(pick(item, "statusText", "auditStatus") or "")}
