// Feature "Entradas": formulário, lista, subentradas e parcelamento.
import { formatMoney, escapeHtml, uid } from "../../shared/format.js";
import { monthKeyOffset, parseMonthKey } from "../../shared/date.js";
import { parseParcelas, parseValor, limitarTexto } from "../../shared/validation.js";
import { state } from "../../app/state.js";
import { saveData, excluirLinhas } from "../../app/store.js";
import { render } from "../../app/render.js";

export function getEntradaValor(e) {
  const subs = e.subentradas || [];
  return subs.length ? subs.reduce((s, x) => s + x.valor, 0) : e.valor;
}

export function openEntradaForm(item) {
  const form = document.getElementById("formEntrada");
  const valorInput = document.getElementById("entradaValor");
  const parcelasInput = document.getElementById("entradaParcelas");
  const submitBtn = form.querySelector('button[type="submit"]');
  form.classList.remove("hidden");
  if (item) {
    const temSubentradas = (item.subentradas || []).length > 0;
    document.getElementById("entradaDesc").value = item.descricao;
    valorInput.value = getEntradaValor(item);
    valorInput.disabled = temSubentradas;
    parcelasInput.value = item.parcelaTotal || 1;
    state.editingEntrada = item.id;
    submitBtn.textContent = "Atualizar";
  } else {
    form.reset();
    valorInput.disabled = false;
    state.editingEntrada = null;
    submitBtn.textContent = "Salvar";
  }
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function addSubentrada(parentEntrada, descricao, valor, parcelas) {
  const grupoId = parentEntrada.grupoId || parentEntrada.id;
  const startNum = parentEntrada.parcelaAtual || 1;
  const baseDate = parseMonthKey(parentEntrada.mes);
  const subGrupoId = uid();

  for (let i = 0; i < parcelas; i++) {
    const alvoParcela = startNum + i;
    let alvoEntrada = state.data.entradas.find(
      (en) => (en.grupoId || en.id) === grupoId && (en.parcelaAtual || 1) === alvoParcela
    );
    if (!alvoEntrada) {
      alvoEntrada = {
        id: uid(),
        descricao: parentEntrada.descricao,
        valor: 0,
        mes: monthKeyOffset(baseDate, i),
        recebido: false,
        parcelaAtual: alvoParcela,
        parcelaTotal: Math.max(parentEntrada.parcelaTotal || 1, alvoParcela),
        grupoId,
        subentradas: []
      };
      state.data.entradas.push(alvoEntrada);
    }
    if (!alvoEntrada.subentradas) alvoEntrada.subentradas = [];
    alvoEntrada.subentradas.push({
      id: uid(),
      descricao,
      valor,
      parcelaAtual: i + 1,
      parcelaTotal: parcelas,
      subGrupoId
    });
  }
}

export function renderEntradas(list) {
  const ul = document.getElementById("listaEntradas");
  ul.innerHTML = "";
  const visiveis = state.ocultarRecebidos ? list.filter((e) => !e.recebido) : list;
  if (visiveis.length === 0) {
    ul.innerHTML = `<li class="empty">${list.length === 0 ? "Nenhuma entrada neste mês" : "Nenhuma entrada pendente"}</li>`;
    return;
  }
  visiveis.forEach((e) => {
    const subentradas = e.subentradas || [];
    const parcelaInfo = e.parcelaTotal > 1 ? ` (${e.parcelaAtual}/${e.parcelaTotal})` : "";
    const oculta = state.subentradasOcultas.has(e.id);

    let subHtml = "";
    if (subentradas.length && !oculta) {
      subHtml += '<ul class="sub-list">';
      subentradas.forEach((s) => {
        const subParcelaInfo = s.parcelaTotal > 1 ? ` (${s.parcelaAtual}/${s.parcelaTotal})` : "";
        subHtml += `
          <li class="sub-item">
            <span class="item-desc">${escapeHtml(s.descricao)}${escapeHtml(subParcelaInfo)}</span>
            <span class="item-value">${formatMoney(s.valor)}</span>
            <button class="delete-btn" data-delete-sube="${escapeHtml(e.id)}|${escapeHtml(s.id)}">&times;</button>
          </li>`;
      });
      subHtml += "</ul>";
    }
    if (state.addingSubToEntrada === e.id) {
      subHtml += `
        <div class="sub-form-wrap">
          <div class="sub-form">
            <input type="text" id="subEntradaDesc" placeholder="Descrição da subentrada" maxlength="120">
            <input type="number" id="subEntradaValor" placeholder="Valor da parcela" step="0.01" min="0">
            <input type="number" id="subEntradaParcelas" placeholder="Parcelas" min="1" max="360" value="1">
            <button type="button" class="save-sub-btn" data-savesube="${escapeHtml(e.id)}">Adicionar</button>
            <button type="button" class="cancel-sub-btn" data-cancelsube="${escapeHtml(e.id)}">Cancelar</button>
          </div>
          <small class="hint">Se parcelar, cria automaticamente esta entrada nos próximos meses, se ainda não existir.</small>
        </div>`;
    }

    const li = document.createElement("li");
    li.className = "item-wrapper";
    li.innerHTML = `
      <div class="item${e.recebido ? " paid" : ""}">
        <input type="checkbox" ${e.recebido ? "checked" : ""} data-toggle-entrada="${escapeHtml(e.id)}">
        <div class="item-info">
          <span class="item-desc">${escapeHtml(e.descricao)}${escapeHtml(parcelaInfo)}</span>
        </div>
        <span class="item-value">${formatMoney(getEntradaValor(e))}</span>
        ${subentradas.length
          ? `<button class="toggle-sub-btn" data-togglesube="${escapeHtml(e.id)}" title="${oculta ? "Mostrar subentradas" : "Ocultar subentradas"}">${oculta ? "&#9656;" : "&#9662;"}</button>`
          : `<button class="toggle-sub-btn invisible" tabindex="-1">&#9662;</button>`}
        <button class="sub-btn" data-addsube="${escapeHtml(e.id)}" title="Adicionar subentrada">&#43;</button>
        <button class="edit-btn" data-edit-entrada="${escapeHtml(e.id)}">&#9998;</button>
        <button class="delete-btn" data-delete-entrada="${escapeHtml(e.id)}">&times;</button>
      </div>
      ${subHtml}
    `;
    ul.appendChild(li);
  });
}

function onSubmitEntrada(e) {
  e.preventDefault();
  const descricao = limitarTexto(document.getElementById("entradaDesc").value);
  const valor = parseValor(document.getElementById("entradaValor").value);
  const parcelas = parseParcelas(document.getElementById("entradaParcelas").value);
  if (!descricao || isNaN(valor)) return;

  if (state.editingEntrada) {
    const item = state.data.entradas.find((en) => en.id === state.editingEntrada);
    if (item) {
      const startNum = item.parcelaAtual || 1;
      const grupoId = item.grupoId || item.id;
      const recebidoOriginal = item.recebido;
      const subentradasOriginais = item.subentradas || [];
      const baseDate = parseMonthKey(item.mes);
      const novoTotal = Math.max(parcelas, startNum);

      const idsRemovidos = state.data.entradas
        .filter((en) => (en.grupoId || en.id) === grupoId && (en.parcelaAtual || 1) >= startNum)
        .map((en) => en.id);
      state.data.entradas = state.data.entradas.filter((en) => !idsRemovidos.includes(en.id));
      excluirLinhas("entradas", idsRemovidos);

      for (let i = 0; i < novoTotal - startNum + 1; i++) {
        state.data.entradas.push({
          id: uid(),
          descricao,
          valor,
          recebido: i === 0 ? recebidoOriginal : false,
          mes: monthKeyOffset(baseDate, i),
          parcelaAtual: startNum + i,
          parcelaTotal: novoTotal,
          grupoId,
          subentradas: i === 0 ? subentradasOriginais : []
        });
      }
    }
    state.editingEntrada = null;
  } else {
    const grupoId = uid();
    for (let i = 0; i < parcelas; i++) {
      state.data.entradas.push({
        id: uid(),
        descricao,
        valor,
        mes: monthKeyOffset(state.currentDate, i),
        recebido: false,
        parcelaAtual: i + 1,
        parcelaTotal: parcelas,
        grupoId,
        subentradas: []
      });
    }
  }
  saveData();
  e.target.reset();
  e.target.classList.add("hidden");
  render();
}

function onClickEntrada(e) {
  if (e.target.dataset.editEntrada) {
    const item = state.data.entradas.find((en) => en.id === e.target.dataset.editEntrada);
    if (item) openEntradaForm(item);
  }
  if (e.target.dataset.deleteEntrada) {
    const idRemovido = e.target.dataset.deleteEntrada;
    state.data.entradas = state.data.entradas.filter((en) => en.id !== idRemovido);
    excluirLinhas("entradas", [idRemovido]);
    render();
  }
  if (e.target.dataset.togglesube) {
    const id = e.target.dataset.togglesube;
    if (state.subentradasOcultas.has(id)) state.subentradasOcultas.delete(id);
    else state.subentradasOcultas.add(id);
    render();
  }
  if (e.target.dataset.addsube) {
    state.addingSubToEntrada = state.addingSubToEntrada === e.target.dataset.addsube ? null : e.target.dataset.addsube;
    render();
  }
  if (e.target.dataset.cancelsube) {
    state.addingSubToEntrada = null;
    render();
  }
  if (e.target.dataset.savesube) {
    const entradaId = e.target.dataset.savesube;
    const descricao = limitarTexto(document.getElementById("subEntradaDesc").value);
    const valor = parseValor(document.getElementById("subEntradaValor").value);
    const parcelas = parseParcelas(document.getElementById("subEntradaParcelas").value);
    if (descricao && !isNaN(valor)) {
      const entrada = state.data.entradas.find((en) => en.id === entradaId);
      if (entrada) {
        addSubentrada(entrada, descricao, valor, parcelas);
        saveData();
      }
    }
    state.addingSubToEntrada = null;
    render();
  }
  if (e.target.dataset.deleteSube) {
    const [entradaId, subId] = e.target.dataset.deleteSube.split("|");
    const entrada = state.data.entradas.find((en) => en.id === entradaId);
    if (entrada) {
      entrada.subentradas = (entrada.subentradas || []).filter((s) => s.id !== subId);
      saveData();
      render();
    }
  }
}

function onChangeEntrada(e) {
  if (e.target.dataset.toggleEntrada) {
    const entrada = state.data.entradas.find((en) => en.id === e.target.dataset.toggleEntrada);
    if (entrada) {
      entrada.recebido = e.target.checked;
      saveData();
      render();
    }
  }
}

export function initEntradas() {
  document.getElementById("formEntrada").addEventListener("submit", onSubmitEntrada);
  document.addEventListener("click", onClickEntrada);
  document.addEventListener("change", onChangeEntrada);
}
