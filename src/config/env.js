// Configuração pública do projeto Supabase (Project Settings > API).
// A anon key é pública por design — o controle de acesso mora nas policies
// de RLS do banco (veja supabase/schema.sql).
export const SUPABASE_URL = "https://qltkrmpftevxkxzliejl.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable__DpTM3p8S1w6Lzu1bVoDKQ_Er7S2juK";

// Ref do projeto (usado na chave de sessão do Supabase Auth em localStorage:
// "sb-<ref>-auth-token"). É a parte antes de ".supabase.co" na URL acima.
export const SUPABASE_PROJECT_REF = "qltkrmpftevxkxzliejl";

// O login é por "usuário", não por e-mail. Internamente o Supabase Auth exige
// um e-mail, então montamos um sintético: <usuario>@<dominio>.
// Precisa ter um ponto para passar na validação de formato do Supabase.
// Se o Supabase recusar este domínio, troque por outro (ex.: "usuarios.test").
export const AUTH_EMAIL_DOMAIN = "contausuario.local";

// CAPTCHA (Cloudflare Turnstile). A Site Key é pública por design; a Secret Key
// fica só no painel do Supabase (Authentication > Bot and Abuse Protection).
// Deixe vazio para desligar o widget (útil em desenvolvimento).
export const TURNSTILE_SITE_KEY = "0x4AAAAAAHIL73dhpmy8ovWy";
