# 長岡のクリスマスの絵: 看板と木札の字だけ本物に替える（画像AIが字を間違えるため）。元絵→仕上げ
import sys
from PIL import Image,ImageOps,ImageFilter,ImageChops
import numpy as np
src,logo,photo,out=sys.argv[1:5]
K=2
im=Image.open(src).convert('RGB');im=im.resize((im.width*K,im.height*K),Image.LANCZOS)
P=lambda x,y:((1060+x/8)*K,(470+y/8)*K)      # b.png（8倍）の座標 → 元絵
def coef(dst,s):
    A=[];B=[]
    for (x,y),(u,v) in zip(dst,s):
        A+= [[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]];B+=[u,v]
    return np.linalg.solve(np.array(A),np.array(B))
def warp(s,quad): 
    w,h=s.size;return s.transform(im.size,Image.PERSPECTIVE,coef(quad,[(0,0),(w,0),(w,h),(0,h)]),Image.BICUBIC)
# 1) 看板: 古い字を消して（明るい地で埋める）ロゴを重ねる
q=[P(500,300),P(1010,300),P(1030,735),P(515,735)]
m=warp(Image.new('L',(50,50),255),q).filter(ImageFilter.GaussianBlur(3))
bg=im.filter(ImageFilter.MaxFilter(27)).filter(ImageFilter.GaussianBlur(9))
bg=Image.blend(bg,im.filter(ImageFilter.GaussianBlur(14)),.25)
im.paste(bg,(0,0),m)
L=Image.open(logo).convert('RGBA');bb=L.getchannel('A').getbbox() if L.getchannel('A').getextrema()[0]<255 else ImageOps.invert(L.convert('L')).point(lambda v:255 if v>40 else 0).getbbox()
L=L.crop(bb);w=Image.new('RGBA',L.size,'white');w.alpha_composite(L);L=w.convert('RGB')
L=L.resize((600,int(600*L.height/L.width)),Image.LANCZOS)
H=490*L.height/L.width
white=Image.new('RGB',im.size,'white');y0=(515-H/2)
lq=[P(510,y0),P(985,y0),P(1003,y0+H),P(528,y0+H)]
white.paste(warp(L,lq),(0,0),warp(Image.new('L',L.size,255),lq))
white=white.point(lambda v:int(v*.88+30) if v<240 else 255)
im=ImageChops.multiply(im,white)
# 2) 木札: 本物の写真を夜の色にして置く
ph=ImageOps.exif_transpose(Image.open(photo)).convert('RGB').crop((732,414,888,567)).resize((900,882),Image.LANCZOS).crop((80,142,272,676))
a=np.asarray(ph).astype(float)/255;a=(a**1.25)*np.array([.70,.62,.47])*255;ph=Image.fromarray(a.clip(0,255).astype('uint8'))
kq=[P(106,200),P(360,200),P(388,820),P(138,820)]
im.paste(warp(ph,kq),(0,0),warp(Image.new('L',ph.size,255),kq).filter(ImageFilter.GaussianBlur(.8)))
im.resize((im.width//K,im.height//K),Image.LANCZOS).save(out,quality=88)
