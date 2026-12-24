# The OFL source fonts and their notices are included in the source bundle.
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
base=Path(__file__).resolve().parent.parent
text=''.join(f.read_text(encoding='utf-8') for f in (base/'src').glob('*') if f.suffix in ('.css','.js','.html'))
text+='云阙战歌攻城大战迷你军团神妖仙零一二三四五六七八九十百千萬0123456789·×＋－％＋…：★☆✦◆「」『』！、，。'
text+=''.join(chr(i) for i in range(32,127))
for name,out in [('mashanzheng','brush'),('zhimangxing','wild'),('notoserifsc','song')]:
 font=TTFont(base/'masters'/'fonts'/(name+'.ttf'),recalcTimestamp=False)
 ss=subset.Subsetter()
 ss.populate(text=text)
 ss.subset(font)
 if 'fvar' in font:font=instantiateVariableFont(font,{'wght':750})
 font.flavor='woff2'
 dest=base/'assets'/'fonts'/(out+'.woff2')
 font.save(dest)
 print(out,dest.stat().st_size)

