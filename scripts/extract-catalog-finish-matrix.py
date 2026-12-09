import fitz, re, json
doc = fitz.open('/home/team/shared/uploads/Schlage_Res_ProductCatalog_03-2026.pdf')
BULLETS = set('•·●▪♦∙')
CODE_RE = re.compile(r'^(\d{3}/\d{3}|\d{3})$')

result = {}
for pno in range(14, 20):
    page = doc[pno]
    ws = page.get_text('words')
    hdrrows = []
    rows = {}
    for w in ws:
        if CODE_RE.match(w[4]):
            rows.setdefault(round(w[1] / 3), []).append(w)
    for k in sorted(rows):
        cols = sorted(rows[k], key=lambda w: w[0])
        if len(cols) >= 8:
            hdrrows.append((cols[0][1], cols))
    bullets = [w for w in ws if w[4] in BULLETS]
    # label lines: words with x1 < 190
    lws = [w for w in ws if w[2] < 190]
    lines = {}
    for w in lws:
        lines.setdefault(round(w[1] / 3), []).append(w)
    page_rows = []
    for k in sorted(lines):
        lw = sorted(lines[k], key=lambda w: w[0])
        y = lw[0][1]
        text = ' '.join(w[4] for w in lw)
        is_hdr = text.isupper() or text.startswith('SCHLAGE') or '(' in text
        codes = []
        if not is_hdr:
            cand = [h for h in hdrrows if h[0] < y - 2]
            if cand:
                hrow = max(cand, key=lambda h: h[0])[1]
                near = [b for b in bullets if abs(b[1] - y) < 8]
                for b in sorted(near, key=lambda b: b[0]):
                    c = min(hrow, key=lambda h: abs((h[0] + h[2]) / 2 - b[0]))
                    codes.append(c[4])
        page_rows.append((round(y, 1), text, codes))
    result[pno + 1] = page_rows
out = []
for pno, page_rows in result.items():
    out.append('===== PDF PAGE %d' % pno)
    for y, text, codes in page_rows:
        out.append('  %-6.1f %-48s | %s' % (y, text[:48], ' '.join(codes)))
open('/tmp/matrix4.txt', 'w').write('\n'.join(out))
print('ok')
