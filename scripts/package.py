from pathlib import Path
import hashlib,json,zipfile,sys
root=Path(__file__).resolve().parents[1]
version=json.loads((root/'package.json').read_text())['version']
if len(sys.argv)>1 and sys.argv[1]!='v'+version: raise SystemExit('Tag does not match package.json version')
out=root/'dist';out.mkdir(exist_ok=True)
html=out/f'ImageConvertor-{version}.html';html.write_bytes((root/'ImageConvertor.html').read_bytes())
archive=out/f'ImageConvertor-{version}-offline.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
    for source,name in [(html,'ImageConvertor.html'),(root/'README.md','README.md'),(root/'VERIFICATION.md','VERIFICATION.md')]:z.write(source,name)
    for source in sorted((root/'docs').rglob('*')):
        if source.is_file():z.write(source,source.relative_to(root))
with zipfile.ZipFile(archive) as z:assert z.testzip() is None
(out/'SHA256SUMS.txt').write_text(''.join(f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n' for p in [html,archive]))
print('Packaged',version)
