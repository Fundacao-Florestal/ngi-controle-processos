#!/usr/bin/env python3
"""Gera processos.csv e index.html a partir da planilha CONTROLE DE PROCESSOS - 2026.
Uso: python3 build.py planilha.xlsx pasta_de_saida
Não publica a coluna de observações."""
import csv, datetime as dt, io, os, re, sys
import openpyxl

aqui = os.path.dirname(os.path.abspath(__file__))
xlsx, saida = sys.argv[1], sys.argv[2]
ws = openpyxl.load_workbook(xlsx, data_only=True)['ORGÃOS DE CONTROLE']

def cl(x):
    if x is None: return ''
    if isinstance(x, str):
        x = x.replace('\xa0', ' ').replace('\n', ' ').replace('\r', ' ').strip()
        return '' if x in ('', '0', '-') else x
    return x

def pd(x):
    if isinstance(x, dt.datetime): return x
    if isinstance(x, str):
        m = re.fullmatch(r'\s*(\d{1,2})/(\d{1,2})/(\d{4})\s*', x)
        if m:
            try: return dt.datetime(int(m[3]), int(m[2]), int(m[1]))
            except ValueError: return None
    return None

iso = lambda x: x.strftime('%Y-%m-%d') if x else ''
cab = ['linha','sei','orgao','gerencia','unidade','assunto','entrada','prazo','final','retorno','nt','validacao','dnt','dval']
out = io.StringIO(); w = csv.writer(out, lineterminator='\n'); w.writerow(cab)
n = 0
for i, r in enumerate(ws.iter_rows(min_row=3, values_only=True), start=3):
    if not r[1]: continue
    n += 1
    w.writerow([i, cl(r[1]), cl(r[2]), cl(r[5]), cl(r[6]), str(cl(r[4]))[:150], iso(pd(r[7])),
                r[8] if isinstance(r[8], (int, float)) else '', 1 if cl(r[17]) else 0, iso(pd(r[18])),
                1 if cl(r[13]) else 0, 1 if cl(r[15]) else 0, iso(pd(r[14])), iso(pd(r[16]))])
if n < 500:
    sys.exit(f'Abortado: apenas {n} linhas lidas (esperado mais de 500). Nada foi gerado.')
csv_txt = out.getvalue()
t = open(os.path.join(aqui, 'index.template.html'), encoding='utf-8').read()
js = open(os.path.join(aqui, 'app.js'), encoding='utf-8').read()
hoje = dt.date.today().strftime('%d/%m/%Y')
html = t.replace('__DATA__', hoje).replace('__JS__', js).replace('__CSV__', csv_txt.replace('</script', '<\\/script'))
os.makedirs(saida, exist_ok=True)
open(os.path.join(saida, 'processos.csv'), 'w', encoding='utf-8').write(csv_txt)
open(os.path.join(saida, 'index.html'), 'w', encoding='utf-8').write(html)
print(f'{n} expedientes; dados de {hoje}')
