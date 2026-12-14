"use strict";
const KEY="operacao-nome-limpo-v2", OLD="operacao-nome-limpo-v1";
const EX=[
 {id:1,credor:"Loja Exemplo S.A. (fictício)",biro:"Serasa",valor:1240,vencimento:"2023-03-10",situacao:"reconheco",status:"aberta",acordo:null,protocolos:[],pagoEm:""},
 {id:2,credor:"Fundo Exemplo FIDC (fictício)",biro:"SPC",valor:3480,vencimento:"2019-06-15",situacao:"reconheco",status:"aberta",acordo:null,protocolos:[],pagoEm:""},
 {id:3,credor:"Telecom Exemplo (fictício)",biro:"Boa Vista/SCPC",valor:389.9,vencimento:"2025-01-20",situacao:"nao",status:"contestando",acordo:null,protocolos:[],pagoEm:""}];
let S=load(); let tab="hoje";
function load(){try{let r=localStorage.getItem(KEY);if(r)return JSON.parse(r);
 let o=localStorage.getItem(OLD);if(o){let d=JSON.parse(o).map((x,i)=>({id:i+1,credor:x.credor,biro:x.biro,valor:x.valor,vencimento:x.vencimento,situacao:x.reconhece==="Não reconheço"?"nao":x.reconhece==="Já paguei"?"pago":"reconheco",status:/Baixa/.test(x.status)?"baixa":/Quitada/.test(x.status)?"quitada":/Acordo/.test(x.status)?"acordo":/Negociando/.test(x.status)?"negociando":/Contestando/.test(x.status)?"contestando":"aberta",acordo:null,protocolos:[],pagoEm:""}));return{dividas:d,bolso:0,check:{},plano:{},diag:{}};}}catch(e){}
 return{dividas:JSON.parse(JSON.stringify(EX)),bolso:0,check:{},plano:{},diag:{}};}
