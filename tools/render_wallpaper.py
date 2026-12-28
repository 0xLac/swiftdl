"""Draws the site's wallpapers: misty mountains by day and by night for the
demos, and another range at dawn and at dusk for the top of the page:

    python tools/render_wallpaper.py site/assets
"""
import sys

import numpy as np
from PIL import Image, ImageFilter
OUT = sys.argv[1]
W,H=2000,1300
rng=np.random.default_rng(12)
def noise(n,oct,rough):
    x=np.linspace(0,1,W); o=np.zeros(W)
    for k in range(oct):
        f=n*2**k; pts=rng.normal(0,1,int(f)+4); t=x*f; i=t.astype(int); u=t-i; u=u*u*(3-2*u)
        o+=(pts[i]*(1-u)+pts[i+1]*u)*rough**k
    return o/np.abs(o).max()
# far ridges are smooth and pale, near ones sharper and deeper
L=9
def mountains(lift=0):
    out=[]
    for k in range(L):
        p=k/(L-1); base=.40-lift+.52*p**1.15
        r=base-(.085-.02*p)*noise(2.2+1.5*p,7,.46+.05*p)-.035*np.sin(np.linspace(0,3.1+k*.7,W)+k*1.9)
        out.append(r*H)
    return out
ridges=mountains()
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
def ramp(t,st):
    k=[s[0] for s in st]; c=np.array([hx(s[1]) for s in st]); return np.stack([np.interp(t,k,c[:,i]) for i in range(3)],-1)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def paint(name,sky,far,near,haze,glow,gx,ga,stars=0):
    img=ramp(yy/H,sky)
    d=np.hypot((xx-gx*W)/W*1.25,(yy-.43*H)/H*1.0); img+= (hx(glow)-img)*(np.exp(-(d/.34)**2)*ga)[...,None]
    if stars:
        r=np.random.default_rng(3); s=np.zeros((H,W)); n=420
        s[(r.random(n)**1.5*H*.42).astype(int),r.integers(0,W,n)]=r.random(n)**3*200+30
        s=np.asarray(Image.fromarray(np.clip(s,0,255).astype("uint8")).filter(ImageFilter.GaussianBlur(.8))).astype(float)*2.2; img+=s[...,None]
    for k,r in enumerate(ridges):
        p=k/(L-1); col=hx(far)*(1-p**.8)+hx(near)*p**.8
        depth=np.clip((yy-r)/(H*.20),0,1); mist=(1-p*.8)*depth**.9*.72
        light=np.exp(-((xx/W-gx)/.35)**2)*(1-p)*.22*np.exp(-depth*5)
        c=col+(hx(haze)-col)*mist[...,None]; c=c+(hx(glow)-c)*light[...,None]
        a=np.clip(yy-r+.5,0,1)[...,None]; img=img*(1-a)+c*a
    img+=np.random.default_rng(1).normal(0,1.5,(H,W,1))
    Image.fromarray(np.clip(img,0,255).astype("uint8")).resize((1800,1170),Image.LANCZOS).save(name,quality=84,method=6)
paint(OUT+"/hills-day.webp",[(0,"#5ea8f0"),(.28,"#a5d2fa"),(.5,"#e9f4fd"),(1,"#f4f9fe")],"#a8cdf0","#0c3f86","#d6eafb","#fff6e6",.7,.85)
paint(OUT+"/hills-night.webp",[(0,"#0b1026"),(.28,"#1b2550"),(.5,"#46528a"),(1,"#5a6498")],"#3f4a80","#080c1c","#3b4678","#8d93c4",.7,.35,1)
rng=np.random.default_rng(41); ridges=mountains(.13)
paint(OUT+"/hills-dawn.webp",[(0,"#6f8df2"),(.16,"#a9b8fb"),(.34,"#e3dcff"),(1,"#f3efff")],"#b9bdf6","#2a2f9c","#e2ddff","#ffe3ee",.3,.8)
paint(OUT+"/hills-dusk.webp",[(0,"#12123a"),(.16,"#2d2a6e"),(.34,"#7a5fb0"),(1,"#8a6fbc")],"#5a50a0","#0b0b26","#5b4f9c","#e79ac0",.3,.6)
