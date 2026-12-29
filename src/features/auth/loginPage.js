// Tela inicial: alterna entre "Entrar" e "Criar conta" e fala com o authService.
import { getSessao } from "./session.js";
import { login, registrarUsuario } from "./authService.js";
import { captchaAtivo, garantirCaptcha, aguardarTokenDoCaptcha, reiniciarCaptcha } from "./captcha.js";

// Se já existe sessão válida, vai direto para o app.
getSessao().then((sessao) => {
  if (sessao) window.location.replace("index.html");
});

const formLogin = document.getElementById("formLogin");
const formCadastro = document.getElementById("formCadastro");
const msg = document.getElementById("loginMsg");

function mostrarMsg(texto, tipo) {
  msg.textContent = texto;
  msg.className = `login-msg ${tipo}`;
}

function limparMsg() {
  msg.className = "login-msg hidden";
}

document.querySelectorAll(".login-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".login-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const alvo = tab.dataset.tab;
    formLogin.classList.toggle("hidden", alvo !== "login");
    formCadastro.classList.toggle("hidden", alvo !== "cadastro");
    limparMsg();
    iniciarCaptchaDaAba(alvo);
  });
});

// Cria o widget da aba visível (widgets em elementos ocultos não renderizam direito).
function iniciarCaptchaDaAba(alvo) {
  if (alvo === "cadastro") garantirCaptcha("cadastro", document.getElementById("captchaCadastro"));
  else garantirCaptcha("login", document.getElementById("captchaLogin"));
}
iniciarCaptchaDaAba("login");

function comBotao(form, nome, fn) {
  return async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    const textoOriginal = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Aguarde...";
    limparMsg();
    try {
      const token = captchaAtivo ? await aguardarTokenDoCaptcha(nome) : undefined;
      if (captchaAtivo && !token) {
        throw new Error("Não foi possível concluir a verificação de segurança. Aguarde o \"Sucesso!\" do Cloudflare, ou recarregue a página e tente de novo.");
      }
      await fn(token);
      window.location.href = "index.html";
    } catch (err) {
      reiniciarCaptcha(nome);
      mostrarMsg(err.message || "Algo deu errado. Tente novamente.", "erro");
      btn.disabled = false;
      btn.textContent = textoOriginal;
    }
  };
}

formLogin.addEventListener("submit", comBotao(formLogin, "login", async (token) => {
  const usuario = document.getElementById("loginUsuario").value;
  const senha = document.getElementById("loginSenha").value;
  await login(usuario, senha, token);
}));

formCadastro.addEventListener("submit", comBotao(formCadastro, "cadastro", async (token) => {
  const usuario = document.getElementById("cadUsuario").value;
  const senha = document.getElementById("cadSenha").value;
  const senha2 = document.getElementById("cadSenha2").value;
  if (senha !== senha2) throw new Error("As senhas não conferem.");
  await registrarUsuario(usuario, senha, token);
}));
