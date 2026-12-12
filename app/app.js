"use strict";
const KEY = "operacao-nome-limpo-v1";
const EXEMPLOS = [
  { credor: "Loja Exemplo S.A. (fictício)", biro: "Serasa", valor: 1240, vencimento: "2023-03-10", reconhece: "Reconheço", status: "Em aberto" },
  { credor: "Fundo Exemplo FIDC (fictício)", biro: "SPC", valor: 3480, vencimento: "2019-06-15", reconhece: "Reconheço", status: "Em aberto" },
  { credor: "Telecom Exemplo (fictício)", biro: "Boa Vista/SCPC", valor: 389.90, vencimento: "2025-01-20", reconhece: "Não reconheço", status: "Contestando" }
];
const STATUS = ["Em aberto", "Contestando", "Negociando", "Acordo em dia", "Quitada", "Baixa confirmada"];
let dividas = carregar();

function carregar() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignora */ }
  return EXEMPLOS.slice();
}
function salvar() { localStorage.setItem(KEY, JSON.stringify(dividas)); }
const brl = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function dataBR(iso) {
  const [a, m, d] = iso.split("-");
  return d + "/" + m + "/" + a;
}
function limite5anos(iso) {
  const d = new Date(iso + "T12:00:00");
  d.setFullYear(d.getFullYear() + 5);
  return d;
}
function maisDe5(iso) { return new Date() > limite5anos(iso); }
function idadeTexto(iso) {
  const venc = new Date(iso + "T12:00:00");
  const anos = (Date.now() - venc.getTime()) / (365.25 * 24 * 3600 * 1000);
  if (anos < 0) return "ainda não venceu";
  if (anos < 1) return Math.max(1, Math.round(anos * 12)) + " mês(es) do vencimento";
  return anos.toFixed(1).replace(".", ",") + " ano(s) do vencimento";
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function render() {
  const lista = document.getElementById("lista");
  const abertas = dividas.filter(d => d.status !== "Quitada" && d.status !== "Baixa confirmada");
  document.getElementById("totalDividas").textContent = brl(abertas.reduce((s, d) => s + (+d.valor || 0), 0));
  document.getElementById("qtdAbertas").textContent = abertas.length;
  document.getElementById("qtd5anos").textContent = abertas.filter(d => maisDe5(d.vencimento)).length;
  document.getElementById("qtdQuitadas").textContent = dividas.length - abertas.length;
  document.getElementById("exemploNota").style.display =
    dividas.some(d => d.credor.includes("(fictício)")) ? "" : "none";

  if (!dividas.length) {
    lista.innerHTML = '<li><div class="meta">Nenhuma dívida no mapa. Consulte Serasa, SPC e Boa Vista nos canais oficiais (gratuito) e adicione o que encontrar.</div></li>';
    return;
  }
  lista.innerHTML = dividas.map((d, i) => {
    const velha = maisDe5(d.vencimento) && d.status !== "Baixa confirmada";
    const ok = d.status === "Quitada" || d.status === "Baixa confirmada";
    const tags = [
      '<span class="tag">' + esc(d.biro) + "</span>",
      '<span class="tag">' + esc(d.status) + "</span>",
      d.reconhece === "Não reconheço" ? '<span class="tag amber">não reconheço — contestar</span>' : "",
      d.reconhece === "Já paguei" ? '<span class="tag amber">já paguei — cobrar baixa</span>' : "",
      velha ? '<span class="tag red">+5 anos — pedir exclusão</span>' : "",
      ok ? '<span class="tag green">resolvida</span>' : ""
    ].join("");
    const limite = limite5anos(d.vencimento);
    const limiteTxt = limite.toLocaleDateString("pt-BR");
    return '<li class="' + (velha ? "velha" : ok ? "ok" : "") + '">' +
      '<div class="topo"><span class="credor">' + esc(d.credor) + '</span><span class="valor">' + brl(+d.valor || 0) + "</span></div>" +
      '<div class="meta">' + tags + "<br>Vencimento: " + dataBR(d.vencimento) + " · " + idadeTexto(d.vencimento) +
      "<br>Limite de 5 anos do registro: " + limiteTxt + (velha ? " (já passou)" : "") + "</div>" +
      '<div class="acoes-item">' +
      '<button type="button" data-avancar="' + i + '">Avançar status</button>' +
      '<button type="button" class="excluir" data-excluir="' + i + '">Excluir</button>' +
      "</div></li>";
  }).join("");
}

document.getElementById("lista").addEventListener("click", e => {
  const av = e.target.closest("[data-avancar]");
  const ex = e.target.closest("[data-excluir]");
  if (av) {
    const d = dividas[+av.dataset.avancar];
    const idx = STATUS.indexOf(d.status);
    d.status = STATUS[Math.min(idx + 1, STATUS.length - 1)];
    salvar(); render();
  }
  if (ex) {
    if (confirm("Excluir esta dívida do mapa?")) {
      dividas.splice(+ex.dataset.excluir, 1);
      salvar(); render();
    }
  }
});

document.getElementById("formDivida").addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  dividas.unshift({
    credor: String(f.get("credor")).trim(),
    biro: String(f.get("biro")),
    valor: parseFloat(f.get("valor")) || 0,
    vencimento: String(f.get("vencimento")),
    reconhece: String(f.get("reconhece")),
    status: String(f.get("status"))
  });
  salvar(); render(); e.target.reset();
});

function simular() {
  const f = new FormData(document.getElementById("formSim"));
  const atual = parseFloat(f.get("atual")) || 0;
  const avista = parseFloat(f.get("avista")) || 0;
  const parcelas = parseInt(f.get("parcelas"), 10) || 0;
  const parcela = parseFloat(f.get("parcela")) || 0;
  const box = document.getElementById("simResultado");
  if (!atual || (!avista && !(parcelas && parcela))) {
    box.innerHTML = "Preencha para comparar pelo <strong>valor total</strong> — não pela parcela.";
    return;
  }
  const partes = [];
  if (avista) partes.push("À vista: <strong>" + brl(avista) + "</strong> (" + Math.round((1 - avista / atual) * 100) + "% de desconto sobre " + brl(atual) + ").");
  if (parcelas && parcela) {
    const total = parcelas * parcela;
    partes.push("Parcelado: " + parcelas + " × " + brl(parcela) + " = <strong>" + brl(total) + "</strong> (" +
      (total < atual ? Math.round((1 - total / atual) * 100) + "% de desconto" : "sem desconto — custa " + brl(total - atual) + " a mais") + ").");
  }
  if (avista && parcelas && parcela) {
    const total = parcelas * parcela;
    partes.push(total > avista
      ? "À vista economiza <strong>" + brl(total - avista) + "</strong> em relação ao parcelado — se couber sem criar nova dívida."
      : "O parcelado sai mais barato no total. Confira se a parcela cabe todos os meses: acordo quebrado pode trazer o apontamento de volta.");
  }
  partes.push('<span style="color:#5a6577;font-size:13px">Só aceite proposta por escrito, em canal oficial, com beneficiário conferido.</span>');
  box.innerHTML = partes.join("<br>");
}
document.getElementById("formSim").addEventListener("input", simular);

document.getElementById("btnExemplo").addEventListener("click", () => {
  if (confirm("Restaurar os exemplos fictícios? Isso substitui o mapa atual.")) {
    dividas = EXEMPLOS.slice(); salvar(); render();
  }
});
document.getElementById("btnLimpar").addEventListener("click", () => {
  if (confirm("Apagar todas as dívidas do mapa?")) {
    dividas = []; salvar(); render();
  }
});

render();
