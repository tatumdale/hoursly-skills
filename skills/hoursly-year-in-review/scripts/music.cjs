const fs=require('fs'),R=48000,N=30*R,B=60/138,T=2*Math.PI,{sin,cos,exp,min,max,tanh,sqrt}=Math;
let L=new Float32Array(N),D=new Float32Array(N),seed=318;
function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
function hit(at,d,a,p,f){let o=Math.round(at*B*R),n=Math.round(d*R),l=a*sqrt(1-p),r=a*sqrt(1+p);for(let i=0;i<n&&i+o<N;i++){let t=i/R,v=f(t)*min(1,(n-i)/190);if(i+o>=0){L[i+o]+=v*l;D[i+o]+=v*r}}}
const hz=m=>T*440*2**((m-69)/12);
function kick(b,a=1){hit(b,.423,.82*a,0,t=>{let x=T*(48*t+2.25*(1-exp(-t*44))+.37*(1-exp(-t*220)));return tanh(1.85*(sin(x)+.17*sin(x*2))*exp(-t*7.3))*min(1,t*1600)+noise()*.3*exp(-t*280)})}
function snare(b,v){let l=0;hit(b,.225,.53*v,.015,t=>{let x=noise();l+=.49*(x-l);return .54*sin(T*(182*t+.4*(1-exp(-t*66))))*exp(-t*25)+(x-l*.9)*(.93*exp(-t*17)+.72*exp(-(t%.011)*260)*(t<.033))})}
function hat(b,v,d=.08,p=0){let l=0;hit(b,d,v,p,t=>{let x=noise(),y=x-l;l=x;return (y+.26*sin(43980*t)*sin(29100*t))*exp(-4*t/d)})}
function low(b,m,d,v){let f=hz(m);hit(b,d,v,0,t=>{let x=f*t;return min(1,t*380)*exp(-t*3.7)*tanh(1.72*sin(x+.2*sin(2*x))+.43*sin(2*x)+.24*sin(3*x)+.21*sin(4*x)*exp(-18*t))})}
function stab(b,m,a,d,p=0){let f=hz(m);hit(b,d,a,p,t=>{let x=f*(t+.0006*(1-exp(-t*146)));let y=0;for(let k of [.993,1,1.008]){let h=k*x;y+=sin(h)+.48*sin(2*h)+.32*sin(3*h)+.2*sin(4*h)+.14*sin(5*h)}return min(1,t*375)*tanh(.47*y)*exp(-t*2.95/d)})}
function lead(b,m,v){stab(b,m,v,.29,-.22);stab(b,m+7,v*.46,.22,.4);stab(b+.75,m,v*.27,.26,.62);stab(b+1.5,m,v*.15,.25,-.63)}
function rush(b,d,v){let s=0,l=0;hit(b-d,d*B+.62,v,0,t=>{let u=t/(d*B),p=min(1,u);s+=(.014+.44*p**5)*(noise()-s);l+=.028*(s-l);return (s-l)*p**2*exp(-max(0,t-d*B)*5)})}
function click(b,a){hit(b,.047,a,0,t=>exp(-t*94)*(.8*noise()+sin(6333*t)+.44*sin(14741*t)))}
for(let i=0;i<66;i++){
 let m=[29,25,32,27,29,25,32,27,29,25,32,27,29,25,27,29,29][i>>2],br=i>=20&&i<23||i>=34&&i<36||i>=57&&i<60;
 kick(i,br?.62:.95);if(i%2)snare(i,br?.35:.88);
 hat(i+.5,.175,.15,.24);low(i+.245,m,.132,.33);
 if(!br){
 hat(i+.246,.065,.07,-.5);hat(i+.755,.072,.072,.54);low(i+.5,m,.146,.43);low(i+.78,m,.098,.315);
 stab(i+.49,m+24,.105,.17,.24);stab(i+.76,m+12,.115,.11,-.27);
 }
 if(i%4==0)stab(i,m+12,.16,.49,-.25)
}
for(let j of [0,8,12,23,27,36,40,48,52,60]){
 for(let [t,n] of [[0,65],[.75,65],[1.5,68],[2.5,72],[3,70]]){
 let v=n+(j===27||j===52?5:0);lead(j+t,v,.15);stab(j+t,v-12,.125,.39,-.35)
 }}
for(let i of [1,4,9,16,23,28,36,40,44,48,54,60,66]){
 rush(i,[9,23,36,48,60].includes(i)?1.68:.82,.37);hat(i,.1,.52);stab(i,53,.16,.63);stab(i,60,.105,.54,.26)}
for(let start of [21,34,46,58])for(let i=0;i<8;i++)snare(start+i*.25,.13+i*.052);
for(let i of [10,11,12,13,14,15,38,40,42])click(i,.24)
kick(66);low(66,29,.66,.34);
for(let i=0;i<6;i++)stab(66+i*.08,[41,48,53,60,65,72][i],.14,1.32,(i-3)*.19);
let buf=Buffer.alloc(4*N);for(let i=0;i<N;i++){let a=min(1,i/48,(N-i)/10000);for(let j=0;j<2;j++){let v=(j?D:L)[i];if(!Number.isFinite(v))throw Error(i);buf.writeInt16LE(Math.round(31100*a*tanh(1.19*v)),i*4+j*2)}}fs.writeFileSync('score.pcm',buf)
