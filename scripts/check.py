from pathlib import Path
import re, hashlib, base64
root=Path(__file__).resolve().parents[1]
html=(root/'ImageConvertor.html').read_text()
assert not re.search(r'<script[^>]+src=|<link[^>]+href=',html), 'Standalone file has external assets'
for content in re.findall(r'<script>([\s\S]*?)</script>',html):
    digest=base64.b64encode(hashlib.sha256(content.encode()).digest()).decode()
    assert "'sha256-"+digest+"'" in html, 'Script CSP hash mismatch'
assert "connect-src 'none'" in html
for name in ['README.md','VERIFICATION.md']:
    for link in re.findall(r'\]\(([^)]+)\)',(root/name).read_text()):
        if '://' not in link and not link.startswith('#'):
            assert (root/link.split('#')[0]).exists(),link
print('Standalone asset, CSP and documentation checks passed.')
