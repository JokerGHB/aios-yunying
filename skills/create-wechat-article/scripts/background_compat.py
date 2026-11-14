"""Make solid backgrounds explicit and repeat the article canvas on child blocks."""
from html.parser import HTMLParser
import re


def preserve_backgrounds(fragment):
    class Parser(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=False)
            self.parts = []
            self.stack = []
            self.canvas = None

        def handle_starttag(self, tag, attrs):
            raw = self.get_starttag_text()
            style = dict(attrs).get('style', '')
            background = re.search(r'(?:^|;)\s*background\s*:\s*(#[0-9a-fA-F]{3,8}|white|black)\s*(?:;|$)', style)
            color = re.search(r'(?:^|;)\s*background-color\s*:\s*([^;]+)', style)
            if not self.stack:
                self.canvas = color.group(1) if color else (background.group(1) if background else None)
            addition = ''
            if background and not color:
                addition = 'background-color:' + background.group(1) + ';'
            elif len(self.stack) == 1 and tag in {'section', 'p'} and self.canvas and not color and not re.search(r'(?:^|;)\s*background(?:-image)?\s*:', style):
                addition = 'background-color:' + self.canvas + ';'
            if addition:
                if 'style' in dict(attrs):
                    raw = re.sub(r'(\bstyle\s*=\s*)([\"\'])(.*?)\2',
                                 lambda m: m.group(1) + m.group(2) + m.group(3).rstrip(';') + ';' + addition + m.group(2), raw, count=1, flags=re.S)
                else:
                    raw = raw[:-1] + ' style="' + addition + '">'
            self.parts.append(raw)
            if tag not in {'br', 'img', 'hr', 'meta', 'link', 'input'}:
                self.stack.append(tag)

        def handle_endtag(self, tag):
            self.parts.append('</' + tag + '>')
            if tag in self.stack:
                self.stack = self.stack[:len(self.stack) - 1 - self.stack[::-1].index(tag)]

        def handle_data(self, data): self.parts.append(data)
        def handle_entityref(self, name): self.parts.append('&' + name + ';')
        def handle_charref(self, name): self.parts.append('&#' + name + ';')
        def handle_comment(self, data): self.parts.append('<!--' + data + '-->')

    parser = Parser()
    parser.feed(fragment)
    parser.close()
    return ''.join(parser.parts)
