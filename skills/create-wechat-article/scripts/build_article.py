#!/usr/bin/env python3
"""从结构化原稿生成Markdown、公众号正文及复制预览。只依赖Python标准库。"""
import argparse
from datetime import date
from html import escape, unescape
import json
from pathlib import Path
import re

from check_html import check, web_url
from component_library import (validate_component, render_component,
                               component_texts, render_component_markdown)
from layout_analyzer import analyze_article
from background_compat import preserve_backgrounds


THEMES = {
    'onlygreen': {'main': '#007C7E', 'deep': '#00585A', 'light': '#EFF8F8', 'border': '#A7D1D2', 'accent': '#48A7A8', 'muted': '#D9EEEE', 'gradient_start': '#00585A', 'gradient_mid': '#007C7E', 'gradient_end': '#48A7A8', 'shadow': 'rgba(0,124,126,0.18)', 'underline': '#A7D1D2'},
    'green-fishing': {'main': '#059669', 'deep': '#065F46', 'light': '#ECFDF5', 'border': '#A7F3D0', 'accent': '#34D399', 'muted': '#D1FAE5', 'gradient_start': '#064E3B', 'gradient_mid': '#059669', 'gradient_end': '#34D399', 'shadow': 'rgba(5,150,105,0.18)'},
    'red-white': {'main': '#DC2626', 'deep': '#991B1B', 'light': '#FEF2F2', 'border': '#FECACA', 'accent': '#F87171', 'muted': '#FEE2E2', 'gradient_start': '#991B1B', 'gradient_mid': '#DC2626', 'gradient_end': '#F87171', 'shadow': 'rgba(220,38,38,0.18)'},
    'graphite-minimal': {'main': '#52525B', 'deep': '#27272A', 'light': '#F4F4F5', 'border': '#D4D4D8', 'accent': '#71717A', 'muted': '#E4E4E7', 'gradient_start': '#18181B', 'gradient_mid': '#3F3F46', 'gradient_end': '#71717A', 'shadow': 'rgba(39,39,42,0.18)'},
    '留白禅意': {'main': '#4A5D52', 'deep': '#34443B', 'light': '#F1F5F2', 'border': '#B8C9BF', 'accent': '#82968A', 'muted': '#DDE7E0', 'gradient_start': '#34443B', 'gradient_mid': '#4A5D52', 'gradient_end': '#82968A', 'shadow': 'rgba(74,93,82,0.18)'},
    'green-review': {'main': '#059669', 'deep': '#065F46', 'light': '#F1FBF6', 'border': '#A7F3D0', 'accent': '#34D399', 'muted': '#FDE68A', 'gradient_start': '#064E3B', 'gradient_mid': '#059669', 'gradient_end': '#FDE68A', 'shadow': 'rgba(5,150,105,0.18)'},
    'olive-notes': {'main': '#1E1F23', 'deep': '#111216', 'light': '#F6F6F5', 'border': '#F2A36B', 'accent': '#F07A2F', 'muted': '#FCE2D1', 'gradient_start': '#111216', 'gradient_mid': '#1E1F23', 'gradient_end': '#F07A2F', 'shadow': 'rgba(30,31,35,0.18)'},
    'silver-blue': {'main': '#3E6E9E', 'deep': '#294C70', 'light': '#F0F6FB', 'border': '#AFC9E1', 'accent': '#79A6D0', 'muted': '#DCEAF6', 'gradient_start': '#294C70', 'gradient_mid': '#3E6E9E', 'gradient_end': '#79A6D0', 'shadow': 'rgba(62,110,158,0.18)'},
    'deep-blue-tech': {'main': '#0B3D91', 'deep': '#082B68', 'light': '#EFF5FF', 'border': '#9DBEF2', 'accent': '#4F83D1', 'muted': '#D7E5FC', 'gradient_start': '#082B68', 'gradient_mid': '#0B3D91', 'gradient_end': '#4F83D1', 'shadow': 'rgba(11,61,145,0.18)'},
    'theme-mist-slate': {'main': '#4A5B6B', 'deep': '#2C3742', 'light': '#FAFAF7', 'border': '#DCE3E8', 'accent': '#8A99A6', 'muted': '#E9EEF1', 'gradient_start': '#2C3742', 'gradient_mid': '#4A5B6B', 'gradient_end': '#8A99A6', 'shadow': 'rgba(44,55,66,0.16)', 'underline': '#C7D3DB', 'highlight': '#B4683C', 'text': '#33393F', 'surface': '#FAFAF7'},
    'theme-cinnabar-paper': {'main': '#9E2B25', 'deep': '#6E1D19', 'light': '#FBF6ED', 'border': '#E0CFB8', 'accent': '#A8853F', 'muted': '#EADFD0', 'gradient_start': '#6E1D19', 'gradient_mid': '#9E2B25', 'gradient_end': '#A8853F', 'shadow': 'rgba(110,29,25,0.16)', 'underline': '#D9BFA8', 'highlight': '#A8853F', 'text': '#322B26', 'surface': '#FBF6ED'},
    'theme-electric-indigo': {'main': '#2F35A8', 'deep': '#1B1F6B', 'light': '#FFFFFF', 'border': '#DDE0FA', 'accent': '#F5B301', 'muted': '#FFF3CC', 'gradient_start': '#1B1F6B', 'gradient_mid': '#2F35A8', 'gradient_end': '#F5B301', 'shadow': 'rgba(47,53,168,0.18)', 'underline': '#F5B301', 'highlight': '#F5B301', 'text': '#1E2130', 'surface': '#FFFFFF'},
    'theme-dusty-rose': {'main': '#8E4C60', 'deep': '#5E2F3E', 'light': '#FDF8F9', 'border': '#F2DDE3', 'accent': '#7C8FA0', 'muted': '#F7E8ED', 'gradient_start': '#5E2F3E', 'gradient_mid': '#8E4C60', 'gradient_end': '#7C8FA0', 'shadow': 'rgba(94,47,62,0.16)', 'underline': '#E7C6D0', 'highlight': '#7C8FA0', 'text': '#35292D', 'surface': '#FDF8F9'},
    'theme-tundra-clay': {'main': '#6A5A3C', 'deep': '#43391F', 'light': '#F7F3EA', 'border': '#C9BFA6', 'accent': '#7E8F55', 'muted': '#EFE9DA', 'gradient_start': '#43391F', 'gradient_mid': '#6A5A3C', 'gradient_end': '#7E8F55', 'shadow': 'rgba(67,57,31,0.16)', 'underline': '#C3B899', 'highlight': '#7E8F55', 'text': '#2F2C22', 'surface': '#F7F3EA'},
    'theme-dusty-plum': {'main': '#4B2E52', 'deep': '#2E1A33', 'light': '#FBF9FB', 'border': '#E5DAE7', 'accent': '#C08A5E', 'muted': '#F0E9F1', 'gradient_start': '#2E1A33', 'gradient_mid': '#4B2E52', 'gradient_end': '#C08A5E', 'shadow': 'rgba(46,26,51,0.16)', 'underline': '#D9C8DD', 'highlight': '#C08A5E', 'text': '#2E2733', 'surface': '#FBF9FB'},
    'theme-cyber-neon': {'main': '#FF2E88', 'deep': '#0B0E17', 'light': '#141B2E', 'card': '#141B2E', 'border': '#2A1B4A', 'accent': '#00E5FF', 'muted': '#2A1B4A', 'gradient_start': '#0B0E17', 'gradient_mid': '#2A1B4A', 'gradient_end': '#FF2E88', 'shadow': 'rgba(0,229,255,0.18)', 'underline': '#FF8FBC', 'highlight': '#00E5FF', 'text': '#E6EAF2', 'surface': '#0B0E17'},
    'theme-sakura': {'main': '#D96C86', 'deep': '#A84C64', 'light': '#FFF9FA', 'border': '#FCE4EA', 'accent': '#7FA88A', 'muted': '#FCE4EA', 'gradient_start': '#A84C64', 'gradient_mid': '#D96C86', 'gradient_end': '#7FA88A', 'shadow': 'rgba(168,76,100,0.16)', 'underline': '#F5B9C9', 'highlight': '#7FA88A', 'text': '#4A3B40', 'surface': '#FFF9FA'},
}
TEXT_KINDS = {'paragraph', 'intro', 'quote', 'judgment', 'subheading', 'data', 'callout', 'command'}
ITEM_KINDS = {'list', 'step', 'flow', 'tags'}
KINDS = TEXT_KINDS | ITEM_KINDS | {'relation', 'component'}
HIGHLIGHT_STYLES = {'underline', 'marker', 'strong', 'tag'}
WORD_RANGES = {'500-800': (500, 899), '1000-1500': (1000, 1599), '2000-3000': (2000, 3099)}
THEME_LAYOUTS = {
    'onlygreen': 'magazine', 'green-fishing': 'magazine', 'red-white': 'classic',
    'graphite-minimal': 'minimal', '留白禅意': 'whitespace', 'green-review': 'ticket',
    'olive-notes': 'journal', 'silver-blue': 'silver-doc', 'deep-blue-tech': 'tech',
    'theme-mist-slate': 'editorial', 'theme-tundra-clay': 'editorial',
    'theme-sakura': 'rounded', 'theme-dusty-rose': 'rounded',
    'theme-electric-indigo': 'impact', 'theme-cyber-neon': 'impact',
    'theme-cinnabar-paper': 'print', 'theme-dusty-plum': 'print',
}
THEMES_WITH_TOC = {'magazine', 'ticket', 'silver-doc', 'tech', 'editorial', 'rounded', 'impact', 'print'}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def string(obj, key, label, chinese=False):
    value = obj.get(key)
    require(isinstance(value, str) and bool(value.strip()), label + '.' + key + '必须是非空文字')
    if chinese:
        require(re.search(r'[\u3400-\u9fff]', value), label + '.' + key + '必须包含中文')
    return value


