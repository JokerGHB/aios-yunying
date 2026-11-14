#!/usr/bin/env python3
"""Compile every reference HTML component into an explicit, escaped content template.

Public paragraph shape: {kind: component, component: <id>, fields: {slots: [...],
urls: {url_1: ...}, sources: {url_1: {publisher, url, license}}, alt: {...}}}.
No reference prose, demo values, brand, date, or CTA is silently copied to articles.
"""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import re

from check_html import check, web_url

ROOT = Path(__file__).resolve().parents[1] / 'references' / 'themes'
THEME_FILES = {
    'onlygreen': 'theme-zhici-qinglv', 'green-fishing': 'theme-moyu-green',
    'red-white': 'theme-red-white', 'graphite-minimal': 'theme-graphite-minimal',
    '留白禅意': 'theme-zen-whitespace', 'green-review': 'theme-moyu-ticket',
    'olive-notes': 'theme-olive-journal', 'silver-blue': 'theme-silver-blue',
    'deep-blue-tech': 'theme-deep-blue-tech',
    **{name: name for name in ('theme-mist-slate', 'theme-cinnabar-paper',
       'theme-electric-indigo', 'theme-dusty-rose', 'theme-tundra-clay',
       'theme-dusty-plum', 'theme-cyber-neon', 'theme-sakura')},
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


class Node:
    def __init__(self, tag, attrs=None):
        self.tag, self.attrs, self.children = tag, dict(attrs or []), []


class TemplateParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node('root')
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in {'img', 'br', 'hr', 'input', 'meta', 'link'}:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in {'img', 'br', 'hr', 'input', 'meta', 'link'}:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                self.stack = self.stack[:index]
                break

    def handle_data(self, text):
        if text.strip():
            self.stack[-1].children.append(text)


def _extract(path):
    text = path.read_text(encoding='utf-8')
    blocks = list(re.finditer(r'```html[^\n]*\n(.*?)```', text, re.S))
    if path.stem == 'theme-deep-blue-tech':
        marks = list(re.finditer(r'<!--\s*组件[：:]\s*(.*?)\s*-->', text))
        for index, mark in enumerate(marks):
            end = marks[index + 1].start() if index + 1 < len(marks) else text.find('\n## 三、', mark.end())
            raw = text[mark.end():end if end >= 0 else len(text)]
            raw = re.split(r'\n#{2,3} ', raw)[0]
            yield mark.group(1), raw.strip(), text[:mark.start()].count('\n') + 1
    else:
        for block in blocks:
            prefix = text[:block.start()]
            headings = re.findall(r'^#{2,4}\s+(.+)$', prefix, re.M)
            yield headings[-1] if headings else path.stem, block.group(1).strip(), prefix.count('\n') + 1


def _compile(path):
    result = {}
    for index, (name, raw, line) in enumerate(_extract(path), 1):
        parser = TemplateParser()
        parser.feed(raw)
        slots, urls, adaptations = [], {}, set()
        def visit(node, parent_tag='root'):
            if isinstance(node, str):
                slot = len(slots)
                slots.append(node)
                return ('slot', slot, parent_tag)
            if node.tag in {'script', 'style'}:
                adaptations.add('drop-' + node.tag)
                return None
            attrs = dict(node.attrs)
            if node.tag == 'img':
                key = 'url_' + str(len(urls) + 1)
                urls[key] = {'attribute': 'src', 'example': attrs.get('src', ''), 'alt': attrs.get('alt', '')}
                attrs = {'url_key': key, 'style': attrs.get('style', '')}
            elif node.tag == 'a' and 'href' in attrs:
                key = 'url_' + str(len(urls) + 1)
                urls[key] = {'attribute': 'href', 'example': attrs['href']}
                attrs['url_key'] = key
                adaptations.add('link-to-text')
            if node.tag not in {'root', 'section', 'p', 'span', 'strong', 'img', 'br', 'a'}:
                adaptations.add('convert-' + node.tag)
            if node.tag in {'table', 'thead', 'tbody', 'tr', 'td', 'th'}:
                adaptations.add('table-to-flex-rows')
            if node.tag in {'svg', 'path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line'}:
                adaptations.add('svg-geometry-to-text-layout')
            if node.tag.startswith('mp-') or node.tag == 'video':
                adaptations.add('video-to-text-placeholder')
            style = attrs.get('style', '') or ''
            if re.search(r'(?:position|gap|float)\s*:', style):
                adaptations.add('remove-position-gap-float')
            return (node.tag, attrs, [child for child in (visit(c, node.tag) for c in node.children) if child is not None])
        tree = visit(parser.root)
        component_id = path.stem + '-{:03d}'.format(index)
        result[component_id] = {
            'id': component_id, 'name': name, 'source': path.name,
            'line': line, 'block_index': index, 'slots': slots, 'url_slots': urls,
            'template': tree, 'adaptations': sorted(adaptations),
            'assembly': bool(re.search(r'骨架|完整文章模板', name)),
        }
    return result


COMMON_COMPONENTS = _compile(ROOT / 'common-components.md')
COMPONENTS = {theme: {**_compile(ROOT / (stem + '.md')), **COMMON_COMPONENTS}
              for theme, stem in THEME_FILES.items()}


def _entry(paragraph, theme_id=None):
    require(isinstance(paragraph, dict), '组件段落必须是对象')
    require(paragraph.get('kind') == 'component', '组件kind必须是component')
    component_id = paragraph.get('component')
    require(isinstance(component_id, str), 'component必须为组件ID')
    if theme_id is not None:
        require(theme_id in COMPONENTS, '未知组件主题')
        require(component_id in COMPONENTS[theme_id], '组件不属于当前主题：' + component_id)
        return COMPONENTS[theme_id][component_id]
    for entries in COMPONENTS.values():
        if component_id in entries:
            return entries[component_id]
    raise ValueError('未知组件：' + component_id)


def validate_component(paragraph, theme_id=None):
    entry = _entry(paragraph, theme_id)
    fields = paragraph.get('fields')
    require(isinstance(fields, dict), '组件fields必须是对象')
    require(set(fields) <= {'slots', 'urls', 'sources', 'alt'}, '组件fields包含不支持的字段')
    slots = fields.get('slots')
    require(isinstance(slots, list) and len(slots) == len(entry['slots']),
            '组件slots须逐项提供全部{}个文字槽'.format(len(entry['slots'])))
    require(all(isinstance(value, str) for value in slots), '组件slots必须全为文字，可用空字符串删除可选文案')
    for key in ('urls', 'sources', 'alt'):
        require(isinstance(fields.get(key, {}), dict), '组件' + key + '必须为对象')
    require(all(isinstance(value, str) for value in fields.get('urls', {}).values()), '组件URL槽必须为文字')
    require(all(isinstance(value, dict) for value in fields.get('sources', {}).values()), '组件出处槽必须为对象')
    urls, sources = fields.get('urls', {}), fields.get('sources', {})
    require(set(urls) <= set(entry['url_slots']), '组件包含未知URL槽')
    require(set(sources) <= set(entry['url_slots']), '组件包含未知出处槽')
    require(set(fields.get('alt', {})) <= set(entry['url_slots']), '组件包含未知alt槽')
    require(all(isinstance(value, str) for value in fields.get('alt', {}).values()), 'alt必须是文字')
    for key, info in entry['url_slots'].items():
        value = urls.get(key)
        if value is None or value == '':
            continue  # Missing media becomes a visible placeholder, never an invented URL.
        require(web_url(value), '组件URL必须为真实HTTP(S)网址')
        if info['attribute'] == 'src':
            source = sources.get(key)
            require(isinstance(source, dict), '组件图片必须提供出处')
            for attr in ('publisher', 'url', 'license'):
                require(isinstance(source.get(attr), str) and bool(source[attr].strip()), '图片出处缺少' + attr)
            require(web_url(source['url']), '图片出处必须为HTTP(S)网址')


def _style(value):
    result = []
    for declaration in value.split(';'):
        key, sep, val = declaration.partition(':')
        key, val = key.strip().lower(), val.strip()
        if not sep or not key or not val:
            continue
        if key in {'position', 'float', 'gap', 'row-gap', 'column-gap', 'left', 'right', 'top', 'bottom', 'z-index'}:
            continue
        if key.startswith('animation') or re.search(r'url\s*\(|expression\s*\(|@', val, re.I):
            continue
        if key == 'display' and val in {'grid', 'inline-grid'}:
            val = 'block'
        result.append(key + ':' + val)
    return ';'.join(result) + (';' if result else '')


def render_component(paragraph, theme):
    theme_id = theme.get('id')
    validate_component(paragraph, theme_id)
    entry, fields = _entry(paragraph, theme_id), paragraph['fields']
    slots, urls = fields['slots'], fields.get('urls', {})
    # Common templates are examples in red-white; substitute only their known palette.
    palette = {'#DC2626': theme['main'], '#FEF2F2': theme['light'],
               '#FEE2E2': theme['muted'], '#991B1B': theme['deep']}
    def render(tree):
        if tree[0] == 'slot':
            value = slots[tree[1]]
            if not value:
                return ''
            safe = '<span leaf="">' + escape(value) + '</span>'
            return safe if tree[2] == 'span' else '<span>' + safe + '</span>'
        original, attrs, children = tree
        if original == 'root':
            return ''.join(render(child) for child in children)
        if original == 'img':
            key = attrs['url_key']
            if not urls.get(key):
                return '<span style="display:block;margin:12px 0;text-align:center;font-size:12px;color:' + theme.get('text', '#6B7280') + ';">' + '<span leaf="">待补图片素材</span></span>'
            image = '<img src="' + escape(urls[key], quote=True) + '" alt="' + escape(fields.get('alt', {}).get(key, ''), quote=True) + '" style="max-width:100%;height:auto;display:block;margin:0 auto;">'
            publisher = fields['sources'][key]['publisher']
            return image + '<span style="display:block;margin:6px 0;font-size:11px;"><span leaf="">图源：' + escape(publisher) + '</span></span>'
        if original == 'br':
            return '<br>'
        tag = original
        style = _style(attrs.get('style', '') or '')
        if entry['source'] == 'common-components.md':
            for before, after in palette.items():
                style = style.replace(before, after)
        if original in {'thead', 'tbody', 'table', 'figure', 'div', 'ul', 'svg', 'mp-common-videosnap'}:
            tag = 'section'
        elif original == 'tr':
            tag, style = 'section', style + 'display:flex;align-items:stretch;'
        elif original in {'td', 'th'}:
            tag, style = 'section', style + 'flex:1;min-width:0;overflow-wrap:anywhere;'
            if original == 'th':
                style += 'font-weight:700;'
        elif original in {'h3', 'h4', 'figcaption', 'li', 'text', 'tspan'}:
            tag = 'p'
        elif original == 'hr':
            tag, style = 'p', style + 'border-top:1px solid ' + theme['border'] + ';'
        elif original in {'a', 'code', 'u'}:
            tag = 'span'
            if original == 'code':
                style += "font-family:Consolas,Monaco,monospace;white-space:pre-wrap;"
            elif original == 'u':
                style += 'text-decoration:underline;'
        elif original not in {'section', 'p', 'span', 'strong'}:
            # SVG geometric primitives have no safe counterpart; retain text and surrounding layout.
            tag = 'span'
        if tag == 'p' and re.search(r'正文段落|richtext-paragraph', entry['name']):
            style = re.sub(r'font-size:[^;]+;', '', style)
            style += 'font-size:14px;line-height:1.9;text-indent:2em;'
        if tag == 'p' and re.search(r'代码|命令|Prompt|prompt-block|cmd-block', entry['name'], re.I):
            style += 'white-space:pre-wrap;overflow-wrap:anywhere;'
        content = ''.join(render(child) for child in children)
        if not content:
            if 'height:' in style or 'border-' in style or 'background:' in style:
                content = '<span leaf=""><br></span>'
            else:
                return ''
        return '<' + tag + (' style="' + escape(style, quote=True) + '"' if style else '') + '>' + content + '</' + tag + '>'
    html = '<section style="margin:0 0 20px;">' + render(entry['template']) + '</section>'
    errors = check(html)
    require(not errors, '组件结构检查失败：' + '；'.join(errors))
    return html


def component_texts(paragraph):
    validate_component(paragraph)
    return list(paragraph['fields']['slots'])


def render_component_markdown(paragraph):
    entry = _entry(paragraph)
    fields = paragraph['fields']
    lines = [value for value in component_texts(paragraph) if value]
    for key, info in entry['url_slots'].items():
        url = fields.get('urls', {}).get(key)
        if url:
            if info['attribute'] == 'src':
                lines.extend(['![' + fields.get('alt', {}).get(key, '') + '](' + url + ')'])
                source = fields['sources'][key]
                lines.extend(['图源：' + source['publisher'] + ' ' + source['url'], '许可说明：' + source['license']])
            else:
                lines.append('原始链接：' + url)
        elif info['attribute'] == 'src':
            lines.append('（待补图片素材）')
    return lines + ['']


def sample_component(theme_id, component_id):
    """Offline specimen data only; never use sample text as article defaults."""
    entry = COMPONENTS[theme_id][component_id]
    slots = []
    for index, value in enumerate(entry['slots'], 1):
        if not re.search(r'[\w\u3400-\u9fff]', value):
            slots.append(value)
        else:
            slots.append('演示文案' + str(index))
    return {'kind': 'component', 'component': component_id,
            'fields': {'slots': slots, 'urls': {}, 'sources': {}}}


def main():
    import argparse
    import json
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    listing = commands.add_parser('list', help='列出当前主题的全部组件与文字槽数量')
    listing.add_argument('--theme', choices=THEME_FILES, required=True)
    describe = commands.add_parser('describe', help='查看单组件槽位及填写结构')
    describe.add_argument('component')
    describe.add_argument('--theme', choices=THEME_FILES, required=True)
    args = parser.parse_args()
    if args.command == 'list':
        result = [{'id': key, 'name': item['name'], 'source': item['source'],
                   'line': item['line'], 'slots': len(item['slots']),
                   'url_slots': item['url_slots'], 'assembly': item['assembly']}
                  for key, item in COMPONENTS[args.theme].items()]
    else:
        require(args.component in COMPONENTS[args.theme], '组件不属于所选主题')
        entry = COMPONENTS[args.theme][args.component]
        result = {key: value for key, value in entry.items() if key != 'template'}
        result['source_path'] = str(ROOT / entry['source'])
        result['slot_help'] = [{'index': i, 'reference_text': value}
                               for i, value in enumerate(entry['slots'])]
        result['input'] = sample_component(args.theme, args.component)
        result['notice'] = 'input只为演示；真实文章须自行填写全部slots。图片URL提供sources中的publisher/url/license；缺图保留空URL并显示待补素材。'
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
