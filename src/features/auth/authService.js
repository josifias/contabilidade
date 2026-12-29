// Autenticação via Supabase Auth. O login é por "usuário" (sem e-mail): o
// Supabase Auth exige um e-mail, então usamos um sintético <usuario>@<dominio>.
//
// Requisitos no painel do Supabase:
//   - Authentication > Providers > Email: "Confirm email" DESLIGADO
//     (senão o signUp não devolve sessão e o usuário fica preso).
//   - Rodar supabase/schema.sql (tabelas + RLS por auth.uid()).
import { supabase } from "../../lib/supabaseClient.js";
import { AUTH_EMAIL_DOMAIN } from "../../config/env.js";

const USUARIO_MIN = 3;
const USUARIO_MAX = 32;
const SENHA_MIN = 8;
const SENHA_MAX = 128;
const ERRO_CONEXAO = "Não foi possível conectar. Tente novamente em instantes.";
const ERRO_CRED = "Usuário ou senha inválidos.";
const ERRO_CAPTCHA = "Não foi possível confirmar que você não é um robô. Tente de novo.";

export function normalizarUsuario(usuario) {
  return String(usuario ?? "").trim().toLowerCase().slice(0, USUARIO_MAX);
}

// usuario <-> e-mail sintético
export function usuarioParaEmail(usuario) {
  return `${normalizarUsuario(usuario)}@${AUTH_EMAIL_DOMAIN}`;
}

export function emailParaUsuario(email) {
  return String(email ?? "").split("@")[0];
}

function validarCredenciais(usuario, senha) {
  if (usuario.length < USUARIO_MIN) throw new Error(`O usuário precisa ter ao menos ${USUARIO_MIN} caracteres.`);
  if (!/^[a-z0-9._-]+$/.test(usuario)) throw new Error("O usuário só pode ter letras, números, ponto, hífen e sublinhado.");
  if (senha.length < SENHA_MIN) throw new Error(`A senha precisa ter ao menos ${SENHA_MIN} caracteres.`);
  if (senha.length > SENHA_MAX) throw new Error(`A senha pode ter no máximo ${SENHA_MAX} caracteres.`);
}

export async function registrarUsuario(usuarioRaw, senhaRaw, captchaToken) {
  const usuario = normalizarUsuario(usuarioRaw);
  const senha = String(senhaRaw ?? "");
  validarCredenciais(usuario, senha);

  const { data, error } = await supabase.auth.signUp({
    email: usuarioParaEmail(usuario),
    password: senha,
    options: { captchaToken }
  });

  if (error) {
    if (/captcha/i.test(error.message)) throw new Error(ERRO_CAPTCHA);
    if (/already registered|already exists|User already/i.test(error.message)) {
      throw new Error("Esse usuário já existe. Faça login.");
    }
    if (/password/i.test(error.message)) throw new Error("Senha muito fraca. Use ao menos 8 caracteres.");
    console.error("Erro no signUp do Supabase", error);
    throw new Error(ERRO_CONEXAO);
  }

  // Com "Confirm email" desligado, o signUp já devolve sessão. Se não devolveu,
  // a confirmação por e-mail ainda está ligada no painel.
  if (!data.session) {
    throw new Error('Cadastro criado, mas o Supabase está exigindo confirmação por e-mail. Desligue "Confirm email" em Authentication > Providers > Email.');
  }

  return { id: data.user.id, usuario };
}

export async function login(usuarioRaw, senhaRaw, captchaToken) {
  const usuario = normalizarUsuario(usuarioRaw);
  const senha = String(senhaRaw ?? "").slice(0, SENHA_MAX);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: usuarioParaEmail(usuario),
    password: senha,
    options: { captchaToken }
  });

  if (error) {
    if (/captcha/i.test(error.message)) throw new Error(ERRO_CAPTCHA);
    if (/invalid login credentials/i.test(error.message)) throw new Error(ERRO_CRED);
    if (/email not confirmed/i.test(error.message)) {
      throw new Error('Conta não confirmada. Desligue "Confirm email" no painel do Supabase.');
    }
    console.error("Erro no signIn do Supabase", error);
    throw new Error(ERRO_CONEXAO);
  }

  return { id: data.user.id, usuario };
}
