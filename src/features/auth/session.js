// Sessão do usuário logado — agora delegada ao Supabase Auth.
// O token fica em localStorage sob a chave "sb-<ref>-auth-token" e é o
// próprio cliente Supabase quem gerencia (refresh, expiração, etc.).
import { supabase } from "../../lib/supabaseClient.js";
import { SUPABASE_PROJECT_REF } from "../../config/env.js";
import { emailParaUsuario } from "./authService.js";

export const AUTH_STORAGE_KEY = `sb-${SUPABASE_PROJECT_REF}-auth-token`;

// { id, usuario } da sessão atual, ou null. É assíncrono (o Supabase carrega
// e valida o token de forma assíncrona).
export async function getSessao() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) return null;
  const user = data.session.user;
  return { id: user.id, usuario: emailParaUsuario(user.email) };
}

export async function logout() {
  // scope "local" só limpa a sessão do navegador, sem chamar o endpoint
  // /auth/v1/logout do servidor (que pode responder 400/403 quando o token
  // já expirou e, dependendo da versão do supabase-js, chega a lançar erro,
  // deixando o usuário preso na página).
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch (e) {
    console.warn("signOut falhou; limpando a sessão manualmente", e);
  }
  // Garante que o token some mesmo se o passo acima falhar.
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    /* localStorage indisponível — o redirect abaixo resolve mesmo assim */
  }
  // replace() para o app não ficar no histórico (voltar não reabre logado).
  window.location.replace("login.html");
}

// Garante que existe usuário logado; se não, volta para a tela de login.
export async function exigirLogin() {
  const sessao = await getSessao();
  if (!sessao) {
    window.location.replace("login.html");
    return null;
  }
  return sessao;
}

// Checagem síncrona e barata (só olha se existe token no localStorage) para
// evitar piscar a tela do app antes do redirect. Não valida o token — quem
// valida é exigirLogin().
export function pareceLogado() {
  try {
    return Boolean(localStorage.getItem(AUTH_STORAGE_KEY));
  } catch {
    return false;
  }
}
