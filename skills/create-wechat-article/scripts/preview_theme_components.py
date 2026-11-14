#!/usr/bin/env python3
"""生成17套主题的真实组件渲染对照页。"""
import argparse
from html import escape
from pathlib import Path

from build_article import THEMES, render_body, validate
from interaction import STEPS


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    parts = []
    for option in STEPS[2]['options']:
        data = {
            'user_theme': '组件层次与信息表达', 'title': '从清晰的结构，到有效的表达',
            'subtitle': '相同内容，观察各主题的标题、引用与卡片差异',
            'summary': '此页是主题组件演示，文案用于对照，不包含实际项目结论。',
            'theme': option['value'], 'ai_image_prompts': False, 'figures': [], 'covers': [],
            'sections': [
                {'heading': '先明确问题', 'paragraphs': [
                    {'text': '普通正文使用十四像素字号，首行缩进两个字符。版式通过清楚的层级和适当的留白帮助阅读，而不是让每段内容都变成一张卡片。'},
                    {'kind': 'intro', 'text': '导读交代本节的背景与问题，让读者知道为什么需要继续阅读。'},
                    {'kind': 'quote', 'text': '结构服务于内容，强调服务于判断。', 'caption': '演示引语'},
                ]},
                {'heading': '再组织信息', 'paragraphs': [
                    {'kind': 'judgment', 'text': '一张卡片只突出一个明确判断。'},
                    {'kind': 'data', 'label': '数据说明', 'text': '此处展示数据卡的样式，不填写未经核实的数值。'},
                    {'kind': 'flow', 'items': ['明确问题', '验证路径', '整理结果']},
                    {'kind': 'list', 'items': ['检查内容是否完整', '检查配色与结构是否协调']},
                ]},
                {'heading': '最后落实行动', 'paragraphs': [
                    {'kind': 'relation', 'label': '职责与行动', 'items': [
                        {'title': '内容', 'text': '提供事实、论证和明确判断。'},
                        {'title': '设计', 'text': '建立层级，帮助读者定位重点。'}]},
                    {'kind': 'callout', 'label': '阅读提示', 'text': '卡片按内容需要选用，不添加无依据的信息。'},
                    {'kind': 'command', 'label': '检查问题', 'text': '这组组件是否让内容更容易理解？'},
                    {'kind': 'tags', 'items': ['清晰', '克制', '一致']},
                ]},
            ],
        }
        body = render_body(data, validate(data))
        parts.append('<article><h2>' + escape(option['label']) + '</h2><p class="direction">'
                     + escape(option['description']) + '</p>' + body + '</article>')
    assert len(parts) == len(THEMES) == 17
    page = ('<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>17套主题组件渲染对照</title><style>'
            'body{margin:0;padding:24px;background:#eef1ef;font-family:system-ui,sans-serif}'
            'article{max-width:720px;margin:0 auto 36px;padding:24px 0;background:white;border-radius:16px}'
            'h2,.direction{padding:0 20px}.direction{font-size:13px;color:#667085}'
            '</style><h1 style="text-align:center">17套主题组件渲染对照</h1>'
            + ''.join(parts) + '</html>')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(page, encoding='utf-8')
    print('已生成17套主题组件对照：' + str(args.output.resolve()))


if __name__ == '__main__':
    main()