def strings(value, label, nonempty=False):
    require(isinstance(value, list), label + '必须是数组')
    require(not nonempty or bool(value), label + '不能为空')
    require(all(isinstance(item, str) and item.strip() for item in value), label + '必须全是非空文字')


def optional_string(obj, key, label):
    value = obj.get(key)
    require(value is None or isinstance(value, str), label + '.' + key + '必须是文字')
    return value or ''


def normalized_highlights(paragraph):
    """兼容旧字符串写法，也支持带style的新对象写法。"""
    result = []
    for item in paragraph.get('highlights', []):
        if isinstance(item, str):
            result.append({'text': item, 'style': 'underline'})
        elif isinstance(item, dict):
            text = item.get('text')
            style = item.get('style', 'marker')
            require(isinstance(text, str) and text.strip(), 'highlights.text必须是非空文字')
            require(style in HIGHLIGHT_STYLES, 'highlights.style必须为underline、marker、strong或tag')
            result.append({'text': text, 'style': style})
        else:
            raise ValueError('highlights每项必须是文字或包含text/style的对象')
    return result


def prompt_values(data):
    for figure in data.get('figures', []):
        if figure.get('prompt_cn'):
            yield figure['prompt_cn']
        if figure.get('negative_prompt_cn'):
            yield figure['negative_prompt_cn']
    for cover in data.get('covers', []):
        yield cover['background_prompt_cn']
        yield cover['negative_prompt_cn']


def body_character_count(data):
    texts = []
    for section in data['sections']:
        for paragraph in section['paragraphs']:
            if paragraph.get('kind') == 'subheading':
                continue
            kind = paragraph.get('kind', 'paragraph')
            if kind == 'component':
                continue
            elif kind in ITEM_KINDS:
                texts.extend(paragraph['items'])
            elif kind == 'relation':
                for item in paragraph['items']:
                    texts.extend([item['title'], item['text']])
            else:
                texts.append(paragraph['text'])
    return len(re.sub(r'\s', '', ''.join(texts)))


