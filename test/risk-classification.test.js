import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

test('ambiguous not-logged-in diagnostics do not invalidate an account', () => {
  const result = spawnSync('python', ['-c', `
import ast
import json
from enum import Enum
from pathlib import Path

source = Path('services/shortvideo-engine/upstream/app/risk.py')
tree = ast.parse(source.read_text(encoding='utf-8'))
function = next(node for node in tree.body if isinstance(node, ast.FunctionDef)
                and node.name == 'classify_platform_error')
class RiskCategory(str, Enum):
    SUCCESS = 'success'
    RISK = 'risk'
    AUTH = 'auth'
    NETWORK = 'network'
    BUSINESS = 'business'
namespace = {'RiskCategory': RiskCategory, 'TimeoutError': TimeoutError,
             'ConnectionError': ConnectionError}
exec(compile(ast.Module(body=[function], type_ignores=[]), str(source), 'exec'), namespace)
classify = namespace['classify_platform_error']
ambiguous = classify('possible not logged in; publish result not confirmed')
explicit = classify('logged_out:creator center redirected to login')
print(json.dumps([ambiguous[0].value, explicit[0].value]))
`], { encoding: 'utf8', windowsHide: true })

  assert.equal(result.status, 0, result.stderr || result.error?.message)
  assert.deepEqual(JSON.parse(result.stdout), ['business', 'auth'])
})
