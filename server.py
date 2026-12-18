"""Run behind a company-managed HTTPS reverse proxy on a persistent disk."""
import os, re, json, sqlite3, hmac, hashlib, time, base64, secrets
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs
from http.cookies import SimpleCookie
ROOT=Path(__file__).resolve().parent
HTML=(ROOT/'index.html').read_bytes()
def config(tag):
    m=re.search(rb'<script id="'+tag.encode()+rb'" type="application/json">(.*?)</script>',HTML,re.S)
    return json.loads(m.group(1)) if m else None
VAULT=(config('embeddedDetailsConfig') or config('defaultDetailsConfig'))['id']
AGENT=os.environ['RELIVE_AGENT_TOKEN']; ADMIN=os.environ['RELIVE_ADMIN_TOKEN']; SIGN=os.environ['RELIVE_SESSION_SECRET'].encode()
if min(len(AGENT),len(ADMIN),len(SIGN))<32 or AGENT==ADMIN: raise SystemExit('Use distinct random secrets of at least 32 characters.')
DB=Path(os.environ['RELIVE_DB']); DB.parent.mkdir(parents=True,exist_ok=True)
MAX=180*1024*1024
ID=re.compile(r'^[a-f0-9]{32}$')
def db():
    c=sqlite3.connect(DB,timeout=60); c.execute('PRAGMA busy_timeout=60000'); return c
with db() as c:
    c.execute('PRAGMA journal_mode=WAL'); c.execute('CREATE TABLE IF NOT EXISTS submissions(seq INTEGER PRIMARY KEY AUTOINCREMENT, vault TEXT NOT NULL, id TEXT NOT NULL, entry BLOB NOT NULL, UNIQUE(vault,id))')
def sign(s): return hmac.new(SIGN,s.encode(),hashlib.sha256).hexdigest()
def session(role):
    value=f'{role}.{int(time.time())+86400*30}.{secrets.token_hex(8)}'; return value+'.'+sign(value)
def role_of(header):
    try:
        ck=SimpleCookie(); ck.load(header or ''); value=ck['relive_session'].value; role,exp,nonce,sig=value.split('.')
        if role in ('agent','admin') and int(exp)>time.time() and hmac.compare_digest(sig,sign('.'.join((role,exp,nonce)))): return role
    except (KeyError,ValueError): pass
    return None
def box_valid(b):
    return isinstance(b,dict) and isinstance(b.get('iv'),str) and len(b['iv'])==16 and isinstance(b.get('cipher'),str) and len(b['cipher'])>=24
class Handler(BaseHTTPRequestHandler):
    def log_message(self,fmt,*args): pass # no tokens or record identifiers in logs
    def respond(self,code,payload,cookie=None):
        raw=json.dumps(payload,separators=(',',':')).encode(); self.send_response(code); self.send_header('Content-Type','application/json'); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Content-Length',str(len(raw)))
        if cookie:self.send_header('Set-Cookie',cookie)
        self.end_headers(); self.wfile.write(raw)
    def body(self):
        if self.headers.get('Content-Type','').split(';')[0]!='application/json':raise ValueError('JSON required')
        n=int(self.headers.get('Content-Length','0'))
        if not 0<n<=MAX:raise ValueError('Invalid size')
        return json.loads(self.rfile.read(n))
    def do_GET(self):
        u=urlsplit(self.path); role=role_of(self.headers.get('Cookie'))
        if u.path in ('/','/index.html'):
            self.send_response(200); self.send_header('Content-Type','text/html; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('Referrer-Policy','no-referrer'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('Content-Length',str(len(HTML))); self.end_headers(); self.wfile.write(HTML); return
        if not role:return self.respond(401,{'error':'Access required'})
        if u.path=='/api/relive/session':return self.respond(200,{'role':role,'vault':VAULT})
        if role!='admin':return self.respond(403,{'error':'Administrator only'})
        if u.path=='/api/relive/records':
            try: after=max(0,int(parse_qs(u.query).get('after',['0'])[0]))
            except ValueError:return self.respond(400,{'error':'Invalid cursor'})
            with db() as c: rows=c.execute('SELECT seq,id FROM submissions WHERE vault=? AND seq>? ORDER BY seq LIMIT 101',(VAULT,after)).fetchall()
            return self.respond(200,{'records':[{'seq':seq,'id':id} for seq,id in rows[:100]],'more':len(rows)>100})
        if u.path.startswith('/api/relive/records/'):
            id=u.path.rsplit('/',1)[-1]
            if not ID.fullmatch(id):return self.respond(400,{'error':'Invalid ID'})
            with db() as c: row=c.execute('SELECT entry FROM submissions WHERE vault=? AND id=?',(VAULT,id)).fetchone()
            return self.respond(200,{'entry':json.loads(row[0])}) if row else self.respond(404,{'error':'Not found'})
        return self.respond(404,{'error':'Not found'})
    def do_POST(self):
        path=urlsplit(self.path).path
        # Browser cross-origin requests must not create sessions or submissions.
        if self.headers.get('Sec-Fetch-Site')=='cross-site':return self.respond(403,{'error':'Cross-site request'})
        try:
            if path=='/api/relive/session':
                p=self.body(); token=p.get('token',''); role=None
                if isinstance(token,str):
                    if hmac.compare_digest(token.encode(),ADMIN.encode()):role='admin'
                    elif hmac.compare_digest(token.encode(),AGENT.encode()):role='agent'
                if not role:return self.respond(401,{'error':'Invalid access link'})
                return self.respond(200,{'role':role,'vault':VAULT},'relive_session='+session(role)+'; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Strict')
            if path!='/api/relive/records':return self.respond(404,{'error':'Not found'})
            if not role_of(self.headers.get('Cookie')):return self.respond(401,{'error':'Access required'})
            p=self.body()
            if p.get('vault')!=VAULT:return self.respond(409,{'error':'Wrong vault'})
            e=p['entry']; id=e['id']; photos=e['photos']
            if not isinstance(id,str) or not ID.fullmatch(id) or not box_valid(e) or not isinstance(e.get('wrappedKey'),str) or len(e['wrappedKey'])!=344 or not isinstance(photos,list) or len(photos)>12 or any(not box_valid(x) or not isinstance(x.get('key'),str) or len(x['key'])>40 for x in photos):raise ValueError('Invalid submission')
            raw=json.dumps(e,separators=(',',':')).encode()
            with db() as c:
                cur=c.execute('INSERT OR IGNORE INTO submissions(vault,id,entry) VALUES(?,?,?)',(VAULT,id,raw)); inserted=cur.rowcount==1
                if not inserted:
                    prior=c.execute('SELECT entry FROM submissions WHERE vault=? AND id=?',(VAULT,id)).fetchone()[0]
                    if json.loads(prior)!=e:return self.respond(409,{'error':'ID conflict'})
            return self.respond(200,{'id':id,'duplicate':not inserted})
        except (ValueError,TypeError,KeyError,AttributeError,UnicodeError):return self.respond(400,{'error':'Invalid request'})
        except sqlite3.Error:return self.respond(503,{'error':'Storage unavailable; retry'})
if __name__=='__main__':
    host=os.getenv('RELIVE_BIND','127.0.0.1'); port=int(os.getenv('PORT','8080')); print(f'Relive service listening on {host}:{port}; use HTTPS proxy.',flush=True); ThreadingHTTPServer((host,port),Handler).serve_forever()
