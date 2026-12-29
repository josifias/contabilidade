// Validação/normalização de entrada do usuário. Todo formulário passa por aqui
// antes de gravar — os atributos min/max/maxlength no HTML são só conveniência
// de UX e podem ser contornados.

export const MAX_PARCELAS = 360; // 30 anos
export const MAX_DESCRICAO = 120;

// Sempre retorna um inteiro entre 1 e MAX_PARCELAS. Evita que um número enorme
// vire um loop de milhões de iterações + upsert gigante no Supabase.
export function parseParcelas(raw) {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n) || n < 1) return 1;
  return Math.min(n, MAX_PARCELAS);
}

// Valor monetário: finito e não-negativo, senão NaN (o chamador aborta).
// Rejeita "1e999" (Infinity), negativos e lixo.
export function parseValor(raw) {
  const n = parseFloat(raw);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

// Dia do vencimento: inteiro grampeado em 1..31, ou NaN se não for número.
export function parseDia(raw) {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n)) return NaN;
  return Math.min(Math.max(n, 1), 31);
}

// Texto livre: trim + corte no limite máximo.
export function limitarTexto(raw, max = MAX_DESCRICAO) {
  return String(raw ?? "").trim().slice(0, max);
}
