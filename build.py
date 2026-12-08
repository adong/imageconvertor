from pathlib import Path
import re,hashlib,base64
p=Path(__file__).resolve().parent;html=(p/'index.html').read_text();hashes=[]
def script(match):
 text=(p/match.group(1)).read_text();text=text.replace('</script','<\\/script');hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(text.encode()).digest()).decode()+"'");return '<script>'+text+'</script>'
# Keep script execution after the document is parsed, preserving original defer behavior.
scripts=re.findall(r'<script defer src="([^"]+)"></script>',html)
html=re.sub(r'<script defer src="[^"]+"></script>','',html)
content=''
for name in scripts:
 class M:
  def group(self,n): return name
 content+=script(M())
html=html.replace('</body>',content+'</body>')
css=(p/'style.css').read_text();stylehash="'sha256-"+base64.b64encode(hashlib.sha256(css.encode()).digest()).decode()+"'"
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html=html.replace("script-src 'self' 'unsafe-eval' blob:","script-src 'self' 'unsafe-eval' blob: "+' '.join(hashes)).replace("style-src 'self'","style-src 'self' "+stylehash)
html=html.replace('href="index.html"','href="#"')
licenses='\n\n'.join(f.name+'\n'+f.read_text() for f in sorted((p/'vendor').glob('*LICENSE*')))
html=html.replace('</body>','<script type="text/plain" id="third-party-licenses">'+licenses.replace('</script','<\\/script')+'</script></body>')
(p/'ImageConvertor.html').write_text(html)
print('Bundled',len(html.encode()),'bytes')