def validate(data):
    require(isinstance(data, dict), 'article.json最外层必须是对象')
    for key in ('user_theme', 'title', 'summary'):
        string(data, key, 'article')
    require(len(re.sub(r'\s', '', data['summary'])) <= 100, '摘要超过100个非空白字符，请重写后再生成')
    require(isinstance(data.get('subtitle', ''), str), 'subtitle必须是文字')
    require(data.get('theme', 'green-fishing') in THEMES, 'theme必须为支持的内置配色值')
    rendering = data.get('rendering', {})
    require(isinstance(rendering, dict), 'rendering必须是对象')
    require(not set(rendering) - {'auto_cover', 'auto_toc', 'auto_chapter_headings'},
            'rendering包含不支持的设置')
    for key, value in rendering.items():
        require(isinstance(value, bool), 'rendering.' + key + '必须是布尔值')
    prompts_enabled = data.get('ai_image_prompts', True)
    require(isinstance(prompts_enabled, bool), 'ai_image_prompts必须是布尔值')
    if data.get('input_mode') == 'topic':
        require(data['title'].strip() != data['user_theme'].strip(), '主题是研究方向，不能直接照搬为最终标题，请另行策划标题')
        require('word_count_range' in data and 'ai_image_prompts' in data and 'theme' in data,
                '主题写作须先完成字数、配图提示词和配色三步选择')
    mode = data.get('research_mode', 'background')
    require(mode in {'recent', 'background', 'provided'}, 'research_mode不支持')
    if mode == 'recent':
        period = data.get('research_period')
        require(isinstance(period, dict) and period.get('timezone') == 'Asia/Shanghai', '热点任务须填写北京时间研究窗口')
        try:
            start, end = date.fromisoformat(period['start']), date.fromisoformat(period['end'])
        except (KeyError, TypeError, ValueError):
            raise ValueError('研究窗口start/end必须是YYYY-MM-DD日期')
        require((end - start).days == 6, '热点任务研究窗口须含首尾恰好七个自然日')

    sections = data.get('sections')
    require(isinstance(sections, list) and bool(sections), 'sections至少有一个章节')
    opening_components = data.get('opening_components', [])
    require(isinstance(opening_components, list), 'opening_components必须是数组')
    for component in opening_components:
        validate_component(component, data.get('theme', 'green-fishing'))
    refs, paragraph_count = [], 0
    visual_kinds = set()
    has_theme_component = bool(opening_components)
    for si, section in enumerate(sections):
        label = 'sections[{}]'.format(si)
        require(isinstance(section, dict), label + '必须是对象')
        require(isinstance(section.get('heading', ''), str), label + '.heading必须是文字')
        optional_string(section, 'label', label)
        paragraphs = section.get('paragraphs')
        require(isinstance(paragraphs, list) and bool(paragraphs), label + '须有非空paragraphs')
        for pi, paragraph in enumerate(paragraphs):
            here = label + '.paragraphs[{}]'.format(pi)
            require(isinstance(paragraph, dict), here + '必须是对象')
            kind = paragraph.get('kind', 'paragraph')
            require(kind in KINDS, here + '.kind不支持')
            if kind == 'component':
                validate_component(paragraph, data.get('theme', 'green-fishing'))
                visual_kinds.add('theme-component')
                has_theme_component = True
            elif kind in ITEM_KINDS:
                strings(paragraph.get('items'), here + '.items', nonempty=True)
                if kind == 'flow':
                    require(2 <= len(paragraph['items']) <= 8, here + '.items流程须为2到8步')
                if kind == 'tags':
                    require(2 <= len(paragraph['items']) <= 8, here + '.items标签须为2到8项')
                optional_string(paragraph, 'label', here)
                if kind in {'step', 'flow'}:
                    visual_kinds.add(kind)
            elif kind == 'relation':
                items = paragraph.get('items')
                require(isinstance(items, list) and 2 <= len(items) <= 6,
                        here + '.items关系卡须包含2到6项')
                for ii, item in enumerate(items):
                    item_label = here + '.items[{}]'.format(ii)
                    require(isinstance(item, dict), item_label + '必须是对象')
                    string(item, 'title', item_label)
                    string(item, 'text', item_label)
                optional_string(paragraph, 'label', here)
                visual_kinds.add(kind)
            else:
                text = string(paragraph, 'text', here)
                highlights = normalized_highlights(paragraph)
                require(len(highlights) <= 3 and all(item['text'] in text for item in highlights),
                        here + '强调须不超过3处且来自原文')
                for key in ('label', 'caption'):
                    optional_string(paragraph, key, here)
                if kind in {'quote', 'judgment', 'data', 'callout'}:
                    visual_kinds.add(kind)
            if paragraph.get('figure_after') is not None:
                refs.append(string(paragraph, 'figure_after', here))
            paragraph_count += 1
    require(paragraph_count > 0, '正文不能为空')
    if data.get('input_mode') == 'topic':
        headed_sections = [section for section in sections if section.get('heading', '').strip()]
        if len(headed_sections) >= 3:
            require(has_theme_component,
                    '结构完整的主题文章必须实际装配至少一个所选主题组件，不能只用普通段落和自动配色')
            require(len(visual_kinds) >= 2,
                    '结构完整的主题文章须按内容使用至少两类正文视觉组件；不得只堆普通段落')
    selected_range = data.get('word_count_range')
    if selected_range is not None:
        require(selected_range in WORD_RANGES, 'word_count_range必须为500-800、1000-1500或2000-3000')
        lower, upper = WORD_RANGES[selected_range]
        count = body_character_count(data)
        require(lower <= count <= upper, '正文当前{}字，须在{}字区间内；请修改完整正文，不要机械截断或重复填充'.format(count, selected_range))
    require(len(refs) == len(set(refs)), '每张正文配图只能绑定一个位置')

    figures = data.get('figures', [])
    require(isinstance(figures, list), 'figures必须是数组')
    ids = []
    for fi, figure in enumerate(figures):
        label = 'figures[{}]'.format(fi)
        require(isinstance(figure, dict), label + '必须是对象')
        ids.append(string(figure, 'id', label))
        if prompts_enabled:
            if 'overlay_text' in figure:
                string(figure, 'overlay_text', label, chinese=True)
            inserted_network = figure.get('type') == 'network' and figure.get('included_in_article') is True
            for key in ('purpose', 'design', 'prompt_cn', 'negative_prompt_cn'):
                if not inserted_network or key in figure:
                    string(figure, key, label, chinese=True)
        else:
            require(figure.get('type') == 'network' and figure.get('included_in_article') is True,
                    '已关闭AI配图，不得新增AI配图方案、候选图或图号占位；只可保留原有网络图')
            require(not figure.get('prompt_cn') and not figure.get('negative_prompt_cn'),
                    '已关闭AI配图提示词，figures不得残留提示词')
        require(isinstance(figure.get('caption', ''), str), label + '.caption必须是文字')
        require(figure.get('type') in {'generated', 'network'}, label + '.type必须为generated或network')
        included = figure.get('included_in_article', False)
        require(isinstance(included, bool), label + '.included_in_article必须是布尔值')
        require(not included or figure['type'] == 'network', 'AI配图只能使用图号占位，不能标记为已加入图片')
        if included:
            require(web_url(figure.get('image_url')), label + '已加入网络图必须有真实HTTP(S)图片直链')
            source = figure.get('source')
            require(isinstance(source, dict), label + '已加入网络图必须有原始出处')
            for key in ('publisher', 'page_title', 'url', 'license'):
                string(source, key, label + '.source')
            require(web_url(source['url']), label + '原始出处必须是HTTP(S)网址')
    require(len(ids) == len(set(ids)), '正文配图id重复')
    require(set(ids) == set(refs), 'figures与figure_after必须一一对应，不能有漏图或未知图号')

    covers = data.get('covers', [])
    require(isinstance(covers, list), 'covers必须是数组')
    require((len(covers) == 2 if prompts_enabled else not covers),
            '启用AI配图须提供A、B两套封面提示词；关闭时covers必须为空数组')
    for ci, cover in enumerate(covers):
        label = 'covers[{}]'.format(ci)
        require(isinstance(cover, dict), label + '必须是对象')
        for key in ('id', 'concept', 'design', 'background_prompt_cn', 'negative_prompt_cn', 'title_layout'):
            string(cover, key, label, chinese=key != 'id')
        require(cover.get('title_text') == data['title'], label + '.title_text必须与文章标题一致')
        expected_ratio = '2.35:1' if cover.get('id') == 'cover-a' else '1:1'
        require(cover.get('ratio') == expected_ratio,
                label + '封面比例须为' + expected_ratio)
        require(not cover.get('file') and not cover.get('image_file'), '默认只交付封面提示词，不填写生成图片文件')
    if prompts_enabled:
        require({item['id'] for item in covers} == {'cover-a', 'cover-b'}, '封面id须为cover-a和cover-b')
        for key in ('concept', 'design', 'background_prompt_cn'):
            require(covers[0][key].strip() != covers[1][key].strip(), '两套封面的' + key + '不能相同')

    sources = data.get('sources', [])
    require(isinstance(sources, list), 'sources必须是数组')
    require(mode != 'recent' or bool(sources), '热点任务必须有已核验来源')
    source_ids = []
    for index, source in enumerate(sources):
        label = 'sources[{}]'.format(index)
        require(isinstance(source, dict), label + '必须是对象')
        for key in ('id', 'title', 'publisher', 'url'):
            string(source, key, label)
        optional_string(source, 'author', label)
        require(web_url(source['url']), label + '.url必须是HTTP(S)网址')
        strings(source.get('supports'), label + '.supports', nonempty=True)
        source_ids.append(source['id'])
    require(len(source_ids) == len(set(source_ids)), '来源id重复')
    for key in ('uncertainties', 'image_rights_notes'):
        strings(data.get(key, []), key)
    return refs


def chinese_number(number):
    digits = '零一二三四五六七八九'
    if number < 10:
        return digits[number]
    if number < 100:
        tens, units = divmod(number, 10)
        return (digits[tens] if tens > 1 else '') + '十' + (digits[units] if units else '')
    return str(number)


def leaf(text):
    return '<span leaf="">' + escape(str(text)) + '</span>'


def para(text, style=''):
    return '<p style="margin:0 0 16px;font-size:15px;line-height:1.9;' + style + '">' + leaf(text) + '</p>'


def highlighted(paragraph, theme):
    text = paragraph['text']
    highlights = normalized_highlights(paragraph)
    if not highlights:
        return leaf(text)
    by_text = {item['text']: item['style'] for item in highlights}
    phrases = sorted(by_text, key=len, reverse=True)
    pattern = '(' + '|'.join(re.escape(item) for item in phrases) + ')'
    styles = {
        'underline': 'border-bottom:2px solid ' + theme.get('underline', theme['border']) + ';font-weight:600;',
        'marker': ('background:' + theme['muted'] + ';color:' + theme['deep']
                   + ';padding:1px 4px;border-radius:3px;font-weight:700;'),
        'strong': 'color:' + theme.get('highlight', theme['main']) + ';font-weight:700;',
        'tag': ('background:' + theme['main']
                + ';color:#FFFFFF;padding:2px 6px;border-radius:4px;font-weight:700;'),
    }
    return ''.join('<span style="' + styles[by_text[part]] + '">' + leaf(part) + '</span>'
                   if part in by_text else leaf(part) for part in re.split(pattern, text) if part)


def gradient(theme):
    return ('linear-gradient(135deg,' + theme['gradient_start'] + ' 0%,'
            + theme['gradient_mid'] + ' 55%,' + theme['gradient_end'] + ' 100%)')


def layout_of(theme):
    return THEME_LAYOUTS[theme['id']]


