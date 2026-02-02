import sys, json, urllib.request
p='E:/PROJECTS ML/ai-code-review-bot/settings_payload.json'
url='http://127.0.0.1:8080/settings'
with open(p,'rb') as f:
    data=f.read()
req=urllib.request.Request(url,data=data,headers={'Content-Type':'application/json'},method='POST')
try:
    with urllib.request.urlopen(req,timeout=10) as r:
        print(r.status)
        print(r.read().decode('utf-8'))
except Exception as e:
    print('ERR',e)
    sys.exit(1)
