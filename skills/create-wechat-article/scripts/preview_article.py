#!/usr/bin/env python3
"""Render a safe, best-effort preview from a completed prefix of article.json.

The final delivery validator remains build_article.py. This renderer deliberately
omits incomplete blocks so a streaming snapshot can never make the preview fail.
"""
import argparse
import json
import sys
from html import escape

from build_article import THEMES, render_body
from component_library import validate_component
from check_html import web_url


TEXT_KINDS = {
    'paragraph', 'intro', 'quote', 'judgment', 'subheading', 'data', 'callout', 'command'
}
ITEM_KINDS = {'list', 'step', 'flow', 'tags'}


def text(value):
    return value if isinstance(value, str) and value.strip() else ''


def list_value(value):
    return value if isinstance(value, list) else []


def safe_paragraph(value):
    if not isinstance(value, dict):
        return None
    kind = value.get('kind', 'paragraph')
    if kind in TEXT_KINDS:
        result = {key: value[key] for key in ('kind', 'text', 'label', 'caption', 'highlights', 'figure_after') if key in value}
        result['kind'] = kind
        result['text'] = text(value.get('text'))
        if not result['text']:
            return None
        if not isinstance(result.get('highlights', []), list):
            result['highlights'] = []
        return result
    if kind in ITEM_KINDS:
        entries = value.get('items')
        if not isinstance(entries, list):
            return None
        entries = [item for item in entries if text(item)]
        if not entries:
            return None
        return {**({key: value[key] for key in ('kind', 'label') if key in value}), 'kind': kind, 'items': entries}
    if kind == 'relation':
        entries = value.get('items')
        if not isinstance(entries, list):
            return None
        entries = [item for item in entries if isinstance(item, dict) and text(item.get('title')) and text(item.get('text'))]
        if not entries:
            return None
        return {**({key: value[key] for key in ('kind', 'label') if key in value}), 'kind': kind, 'items': entries}
    if kind == 'component' and isinstance(value.get('component'), str) and isinstance(value.get('fields'), dict):
        return value
    return None


def safe_component(value, theme):
    if not isinstance(value, dict) or value.get('kind') != 'component':
        return None
    try:
        validate_component(value, theme)
    except (TypeError, ValueError, KeyError):
        return None
    return value


def safe_article(value):
    if not isinstance(value, dict):
        value = {}
    theme = value.get('theme') if value.get('theme') in THEMES else 'green-fishing'
    sections = []
    for section in list_value(value.get('sections')):
        if not isinstance(section, dict):
            continue
        paragraphs = []
        for candidate in list_value(section.get('paragraphs')):
            item = safe_paragraph(candidate)
            if item and item.get('kind') == 'component':
                item = safe_component(item, theme)
            if item:
                paragraphs.append(item)
        heading = text(section.get('heading'))
        if heading or paragraphs:
            sections.append({
                'heading': heading,
                'label': text(section.get('label')),
                'paragraphs': paragraphs or [{'kind': 'paragraph', 'text': '正在生成本章节内容…'}],
            })
    if not sections:
        sections = [{'heading': '', 'paragraphs': [{'kind': 'paragraph', 'text': '正在生成文章内容…'}]}]
    figures = []
    for figure in list_value(value.get('figures')):
        if not isinstance(figure, dict) or not text(figure.get('id')):
            continue
        figure_type = figure.get('type') if figure.get('type') in {'generated', 'network'} else 'generated'
        source = figure.get('source') if isinstance(figure.get('source'), dict) else {}
        inserted_network = (
            figure_type == 'network'
            and figure.get('included_in_article') is True
            and web_url(figure.get('image_url'))
            and all(text(source.get(key)) for key in ('publisher', 'url', 'license'))
            and web_url(source.get('url'))
        )
        figures.append({
            'id': figure['id'],
            'type': 'network' if inserted_network else 'generated',
            'included_in_article': inserted_network,
            'image_url': figure.get('image_url', '') if inserted_network else '',
            'caption': text(figure.get('caption')),
            'source': source if inserted_network else {},
        })
    figure_ids = {figure['id'] for figure in figures}
    for section in sections:
        for paragraph in section['paragraphs']:
            if paragraph.get('figure_after') not in figure_ids:
                paragraph.pop('figure_after', None)
    return {
        'user_theme': text(value.get('user_theme')) or '公众号文章',
        'title': text(value.get('title')) or '正在生成文章',
        'subtitle': text(value.get('subtitle')),
        'summary': text(value.get('summary')) or '正在生成文章摘要…',
        'theme': theme,
        'rendering': {
            key: setting if isinstance(setting := value.get('rendering', {}).get(key), bool) else True
            for key in ('auto_cover', 'auto_toc', 'auto_chapter_headings')
        } if isinstance(value.get('rendering'), dict) else {},
        'opening_components': [item for item in (safe_component(item, theme) for item in list_value(value.get('opening_components'))) if item],
        'sections': sections,
        'figures': figures,
        'sources': [],
    }


def render_preview(value):
    article = safe_article(value)
    refs = [paragraph['figure_after'] for section in article['sections'] for paragraph in section['paragraphs'] if paragraph.get('figure_after')]
    body = render_body(article, refs)
    theme = THEMES[article['theme']]
    return (
        '<!doctype html><html lang="zh-CN" data-theme="' + escape(article['theme'], quote=True) + '">'
        '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        '<title>' + escape(article['title']) + '</title>'
        '<style>html,body{margin:0;background:' + theme['light'] + ';}body{min-width:320px;}img{max-width:100%;height:auto;}</style>'
        '</head><body>' + body + '</body></html>'
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--json', required=True, help='JSON object or - for stdin')
    args = parser.parse_args()
    try:
        raw = sys.stdin.read() if args.json == '-' else open(args.json, encoding='utf-8').read()
        print(render_preview(json.loads(raw)), end='')
    except (OSError, UnicodeError, TypeError, ValueError, KeyError) as exc:
        parser.exit(1, '预览生成失败：{}\n'.format(exc))


if __name__ == '__main__':
    main()
