"""Read original Model 01 PPTX files without Office or third-party dependencies."""
import argparse, hashlib, json, posixpath, re, zipfile
from pathlib import Path
from xml.etree import ElementTree as E

p = argparse.ArgumentParser()
p.add_argument('--sources', type=Path, required=True)
p.add_argument('--output', type=Path, required=True)
args = p.parse_args()
NS = {'a':'http://schemas.openxmlformats.org/drawingml/2006/main', 'p':'http://schemas.openxmlformats.org/presentationml/2006/main', 'c':'http://schemas.openxmlformats.org/drawingml/2006/chart', 'r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
result = {}
for file in args.sources.glob('*.pptx'):
    segment = 'mcmv' if 'MCMV' in file.name else 'luxo'
    territory = 'sp' if 'Sao Paulo' in file.name else 'rio' if 'Rio de Janeiro' in file.name else 'nacional' if 'Nacional' in file.name else 'nordeste' if 'Nordeste' in file.name else 'sul'
    key = f'{segment}-{territory}'
    with zipfile.ZipFile(file) as z:
        presentation = E.fromstring(z.read('ppt/presentation.xml'))
        size = presentation.find('p:sldSz',NS)
        slides = []
        for name in sorted((n for n in z.namelist() if re.match(r'ppt/slides/slide\d+\.xml$',n)),key=lambda s:int(re.search(r'(\d+)\.xml',s)[1])):
            root = E.fromstring(z.read(name))
            texts = [''.join(t.itertext()) for t in root.findall('.//a:t',NS)]
            chart_data = []
            relfile = posixpath.join(posixpath.dirname(name),'_rels',posixpath.basename(name)+'.rels')
            rels = {x.attrib['Id']:x.attrib.get('Target','') for x in E.fromstring(z.read(relfile))} if relfile in z.namelist() else {}
            for chart in root.findall('.//c:chart',NS):
                target = rels[chart.attrib['{'+NS['r']+'}id']]
                chartname = posixpath.normpath(posixpath.join(posixpath.dirname(name),target)) if not target.startswith('/') else target[1:]
                cr = E.fromstring(z.read(chartname))
                series = []
                for s in cr.findall('.//c:ser',NS):
                    def vals(tag):
                        el = s.find('c:'+tag,NS)
                        return [n.text for n in el.findall('.//c:pt/c:v',NS)] if el is not None else []
                    series.append({'name':vals('tx'),'categories':vals('cat'),'values':vals('val')})
                chart_data.append({'part':chartname,'series':series})
            slides.append({'number':int(re.search(r'(\d+)\.xml',name)[1]),'text':'\n'.join(texts),'charts':chart_data,'images':len(root.findall('.//p:pic',NS))})
        result[key] = {'file':file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'dimensions':size.attrib,'slides':slides}
args.output.parent.mkdir(parents=True,exist_ok=True)
args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
for key,entry in result.items():
    print(key,len(entry['slides']),'slides',sum(len(s['charts']) for s in entry['slides']),'charts')
