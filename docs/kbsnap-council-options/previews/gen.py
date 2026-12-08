import html
CSS = """
*{box-sizing:border-box} body{margin:0;background:#EDE9E0;font-family:'Segoe UI','Noto Sans','DejaVu Sans',sans-serif;color:#1C1D1F}
.page{width:1460px;padding:28px}
h1{font:700 30px/1.1 'Noto Sans','DejaVu Sans Condensed',sans-serif;font-stretch:condensed;margin:0 0 6px}
.idea{font-size:16px;color:#55585E;margin:0 0 18px;max-width:1300px}
h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#55585E;margin:22px 0 8px}
.row{display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start}
.cap{font-size:12px;color:#55585E;margin:6px 2px 0;max-width:460px}
/* kitchen screen at 1/3 scale (1920x1080 -> 460x259) */
.ks{width:440px;height:248px;position:relative;overflow:hidden;background:#17181b;border:6px solid #000;border-radius:6px}
.odm{position:absolute;inset:0;padding:8px;display:flex;gap:6px;font-family:'DejaVu Sans',sans-serif}
.stats{width:118px;background:#fff;border-radius:3px;padding:5px;font-size:7px;color:#111;align-self:flex-start}
.stats b{display:block;font-size:7.5px;margin-bottom:3px}.stats div{display:flex;justify-content:space-between;border-top:1px solid #ddd;padding:2px 0}
.dk{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:5px;align-content:start}
.d{background:#2f6f3e;border-radius:3px;height:96px;padding:4px;font-size:6.5px;color:#fff}.d.o{background:#b5651d}.d.r{background:#8a2b2b}
.d i{display:block;height:3px;background:rgba(255,255,255,.35);margin:4px 0;font-style:normal}
.login{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#ddd;font-size:9px;gap:6px}
.login .f{width:150px;height:16px;background:#2a2b30;border:1px solid #444;border-radius:2px}.login .btn{width:150px;height:16px;background:#3b6fd8;border-radius:2px}
.strip{position:absolute;left:15%;width:70%;bottom:0;height:20px;display:flex;align-items:center;padding:0 8px;font-size:8.5px;font-weight:600;color:#fff}
.strip.wait{background:#2B2A27;color:#FBF8F1;border-top:2px solid #F08A4B}
.strip.bad{background:#9B2716}
.note{position:absolute;left:0;right:0;top:0;padding:9px 12px;color:#fff}
.note.bad{background:#9B2716}.note.amber{background:#C2451A}.note.big .t{font-size:16px}.note.big .s{font-size:10.5px}.strip.bigbad{background:#9B2716;height:30px;font-size:11px;left:5%;width:90%}.note .t{font-size:13px;font-weight:800}.note .s{font-size:9px;margin-top:3px;opacity:.95}
.badge{position:absolute;right:6px;bottom:6px;background:#2B2A27;color:#FBF8F1;font-size:7.5px;padding:3px 6px;border-radius:3px;border-left:2px solid #F08A4B}
.clock{position:absolute;left:6px;bottom:4px;font-size:7px;color:#888}
/* card / window */
.win{background:#FBFAF7;border:1px solid #cfc9bc;border-radius:8px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.12)}
.bar{background:#2B2A27;color:#FBF8F1;padding:10px 16px}.bar .k{color:#F08A4B;font-size:11px;font-weight:700;letter-spacing:.06em}
.bar .h{font:700 24px/1.1 'Noto Sans',sans-serif;font-stretch:condensed;margin-top:2px}
.bar .sub{font-size:12px;margin-top:4px;color:#e9e3d6}
.ln{display:flex;gap:10px;padding:10px 16px;border-bottom:1px solid #E0DBCF}
.ic{width:24px;height:24px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:14px}
.ic.done{background:#237347}.ic.bad{background:#9B2716}.ic.look{background:#C2451A}.ic.wait{background:#fff;border:2px solid #A39A88;color:#55585E;font-size:11px}
.ln .n{font-weight:700;font-size:14px}.tag{font-size:10px;font-weight:800;letter-spacing:.05em;margin-left:6px}
.tag.bad{color:#9B2716}.tag.done{color:#237347}.tag.wait{color:#55585E}.tag.look{color:#C2451A}
.ln p{margin:2px 0 0;font-size:12.5px;line-height:1.35}
.who{display:inline-block;font-size:10px;font-weight:700;background:#F1ECE2;border:1px solid #D9D4C8;border-radius:10px;padding:1px 7px;margin-left:6px;color:#1C1D1F}
.btns{display:flex;gap:10px;padding:12px 16px}.b{flex:1;text-align:center;padding:9px;border-radius:7px;font-weight:700;font-size:13px;border:1.5px solid #1C1D1F}.b.p{background:#C2451A;color:#fff;border-color:#C2451A}
.sec{padding:10px 16px;border-bottom:1px solid #E0DBCF}.sec .l{font-size:10.5px;font-weight:700;letter-spacing:.06em;color:#55585E}
.prob{margin:10px 16px;border:1px solid #E0DBCF;border-left:5px solid #9B2716;background:#FBE9E5;border-radius:6px;padding:9px 12px;font-size:12.5px}
.prob .t{font-weight:800;color:#9B2716;font-size:11px;letter-spacing:.05em}
.muted{color:#55585E;font-size:11.5px}
.tray{display:flex;align-items:center;gap:8px;background:#1f2a36;color:#fff;padding:6px 10px;border-radius:6px;font-size:12px;width:fit-content}
.kb{position:relative;width:22px;height:22px;background:#C2451A;border-radius:4px;color:#fff;font-weight:800;font-size:10px;display:flex;align-items:center;justify-content:center}
.kb .dot{position:absolute;right:-5px;bottom:-5px;width:13px;height:13px;border-radius:50%;border:2px solid #fff;font-size:8px;display:flex;align-items:center;justify-content:center}
.tip{background:#fff;color:#1C1D1F;border:1px solid #ccc;border-radius:4px;padding:3px 7px;font-size:11.5px}
/* email at 390 */
.mail{width:390px;background:#fff;border:1px solid #cfc9bc;border-radius:10px;overflow:hidden;font-family:'Noto Sans',sans-serif}
.subj{background:#f3f1ec;padding:9px 12px;font-size:12px}.subj b{display:block;font-size:13.5px;margin-top:2px}
.mb{padding:12px}.mh{font-size:18px;font-weight:800;line-height:1.25}
.mrow{display:flex;gap:8px;margin-top:10px}.mbox{flex:1;border:1px solid #e2e8f0;border-radius:6px;padding:6px;font-size:11px;background:#f8fafc}.mbox b{display:block;font-size:17px}
.nr{color:#9B2716!important}
.mline{margin-top:10px;border-left:4px solid #9B2716;background:#FBE9E5;padding:7px 9px;font-size:12.5px;border-radius:4px}
"""
def ks(kind, overlay, clock):
    if kind=='login':
        body='<div class="login"><div style="font-size:12px;font-weight:700">ODM</div><div>Log in</div><div class="f"></div><div class="f"></div><div class="btn"></div></div>'
    else:
        cards=''.join('<div class="d %s">T%d<i></i><i></i><i></i><i></i></div>'%(c,n) for n,c in zip(range(11,19),['','o','','r','o','','',''][:8 if kind in ('busy','nobox') else 3]))
        statbox='' if kind=='nobox' else None
        body='<div class="odm"><div class="stats"><b>Current Shift Stats</b><div><span>No. of Items</span><span>402</span></div><div><span>Avg kitchen</span><span>14 min</span></div><div><span>Avg front</span><span>19 min</span></div></div><div class="dk">%s</div></div>'%cards
        if kind=='nobox': body=body.replace('<div class="stats">','<div class="stats" style="visibility:hidden">')
    return '<div class="ks">%s%s<div class="clock">%s</div></div>'%(body,overlay,clock)

