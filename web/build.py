import json,shutil,os
os.makedirs('dist/fonts',exist_ok=True)
src=open('src.html',encoding='utf8').read()
eng=open('engine.js',encoding='utf8').read()
assert '/*ENGINE*/' in src
open('dist/index.html','w',encoding='utf8').write(src.replace('/*ENGINE*/',eng))
d=json.load(open('dict.json',encoding='utf8'))
open('dist/dict.js','w',encoding='utf8').write('window.IQAA_DICT='+json.dumps(d,ensure_ascii=False)+';')
open('dist/tasrif.js','w',encoding='utf8').write('window.IQAA_TASRIF='+open('tasrif.json',encoding='utf8').read()+';')
F='/home/claude/fonts/node_modules/@fontsource/'
for a,b in [('amiri/files/amiri-arabic-400-normal.woff2','amiri-400.woff2'),('amiri/files/amiri-arabic-700-normal.woff2','amiri-700.woff2'),('markazi-text/files/markazi-text-arabic-400-normal.woff2','markazi-400.woff2'),('markazi-text/files/markazi-text-arabic-600-normal.woff2','markazi-600.woff2')]:
    shutil.copy(F+a,'dist/fonts/'+b)
