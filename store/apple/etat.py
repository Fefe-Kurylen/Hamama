#!/usr/bin/env python3
"""Lecture seule : état des versions App Store et des soumissions d'Hamama (aucune modification). Relancé le 21/12 15 h 30."""
import json, os, time, urllib.request, jwt
APP = '6836498110'
KID, ISS, P8 = os.environ['ASC_KEY_ID'], os.environ['ASC_ISSUER_ID'], os.environ['ASC_KEY_P8']
def api(path):
    now = int(time.time()); t = jwt.encode({'iss': ISS, 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'}, P8, algorithm='ES256', headers={'kid': KID, 'typ': 'JWT'})
    with urllib.request.urlopen(urllib.request.Request('https://api.appstoreconnect.apple.com' + path, headers={'Authorization': 'Bearer ' + t})) as r: return json.loads(r.read())
for v in api(f'/v1/apps/{APP}/appStoreVersions?limit=4')['data']:
    a = v['attributes']; print('VERSION', a['versionString'], a['appStoreState'], a.get('createdDate', ''))
for s in api(f'/v1/reviewSubmissions?filter[app]={APP}&limit=4')['data']:
    a = s['attributes']; print('SOUMISSION', a.get('state'), a.get('submittedDate'))