def frame(title, inner, cap):
    return '<div><div class="cap" style="font-weight:700;color:#1C1D1F">%s</div>%s<div class="cap">%s</div></div>'%(title,inner,cap)

def kitchen(d):
    out=[]
    for t,kind,ov,clock,cap in d['ks']:
        out.append(frame(t, ks(kind,ov,clock), cap))
    return '<h2>P1. The kitchen screen (1920 x 1080 shown at a third)</h2><div class="row">%s</div>'%''.join(out)

def page(d):
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>%s</style></head><body><div class="page"><h1>%s</h1><p class="idea">%s</p>%s<div class="row" style="margin-top:6px;flex-wrap:nowrap"><div style="width:400px"><h2>P2. The KB icon and Today\'s card (16:40, lunch lost)</h2>%s</div><div style="width:480px"><h2>P3. Settings (sign-in expired)</h2>%s</div><div style="width:400px"><h2>P4. The email on a phone (390 px)</h2>%s</div></div></div></body></html>'%(CSS,d['name'],d['idea'],kitchen(d),d['today'],d['settings'],d['mail'])

def strip(cls,txt): return '<div class="strip %s">%s</div>'%(cls,txt)
def note(t,s): return '<div class="note bad"><div class="t">%s</div><div class="s">%s</div></div>'%(t,s)

