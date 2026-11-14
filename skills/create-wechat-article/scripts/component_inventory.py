#!/usr/bin/env python3
"""Audit every source HTML example against the callable component registry."""
import argparse
import hashlib
import importlib
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parents[1]
THEMES = ROOT / 'references' / 'themes'


def examples(path):
    """Extract fenced examples and the deep-blue library's unfenced components."""
    text = path.read_text(encoding='utf-8')
    headings = []
    records = []
    lines = text.splitlines()
    index = 0
    while index < len(lines):
        line = lines[index]
        match = re.match(r'^(#{1,6})\s+(.+)$', line)
        if match:
            level = len(match[1])
            headings = [(n, title) for n, title in headings if n < level]
            headings.append((level, match[2]))
        if line.strip().lower() == '```html':
            start = index
            index += 1
            body = []
            while index < len(lines) and lines[index].strip() != '```':
                body.append(lines[index])
                index += 1
            records.append((start + 1, ' / '.join(title for _, title in headings), '\n'.join(body)))
        index += 1
    if path.name == 'theme-deep-blue-tech.md':
        for match in re.finditer(r'<!--\s*组件[：:]\s*(.*?)\s*-->\s*([\s\S]*?)(?=<!--\s*组件[：:]|^#{1,6}\s|\Z)', text, re.M):
            records.append((text.count('\n', 0, match.start()) + 1, match[1], match[2].strip()))
    return records


def risk_notes(template):
    risks = []
    for label, pattern in (
        ('定位/浮动属性在兼容渲染时删除（原定位效果不会保留）', r'(?:position|float)\s*:'),
        ('gap属性在兼容渲染时删除（原间距不由此属性保留）', r'(?:^|[;\s])(?:gap|row-gap|column-gap)\s*:'),
        ('SVG标签降级为普通结构；图形形状不保证保留', r'<svg\b'),
        ('表格标签降级为section；不保证表格语义和列布局', r'<table\b'),
        ('媒体需提供真实URL和出处；缺URL时显示待补图占位，视频降级为结构容器', r'<(?:img|video)\b'),
        ('结构标签转为允许的基础标签；原生语义可能不保留', r'<(?:div|figure|figcaption|code|pre|ul|ol|li|h[1-6])\b'),
    ):
        if re.search(pattern, template, re.I):
            risks.append(label)
    return risks


def registry_ids():
    module = importlib.import_module('component_library')
    registry = module.COMPONENTS
    ids = set()
    if all(isinstance(value, dict) for value in registry.values()):
        for key, value in registry.items():
            if 'template' in value:
                ids.add(key)
            else:
                ids.update(value)
    return ids


def collect():
    available = registry_ids()
    library = importlib.import_module('component_library')
    from build_article import THEMES as THEME_TOKENS
    metadata = {}
    for entries in library.COMPONENTS.values():
        metadata.update(entries)
    records = []
    for path in sorted(THEMES.glob('*.md')):
        if path.name == 'theme-index.md':
            continue
        for number, (line, title, template) in enumerate(examples(path), 1):
            component_id = '{}-{:03d}'.format(path.stem, number)
            assembly = '完整文章模板骨架' in title or '全局容器' in title
            if component_id in available:
                try:
                    themes = [theme for theme, stem in library.THEME_FILES.items()
                              if path.stem == 'common-components' or stem == path.stem]
                    for theme_id in themes:
                        theme = dict(THEME_TOKENS[theme_id], id=theme_id)
                        library.render_component(library.sample_component(theme_id, component_id), theme)
                    render_status = 'passed'
                    render_error = ''
                except Exception as exc:
                    render_status = 'failed'
                    render_error = str(exc)
            else:
                render_status, render_error = 'not-run', ''
            records.append({
                'component_id': component_id,
                'source': str(path.relative_to(ROOT)),
                'source_line': line,
                'source_title': title,
                'example_number': number,
                'category': 'assembly' if assembly else 'component',
                'sha256': hashlib.sha256(template.encode('utf-8')).hexdigest(),
                'compatibility_adaptations': risk_notes(template),
                'renderer_adaptations': metadata.get(component_id, {}).get('adaptations', []),
                'registered': component_id in available,
                'render_test': render_status,
                'render_error': render_error,
                'status': 'registered' if component_id in available else 'missing',
            })
    return records


def write_outputs(records):
    output = ROOT / 'references' / 'component-inventory.json'
    output.write_text(json.dumps({'schema_version': 1, 'examples': records}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    lines = [
        '# 组件库逐项接入清单', '',
        '此清单按源文档中的每一个 HTML 示例编号，深蓝科技按 `<!-- 组件： -->` 提取。',
        '编号由文件名与示例序号组成；同名组件的多个示例分别列出，完整文章骨架与全局容器标为装配示例，不计作独立组件族。',
        '全量离线渲染检查：每个源示例均用演示文本槽调用 registry，并通过本地 check_html.py。该检查证明模板可解析且输出符合本地标签/属性约束，不证明与参考 HTML 像素一致，也不等同于公众号后台粘贴验证。兼容调整栏记录实际转换和无法保留的语义。', '',
        '机器可读清单见 [component-inventory.json](component-inventory.json)，可运行 `python3 scripts/component_inventory.py` 重新生成。', '',
        '| 组件库 | HTML示例 | 组件示例 | 装配示例 | registry已注册 | 离线渲染/check通过 | 缺失 |',
        '|---|---:|---:|---:|---:|---:|---:|',
    ]
    sources = sorted({item['source'] for item in records})
    for source in sources:
        items = [item for item in records if item['source'] == source]
        assembly_count = sum(item['category'] == 'assembly' for item in items)
        registered = sum(item['status'] == 'registered' for item in items)
        lines.append('| [{}]({}) | {} | {} | {} | {} | {} | {} |'.format(
            Path(source).name, source.removeprefix('references/'), len(items), len(items) - assembly_count,
            assembly_count, registered, sum(item['render_test'] == 'passed' for item in items), len(items) - registered))
    for source in sources:
        lines.extend(['', '## ' + Path(source).name, '', '| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |', '|---|---|---|---|---|---|'])
        for item in records:
            if item['source'] != source:
                continue
            title = item['source_title'].split(' / ', 1)[-1].replace('|', '\\|')
            status = '已注册' if item['status'] == 'registered' else '**缺失**'
            actual = '通过' if item['render_test'] == 'passed' else ('失败：' + item['render_error'] if item['render_test'] == 'failed' else '未执行')
            lines.append('| `{}` | [{}]({}#L{}) | {} | {} | {} | {} |'.format(
                item['component_id'], title, source.removeprefix('references/'), item['source_line'],
                '装配示例' if item['category'] == 'assembly' else '组件/变体', status, actual,
                '；'.join(item['renderer_adaptations']) or '无自动转换'))
    (ROOT / 'references' / 'component-coverage.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Fail if any source example has no registered component.')
    args = parser.parse_args()
    records = collect()
    write_outputs(records)
    missing = [item['component_id'] for item in records if item['status'] != 'registered']
    failed = [item for item in records if item['render_test'] == 'failed']
    passed = sum(item['render_test'] == 'passed' for item in records)
    print('{} unique HTML examples; {} registered; {} rendered and checked; {} render failures; {} missing'.format(len(records), len(records) - len(missing), passed, len(failed), len(missing)))
    if args.check and (missing or failed):
        parser.exit(1, 'Unregistered examples: {}; render failures: {}\n'.format(', '.join(missing), ', '.join(item['component_id'] for item in failed)))


if __name__ == '__main__':
    main()
