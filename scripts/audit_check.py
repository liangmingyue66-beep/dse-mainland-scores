import json
from collections import Counter

d = json.load(open(r'e:\Gemini file\dse-mainland-app\public\data\dse_data.json', encoding='utf-8'))
unis = d['universities']
progs = d['programs']
u_by_name = {u['name_sc']: i for i, u in enumerate(unis)}

jn_id = u_by_name['暨南大学']
print('=== 暨南大学 同名不同院系/语言专业防混淆核查 ===')
for p in progs:
    if p['u'] == jn_id and p['major'] in ('计算机科学与技术', '法学', '工商管理'):
        yrs = {k: (v['admitted'], v['hi'], v['lo'], v['min_pref']) for k, v in p['years'].items()}
        print(f"  dept={p['dept']:16s} lang={p['lang']:4s} major={p['major']} -> {yrs}")

for un in ['北京大学', '同济大学', '香港科技大学（广州）', '厦门大学嘉庚学院', '绍兴大学']:
    uid = u_by_name[un]
    u = unis[uid]
    print(f"=== {un} | {u['province']}/{u['city']} GBA={u['is_gba']} tiers={u['tiers']} ===")
    print(f"  req={u['general_req']} | elec={u['general_elective_req']} | tuition={u['tuition']}")
    cnt = 0
    for p in progs:
        if p['u'] == uid and any(v['admitted'] for v in p['years'].values()):
            yrs = {k: (v['admitted'], v['hi_sum'], v['lo_sum'], v['min_pref']) for k, v in p['years'].items() if v['admitted']}
            print(f"  {p['major'][:22]:22s} extra={p['extra_req'][:16]:16s} -> {yrs}")
            cnt += 1
            if cnt >= 4: break

tc = Counter(t for u in unis for t in u['tiers'])
print('\nTier distribution:', dict(tc))
print('GBA universities:', sum(1 for u in unis if u['is_gba']))
print('Unis with general_elective_req:', sum(1 for u in unis if u['general_elective_req']))
for u in unis:
    if u['general_elective_req']:
        print('  ELEC REQ:', u['name_sc'], '->', u['general_elective_req'][:70])

# Check any program with suspiciously empty/broken text or traditional chars left
bad_majors = [p['major'] for p in progs if len(p['major']) < 2 or '\uf6dc' in p['major']]
print('\nSuspicious short/PUA majors:', len(bad_majors), bad_majors[:10])
