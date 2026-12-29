// Orquestra o redesenho da tela: monta cada seção, os totais e o estado
// visual de filtros/colapso. As features chamam `render()` após mexer nos dados.
import { MESES, monthKey } from "../shared/date.js";
import { formatMoney } from "../shared/format.js";
import { state } from "./state.js";
import { renderContas, getContaValor } from "../features/contas/contas.js";
import { renderEntradas, getEntradaValor } from "../features/entradas/entradas.js";
import { renderDividas, getDividaValor } from "../features/dividas/dividas.js";

export function render() {
  document.getElementById("monthLabel").textContent =
    `${MESES[state.currentDate.getMonth()]} ${state.currentDate.getFullYear()}`;

  const key = monthKey(state.currentDate);

  const contasDoMes = state.data.contas
    .filter((c) => c.mes === key)
    .sort((a, b) => a.dia - b.dia);
  const entradasDoMes = state.data.entradas.filter((e) => e.mes === key);

  renderContas(contasDoMes);
  renderEntradas(entradasDoMes);
  renderDividas();

  const totalContas = contasDoMes.reduce((s, c) => s + (c.pago ? 0 : getContaValor(c)), 0);
  const totalEntradas = entradasDoMes.reduce((s, e) => s + (e.recebido ? 0 : getEntradaValor(e)), 0);
  const totalDividas = state.data.dividas.reduce((s, d) => s + (d.pago ? 0 : getDividaValor(d)), 0);
  const saldo = totalEntradas - totalContas;

  document.getElementById("totalContas").textContent = formatMoney(totalContas);
  document.getElementById("contasHeaderTotal").textContent = formatMoney(totalContas);
  document.getElementById("totalEntradas").textContent = formatMoney(totalEntradas);
  document.getElementById("entradasHeaderTotal").textContent = formatMoney(totalEntradas);
  document.getElementById("totalDividasResumo").textContent = formatMoney(totalDividas);
  document.getElementById("dividasHeaderTotal").textContent = formatMoney(totalDividas);
  const saldoEl = document.getElementById("saldo");
  saldoEl.textContent = formatMoney(saldo);
  const balanceCard = document.getElementById("balanceCard");
  balanceCard.classList.remove("positive", "negative");
  balanceCard.classList.add(saldo >= 0 ? "positive" : "negative");

  const filterBtn = document.querySelector("[data-toggleocultarpagas]");
  if (filterBtn) {
    filterBtn.classList.toggle("active", state.ocultarPagas);
    filterBtn.textContent = state.ocultarPagas ? "Mostrar pagas" : "Ocultar pagas";
  }

  const filterBtnEntrada = document.querySelector("[data-toggleocultarrecebidos]");
  if (filterBtnEntrada) {
    filterBtnEntrada.classList.toggle("active", state.ocultarRecebidos);
    filterBtnEntrada.textContent = state.ocultarRecebidos ? "Mostrar recebidos" : "Ocultar recebidos";
  }

  const filterBtnDivida = document.querySelector("[data-toggleocultarpagasdividas]");
  if (filterBtnDivida) {
    filterBtnDivida.classList.toggle("active", state.ocultarPagasDividas);
    filterBtnDivida.textContent = state.ocultarPagasDividas ? "Mostrar pagas" : "Ocultar pagas";
  }

  aplicarColapso("listaContas", "contas");
  aplicarColapso("listaEntradas", "entradas");
  aplicarColapso("listaDividas", "dividas");
}

function aplicarColapso(listId, chave) {
  const oculta = state.secoesOcultas.has(chave);
  document.getElementById(listId).classList.toggle("hidden", oculta);
  const btn = document.querySelector(`[data-togglesection="${chave}"]`);
  if (btn) {
    btn.innerHTML = oculta ? "&#9656;" : "&#9662;";
    btn.title = oculta ? "Mostrar lista" : "Ocultar lista";
  }
}