def todaycard(head, sub, lines, btns, tray):
    ls=''.join('<div class="ln"><div class="ic %s">%s</div><div><span class="n">%s</span><span class="tag %s">%s</span>%s<p>%s</p></div></div>'%(c,g,n,c,tg,w,p) for c,g,n,tg,w,p in lines)
    b=''.join('<div class="b%s">%s</div>'%(' p' if pr else '',x) for x,pr in btns)
    return tray+'<div class="win" style="width:390px;margin-top:8px"><div class="bar"><div class="k">KBSNAP · TUE 8 DEC</div><div class="h">%s</div>%s</div>%s<div class="btns">%s</div></div>'%(head,('<div class="sub">%s</div>'%sub) if sub else '',ls,b)

def trayhtml(dotcls,glyph,tip): return '<div class="tray"><div class="kb">KB<div class="dot" style="background:%s">%s</div></div><span class="tip">%s</span><span style="margin-left:auto;opacity:.8">16:40</span></div>'%(dotcls,glyph,tip)

def settingswin(top, sec1, rest_note=''):
    return '<div class="win" style="width:470px"><div class="bar"><div class="k">KBSNAP</div><div class="h">Daily email</div>%s</div>%s<div class="sec"><div class="l">1. SIGN IN TO SEND THE DAILY EMAIL</div>%s</div><div class="sec"><div class="l">2. SEND THE DAILY EMAIL TO</div><div style="margin-top:5px;font-size:13px">chef@example.com</div></div><div class="sec"><div class="l">3. WHEN TO TAKE THE PICTURES</div><div style="margin-top:5px;font-size:13px">Lunch picture from 15:45 · ODM goes to dinner 16:00 · Dinner picture from 21:10 · Send by 21:30</div></div><div class="btns"><div class="b">Check everything</div><div class="b">More settings</div><div class="b p">Save and close</div></div>%s</div>'%(top[0],top[1],sec1,rest_note)

def mail(subject, first, boxes_note):
    return '<div class="mail"><div class="subj">Kitchen KBSnap &lt;kitchen@example.com&gt;<b>%s</b></div><div class="mb">%s%s</div></div>'%(subject,first,boxes_note)

