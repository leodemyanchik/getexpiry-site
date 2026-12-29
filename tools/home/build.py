# Собирает главную на девяти языках: template.html + тексты из langs.py.
# Запуск из любой папки: python tools/home/build.py. Готовые страницы руками не править.
import json, os, re
from html import escape as e
from langs import LANGS, DECK
ROOT=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))+os.sep
ORIGIN='https://getexpiry.me'
LOCALE={'en':'en_GB','pl':'pl_PL','de':'de_DE','fr':'fr_FR','es':'es_ES','it':'it_IT','pt-br':'pt_BR','ar':'ar_AR','ja':'ja_JP'}
route=lambda l:'/' if l=='en' else f'/{l}/'
tag=lambda l:'pt-BR' if l=='pt-br' else l
VERIFY='<meta name="google-site-verification" content="TT_KrtZv8TBBGbI5a-uX5AQjk9IeJ6hH_yXtuF1jxgo">\n'
ART={'headphones':('#511324','#8f1727'),'armchair':('#132d55','#0c4574'),'bag':('#142a56','#144599'),'serum':('#59142e','#85213f'),'hoodie':('#28233f','#493866'),'burger':('#582014','#8a2c1d'),
 'gift':('#241446','#492888'),'parcel':('#5e2a12','#a4481c'),'cup':('#3a2317','#6e4427'),'starbucks':('#0d5f4b','#0b302b')}
OWN={'ovs':('#6b6873','#3e3949')}   # у OVS приложение берёт серый из логотипа
STORE='https://apps.apple.com/app/id6780260457'
TPL=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'template.html'),encoding='utf-8').read()
def two(a,b,ln=True):
    return f'<span class="ln"><span>{e(a)}</span></span> <span class="ln soft"><span>{e(b)}</span></span>' if ln else f'{e(a)} <span class="soft">{e(b)}</span>'
