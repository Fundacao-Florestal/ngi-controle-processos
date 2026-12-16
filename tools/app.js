dash.calc('proc',{title:'Expedientes com situação calculada',inputs:['processos'],fn:(rows)=>{
 const t=new Date();const T=Date.UTC(t.getFullYear(),t.getMonth(),t.getDate());const DAY=864e5;
 const D=s=>{if(!s)return null;const a=String(s).split('-').map(Number);return Date.UTC(a[0],a[1]-1,a[2])};
 const iso=ms=>ms==null?null:new Date(ms).toISOString().slice(0,10);
 const ym=ms=>{if(ms==null)return null;const d=new Date(ms);return d.getUTCFullYear()*100+d.getUTCMonth()+1};
 return rows.map(r=>{
  const e=D(r.entrada),ret=D(r.retorno),p=(r.prazo===null||r.prazo===''||r.prazo===undefined)?null:Number(r.prazo),fin=String(r.final)==='1';
  const lim=(e!=null&&p!=null)?e+p*DAY:null;
  let st;if(fin)st='Atendido';else if(lim==null)st='Sem prazo';else if(lim<T)st='Vencido';else if(lim===T)st='Vence hoje';else if(lim-T<=5*DAY)st='Vence em até 5 dias';else st='No prazo';
  const dn=D(r.dnt),dv=D(r.dval);const dias=(e!=null&&ret!=null&&ret>=e)?Math.round((ret-e)/DAY):null;
  const np=(dias!=null&&lim!=null)?(ret<=lim?1:0):null;
  const etapa=fin?'Concluído':(String(r.validacao)==='1'?'Aguardando finalização (DE)':(String(r.nt)==='1'?'Aguardando validação (NGI)':'Aguardando área / nota técnica'));
  return {linha:Number(r.linha),sei:r.sei,orgao:r.orgao,gerencia:r.gerencia,unidade:r.unidade,assunto:r.assunto,status:st,etapa:etapa,limite:iso(lim),atraso:st==='Vencido'?Math.round((T-lim)/DAY):null,dias:dias,noprazo:np,mes_e:ym(e),mes_r:dias!=null?ym(ret):null,novo:(e!=null&&e>=T-30*DAY)?1:0,dnt:iso(dn),dval:iso(dv),ent:iso(e),ret:iso(ret),fin:fin?1:0,obs:r.obs||'',dleft:lim!=null?Math.round((lim-T)/DAY):null,area:(e!=null&&dn!=null&&dn>=e)?Math.round((dn-e)/DAY):null,ngi:(dn!=null&&dv!=null&&dv>=dn)?Math.round((dv-dn)/DAY):null,de:(dv!=null&&ret!=null&&ret>=dv)?Math.round((ret-dv)/DAY):null,parado:fin?null:(etapa==='Aguardando finalização (DE)'?(dv!=null?Math.round((T-dv)/DAY):null):etapa==='Aguardando validação (NGI)'?(dn!=null?Math.round((T-dn)/DAY):null):(e!=null?Math.round((T-e)/DAY):null))};
 });
}});
dash.calc('kpis',{inputs:['proc'],fn:(p)=>{
 const n=f=>p.filter(f).length;const ab=p.filter(x=>x.status!=='Atendido');
 const v=p.filter(x=>x.status==='Vencido');const med=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
 const val=p.filter(x=>x.noprazo!=null);const dd=p.filter(x=>x.dias!=null).map(x=>x.dias);
 return [{total:p.length,atendidos:n(x=>x.status==='Atendido'),abertos:ab.length,vencidos:v.length,hoje:n(x=>x.status==='Vence hoje'),ate5:n(x=>x.status==='Vence hoje'||x.status==='Vence em até 5 dias'),semprazo:n(x=>x.status==='Sem prazo'),atrasomedio:v.length?Math.round(med(v.map(x=>x.atraso))):0,maior:v.length?Math.max(...v.map(x=>x.atraso)):0,novos:n(x=>x.novo===1),novos_venc:n(x=>x.novo===1&&x.status==='Vencido'),pct:val.length?val.filter(x=>x.noprazo===1).length/val.length:null,tempo:dd.length?Math.round(med(dd)):null}];
}});
dash.calc('faixas',{inputs:['proc'],fn:(p)=>{const v=p.filter(x=>x.status==='Vencido');const c=(a,b)=>v.filter(x=>x.atraso>=a&&x.atraso<=b).length;return [{faixa:'1 a 15 dias',n:c(1,15)},{faixa:'16 a 30 dias',n:c(16,30)},{faixa:'31 a 90 dias',n:c(31,90)},{faixa:'Mais de 90 dias',n:c(91,1e9)}];}});
dash.calc('etapas',{inputs:['proc'],fn:(p)=>{const v=p.filter(x=>x.status==='Vencido');return ['Aguardando área / nota técnica','Aguardando validação (NGI)','Aguardando finalização (DE)'].map(e=>({etapa:e,n:v.filter(x=>x.etapa===e).length}));}});
dash.calc('mensal',{inputs:['proc'],fn:(p)=>{
 return [202601,202602,202603,202604,202605,202606,202607,202608,202609,202610,202611,202612].map(m=>{
  const r=p.filter(x=>x.mes_r===m);const val=r.filter(x=>x.noprazo!=null);const e=p.filter(x=>x.mes_e===m);
  const ruim=e.filter(x=>x.status==='Vencido'||x.noprazo===0).length;
  return {mes:m,resp:r.length,tempo:r.length?Math.round(r.reduce((s,x)=>s+x.dias,0)/r.length):null,pct:val.length?val.filter(x=>x.noprazo===1).length/val.length:null,entradas:e.length,sem:e.length?1-ruim/e.length:null};
 });
}});
dash.calc('gerencias',{inputs:['proc'],fn:(p)=>{
 const gs=[...new Set(p.map(x=>x.gerencia).filter(Boolean))];
 const rows=gs.map(g=>{const a=p.filter(x=>x.gerencia===g);const v=a.filter(x=>x.status==='Vencido');const val=a.filter(x=>x.noprazo!=null);const dd=a.filter(x=>x.dias!=null);
  return {gerencia:g,abertos:a.filter(x=>x.status!=='Atendido').length,vencidos:v.length,ate5:a.filter(x=>x.status==='Vence hoje'||x.status==='Vence em até 5 dias').length,maior:v.length?Math.max(...v.map(x=>x.atraso)):null,pct:val.length?val.filter(x=>x.noprazo===1).length/val.length:null,tempo:dd.length?Math.round(dd.reduce((s,x)=>s+x.dias,0)/dd.length):null};});
 return rows.sort((a,b)=>b.vencidos-a.vencidos||b.abertos-a.abertos);
}});
dash.calc('lista',{inputs:['proc'],fn:(p)=>{
 const T=Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate());
 const soon=p.filter(x=>x.status==='Vence hoje'||x.status==='Vence em até 5 dias').sort((a,b)=>a.limite<b.limite?-1:1).map(x=>({...x,situacao:x.status,dias:Math.round((Date.parse(x.limite)-T)/864e5)}));
 const late=p.filter(x=>x.status==='Vencido').sort((a,b)=>b.atraso-a.atraso).map(x=>({...x,situacao:'Vencido',dias:x.atraso}));
 return soon.concat(late).map(x=>({linha:x.linha,situacao:x.situacao,dias:x.dias,gerencia:x.gerencia,unidade:x.unidade,orgao:x.orgao,sei:x.sei,assunto:x.assunto,limite:x.limite,etapa:x.etapa}));
}});
dash.calc('hoje_lista',{inputs:['proc'],fn:(p)=>p.filter(x=>x.status==='Vence hoje').map(x=>({linha:x.linha,gerencia:x.gerencia,unidade:x.unidade,orgao:x.orgao,sei:x.sei,assunto:x.assunto,etapa:x.etapa}))});