boxes = lambda lunch_nr: '<div style="margin-top:12px;font-weight:700;font-size:13px">Lunch picture %s</div><div class="mrow"><div class="mbox">Items<b class="%s">%s</b></div><div class="mbox">Kitchen<b class="%s">%s</b></div><div class="mbox">Front of house<b class="%s">%s</b></div></div><div style="margin-top:10px;font-weight:700;font-size:13px">Dinner picture 21:30</div><div class="mrow"><div class="mbox">Items<b>258</b></div><div class="mbox">Kitchen<b>14 min</b></div><div class="mbox">Front of house<b>19 min</b></div></div>'%(('15:59' if lunch_nr else '15:59'),'nr' if lunch_nr else '','not read' if lunch_nr else '214','nr' if lunch_nr else '','not read' if lunch_nr else '17 min','nr' if lunch_nr else '','not read' if lunch_nr else '21 min')

D={}
# ---------------- A ----------------
D['A']=dict(name='Design A: same places, honest words',
 idea='Least change. Every piece stays where it is today. Routine goes quiet (a charcoal strip), a problem is red, starts with PROBLEM, says what is lost and by when, and comes back 2 minutes after a tap instead of 5. Settings puts the status first. The email starts with one plain line.',
 ks=[('15:40, ODM logged out','login',strip('bad','PROBLEM: Log in to the ODM. If it is still logged out at 15:59, today\'s lunch numbers are lost.'),'15:40','The same slim strip as today, red, with the deadline and the stake. A tap hides it for 2 minutes.'),
     ('15:56, still logged out','login',strip('bad','PROBLEM: Log in to the ODM now. 3 minutes left for the lunch numbers.'),'15:56','Same place and size; only the words count down.'),
     ('21:08, dinner, dockets on the pass','busy',strip('wait','Leave this screen on. Nothing to do. Done at 21:30.'),'21:08','Routine: charcoal with an orange edge, one line, until Send by.')],
 today=todaycard('Lunch numbers lost','',[('bad','✕','Lunch','PROBLEM','','Not read: the ODM was logged out from 15:30 to 16:38. Lunch numbers cannot be got back today.'),('wait','◷','Dinner','LATER','','Pictures from 21:10, the newest goes at 21:30.'),('wait','◷','Email','LATER','','Goes at 21:30, with lunch marked not read.')],[('See the last 7 days',True),('Open Settings',False)],trayhtml('#9B2716','✕','KBSnap: lunch numbers lost today')),
 settings=settingswin(('<div class="sub">version 2.4</div>','<div class="prob"><div class="t">PROBLEM</div>Tonight\'s email can\'t go: the Google sign-in has expired. Press <b>Sign in again</b> below.</div>'),'<div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px"><div><b style="font-size:14px">kitchen@example.com</b><div class="muted">The sign-in has expired.</div></div><div class="b p" style="flex:none;padding:8px 14px">Sign in again</div></div>'),
 mail=mail('CHECK: lunch numbers not read · 258 items at dinner','<div class="mline"><b>Lunch numbers not read.</b> The ODM was logged out from 15:30 to 16:38, so the lunch picture shows the login page. They cannot be got back.</div><div class="mh" style="margin-top:10px">258 items at dinner. Tue 8 Dec.</div>',boxes(True)))
