# Two people in two tabs (demo mode): pick a name, chat, get matched, play a whole game, rematch, resign, invite, claim on time, delete.
import http.server,threading,functools,json,pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).parent.parent
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root)));threading.Thread(target=srv.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{srv.server_port}/index.html';D=U+'?demo'
logs=[];errs=[]
with sync_playwright() as pw:
    b=pw.chromium.launch();c=b.new_context(viewport={'width':380,'height':760},reduced_motion='reduce',bypass_csp=True)
    c.route('**/fonts.g*/**',lambda r:r.abort())
    def tab(url=D):
        p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.on('console',lambda m:errs.append(m.text) if 'Content Security Policy' in m.text else None);p.goto(url);return p
    def click(p,t):p.locator('#net').get_by_role('button',name=t,exact=True).click()
    def lobby(p):p.click('#new');p.click('[data-m=net]')
    def join(p,n):
        p.click('#joinchat');p.get_by_role('textbox',name='Name').fill(n);p.get_by_label('Playing from').select_option('Barbuda');p.locator('#net').screenshot(path=str(root/'test/lobby.png'));click(p,'Just chat')
    def grab(p):logs.extend(p.evaluate('warriLog.splice(0)'))
    def playout(x,y,limit=999):
        k=0
        while k<limit:
            for p in(x,y):
                if p.locator('.pit.can').count():p.locator('.pit.can').first.click();k+=1;p.wait_for_function('document.querySelectorAll(".pit.can").length===0');break
            else:
                x.wait_for_timeout(15)
                if not x.locator('#more').is_disabled() and not y.locator('#more').is_disabled():return k
        return k
    msg=lambda p:p.inner_text('#msg')
    # not set up yet: a clear message, and local play still works
    c.route('**/js/config.js',lambda r:r.fulfill(content_type='text/javascript',body="export const firebaseConfig=null;export const blocked=['fuck'];"))
    n=tab(U);lobby(n);n.wait_for_selector('text=coming soon');n.screenshot(path=str(root/'test/soon.png'));click(n,'Close');n.locator('.pit.can').first.click();n.wait_for_timeout(1500);assert 'Your turn' in msg(n),msg(n);n.close();c.unroute('**/js/config.js')
    p1=tab();join(p1,'Ann');p1.wait_for_selector('text=1 here now')
    p2=tab();join(p2,'Bob');p1.wait_for_selector('text=2 here now')
    say=lambda p,t:(p.fill('#line',t),p.click('#say button'))
    say(p1,'Hello from <b>Barbuda</b>');p2.wait_for_selector('text=Hello from <b>Barbuda</b>');say(p2,'What the fuck, 5 seeds!');p1.wait_for_selector('text=What the ****, 5 seeds!')
    say(p1,'call 268-555-1234');p1.wait_for_selector('text=not allowed here')
    lobby(p1);click(p1,'Play now');p1.wait_for_selector('text=Looking for a player');p1.wait_for_timeout(2600);say(p1,'Anyone for a game?');p2.wait_for_selector('text=Anyone for a game?')
    p1.set_viewport_size({'width':1280,'height':760});p1.evaluate('scrollTo(0,0)');p1.wait_for_timeout(200);p1.screenshot(path=str(root/'test/waiting.png'));p1.set_viewport_size({'width':380,'height':760})
    lobby(p2);click(p2,'Play now')
    for p in(p1,p2):p.wait_for_selector('#live:not([hidden])')
    assert p1.locator('.who.on').inner_text().split('\n')[0].replace(' (you)','')==p2.locator('.who.on').inner_text().split('\n')[0].replace(' (you)','')
    playout(p1,p2,5);p1.wait_for_timeout(100);p1.screenshot(path=str(root/'test/live.png'),full_page=True);p1.set_viewport_size({'width':1280,'height':760});p1.wait_for_timeout(100);p1.screenshot(path=str(root/'test/wide.png'));p1.set_viewport_size({'width':380,'height':760})
    # reload mid-game and come back to the same board
    m=p1.evaluate('warri.state().b');grab(p1);p1.reload();p1.wait_for_selector('#live:not([hidden])');p1.wait_for_timeout(150);assert p1.evaluate('warri.state().b')==m
    k=playout(p1,p2);a,z=msg(p1),msg(p2);print('full game',k+5,'moves |',a,'|',z);assert p1.evaluate('warri.state().c')==p2.evaluate('warri.state().c')
    p1.click('#more');p2.wait_for_selector('text=Accept rematch');p2.click('#more')
    for p in(p1,p2):p.wait_for_selector('#more:disabled')
    playout(p1,p2,3);p1.wait_for_timeout(100)
    p1.click('#quit');click(p1,'Resign');p2.wait_for_function('document.querySelector("#msg").innerText.includes("You win")');print('resign |',msg(p1),'|',msg(p2))
    for p in(p1,p2):p.click('#quit');p.wait_for_selector('text=Play now')
    assert p1.evaluate('JSON.parse(localStorage["warri-demo-db"]).games')is None,'game not erased'
    # invite link, wrong third person, running out of time
    click(p1,'Invite a friend');url=p1.get_by_label('Invite link').input_value();grab(p2);p2.goto('about:blank');p2.goto(url);click(p2,'Join the game')
    for p in(p1,p2):p.wait_for_selector('#live:not([hidden])')
    p3=tab(url);p3.evaluate('0');p3.get_by_role('textbox',name='Name').fill('Cy');click(p3,'Join the game');p3.wait_for_selector('text=already full')
    p1.evaluate('localStorage["warri-demo-skew"]="400000"')
    w=p1 if p2.locator('.pit.can').count() else p2;w.wait_for_selector('text=Claim win',timeout=9000);p1.evaluate('localStorage.removeItem("warri-demo-skew")')
    grab(p1);grab(p2);w.click('#quit');w.wait_for_function('document.querySelector("#msg").innerText.includes("You win")');print('time |',msg(w))
    for x in w.evaluate('warriLog.splice(0)'):
        if any(q.endswith('/end') for q in x['u']):x['now']+=400000
        logs.append(x)
    for p in(p1,p2):p.click('#quit');p.wait_for_selector('text=Play now')
    # full house
    p3.evaluate('''()=>{const d=JSON.parse(localStorage['warri-demo-db']);for(let i=0;i<50;i++)d.slots[i]??={uid:'x'+i,at:Date.now()};localStorage['warri-demo-db']=JSON.stringify(d)}''')
    p4=tab();join(p4,'Dee');p4.wait_for_selector('text=full right now')
    click(p1,'Leave and forget me');p1.wait_for_selector('#joinchat:not([hidden])');click(p4,'Just chat');p4.wait_for_selector('#say:not([hidden])')
    for p in(p1,p2,p3,p4):grab(p)
    # the page's own safety lock: a normal browser, one real game against the computer, demo chat, nothing blocked
    k=b.new_context();q=k.new_page();q.on('pageerror',lambda e:errs.append(str(e)));q.on('console',lambda m:errs.append(m.text) if 'Content Security Policy' in m.text else None)
    k.route('**/fonts.g*/**',lambda r:r.abort());q.goto(D);q.locator('.pit.can').first.click();q.click('#joinchat');q.get_by_role('textbox',name='Name').fill('Eve');click(q,'Just chat');q.wait_for_selector('text=here now');q.fill('#line','hi');q.click('#say button');q.wait_for_selector('#log .me');q.wait_for_timeout(500)
    b.close()
assert not errs,errs
json.dump(logs,open(root/'test/writes.json','w'));print('two-player run ok,',len(logs),'writes')