def render_cover(data, theme):
    profile = layout_of(theme)
    title = data['title']
    subtitle = data.get('subtitle', '')
    main, deep, light, border = theme['main'], theme['deep'], theme['light'], theme['border']
    serif = "font-family:'Songti SC','STSong',serif;"
    if theme['id'] == 'green-fishing':
        return ('<section style="margin:0 0 30px;background:#FFFFFF;border:1px solid ' + border + ';border-radius:20px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.06);">'
                + '<section style="padding:26px 24px 22px;">'
                + para(data['user_theme'], 'margin-bottom:16px;font-size:10px;letter-spacing:2px;color:' + main + ';font-weight:700;')
                + '<p style="margin:0 0 14px;font-size:25px;font-weight:800;line-height:1.45;color:#111827;">' + leaf(title) + '</p>'
                + '<p style="margin:0 0 11px;width:46px;border-top:3px solid ' + main + ';">' + leaf('') + '</p>'
                + (para(subtitle, 'margin-bottom:0;font-size:12px;color:#6B7280;') if subtitle else '')
                + '</section><section style="padding:11px 24px;background:linear-gradient(135deg,' + main + ',' + theme['accent'] + ');">'
                + para('正文导读', 'margin-bottom:0;font-size:11px;color:#FFFFFF;font-weight:600;') + '</section></section>')
    if profile == 'magazine':
        style = 'padding:24px 22px 20px;background:' + gradient(theme) + ';border-radius:4px;border-bottom:6px solid ' + theme['accent'] + ';'
        header = 'font-size:10px;letter-spacing:2px;color:#FFFFFF;opacity:0.82;'
        title_style = 'font-size:25px;line-height:1.4;font-weight:800;color:#FFFFFF;'
    elif profile == 'ticket':
        style = 'padding:22px 20px;background:' + light + ';border:2px solid ' + deep + ';border-radius:2px;box-shadow:5px 5px 0 ' + deep + ';'
        header = 'font-size:10px;letter-spacing:2px;color:' + main + ';font-weight:800;'
        title_style = 'font-size:23px;line-height:1.45;font-weight:800;color:' + deep + ';'
    elif profile == 'rounded':
        style = 'padding:25px 22px;background:' + light + ';border-radius:20px;'
        header = 'font-size:10px;letter-spacing:2px;color:' + main + ';font-weight:700;'
        title_style = serif + 'font-size:24px;line-height:1.5;font-weight:700;color:' + deep + ';'
    elif profile == 'impact':
        surface = theme.get('surface', main)
        style = 'padding:25px 22px 22px;background:' + surface + ';border-radius:6px;border-bottom:5px solid ' + theme['accent'] + ';'
        header = 'font-size:10px;letter-spacing:2px;color:' + theme['accent'] + ';font-weight:800;'
        title_color = theme.get('text', '#FFFFFF') if theme.get('text') != '#E6EAF2' else '#FFFFFF'
        title_style = 'font-size:25px;line-height:1.42;font-weight:800;color:' + title_color + ';'
    elif profile == 'print':
        style = 'padding:26px 18px;background:' + light + ';border-top:3px double ' + main + ';border-bottom:1px solid ' + theme['accent'] + ';text-align:center;'
        header = 'font-size:10px;letter-spacing:4px;color:' + theme['accent'] + ';'
        title_style = serif + 'font-size:23px;line-height:1.65;font-weight:600;color:' + deep + ';'
    elif profile == 'whitespace':
        style = 'padding:26px 16px;background:transparent;border-top:1px solid ' + border + ';border-bottom:1px solid ' + border + ';text-align:center;'
        header = 'font-size:10px;letter-spacing:4px;color:' + theme['accent'] + ';'
        title_style = serif + 'font-size:24px;line-height:1.65;font-weight:500;color:' + deep + ';'
    elif profile == 'minimal':
        style = 'padding:25px 18px;background:transparent;border-top:1px solid ' + border + ';border-bottom:1px solid ' + border + ';'
        header = 'font-size:10px;letter-spacing:3px;color:' + theme['accent'] + ';'
        title_style = 'font-size:24px;line-height:1.5;font-weight:700;color:' + deep + ';'
    elif profile == 'editorial':
        style = 'padding:20px 18px;background:transparent;border-top:3px solid ' + main + ';border-bottom:1px solid ' + border + ';'
        header = 'font-size:10px;letter-spacing:2px;color:' + theme['accent'] + ';font-weight:700;'
        title_style = 'font-size:23px;line-height:1.55;font-weight:700;color:' + deep + ';'
    elif profile == 'silver-doc':
        style = 'padding:21px 18px;background:' + light + ';border:1px solid ' + border + ';border-left:5px solid ' + main + ';'
        header = 'font-size:10px;letter-spacing:2px;color:' + main + ';font-weight:700;'
        title_style = 'font-size:23px;line-height:1.5;font-weight:700;color:' + deep + ';'
    elif profile == 'tech':
        style = 'padding:23px 20px;background:' + gradient(theme) + ';border-radius:5px;border-bottom:3px solid ' + theme['accent'] + ';'
        header = 'font-size:10px;letter-spacing:2px;color:#FFFFFF;opacity:0.8;'
        title_style = 'font-size:24px;line-height:1.5;font-weight:800;color:#FFFFFF;'
    else:
        style = 'padding:24px 20px;background:' + light + ';border-left:4px solid ' + main + ';'
        header = 'font-size:10px;letter-spacing:2px;color:' + main + ';font-weight:700;'
        title_style = 'font-size:24px;line-height:1.5;font-weight:700;color:' + deep + ';'
    alignment = 'text-align:center;' if profile in {'print', 'whitespace'} else ''
    html = '<section style="margin:0 0 30px;' + style + '">'
    html += para('WECHAT ARTICLE', 'margin-bottom:10px;' + header + alignment)
    html += '<p style="margin:0 0 9px;' + title_style + alignment + '">' + leaf(title) + '</p>'
    if subtitle:
        subtitle_color = theme['accent'] if profile in {'impact', 'magazine', 'tech'} else theme.get('text', '#6B7280')
        if profile in {'impact', 'magazine', 'tech'} and subtitle_color == '#E6EAF2':
            subtitle_color = '#B8C2D4'
        html += '<p style="margin:0;font-size:12px;line-height:1.8;color:' + subtitle_color + ';' + alignment + '">' + leaf(subtitle) + '</p>'
    return html + '</section>'


def render_toc(data, theme):
    headings = [section['heading'] for section in data['sections'] if section.get('heading')]
    profile = layout_of(theme)
    if profile not in THEMES_WITH_TOC or len(headings) < 3:
        return ''
    if theme['id'] == 'green-fishing':
        rows = []
        for index, heading in enumerate(headings, 1):
            rows.append('<section style="display:inline-block;vertical-align:top;width:46%;margin:0 2% 12px 0;box-sizing:border-box;border-left:2px solid ' + (theme['main'] if index == 1 else theme['border']) + ';padding-left:9px;">'
                        + para('{:02d}'.format(index), 'margin-bottom:2px;font-size:11px;color:' + theme['main'] + ';font-weight:700;')
                        + para(heading, 'margin-bottom:0;font-size:12px;line-height:1.6;color:#374151;') + '</section>')
        return '<section style="margin:0 0 28px;padding:14px 16px;background:#F9FAFB;border:1px solid #F3F4F6;border-radius:12px;">' + para('本篇目录', 'margin-bottom:10px;font-size:10px;letter-spacing:2px;color:#9CA3AF;font-weight:700;') + ''.join(rows) + '</section>'
    rows = []
    for index, heading in enumerate(headings, 1):
        number = '{:02d}'.format(index)
        if profile == 'impact':
            row_style = 'padding:9px 11px;margin:0 0 6px;background:' + theme['main'] + ';border-left:3px solid ' + theme['accent'] + ';color:#FFFFFF;'
            number_style = 'color:' + theme['accent'] + ';'
        elif profile == 'rounded':
            row_style = 'padding:10px 12px;margin:0 0 7px;background:' + theme['light'] + ';border-radius:12px;color:' + theme['deep'] + ';'
            number_style = 'color:' + theme['main'] + ';'
        elif profile == 'print':
            row_style = 'padding:6px 4px;margin:0;border-bottom:1px solid ' + theme['border'] + ';text-align:center;color:' + theme['deep'] + ';'
            number_style = 'color:' + theme['accent'] + ';'
        elif profile == 'ticket':
            row_style = 'padding:9px 11px;margin:0 0 7px;background:' + theme['light'] + ';border:1px solid ' + theme['deep'] + ';box-shadow:2px 2px 0 ' + theme['deep'] + ';color:' + theme['deep'] + ';'
            number_style = 'color:' + theme['main'] + ';font-weight:800;'
        else:
            row_style = 'padding:8px 4px;margin:0;border-bottom:1px solid ' + theme['border'] + ';color:' + theme['deep'] + ';'
            number_style = 'color:' + theme['main'] + ';font-weight:700;'
        rows.append('<p style="font-size:13px;line-height:1.6;' + row_style + '"><span style="margin-right:9px;' + number_style + '">' + leaf(number) + '</span>' + leaf(heading) + '</p>')
    return ('<section style="margin:0 0 28px;padding:14px 16px;background:' + theme['light']
            + ';border:1px solid ' + theme['border'] + ';"><p style="margin:0 0 9px;font-size:10px;letter-spacing:2px;color:'
            + theme['main'] + ';font-weight:700;">' + leaf('CONTENTS') + '</p>' + ''.join(rows) + '</section>')


