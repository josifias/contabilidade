// Ponto de entrada do app (index.html). Exige login, liga as features
// e carrega os dados do Supabase.
import { exigirLogin, logout } from "./features/auth/session.js";
import { state } from "./app/state.js";
import { carregarDados } from "./app/store.js";
import { render } from "./app/render.js";
import { initUi } from "./app/ui.js";
import { initContas } from "./features/contas/contas.js";
import { initEntradas } from "./features/entradas/entradas.js";
import { initDividas } from "./features/dividas/dividas.js";

// Sem sessão válida, exigirLogin() redireciona para login.html e devolve null.
const sessao = await exigirLogin();
if (sessao) {
  document.getElementById("userbarNome").textContent = sessao.usuario;
  document.getElementById("logoutBtn").addEventListener("click", logout);

  initUi();
  initContas();
  initEntradas();
  initDividas();

  for (const id of ["listaContas", "listaEntradas", "listaDividas"]) {
    document.getElementById(id).innerHTML = '<li class="empty">Carregando...</li>';
  }

  state.data = await carregarDados();
  render();
}
