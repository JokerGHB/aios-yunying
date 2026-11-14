#!/usr/bin/env python3
"""生成各主题所有已注册组件的实际渲染样本册（演示素材，非文章交付）。"""
import argparse
from html import escape
from pathlib import Path

from build_article import THEMES
from check_html import check
from component_library import COMPONENTS, render_component, sample_component, validate_component
from interaction import STEPS


def create_catalog(output, selected_theme=None):
    """每组件均经字段验证及正文检查，生成带组件来源和字段示例的样本册。"""
    options = [option for option in STEPS[2]['options']
               if selected_theme is None or option['value'] == selected_theme]
    if not options:
        raise ValueError('没有对应主题')
    blocks, count = [], 0
    for option in options:
        theme_id = option['value']
        theme = dict(THEMES[theme_id], id=theme_id)
        cards = []
        for component_id, spec in COMPONENTS[theme_id].items():
            paragraph = sample_component(theme_id, component_id)
            validate_component(paragraph, theme_id)
            body = render_component(paragraph, theme)
            errors = check('<section>' + body + '</section>')
            if errors:
                raise ValueError(component_id + '：' + '；'.join(errors))
            cards.append('<details open><summary>' + escape(spec['name']) + '</summary>'
                         + '<p class="meta">' + escape(component_id) + ' · '
                         + escape(str(spec['source'])) + '</p>'
                         + '<section class="demo" style="background:'
                         + theme.get('surface', '#FFFFFF') + ';color:'
                         + theme.get('text', '#374151') + '">' + body + '</section></details>')
            count += 1
        blocks.append('<article><h2>' + escape(option['label']) + '</h2>'
                      + '<p class="meta">' + str(len(cards)) + ' 个可调用组件与变体</p>'
                      + ''.join(cards) + '</article>')
    page = ('<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>完整主题组件库样本册</title><style>'
            'body{margin:0;padding:24px;background:#eef1ef;font-family:system-ui,sans-serif}'
            'main{max-width:760px;margin:auto}h1{font-size:24px}h2{font-size:22px}'
            'article{margin:32px 0}details{margin:16px 0;padding:18px;background:white;border-radius:12px}'
            'summary{font-size:15px;font-weight:700;cursor:pointer}.meta{font-size:11px;color:#667085;overflow-wrap:anywhere}'
            '.demo{padding:20px;max-width:677px;overflow:auto;box-sizing:border-box}'
            '.notice{padding:16px;background:#fff8dc;line-height:1.8;font-size:14px}'
            '</style></head><body><main><h1>完整主题组件库样本册</h1>'
            '<p class="notice">本页展示实际组件渲染，文案均为演示占位，不是文章或真实项目数据。'
            '媒体示例仅用于检验结构，未据此声称素材已联网核实或获得授权。'
            '目录、标签与分隔符同样须在实际使用时替换为本篇内容。'
            '此页外壳用于浏览；文章输出只使用经过检查的组件片段。</p>'
            + ''.join(blocks) + '</main></body></html>')
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding='utf-8')
    return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--theme', choices=tuple(THEMES))
    args = parser.parse_args()
    count = create_catalog(args.output, args.theme)
    print('已生成 {} 个组件样例：{}'.format(count, args.output.resolve()))


if __name__ == '__main__':
    main()