def render_chapter_heading(section, chapter, theme):
    profile = layout_of(theme)
    main, deep, light, border = theme['main'], theme['deep'], theme['light'], theme['border']
    heading = section['heading']
    label = section.get('label') or 'CHAPTER {:02d}'.format(chapter)
    number = '{:02d}'.format(chapter)
    if theme['id'] == 'green-fishing':
        return ('<section style="margin:30px 0 16px;padding:12px 16px;background:' + light + ';border-left:4px solid ' + main + ';border-radius:0 8px 8px 0;">'
                + '<p style="margin:0;font-size:18px;font-weight:800;color:#111827;line-height:1.6;"><span style="color:' + main + ';margin-right:8px;">' + leaf(number) + '</span>' + leaf(heading) + '</p>'
                + (para(section['label'], 'margin:3px 0 0;font-size:10px;letter-spacing:2px;color:' + theme['accent'] + ';') if section.get('label') else '') + '</section>')
    if profile == 'impact':
        surface = theme.get('card', main) if theme.get('text') == '#E6EAF2' else main
        title_color = '#FFFFFF'
        return '<section style="margin:30px 0 18px;padding:13px 15px;background:' + surface + ';border-left:4px solid ' + theme['accent'] + ';">' + '<p style="margin:0 0 3px;font-size:9px;letter-spacing:2px;color:' + theme['accent'] + ';">' + leaf(label) + '</p><p style="margin:0;font-size:17px;line-height:1.55;font-weight:800;color:' + title_color + ';">' + leaf(heading) + '</p></section>'
    if profile == 'rounded':
        return '<section style="margin:28px 0 14px;"><p style="margin:0 0 7px;"><span style="display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:50%;background:' + main + ';color:#FFFFFF;font-size:11px;font-weight:700;">' + leaf(number) + '</span><span style="margin-left:8px;font-size:9px;letter-spacing:1px;color:' + theme['accent'] + ';">' + leaf(label) + '</span></p><p style="margin:0;font-size:19px;line-height:1.55;font-weight:700;color:' + deep + ';font-family:\'Songti SC\',\'STSong\',serif;">' + leaf(heading) + '</p></section>'
    if profile == 'print':
        ordinal = chinese_number(chapter)
        return '<section style="margin:30px 0 18px;padding:12px 8px;border-top:1px solid ' + border + ';border-bottom:1px solid ' + border + ';text-align:center;"><p style="margin:0 0 5px;font-size:10px;letter-spacing:3px;color:' + theme['accent'] + ';">' + leaf('第 ' + ordinal + ' 章') + '</p><p style="margin:0;font-size:18px;line-height:1.6;font-family:\'Songti SC\',\'STSong\',serif;color:' + deep + ';">' + leaf(heading) + '</p></section>'
    if profile == 'whitespace':
        return '<section style="margin:42px 0 18px;text-align:center;"><p style="margin:0 0 6px;font-size:9px;letter-spacing:3px;color:' + theme['accent'] + ';">' + leaf(label) + '</p><p style="margin:0;font-size:21px;line-height:1.6;font-family:\'Songti SC\',\'STSong\',serif;font-weight:500;color:' + deep + ';">' + leaf(heading) + '</p><p style="margin:12px auto 0;width:32px;border-top:1px solid ' + border + ';">' + leaf('') + '</p></section>'
    if profile == 'ticket':
        return '<section style="margin:26px 0 15px;padding:10px 12px;background:' + light + ';border:2px solid ' + deep + ';box-shadow:3px 3px 0 ' + deep + ';"><p style="margin:0 0 4px;font-size:9px;letter-spacing:2px;color:' + main + ';font-weight:800;">' + leaf('TICKET / ' + number) + '</p><p style="margin:0;font-size:17px;line-height:1.5;font-weight:800;color:' + deep + ';">' + leaf(heading) + '</p></section>'
    if profile == 'editorial':
        return '<section style="margin:32px 0 16px;padding:8px 0;border-top:2px solid ' + main + ';border-bottom:1px solid ' + border + ';"><p style="margin:0 0 2px;font-size:10px;letter-spacing:2px;color:' + theme['accent'] + ';">' + leaf(label) + '</p><p style="margin:0;font-size:19px;line-height:1.55;font-weight:700;color:' + deep + ';">' + leaf(heading) + '</p></section>'
    if profile == 'minimal':
        return '<section style="margin:34px 0 16px;padding:10px 0;border-top:1px solid ' + border + ';"><p style="margin:0 0 -2px;font-size:26px;line-height:1;color:' + border + ';font-weight:700;">' + leaf(number) + '</p><p style="margin:0;font-size:19px;line-height:1.55;font-weight:700;color:' + deep + ';">' + leaf(heading) + '</p><p style="margin:8px 0 0;border-top:1px solid ' + border + ';">' + leaf('') + '</p></section>'
    if profile == 'journal':
        return '<section style="margin:30px 0 15px;padding:9px 12px;border-top:2px solid ' + deep + ';border-bottom:1px solid ' + border + ';"><p style="margin:0 0 3px;font-size:9px;letter-spacing:2px;color:' + theme['accent'] + ';font-weight:700;">' + leaf(label) + '</p><p style="margin:0;font-size:18px;line-height:1.5;font-weight:700;color:' + deep + ';">' + leaf(heading) + '</p></section>'
    if profile == 'silver-doc':
        return '<section style="margin:30px 0 15px;padding:9px 12px;background:' + light + ';border-left:3px solid ' + main + ';"><p style="margin:0 0 2px;font-size:9px;letter-spacing:2px;color:' + theme['accent'] + ';">' + leaf(number + ' / ' + label) + '</p><p style="margin:0;font-size:18px;line-height:1.55;font-weight:700;color:' + deep + ';">' + leaf(heading) + '</p></section>'
    if profile == 'tech':
        return '<section style="margin:30px 0 16px;padding:12px 14px;background:' + deep + ';border-left:4px solid ' + theme['accent'] + ';"><p style="margin:0 0 3px;font-size:9px;letter-spacing:2px;color:' + theme['accent'] + ';">' + leaf('MODULE ' + number) + '</p><p style="margin:0;font-size:18px;line-height:1.55;font-weight:700;color:#FFFFFF;">' + leaf(heading) + '</p></section>'
    if profile == 'classic':
        return '<section style="margin:32px 0 16px;padding:8px 0;border-bottom:1px solid ' + border + ';"><p style="margin:0 0 3px;font-size:10px;color:' + main + ';font-weight:700;">' + leaf(number + ' / ' + label) + '</p><p style="margin:0;font-size:19px;line-height:1.55;font-weight:700;color:' + deep + ';">' + leaf(heading) + '</p></section>'
    return '<section style="margin:30px 0 16px;padding:8px 0;border-bottom:2px solid ' + border + ';"><p style="margin:0 0 3px;font-size:10px;letter-spacing:2px;color:' + main + ';font-weight:700;">' + leaf(label) + '</p><p style="margin:0;font-size:19px;line-height:1.55;font-weight:700;color:' + deep + ';">' + leaf(heading) + '</p></section>'


