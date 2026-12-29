// Persistência: carrega e grava os dados no Supabase.
import { supabase } from "../lib/supabaseClient.js";
import { uid } from "../shared/format.js";
import { state } from "./state.js";

// Dados de exemplo genéricos, criados só na primeira vez que o app roda com
// o banco vazio. Não devem conter dados pessoais reais.
function seedData() {
  const mes = "2026-08";
  return {
    contas: [
      { id: uid(), descricao: "Aluguel", valor: 1200, dia: 5, pago: false, mes, subcontas: [] },
      { id: uid(), descricao: "Energia", valor: 180, dia: 10, pago: false, mes, subcontas: [] },
      { id: uid(), descricao: "Água", valor: 90, dia: 10, pago: false, mes, subcontas: [] },
      { id: uid(), descricao: "Internet", valor: 120, dia: 15, pago: false, mes, subcontas: [] },
      { id: uid(), descricao: "Cartão de crédito", valor: 650, dia: 20, pago: false, mes, subcontas: [] },
      { id: uid(), descricao: "Streaming", valor: 55, dia: 25, pago: false, mes, subcontas: [] }
    ],
    entradas: [
      { id: uid(), descricao: "Salário", valor: 3500, mes, recebido: false, subentradas: [] },
      { id: uid(), descricao: "Freelance", valor: 800, mes, recebido: false, subentradas: [] }
    ],
    dividas: [
      { id: uid(), descricao: "Financiamento", valor: 1500, pago: false, subdividas: [] },
      { id: uid(), descricao: "Empréstimo pessoal", valor: 600, pago: false, subdividas: [] }
    ]
  };
}

// Colunas explícitas (sem created_at) para que uma linha vinda do banco
// tenha exatamente as mesmas chaves de uma linha criada localmente no
// navegador — o Supabase rejeita upsert em lote se os objetos do array
// não tiverem todos o mesmo conjunto de chaves (erro PGRST102).
const COLUNAS_CONTAS = "id,descricao,valor,dia,pago,mes,parcelaAtual,parcelaTotal,grupoId,subcontas";
const COLUNAS_ENTRADAS = "id,descricao,valor,mes,recebido,parcelaAtual,parcelaTotal,grupoId,subentradas";
const COLUNAS_DIVIDAS = "id,descricao,valor,pago,parcelaAtual,parcelaTotal,grupoId,subdividas";

const MAX_TENTATIVAS = 4;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function buscarTabelas() {
  const [resContas, resEntradas, resDividas] = await Promise.all([
    supabase.from("contas").select(COLUNAS_CONTAS),
    supabase.from("entradas").select(COLUNAS_ENTRADAS),
    supabase.from("dividas").select(COLUNAS_DIVIDAS)
  ]);
  const erro = resContas.error || resEntradas.error || resDividas.error;
  return { resContas, resEntradas, resDividas, erro };
}

export async function carregarDados() {
  // Garante que o cliente terminou de carregar/renovar a sessão antes de
  // consultar — logo após o login as queries podem sair antes do token
  // assentar e o PostgREST responde 401.
  await supabase.auth.getSession();

  // Tenta algumas vezes com backoff: no plano free o projeto "dorme" e a
  // primeira requisição após inatividade é lenta ou expira (cold start).
  let resContas, resEntradas, resDividas, erro;
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {
    ({ resContas, resEntradas, resDividas, erro } = await buscarTabelas());
    if (!erro) break;
    if (tentativa < MAX_TENTATIVAS) {
      console.warn(`Falha ao carregar dados (tentativa ${tentativa}/${MAX_TENTATIVAS}); tentando de novo...`, erro);
      await espera(tentativa * 800);
    }
  }

  if (erro) {
    // Detalhe fica no console (para depurar config/schema); o usuário vê algo genérico.
    console.error("Erro ao carregar dados do Supabase", erro);
    alert("Não foi possível carregar seus dados agora. Verifique a conexão e recarregue a página.");
    return { contas: [], entradas: [], dividas: [] };
  }

  const semDados = resContas.data.length === 0 && resEntradas.data.length === 0 && resDividas.data.length === 0;
  if (semDados) {
    const seed = seedData();
    await Promise.all([
      supabase.from("contas").insert(seed.contas),
      supabase.from("entradas").insert(seed.entradas),
      supabase.from("dividas").insert(seed.dividas)
    ]);
    return seed;
  }

  return { contas: resContas.data, entradas: resEntradas.data, dividas: resDividas.data };
}

export async function saveData() {
  const tarefas = [];
  if (state.data.contas.length) tarefas.push(supabase.from("contas").upsert(state.data.contas));
  if (state.data.entradas.length) tarefas.push(supabase.from("entradas").upsert(state.data.entradas));
  if (state.data.dividas.length) tarefas.push(supabase.from("dividas").upsert(state.data.dividas));
  const resultados = await Promise.all(tarefas);
  resultados.forEach((r) => {
    if (r.error) console.error("Erro ao salvar no Supabase", r.error);
  });
}

export function excluirLinhas(tabela, ids) {
  if (!ids.length) return;
  supabase
    .from(tabela)
    .delete()
    .in("id", ids)
    .then(({ error }) => {
      if (error) console.error(`Erro ao excluir de ${tabela}`, error);
    });
}