const fN=d3.format(',.0f'),fP=d3.format('.0%');
const fD=iso=>iso?d3.utcFormat('%d/%m/%Y')(new Date(iso)):'';
const ok=n=>{const g=dash.data(n);return g.status==='ok'&&g.data&&g.data.length?g.data:null};
const txt=(el,s)=>{el.textContent=s};
const cell=(tr,v,cls)=>{const td=document.createElement('td');if(cls)td.className=cls;td.textContent=v;tr.appendChild(td);return td};
dash.draw('hoje',el=>{txt(el,d3.timeFormat('%d/%m/%Y')(new Date()))});
dash.draw('pill',el=>{const d=ok('proc');txt(el,'Atualizado às '+d3.timeFormat('%H:%M:%S')(new Date())+' · '+(d?d.length:'—')+' expedientes')});
document.getElementById('btn-atu').addEventListener('click',()=>{location.reload()});
document.getElementById('btn-exp').addEventListener('click',()=>{const d=ok('proc');if(!d)return;
 const cols=['linha','sei','orgao','gerencia','unidade','assunto','status','etapa','limite','atraso','dias','ent','ret'];
 const q=v=>{v=v==null?'':String(v);return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 const csv='\ufeff'+cols.join(';')+'\n'+d.map(r=>cols.map(c=>q(r[c])).join(';')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='controle-processos-'+d3.timeFormat('%Y-%m-%d')(new Date())+'.csv';document.body.appendChild(a);a.click();a.remove()});
const KS={t_venc:'vencidos',t_ate5:'ate5',t_novos:'novos',t_nv:'novos_venc',k_abertos:'abertos',k_total:'total',k_vencidos:'vencidos',k_atrasomedio:'atrasomedio',k_ate5:'ate5',k_novos_venc:'novos_venc',k_pct:'pct',k_tempo:'tempo'};
Object.keys(KS).forEach(name=>{dash.draw(name,el=>{const d=ok('kpis');if(!d){txt(el,'—');return}const v=d[0][KS[name]];txt(el,v==null?'—':(KS[name]==='pct'?fP(v):fN(v)));
 if(name==='k_novos_venc'){el.classList.toggle('bad',v>0);el.classList.toggle('ok',v===0)}
 if(name==='k_pct'){el.classList.toggle('ok',v!=null&&v>=0.9);el.classList.toggle('bad',v!=null&&v<0.9)}});});
function tipFor(el){let t=el.querySelector('.tip');if(!t){t=document.createElement('div');t.className='tip';t.hidden=true;el.appendChild(t)}return t}
function showTip(el,ev,s){const t=tipFor(el);t.textContent=s;t.hidden=false;const r=el.getBoundingClientRect();let x=ev.clientX-r.left+10,y=ev.clientY-r.top-28;x=Math.max(0,Math.min(x,r.width-t.offsetWidth-4));t.style.left=x+'px';t.style.top=Math.max(0,y)+'px'}
function hideTip(el){const t=el.querySelector('.tip');if(t)t.hidden=true}
function hbars(el,rows,lab,val,color,aria){
 const W=Math.max(el.clientWidth,260),rowH=46,H=rows.length*rowH+8;const ml=0;
 el.replaceChildren();
 const svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label',aria);
 const x=d3.scaleLinear().domain([0,d3.max(rows,r=>r[val])||1]).range([0,W-ml-48]);
 const g=svg.selectAll('g').data(rows).join('g').attr('transform',(r,i)=>`translate(0,${i*rowH+4})`);
 g.append('text').attr('x',0).attr('y',12).attr('text-anchor','start').style('font-size','12px').style('fill','var(--cds-text-secondary)').text(r=>r[lab]);
 g.append('rect').attr('x',ml).attr('y',20).attr('height',16).attr('rx',3).attr('width',r=>Math.max(2,x(r[val]))).style('fill',color)
  .on('mousemove',(ev,r)=>showTip(el,ev,r[lab]+': '+fN(r[val])+' expedientes')).on('mouseleave',()=>hideTip(el));
 g.append('text').attr('x',r=>ml+Math.max(2,x(r[val]))+6).attr('y',32).style('font-size','12px').style('fill','var(--color-fg)').text(r=>fN(r[val]));
 tipFor(el);
}
dash.draw('ch_faixas',el=>{const d=ok('faixas');if(!d){el.replaceChildren();return}hbars(el,d,'faixa','n','#3f9163','Vencidos por tempo de atraso')});
dash.draw('ch_etapas',el=>{const d=ok('etapas');if(!d){el.replaceChildren();return}hbars(el,d,'etapa','n','#5b9bb5','Vencidos por etapa em que estão parados')});
function cols(el,rows,key,fmt,aria,ref,asLine){
 const W=Math.max(el.clientWidth,260),H=230,m={l:40,r:10,t:14,b:30};el.replaceChildren();
 const svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label',aria);
 const lab=m=>{const s=String(m);return s.slice(4)+'/'+s.slice(2,4)};
 const x=d3.scaleBand().domain(rows.map(r=>r.mes)).range([m.l,W-m.r]).padding(0.25);
 const vals=rows.map(r=>r[key]).filter(v=>v!=null);const mx=Math.max(...vals,ref||0,1);
 const y=d3.scaleLinear().domain([0,asLine?mx*1.1:Math.max(mx,1)]).nice().range([H-m.b,m.t]);
 svg.append('g').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(fmt==='p'?fP:fN)).selectAll('text').style('fill','var(--cds-text-secondary)').style('font-size','11px');
 svg.append('g').attr('transform',`translate(0,${H-m.b})`).call(d3.axisBottom(x).tickFormat(lab)).selectAll('text').style('fill','var(--cds-text-secondary)').style('font-size','11px');
 svg.selectAll('.domain,.tick line').style('stroke','var(--cds-chart-axis)');
 const f=v=>fmt==='p'?fP(v):fN(v)+' dias';
 if(asLine){const pts=rows.filter(r=>r[key]!=null);svg.append('path').datum(pts).attr('fill','none').style('stroke','#3f9163').attr('stroke-width',2).attr('d',d3.line().x(r=>x(r.mes)+x.bandwidth()/2).y(r=>y(r[key])));
  svg.selectAll('circle').data(pts).join('circle').attr('cx',r=>x(r.mes)+x.bandwidth()/2).attr('cy',r=>y(r[key])).attr('r',4).style('fill','#3f9163').on('mousemove',(ev,r)=>showTip(el,ev,lab(r.mes)+': '+f(r[key]))).on('mouseleave',()=>hideTip(el));}
 else{svg.selectAll('rect').data(rows.filter(r=>r[key]!=null)).join('rect').attr('x',r=>x(r.mes)).attr('width',x.bandwidth()).attr('y',r=>y(r[key])).attr('height',r=>y(0)-y(r[key])).attr('rx',2).style('fill','#3f9163').on('mousemove',(ev,r)=>showTip(el,ev,lab(r.mes)+': '+f(r[key]))).on('mouseleave',()=>hideTip(el));}
 if(ref!=null){svg.append('line').attr('x1',m.l).attr('x2',W-m.r).attr('y1',y(ref)).attr('y2',y(ref)).attr('stroke-dasharray','5 4').style('stroke','var(--cds-chart-reference)')}
 tipFor(el);
}
dash.draw('ch_pct',el=>{const d=ok('mensal');if(!d){el.replaceChildren();return}cols(el,d,'pct','p','Porcentagem de respostas dentro do prazo por mês',0.9,false)});
dash.draw('ch_tempo',el=>{const d=ok('mensal');if(!d){el.replaceChildren();return}cols(el,d,'tempo','n','Tempo médio de resposta em dias por mês',null,true)});
dash.draw('ch_sem',el=>{const d=ok('mensal');if(!d){el.replaceChildren();return}cols(el,d,'sem','p','Porcentagem das entradas de cada mês sem atraso',null,false)});
dash.draw('tb_ger',tb=>{const d=ok('gerencias');tb.replaceChildren();if(!d)return;d.filter(r=>r.abertos>0).forEach(r=>{const tr=document.createElement('tr');cell(tr,r.gerencia);cell(tr,fN(r.abertos),'n');const c=cell(tr,fN(r.vencidos),'n');if(r.vencidos>0)c.classList.add('bad');cell(tr,fN(r.ate5),'n');cell(tr,r.maior==null?'—':fN(r.maior),'n');cell(tr,r.pct==null?'—':fP(r.pct),'n');cell(tr,r.tempo==null?'—':fN(r.tempo),'n');tb.appendChild(tr)})});
window.__fg='';
dash.draw('sel_ger',sel=>{const d=ok('gerencias')||[];sel.replaceChildren(new Option('Todas as gerências',''),...d.filter(r=>r.abertos>0).map(r=>new Option(r.gerencia,r.gerencia)));sel.value=window.__fg;sel.onchange=()=>{window.__fg=sel.value;dash.draw('tb_lista')}});
dash.draw('tb_lista',tb=>{const d=ok('lista');tb.replaceChildren();if(!d)return;d.filter(r=>!window.__fg||r.gerencia===window.__fg).forEach(r=>{const tr=document.createElement('tr');const c=cell(tr,r.situacao);if(r.situacao==='Vencido')c.classList.add('bad');else c.classList.add('warn');cell(tr,r.situacao==='Vencido'?'+'+fN(r.dias):fN(r.dias),'n');cell(tr,r.gerencia||'—');cell(tr,r.unidade||'—');cell(tr,r.orgao||'—');cell(tr,r.sei||'—');cell(tr,r.assunto||'—');cell(tr,fD(r.limite));cell(tr,r.etapa);tb.appendChild(tr)})});
dash.draw('tab_n',el=>{const d=ok('kpis');txt(el,d?fN(d[0].hoje):'—')});
dash.draw('tb_hoje',tb=>{const g=dash.data('hoje_lista');tb.replaceChildren();if(g.status!=='ok')return;const v=document.getElementById('hoje-vazio');if(v)v.hidden=g.data.length>0;g.data.forEach(r=>{const tr=document.createElement('tr');cell(tr,r.gerencia||'—');cell(tr,r.unidade||'—');cell(tr,r.orgao||'—');cell(tr,r.sei||'—');cell(tr,r.assunto||'—');cell(tr,r.etapa);tb.appendChild(tr)})});

dash.calc('tempos',{inputs:['proc'],fn:(p)=>{
 const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
 const med=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
 const rd=v=>v==null?null:Math.round(v);
 return [['Área / nota técnica','area','Aguardando área / nota técnica','entrada até a nota técnica'],['Validação (NGI)','ngi','Aguardando validação (NGI)','nota técnica até a validação'],['Finalização (DE)','de','Aguardando finalização (DE)','validação até o retorno ao órgão']].map(d=>{
  const done=p.map(x=>x[d[1]]).filter(v=>v!=null);const open=p.filter(x=>x.etapa===d[2]);const pk=open.map(x=>x.parado).filter(v=>v!=null);
  return {etapa:d[0],trecho:d[3],media:rd(avg(done)),mediana:rd(med(done)),maior:done.length?Math.max(...done):null,n:done.length,abertos:open.length,vencidos:open.filter(x=>x.status==='Vencido').length,pmedia:rd(avg(pk)),pmaior:pk.length?Math.max(...pk):null};
 });
}});
const fila=(nome,et,campoHist)=>{dash.calc(nome+'_kpis',{inputs:['proc'],fn:(p)=>{
 const q=p.filter(x=>x.etapa===et);const pk=q.map(x=>x.parado).filter(v=>v!=null);const h=p.map(x=>x[campoHist]).filter(v=>v!=null);
 return [{abertos:q.length,vencidos:q.filter(x=>x.status==='Vencido').length,pmedia:pk.length?Math.round(pk.reduce((s,x)=>s+x,0)/pk.length):null,pmaior:pk.length?Math.max(...pk):null,hist:h.length?Math.round(h.reduce((s,x)=>s+x,0)/h.length):null,histn:h.length}];
}});};
fila('ngi','Aguardando validação (NGI)','ngi');
fila('de','Aguardando finalização (DE)','de');
const listaFila=(nome,et,campoData)=>dash.calc(nome+'_lista',{inputs:['proc'],fn:(p)=>p.filter(x=>x.etapa===et).sort((a,b)=>(b.parado==null?-1:b.parado)-(a.parado==null?-1:a.parado)).map(x=>({linha:x.linha,parado:x.parado,situacao:x.status==='Vencido'?'Vencido (+'+x.atraso+' d)':(x.dleft!=null?(x.dleft===0?'Vence hoje':'Vence em '+x.dleft+' d'):'Sem prazo'),data:x[campoData],gerencia:x.gerencia,unidade:x.unidade,orgao:x.orgao,sei:x.sei,assunto:x.assunto,obs:x.obs}))});
listaFila('ngi','Aguardando validação (NGI)','dnt');
listaFila('de','Aguardando finalização (DE)','dval');
dash.calc('cinco_lista',{inputs:['proc'],fn:(p)=>p.filter(x=>x.status==='Vence hoje'||x.status==='Vence em até 5 dias').sort((a,b)=>a.limite<b.limite?-1:a.limite>b.limite?1:0).map(x=>({linha:x.linha,dias:x.dleft,limite:x.limite,gerencia:x.gerencia,unidade:x.unidade,orgao:x.orgao,sei:x.sei,assunto:x.assunto,etapa:x.etapa}))});
dash.draw('cards_tempos',el=>{const d=ok('tempos');el.replaceChildren();if(!d)return;const mx=Math.max(...d.map(r=>r.media||0));d.forEach(r=>{const c=document.createElement('div');c.className='card';
 const mk=(cls,s)=>{const e=document.createElement('div');e.className=cls;e.textContent=s;c.appendChild(e);return e};
 mk('kl',r.etapa+': '+r.trecho);
 mk('kv'+(r.media===mx&&mx>0?' bad':''),r.media==null?'—':fN(r.media)+' dias');
 mk('kn','média. Mediana '+(r.mediana==null?'—':fN(r.mediana))+', maior '+(r.maior==null?'—':fN(r.maior))+' ('+fN(r.n)+' casos concluídos)');
 mk('kn','Parados agora: '+fN(r.abertos)+' ('+fN(r.vencidos)+' vencidos). Média de '+(r.pmedia==null?'—':fN(r.pmedia))+' dias na etapa, maior '+(r.pmaior==null?'—':fN(r.pmaior))+'.').style.marginTop='8px';
 el.appendChild(c)})});
const FK={abertos:'abertos',venc:'vencidos',media:'pmedia',maior:'pmaior',hist:'hist',histn:'histn'};
[['n','ngi_kpis'],['d','de_kpis']].forEach(([pre,src])=>Object.keys(FK).forEach(k=>dash.draw(pre+'_'+k,el=>{const d=ok(src);if(!d){txt(el,'—');return}const v=d[0][FK[k]];txt(el,v==null?'—':fN(v))})));
dash.draw('tab_n5',el=>{const d=ok('kpis');txt(el,d?fN(d[0].ate5):'—')});
dash.draw('tab_ngi',el=>{const d=ok('ngi_kpis');txt(el,d?fN(d[0].abertos):'—')});
dash.draw('tab_de',el=>{const d=ok('de_kpis');txt(el,d?fN(d[0].abertos):'—')});
dash.draw('tb_5d',tb=>{const d=ok('cinco_lista');tb.replaceChildren();if(!d)return;d.forEach(r=>{const tr=document.createElement('tr');const c=cell(tr,r.dias===0?'hoje':fN(r.dias)+' d','n');c.classList.add(r.dias===0?'bad':'warn');cell(tr,fD(r.limite));cell(tr,r.gerencia||'—');cell(tr,r.unidade||'—');cell(tr,r.orgao||'—');cell(tr,r.sei||'—');cell(tr,r.assunto||'—');cell(tr,r.etapa);tb.appendChild(tr)})});
['ngi','de'].forEach(k=>dash.draw('tb_'+k,tb=>{const d=ok(k+'_lista');tb.replaceChildren();if(!d)return;d.forEach(r=>{const tr=document.createElement('tr');cell(tr,r.parado==null?'—':fN(r.parado),'n');const c=cell(tr,r.situacao);if(r.situacao.startsWith('Vencido'))c.classList.add('bad');cell(tr,fD(r.data)||'—');cell(tr,r.gerencia||'—');cell(tr,r.unidade||'—');cell(tr,r.orgao||'—');cell(tr,r.sei||'—');cell(tr,r.assunto||'—');cell(tr,r.obs||'—');tb.appendChild(tr)})}));
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{const t=b.dataset.tab;['geral','hoje','5d','ngi','de','venc','vsem','sem','todos','fluxos'].forEach(k=>{const el=document.getElementById('p-'+k);if(el)el.hidden=t!==k});document.querySelectorAll('[data-tab]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-selected',x===b?'true':'false')});if(t==='geral')dash.runAll()}));

