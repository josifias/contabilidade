// Helpers de mês/data. A "chave de mês" é a string "AAAA-MM".

export const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthKeyOffset(baseDate, offset) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth() + offset, 1);
  return monthKey(d);
}

export function parseMonthKey(key) {
  const [ano, mes] = key.split("-").map(Number);
  return new Date(ano, mes - 1, 1);
}
