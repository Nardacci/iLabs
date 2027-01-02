-- iLabs, nova versão. Migração 69: Teor e laudo do fornecedor por lote (AR-LOT-03, decisão D-LOT-11, 02/01/2027).
-- Não aplicada. Testes: banco/testes/testes_teor_do_lote.mjs.
-- APLICADA no Supabase em 02/01/2027 (autorizada pelo responsável). Testes: banco/testes/testes_teor_do_lote.mjs.
-- Origem: docs/roadmap/analise-lote.md. O legado guardava, por lote (TBL_ITEM_LOTE_TEOR), o número do laudo, a validade
-- do laudo, o teor e o grau de pureza. O iLabs não guardava nada disso, e a fórmula (migração 67) já corrige por teor.
--
--  1. ilab.lote_teores: o laudo do fornecedor de cada lote. Um vigente por lote; o novo não apaga o anterior (fica como
--     "substituído", com o motivo). Só funções gravam; não se apaga.
--  2. ilab.registrar_teor_do_lote: só para material que exige teor; laudo não vencido; teor e pureza em faixa; substituir
--     o vigente exige motivo.
--  3. ilab.teores_do_lote: o vigente e o histórico numa chamada só (para a tela).

create table ilab.lote_teores (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references ilab.empresas (id),
  lote_id         uuid not null,
  numero_laudo    text not null check (char_length(btrim(numero_laudo)) between 1 and 100),
  validade_laudo  date not null,
  teor            numeric(9, 4) not null check (teor > 0 and teor <= 120),
  grau_pureza     numeric(9, 4) check (grau_pureza is null or (grau_pureza > 0 and grau_pureza <= 100)),
  situacao        text not null default 'vigente' check (situacao in ('vigente', 'substituido')),
  motivo          text check (motivo is null or char_length(motivo) <= 300),
  registrado_por  uuid default auth.uid(),
  registrado_em   timestamptz not null default now(),
  substituido_em  timestamptz,
  unique (id, empresa_id),
  unique (empresa_id, lote_id, numero_laudo),
  foreign key (lote_id, empresa_id) references ilab.lotes (id, empresa_id),
  check ((situacao = 'substituido') = (substituido_em is not null))
);
create unique index lote_teores_um_vigente on ilab.lote_teores (empresa_id, lote_id) where situacao = 'vigente';

-- O laudo registrado não se altera nem se apaga: só passa de vigente para substituído.
create function ilab_interno.proteger_teor_do_lote() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.situacao = 'vigente' and new.situacao = 'substituido'
     and (new.empresa_id, new.lote_id, new.numero_laudo, new.validade_laudo, new.teor, new.grau_pureza, new.registrado_em)
         is not distinct from (old.empresa_id, old.lote_id, old.numero_laudo, old.validade_laudo, old.teor, old.grau_pureza, old.registrado_em) then
    return new;
  end if;
  raise exception 'O teor e o laudo do lote não podem ser alterados nem apagados: registre um novo laudo.';
end $$;
revoke execute on function ilab_interno.proteger_teor_do_lote() from public, anon, authenticated;
create trigger lote_teores_imutavel before update or delete on ilab.lote_teores
  for each row execute function ilab_interno.proteger_teor_do_lote();
create trigger lote_teores_sem_truncate before truncate on ilab.lote_teores
  for each statement execute function ilab_interno.proteger_teor_do_lote();
create trigger lote_teores_auditoria after insert or update on ilab.lote_teores
  for each row execute function ilab_interno.registrar_auditoria();

alter table ilab.lote_teores enable row level security;
create policy lote_teores_sel on ilab.lote_teores for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.lotes', 'consultar'));
grant select on ilab.lote_teores to authenticated;
revoke all on ilab.lote_teores from anon;
revoke insert, update, delete, truncate on ilab.lote_teores from authenticated;
grant all on ilab.lote_teores to service_role;

-- ---------------------------------------------------------------------------
-- Funções
-- ---------------------------------------------------------------------------
create function ilab.registrar_teor_do_lote(p_lote uuid, p_numero_laudo text, p_validade_laudo date, p_teor numeric,
                                            p_grau_pureza numeric, p_motivo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); l ilab.lotes; m ilab.materiais; v_ant ilab.lote_teores; v_id uuid;
  v_num text := btrim(coalesce(p_numero_laudo, '')); v_mot text := nullif(btrim(coalesce(p_motivo, '')), '');
