# Controle de Contas

App pessoal para organizar **contas a pagar**, **entradas** e **dívidas** por mês,
com parcelamento e sub-itens. HTML/CSS/JS puro (ES Modules), sem framework nem
bundler. Persistência e login simples no [Supabase](https://supabase.com).

## Rodando localmente

Como o app usa ES Modules, ele precisa ser servido por HTTP (abrir o arquivo
via `file://` não funciona). Qualquer servidor estático serve:

```bash
npm run dev        # sobe em http://localhost:3000
```

Abra **http://localhost:3000** — a raiz redireciona direto para a tela de
login (config em [`serve.json`](serve.json), que também desliga a listagem
de diretórios).

Se usar outro servidor (Live Server do VS Code, `python -m http.server`, etc.),
o `serve.json` é ignorado e o ponto de entrada é `public/index.html`
(que já manda para o login quando não há sessão).

## Configuração do Supabase

1. Crie um projeto no Supabase.
2. Coloque a URL e a anon key do projeto em
   [`src/config/env.js`](src/config/env.js) (e o `SUPABASE_PROJECT_REF`).
3. **Authentication → Providers → Email → desligar "Confirm email".**
4. No **SQL Editor**, rode [`supabase/schema.sql`](supabase/schema.sql)
   (tabelas + RLS por dono `user_id = auth.uid()`; é idempotente) e depois
   [`supabase/hardening.sql`](supabase/hardening.sql) (limites de dados e privilégios mínimos).
5. Rode o app e **crie sua conta**.

O login é **por usuário** (sem e-mail): o app usa um e-mail sintético
`<usuario>@contausuario.local` no Supabase Auth. A anon key é pública por
design; a RLS garante que cada usuário só enxerga os próprios dados.

## Estrutura

```
public/                 páginas HTML (raiz servida ao navegador)
  index.html            app principal
  login.html            tela de entrar / criar conta
styles/                 CSS
  main.css              estilos do app
  login.css             estilos da tela de login + userbar
src/
  main.js               ponto de entrada do app (index.html)
  config/
    env.js              credenciais do Supabase
  lib/
    supabaseClient.js   cliente Supabase compartilhado
  shared/               helpers sem dependência de domínio
    format.js           formatMoney, escapeHtml, uid
    date.js             MESES e helpers de chave de mês ("AAAA-MM")
  app/
    state.js            estado da aplicação em memória
    store.js            carregar/salvar/excluir no Supabase
    render.js           orquestra o redesenho da tela
    ui.js               navegação de mês, abrir/fechar forms, filtros
  features/
    auth/
      session.js        sessão via Supabase Auth + guarda de rota
      authService.js    login / cadastro (Supabase Auth, e-mail sintético)
      loginPage.js      comportamento da tela login.html
    contas/contas.js    feature "Contas a pagar"
    entradas/entradas.js feature "Entradas"
    dividas/dividas.js  feature "Inadimplência"
supabase/
  schema.sql           estrutura do banco (tabelas + RLS por dono)
serve.json              config do dev server (redirect da raiz + sem listagem)
```

### Como as partes conversam

- `main.js` exige login, chama os `initX()` de cada feature e carrega os dados.
- Cada feature registra seus próprios listeners e, ao mudar os dados, chama
  `render()` de `app/render.js`, que remonta todas as seções e os totais.
- O estado compartilhado (mês atual, filtros, item em edição, dados) vive em
  `app/state.js` como um objeto mutável.

## Segurança

- A chave em `src/config/env.js` é a **publishable (anon)** do Supabase: é pública por design.
  Quem protege os dados é o RLS (`supabase/schema.sql`): cada usuário só lê e grava as próprias linhas, e o papel `anon` não tem acesso às tabelas.
- `supabase/hardening.sql` limita tamanho e formato dos dados e o número de linhas por usuário, para evitar abuso.
- `vercel.json` envia cabeçalhos de segurança (CSP restrita, HSTS, X-Frame-Options, entre outros). Os scripts não usam código inline.
- Todo texto vindo do usuário passa por `escapeHtml` antes de ir para o HTML.
- Nunca coloque a chave `service_role` ou senhas neste repositório.
- CAPTCHA (Cloudflare Turnstile): a Site Key é pública e fica em `src/config/env.js`; a **Secret Key fica só no painel do Supabase** (Authentication > Bot and Abuse Protection), nunca no repositório.
- Em Authentication do Supabase: ative também a proteção contra senhas vazadas e revise os limites de requisição.
