// Estado da aplicação em memória, compartilhado entre as features.
// É um objeto mutável: mexa em `state.x`, nunca reatribua `state`.

function inicioDoMesAtual() {
  const d = new Date();
  d.setDate(1);
  return d;
}

export const state = {
  // Dados carregados do Supabase.
  data: { contas: [], entradas: [], dividas: [] },

  // Mês em exibição (sempre no dia 1).
  currentDate: inicioDoMesAtual(),

  // Id do item em edição em cada formulário (ou null).
  editingConta: null,
  editingEntrada: null,
  editingDivida: null,

  // Id do item cujo formulário de "adicionar sub-item" está aberto (ou null).
  addingSubToConta: null,
  addingSubToEntrada: null,
  addingSubToDivida: null,

  // Ids com a lista de sub-itens recolhida.
  subcontasOcultas: new Set(),
  subentradasOcultas: new Set(),
  subdividasOcultas: new Set(),

  // Seções ("contas" | "entradas" | "dividas") recolhidas.
  secoesOcultas: new Set(),

  // Filtros de "ocultar já quitados".
  ocultarPagas: false,
  ocultarRecebidos: false,
  ocultarPagasDividas: false,
};
