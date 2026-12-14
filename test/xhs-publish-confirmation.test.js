import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

test('XHS confirmation lets the list render and bounds refreshes', () => {
  // Load the async helper without requiring a running browser or engine deps.
  const result = spawnSync('python', ['-c', `
import ast
import asyncio
from contextlib import suppress
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

source = Path('services/shortvideo-engine/upstream/app/platforms/xhs/browser_writes.py')
tree = ast.parse(source.read_text(encoding='utf-8'))
helper = next(node for node in tree.body if isinstance(node, ast.AsyncFunctionDef)
              and node.name == '_confirm_published_title')
PUBLISH_MANAGER_URL = 'https://creator.xiaohongshu.com/new/note-manager'
exec(compile(ast.Module(body=[helper], type_ignores=[]), str(source), 'exec'))

class Match:
    def __init__(self, visible): self.visible = visible
    async def is_visible(self): return self.visible

class Matches:
    def __init__(self, page): self.page = page
    async def count(self): return 2 if self.page.ready else 0
    def nth(self, index): return Match(index == 1)

class Page:
    def __init__(self, url=PUBLISH_MANAGER_URL, ready_after=3):
        self.url, self.ready_after = url, ready_after
        self.elapsed = self.reloads = self.navigations = 0
        self.closed = False
    @property
    def ready(self): return self.elapsed >= self.ready_after
    def is_closed(self): return self.closed
    def get_by_text(self, title, exact):
        assert title == '模型训练' and exact
        return Matches(self)
    async def goto(self, url, **kwargs):
        self.navigations += 1
        self.url = url
    async def reload(self, **kwargs):
        self.reloads += 1
        self.elapsed = 0  # Reload interrupts the pending list rendering.

class Interaction:
    def __init__(self, page): self.page = page
    async def pause(self, low, high):
        assert low >= 1
        self.page.elapsed += low

async def run():
    page = Page()
    assert await _confirm_published_title(page, '模型训练', Interaction(page))
    assert page.reloads == page.navigations == 0
    page = Page(url='https://creator.xiaohongshu.com/publish/success')
    assert await _confirm_published_title(page, '模型训练', Interaction(page))
    assert page.navigations == 1 and page.reloads == 0
    page = Page(ready_after=999)
    assert not await _confirm_published_title(page, '模型训练', Interaction(page), attempts=120)
    assert page.reloads == 2
    page = Page()
    page.closed = True
    assert not await _confirm_published_title(page, '模型训练', Interaction(page))
    assert page.elapsed == page.reloads == 0

asyncio.run(run())
`], { encoding: 'utf8', windowsHide: true })
  assert.equal(result.status, 0, result.stderr || result.error?.message)
})
