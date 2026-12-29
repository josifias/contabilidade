// CAPTCHA (Cloudflare Turnstile): um widget por formulário, criado sob demanda.
// Sem Site Key configurada, o recurso fica desligado e o app funciona normalmente.
import { TURNSTILE_SITE_KEY } from "../../config/env.js";

const widgets = new Map();
const tokens = new Map();

export const captchaAtivo = Boolean(TURNSTILE_SITE_KEY);

function esperarTurnstile() {
  return new Promise((resolve) => {
    const inicio = Date.now();
    (function tentar() {
      if (window.turnstile) return resolve(window.turnstile);
      if (Date.now() - inicio > 15000) return resolve(null);
      setTimeout(tentar, 100);
    })();
  });
}

// Cria o widget dentro do elemento (uma vez só por nome).
export async function garantirCaptcha(nome, elemento) {
  if (!captchaAtivo || widgets.has(nome)) return;
  const turnstile = await esperarTurnstile();
  if (!turnstile || widgets.has(nome)) return;
  const id = turnstile.render(elemento, {
    sitekey: TURNSTILE_SITE_KEY,
    callback: (token) => tokens.set(nome, token),
    "expired-callback": () => tokens.delete(nome),
    "error-callback": () => tokens.delete(nome)
  });
  widgets.set(nome, id);
}

// Token atual do widget (ou undefined se ainda não foi resolvido).
export function tokenDoCaptcha(nome) {
  return tokens.get(nome);
}

// Espera o widget entregar o token (ele leva alguns segundos para verificar,
// principalmente logo após abrir a página ou depois de uma tentativa).
export async function aguardarTokenDoCaptcha(nome, limiteMs = 10000) {
  const inicio = Date.now();
  while (Date.now() - inicio < limiteMs) {
    const token = tokens.get(nome);
    if (token) return token;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return undefined;
}

// Cada token só vale uma vez: depois de cada tentativa, pede um novo.
export function reiniciarCaptcha(nome) {
  tokens.delete(nome);
  if (window.turnstile && widgets.has(nome)) window.turnstile.reset(widgets.get(nome));
}
