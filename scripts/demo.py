"""Run against a fresh, isolated local simulator with Python Playwright and Chromium."""
import base64
import concurrent.futures
import json
import os
import shutil
import uuid
from pathlib import Path
import urllib.request
from playwright.sync_api import sync_playwright, expect

URL = 'http://127.0.0.1:3020'
API = URL + '/api/ride'
headers = {'X-CampusRide':'1','Content-Type':'application/json','Origin':URL}
credentials = dict(line.split('=',1) for line in Path('.env.sim-login').read_text().splitlines())
if os.environ.get('CONVEX_DEPLOY_KEY'):
    raise RuntimeError("Remove the cloud key from the simulator process")

def call(ctx, op, **fields):
    r = ctx.request.post(API, headers=headers, data={'op':op,'input':fields})
    result = r.json()
    if 'error' in result:
        raise RuntimeError(op + ' ' + result['error']['code'])
    return result

def context(browser):
    ctx = browser.new_context()
    jwt = call(ctx,'identity')['jwt']
    if json.loads(base64.urlsafe_b64decode(jwt.split('.')[1]+'==='))['iss'] != 'http://127.0.0.1:3230':
        raise RuntimeError("Wrong backend")
    return ctx

def join(ctx, point):
    call(ctx,'createRequest',pointId=point,idempotencyKey=str(uuid.uuid4()))

def accept(cookie):
    payload = {'op':'acceptAssignment','input':{'pointId':'uphill','idempotencyKey':str(uuid.uuid4())}}
    req = urllib.request.Request(API,json.dumps(payload).encode(),{**headers,'Cookie':cookie})
    with urllib.request.urlopen(req) as r:
        return json.load(r)['assignment']['id']

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
    admin = context(b)
    call(admin,'adminLogin',email=credentials['ADMIN_EMAIL'],password=credentials['ADMIN_PASSWORD'])
    a = admin.new_page()
    a.goto(URL+'/admin')
    student = context(b)
    s = student.new_page()
    s.goto(URL+'/status')
    expect(s.get_by_text("No active request on this device.",exact=True)).to_be_visible(timeout=15000)
    stats = call(admin,'getAdminOverview')['stats']
    if stats['waiting'] or stats['reserved']:
        raise RuntimeError('Use a fresh simulation database')
    join(student,'uphill')
    expect(s.get_by_text("You're in the queue.",exact=True)).to_be_visible()
    s.evaluate('localStorage.clear()')
    s.reload()
    expect(s.get_by_text("You're in the queue.",exact=True)).to_be_visible()
    print("B-030 cookie survived clearing storage")
    for point,n in [('uphill',11),('downhill',7),('agric',3)]:
        for _ in range(n):
            ctx=context(b)
            join(ctx,point)
            ctx.close()
    expect(a.locator('.stat-tile strong').first).to_have_text('22',timeout=15000)
    print("B-027 admin received 22 waiting")
    drivers=[]
    for i in range(5):
        d=context(b)
        email=uuid.uuid4().hex+'@simulation.test'
        password=uuid.uuid4().hex
        call(admin,'createDriver',name='Simulation '+str(i),phone='0000000000',email=email,temporaryPassword=password,idempotencyKey=str(uuid.uuid4()))
        if i==0:
            driver=d.new_page()
            driver.goto(URL+'/driver/login')
            driver.locator('input[type=email]').fill(email)
            driver.locator('input[type=password]').fill(password)
            driver.locator('button[type=submit]').click()
            driver.wait_for_url(URL+'/driver', timeout=15000)
            expect(driver.locator('#recommend-title')).to_contain_text('12',timeout=15000)
        else:
            call(d,'driverLogin',email=email,password=password)
        call(d,'presence',visible=True)
        drivers.append(d)
    offers=[call(d,'getDriverDashboard')['recommendation'] for d in drivers]
    locations=[x['pointId'] if x else None for x in offers]
    print("Offers",locations)
    assert [locations.count(p) for p in ['uphill','downhill','agric',None]]==[3,1,0,1]
    uphill=[d for d,p in zip(drivers,locations) if p=='uphill']
    downhill=drivers[locations.index('downhill')]

    expect(driver.locator('#recommend-title')).to_contain_text('12',timeout=15000)
    admin.set_offline(True)
    cookies=['; '.join(k['name']+'='+k['value'] for k in d.cookies()) for d in uphill]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        ids=list(pool.map(accept,cookies))
    assert len(set(ids))==3
    expect(s.get_by_text("A driver is getting ready.",exact=True)).to_be_visible()
    admin.set_offline(False)
    expect(a.locator('.stat-tile strong').first).to_have_text('10',timeout=15000)
    print("B-028 admin resynchronized, three concurrent reservations")
    for d,id in zip(uphill,ids):
        call(d,'markEnRoute',assignmentId=id,idempotencyKey=str(uuid.uuid4()))
    expect(s.get_by_text("Your driver is on the way.",exact=True)).to_be_visible()
    expect(driver.locator('.kpi strong').nth(2)).to_have_text('3')
    for d,id in zip(uphill,ids):
        call(d,'completePickup',assignmentId=id,expectedReservedCount=4,idempotencyKey=str(uuid.uuid4()))
    expect(s.get_by_text("You've been picked up.",exact=True)).to_be_visible()
    print("B-027 passenger, admin and driver snapshots verified")
    offer = call(downhill,'getDriverDashboard')['recommendation']
    assert offer['pointId']=='downhill'
    trip=call(downhill,'acceptAssignment',pointId='downhill',idempotencyKey=str(uuid.uuid4()))['assignment']
    call(admin,'forceCancelAssignment',assignmentId=trip['id'],reason='Simulation recovery',idempotencyKey=str(uuid.uuid4()))
    expect(a.locator('.stat-tile strong').first).to_have_text('10')
    print('Admin recovery verified')
    for d in drivers:
        call(d,'endDriverSession')
    call(admin,'endAdminSession')
    b.close()