dash.calc('venc_lista',{title:'Vencidos',inputs:['proc'],fn:(p)=>p.filter(x=>x.status==='Vencido').sort((a,b)=>b.atraso-a.atraso).map(x=>({linha:x.linha,atraso:x.atraso,gerencia:x.gerencia,unidade:x.unidade,orgao:x.orgao,sei:x.sei,assunto:x.assunto,limite:x.limite,etapa:x.etapa}))});
dash.draw('tab_venc',el=>{const d=ok('kpis');txt(el,d?fN(d[0].vencidos):'—')});
dash.draw('tb_venc',tb=>{const d=ok('venc_lista');tb.replaceChildren();if(!d)return;d.forEach(r=>{const tr=document.createElement('tr');tr.dataset.key=String(r.linha);const c=cell(tr,'+'+fN(r.atraso),'n');c.classList.add('bad');cell(tr,r.gerencia||'—');cell(tr,r.unidade||'—');cell(tr,r.orgao||'—');cell(tr,r.sei||'—');cell(tr,r.assunto||'—');cell(tr,fD(r.limite));cell(tr,r.etapa);tb.appendChild(tr)})});
dash.calc('todos_lista',{title:'Todos os expedientes',inputs:['proc'],fn:(p)=>p.slice().sort((a,b)=>String(b.ent||'').localeCompare(String(a.ent||''))).map(x=>({linha:x.linha,status:x.status,gerencia:x.gerencia,unidade:x.unidade,orgao:x.orgao,sei:x.sei,assunto:x.assunto,ent:x.ent,limite:x.limite,etapa:x.etapa}))});
dash.draw('tab_todos',el=>{const g=dash.data('todos_lista');txt(el,g.status==='ok'?fN(g.data.length):'—')});
dash.draw('tb_todos',tb=>{const g=dash.data('todos_lista');tb.replaceChildren();if(g.status!=='ok')return;g.data.forEach(r=>{const tr=document.createElement('tr');tr.dataset.key=String(r.linha);const c=cell(tr,r.status);if(r.status==='Vencido')c.classList.add('bad');else if(/Vence/.test(r.status))c.classList.add('warn');cell(tr,r.gerencia||'—');cell(tr,r.unidade||'—');cell(tr,r.orgao||'—');cell(tr,r.sei||'—');cell(tr,r.assunto||'—');cell(tr,fD(r.ent));cell(tr,fD(r.limite));cell(tr,r.etapa);tb.appendChild(tr)})});
dash.calc('venc_sem_lista',{title:'Vencidos esta semana',inputs:['proc'],fn:(p)=>{
 const t=new Date();const dow=(t.getDay()+6)%7;const mon=new Date(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()-dow)).toISOString().slice(0,10);
 return p.filter(x=>x.status==='Vencido'&&x.limite>=mon).sort((a,b)=>a.atraso-b.atraso).map(x=>({linha:x.linha,atraso:x.atraso,limite:x.limite,gerencia:x.gerencia,unidade:x.unidade,orgao:x.orgao,sei:x.sei,assunto:x.assunto,etapa:x.etapa}));
}});
dash.draw('tab_vsem',el=>{const g=dash.data('venc_sem_lista');txt(el,g.status==='ok'?fN(g.data.length):'—')});
dash.draw('tb_vsem',tb=>{const g=dash.data('venc_sem_lista');tb.replaceChildren();if(g.status!=='ok')return;const v=document.getElementById('vsem-vazio');if(v)v.hidden=g.data.length>0;g.data.forEach(r=>{const tr=document.createElement('tr');tr.dataset.key=String(r.linha);const c=cell(tr,'+'+fN(r.atraso),'n');c.classList.add('bad');cell(tr,fD(r.limite));cell(tr,r.gerencia||'—');cell(tr,r.unidade||'—');cell(tr,r.orgao||'—');cell(tr,r.sei||'—');cell(tr,r.assunto||'—');cell(tr,r.etapa);tb.appendChild(tr)})});