begin
  if v_emp is null or not ilab_interno.pode('estoque.lotes', 'alterar') then
    raise exception 'Você não tem permissão para registrar o teor do lote.';
  end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp;
  if not found then raise exception 'Lote não encontrado.'; end if;
  select * into m from ilab.materiais where id = l.material_id and empresa_id = v_emp;
  if not m.exige_teor then
    raise exception 'Este material não controla teor. Marque "Exige teor" no cadastro do produto para registrar o laudo do lote.';
  end if;
  if v_num = '' or char_length(v_num) > 100 then raise exception 'Informe o número do laudo (até 100 caracteres).'; end if;
  if p_validade_laudo is null then raise exception 'Informe a validade do laudo.'; end if;
  if p_validade_laudo < current_date then raise exception 'O laudo está vencido: informe um laudo dentro da validade.'; end if;
  if p_teor is null or p_teor <= 0 or p_teor > 120 then raise exception 'Informe o teor, maior que zero e até 120 %%.'; end if;
  if p_grau_pureza is not null and (p_grau_pureza <= 0 or p_grau_pureza > 100) then
    raise exception 'O grau de pureza deve ficar entre 0 e 100 %%.';
  end if;
  if exists (select 1 from ilab.lote_teores where empresa_id = v_emp and lote_id = p_lote and numero_laudo = v_num) then
    raise exception 'O laudo % já foi registrado neste lote.', v_num;
  end if;
  select * into v_ant from ilab.lote_teores where empresa_id = v_emp and lote_id = p_lote and situacao = 'vigente';
  if found then
    if v_mot is null or char_length(v_mot) < 10 then
      raise exception 'Já há um teor vigente neste lote: informe o motivo da substituição (mínimo de 10 caracteres).';
    end if;
    update ilab.lote_teores set situacao = 'substituido', substituido_em = now() where id = v_ant.id and empresa_id = v_emp;
  end if;
  insert into ilab.lote_teores (empresa_id, lote_id, numero_laudo, validade_laudo, teor, grau_pureza, motivo)
    values (v_emp, p_lote, v_num, p_validade_laudo, p_teor, p_grau_pureza, case when v_ant.id is not null then v_mot end)
    returning id into v_id;
  return v_id;
end $$;
revoke execute on function ilab.registrar_teor_do_lote(uuid, text, date, numeric, numeric, text) from public, anon;
grant execute on function ilab.registrar_teor_do_lote(uuid, text, date, numeric, numeric, text) to authenticated;

-- O teor vigente e o histórico do lote, para a tela. "controla" diz se o material exige teor.
create function ilab.teores_do_lote(p_lote uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); l ilab.lotes; m ilab.materiais; v_hist boolean;
begin
  if v_emp is null or not ilab_interno.pode('estoque.lotes', 'consultar') then
    raise exception 'Você não tem permissão para ver o teor do lote.';
  end if;
  select * into l from ilab.lotes where id = p_lote and empresa_id = v_emp;
  if not found then raise exception 'Lote não encontrado.'; end if;
  select * into m from ilab.materiais where id = l.material_id and empresa_id = v_emp;
  v_hist := ilab_interno.pode('estoque.lotes', 'historico');
  return jsonb_build_object(
    'controla', m.exige_teor,
    'vigente', (select jsonb_build_object('numero_laudo', t.numero_laudo, 'validade_laudo', t.validade_laudo, 'teor', t.teor,
                       'grau_pureza', t.grau_pureza, 'vencido', t.validade_laudo < current_date, 'registrado_em', t.registrado_em,
                       'registrado_por', u.nome)
                  from ilab.lote_teores t left join ilab.usuarios u on u.id = t.registrado_por
                 where t.empresa_id = v_emp and t.lote_id = p_lote and t.situacao = 'vigente'),
    'historico_permitido', v_hist,
    'historico', case when v_hist then coalesce((
      select jsonb_agg(jsonb_build_object('numero_laudo', t.numero_laudo, 'validade_laudo', t.validade_laudo, 'teor', t.teor,
                       'grau_pureza', t.grau_pureza, 'situacao', t.situacao, 'motivo', t.motivo, 'registrado_em', t.registrado_em,
                       'registrado_por', u.nome, 'substituido_em', t.substituido_em) order by t.registrado_em desc)
        from ilab.lote_teores t left join ilab.usuarios u on u.id = t.registrado_por
       where t.empresa_id = v_emp and t.lote_id = p_lote), '[]'::jsonb) else '[]'::jsonb end);
end $$;
revoke execute on function ilab.teores_do_lote(uuid) from public, anon;
grant execute on function ilab.teores_do_lote(uuid) to authenticated;

notify pgrst, 'reload schema';
