#!/usr/bin/env python3
"""Deterministic component planner for structured article data."""
from copy import deepcopy
import re

from component_library import COMPONENTS


FAMILY_PATTERNS = {
    'quote': (r'quote', r'引用', r'金句', r'oneliner'),
    'flow': (r'flow', r'流程'),
    'relation': (r'relation', r'关系卡', r'关系', r'三列版'),
    'comparison': (r'compare', r'对比', r'三列'),
    'timeline': (r'timeline', r'时间线'),
    'table': (r'table', r'表格', r'数据表'),
    'list': (r'pill-list', r'ordered-list', r'列表'),
    'tags': (r'tag', r'标签'),
}
FIXED_SLOT = re.compile(r'^(?:\d+|[→←↔✓×•·—–:：/|\\s]|[A-Z][A-Z0-9 _.-]{0,14})+$')
PLACEHOLDER = re.compile(r'占位|示例|\{\{|文字|内容|标题|说明|名称|标签|核心观点|金句|item|text|title|label', re.I)


def _capacity(entry):
    return sum(1 for slot in entry['slots']
               if PLACEHOLDER.search(slot) or len(slot.strip()) > 22)


def _entry(theme_id, family):
    patterns = FAMILY_PATTERNS[family]
    candidates = []
    for entry in COMPONENTS[theme_id].values():
        if entry['assembly'] or not entry['slots']:
            continue
        name = entry['name']
        score = next((index for index, pattern in enumerate(patterns)
                      if re.search(pattern, name, re.I)), None)
        if score is not None:
            candidates.append((score, entry['block_index'], entry))
    return min(candidates, default=(None, None, None), key=lambda item: item[:2])[2]


def _fill(entry, values):
    values = iter([value for value in values if value])
    slots = []
    for reference in entry['slots']:
        if not reference.strip():
            slots.append('')
        elif FIXED_SLOT.fullmatch(reference.strip()) and not PLACEHOLDER.search(reference):
            slots.append(reference)
        elif PLACEHOLDER.search(reference) or len(reference.strip()) > 22:
            slots.append(next(values, ''))
        else:
            slots.append(reference)
    return {'kind': 'component', 'component': entry['id'],
            'fields': {'slots': slots, 'urls': {}, 'sources': {}, 'alt': {}}}


def _opening_guide(theme_id, headings):
    entry = _entry(theme_id, 'tags')
    if not entry:
        return None
    # Prefer an actual introduction/contents component over a generic tag sample.
    for candidate in COMPONENTS[theme_id].values():
        if candidate['assembly'] or not candidate['slots']:
            continue
        if re.search(r'导读|看点|目录|toc', candidate['name'], re.I):
            entry = candidate
            break
    values = []
    for heading in [item for item in headings if item != '引言'][:6]:
        values.append(heading)
    return _fill(entry, values), entry


def _paragraph_values(paragraph, family):
    kind = paragraph.get('kind')
    if family == 'quote':
        return [paragraph.get('text', ''), paragraph.get('caption', '')]
    if family == 'flow':
        return [paragraph.get('label', '流程')] + paragraph.get('items', [])
    if family in {'relation', 'comparison', 'timeline'}:
        values = [paragraph.get('label', '')]
        for item in paragraph.get('items', []):
            if isinstance(item, dict):
                values.extend(item.get(key, '') for key in ('date', 'title', 'text', 'value'))
            else:
                values.append(item)
        return values
    if family in {'list', 'tags'}:
        return [paragraph.get('label', '')] + paragraph.get('items', [])
    if kind == 'table':
        return list(paragraph.get('columns', [])) + [cell for row in paragraph.get('rows', []) for cell in row]
    return []