# ---------------- B ----------------
D['B']=dict(name='Design B: the right person, louder as the deadline nears',
 idea='Rethinks the flow. Each problem goes to whoever can fix it. A cook-fixable problem starts quiet and grows as its deadline nears: a strip, then a red band across the top with the minutes left. A broken sign-in never shouts at cooks: it names the head chef, and the tray, Settings and email carry it. Today\'s card is a short timeline with who acts.',
 ks=[('15:40, ODM logged out (20 min left)','login',strip('bad','PROBLEM for the cooks: log in to the ODM before 15:59.'),'15:40','Early: a slim red strip with who acts and the deadline.'),
     ('15:52, still logged out (7 min left)','login',note('Log in to the ODM now: 7 minutes left','Today\'s lunch numbers are lost at 15:59. Tap the ODM, log in, show Current Shift Stats.'),'15:52','Under 10 minutes: a red band across the top. A logged-out ODM shows no dockets, so it covers none. Tap hides it for 1 minute.'),
     ('16:20, sign-in expired (head chef)','busy',strip('wait','For the head chef: tonight\'s email needs a new sign-in. KB by the clock.'),'16:20','Not a cook\'s job: one quiet charcoal line, only out of service.')],
 today=todaycard('Lunch numbers lost','Next: dinner pictures from 21:10',[('bad','✕','Lunch','PROBLEM','<span class="who">Head chef</span>','ODM logged out 15:30 to 16:38. Lost today. Before tomorrow: keep the ODM logged in after lunch.'),('wait','◷','Dinner','21:10','<span class="who">Nothing to do</span>','Pictures every 2 minutes, the newest at 21:30.'),('wait','◷','Email','21:30','','Lunch marked not read.')],[('What to check',True),('See the last 7 days',False)],trayhtml('#9B2716','✕','KBSnap: lunch lost · next 21:10')),
 settings=settingswin(('<div class="sub" style="color:#FF9C8A;font-weight:700">PROBLEM · Tonight\'s email can\'t go: sign in again</div>',''),'<div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px"><div><b style="font-size:14px">kitchen@example.com</b><div class="muted" style="color:#9B2716">Sign-in expired at 16:38. Nothing sends until you sign in.</div></div><div class="b p" style="flex:none;padding:8px 14px">Sign in again</div></div>'),
 mail=mail('Lunch lost: ODM logged out · 258 items at dinner','<div class="mh">Tue 8 Dec: 258 items at dinner. Lunch lost.</div><div class="muted" style="margin-top:6px;font-size:12.5px">The ODM was logged out from 15:30 to 16:38. To stop it next time: keep the ODM logged in after lunch.</div>',boxes(True)))
# ---------------- C ----------------
D['C']=dict(name='Design C: the kitchen screen stays clear unless a cook must act',
 idea='Removes the most. No waiting strip and no DONE note: the ODM is never covered in routine, because from 2.4 KBSnap takes a fresh picture if the PC goes off early. Only a problem a cook can fix shows, as a full red note while no dockets show (a logged-out ODM has none). The KB icon and Today\'s card carry everything else.',
 ks=[('15:40, ODM logged out','login',note('PROBLEM: log in to the ODM','Today\'s lunch numbers are lost at 15:59 if it is still logged out. Tap here to hide for 1 minute.'),'15:40','The only thing KBSnap ever shows here. No dockets show on a logged-out ODM, so nothing is covered.'),
     ('15:56, still logged out','login',note('PROBLEM: log in to the ODM now','3 minutes left for today\'s lunch numbers.'),'15:56','Same note, minutes left.'),
     ('21:08, dinner, dockets on the pass','busy','','21:08','Routine: nothing on screen. The KB icon by the clock says "Dinner pictures until 21:30".')],
 today=todaycard('Lunch numbers lost','',[('bad','✕','Lunch','PROBLEM','','Not read: the ODM was logged out from 15:30 to 16:38. Lost today.'),('wait','◷','Dinner','LATER','','Pictures from 21:10, the newest goes at 21:30. If the PC is off before then, KBSnap takes one as it shuts down.'),('wait','◷','Email','LATER','','21:30, or next morning if the PC is off.')],[('See the last 7 days',True)],trayhtml('#9B2716','✕','KBSnap: lunch numbers lost today')),
 settings=settingswin(('<div class="sub">version 2.4</div>',''),'<div class="prob" style="margin:6px 0 0"><div class="t">PROBLEM</div>The sign-in for kitchen@example.com has expired. Tonight\'s email can\'t go.<div style="margin-top:7px"><span class="b p" style="display:inline-block;padding:7px 14px">Sign in again</span></div></div>'),
 mail=mail('CHECK: lunch not read · 258 items at dinner','<div class="mh">258 items at dinner. Tue 8 Dec.</div><div class="mrow" style="margin-top:8px"><div class="mbox" style="background:#FBE9E5;border-color:#e7b3a8"><b class="nr" style="font-size:14px">Lunch: not read</b>ODM logged out 15:30 to 16:38. Lost today.</div></div>',boxes(True)))
