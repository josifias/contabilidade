// Feature "Contas a pagar": formulário, lista, subcontas e parcelamento.
import { formatMoney, escapeHtml, uid } from "../../shared/format.js";
import { monthKeyOffset, parseMonthKey } from "../../shared/date.js";
import { parseParcelas, parseValor, parseDia, limitarTexto } from "../../shared/validation.js";
import { state } from "../../app/state.js";
import { saveData, excluirLinhas } from "../../app/store.js";
import { render } from "../../app/render.js";

export function getContaValor(c) {
  const subs = c.subcontas || [];
  return subs.length ? subs.reduce((s, x) => s + x.valor, 0) : c.valor;
}

export function openContaForm(item) {
  const form = document.getElementById("formConta");
  const parcelasInput = document.getElementById("contaParcelas");
  const valorInput = document.getElementById("contaValor");
  const submitBtn = form.querySelector('button[type="submit"]');
  form.classList.remove("hidden");
  if (item) {
    const temSubcontas = (item.subcontas || []).length > 0;
    document.getElementById("contaDesc").value = item.descricao;
    valorInput.value = getContaValor(item);
    valorInput.disabled = temSubcontas;
    document.getElementById("contaDia").value = item.dia;
    parcelasInput.value = item.parcelaTotal || 1;
    state.editingConta = item.id;
    submitBtn.textContent = "Atualizar";
  } else {
    form.reset();
    valorInput.disabled = false;
    state.editingConta = null;
    submitBtn.textContent = "Salvar";
  }
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function addSubconta(parentConta, descricao, valor, parcelas) {
  const grupoId = parentConta.grupoId || parentConta.id;
  const startNum = parentConta.parcelaAtual || 1;
  const baseDate = parseMonthKey(parentConta.mes);
  const subGrupoId = uid();

  for (let i = 0; i < parcelas; i++) {
    const alvoParcela = startNum + i;
    let alvoConta = state.data.contas.find(
      (c) => (c.grupoId || c.id) === grupoId && (c.parcelaAtual || 1) === alvoParcela
    );
    if (!alvoConta) {
      alvoConta = {
        id: uid(),
        descricao: parentConta.descricao,
        valor: 0,
        dia: parentConta.dia,
        pago: false,
        mes: monthKeyOffset(baseDate, i),
        parcelaAtual: alvoParcela,
        parcelaTotal: Math.max(parentConta.parcelaTotal || 1, alvoParcela),
        grupoId,
        subcontas: []
      };
      state.data.contas.push(alvoConta);
    }
    if (!alvoConta.subcontas) alvoConta.subcontas = [];
    alvoConta.subcontas.push({
      id: uid(),
      descricao,
      valor,
      parcelaAtual: i + 1,
      parcelaTotal: parcelas,
      subGrupoId
    });
  }
}

export function renderContas(list) {
  const ul = document.getElementById("listaContas");
  ul.innerHTML = "";
  const visiveis = state.ocultarPagas ? list.filter((c) => !c.pago) : list;
  if (visiveis.length === 0) {
    ul.innerHTML = `<li class="empty">${list.length === 0 ? "Nenhuma conta neste mês" : "Nenhuma conta pendente"}</li>`;
    return;
  }
  visiveis.forEach((c) => {
    const subcontas = c.subcontas || [];
    const parcelaInfo = c.parcelaTotal > 1 ? ` (${c.parcelaAtual}/${c.parcelaTotal})` : "";

    const oculta = state.subcontasOcultas.has(c.id);

    let subHtml = "";
    if (subcontas.length && !oculta) {
      subHtml += '<ul class="sub-list">';
      subcontas.forEach((s) => {
        const subParcelaInfo = s.parcelaTotal > 1 ? ` (${s.parcelaAtual}/${s.parcelaTotal})` : "";
        subHtml += `
          <li class="sub-item">
            <span class="item-desc">${escapeHtml(s.descricao)}${escapeHtml(subParcelaInfo)}</span>
            <span class="item-value">${formatMoney(s.valor)}</span>
            <button class="delete-btn" data-delete-sub="${escapeHtml(c.id)}|${escapeHtml(s.id)}">&times;</button>
          </li>`;
      });
      subHtml += "</ul>";
    }
    if (state.addingSubToConta === c.id) {
      subHtml += `
        <div class="sub-form-wrap">
          <div class="sub-form">
            <input type="text" id="subDesc" placeholder="Descrição da subconta" maxlength="120">
            <input type="number" id="subValor" placeholder="Valor da parcela" step="0.01" min="0">
            <input type="number" id="subParcelas" placeholder="Parcelas" min="1" max="360" value="1">
            <button type="button" class="save-sub-btn" data-savesub="${escapeHtml(c.id)}">Adicionar</button>
            <button type="button" class="cancel-sub-btn" data-cancelsub="${escapeHtml(c.id)}">Cancelar</button>
          </div>
          <small class="hint">Se parcelar, cria automaticamente esta conta nos próximos meses, se ainda não existir.</small>
        </div>`;
    }

    const li = document.createElement("li");
    li.className = "item-wrapper";
    li.innerHTML = `
      <div class="item${c.pago ? " paid" : ""}">
        <input type="checkbox" ${c.pago ? "checked" : ""} data-toggle="${escapeHtml(c.id)}">
        <div class="item-info">
          <span class="item-desc">${escapeHtml(c.descricao)}${escapeHtml(parcelaInfo)}</span>
          <span class="item-day">Dia ${Number(c.dia) || ""}</span>
        </div>
        <span class="item-value">${formatMoney(getContaValor(c))}</span>
        ${subcontas.length
          ? `<button class="toggle-sub-btn" data-togglesub="${escapeHtml(c.id)}" title="${oculta ? "Mostrar subcontas" : "Ocultar subcontas"}">${oculta ? "&#9656;" : "&#9662;"}</button>`
          : `<button class="toggle-sub-btn invisible" tabindex="-1">&#9662;</button>`}
        <button class="sub-btn" data-addsub="${escapeHtml(c.id)}" title="Adicionar subconta">&#43;</button>
        <button class="edit-btn" data-edit-conta="${escapeHtml(c.id)}">&#9998;</button>
        <button class="delete-btn" data-delete-conta="${escapeHtml(c.id)}">&times;</button>
      </div>
      ${subHtml}
    `;
    ul.appendChild(li);
  });
}

function onSubmitConta(e) {
  e.preventDefault();
  const descricao = limitarTexto(document.getElementById("contaDesc").value);
  const valor = parseValor(document.getElementById("contaValor").value);
  const dia = parseDia(document.getElementById("contaDia").value);
  const parcelas = parseParcelas(document.getElementById("contaParcelas").value);
  if (!descricao || isNaN(valor) || isNaN(dia)) return;

  if (state.editingConta) {
    const item = state.data.contas.find((c) => c.id === state.editingConta);
    if (item) {
      const startNum = item.parcelaAtual || 1;
      const grupoId = item.grupoId || item.id;
      const pagoOriginal = item.pago;
      const subcontasOriginais = item.subcontas || [];
      const baseDate = parseMonthKey(item.mes);
      const novoTotal = Math.max(parcelas, startNum);

      // remove esta parcela e as futuras do mesmo grupo, mantendo as anteriores intactas
      const idsRemovidos = state.data.contas
        .filter((c) => (c.grupoId || c.id) === grupoId && (c.parcelaAtual || 1) >= startNum)
        .map((c) => c.id);
      state.data.contas = state.data.contas.filter((c) => !idsRemovidos.includes(c.id));
      excluirLinhas("contas", idsRemovidos);

      for (let i = 0; i < novoTotal - startNum + 1; i++) {
        state.data.contas.push({
          id: uid(),
          descricao,
          valor,
          dia,
          pago: i === 0 ? pagoOriginal : false,
          mes: monthKeyOffset(baseDate, i),
          parcelaAtual: startNum + i,
          parcelaTotal: novoTotal,
          grupoId,
          subcontas: i === 0 ? subcontasOriginais : []
        });
      }
    }
    state.editingConta = null;
  } else {
    const grupoId = uid();
    for (let i = 0; i < parcelas; i++) {
      state.data.contas.push({
        id: uid(),
        descricao,
        valor,
        dia,
        pago: false,
        mes: monthKeyOffset(state.currentDate, i),
        parcelaAtual: i + 1,
        parcelaTotal: parcelas,
        grupoId,
        subcontas: []
      });
    }
  }
  saveData();
  e.target.reset();
  e.target.classList.add("hidden");
  render();
}

function onClickConta(e) {
  if (e.target.dataset.editConta) {
    const item = state.data.contas.find((c) => c.id === e.target.dataset.editConta);
    if (item) openContaForm(item);
  }
  if (e.target.dataset.deleteConta) {
    const idRemovido = e.target.dataset.deleteConta;
    state.data.contas = state.data.contas.filter((c) => c.id !== idRemovido);
    excluirLinhas("contas", [idRemovido]);
    render();
  }
  if (e.target.dataset.togglesub) {
    const id = e.target.dataset.togglesub;
    if (state.subcontasOcultas.has(id)) state.subcontasOcultas.delete(id);
    else state.subcontasOcultas.add(id);
    render();
  }
  if (e.target.dataset.addsub) {
    state.addingSubToConta = state.addingSubToConta === e.target.dataset.addsub ? null : e.target.dataset.addsub;
    render();
  }
  if (e.target.dataset.cancelsub) {
    state.addingSubToConta = null;
    render();
  }
  if (e.target.dataset.savesub) {
    const contaId = e.target.dataset.savesub;
    const descricao = limitarTexto(document.getElementById("subDesc").value);
    const valor = parseValor(document.getElementById("subValor").value);
    const parcelas = parseParcelas(document.getElementById("subParcelas").value);
    if (descricao && !isNaN(valor)) {
      const conta = state.data.contas.find((c) => c.id === contaId);
      if (conta) {
        addSubconta(conta, descricao, valor, parcelas);
        saveData();
      }
    }
    state.addingSubToConta = null;
    render();
  }
  if (e.target.dataset.deleteSub) {
    const [contaId, subId] = e.target.dataset.deleteSub.split("|");
    const conta = state.data.contas.find((c) => c.id === contaId);
    if (conta) {
      conta.subcontas = (conta.subcontas || []).filter((s) => s.id !== subId);
      saveData();
      render();
    }
  }
}

function onChangeConta(e) {
  if (e.target.dataset.toggle) {
    const conta = state.data.contas.find((c) => c.id === e.target.dataset.toggle);
    if (conta) {
      conta.pago = e.target.checked;
      saveData();
      render();
    }
  }
}

export function initContas() {
  document.getElementById("formConta").addEventListener("submit", onSubmitConta);
  document.addEventListener("click", onClickConta);
  document.addEventListener("change", onChangeConta);
}