def _infer_kind(paragraph):
    if paragraph.get('kind') or not isinstance(paragraph.get('text'), str):
        return
    text = paragraph['text'].strip()
    if len(text) <= 180 and ((text.startswith('「') and text.endswith('」'))
                             or (text.startswith('“') and text.endswith('”'))
                             or (text.startswith('『') and text.endswith('』'))):
        paragraph['kind'] = 'quote'
        paragraph['text'] = text[1:-1].strip()
        return
    parts = [part.strip() for part in re.split(r'\s*(?:→|->|＞)\s*', text)]
    if 2 <= len(parts) <= 6 and all(1 <= len(part) <= 24 for part in parts):
        figure_after = paragraph.get('figure_after')
        paragraph.clear()
        paragraph.update(kind='flow', items=parts)
        if figure_after:
            paragraph['figure_after'] = figure_after


def analyze_article(data):
    """Return a re-runnable article with a resolved semantic component plan."""
    result = deepcopy(data)
    if result.get('layout_analysis', {}).get('version') == 1:
        return result
    theme_id = result.get('theme', 'green-fishing')
    sections = result.get('sections', [])
    headings = [section.get('heading', '').strip() for section in sections
                if section.get('heading', '').strip()]
    selected = []
    if len(headings) >= 3 and not result.get('opening_components'):
        guide = _opening_guide(theme_id, headings)
        if guide:
            component, entry = guide
            result['opening_components'] = [component]
            selected.append({'placement': 'opening', 'component': entry['id'],
                             'name': entry['name'],
                             'reason': '从真实章节标题自动生成开篇导读'})
            rendering = dict(result.get('rendering', {}))
            rendering['auto_toc'] = False
            result['rendering'] = rendering

    inferred, fallbacks = [], []
    for section_index, section in enumerate(sections):
        converted = []
        for paragraph_index, original in enumerate(section.get('paragraphs', [])):
            paragraph = deepcopy(original)
            _infer_kind(paragraph)
            if paragraph.get('kind') == 'component':
                converted.append(paragraph)
                continue
            kind = paragraph.get('kind', 'paragraph')
            family = {'quote': 'quote', 'judgment': 'quote', 'flow': 'flow',
                      'relation': 'relation', 'timeline': 'timeline',
                      'comparison': 'comparison', 'table': 'table',
                      'list': 'list', 'step': 'list', 'tags': 'tags'}.get(kind)
            entry = _entry(theme_id, family) if family else None
            # Keep native renderers for structured data whose template shape is not an exact fit.
            if entry and family in {'quote', 'flow', 'relation', 'timeline', 'comparison', 'table', 'list', 'tags'}:
                values = _paragraph_values(paragraph, family)
                if family == 'relation' and len(entry['slots']) == 6:
                    values = [value for item in paragraph.get('items', [])
                              for value in ((item.get('title', ''), item.get('text', ''))
                                            if isinstance(item, dict) else (item, ''))]
                if sum(bool(value) for value in values) > _capacity(entry):
                    entry = None
            if entry:
                component = _fill(entry, values)
                if paragraph.get('figure_after'):
                    component['figure_after'] = paragraph['figure_after']
                converted.append(component)
                selected.append({'placement': 'sections[{}].paragraphs[{}]'.format(section_index, paragraph_index),
                                 'component': entry['id'], 'name': entry['name'],
                                 'reason': '由段落语义kind={}自动选择'.format(kind)})
            else:
                converted.append(paragraph)
                if family:
                    fallbacks.append({'kind': kind, 'reason': '主题库没有可直接映射的文字槽模板，使用内置语义渲染器'})
            if paragraph.get('kind') in {'quote', 'flow', 'relation', 'timeline', 'comparison', 'table', 'list', 'step', 'tags'}:
                inferred.append(paragraph.get('kind'))
        section['paragraphs'] = converted
    result['layout_analysis'] = {
        'version': 1,
        'mode': 'automatic',
        'theme': theme_id,
        'inferred_semantics': sorted(set(inferred)),
        'selected_components': selected,
        'fallbacks': fallbacks,
    }
    return result