def bignote(t,s): return '<div class="note bad big"><div class="t">%s</div><div class="s">%s</div></div>'%(t,s)
D['M']=dict(name='Recommended mix: C\'s clear screen, B\'s who acts, A\'s quiet dinner line',
 idea='Nothing over the ODM in routine except a quiet dinner line until Send by. A problem a cook can fix is a full red note from the first minute, but only when KBSnap sees the login page; if it only cannot read the numbers, a taller red strip stays at the bottom, below the dockets\' headings. New (owner, 8 Dec): the same note in the morning, so the ODM is logged in before lunch starts. Today\'s card is a timeline with who acts and the button that fixes the problem. Settings puts Sign in again inside section 1. The email subject says what was lost.',
 ks=[('10:30, before lunch: ODM logged out (new)','login','<div class="note amber big"><div class="t">Before lunch: log in to the ODM</div><div class="s">KBSnap needs it for today\'s lunch numbers at 15:45. Tap to hide until 15:15.</div></div>','10:30','The owner\'s ask. From [10:00, to confirm] whenever the ODM is logged out: a reminder in orange (attention), not red. A tap hides it until 30 minutes before the lunch picture, then it turns red. A logged-out ODM shows no dockets, so it covers none.'),
     ('15:52, still logged out','login',bignote('Log in to the ODM now: 7 minutes left','Today\'s lunch numbers are lost at 15:59 if it is still logged out.'),'15:52','The same note, the minutes left. A tap hides it for 1 minute and KBSnap looks again at once.'),
     ('15:50, logged in but the numbers box is hidden','nobox',strip('bigbad','PROBLEM for the cooks: KBSnap can\'t see the numbers. Tap &lt; at the top right of the ODM to show Current Shift Stats.'),'15:50','Dockets are showing, so the problem stays at the bottom, as today\'s strip does, but wider and taller. The full note is only for a real login page.'),
     ('21:15, dinner (routine)','busy',strip('wait','Leave this screen on. Nothing to do. Done at 21:30.'),'21:15','Quiet charcoal, dinner window only (20 minutes a night), until the log shows pictures taken at shutdown work. Then the owner can turn it off.'),
     ('16:20, sign-in expired: owner\'s call','busy','','16:20','Nothing on the kitchen screen (new starter, screen designer). Or one quiet line before 11:00 naming the head chef (head chef, skeptic). The tray, Today\'s card and Settings show it all day.')],
 today=todaycard('Two problems','Next: dinner pictures from 21:10',[('bad','✕','Lunch','PROBLEM','<span class="who">Lost today</span>','ODM logged out 15:30 to 16:38. Before tomorrow: keep the ODM logged in after lunch.'),('wait','◷','Dinner','21:10','<span class="who">Nothing to do</span>','Pictures every 2 minutes, the newest at 21:30.'),('bad','✕','Email','PROBLEM','<span class="who">Head chef</span>','Can\'t go at 21:30: the Google sign-in has expired.')],[('Sign in again',True),('See the last 7 days',False)],trayhtml('#9B2716','✕','KBSnap: 2 problems · sign in again')),
 settings=D['C']['settings'],
 mail=mail('Lunch lost: ODM logged out · 258 items at dinner','<div class="mh">Tue 8 Dec: 258 items at dinner. Lunch lost.</div><div class="muted" style="margin-top:6px;font-size:12.5px">The ODM was logged out from 15:30 to 16:38. To stop it next time: keep the ODM logged in after lunch.</div>',boxes(True)))
for k,d in D.items(): open('design-%s.html'%k,'w',encoding='utf-8').write(page(d))