dash.calc('semanal',{title:'Resultados semanais',inputs:['proc'],fn:(p)=>{
 const t=new Date();const T=Date.UTC(t.getFullYear(),t.getMonth(),t.getDate());const DAY=864e5;
 const iso=ms=>new Date(ms).toISOString().slice(0,10);const dm=s=>s.slice(8,10)+'/'+s.slice(5,7);
 let m=Date.UTC(2026,0,5);const out=[];
 while(m<=T){const ini=iso(m),e=Math.min(m+6*DAY,T),fim=iso(e),prev=iso(m-DAY);
  const inW=s=>s&&s>=ini&&s<=fim;
  const open=(x,d)=>x.ent&&x.ent<=d&&!(x.ret&&x.ret<=d)&&!(x.fin===1&&!x.ret);
  const ab=p.filter(x=>open(x,fim));const vc=ab.filter(x=>x.limite&&x.limite<fim).length;
  const ab0=p.filter(x=>open(x,prev));const v0=ab0.filter(x=>x.limite&&x.limite<prev).length;
  const rs=p.filter(x=>inW(x.ret));const val=rs.filter(x=>x.limite&&x.ent&&x.ret>=x.ent);
  const tm=rs.filter(x=>x.ent&&x.ret>=x.ent).map(x=>Math.round((Date.parse(x.ret)-Date.parse(x.ent))/DAY));
  out.push({ini:ini,semana:dm(ini)+' a '+dm(fim)+(m+6*DAY>T?' (em curso)':''),entradas:p.filter(x=>inW(x.ent)).length,resp:rs.length,pct:val.length?val.filter(x=>x.ret<=x.limite).length/val.length:null,tempo:tm.length?Math.round(tm.reduce((a,b)=>a+b,0)/tm.length):null,valid:p.filter(x=>inW(x.dval)).length,abertos:ab.length,venc:vc,var:vc-v0});
  m+=7*DAY}
 return out.reverse();
}});
dash.draw('tb_sem',tb=>{const d=ok('semanal');tb.replaceChildren();if(!d)return;d.forEach(r=>{const tr=document.createElement('tr');tr.dataset.key=r.ini;cell(tr,r.semana);cell(tr,fN(r.entradas),'n');cell(tr,fN(r.resp),'n');const c=cell(tr,r.pct==null?'—':fP(r.pct),'n');if(r.pct!=null)c.classList.add(r.pct>=0.9?'ok':(r.pct<0.5?'bad':'warn'));cell(tr,r.tempo==null?'—':fN(r.tempo),'n');cell(tr,fN(r.valid),'n');cell(tr,fN(r.abertos),'n');const v=cell(tr,fN(r.venc),'n');if(r.venc>0)v.classList.add('bad');const vr=cell(tr,(r.var>0?'+':'')+fN(r.var),'n');vr.classList.add(r.var>0?'bad':(r.var<0?'ok':'warn'));tb.appendChild(tr)})});
function semBars(el,rows,keys,colors,aria){
 const W=Math.max(el.clientWidth,300),H=230,m={l:34,r:8,t:12,b:34};el.replaceChildren();
 const svg=d3.select(el).append('svg').attr('width',W).attr('height',H).attr('role','img').attr('aria-label',aria);
 const x0=d3.scaleBand().domain(rows.map(r=>r.ini)).range([m.l,W-m.r]).padding(0.2);
 const x1=d3.scaleBand().domain(keys).range([0,x0.bandwidth()]).padding(0.05);
 const y=d3.scaleLinear().domain([0,d3.max(rows,r=>d3.max(keys,k=>r[k]))||1]).nice().range([H-m.b,m.t]);
 svg.append('g').attr('transform','translate('+m.l+',0)').call(d3.axisLeft(y).ticks(5)).selectAll('text').style('fill','var(--cds-text-secondary)').style('font-size','11px');
 const step=Math.ceil(rows.length/8);
 svg.append('g').attr('transform','translate(0,'+(H-m.b)+')').call(d3.axisBottom(x0).tickValues(rows.filter((r,i)=>i%step===0).map(r=>r.ini)).tickFormat(s=>s.slice(8,10)+'/'+s.slice(5,7))).selectAll('text').style('fill','var(--cds-text-secondary)').style('font-size','11px');
 svg.selectAll('.domain,.tick line').style('stroke','var(--cds-chart-axis)');
 const g=svg.selectAll('g.w').data(rows).join('g').attr('class','w').attr('transform',r=>'translate('+x0(r.ini)+',0)');
 keys.forEach((k,i)=>{g.append('rect').attr('x',x1(k)).attr('width',x1.bandwidth()).attr('y',r=>y(r[k])).attr('height',r=>y(0)-y(r[k])).style('fill',colors[i]).on('mousemove',(ev,r)=>showTip(el,ev,r.semana+': '+fN(r[k])+(keys.length>1?(k==='resp'?' respondidos':' entradas'):' vencidos'))).on('mouseleave',()=>hideTip(el))});
 tipFor(el);
}
dash.draw('ch_semv',el=>{const d=ok('semanal');if(!d){el.replaceChildren();return}semBars(el,[...d].reverse(),['venc'],['#c0392b'],'Vencidos no fim de cada semana')});
dash.draw('ch_semr',el=>{const d=ok('semanal');if(!d){el.replaceChildren();return}semBars(el,[...d].reverse(),['entradas','resp'],['#b8c2bb','#3f9163'],'Entradas e respostas por semana')});
(function(){
const norm=s=>(s||'').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function key(t){t=(t||'').trim();if(!t||t==='—')return [1,0,''];
 let m;
 if(/^hoje$/i.test(t)||/^Vence hoje/i.test(t))return [0,0,''];
 if(m=t.match(/^Vencido.*?\+(\d+)/))return [0,-Number(m[1]),''];
 if(m=t.match(/^Vence em (\d+)/))return [0,Number(m[1]),''];
 if(/^Sem prazo/i.test(t))return [0,1e9,''];
 if(m=t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/))return [0,Number(m[3]+m[2]+m[1]),''];
 if(m=t.match(/^\+?(-?[\d.,]+)( d| dias|%)?$/)){const n=Number(m[1].replace(/\./g,'').replace(',','.'));if(!isNaN(n))return [0,n,''];}
 return [0,NaN,norm(t)];}
function cmp(a,b){if(a[0]!==b[0])return a[0]-b[0];const an=!isNaN(a[1]),bn=!isNaN(b[1]);if(an&&bn)return a[1]-b[1];return (a[2]||'').localeCompare(b[2]||'','pt');}
function setup(table){
 const tb=table.tBodies[0],ths=[...table.tHead.rows[0].cells];if(!tb||table.dataset.enh)return;table.dataset.enh=1;
 const wrap=table.closest('.tw');const gi=ths.findIndex(t=>/ger[eê]ncia/i.test(t.textContent));
 const hasOwnSel=!!(wrap&&wrap.previousElementSibling&&wrap.previousElementSibling.querySelector&&wrap.previousElementSibling.querySelector('select'));
 let sortCol=-1,asc=true,fg='',q='';let fu='';const ui=ths.findIndex(t=>/^unidade/i.test(t.textContent.trim()));
 const bar=document.createElement('div');bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px';
 let sel=null;
 if(gi>=0&&!hasOwnSel&&tb.dataset.draw!=='tb_ger'){sel=document.createElement('select');sel.className='dash-select';sel.setAttribute('aria-label','Filtrar por gerência ou setor');sel.onchange=()=>{fg=sel.value;apply()};bar.appendChild(sel);}
 let usel=null;if(table.hasAttribute('data-uc')&&ui>=0){usel=document.createElement('select');usel.className='dash-select';usel.setAttribute('aria-label','Filtrar por UC ou unidade');usel.onchange=()=>{fu=usel.value;apply()};bar.appendChild(usel);}
 const inp=document.createElement('input');inp.type='search';inp.placeholder='Buscar por SEI, unidade, assunto…';inp.setAttribute('aria-label','Buscar');inp.style.cssText='font:inherit;font-size:13px;padding:6px 10px;border:1px solid #d5e0d8;border-radius:8px;min-width:240px';inp.oninput=()=>{q=norm(inp.value);apply()};bar.appendChild(inp);
 const cnt=document.createElement('span');cnt.style.cssText='font-size:12px;color:#5f6b64';bar.appendChild(cnt);
 wrap.parentNode.insertBefore(bar,wrap);
 ths.forEach((th,i)=>{th.style.cursor='pointer';th.title='Clique para ordenar';th.dataset.lab=th.textContent;th.onclick=()=>{if(sortCol===i)asc=!asc;else{sortCol=i;asc=true}apply()}});
 let busy=false;
 function apply(doSort){if(busy)return;busy=true;
  const rows=[...tb.rows];
  if(sel){const cur=sel.value;const vals=[...new Set(rows.map(r=>r.cells[gi]&&r.cells[gi].textContent.trim()).filter(v=>v&&v!=='—'))].sort((a,b)=>a.localeCompare(b,'pt'));
   if(sel.dataset.sig!==vals.join('|')){sel.dataset.sig=vals.join('|');sel.replaceChildren(new Option('Todas as gerências / setores',''),...vals.map(v=>new Option(v,v)));sel.value=vals.includes(cur)?cur:'';fg=sel.value;}}
  if(usel){const cur=usel.value;const vals=[...new Set(rows.filter(r=>!fg||(gi>=0&&r.cells[gi].textContent.trim()===fg)).map(r=>r.cells[ui]&&r.cells[ui].textContent.trim()).filter(v=>v&&v!=='—'))].sort((a,b)=>a.localeCompare(b,'pt'));const sg=fg+'#'+vals.join('|');if(usel.dataset.sig!==sg){usel.dataset.sig=sg;usel.replaceChildren(new Option('Todas as UCs / unidades',''),...vals.map(v=>new Option(v,v)));usel.value=vals.includes(cur)?cur:'';fu=usel.value;}}
  if(sortCol>=0){rows.sort((a,b)=>{const ka=key(a.cells[sortCol].textContent),kb=key(b.cells[sortCol].textContent);if(ka[0]!==kb[0])return ka[0]-kb[0];const c=cmp(ka,kb);return asc?c:-c});rows.forEach(r=>tb.appendChild(r));}
  let n=0;rows.forEach(r=>{const g=gi>=0?r.cells[gi].textContent.trim():'';const ok=(!fg||g===fg)&&(!fu||(ui>=0&&r.cells[ui].textContent.trim()===fu))&&(!q||norm(r.textContent).includes(q));r.hidden=!ok;if(ok)n++});
  ths.forEach((th,i)=>{th.textContent=th.dataset.lab+(i===sortCol?(asc?' ▲':' ▼'):'')});
  cnt.textContent=n+' de '+rows.length;
  setTimeout(()=>{busy=false},0);}
 let lastSig='';const sigf=()=>tb.rows.length+':'+[...tb.rows].reduce((s,r)=>s+r.textContent.length,0);
 new MutationObserver(()=>{if(!busy){lastSig=sigf();apply()}else{const s=sigf();if(s!==lastSig)setTimeout(()=>{lastSig=sigf();apply()},10)}}).observe(tb,{childList:true});
 apply();lastSig=sigf();}
function init(){document.querySelectorAll('table').forEach(setup)}
init();setTimeout(init,500);
})();

;(function(){[['k_abertos','geral','plano'],['k_vencidos','venc'],['k_ate5','5d'],['k_novos_venc','venc'],['k_pct','geral','melhoria'],['n_abertos','ngi'],['n_venc','ngi'],['d_abertos','de'],['d_venc','de']].forEach(function(a){var s=document.querySelector('[data-draw="'+a[0]+'"]');var el=s&&s.closest('.card');if(!el)return;el.style.cursor='pointer';el.tabIndex=0;el.setAttribute('role','button');el.title='Clique para ver a listagem';
var go=function(){var b=document.getElementById('tab-'+a[1]);if(b)b.click();if(a[2])setTimeout(function(){var x=document.getElementById(a[2]);if(x)x.scrollIntoView({behavior:'smooth',block:'start'})},50);else window.scrollTo({top:0,behavior:'smooth'})};
el.addEventListener('click',go);el.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}})})})();