for l,d in LANGS.items():
    base='/assets/home/'; code='pt-BR' if l=='pt-br' else l
    cfg=dict(base=base,rtl=bool(d.get('rtl')),screens=['screen-coupons.webp','screen-reminders.webp'] if l=='en' else [f'screen-coupons-{l}.webp',f'screen-reminders-{l}.webp'],
      rows=[[205,276],[277,361],[416,499],[500,584]] if l=='en' else [[203,274],[275,346],[402,473],[474,545]],
      tickets=[dict(n=n,id=i,p=p,v=v,d=x,a=a,c=OWN.get(i,ART[p])) for n,i,p,v,x,a in d['tickets']],
      deck=[[n,i,*DECK[i]] for n,i in d['deck']],**{k:d[k] for k in ['paper','mail','scraps','widget','off','card','family','shared']})
    T=d['tickets'][0]; st='?l='+d['store'] if d['store'] else ''
    steps=[('1.12','2.64',''),('2.78','4.32',''),('4.5','6.3',''),('6.93','7.72',' dark'),('8.12','99','')]
    v=dict(lang=code,dir=' dir="rtl"' if d.get('rtl') else '',style=f' style="{d["hs"]}"' if d.get('hs') else '',title=e(d['title']),desc=e(d['desc']),base=base,
      font=f'<style>@font-face{{font-family:Outfit;src:url({base}noto-{l}.woff) format("woff");font-weight:100 900;font-display:swap;unicode-range:{r}}}@font-face{{font-family:"DM Sans";src:url({base}noto-{l}.woff) format("woff");font-weight:100 900;font-display:swap;unicode-range:{r}}}</style>\n' if (r:={'ar':'U+600-6FF','ja':'U+3000-30FF,U+4E00-9FFF,U+FF00-FFEF'}.get(l)) else '',
      seo='\n'.join([(VERIFY if l=='en' else '')+f'<link rel="canonical" href="{ORIGIN}{route(l)}">',*[f'<link rel="alternate" hreflang="{tag(k)}" href="{ORIGIN}{route(k)}">' for k in LANGS],f'<link rel="alternate" hreflang="x-default" href="{ORIGIN}/">',
        f'<meta property="og:title" content="{e(d["title"])}">',f'<meta property="og:description" content="{e(d["desc"])}">','<meta property="og:type" content="website">',f'<meta property="og:url" content="{ORIGIN}{route(l)}">',
        f'<meta property="og:image" content="{ORIGIN}/assets/home/og.jpg">','<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',f'<meta property="og:locale" content="{LOCALE[l]}">',*[f'<meta property="og:locale:alternate" content="{LOCALE[k]}">' for k in LANGS if k!=l],'<meta name="twitter:card" content="summary_large_image">']),
      tip='<aside class="lang-tip" data-language-prompt hidden>\n  <p lang="pl">Ta strona jest też po polsku.</p>\n  <a class="button small" href="/pl/" lang="pl" data-site-language="pl">Otwórz po polsku</a><button type="button" lang="en" data-site-language="en">Stay in English</button>\n</aside>\n' if l=='en' else '',
      skip=e(d['skip']),top=e(d['top']),menu=e(d['menu']),foot=e(d['foot']),n1=e(d['nav'][0]),n2=e(d['nav'][1]),n3=e(d['nav'][2]),get=e(d['get']),download=e(d['download']),store=STORE+st,
      langs=''.join(f'<li><a href="{route(k)}" lang="{tag(k)}" hreflang="{tag(k)}" data-site-language="{k}"{" dir=rtl" if x.get("rtl") else ""}{" aria-current=page" if k==l else ""}>{x["name"]}</a></li>' for k,x in LANGS.items()),
      langname=e(f'{d["lang"]}: {d["name"]}'),langcode=l[:2].upper(),film=e(d['film']),many=e(d['days'][0]),one=e(d['days'][1]),
      reads=''.join(f'<li>{e(x)}</li>' for x in (T[0],T[3],T[4])),n_title=e(d['notif'][0]),n_text=e(d['notif'][1]),n_now=e(d['notif'][2]),shop=e(T[0]),value=e(T[3]),
      hero=two(*d['hero'][:2]),hero_p=e(d['hero'][2]),iphone=e(d['iphone']),hint=e(d['hint']),scroll=e(d['scroll']),
      steps='\n'.join(f'    <div class="step side{k}" data-in="{a}" data-out="{b}">\n      <h2>{two(*s[:2])}</h2>\n      <p>{e(s[2])}</p>\n    </div>' for (a,b,k),s in zip(steps,d['steps'])),
      pan=e(d['pan']),panels='\n'.join(f'      <article class="panel p-{k}">\n        <div class="copy"><h2>{two(*s[:2],ln=False)}</h2><p>{e(s[2])}</p></div>\n        <div class="art" aria-hidden="true"></div>\n      </article>' for k,s in zip(['mail','ten','home','fam'],d['panels'])),
      cards=two(*d['cards'][:2],ln=False),c1=e(d['cards'][2]),c2=e(d['cards'][3]),q=e(d['maker'][0]),m1=e(d['maker'][1]),m2=e(d['maker'][2]),
      guides='' if not d['guides'] else f'<section class="guides" aria-labelledby="guides-title">\n  <h2 id="guides-title">{e(d["guides"][0])}</h2>\n  <ul>\n'+''.join(f'    <li><a href="/{u}"><b>{e(a)}</b><span>{e(b)}</span></a></li>\n' for u,a,b in d['guides'][1:])+'  </ul>\n</section>\n',
      faq=e(d['faq'][0]),faqs='\n'.join(f'    <details><summary>{e(a)}</summary><p>{e(b)}</p></details>' for a,b in d['faq'][1:]),
      final=two(*d['final'],ln=False),priv=e(d['legal'][0]),terms=e(d['legal'][1]),legal=e(d['legal'][2]),
      cfg=json.dumps(cfg,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
    h=re.sub(r'\{\{(\w+)\}\}',lambda m:v[m[1]],TPL); p=ROOT+('' if l=='en' else l+'/')
    os.makedirs(p,exist_ok=True); open(p+'index.html','w',encoding='utf-8',newline='\n').write(h); print(l,len(h))
