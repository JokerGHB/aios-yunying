#!/usr/bin/env python3
"""Import an existing rendered article HTML file into rerunnable article JSON."""
import argparse
from html import unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re


class ArticleParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.started = False
        self.in_sources = False
        self.in_toc = False
        self.in_paragraph = False
        self.paragraph = []
        self.in_heading = False
        self.heading = []
        self.chapter = None
        self.sections = [{'heading': '', 'paragraphs': []}]
        self.source_paragraphs = []

    def handle_comment(self, text):
        text = text.strip()
        if text == '2. 前言正文':
            self.started = True
        elif text == '3. 前言导读':
            self.in_toc = True
        elif text == '资料来源':
            self.in_sources = True
        elif self.in_sources and text.startswith('END'):
            self.in_sources = False
        if self.in_toc and text.startswith('第一章'):
            self.in_toc = False
        if self.started and not self.in_sources and re.fullmatch(r'第[一二三四五六七八九十]+章', text):
            self.chapter = text
            self.sections.append({'heading': text, 'paragraphs': []})

    def handle_starttag(self, tag, attrs):
        if not self.started or self.in_sources:
            if self.in_sources and tag == 'p':
                self.in_paragraph = True
                self.paragraph = []
            return
        if tag == 'p':
            self.in_paragraph = True
            self.paragraph = []
        elif tag == 'h3':
            self.in_heading = True
            self.heading = []

    def handle_endtag(self, tag):
        if tag == 'p' and self.in_paragraph:
            text = _clean(''.join(self.paragraph))
            self.in_paragraph = False
            if not text:
                return
            if self.in_sources:
                self.source_paragraphs.append(text)
            elif not self.in_toc and not _is_layout_copy(text):
                self.sections[-1]['paragraphs'].append(text)
        elif tag == 'h3' and self.in_heading:
            heading = _clean(''.join(self.heading))
            self.in_heading = False
            if heading and self.chapter:
                self.sections[-1]['heading'] = heading

    def handle_data(self, data):
        if self.in_paragraph:
            self.paragraph.append(data)
        if self.in_heading:
            self.heading.append(data)


def _clean(text):
    return re.sub(r'\s+', ' ', unescape(text)).strip()


def _is_layout_copy(text):
    return (text in {'“', '”', '—— 数乘科技', '资料来源', 'THE END', 'END',
                     'WHY THESE THREE', 'THREE LISTS', 'HEALTHCARE', 'INFRASTRUCTURE'}
            or re.fullmatch(r'0[1-9]', text)
            or re.search(r'待补素材|此处插入：|^🖼$', text))


def _sources(paragraphs):
    result = []
    index = 0
    while index < len(paragraphs):
        text = paragraphs[index]
        url_index = index + 1
        if url_index >= len(paragraphs) or not re.match(r'https?://', paragraphs[url_index]):
            index += 1
            continue
        publisher, _, citation = text.partition('：')
        if not citation:
            publisher, _, citation = text.partition(':')
        title_match = re.search(r'《(.*?)》', citation)
        if title_match:
            result.append({
                'id': 'source-{:02d}'.format(len(result) + 1),
                'publisher': publisher.strip('“”"'),
                'title': title_match.group(1),
                'url': paragraphs[url_index],
                'supports': ['原稿列出的参考资料'],
            })
        index += 2
    return result


def import_html(path, title, summary, theme='red-white'):
    parser = ArticleParser()
    parser.feed(path.read_text(encoding='utf-8'))
    sections = []
    for section in parser.sections:
        paragraphs = section['paragraphs']
        if not paragraphs:
            continue
        converted = []
        cursor = 0
        # The source article expresses the onboarding framework as three named rows.
        while cursor < len(paragraphs):
            if (paragraphs[cursor] == '岗位表'
                    and cursor + 5 < len(paragraphs)
                    and paragraphs[cursor + 2] == '权限表'
                    and paragraphs[cursor + 4] == '考核表'):
                converted.append({'kind': 'relation', 'label': '让智能体入职的三张表', 'items': [
                    {'title': paragraphs[cursor], 'text': paragraphs[cursor + 1]},
                    {'title': paragraphs[cursor + 2], 'text': paragraphs[cursor + 3]},
                    {'title': paragraphs[cursor + 4], 'text': paragraphs[cursor + 5]},
                ]})
                cursor += 6
                continue
            text = paragraphs[cursor]
            trait_match = re.search(r'四个共同点\s*[：:]\s*(.*?)(?:。|$)', text)
            traits = re.findall(r'有\s*(单据|条款|验收|责任人)\s*（([^）]+)）', trait_match.group(1)) if trait_match else []
            if len(traits) >= 3:
                converted.append({'text': text[:trait_match.start(1)].rstrip()})
                converted.append({'kind': 'tags', 'label': '四个共同点',
                                  'items': [name + '：' + detail for name, detail in traits]})
            elif text.startswith('「') and text.endswith('」'):
                converted.append({'kind': 'quote', 'text': text[1:-1]})
            else:
                converted.append({'text': text})
            cursor += 1
        sections.append({'heading': section['heading'], 'paragraphs': converted})

    source_list = _sources(parser.source_paragraphs)
    return {
        'user_theme': title,
        'input_mode': 'provided',
        'title': title,
        'subtitle': '',
        'summary': summary,
        'theme': theme,
        'research_mode': 'provided',
        'ai_image_prompts': False,
        'rendering': {'auto_cover': True, 'auto_toc': True, 'auto_chapter_headings': True},
        'sections': sections,
        'figures': [],
        'covers': [],
        'sources': source_list,
        'uncertainties': [],
        'image_rights_notes': [],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('--title', required=True)
    parser.add_argument('--summary', required=True)
    parser.add_argument('--theme', default='red-white')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    data = import_html(args.html, args.title, args.summary, args.theme)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(args.output.resolve())


if __name__ == '__main__':
    main()
