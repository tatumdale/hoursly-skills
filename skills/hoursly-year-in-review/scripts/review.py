"""Aggregate a single person's export locally, then build a self-contained film."""
import argparse, csv, json, re, datetime as dt, math
from pathlib import Path
from collections import Counter, defaultdict

p=argparse.ArgumentParser()
p.add_argument('csv',type=Path)
p.add_argument('start',type=dt.date.fromisoformat)
p.add_argument('end',type=dt.date.fromisoformat)
p.add_argument('output',type=Path)
p.add_argument('--date-format',default='%Y-%m-%d')
p.add_argument('--story',type=Path)
a=p.parse_args()
if a.end<a.start: p.error('Check the date range')
def norm(s): return re.sub('[^a-z0-9]','',s.lower())
def number(x):
    v=float(x)
    if not math.isfinite(v) or v<0: raise ValueError('Expected a non-negative number')
    return v
def duration(s):
    if ':' not in s: return number(s)*3600
    parts=s.split(':')
    if len(parts) not in [2,3] or not all(i.isdigit() for i in parts) or any(int(i)>=60 for i in parts[1:]):
        raise ValueError('Use H:MM or H:MM:SS')
    return sum(int(i)*60**(2-j) for j,i in enumerate(parts))
months=[]
d=a.start.replace(day=1)
while d<=a.end:
    months.append(d.strftime('%Y-%m'))
    d=(d+dt.timedelta(days=32)).replace(day=1)
def blank(): return dict(seconds=0,assisted_seconds=0,tokens=0,runs=0)
series={m:blank() for m in months}
clients=defaultdict(blank)
projects=set()
mix=defaultdict(Counter)
seen={}
users=set()
counts=Counter()
with a.csv.open(encoding='utf-8-sig',newline='') as f:
    try: dialect=csv.Sniffer().sniff(f.read(8192),delimiters=',;\t')
    except csv.Error: dialect='excel'
    f.seek(0)
    reader=csv.DictReader(f,dialect=dialect)
    headers=[norm(x) for x in reader.fieldnames or []]
    if len(set(headers))!=len(headers): p.error('Duplicate headers')
    for line,row in enumerate(reader,2):
        try:
            if None in row or None in row.values(): raise ValueError('Check column count')
            r={norm(k):v.strip() for k,v in row.items()}
            def get(*names): return next((r[n] for n in names if r.get(n)),'')
            date=dt.datetime.strptime(get('date','startdate','workdate'),a.date_format).date()
            if not a.start<=date<=a.end:
                counts['outside']+=1
                continue
            key=get('id','entryid','timeentryid')
            if key and key in seen:
                if seen[key]!=r: raise ValueError('Conflicting entry ID')
                counts['duplicates']+=1
                continue
            if key: seen[key]=r
            users.add(get('userid','user','member','username','email','employee'))
            if len(users)>1: raise ValueError('Filter to one person first')
            kind=get('kind') or 'human'
            if kind not in ('human','assisted','agent'): raise ValueError('Unknown kind')
            sec=get('seconds','durationseconds')
            minutes=get('minutes','durationminutes')
            h=get('hours','decimalhours','durationdecimal','durationhmmss','durationhhmmss','duration','time','durationhours')
            seconds=number(sec) if sec else number(minutes)*60 if minutes else duration(h or ('0' if kind=='agent' else ''))
            tokens=int(get('tokens') or 0)
            runs=int(get('runs') or 0)
            if min(tokens,runs)<0 or (kind=='agent' and seconds) or (kind!='agent' and runs):
                raise ValueError('Use separate agent rows with zero human time')
            c=get('client','clientname','customer') or 'Unassigned'
            proj=get('project','projectname')
            if proj: projects.add((c,proj))
            m=date.strftime('%Y-%m')
            for bucket in (series[m],clients[c]):
                bucket['seconds']+=seconds
                bucket['assisted_seconds']+=seconds if kind=='assisted' else 0
                bucket['tokens']+=tokens
                bucket['runs']+=runs
            mix[m][c]+=seconds
            counts[kind]+=1
        except ValueError as e: p.error(f'Row {line}: {e}')
totals={k:sum(b[k] for b in series.values()) for k in blank()}
if not totals['seconds']: p.error('No human time in range')
a.output.mkdir(parents=True,exist_ok=True)
audit=dict(rows=counts,totals=totals,monthly=series,clients=clients,projects=len(projects))
(a.output/'private.json').write_text(json.dumps(audit,indent=2),encoding='utf8')
if not a.story: quit()
s=json.loads(a.story.read_text(encoding='utf8'))
def short(t,n=32):
    if not isinstance(t,str) or not 0<len(t.strip())<=n or not t.isprintable(): p.error(f'Use 1 to {n} printable characters per line')
    return t
order=sorted((c for c in clients if clients[c]['seconds']),key=lambda c:-clients[c]['seconds'])
labels=[short(s.get('aliases',{}).get(c,'Group '+str(i+1)),22) for i,c in enumerate(order[:5])]
if len(order)>5: labels.append('Other')
if len(set(labels))!=len(labels): p.error('Choose distinct labels')
def shares(m):
    return [mix[m][c] for c in order[:5]]+([sum(mix[m][c] for c in order[5:])] if len(order)>5 else [])
cards=s.get('cards',[])
if not 1<=len(cards)<=3: p.error('Supply 1 to 3 approved cards')
if any(not isinstance(x,list) or len(x)!=3 for x in cards): p.error('Each card needs three strings')
data=dict(title=short(s.get('title','My year'),24),period=f'{a.start:%d %b %Y} - {a.end:%d %b %Y}',
    names=labels,mix=[shares(m) for m in months],months=months,values=list(series.values()),total=totals,
    projects=len(projects),cards=[[short(t,24) for t in x] for x in cards],hoursly=s.get('hoursly') is True)
template=(Path(__file__).resolve().parents[1]/'assets'/'film.html').read_text(encoding='utf8')
(a.output/'review.html').write_text(template.replace('/*DATA*/null',json.dumps(data).replace('<','\\u003c')),encoding='utf8')
