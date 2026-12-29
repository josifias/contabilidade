-- Reforço de segurança do banco. Rode DEPOIS de schema.sql, no SQL Editor do Supabase.
-- É seguro rodar em um banco que já tem dados: as regras só aceitam o que o app já valida.

-- 1) Menos privilégios: sem TRUNCATE/TRIGGER/REFERENCES, e nada para o papel anon.
revoke truncate, trigger, references on table public.contas, public.entradas, public.dividas from authenticated;
revoke all on table public.contas, public.entradas, public.dividas from anon;

-- 2) Limites de dados: impedem lixo e abuso de armazenamento por contas criadas por estranhos.
alter table public.contas add constraint contas_limites check (
  char_length(id) between 1 and 64
  and char_length(descricao) between 1 and 120
  and valor >= 0 and valor < 1000000000000
  and (dia is null or dia between 1 and 31)
  and mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
  and ("parcelaAtual" is null or "parcelaAtual" between 1 and 360)
  and ("parcelaTotal" is null or "parcelaTotal" between 1 and 360)
  and ("grupoId" is null or char_length("grupoId") <= 64)
  and jsonb_typeof(subcontas) = 'array' and jsonb_array_length(subcontas) <= 500
  and pg_column_size(subcontas) <= 200000
);

alter table public.entradas add constraint entradas_limites check (
  char_length(id) between 1 and 64
  and char_length(descricao) between 1 and 120
  and valor >= 0 and valor < 1000000000000
  and mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
  and ("parcelaAtual" is null or "parcelaAtual" between 1 and 360)
  and ("parcelaTotal" is null or "parcelaTotal" between 1 and 360)
  and ("grupoId" is null or char_length("grupoId") <= 64)
  and jsonb_typeof(subentradas) = 'array' and jsonb_array_length(subentradas) <= 500
  and pg_column_size(subentradas) <= 200000
);

alter table public.dividas add constraint dividas_limites check (
  char_length(id) between 1 and 64
  and char_length(descricao) between 1 and 120
  and valor >= 0 and valor < 1000000000000
  and ("parcelaAtual" is null or "parcelaAtual" between 1 and 360)
  and ("parcelaTotal" is null or "parcelaTotal" between 1 and 360)
  and ("grupoId" is null or char_length("grupoId") <= 64)
  and jsonb_typeof(subdividas) = 'array' and jsonb_array_length(subdividas) <= 500
  and pg_column_size(subdividas) <= 200000
);

-- 3) Teto de linhas por usuário (cada parcelamento cria até 360 linhas).
create or replace function public.limitar_linhas_por_usuario()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  n integer;
  teto constant integer := 5000;
begin
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name)
    into n using new.user_id;
  if n >= teto then
    raise exception 'Limite de % registros por usuario atingido', teto using errcode = '54000';
  end if;
  return new;
end;
$$;

revoke execute on function public.limitar_linhas_por_usuario() from public, anon, authenticated;

create trigger contas_limite_linhas   before insert on public.contas   for each row execute function public.limitar_linhas_por_usuario();
create trigger entradas_limite_linhas before insert on public.entradas for each row execute function public.limitar_linhas_por_usuario();
create trigger dividas_limite_linhas  before insert on public.dividas  for each row execute function public.limitar_linhas_por_usuario();
