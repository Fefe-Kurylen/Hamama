#!/usr/bin/env python3
"""Envoie une version iPhone à l'examen d'Apple avec l'API App Store Connect (clé ASC des secrets GitHub).
Lit store/apple/soumission.json : {"version": "1.0.2", "nouveautes": {"fr-FR": "...", "en-US": "..."}}
1. dernier build VALIDE de cette version  2. version App Store créée (ou reprise) avec ce build
3. texte « Nouveautés »  4. soumission à l'examen (reviewSubmissions)."""
import json, os, sys, time, urllib.request, urllib.error, jwt

APP = '6836498110'
KID, ISS, P8 = os.environ['ASC_KEY_ID'], os.environ['ASC_ISSUER_ID'], os.environ['ASC_KEY_P8']
CFG = json.load(open(os.path.join(os.path.dirname(__file__), 'soumission.json'), encoding='utf-8'))
VER = CFG['version']

def tok():
    now = int(time.time())
    return jwt.encode({'iss': ISS, 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'}, P8, algorithm='ES256', headers={'kid': KID, 'typ': 'JWT'})

def api(method, path, body=None):
    req = urllib.request.Request('https://api.appstoreconnect.apple.com' + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={'Authorization': 'Bearer ' + tok(), 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as r:
            t = r.read().decode(); return json.loads(t) if t else {}
    except urllib.error.HTTPError as e:
        print('ERREUR', method, path, e.code, e.read().decode()[:1500]); raise

# 1. build — attendre (jusqu'à 40 min) que le dernier build envoyé ait fini d'être traité par Apple
for _ in range(80):
    last = api('GET', f'/v1/builds?filter[app]={APP}&filter[preReleaseVersion.version]={VER}&sort=-uploadedDate&limit=1')['data']
    st = last[0]['attributes']['processingState'] if last else 'VALID'
    print('dernier build', last[0]['attributes']['version'] if last else '-', st)
    if st != 'PROCESSING': break
    time.sleep(30)
b = api('GET', f'/v1/builds?filter[app]={APP}&filter[preReleaseVersion.version]={VER}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=1')
if not b['data']: sys.exit(f'Aucun build valide pour la version {VER}')
build = b['data'][0]; print('build', build['attributes']['version'])

# 1 bis. si une soumission est déjà en attente d'examen (build précédent de la même version), on la retire pour mettre le nouveau build
for rs in api('GET', f'/v1/reviewSubmissions?filter[app]={APP}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW,READY_FOR_REVIEW,UNRESOLVED_ISSUES')['data']:
    if rs['attributes'].get('state') in ('WAITING_FOR_REVIEW', 'UNRESOLVED_ISSUES'):
        api('PATCH', f"/v1/reviewSubmissions/{rs['id']}", {'data': {'type': 'reviewSubmissions', 'id': rs['id'], 'attributes': {'canceled': True}}}); print('ancienne soumission retirée', rs['id'])
        for _ in range(30):
            try: st = api('GET', f"/v1/reviewSubmissions/{rs['id']}")['data']['attributes']['state']
            except urllib.error.HTTPError as e:
                if e.code == 404: st = 'CANCELED'; break
                raise
            if st not in ('CANCELING', 'WAITING_FOR_REVIEW'): break
            time.sleep(10)
        print('état', st); time.sleep(5)

# 2. version App Store
vs = api('GET', f'/v1/apps/{APP}/appStoreVersions?filter[versionString]={VER}&filter[platform]=IOS')['data']
if vs:
    v = vs[0]; print('version existante', v['attributes']['appStoreState'])
    api('PATCH', f"/v1/appStoreVersions/{v['id']}/relationships/build", {'data': {'type': 'builds', 'id': build['id']}})
else:
    v = api('POST', '/v1/appStoreVersions', {'data': {'type': 'appStoreVersions', 'attributes': {'platform': 'IOS', 'versionString': VER, 'releaseType': 'AFTER_APPROVAL'},
        'relationships': {'app': {'data': {'type': 'apps', 'id': APP}}, 'build': {'data': {'type': 'builds', 'id': build['id']}}}}})['data']
    print('version créée', v['id'])

# 3. nouveautés
for loc in api('GET', f"/v1/appStoreVersions/{v['id']}/appStoreVersionLocalizations")['data']:
    txt = CFG['nouveautes'].get(loc['attributes']['locale']) or CFG['nouveautes'].get('en-US')
    if txt: api('PATCH', f"/v1/appStoreVersionLocalizations/{loc['id']}", {'data': {'type': 'appStoreVersionLocalizations', 'id': loc['id'], 'attributes': {'whatsNew': txt}}}); print('nouveautés', loc['attributes']['locale'])

# 4. soumission à l'examen
subs = api('GET', f'/v1/reviewSubmissions?filter[app]={APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW')['data']
sub = subs[0] if subs else api('POST', '/v1/reviewSubmissions', {'data': {'type': 'reviewSubmissions', 'attributes': {'platform': 'IOS'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': APP}}}}})['data']
try:
    api('POST', '/v1/reviewSubmissionItems', {'data': {'type': 'reviewSubmissionItems', 'relationships': {'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': sub['id']}}, 'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': v['id']}}}}})
except urllib.error.HTTPError:
    print('(la version était peut-être déjà dans la soumission)')
api('PATCH', f"/v1/reviewSubmissions/{sub['id']}", {'data': {'type': 'reviewSubmissions', 'id': sub['id'], 'attributes': {'submitted': True}}})
st = api('GET', f"/v1/appStoreVersions/{v['id']}")['data']['attributes']['appStoreState']
print('ÉTAT', VER, st)
