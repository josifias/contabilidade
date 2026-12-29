// Feature "Inadimplência" (dívidas): formulário, lista e subdívidas.
// Dívidas não têm mês — aparecem sempre, independentemente do mês em exibição.
import { formatMoney, escapeHtml, uid } from "../../shared/format.js";
import { parseParcelas, parseValor, limitarTexto } from "../../shared/validation.js";
import { state } from "../../app/state.js";
import { saveData, excluirLinhas } from "../../app/store.js";
import { render } from "../../app/render.js";

export function getDividaValor(d) {
  const subs = d.subdividas || [];
  return subs.length ? subs.reduce((s, x) => s + x.valor, 0) : d.valor;
}

export function openDividaForm(item) {
  const form = document.getElementById("formDivida");
  const valorInput = document.getElementById("dividaValor");
  const parcelasInput = document.getElementById("dividaParcelas");
  const submitBtn = form.querySelector('button[type="submit"]');
  form.classList.remove("hidden");
  if (item) {
    const temSubdividas = (item.subdividas || []).length > 0;
    document.getElementById("dividaDesc").value = item.descricao;
    valorInput.value = getDividaValor(item);
    valorInput.disabled = temSubdividas;
    parcelasInput.value = item.parcelaTotal || 1;
    state.editingDivida = item.id;
    submitBtn.textContent = "Atualizar";
  } else {
    form.reset();
    valorInput.disabled = false;
    state.editingDivida = null;
    submitBtn.textContent = "Salvar";
  }
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function addSubdivida(parentDivida, descricao, valor, parcelas) {
  if (!parentDivida.subdividas) parentDivida.subdividas = [];
  const subGrupoId = uid();
  for (let i = 0; i < parcelas; i++) {
    parentDivida.subdividas.push({
      id: uid(),
      descricao,
      valor,
      parcelaAtual: i + 1,
      parcelaTotal: parcelas,
      subGrupoId
    });
  }
}

export function renderDividas() {
  const ul = document.getElementById("listaDividas");
  ul.innerHTML = "";
  const visiveis = state.ocultarPagasDividas ? state.data.dividas.filter((d) => !d.pago) : state.data.dividas;
  if (visiveis.length === 0) {
    ul.innerHTML = `<li class="empty">${state.data.dividas.length === 0 ? "Nenhuma dívida cadastrada" : "Nenhuma dívida pendente"}</li>`;
  } else {
    visiveis.forEach((d) => {
      const subdividas = d.subdividas || [];
      const parcelaInfo = d.parcelaTotal > 1 ? ` (${d.parcelaAtual}/${d.parcelaTotal})` : "";
      const oculta = state.subdividasOcultas.has(d.id);

      let subHtml = "";
      if (subdividas.length && !oculta) {
        subHtml += '<ul class="sub-list">';
        subdividas.forEach((s) => {
          const subParcelaInfo = s.parcelaTotal > 1 ? ` (${s.parcelaAtual}/${s.parcelaTotal})` : "";
          subHtml += `
            <li class="sub-item">
              <span class="item-desc">${escapeHtml(s.descricao)}${escapeHtml(subParcelaInfo)}</span>
              <span class="item-value">${formatMoney(s.valor)}</span>
              <button class="delete-btn" data-delete-subd="${escapeHtml(d.id)}|${escapeHtml(s.id)}">&times;</button>
            </li>`;
        });
        subHtml += "</ul>";
      }
      if (state.addingSubToDivida === d.id) {
        subHtml += `
          <div class="sub-form">
            <input type="text" id="subDividaDesc" placeholder="Descrição" maxlength="120">
            <input type="number" id="subDividaValor" placeholder="Valor da parcela" step="0.01" min="0">
            <input type="number" id="subDividaParcelas" placeholder="Parcelas" min="1" max="360" value="1">
            <button type="button" class="save-sub-btn" data-savesubd="${escapeHtml(d.id)}">Adicionar</button>
            <button type="button" class="cancel-sub-btn" data-cancelsubd="${escapeHtml(d.id)}">Cancelar</button>
          </div>`;
      }

      const li = document.createElement("li");
      li.className = "item-wrapper";
      li.innerHTML = `
        <div class="item${d.pago ? " paid" : ""}">
          <input type="checkbox" ${d.pago ? "checked" : ""} data-toggle-divida="${escapeHtml(d.id)}">
          <div class="item-info">
            <span class="item-desc">${escapeHtml(d.descricao)}${escapeHtml(parcelaInfo)}</span>
          </div>
          <span class="item-value">${formatMoney(getDividaValor(d))}</span>
          ${subdividas.length
            ? `<button class="toggle-sub-btn" data-togglesubd="${escapeHtml(d.id)}" title="${oculta ? "Mostrar subdívidas" : "Ocultar subdívidas"}">${oculta ? "&#9656;" : "&#9662;"}</button>`
            : `<button class="toggle-sub-btn invisible" tabindex="-1">&#9662;</button>`}
          <button class="sub-btn" data-addsubd="${escapeHtml(d.id)}" title="Adicionar subdívida">&#43;</button>
          <button class="edit-btn" data-edit-divida="${escapeHtml(d.id)}">&#9998;</button>
          <button class="delete-btn" data-delete-divida="${escapeHtml(d.id)}">&times;</button>
        </div>
        ${subHtml}
      `;
      ul.appendChild(li);
    });
  }
}

function onSubmitDivida(e) {
  e.preventDefault();
  const descricao = limitarTexto(document.getElementById("dividaDesc").value);
  const valor = parseValor(document.getElementById("dividaValor").value);
  const parcelas = parseParcelas(document.getElementById("dividaParcelas").value);
  if (!descricao || isNaN(valor)) return;

  if (state.editingDivida) {
    const item = state.data.dividas.find((d) => d.id === state.editingDivida);
    if (item) {
      const startNum = item.parcelaAtual || 1;
      const grupoId = item.grupoId || item.id;
      const pagoOriginal = item.pago;
      const subdividasOriginais = item.subdividas || [];
      const novoTotal = Math.max(parcelas, startNum);

      const idsRemovidos = state.data.dividas
        .filter((d) => (d.grupoId || d.id) === grupoId && (d.parcelaAtual || 1) >= startNum)
        .map((d) => d.id);
      state.data.dividas = state.data.dividas.filter((d) => !idsRemovidos.includes(d.id));
      excluirLinhas("dividas", idsRemovidos);

      for (let i = 0; i < novoTotal - startNum + 1; i++) {
        state.data.dividas.push({
          id: uid(),
          descricao,
          valor,
          pago: i === 0 ? pagoOriginal : false,
          parcelaAtual: startNum + i,
          parcelaTotal: novoTotal,
          grupoId,
          subdividas: i === 0 ? subdividasOriginais : []
        });
      }
    }
    state.editingDivida = null;
  } else {
    const grupoId = uid();
    for (let i = 0; i < parcelas; i++) {
      state.data.dividas.push({
        id: uid(),
        descricao,
        valor,
        pago: false,
        parcelaAtual: i + 1,
        parcelaTotal: parcelas,
        grupoId,
        subdividas: []
      });
    }
  }
  saveData();
  e.target.reset();
  e.target.classList.add("hidden");
  render();
}

function onClickDivida(e) {
  if (e.target.dataset.editDivida) {
    const item = state.data.dividas.find((d) => d.id === e.target.dataset.editDivida);
    if (item) openDividaForm(item);
  }
  if (e.target.dataset.deleteDivida) {
    const idRemovido = e.target.dataset.deleteDivida;
    state.data.dividas = state.data.dividas.filter((d) => d.id !== idRemovido);
    excluirLinhas("dividas", [idRemovido]);
    render();
  }
  if (e.target.dataset.togglesubd) {
    const id = e.target.dataset.togglesubd;
    if (state.subdividasOcultas.has(id)) state.subdividasOcultas.delete(id);
    else state.subdividasOcultas.add(id);
    render();
  }
  if (e.target.dataset.addsubd) {
    state.addingSubToDivida = state.addingSubToDivida === e.target.dataset.addsubd ? null : e.target.dataset.addsubd;
    render();
  }
  if (e.target.dataset.cancelsubd) {
    state.addingSubToDivida = null;
    render();
  }
  if (e.target.dataset.savesubd) {
    const dividaId = e.target.dataset.savesubd;
    const descricao = limitarTexto(document.getElementById("subDividaDesc").value);
    const valor = parseValor(document.getElementById("subDividaValor").value);
    const parcelas = parseParcelas(document.getElementById("subDividaParcelas").value);
    if (descricao && !isNaN(valor)) {
      const divida = state.data.dividas.find((d) => d.id === dividaId);
      if (divida) {
        addSubdivida(divida, descricao, valor, parcelas);
        saveData();
      }
    }
    state.addingSubToDivida = null;
    render();
  }
  if (e.target.dataset.deleteSubd) {
    const [dividaId, subId] = e.target.dataset.deleteSubd.split("|");
    const divida = state.data.dividas.find((d) => d.id === dividaId);
    if (divida) {
      divida.subdividas = (divida.subdividas || []).filter((s) => s.id !== subId);
      saveData();
      render();
    }
  }
}

function onChangeDivida(e) {
  if (e.target.dataset.toggleDivida) {
    const divida = state.data.dividas.find((d) => d.id === e.target.dataset.toggleDivida);
    if (divida) {
      divida.pago = e.target.checked;
      saveData();
      render();
    }
  }
}

export function initDividas() {
  document.getElementById("formDivida").addEventListener("submit", onSubmitDivida);
  document.addEventListener("click", onClickDivida);
  document.addEventListener("change", onChangeDivida);
}