def render_items(paragraph, theme):
    kind = paragraph['kind']
    items = paragraph['items']
    profile = layout_of(theme)
    if kind == 'flow' and theme['id'] == 'green-fishing':
        parts = []
        for index, item in enumerate(items):
            if index:
                parts.append('<span style="display:inline-block;margin:4px;color:#9CA3AF;">' + leaf('→') + '</span>')
            last = index == len(items) - 1
            parts.append('<section style="display:inline-block;vertical-align:middle;max-width:100%;box-sizing:border-box;margin:4px 0;padding:10px 12px;background:' + (theme['light'] if last else '#FFFFFF') + ';border:1px solid ' + (theme['border'] if last else '#E5E7EB') + ';border-radius:8px;">'
                         + para(item, 'margin-bottom:0;font-size:14px;font-weight:700;color:' + (theme['main'] if last else '#111827') + ';') + '</section>')
        return '<section style="margin:4px 0 22px;padding:16px;background:#F9FAFB;border:1px solid #F3F4F6;border-radius:12px;text-align:center;">' + para(paragraph.get('label', '实施路径'), 'margin-bottom:10px;font-size:11px;color:#6B7280;') + ''.join(parts) + '</section>'
    if kind == 'flow':
        parts = []
        for index, item in enumerate(items):
            if index:
                parts.append('<span style="display:inline-block;margin:3px 8px;color:'
                             + theme['main'] + ';font-weight:700;">' + leaf('→') + '</span>')
            parts.append('<span style="display:inline-block;margin:3px 0;padding:7px 10px;background:' + theme.get('card', '#FFFFFF') + ';border:1px solid '
                         + theme['border'] + ';border-radius:' + ('2px' if profile in {'editorial', 'ticket', 'impact'} else '14px' if profile == 'rounded' else '6px') + ';color:' + theme['deep']
                         + ';font-weight:700;">' + leaf(item) + '</span>')
        label = paragraph.get('label', '流程')
        return ('<section style="margin:4px 0 22px;padding:16px;background:' + theme['light']
                + ';border:1px solid ' + theme['border'] + ';border-radius:10px;text-align:center;">'
                + '<p style="margin:0 0 10px;font-size:11px;color:' + theme['main']
                + ';font-weight:700;">' + leaf(label.upper()) + '</p><p style="margin:0;font-size:14px;line-height:2.2;">'
                + ''.join(parts) + '</p></section>')
    if kind == 'tags':
        tags = ''.join('<span style="display:inline-block;margin:4px;padding:5px 11px;background:'
                       + theme['light'] + ';border:1px solid ' + theme['border']
                       + ';border-radius:999px;color:' + theme['deep'] + ';font-size:13px;font-weight:700;">'
                       + leaf(item) + '</span>' for item in items)
        return '<p style="margin:0 0 20px;text-align:center;line-height:2.1;">' + tags + '</p>'
    rows = []
    row_style = {
        'ticket': 'border:2px solid ' + theme['deep'] + ';border-radius:2px;box-shadow:3px 3px 0 ' + theme['deep'] + ';',
        'rounded': 'border:0;border-radius:14px;box-shadow:0 4px 14px ' + theme['shadow'] + ';',
        'print': 'border:0;border-bottom:1px solid ' + theme['border'] + ';border-radius:0;',
        'whitespace': 'border:0;border-bottom:1px solid ' + theme['border'] + ';border-radius:0;',
        'impact': 'border:0;border-left:4px solid ' + theme['accent'] + ';border-radius:3px;',
    }.get(profile, 'border:1px solid ' + theme['border'] + ';border-radius:6px;')
    for index, item in enumerate(items, 1):
        prefix = '{}'.format(index) if kind == 'step' else '•'
        rows.append('<section style="margin:0 0 10px;padding:11px 13px;background:' + theme.get('card', theme['light']) + ';' + row_style + '"><p style="margin:0;font-size:15px;line-height:1.8;">'
                    + '<span style="display:inline-block;min-width:24px;margin-right:8px;color:' + theme['main']
                    + ';font-weight:700;">' + leaf(prefix) + '</span>' + leaf(item) + '</p></section>')
    return '<section style="margin:0 0 20px;">' + ''.join(rows) + '</section>'


def render_relation(paragraph, theme):
    profile = layout_of(theme)
    radius = '2px' if profile in {'ticket', 'editorial', 'impact'} else '14px' if profile == 'rounded' else '0' if profile in {'print', 'whitespace', 'minimal'} else '8px'
    shadow = '4px 4px 0 ' + theme['deep'] if profile == 'ticket' else '0 3px 10px ' + theme['shadow']
    rows = []
    for item in paragraph['items']:
        rows.append('<section style="margin:0 0 10px;padding:13px 14px;background:' + theme.get('card', '#FFFFFF') + ';border:1px solid '
                    + theme['border'] + ';border-radius:' + radius + ';box-shadow:' + shadow + ';"><p style="margin:0 0 3px;font-size:15px;color:' + theme['main']
                    + ';font-weight:700;">' + leaf(item['title']) + '</p>'
                    + para(item['text'], 'text-indent:2em;margin-bottom:0;font-size:14px;color:' + theme.get('text', '#4B5563') + ';') + '</section>')
    label = paragraph.get('label', '')
    heading = (para(label, 'margin-bottom:10px;font-size:12px;color:' + theme['main'] + ';font-weight:700;')
               if label else '')
    return '<section style="margin:4px 0 22px;">' + heading + ''.join(rows) + '</section>'


