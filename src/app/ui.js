// Glue de UI que não pertence a uma feature específica: navegação de mês,
// abrir/fechar formulários, filtros e colapso de seções.
import { state } from "./state.js";
import { render } from "./render.js";
import { openContaForm } from "../features/contas/contas.js";
import { openEntradaForm } from "../features/entradas/entradas.js";
import { openDividaForm } from "../features/dividas/dividas.js";

const ABRIR_FORM = {
  formConta: openContaForm,
  formEntrada: openEntradaForm,
  formDivida: openDividaForm,
};

const RESET_EDICAO = {
  formConta: () => {
    state.editingConta = null;
    document.getElementById("contaValor").disabled = false;
  },
  formEntrada: () => {
    state.editingEntrada = null;
    document.getElementById("entradaValor").disabled = false;
  },
  formDivida: () => {
    state.editingDivida = null;
    document.getElementById("dividaValor").disabled = false;
  },
};

function initNavegacaoMes() {
  document.getElementById("prevMonth").addEventListener("click", () => {
    state.currentDate.setMonth(state.currentDate.getMonth() - 1);
    render();
  });
  document.getElementById("nextMonth").addEventListener("click", () => {
    state.currentDate.setMonth(state.currentDate.getMonth() + 1);
    render();
  });
}

function initFormularios() {
  document.querySelectorAll("[data-open]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const form = document.getElementById(btn.dataset.open);
      if (form.classList.contains("hidden")) {
        ABRIR_FORM[form.id]?.(null);
      } else {
        form.classList.add("hidden");
      }
    });
  });
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const form = document.getElementById(btn.dataset.close);
      form.reset();
      form.classList.add("hidden");
      RESET_EDICAO[form.id]?.();
    });
  });
}

function initFiltros() {
  document.addEventListener("click", (e) => {
    if (e.target.hasAttribute("data-toggleocultarpagas")) {
      state.ocultarPagas = !state.ocultarPagas;
      render();
    }
    if (e.target.hasAttribute("data-toggleocultarrecebidos")) {
      state.ocultarRecebidos = !state.ocultarRecebidos;
      render();
    }
    if (e.target.hasAttribute("data-toggleocultarpagasdividas")) {
      state.ocultarPagasDividas = !state.ocultarPagasDividas;
      render();
    }
    if (e.target.dataset.togglesection) {
      const chave = e.target.dataset.togglesection;
      if (state.secoesOcultas.has(chave)) state.secoesOcultas.delete(chave);
      else state.secoesOcultas.add(chave);
      render();
    }
  });
}

export function initUi() {
  initNavegacaoMes();
  initFormularios();
  initFiltros();
}