function save(){localStorage.setItem(KEY,JSON.stringify(S));}
const brl=v=>(+v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dBR=iso=>iso?iso.split("-").reverse().join("/"):"—";
function limite(iso){let d=new Date(iso+"T12:00:00");d.setFullYear(d.getFullYear()+5);return d;}
const velha=d=>new Date()>limite(d.vencimento);
const resolvida=d=>["quitada","baixa"].includes(d.status);
function triagem(d){
 if(d.status==="baixa")return{k:"ok",t:"Baixa confirmada",a:"Guarde a comprovação e confira os outros birôs. Siga para os hábitos do plano de 30 dias."};
 if(d.status==="acordo")return{k:"acordo",t:"Acordo em andamento",a:"Pague cada parcela no vencimento. Acordo quebrado pode fazer o apontamento voltar. Ao quitar, conte 5 dias úteis para a baixa."};
 if(d.status==="quitada"||d.situacao==="pago")return{k:"baixa",t:"Já pagou → cobrar a baixa",a:"A baixa deve ocorrer em até 5 dias úteis do pagamento integral (Súmula 548/STJ). Não veio? Cobre credor e birô por escrito, com comprovante e protocolo."};
 if(d.situacao==="nao")return{k:"contestar",t:"Não reconhece → contestar",a:"Não pague para “resolver logo”. Peça comprovação da dívida e suspensão/exclusão do apontamento. Use o texto pronto na aba Negociar e guarde o protocolo."};
 if(velha(d))return{k:"excluir",t:"Mais de 5 anos → pedir exclusão",a:"Registro negativo não pode passar de 5 anos do vencimento (CDC art. 43, §5º). Peça a exclusão ao birô/credor por escrito. Isso não apaga a dívida em si, mas o apontamento deve sair."};
 return{k:"negociar",t:"Reconhece → negociar",a:"Negocie só em canal oficial, comparando pelo valor total e pelo que cabe no seu bolso todo mês. Proposta sempre por escrito antes de pagar."};}
function prioridade(){let rank={contestar:1,excluir:2,baixa:3,negociar:4,acordo:5,ok:6};
 return S.dividas.filter(d=>!resolvida(d)).slice().sort((a,b)=>rank[triagem(a).k]-rank[triagem(b).k]||a.valor-b.valor);}
function diasUteis(desde){if(!desde)return null;let d=new Date(desde+"T12:00:00"),n=0,cur=new Date(d);
 while(cur<new Date()){cur.setDate(cur.getDate()+1);if(cur.getDay()>0&&cur.getDay()<6)n++;}return n;}
const TABS=[["hoje","Hoje"],["diag","1 · Consultar"],["dividas","2 · Dívidas"],["negociar","3 · Negociar"],["acordos","4 · Acordos"],["guia","Guia 30 dias"]];
function render(){document.getElementById("tabs").innerHTML=TABS.map(t=>`<button data-tab="${t[0]}" class="${tab===t[0]?"on":""}">${t[1]}</button>`).join("");
 document.getElementById("app").innerHTML={hoje:vHoje,diag:vDiag,dividas:vDividas,negociar:vNegociar,acordos:vAcordos,guia:vGuia}[tab]();bind();}
function cards(){let ab=S.dividas.filter(d=>!resolvida(d));
 return`<div class="cards"><div class="card"><b>${brl(ab.reduce((s,d)=>s+ +d.valor,0))}</b><span>em aberto no mapa</span></div>
 <div class="card"><b>${ab.length}</b><span>dívida(s) em aberto</span></div>
 <div class="card red"><b>${ab.filter(d=>velha(d)||d.situacao==="nao").length}</b><span>para contestar / excluir primeiro</span></div>
 <div class="card green"><b>${S.dividas.filter(resolvida).length}</b><span>quitada(s) / baixa</span></div></div>`;}
function itemHTML(d,pos){let t=triagem(d);let cls=t.k==="ok"?"green":(t.k==="contestar"||t.k==="excluir")?"red":"";
 let extra="";
 if(d.acordo){let falta=d.acordo.parcelas-d.acordo.pagas;extra=`<div class="meta">Acordo: ${d.acordo.pagas}/${d.acordo.parcelas} parcelas de ${brl(d.acordo.valorParcela)} · faltam ${falta} (${brl(falta*d.acordo.valorParcela)}) · vence dia ${d.acordo.dia}</div><div class="bar"><i style="width:${d.acordo.parcelas?d.acordo.pagas/d.acordo.parcelas*100:0}%"></i></div>`;}
 if(d.pagoEm){let du=diasUteis(d.pagoEm);extra+=`<div class="meta">Pago em ${dBR(d.pagoEm)} · ${du} dia(s) útil(eis) desde então ${du>5&&d.status!=="baixa"?"— <b>prazo da baixa passou: cobre por escrito.</b>":"(baixa em até 5 dias úteis)"}</div>`;}
 if(d.protocolos&&d.protocolos.length)extra+=`<div class="meta">Protocolos: ${d.protocolos.map(p=>esc(dBR(p.data)+" · "+p.canal+" · "+p.numero)).join("<br>")}</div>`;
 return`<div class="item ${cls}"><div class="top"><b>${pos?pos+"º · ":""}${esc(d.credor)}</b><b>${brl(d.valor)}</b></div>
 <div class="meta"><span class="tag">${esc(d.biro)}</span><span class="tag ${cls==="red"?"red":cls==="green"?"green":"amber"}">${t.t}</span><br>
 Vencimento ${dBR(d.vencimento)} · limite de 5 anos: ${limite(d.vencimento).toLocaleDateString("pt-BR")}${velha(d)?" (já passou)":""}</div>${extra}
 <div class="acao"><b>Próximo passo:</b> ${t.a}</div>
 <div class="row"><label style="flex:1">Status<select data-status="${d.id}">
 ${[["aberta","Em aberto"],["contestando","Contestando"],["negociando","Negociando"],["acordo","Acordo em dia"],["quitada","Quitada (aguardando baixa)"],["baixa","Baixa confirmada"]].map(o=>`<option value="${o[0]}" ${d.status===o[0]?"selected":""}>${o[1]}</option>`).join("")}</select></label>
 <button data-del="${d.id}" class="danger">Excluir</button></div></div>`;}
function vHoje(){let fila=prioridade();return cards()+`<section><h2>Seu plano, na ordem certa</h2>
 <ol class="steps"><li><b>Consultar</b> — veja onde seu nome está, de graça, nos canais oficiais.</li>
 <li><b>Separar</b> — indevida, já paga ou com +5 anos não se negocia: contesta-se / cobra-se a baixa.</li>
 <li><b>Negociar</b> — só o que é real, pelo valor total e cabendo no bolso.</li>
 <li><b>Cobrar a baixa</b> — pagou, conte 5 dias úteis e confirme no birô.</li></ol>
 ${S.dividas.some(d=>d.credor.includes("fictício"))?'<p class="hint">O mapa tem exemplos fictícios — apague e coloque suas dívidas reais na aba Dívidas.</p>':""}</section>
 <section><h2>Fila de prioridade</h2><p class="hint">Primeiro o que pode sair sem pagar (contestar/excluir/baixa), depois a menor dívida negociável — vitória rápida libera o nome e o ânimo.</p>
 ${fila.length?fila.map((d,i)=>itemHTML(d,i+1)).join(""):'<div class="okbox">Nenhuma dívida em aberto no mapa. Consulte os birôs para confirmar e siga o plano de 30 dias.</div>'}</section>`;}
function vDiag(){let canais=[["Serasa","serasa.com.br — consulta do próprio CPF gratuita. Anote credor, valor e vencimento de cada apontamento."],
 ["SPC Brasil","spcbrasil.org.br / app SPC Consumidor — consulta gratuita do próprio CPF."],
 ["Boa Vista / SCPC","consumidorpositivo.com.br — consulta gratuita. Um nome pode estar num birô e não em outro: confira os três."],
 ["Registrato (Banco Central)","registrato.bcb.gov.br — mostra dívidas e relacionamentos com bancos/financeiras. Útil para achar dívida esquecida."]];
 return`<section><h2>1 · Consultar nos canais oficiais (grátis)</h2>
 <div class="alert"><b>Regra de ouro:</b> digite o endereço você mesmo. Não clique em link de SMS/WhatsApp prometendo desconto ou “limpeza”. Consultar o próprio CPF é gratuito — quem cobra por isso está te enganando.</div>
 ${canais.map((c,i)=>`<h3>${c[0]}</h3><p>${c[1]}</p><ul class="check"><li><label><input type="checkbox" data-diag="${i}" ${S.diag[i]?"checked":""}> Já consultei e anotei o que encontrei</label></li></ul>`).join("")}
 <h3>O que anotar de cada apontamento</h3><ul><li>Credor atual (pode ser um fundo que comprou a dívida)</li><li>Valor atual</li><li>Data de vencimento da dívida original</li><li>Em qual birô aparece</li><li>Você reconhece? Já pagou?</li></ul>
 <p>Depois cadastre tudo na aba <b>Dívidas</b> — o app separa o que contestar, o que cobrar baixa e o que negociar.</p></section>`;}
function vDividas(){return cards()+`<section><h2>2 · Cadastrar dívida do mapa</h2>
 <form id="fDiv"><label>Credor atual<input name="credor" required placeholder="Ex.: Loja Exemplo S.A."></label>
 <label>Birô<select name="biro"><option>Serasa</option><option>SPC</option><option>Boa Vista/SCPC</option><option>Registrato (BC)</option><option>Outro</option></select></label>
 <label>Valor atual (R$)<input name="valor" type="number" min="0" step="0.01" required></label>
 <label>Vencimento da dívida<input name="vencimento" type="date" required></label>
 <label>Sua situação<select name="situacao"><option value="reconheco">Reconheço, devo</option><option value="nao">Não reconheço</option><option value="pago">Já paguei</option></select></label>
 <label>Data do pagamento (se já pagou)<input name="pagoEm" type="date"></label>
 <button type="submit">Adicionar e classificar</button></form></section>
 <section><h2>Seu mapa (triagem automática)</h2>${S.dividas.length?S.dividas.map(d=>itemHTML(d)).join(""):'<p class="hint">Nada cadastrado. Comece pela aba Consultar.</p>'}
 <div class="row"><button id="exemplos">Restaurar exemplos fictícios</button><button id="limpar" class="danger">Apagar tudo</button></div></section>`;}
function vNegociar(){let negociaveis=S.dividas.filter(d=>triagem(d).k==="negociar");
 let contestaveis=S.dividas.filter(d=>["contestar","excluir","baixa"].includes(triagem(d).k));
 return`<section><h2>3 · Negociar com o bolso, não com o desespero</h2>
 <form id="fBolso"><label>Quanto cabe por mês, sem criar nova dívida? (R$)<input name="bolso" type="number" min="0" step="0.01" value="${S.bolso||""}"></label><button>Salvar meu teto mensal</button></form>
 <p class="hint">Some salário − contas essenciais − reserva mínima. Parcela maior que isso = acordo quebrado depois. Melhor acordo menor que você cumpre.</p></section>
 <section><h2>Simulador ligado à dívida</h2><form id="fSim">
 <label>Dívida<select name="divida">${negociaveis.map(d=>`<option value="${d.id}">${esc(d.credor)} — ${brl(d.valor)}</option>`).join("")||'<option value="">(nenhuma negociável no mapa)</option>'}</select></label>
 <label>Oferta à vista (R$)<input name="avista" type="number" min="0" step="0.01"></label>
 <label>Nº de parcelas<input name="parcelas" type="number" min="1" step="1"></label>
 <label>Valor da parcela (R$)<input name="parcela" type="number" min="0" step="0.01"></label></form>
 <div class="sim" id="simOut">Compare pelo <strong>valor total</strong>, não pela parcela. E confira se a parcela cabe no seu teto mensal.</div>
 <h3>Roteiro da negociação</h3><ol class="steps">
 <li>Entre pelo canal oficial do credor/birô (você digitando o endereço).</li>
 <li>Peça a proposta <b>por escrito</b>: valor total, nº de parcelas, vencimentos e condição da baixa.</li>
 <li>Compare à vista × parcelado pelo total. Contraproponha dentro do seu teto.</li>
 <li>Antes de pagar: confira beneficiário e CNPJ do boleto/Pix.</li>
 <li>Pagou a 1ª parcela ou quitou: guarde comprovante e conte o prazo da baixa.</li></ol></section>
 <section><h2>Texto pronto: contestação / exclusão / baixa</h2>
 <form id="fTexto"><label>Dívida<select name="divida">${contestaveis.map(d=>`<option value="${d.id}">${esc(d.credor)} — ${triagem(d).t}</option>`).join("")||'<option value="">(nenhuma para contestar no mapa)</option>'}</select></label>
 <label>Seu nome completo<input name="nome" placeholder="Seu nome"></label><button>Gerar texto para copiar</button></form>
 <textarea id="textoOut" readonly placeholder="O texto aparece aqui. Adapte, envie pelo canal oficial do birô/credor e guarde o protocolo na aba Acordos."></textarea>
 <div class="row"><button id="copiar" class="gold">Copiar texto</button></div>
 <p class="hint">Modelo genérico educacional, sem promessa de resultado. Guarde protocolo, data e resposta.</p></section>
 <section><h2>Checklist anti-golpe (antes de pagar qualquer coisa)</h2><ul class="check">
 ${["Canal oficial digitado por mim, não link de mensagem","Beneficiário do boleto/Pix é o credor, CNPJ conferido","Proposta por escrito, com valor total e condições","Ninguém cobrou taxa para “limpar nome” ou “subir score”","Não passei senha nem código fora do canal oficial","Guardei protocolo, acordo e comprovantes"].map((c,i)=>`<li><label><input type="checkbox" data-check="${i}" ${S.check[i]?"checked":""}> ${c}</label></li>`).join("")}
 </ul></section>`;}
function vAcordos(){let comAcordo=S.dividas.filter(d=>d.acordo||d.status==="acordo"||d.status==="quitada");
 return`<section><h2>4 · Registrar acordo</h2><form id="fAcordo">
 <label>Dívida<select name="divida">${S.dividas.filter(d=>!resolvida(d)).map(d=>`<option value="${d.id}">${esc(d.credor)} — ${brl(d.valor)}</option>`).join("")||'<option value="">(sem dívidas em aberto)</option>'}</select></label>
 <label>Valor da parcela (R$)<input name="valorParcela" type="number" min="0" step="0.01" required></label>
 <label>Total de parcelas<input name="parcelas" type="number" min="1" step="1" required></label>
 <label>Parcelas já pagas<input name="pagas" type="number" min="0" step="1" value="0"></label>
 <label>Dia do vencimento<input name="dia" type="number" min="1" max="31" value="10"></label>
 <button>Salvar acordo</button></form>
 ${comAcordo.length?comAcordo.map(d=>itemHTML(d)+(d.acordo?`<div class="row"><button data-paguei="${d.id}" class="gold">Paguei uma parcela</button></div>`:"")).join(""):'<p class="hint">Nenhum acordo registrado ainda.</p>'}
 <div class="alert"><b>Acordo quebrado:</b> atrasar pode cancelar o desconto e o apontamento voltar pelo valor cheio. Se apertar, renegocie <b>antes</b> de atrasar, por escrito.</div></section>
 <section><h2>Protocolos e prazos</h2><form id="fProto">
 <label>Dívida<select name="divida">${S.dividas.map(d=>`<option value="${d.id}">${esc(d.credor)}</option>`).join("")}</select></label>
 <label>Data<input name="data" type="date" required></label>
 <label>Canal<input name="canal" placeholder="Ex.: Serasa, site oficial" required></label>
 <label>Nº do protocolo<input name="numero" required></label><button>Guardar protocolo</button></form>
 <p class="hint">Sem protocolo, sua contestação “não existiu”. Anote todo contato: contestação, negociação, cobrança de baixa.</p>
 ${S.dividas.filter(d=>d.protocolos&&d.protocolos.length).map(d=>itemHTML(d)).join("")}</section>
 <section><h2>Quitei. E a baixa?</h2><ol class="steps"><li>Conte <b>5 dias úteis</b> do pagamento integral (ou da 1ª parcela, conforme o acordo/birô).</li>
 <li>Consulte o birô de novo e confirme a retirada.</li><li>Não baixou? Cobre credor e birô por escrito, com comprovante + protocolo.</li>
 <li>Confira também os outros birôs — baixar num não baixa automaticamente nos demais.</li></ol></section>`;}
function vGuia(){let dias=[["Dias 1–3","Consultar Serasa, SPC, Boa Vista e Registrato. Cadastrar tudo no mapa."],
 ["Dias 4–7","Contestar o que não reconhece; pedir exclusão do que passou de 5 anos; cobrar baixa do que já pagou. Guardar protocolos."],
 ["Semana 2","Definir teto mensal. Negociar a primeira dívida da fila, proposta por escrito."],
 ["Semana 3","Fechar acordo que cabe no bolso ou quitar à vista com desconto. Checklist anti-golpe antes de pagar."],
 ["Semana 4","Confirmar baixa nos birôs. Cobrar o que atrasar. Repetir com a próxima da fila."],
 ["Depois","Hábitos de score sem milagre: contas em dia, não usar todo o limite, evitar muitas consultas de crédito seguidas, manter cadastro atualizado. Score sobe com tempo e comportamento — ninguém vende isso."]];
 return`<section><h2>Guia rápido + plano de 30 dias</h2>
 ${dias.map((d,i)=>`<ul class="check"><li><label><input type="checkbox" data-plano="${i}" ${S.plano[i]?"checked":""}> <span><b>${d[0]}:</b> ${d[1]}</span></label></li></ul>`).join("")}
 <h3>Direitos básicos (resumo educacional)</h3><ul>
 <li>Registro negativo: no máximo <b>5 anos</b> do vencimento (CDC art. 43, §5º).</li>
 <li>Você deve ser <b>notificado antes</b> da negativação (CDC art. 43, §2º; Súmula 359/STJ).</li>
 <li>Pagou integralmente: baixa em até <b>5 dias úteis</b> (Súmula 548/STJ).</li>
 <li>Não reconhece a dívida: peça comprovação; não pague antes de contestar.</li>
 <li>Consultar o próprio CPF nos birôs é <b>gratuito</b>.</li></ul>
 <p class="hint">Resumo geral, não é assessoria jurídica. Caso concreto: Procon, Defensoria Pública ou advogado. O ebook traz os modelos completos e exemplos.</p></section>`;}
function textoContestacao(d,nome){let t=triagem(d);let base=`Prezados,\n\nEu, ${nome||"[seu nome completo]"}, CPF [seu CPF], venho tratar do apontamento em meu nome referente a ${d.credor}, no valor de ${brl(d.valor)}, vencimento em ${dBR(d.vencimento)}, registrado em ${d.biro}.\n\n`;
 if(t.k==="contestar")base+=`Não reconheço esta dívida. Solicito a comprovação documental da contratação e do débito, bem como a suspensão/exclusão do apontamento enquanto não houver comprovação, nos termos do art. 43 do CDC.\n`;
 else if(t.k==="excluir")base+=`O vencimento ocorreu há mais de 5 anos. Nos termos do art. 43, §5º, do CDC, solicito a exclusão definitiva deste registro negativo.\n`;
 else if(t.k==="baixa")base+=`Esta dívida já foi paga${d.pagoEm?" em "+dBR(d.pagoEm):""} (comprovante anexo). Nos termos da Súmula 548 do STJ, solicito a baixa imediata do apontamento.\n`;
 else base+=`Solicito informações completas sobre este débito e proposta de regularização por escrito.\n`;
 return base+`\nPeço resposta por escrito, com número de protocolo.\n\nAtenciosamente,\n${nome||"[seu nome]"}\n[data]`;}
function bind(){
 document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();window.scrollTo(0,0);});
 document.querySelectorAll("[data-status]").forEach(s=>s.onchange=()=>{let d=S.dividas.find(x=>x.id==s.dataset.status);d.status=s.value;if(s.value==="quitada"&&!d.pagoEm)d.pagoEm=new Date().toISOString().slice(0,10);save();render();});
 document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{if(confirm("Excluir esta dívida do mapa?")){S.dividas=S.dividas.filter(x=>x.id!=b.dataset.del);save();render();}});
 document.querySelectorAll("[data-check]").forEach(c=>c.onchange=()=>{S.check[c.dataset.check]=c.checked;save();});
 document.querySelectorAll("[data-plano]").forEach(c=>c.onchange=()=>{S.plano[c.dataset.plano]=c.checked;save();});
 document.querySelectorAll("[data-diag]").forEach(c=>c.onchange=()=>{S.diag[c.dataset.diag]=c.checked;save();});
 document.querySelectorAll("[data-paguei]").forEach(b=>b.onclick=()=>{let d=S.dividas.find(x=>x.id==b.dataset.paguei);if(d.acordo&&d.acordo.pagas<d.acordo.parcelas){d.acordo.pagas++;if(d.acordo.pagas>=d.acordo.parcelas){d.status="quitada";d.pagoEm=new Date().toISOString().slice(0,10);}save();render();}});
 let f=document.getElementById("fDiv");if(f)f.onsubmit=e=>{e.preventDefault();let fd=new FormData(f);
  S.dividas.unshift({id:Date.now(),credor:String(fd.get("credor")).trim(),biro:String(fd.get("biro")),valor:parseFloat(fd.get("valor"))||0,vencimento:String(fd.get("vencimento")),situacao:String(fd.get("situacao")),status:String(fd.get("situacao"))==="pago"?"quitada":"aberta",acordo:null,protocolos:[],pagoEm:String(fd.get("pagoEm")||"")});save();render();};
 let ex=document.getElementById("exemplos");if(ex)ex.onclick=()=>{if(confirm("Restaurar exemplos fictícios? Substitui o mapa.")){S.dividas=JSON.parse(JSON.stringify(EX));save();render();}};
 let lp=document.getElementById("limpar");if(lp)lp.onclick=()=>{if(confirm("Apagar tudo?")){S.dividas=[];save();render();}};
 let fb=document.getElementById("fBolso");if(fb)fb.onsubmit=e=>{e.preventDefault();S.bolso=parseFloat(new FormData(fb).get("bolso"))||0;save();alert("Teto mensal salvo: "+brl(S.bolso));};
 let fs=document.getElementById("fSim");if(fs)fs.oninput=()=>{let fd=new FormData(fs);let d=S.dividas.find(x=>x.id==fd.get("divida"));let out=document.getElementById("simOut");
  if(!d){out.innerHTML="Cadastre uma dívida negociável primeiro.";return;}
  let av=parseFloat(fd.get("avista"))||0,n=parseInt(fd.get("parcelas"))||0,p=parseFloat(fd.get("parcela"))||0,parts=[`Dívida atual: <b>${brl(d.valor)}</b>.`];
  if(av)parts.push(`À vista: <b>${brl(av)}</b> (${Math.round((1-av/d.valor)*100)}% de desconto).`);
  if(n&&p){let tot=n*p;parts.push(`Parcelado: ${n}× ${brl(p)} = <b>${brl(tot)}</b> (${tot<d.valor?Math.round((1-tot/d.valor)*100)+"% de desconto":"sem desconto"}).`);
   if(S.bolso)parts.push(p<=S.bolso?`✅ Parcela cabe no seu teto de ${brl(S.bolso)}/mês.`:`⚠️ Parcela <b>acima</b> do seu teto de ${brl(S.bolso)}/mês — risco de acordo quebrado. Renegocie.`);}
  if(av&&n&&p)parts.push(n*p>av?`À vista economiza <b>${brl(n*p-av)}</b> — se não criar nova dívida.`:`Parcelado sai mais barato no total.`);
  out.innerHTML=parts.join("<br>");};
 let ft=document.getElementById("fTexto");if(ft)ft.onsubmit=e=>{e.preventDefault();let fd=new FormData(ft);let d=S.dividas.find(x=>x.id==fd.get("divida"));
  document.getElementById("textoOut").value=d?textoContestacao(d,String(fd.get("nome")).trim()):"Cadastre uma dívida para contestar primeiro.";};
 let cp=document.getElementById("copiar");if(cp)cp.onclick=()=>{let t=document.getElementById("textoOut");t.select();navigator.clipboard&&navigator.clipboard.writeText(t.value);cp.textContent="Copiado ✓";};
 let fa=document.getElementById("fAcordo");if(fa)fa.onsubmit=e=>{e.preventDefault();let fd=new FormData(fa);let d=S.dividas.find(x=>x.id==fd.get("divida"));if(!d)return;
  d.acordo={valorParcela:parseFloat(fd.get("valorParcela"))||0,parcelas:parseInt(fd.get("parcelas"))||1,pagas:parseInt(fd.get("pagas"))||0,dia:parseInt(fd.get("dia"))||10};
  d.status=d.acordo.pagas>=d.acordo.parcelas?"quitada":"acordo";save();render();};
 let fp=document.getElementById("fProto");if(fp)fp.onsubmit=e=>{e.preventDefault();let fd=new FormData(fp);let d=S.dividas.find(x=>x.id==fd.get("divida"));if(!d)return;
  d.protocolos=d.protocolos||[];d.protocolos.push({data:String(fd.get("data")),canal:String(fd.get("canal")),numero:String(fd.get("numero"))});save();render();};
}
render();
