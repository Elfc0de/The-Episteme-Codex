"""Original procedural sound effects. No samples or external compositions used."""
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfiltfilt
from scipy.io.wavfile import write
R=22050; rng=np.random.default_rng(20261208); base=Path(__file__).parent

def noise(n,lo,hi):
 return sosfiltfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=n))
def save(name,x,peak=.35,loop=False):
 x=np.asarray(x); n=len(x); fade=min(n//4,int(R*(.25 if loop else .008)))
 x[:fade]*=np.linspace(0,1,fade);x[-fade:]*=np.linspace(1,0,fade)
 x=x/max(1e-8,np.max(np.abs(x)))*peak;write(base/(name+'.wav'),R,(x*32767).astype('<i2'))
def t(d): return np.arange(int(R*d))/R
def pulse(x,at,d,lo,hi,amp):
 a=int(at*R); n=min(int(d*R),len(x)-a)
 if n>16: x[a:a+n]+=amp*noise(n,lo,hi)*np.exp(-np.arange(n)/(R*d*.19))
for room in ['fire','wind','library','workshop']:
 u=t(16); n=len(u)
 if room=='fire':
  x=noise(n,45,450)*.3+noise(n,500,2000)*.035
  for a in rng.uniform(.25,15.7,62):pulse(x,a,rng.uniform(.025,.16),450,5500,rng.uniform(.08,.35))
 elif room=='wind':x=noise(n,50,680)*(.28+.14*np.sin(2*np.pi*u/5)+.07*np.sin(2*np.pi*u/2.7))
 elif room=='library':x=noise(n,40,230)*.08+noise(n,400,850)*.012
 else:
  x=noise(n,55,320)*.1
  for a in np.arange(.5,15.5,1.0):pulse(x,a,.09,800,2300,.045)
 save('ambient/'+room,x,.26,True)
u=t(.16); save('sfx/click',(.5*np.sin(2*np.pi*840*u)+.2*np.sin(2*np.pi*1480*u))*np.exp(-u*55)+noise(len(u),1100,5000)*np.exp(-u*70)*.2,.23)
u=t(.55); x=noise(len(u),450,3500)*np.sin(np.pi*u/.55)**2;save('sfx/paper',x,.26)
u=t(.42);x=np.zeros(len(u));pulse(x,.035,.15,550,6000,1);pulse(x,.12,.19,250,4500,.6);save('sfx/seal',x,.36)
u=t(.42);x=np.zeros(len(u));
for a in [.015,.075,.15,.23,.32]:pulse(x,a,.08,550,3700,.6)
save('sfx/gear',x,.26)
u=t(1.7);x=np.zeros(len(u))
for a,f in [(0,440),(.17,660),(.36,880)]:
 v=np.maximum(0,u-a);x+=(u>=a)*np.sin(2*np.pi*f*v)*np.exp(-v*3.1)*(1-np.exp(-v*75))*.28
save('sfx/reveal',x,.31)
