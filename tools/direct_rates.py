"""Write the Colee Hammock Canal Home's night-by-night direct rates into site/rates.json.

Chad's rule (12/21/2026): 10% under Airbnb's own price for each night, never below $160, rounded to the dollar.
Input: a text file with one line per month, the Airbnb host calendar's price for each day in order
("2027-01: 405 450 0 ..."; a month that starts part-way is "2026-12: 21| 180 196 ..."). 0 means the night shows no
price (it is booked): it gets the average of the same weekday in the weeks around it, so a cancelled night still has a price.

Run: python3 -I tools/direct_rates.py prices.txt [YYYY-MM-DD checked]
"""
import datetime as dt, json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME, FLOOR, CUT = 'colee-hammock-canal-home', 160, 0.90
price = {}
for line in open(sys.argv[1], encoding='utf-8'):
    if ':' not in line:
        continue
    month, rest = line.split(':', 1)
    first, nums = (rest.split('|') if '|' in rest else ('1', rest))
    y, m = map(int, month.strip().split('-'))
    for i, n in enumerate(nums.split()):
        price[dt.date(y, m, int(first) + i)] = int(n)
known = {d: p for d, p in price.items() if p}
assert len(known) > 200 and all(100 <= p <= 3000 for p in known.values()), 'prices look wrong'
nightly = {}
for d, p in sorted(price.items()):
    if not p:
        near = [known[d + dt.timedelta(days=7 * k)] for k in (-3, -2, -1, 1, 2, 3) if d + dt.timedelta(days=7 * k) in known]
        p = sum(near) / len(near) if near else sum(known.values()) / len(known)
        if (d.month, d.day) >= (12, 20) or (d.month, d.day) <= (1, 3):
            p = max(p, 333)   # holiday weeks: never priced like the quiet weeks next to them
    key = d.strftime('%Y-%m')
    nightly.setdefault(key, [0] * 31)[d.day - 1] = max(FLOOR, round(p * CUT))
path = R + '/site/rates.json'
data = json.load(open(path, encoding='utf-8'))
h = data['homes'][HOME]
h['nightly'] = nightly
h['listing']['checked'] = data['updated'] = sys.argv[2] if len(sys.argv) > 2 else dt.date.today().isoformat()
h['listing']['samples'] = ['Airbnb host calendar, night by night']
text = json.dumps(data, indent=2, ensure_ascii=False)
import re
text = re.sub(r'\[\s+((?:\d+,\s+)*\d+)\s+\]', lambda m: '[' + re.sub(r'\s+', ' ', m.group(1)) + ']', text)
open(path, 'w', encoding='utf-8').write(text + '\n')
v = [n for a in nightly.values() for n in a if n]
print(len(v), 'nights; low', min(v), 'high', max(v), 'average', round(sum(v) / len(v)))
