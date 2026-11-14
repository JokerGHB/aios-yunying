#!/usr/bin/env python3
"""校验公众号正文片段，不用于包含工具栏和脚本的预览外壳。"""
import argparse
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit


def web_url(value):
    if not isinstance(value, str) or re.search(r'[\s<>"\x00-\x1f]', value):
        return False
    try:
        parts = urlsplit(value)
        return (parts.scheme.lower() in ('http', 'https') and bool(parts.hostname)
                and parts.username is None and parts.password is None)
    except ValueError:
        return False


class BodyChecker(HTMLParser):
    ALLOWED = {'section', 'p', 'span', 'strong', 'img', 'a', 'br'}
    VOID = {'img', 'br'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []
        self.roots = 0

    def error(self, message):
        self.errors.append('第{}行：{}'.format(self.getpos()[0], message))

    def handle_decl(self, decl):
        self.error('正文不能包含DOCTYPE')

    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        if not self.stack:
            self.roots += 1
            if tag != 'section':
                self.error('正文最外层必须为section')
        if tag not in self.ALLOWED:
            self.error('不允许标签<' + tag + '>')
        if len(attrs_dict) != len(attrs):
            self.error('标签包含重复属性')
        for key, value in attrs:
            if key not in {'style', 'leaf', 'src', 'alt', 'href', 'title'}:
                self.error('不允许属性' + key)
            if key in {'src', 'href'} and not web_url(value):
                self.error(key + '必须是HTTP(S)网址')
        if tag == 'img' and not web_url(attrs_dict.get('src')):
            self.error('图片缺少有效src')
        style = attrs_dict.get('style') or ''
        if re.search(r'@(?:media|keyframes)|expression\s*\(|url\s*\(', style, re.I):
            self.error('不允许媒体规则、动画、表达式或CSS外部资源')
        for declaration in style.split(';'):
            key, sep, value = declaration.partition(':')
            if not sep:
                continue
            key, value = key.strip().lower(), value.strip().lower()
            if (key in {'position', 'float', 'gap', 'row-gap', 'column-gap'}
                    or key.startswith('animation')
                    or (key == 'display' and value in {'grid', 'inline-grid'})):
                self.error('不允许样式' + key + ':' + value)
        if tag not in self.VOID:
            self.stack.append((tag, attrs_dict))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in self.VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag in self.VOID:
            self.error('空标签不应有结束标签：' + tag)
        elif not self.stack or self.stack[-1][0] != tag:
            self.error('结束标签不匹配：' + tag)
        else:
            self.stack.pop()

    def handle_data(self, data):
        if data.strip() and not any(tag == 'span' and 'leaf' in attrs
                                    for tag, attrs in self.stack):
            self.error('文字未被span leaf包裹：' + data.strip()[:30])


def check(body):
    parser = BodyChecker()
    parser.feed(body)
    parser.close()
    if parser.stack:
        parser.errors.append('存在未闭合标签：' + ', '.join(tag for tag, _ in parser.stack))
    if parser.roots != 1:
        parser.errors.append('正文必须只有一个最外层section')
    return parser.errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    args = parser.parse_args()
    try:
        errors = check(args.html.read_text(encoding='utf-8'))
    except (OSError, UnicodeError) as exc:
        parser.exit(2, '无法读取文件：{}\n'.format(exc))
    if errors:
        for error in errors:
            print('ERROR：' + error)
        return 1
    print('正文结构检查通过；事实、图片访问性和公众号粘贴效果仍需实际核验。')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