def render_text_component(paragraph, theme):
    kind = paragraph.get('kind', 'paragraph')
    profile = layout_of(theme)
    content = highlighted(paragraph, theme)
    base = '<p style="margin:0;text-indent:2em;font-size:15px;line-height:1.9;text-align:justify;">' + content + '</p>'
    if kind == 'paragraph':
        return '<p style="margin:0 0 18px;font-size:14px;line-height:1.9;text-align:justify;text-indent:2em;">' + content + '</p>'
    if kind == 'subheading':
        return ('<p style="margin:24px 0 14px;padding-left:12px;border-left:4px solid ' + theme['main']
                + ';font-size:16px;line-height:1.6;font-weight:700;color:' + theme.get('text', '#111827') + ';">' + content + '</p>')
    if kind == 'quote' and theme['id'] == 'green-fishing':
        return ('<section style="margin:4px 0 22px;padding:14px 16px;background:#F9FAFB;border-left:3px solid #D1D5DB;">'
                + '<p style="margin:0;text-indent:2em;font-size:16px;line-height:1.9;color:#6B7280;">' + content + '</p>'
                + (para(paragraph['caption'], 'margin:10px 0 0;text-align:right;font-size:12px;color:#6B7280;') if paragraph.get('caption') else '') + '</section>')
    if kind == 'quote':
        caption = paragraph.get('caption', '')
        caption_color = '#D1D5DB' if profile in {'impact', 'tech', 'magazine'} else '#6B7280'
        caption_html = (para(caption, 'margin:10px 0 0;text-align:right;font-size:12px;color:' + caption_color + ';')
                        if caption else '')
        if profile in {'print', 'whitespace'}:
            return ('<section style="margin:8px 0 24px;padding:16px 8px;border-top:1px solid ' + theme['border'] + ';border-bottom:1px solid ' + theme['border'] + ';text-align:center;">'
                    + '<p style="margin:0;text-indent:2em;font-family:\'Songti SC\',\'STSong\',serif;font-size:16px;line-height:1.9;color:' + theme['deep'] + ';">' + content + '</p>' + caption_html + '</section>')
        if profile == 'rounded':
            return ('<section style="margin:4px 0 22px;padding:18px 20px;background:' + theme['light'] + ';border-radius:16px;">'
                    + '<p style="margin:0;text-indent:2em;font-family:\'Songti SC\',\'STSong\',serif;font-size:16px;line-height:1.9;color:' + theme['deep'] + ';">' + content + '</p>' + caption_html + '</section>')
        if profile == 'ticket':
            return ('<section style="margin:4px 0 22px;padding:16px;background:' + theme['light'] + ';border:2px solid ' + theme['deep'] + ';box-shadow:4px 4px 0 ' + theme['deep'] + ';">'
                    + '<p style="margin:0;text-indent:2em;font-size:16px;line-height:1.8;color:' + theme['deep'] + ';font-weight:700;">' + content + '</p>' + caption_html + '</section>')
        if profile == 'editorial':
            return ('<section style="margin:4px 0 22px;padding:14px 17px;background:' + theme['light'] + ';border-left:3px solid ' + theme['accent'] + ';">'
                    + '<p style="margin:0;text-indent:2em;font-size:15px;line-height:1.9;color:' + theme['deep'] + ';font-weight:600;">' + content + '</p>' + caption_html + '</section>')
        if profile == 'impact':
            surface = theme.get('card', theme['main']) if theme.get('text') == '#E6EAF2' else theme['light']
            quote_color = theme['accent'] if theme.get('text') == '#E6EAF2' else theme['deep']
            return ('<section style="margin:4px 0 22px;padding:16px 18px;background:' + surface + ';border-left:4px solid ' + theme['accent'] + ';border-radius:4px;">'
                    + '<p style="margin:0;text-indent:2em;font-size:16px;line-height:1.8;color:' + quote_color + ';font-weight:700;">' + content + '</p>' + caption_html + '</section>')
        return ('<section style="margin:4px 0 22px;padding:20px;background:' + gradient(theme)
                + ';border-radius:12px;box-shadow:0 4px 14px ' + theme['shadow'] + ';">'
                + '<p style="margin:0 0 6px;font-size:28px;line-height:1;color:#FFFFFF;opacity:0.55;">'
                + leaf('“') + '</p><p style="margin:0;text-indent:2em;font-size:16px;line-height:1.9;color:#FFFFFF;font-weight:700;">'
                + content + '</p>' + caption_html + '</section>')
    if kind == 'command':
        label = paragraph.get('label', '现场问题')
        return ('<section style="margin:4px 0 22px;padding:17px 18px;background:' + gradient(theme)
                + ';border-radius:10px;box-shadow:0 4px 12px ' + theme['shadow'] + ';">'
                + para(label, 'margin-bottom:7px;font-size:11px;color:#FFFFFF;font-weight:700;opacity:0.8;')
                + '<p style="margin:0;text-indent:2em;font-size:16px;line-height:1.8;color:#FFFFFF;font-weight:700;">'
                + content + '</p></section>')
    radius = '16px' if profile == 'rounded' else '2px' if profile in {'ticket', 'editorial', 'impact'} else '0' if profile in {'print', 'whitespace', 'minimal'} else '12px'
    if kind == 'judgment':
        label = paragraph.get('label', '核心判断')
        return ('<section style="margin:4px 0 22px;padding:20px;background:' + theme['light']
                + ';border:1px solid ' + theme['border'] + ';border-radius:' + radius + ';">'
                + para(label, 'margin-bottom:8px;font-size:11px;color:' + theme['main'] + ';font-weight:700;')
                + '<p style="margin:0;text-indent:2em;font-size:15px;line-height:1.9;font-weight:700;color:' + theme.get('text', theme['deep']) + ';">' + content + '</p></section>')
    if kind == 'data':
        label = paragraph.get('label', '关键数据')
        radius = '2px' if profile in {'ticket', 'editorial', 'impact'} else '14px' if profile == 'rounded' else '0' if profile in {'print', 'whitespace', 'minimal'} else '8px'
        return ('<section style="margin:4px 0 22px;padding:16px;background:' + theme.get('card', '#FFFFFF') + ';border:1px solid '
                + theme['border'] + ';border-radius:' + radius + ';box-shadow:' + ('4px 4px 0 ' + theme['deep'] if profile == 'ticket' else '0 3px 12px ' + theme['shadow']) + ';">'
                + para(label, 'margin-bottom:5px;font-size:11px;color:' + theme['main'] + ';font-weight:700;')
                + base + '</section>')
    label = paragraph.get('label', '导读' if kind == 'intro' else '重点')
    return ('<section style="margin:4px 0 22px;padding:15px 17px;background:' + theme['light']
            + ';border-left:3px solid ' + theme['main'] + ';border-radius:' + radius + ';">'
            + para(label, 'margin-bottom:5px;font-size:11px;color:' + theme['main'] + ';font-weight:700;')
            + base + '</section>')


def render_body(data, refs):
    theme_id = data.get('theme', 'green-fishing')
    theme = dict(THEMES[theme_id], id=theme_id)
    main, light, border = theme['main'], theme['light'], theme['border']
    out = ['<section style="max-width:677px;margin:0 auto;padding:0 20px;box-sizing:border-box;background:' + theme.get('surface', '#FFFFFF') + ';color:' + theme.get('text', '#374151') + ';font-family:-apple-system,BlinkMacSystemFont,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;line-height:1.9;letter-spacing:0;">']
    out.append('<section style="padding:15px 17px;margin:0 0 20px;background:' + light
               + ';border:1px solid ' + border + ';border-radius:10px;">'
               + para('摘要', 'margin-bottom:4px;font-size:11px;color:' + main + ';font-weight:700;')
               + para(data['summary'], 'text-indent:2em;margin-bottom:0;font-size:14px;color:' + theme.get('text', '#4B5563') + ';') + '</section>')
    rendering = data.get('rendering', {})
    if rendering.get('auto_cover', True):
        out.append(render_cover(data, theme))
    if rendering.get('auto_toc', True):
        out.append(render_toc(data, theme))
    for component in data.get('opening_components', []):
        out.append(render_component(component, theme))
    figures = {item['id']: item for item in data.get('figures', [])}
    numbers = {ref: '图' + chinese_number(index) for index, ref in enumerate(refs, 1)}
    chapter = 0
    for section in data['sections']:
        if section.get('heading'):
            chapter += 1
            if rendering.get('auto_chapter_headings', True):
                out.append(render_chapter_heading(section, chapter, theme))
        for paragraph in section['paragraphs']:
            kind = paragraph.get('kind', 'paragraph')
            if kind == 'component':
                out.append(render_component(paragraph, theme))
            elif kind in ITEM_KINDS:
                out.append(render_items(paragraph, theme))
            elif kind == 'relation':
                out.append(render_relation(paragraph, theme))
            else:
                out.append(render_text_component(paragraph, theme))
            ref = paragraph.get('figure_after')
            if ref:
                figure, number = figures[ref], numbers[ref]
                if figure['type'] == 'network' and figure.get('included_in_article'):
                    source = figure['source']
                    out.append('<section style="margin:0 0 20px;"><img src="' + escape(figure['image_url'], quote=True) + '" alt="' + number + '" style="max-width:100%;height:auto;display:block;margin:0 auto;">' + para(number + '　' + figure.get('caption', '') + '　图源：' + source['publisher'], 'font-size:11px;color:#6B7280;') + '</section>')
                else:
                    out.append('<section style="margin:0 0 20px;padding:20px;background:#F9FAFB;border:1px dashed ' + border + ';text-align:center;">' + para('（' + number + '）', 'margin-bottom:0;color:#6B7280;') + '</section>')
    if data.get('sources'):
        out.append(para('资料来源', 'font-size:13px;font-weight:700;'))
        for source in data['sources']:
            citation = source['publisher'] + '，《' + source['title'] + '》'
            if source.get('author'):
                citation += '，' + source['author']
            out.append(para(citation, 'margin-bottom:8px;font-size:11px;'))
    out.append('</section>')
    body = preserve_backgrounds('\n'.join(out))
    visible = unescape(re.sub(r'<[^>]*>', '', body))
    for prompt in prompt_values(data):
        require(prompt not in visible, '正文混入了完整图片提示词，请将提示词移到figures/covers')
    errors = check(body)
    require(not errors, '正文结构检查失败：' + '；'.join(errors))
    return body


