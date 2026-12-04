# Canlı site logosu (tasarim.js/.css) ile marka/logo SVG dosyasını 8x büyütmede piksel karşılaştırır.
import sys, re
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageStat
tema, dosya = sys.argv[1], sys.argv[2]
svg=open(dosya).read()
vb=[float(x) for x in re.search(r"viewBox='([^']+)'",svg).group(1).split()]
with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={"width":1100,"height":300},device_scale_factor=8)
    cx.add_init_script("try{sessionStorage.setItem('f1-mo2-isik','1');localStorage.setItem('f1-tema','%s')}catch(e){}" % tema)
    pg=cx.new_page(); pg.route("http*://**", lambda r: r.abort())
    pg.goto("file:///home/claude/f1-takip/index.html?nav=v3"); pg.wait_for_timeout(2500)
    o=pg.evaluate("""(()=>{const l=document.querySelector('.rc-logo'),a=document.querySelector('.rc-ad');
      const lr=l.getBoundingClientRect(), ar=a.getBoundingClientRect(); const cx=lr.left+lr.width/2, cy=lr.top+lr.height/2;
      return {x:cx-l.offsetWidth/2, y:Math.min(cy-l.offsetHeight/2, ar.top), t:document.documentElement.getAttribute('data-tema')}})()""")
    clip={"x":o["x"]-8,"y":o["y"]-4,"width":vb[2]+16,"height":vb[3]+8}
    pg.screenshot(path="/tmp/c_live.png", clip=clip)
    pg.evaluate("""(a)=>{document.querySelector('.rc-logo').style.visibility='hidden';document.querySelector('.rc-ad').style.visibility='hidden';
      const d=document.createElement('div'); d.innerHTML=a.s; const s=d.firstChild; s.setAttribute('width',a.w); s.setAttribute('height',a.h);
      s.style.cssText='position:absolute;left:'+(a.x+a.vx)+'px;top:'+(a.y+a.vy)+'px;z-index:99'; document.body.appendChild(s);}""", {"s":svg,"w":vb[2],"h":vb[3],"x":o["x"],"y":o["y"],"vx":vb[0],"vy":vb[1]})
    pg.wait_for_timeout(200); pg.screenshot(path="/tmp/c_svg.png", clip=clip); b.close()
A=Image.open("/tmp/c_live.png").convert("RGB"); B=Image.open("/tmp/c_svg.png").convert("RGB")
D=ImageChops.difference(A,B).convert("L"); px=list(D.getdata())
print(o["t"], "ortalama fark", round(sum(px)/len(px),2), "fark>64 piksel %", round(100*sum(1 for v in px if v>64)/len(px),3), "boyut", A.size)
m=Image.new("RGB",(A.width,A.height*3+20),"white"); m.paste(A,(0,0)); m.paste(B,(0,A.height+10)); m.paste(D.point(lambda v:255-min(255,v*3)).convert("RGB"),(0,2*A.height+20)); m.save("/tmp/karsilastir-%s.png"%tema)
