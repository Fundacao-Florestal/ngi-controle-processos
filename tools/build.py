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


def _cabecalho(ws):
    h = [str(c or '').upper().replace('\n', ' ') for c in next(ws.iter_rows(min_row=2, max_row=2, values_only=True))]
    def col(*chaves, fora=()):
        for i, t in enumerate(h):
            if all(k in t for k in chaves) and not any(e in t for e in fora): return i
        raise SystemExit('Abortado: coluna não encontrada na planilha: ' + ' '.join(chaves))
    return h, col

iso = lambda x: x.strftime('%Y-%m-%d') if x else ''
cab = ['linha','sei','orgao','gerencia','unidade','assunto','entrada','prazo','final','retorno','nt','validacao','dnt','dval']
out = io.StringIO(); w = csv.writer(out, lineterminator='\n'); w.writerow(cab)
hdr, col = _cabecalho(ws)
iSEI, iORG, iGER, iUNI, iASS = col('SEI'), col('MPSP/TJ'), col('GERÊNCIA'), col('UNIDADE'), col('ASSUNTO')
iENT, iPRZ, iFIN, iRET = col('DATA DE ENTRADA'), col('PRAZO (DIAS)'), col('FINALIZA'), col('RETORNO')
iNT, iDNT, iVAL, iDVAL = col('RESPOSTA'), col('DATA DA NOTA'), col('VALIDA', fora=('DATA',)), col('DATA DA VALIDA')
iSTA = col('STATUS')
n = 0; fin = 0; sta = 0
for i, r in enumerate(ws.iter_rows(min_row=3, values_only=True), start=3):
    if not r[iSEI]: continue
    n += 1
    f = 1 if cl(r[iFIN]) else 0; fin += f
    if str(r[iSTA] or '').strip().lower() == 'atendido': sta += 1
    w.writerow([i, cl(r[iSEI]), cl(r[iORG]), cl(r[iGER]), cl(r[iUNI]), str(cl(r[iASS]))[:150], iso(pd(r[iENT])),
                r[iPRZ] if isinstance(r[iPRZ], (int, float)) else '', f, iso(pd(r[iRET])),
                1 if cl(r[iNT]) else 0, 1 if cl(r[iVAL]) else 0, iso(pd(r[iDNT])), iso(pd(r[iDVAL]))])
if sta and abs(fin - sta) > max(10, 0.1 * sta):
    sys.exit(f'Abortado: {fin} expedientes finalizados pela coluna FINALIZAÇÃO, mas {sta} com status Atendido. Provável mudança de colunas na planilha. Nada foi gerado.')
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