def render_markdown(data, refs):
    lines = ['> 摘要：' + data['summary'], '', '# ' + data['title'], '']
    if data.get('subtitle'):
        lines.extend([data['subtitle'], ''])
    for component in data.get('opening_components', []):
        lines.extend(render_component_markdown(component))
        lines.append('')
    figures = {item['id']: item for item in data.get('figures', [])}
    numbers = {ref: '图' + chinese_number(index) for index, ref in enumerate(refs, 1)}
    for section in data['sections']:
        if section.get('heading'):
            lines.extend(['## ' + section['heading'], ''])
        for paragraph in section['paragraphs']:
            kind = paragraph.get('kind', 'paragraph')
            if kind == 'component':
                lines.extend(render_component_markdown(paragraph))
                lines.append('')
            elif kind in {'list', 'step'}:
                lines.extend([('{}.'.format(index) if kind == 'step' else '-') + ' ' + item for index, item in enumerate(paragraph['items'], 1)])
                lines.append('')
            elif kind == 'flow':
                if paragraph.get('label'):
                    lines.extend(['**' + paragraph['label'] + '**', ''])
                lines.extend([' → '.join(paragraph['items']), ''])
            elif kind == 'tags':
                lines.extend(['关键词：' + '、'.join(paragraph['items']), ''])
            elif kind == 'relation':
                if paragraph.get('label'):
                    lines.extend(['**' + paragraph['label'] + '**', ''])
                for item in paragraph['items']:
                    lines.extend(['- **' + item['title'] + '**：' + item['text']])
                lines.append('')
            else:
                prefix = '### ' if kind == 'subheading' else ('> ' if kind in {'intro', 'quote', 'judgment', 'callout', 'command'} else '')
                lines.extend([prefix + paragraph['text'], ''])
            ref = paragraph.get('figure_after')
            if ref:
                figure, number = figures[ref], numbers[ref]
                lines.extend(['（' + number + '）', ''])
                if figure['type'] == 'network' and figure.get('included_in_article'):
                    lines.extend(['![' + number + '](' + figure['image_url'] + ')', '', '图源：' + figure['source']['publisher'] + '　' + figure['source']['url'], ''])
    prompts_enabled = data.get('ai_image_prompts', True)
    if prompts_enabled:
        lines.extend(['---', '', '## 正文配图提示词（制作附录，不进入公众号排版正文）', ''])
        if not refs:
            lines.extend(['本篇未设置正文配图。', ''])
    for ref in (refs if prompts_enabled else []):
        figure = figures[ref]
        if not figure.get('prompt_cn'):
            continue
        lines.extend(['### ' + numbers[ref], '', '用途：' + figure.get('purpose', '网络配图'), '', '画面设计：' + figure.get('design', '保持网络原图构图'), '', '建议规格：4:3，1600×1200；网络原图保持实际比例。', '', '中文正向提示词：', '', figure['prompt_cn'], '', '中文负面提示词：', '', figure.get('negative_prompt_cn', ''), ''])
        if figure.get('overlay_text'):
            lines.extend(['后期排版内容（不由图片模型生成）：', '', figure['overlay_text'], ''])
        if figure.get('caption'):
            lines.extend(['图注：' + figure['caption'], ''])
        if isinstance(figure.get('source'), dict):
            source = figure['source']
            for key, label in [('publisher', '发布者'), ('page_title', '来源页'), ('url', '原始出处'), ('license', '许可说明')]:
                if source.get(key):
                    lines.extend([label + '：' + source[key], ''])
    if prompts_enabled:
        lines.extend(['## 封面方案与提示词（仅方案，未生成封面图片）', ''])
    for cover in sorted(data.get('covers', []), key=lambda item: item['id']):
        ratio = ('2.35:1，2350×1000' if cover['ratio'] == '2.35:1'
                 else '1:1，1600×1600')
        lines.extend(['### 封面' + ('A' if cover['id'] == 'cover-a' else 'B'), '', '创意：' + cover['concept'], '', '画面设计：' + cover['design'], '', '规格：' + ratio + '。', '', '中文无字背景提示词：', '', cover['background_prompt_cn'], '', '中文负面提示词：', '', cover['negative_prompt_cn'], '', '后期标题文字：' + cover['title_text'], '', '标题排版说明：' + cover['title_layout'], ''])
    if data.get('sources'):
        lines.extend(['## 资料来源', ''])
        for source in data['sources']:
            lines.extend(['- ' + source['publisher'] + '，《' + source['title'] + '》' + ('，' + source['author'] if source.get('author') else '') + ' ' + source['url'], '  支持：' + '；'.join(source['supports']), ''])
    if data.get('research_period'):
        period = data['research_period']
        lines.extend(['研究窗口：{} 至 {}（{}）。'.format(period.get('start', ''), period.get('end', ''), period.get('timezone', '')), ''])
    for key, title in [('uncertainties', '说明与不确定性'), ('image_rights_notes', '图片使用说明')]:
        if data.get(key):
            lines.extend(['## ' + title, ''] + ['- ' + text for text in data[key]] + [''])
    return '\n'.join(lines)


def render_preview(data, body):
    button_color = THEMES[data.get('theme', 'green-fishing')]['main']
    # 工具页面允许script/id；复制区域仅含已经通过检查的正文片段。
    return '''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>''' + escape(data['title']) + ''' · 排版预览</title></head>
<body style="margin:0;background:#EEE;font-family:system-ui,sans-serif;">
<section style="max-width:720px;margin:0 auto;background:white;padding:20px 0;">
<section style="text-align:center;padding:0 20px 20px;"><button id="copy" type="button" style="appearance:none;-webkit-appearance:none;display:inline-block;padding:12px 30px;border:0;border-radius:12px;background:''' + button_color + ''';color:#FFFFFF;font-family:inherit;font-size:15px;font-weight:600;line-height:1.5;cursor:pointer;">复制全文</button>
<p id="status" role="status" style="font-size:13px;color:#666;">复制后粘贴到公众号编辑器，并检查手机预览。</p></section>
<section id="article">''' + body + '''</section></section>
<script>
document.getElementById('copy').addEventListener('click', async function () {
  const article = document.getElementById('article');
  const status = document.getElementById('status');
  try {
    if (!window.isSecureContext || !navigator.clipboard || !window.ClipboardItem) throw new Error('fallback');
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([article.innerHTML], {type:'text/html'}),
      'text/plain': new Blob([article.innerText], {type:'text/plain'})
    })]);
    status.textContent = '已复制，请到公众号编辑器粘贴并预览。';
  } catch (err) {
    const range = document.createRange(); range.selectNodeContents(article);
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    let copied = false; try { copied = document.execCommand('copy'); } catch (_) {}
    if (copied) { selection.removeAllRanges(); status.textContent = '已复制，请到公众号编辑器粘贴并预览。'; }
    else { status.textContent = '正文已选中，请按 Ctrl+C 或 Cmd+C 手动复制。'; }
  }
});
</script></body></html>'''


def build(data, output_dir, overwrite=False):
    data = analyze_article(data)
    refs = validate(data)
    body = render_body(data, refs)
    original = render_markdown(data, refs)
    for prompt in prompt_values(data):
        require(prompt in original, '原稿缺少图片提示词')
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', '_', data['title']).strip(' .')[:64] or '公众号文章'
    files = {
        name + '_原稿.md': original,
        name + '_排版.html': body,
        name + '_预览.html': render_preview(data, body),
        'article.json': json.dumps(data, ensure_ascii=False, indent=2) + '\n',
    }
    output_dir = Path(output_dir)
    if not overwrite:
        existing = [str(output_dir / name) for name in files if (output_dir / name).exists()]
        require(not existing, '交付文件已存在；请换目录或显式加--overwrite：' + '，'.join(existing))
    output_dir.mkdir(parents=True, exist_ok=True)
    for name, content in files.items():
        (output_dir / name).write_text(content, encoding='utf-8')
    return [output_dir / name for name in files]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('article', type=Path)
    parser.add_argument('--output-dir', type=Path, required=True)
    parser.add_argument('--overwrite', action='store_true')
    parser.add_argument('--check-only', action='store_true')
    args = parser.parse_args()
    try:
        data = json.loads(args.article.read_text(encoding='utf-8'))
        if args.check_only:
            data = analyze_article(data)
            refs = validate(data)
            render_body(data, refs)
            print('结构与正文校验通过；未写入交付文件。')
        else:
            for path in build(data, args.output_dir, args.overwrite):
                print(path.resolve())
    except (OSError, UnicodeError, ValueError, TypeError, KeyError) as exc:
        parser.exit(1, '生成失败：{}\n'.format(exc))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
