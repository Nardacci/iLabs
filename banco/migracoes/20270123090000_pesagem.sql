-- Migração 54: Pesagem de material (Estoque, fatia E7; AR-EST-07 v0.2, D-PES-01 a 10 aprovadas).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Duas tabelas (pesagens, pesagem_volumes), 3 colunas (materiais.exige_pesagem e diferenca_pesagem_pct, categorias_bem.e_balanca),
-- 4 parâmetros, 2 funções de acesso. Pesagem em volumes com lacre, bruto e tara; diferença acima do limite não finaliza; conferência
-- por segunda pessoa com assinatura; a entrega do que exige pesagem fica travada até a pesagem estar finalizada.

-- ---------------------------------------------------------------------------
-- 1. Colunas novas (material e categoria de bem; a auditoria e o motivo na alteração já existem nessas tabelas)
-- ---------------------------------------------------------------------------
alter table ilab.materiais
  add column exige_pesagem boolean not null default false,
  add column diferenca_pesagem_pct numeric(5, 2) check (diferenca_pesagem_pct is null or diferenca_pesagem_pct between 0 and 20);
alter table ilab.categorias_bem
  add column e_balanca boolean not null default false check (not e_balanca or tipo_bem in ('equipamento', 'instrumento'));

create function ilab_interno.validar_pesagem_do_material() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_grandeza text;
begin
  if new.exige_pesagem and (tg_op = 'INSERT' or new.exige_pesagem is distinct from old.exige_pesagem
                            or new.unidade_id is distinct from old.unidade_id) then
    select u.grandeza into v_grandeza from ilab.unidades_medida u where u.id = new.unidade_id and u.empresa_id = new.empresa_id;
    if v_grandeza is null or v_grandeza not in ('massa', 'volume') then
      raise exception 'Só material em unidade de massa ou de volume exige pesagem.';
    end if;
  end if;
  if new.diferenca_pesagem_pct is not null and not new.exige_pesagem then
    raise exception 'A diferença permitida só vale para material que exige pesagem.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_pesagem_do_material() from public, anon, authenticated;
create trigger materiais_valida_pesagem before insert or update on ilab.materiais
  for each row execute function ilab_interno.validar_pesagem_do_material();

-- ---------------------------------------------------------------------------
-- 2. Parâmetros
-- ---------------------------------------------------------------------------
insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('pesagem_diferenca_padrao_pct', 'estoque', 'Pesagem', 'Diferença permitida na pesagem (%), quando o material não define a sua',
   'Diferença entre o peso líquido pesado e a quantidade separada que ainda é aceita. Acima disso a pesagem não finaliza.',
   'decimal', 0, 20, null, false, '1', null, false, 'Estoque', 380),
  ('pesagem_exige_conferencia', 'estoque', 'Pesagem', 'Exigir que outra pessoa confira e assine a pesagem',
   'Ligado (recomendado), a pesagem só vale depois que uma segunda pessoa confere e assina; quem pesou não confere.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque', 390),
  ('pesagem_exige_calibracao_valida', 'estoque', 'Pesagem', 'Exigir balança com calibração válida',
   'Fica desligado até a calibração existir no sistema (módulo de Produção). A pesagem já guarda a balança usada.',
   'simnao', null, null, null, false, 'false', 'true', false, 'Estoque', 400),
  ('exige_pesagem_antes_da_entrega', 'estoque', 'Pesagem', 'Travar a entrega do material que exige pesagem até a pesagem estar finalizada',
   'Ligado (recomendado), o atendimento recusa o item que exige pesagem sem pesagem finalizada.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque', 410);

-- ---------------------------------------------------------------------------
-- 3. Tabelas
-- ---------------------------------------------------------------------------
alter table ilab.separacao_itens add constraint separacao_itens_id_empresa_unico unique (id, empresa_id);

create table ilab.pesagens (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  codigo              text not null,
  separacao_item_id   uuid not null,
  balanca_id          uuid not null,
  situacao            text not null default 'aberta' check (situacao in ('aberta', 'aguardando_conferencia', 'finalizada', 'anulada', 'cancelada')),
  versao              integer not null default 1,
  quantidade_separada numeric(18, 4) not null check (quantidade_separada > 0),
  liquido_total       numeric(18, 4),
  limite_pct          numeric(7, 4),
  diferenca_pct       numeric(9, 4),
  pesado_por          uuid not null default auth.uid(),
  pesado_em           timestamptz not null default now(),
  finalizado_em       timestamptz,
  conferido_por       uuid,
  conferido_em        timestamptz,
  assinatura_id       bigint,
  motivo_decisao      text,
  atualizado_em       timestamptz,
  unique (id, empresa_id),
  unique (empresa_id, codigo),
  foreign key (separacao_item_id, empresa_id) references ilab.separacao_itens (id, empresa_id),
  foreign key (balanca_id, empresa_id) references ilab.bens (id, empresa_id)
);
create unique index pesagens_uma_ativa on ilab.pesagens (separacao_item_id) where situacao in ('aberta', 'aguardando_conferencia', 'finalizada');
create index pesagens_situacao on ilab.pesagens (empresa_id, situacao, pesado_em desc);

create table ilab.pesagem_volumes (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references ilab.empresas (id),
  pesagem_id  uuid not null,
  numero      integer not null check (numero > 0),
  lacre       text not null check (char_length(btrim(lacre)) between 1 and 30),
  bruto       numeric(18, 4) not null check (bruto > 0),
  tara        numeric(18, 4) not null check (tara >= 0),
  liquido     numeric(18, 4) generated always as (bruto - tara) stored,
  situacao    text not null default 'ativo' check (situacao in ('ativo', 'removido')),
  criado_por  uuid not null default auth.uid(),
  criado_em   timestamptz not null default now(),
  unique (id, empresa_id),
  check (bruto > tara),
  foreign key (pesagem_id, empresa_id) references ilab.pesagens (id, empresa_id)
);
create unique index pesagem_volumes_lacre on ilab.pesagem_volumes (pesagem_id, lower(btrim(lacre))) where situacao = 'ativo';
create unique index pesagem_volumes_numero on ilab.pesagem_volumes (pesagem_id, numero);

create trigger pesagens_auditoria after insert or update on ilab.pesagens
  for each row execute function ilab_interno.registrar_auditoria();
create trigger pesagem_volumes_auditoria after insert or update on ilab.pesagem_volumes
  for each row execute function ilab_interno.registrar_auditoria();

-- ---------------------------------------------------------------------------
-- 4. Funções de acesso e segurança por linha
-- ---------------------------------------------------------------------------
insert into ilab.funcoes (chave, modulo, nome) values
  ('estoque.pesagem', 'Estoque', 'Pesagem de material: pesar e consultar'),
  ('estoque.pesagem_conferir', 'Estoque', 'Pesagem de material: conferir e anular');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('estoque.pesagem'), ('estoque.pesagem_conferir')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

alter table ilab.pesagens enable row level security;
alter table ilab.pesagem_volumes enable row level security;
create policy pesagens_sel on ilab.pesagens for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.pesagem', 'consultar'));
create policy pesagem_volumes_sel on ilab.pesagem_volumes for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('estoque.pesagem', 'consultar'));
grant select on ilab.pesagens, ilab.pesagem_volumes to authenticated;
revoke all on ilab.pesagens, ilab.pesagem_volumes from anon;
revoke insert, update, delete, truncate on ilab.pesagens, ilab.pesagem_volumes from authenticated;
grant all on ilab.pesagens, ilab.pesagem_volumes to service_role;

-- ---------------------------------------------------------------------------
-- 5. Assinatura livre (uma assinatura vale para um só ato)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.assinatura_livre(p_tabela text, p_registro text, p_significado text) returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from ilab.assinaturas s
   where s.empresa_id = ilab_interno.empresa_atual() and s.usuario_id = auth.uid() and s.tabela = p_tabela
     and s.registro_id = p_registro and s.significado = p_significado
     and s.assinado_em >= now() - interval '10 minutes'
     and not exists (select 1 from ilab.movimentacoes m where m.assinatura_id = s.id)
     and not exists (select 1 from ilab.solicitacoes_material x where x.aprovacao_assinatura_id = s.id or x.entrega_assinatura_id = s.id)
     and not exists (select 1 from ilab.devolucoes d where d.assinatura_id = s.id)
     and not exists (select 1 from ilab.inventarios v where v.assinatura_id = s.id or v.assinatura_qualidade_id = s.id)
     and not exists (select 1 from ilab.remessas r where r.assinatura_id = s.id)
     and not exists (select 1 from ilab.pesagens p where p.assinatura_id = s.id)
   order by s.assinado_em desc limit 1
$$;

-- ---------------------------------------------------------------------------
-- 6. Auxiliares
-- ---------------------------------------------------------------------------
create function ilab_interno.carregar_pesagem(p_id uuid, p_versao integer) returns ilab.pesagens
language plpgsql security definer set search_path = '' as $$
declare v ilab.pesagens;
begin
  select * into v from ilab.pesagens where id = p_id and empresa_id = ilab_interno.empresa_atual() for update;
  if not found then raise exception 'Pesagem não encontrada.'; end if;
  if p_versao is not null and p_versao <> v.versao then
    raise exception 'A pesagem mudou desde que você abriu. Atualize e tente de novo.';
  end if;
  return v;
end $$;
revoke execute on function ilab_interno.carregar_pesagem(uuid, integer) from public, anon, authenticated;

-- gancho da calibração: devolve verdadeiro até a calibração existir no sistema (Produção, ficha 14a)
create function ilab_interno.balanca_calibrada(p_bem uuid) returns boolean
language sql stable security definer set search_path = '' as $$ select true $$;
revoke execute on function ilab_interno.balanca_calibrada(uuid) from public, anon, authenticated;

-- a separação que perde a linha (removida ou cancelada) leva a pesagem junto
create function ilab_interno.cancelar_pesagem_da_linha() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.situacao = 'reservada' and new.situacao = 'liberada' then
    update ilab.pesagens set situacao = 'cancelada', versao = versao + 1, atualizado_em = now(), motivo_decisao = 'Separação desfeita'
     where separacao_item_id = new.id and situacao in ('aberta', 'aguardando_conferencia', 'finalizada');
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.cancelar_pesagem_da_linha() from public, anon, authenticated;
create trigger separacao_itens_cancela_pesagem after update on ilab.separacao_itens
  for each row execute function ilab_interno.cancelar_pesagem_da_linha();

-- ---------------------------------------------------------------------------
-- 7. Funções de pesagem
-- ---------------------------------------------------------------------------
create function ilab.abrir_pesagem(p_separacao_item uuid, p_balanca uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); li ilab.separacao_itens; v_alx uuid; v_exige boolean; v_id uuid; v_sit text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'incluir') then
    raise exception 'Você não tem permissão para pesar material.';
  end if;
  select * into li from ilab.separacao_itens where id = p_separacao_item and empresa_id = v_emp for update;
  if not found then raise exception 'Item separado não encontrado.'; end if;
  if li.situacao <> 'reservada' then raise exception 'Este item separado não está mais reservado.'; end if;
  select s.almoxarifado_id, m.exige_pesagem into v_alx, v_exige
    from ilab.solicitacao_itens si join ilab.solicitacoes_material s on s.id = si.solicitacao_id and s.empresa_id = si.empresa_id
    join ilab.materiais m on m.id = si.material_id and m.empresa_id = si.empresa_id
   where si.id = li.solicitacao_item_id and si.empresa_id = v_emp;
  perform ilab_interno.exigir_acesso_almoxarifado(v_alx);
  if not v_exige then raise exception 'O material deste item não exige pesagem.'; end if;
  if not exists (select 1 from ilab.bens b join ilab.categorias_bem c on c.id = b.categoria_id and c.empresa_id = b.empresa_id
                  where b.id = p_balanca and b.empresa_id = v_emp and b.situacao = 'ativo' and c.e_balanca) then
    raise exception 'A balança precisa ser um bem ativo de categoria balança.';
  end if;
  if ilab_interno.valor_do_parametro(v_emp, 'pesagem_exige_calibracao_valida') = 'true' and not ilab_interno.balanca_calibrada(p_balanca) then
    raise exception 'A balança não tem calibração válida.';
  end if;
  select p.situacao into v_sit from ilab.pesagens p
   where p.separacao_item_id = p_separacao_item and p.situacao in ('aberta', 'aguardando_conferencia', 'finalizada');
  if v_sit is not null then raise exception 'Este item já tem uma pesagem (%).', replace(v_sit, '_', ' '); end if;
  insert into ilab.pesagens (empresa_id, codigo, separacao_item_id, balanca_id, quantidade_separada)
    values (v_emp, 'PES-' || lpad(ilab_interno.proximo_numero(v_emp, 'pesagens')::text, 6, '0'), p_separacao_item, p_balanca, li.quantidade)
    returning id into v_id;
  return v_id;
end $$;
revoke execute on function ilab.abrir_pesagem(uuid, uuid) from public, anon;
grant execute on function ilab.abrir_pesagem(uuid, uuid) to authenticated;

create function ilab.lancar_volume_pesagem(p_pesagem uuid, p_lacre text, p_bruto numeric, p_tara numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); ps ilab.pesagens; v_lacre text := btrim(coalesce(p_lacre, '')); v_id uuid; v_n integer;
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'incluir') then
    raise exception 'Você não tem permissão para pesar material.';
  end if;
  ps := ilab_interno.carregar_pesagem(p_pesagem, null);
  if ps.situacao <> 'aberta' then raise exception 'A pesagem já foi enviada: para corrigir, anule.'; end if;
  if char_length(v_lacre) < 1 or char_length(v_lacre) > 30 then raise exception 'Informe o lacre do volume (até 30 caracteres).'; end if;
  if p_bruto is null or p_tara is null or p_tara < 0 then raise exception 'Informe o peso bruto e a tara (a tara não pode ser negativa).'; end if;
  if p_bruto <= p_tara then raise exception 'O peso bruto precisa ser maior que a tara.'; end if;
  if exists (select 1 from ilab.pesagem_volumes v where v.pesagem_id = p_pesagem and v.situacao = 'ativo' and lower(btrim(v.lacre)) = lower(v_lacre)) then
    raise exception 'Lacre repetido nesta pesagem.';
  end if;
  select coalesce(max(v.numero), 0) + 1 into v_n from ilab.pesagem_volumes v where v.pesagem_id = p_pesagem;
  insert into ilab.pesagem_volumes (empresa_id, pesagem_id, numero, lacre, bruto, tara) values (v_emp, p_pesagem, v_n, v_lacre, p_bruto, p_tara)
    returning id into v_id;
  update ilab.pesagens set versao = versao + 1, atualizado_em = now() where id = p_pesagem;
  return v_id;
end $$;
revoke execute on function ilab.lancar_volume_pesagem(uuid, text, numeric, numeric) from public, anon;
grant execute on function ilab.lancar_volume_pesagem(uuid, text, numeric, numeric) to authenticated;

create function ilab.remover_volume_pesagem(p_volume uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v ilab.pesagem_volumes; ps ilab.pesagens;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.pesagem', 'alterar') then
    raise exception 'Você não tem permissão para alterar pesagens.';
  end if;
  select * into v from ilab.pesagem_volumes where id = p_volume and empresa_id = ilab_interno.empresa_atual();
  if not found then raise exception 'Volume não encontrado.'; end if;
  ps := ilab_interno.carregar_pesagem(v.pesagem_id, null);
  if ps.situacao <> 'aberta' then raise exception 'A pesagem já foi enviada: para corrigir, anule.'; end if;
  update ilab.pesagem_volumes set situacao = 'removido' where id = p_volume;
  update ilab.pesagens set versao = versao + 1, atualizado_em = now() where id = ps.id;
end $$;
revoke execute on function ilab.remover_volume_pesagem(uuid) from public, anon;
grant execute on function ilab.remover_volume_pesagem(uuid) to authenticated;

-- quem pesou envia: o banco calcula a diferença e só aceita dentro do limite
create function ilab.finalizar_pesagem(p_id uuid, p_versao integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); ps ilab.pesagens; v_liq numeric; v_n integer; v_lim numeric; v_dif numeric; v_novo text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'alterar') then
    raise exception 'Você não tem permissão para pesar material.';
  end if;
  ps := ilab_interno.carregar_pesagem(p_id, p_versao);
  if ps.situacao <> 'aberta' then raise exception 'Esta pesagem não pode passar de % para finalizada.', replace(ps.situacao, '_', ' '); end if;
  select coalesce(sum(v.liquido), 0), count(*) into v_liq, v_n from ilab.pesagem_volumes v where v.pesagem_id = p_id and v.situacao = 'ativo';
  if v_n = 0 then raise exception 'A pesagem não tem volumes.'; end if;
  select coalesce(m.diferenca_pesagem_pct, ilab_interno.valor_do_parametro(v_emp, 'pesagem_diferenca_padrao_pct')::numeric) into v_lim
    from ilab.separacao_itens li join ilab.solicitacao_itens si on si.id = li.solicitacao_item_id and si.empresa_id = li.empresa_id
    join ilab.materiais m on m.id = si.material_id and m.empresa_id = si.empresa_id
   where li.id = ps.separacao_item_id;
  v_dif := round(abs(v_liq - ps.quantidade_separada) / ps.quantidade_separada * 100, 4);
  if v_dif > v_lim then
    raise exception 'A diferença de % %% passa do limite de % %% deste material.', trim_scale(round(v_dif, 2))::text, trim_scale(v_lim)::text;
  end if;
  v_novo := case when ilab_interno.valor_do_parametro(v_emp, 'pesagem_exige_conferencia') = 'true' then 'aguardando_conferencia' else 'finalizada' end;
  update ilab.pesagens set situacao = v_novo, liquido_total = v_liq, limite_pct = v_lim, diferenca_pct = v_dif, finalizado_em = now(),
         versao = versao + 1, atualizado_em = now() where id = p_id;
  return v_novo;
end $$;
revoke execute on function ilab.finalizar_pesagem(uuid, integer) from public, anon;
grant execute on function ilab.finalizar_pesagem(uuid, integer) to authenticated;

create function ilab.conferir_pesagem(p_id uuid, p_versao integer) returns void
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); ps ilab.pesagens; v_ass bigint;
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem_conferir', 'alterar') then
    raise exception 'Você não tem permissão para conferir pesagens.';
  end if;
  ps := ilab_interno.carregar_pesagem(p_id, p_versao);
  if ps.situacao <> 'aguardando_conferencia' then raise exception 'Esta pesagem não pode passar de % para finalizada.', replace(ps.situacao, '_', ' '); end if;
  if ps.pesado_por = auth.uid() then raise exception 'Quem pesou não confere a pesagem.'; end if;
  v_ass := ilab_interno.assinatura_livre('pesagens', p_id::text, 'autor');
  if v_ass is null then raise exception 'Assine antes (autor, sobre a pesagem): a conferência exige assinatura.'; end if;
  update ilab.pesagens set situacao = 'finalizada', conferido_por = auth.uid(), conferido_em = now(), assinatura_id = v_ass,
         versao = versao + 1, atualizado_em = now() where id = p_id;
end $$;
revoke execute on function ilab.conferir_pesagem(uuid, integer) from public, anon;
grant execute on function ilab.conferir_pesagem(uuid, integer) to authenticated;

create function ilab.anular_pesagem(p_id uuid, p_versao integer, p_motivo text) returns void
language plpgsql security definer set search_path = '' as $$
declare ps ilab.pesagens; v_mot text; v_sit text;
begin
  if ilab_interno.empresa_atual() is null or not ilab_interno.pode('estoque.pesagem_conferir', 'alterar') then
    raise exception 'Você não tem permissão para anular pesagens.';
  end if;
  v_mot := ilab_interno.exigir_motivo(p_motivo);
  ps := ilab_interno.carregar_pesagem(p_id, p_versao);
  if ps.situacao not in ('aberta', 'aguardando_conferencia', 'finalizada') then
    raise exception 'Esta pesagem não pode passar de % para anulada.', replace(ps.situacao, '_', ' ');
  end if;
  select li.situacao into v_sit from ilab.separacao_itens li where li.id = ps.separacao_item_id for update;
  if v_sit is distinct from 'reservada' then raise exception 'O material já foi entregue: não dá para anular a pesagem.'; end if;
  perform ilab_interno.definir_motivo(v_mot);
  update ilab.pesagens set situacao = 'anulada', motivo_decisao = v_mot, versao = versao + 1, atualizado_em = now() where id = p_id;
  perform ilab_interno.definir_motivo('');
end $$;
revoke execute on function ilab.anular_pesagem(uuid, integer, text) from public, anon;
grant execute on function ilab.anular_pesagem(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Entrega: trava o item que exige pesagem sem pesagem finalizada (recria a função da migração 48)
-- ---------------------------------------------------------------------------
create or replace function ilab.entregar_solicitacao(p_id uuid, p_versao integer, p_justificativa text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_emp uuid := ilab_interno.empresa_atual(); s ilab.solicitacoes_material; sp ilab.separacoes; v_ass bigint; li record;
  v_linhas jsonb := '[]'::jsonb; v_mov uuid; v_motivo uuid; v_falta boolean; v_just text; v_imp text; v_trava boolean; v_mat text;
begin
  if v_emp is null or not ilab_interno.pode('estoque.atendimento', 'incluir') then
    raise exception 'Você não tem permissão para entregar material.';
  end if;
  s := ilab_interno.carregar_solicitacao(p_id, p_versao);
  perform ilab_interno.exigir_acesso_almoxarifado(s.almoxarifado_id);
  if s.situacao <> 'separada' then
    raise exception 'Esta solicitação não pode passar de % para atendida.', replace(s.situacao, '_', ' ');
  end if;
  v_ass := ilab_interno.assinatura_livre('solicitacoes_material', p_id::text, 'autor');
  if v_ass is null then raise exception 'Assine antes (autor, sobre a solicitação): a entrega exige assinatura.'; end if;
  select * into sp from ilab.separacoes where solicitacao_id = p_id and situacao = 'confirmada' for update;
  if not found then raise exception 'Não há separação confirmada.'; end if;
  select exists (select 1 from ilab.solicitacao_itens i
                  where i.solicitacao_id = p_id and i.quantidade_separada < i.quantidade_pedida) into v_falta;
  if v_falta then
    if p_justificativa is null or char_length(btrim(p_justificativa)) < 5 then
      raise exception 'Entrega parcial: informe a justificativa (pelo menos 5 caracteres).';
    end if;
    v_just := btrim(p_justificativa);
  end if;
  v_trava := ilab_interno.valor_do_parametro(v_emp, 'exige_pesagem_antes_da_entrega') = 'true';
  for li in select * from ilab.separacao_itens where separacao_id = sp.id and situacao = 'reservada' order by criado_em, id loop
    if v_trava then
      select m.codigo into v_mat from ilab.solicitacao_itens si join ilab.materiais m on m.id = si.material_id and m.empresa_id = si.empresa_id
       where si.id = li.solicitacao_item_id and m.exige_pesagem
         and not exists (select 1 from ilab.pesagens p where p.separacao_item_id = li.id and p.situacao = 'finalizada');
      if v_mat is not null then raise exception 'O item % exige pesagem finalizada antes da entrega.', v_mat; end if;
    end if;
    v_imp := ilab_interno.lote_impedimento(li.lote_id);
    if v_imp is not null then raise exception 'Lote não pode mais ser usado: %', v_imp; end if;
    if ilab_interno.zona_do_endereco(li.endereco_id) <> 'comum' then
      raise exception 'O endereço do lote não é mais comum; refaça a separação.';
    end if;
    v_linhas := v_linhas || jsonb_build_array(jsonb_build_object('lote', li.lote_id, 'endereco', li.endereco_id, 'sentido', 'saida', 'quantidade', li.quantidade));
  end loop;
  select m.id into v_motivo from ilab.motivos_movimentacao m
   where m.empresa_id = v_emp and m.codigo = case s.tipo when 'producao' then 'CONSUMO-PRD' else 'CONSUMO-ANL' end and m.situacao = 'ativo';
  -- libera a reserva ao entregar; o movimento recusado desfaz tudo (mesma transação)
  update ilab.separacao_itens set situacao = 'entregue' where separacao_id = sp.id and situacao = 'reservada';
  v_mov := ilab_interno.gravar_movimento(v_emp, 'saida', v_motivo, 'Entrega da solicitação ' || s.codigo, 'solicitacoes_material', s.id::text, null, v_ass, v_linhas);
  update ilab.separacao_itens set movimento_id = v_mov where separacao_id = sp.id and situacao = 'entregue';
  update ilab.solicitacao_itens i set quantidade_entregue = coalesce((select sum(x.quantidade) from ilab.separacao_itens x
                                                                      where x.solicitacao_item_id = i.id and x.situacao = 'entregue'), 0),
         nao_atendido = (i.quantidade_separada < i.quantidade_pedida)
   where i.solicitacao_id = p_id;
  update ilab.separacoes set situacao = 'entregue' where id = sp.id;
  perform ilab_interno.passar_solicitacao(p_id, array['separada'], 'atendida');
  update ilab.solicitacoes_material set atendido_por = auth.uid(), atendido_em = now(), entrega_assinatura_id = v_ass,
         justificativa_parcial = v_just where id = p_id;
  return (select codigo from ilab.movimentacoes where id = v_mov);
end $$;
revoke execute on function ilab.entregar_solicitacao(uuid, integer, text) from public, anon;
grant execute on function ilab.entregar_solicitacao(uuid, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 9. Consultas e exportação
-- ---------------------------------------------------------------------------
create function ilab.fila_de_pesagem()
returns table (separacao_item_id uuid, solicitacao text, tipo text, material text, lote text, endereco text, quantidade numeric, unidade text,
               pesagem_id uuid, pesagem text, pesagem_situacao text, versao integer, pesado_por text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'consultar') then
    raise exception 'Você não tem permissão para consultar pesagens.';
  end if;
  return query
    select li.id, s.codigo, s.tipo, m.codigo || ' - ' || m.descricao, l.numero_interno, e.codigo_completo, li.quantidade, u.sigla,
           p.id, p.codigo, p.situacao, p.versao, coalesce(us.nome, '')
      from ilab.separacao_itens li
      join ilab.solicitacao_itens si on si.id = li.solicitacao_item_id and si.empresa_id = li.empresa_id
      join ilab.solicitacoes_material s on s.id = si.solicitacao_id and s.empresa_id = si.empresa_id
      join ilab.materiais m on m.id = si.material_id and m.empresa_id = si.empresa_id
      join ilab.unidades_medida u on u.id = m.unidade_id and u.empresa_id = m.empresa_id
      join ilab.lotes l on l.id = li.lote_id and l.empresa_id = li.empresa_id
      join ilab.enderecos_almoxarifado e on e.id = li.endereco_id and e.empresa_id = li.empresa_id
      left join ilab.pesagens p on p.separacao_item_id = li.id and p.situacao in ('aberta', 'aguardando_conferencia', 'finalizada')
      left join ilab.usuarios us on us.id = p.pesado_por
     where li.empresa_id = v_emp and li.situacao = 'reservada' and m.exige_pesagem
       and (p.id is null or p.situacao <> 'finalizada')
     order by s.codigo, m.codigo, l.numero_interno;
end $$;
revoke execute on function ilab.fila_de_pesagem() from public, anon;
grant execute on function ilab.fila_de_pesagem() to authenticated;

create function ilab.listar_pesagens(p_situacao text default null, p_limite integer default 100)
returns table (id uuid, codigo text, situacao text, versao integer, solicitacao text, material text, lote text, balanca text, volumes bigint,
               quantidade_separada numeric, liquido_total numeric, diferenca_pct numeric, pesado_por text, pesado_em timestamptz, conferido_por text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'consultar') then
    raise exception 'Você não tem permissão para consultar pesagens.';
  end if;
  return query
    select p.id, p.codigo, p.situacao, p.versao, s.codigo, m.codigo || ' - ' || m.descricao, l.numero_interno, b.codigo,
           (select count(*) from ilab.pesagem_volumes v where v.pesagem_id = p.id and v.situacao = 'ativo'),
           p.quantidade_separada, p.liquido_total, p.diferenca_pct, coalesce(u.nome, 'Sistema'), p.pesado_em, c.nome
      from ilab.pesagens p
      join ilab.separacao_itens li on li.id = p.separacao_item_id and li.empresa_id = p.empresa_id
      join ilab.solicitacao_itens si on si.id = li.solicitacao_item_id and si.empresa_id = li.empresa_id
      join ilab.solicitacoes_material s on s.id = si.solicitacao_id and s.empresa_id = si.empresa_id
      join ilab.materiais m on m.id = si.material_id and m.empresa_id = si.empresa_id
      join ilab.lotes l on l.id = li.lote_id and l.empresa_id = li.empresa_id
      join ilab.bens b on b.id = p.balanca_id and b.empresa_id = p.empresa_id
      left join ilab.usuarios u on u.id = p.pesado_por
      left join ilab.usuarios c on c.id = p.conferido_por
     where p.empresa_id = v_emp and (p_situacao is null or p.situacao = p_situacao)
     order by p.pesado_em desc
     limit least(greatest(coalesce(p_limite, 100), 1), 300);
end $$;
revoke execute on function ilab.listar_pesagens(text, integer) from public, anon;
grant execute on function ilab.listar_pesagens(text, integer) to authenticated;

create function ilab.ficha_da_pesagem(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); p ilab.pesagens;
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'consultar') then
    raise exception 'Você não tem permissão para consultar pesagens.';
  end if;
  select * into p from ilab.pesagens where id = p_id and empresa_id = v_emp;
  if not found then raise exception 'Pesagem não encontrada.'; end if;
  return jsonb_build_object(
    'pesagem', jsonb_build_object('id', p.id, 'codigo', p.codigo, 'situacao', p.situacao, 'versao', p.versao,
        'quantidade_separada', p.quantidade_separada, 'liquido_total', p.liquido_total, 'limite_pct', p.limite_pct, 'diferenca_pct', p.diferenca_pct,
        'balanca', (select b.codigo || ' - ' || b.descricao from ilab.bens b where b.id = p.balanca_id),
        'pesado_por', (select u.nome from ilab.usuarios u where u.id = p.pesado_por), 'pesado_em', p.pesado_em,
        'conferido_por', (select u.nome from ilab.usuarios u where u.id = p.conferido_por), 'conferido_em', p.conferido_em,
        'motivo_decisao', p.motivo_decisao,
        'solicitacao', (select s.codigo from ilab.separacao_itens li join ilab.solicitacao_itens si on si.id = li.solicitacao_item_id
                          join ilab.solicitacoes_material s on s.id = si.solicitacao_id where li.id = p.separacao_item_id),
        'material', (select m.codigo || ' - ' || m.descricao from ilab.separacao_itens li join ilab.solicitacao_itens si on si.id = li.solicitacao_item_id
                       join ilab.materiais m on m.id = si.material_id where li.id = p.separacao_item_id),
        'lote', (select l.numero_interno from ilab.separacao_itens li join ilab.lotes l on l.id = li.lote_id where li.id = p.separacao_item_id)),
    'volumes', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'numero', v.numero, 'lacre', v.lacre, 'bruto', v.bruto, 'tara', v.tara,
                'liquido', v.liquido) order by v.numero)
          from ilab.pesagem_volumes v where v.pesagem_id = p.id and v.situacao = 'ativo'), '[]'::jsonb));
end $$;
revoke execute on function ilab.ficha_da_pesagem(uuid) from public, anon;
grant execute on function ilab.ficha_da_pesagem(uuid) to authenticated;

create function ilab.pesagens_do_lote(p_lote uuid)
returns table (pesagem_id uuid, codigo text, situacao text, solicitacao text, balanca text, volumes bigint, quantidade_separada numeric,
               liquido_total numeric, diferenca_pct numeric, pesado_por text, pesado_em timestamptz, conferido_por text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'consultar') then
    raise exception 'Você não tem permissão para consultar pesagens.';
  end if;
  return query
    select p.id, p.codigo, p.situacao, s.codigo, b.codigo,
           (select count(*) from ilab.pesagem_volumes v where v.pesagem_id = p.id and v.situacao = 'ativo'),
           p.quantidade_separada, p.liquido_total, p.diferenca_pct, coalesce(u.nome, 'Sistema'), p.pesado_em, c.nome
      from ilab.pesagens p
      join ilab.separacao_itens li on li.id = p.separacao_item_id and li.empresa_id = p.empresa_id
      join ilab.solicitacao_itens si on si.id = li.solicitacao_item_id and si.empresa_id = li.empresa_id
      join ilab.solicitacoes_material s on s.id = si.solicitacao_id and s.empresa_id = si.empresa_id
      join ilab.bens b on b.id = p.balanca_id and b.empresa_id = p.empresa_id
      left join ilab.usuarios u on u.id = p.pesado_por
      left join ilab.usuarios c on c.id = p.conferido_por
     where p.empresa_id = v_emp and li.lote_id = p_lote
     order by p.pesado_em desc;
end $$;
revoke execute on function ilab.pesagens_do_lote(uuid) from public, anon;
grant execute on function ilab.pesagens_do_lote(uuid) to authenticated;

create function ilab.exportar_pesagens(p_situacao text default null)
returns table (pesagem text, situacao text, solicitacao text, material text, lote text, balanca text, volume text, lacre text, bruto text,
               tara text, liquido text, quantidade_separada text, diferenca_pct text, pesado_por text, conferido_por text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('estoque.pesagem', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar pesagens.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.pesagem, x.volume), '[]'::jsonb) into v_n, v_dados
    from (select p.codigo as pesagem, p.situacao, s.codigo as solicitacao, m.codigo || ' - ' || m.descricao as material, l.numero_interno as lote,
                 b.codigo as balanca, v.numero::text as volume, v.lacre, trim_scale(v.bruto)::text as bruto, trim_scale(v.tara)::text as tara,
                 trim_scale(v.liquido)::text as liquido, trim_scale(p.quantidade_separada)::text as quantidade_separada,
                 coalesce(trim_scale(round(p.diferenca_pct, 2))::text, '') as diferenca_pct, coalesce(u.nome, '') as pesado_por, coalesce(c.nome, '') as conferido_por
            from ilab.pesagem_volumes v join ilab.pesagens p on p.id = v.pesagem_id and p.empresa_id = v.empresa_id
            join ilab.separacao_itens li on li.id = p.separacao_item_id and li.empresa_id = p.empresa_id
            join ilab.solicitacao_itens si on si.id = li.solicitacao_item_id and si.empresa_id = li.empresa_id
            join ilab.solicitacoes_material s on s.id = si.solicitacao_id and s.empresa_id = si.empresa_id
            join ilab.materiais m on m.id = si.material_id and m.empresa_id = si.empresa_id
            join ilab.lotes l on l.id = li.lote_id and l.empresa_id = li.empresa_id
            join ilab.bens b on b.id = p.balanca_id and b.empresa_id = p.empresa_id
            left join ilab.usuarios u on u.id = p.pesado_por
            left join ilab.usuarios c on c.id = p.conferido_por
           where v.empresa_id = v_emp and v.situacao = 'ativo' and (p_situacao is null or p.situacao = p_situacao)) x;
  perform ilab_interno.registrar_emissao('pesagens', 'exportacao', jsonb_build_object('situacao', p_situacao), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(pesagem text, situacao text, solicitacao text, material text, lote text, balanca text,
    volume text, lacre text, bruto text, tara text, liquido text, quantidade_separada text, diferenca_pct text, pesado_por text, conferido_por text);
end $$;
revoke execute on function ilab.exportar_pesagens(text) from public, anon;
grant execute on function ilab.exportar_pesagens(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 10. Colunas editáveis pelo cadastro (recria a lista da migração 47 com os campos novos)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site', 'matriz_id']
    when 'almoxarifados'          then array['nome', 'tipo', 'local_id']
    when 'enderecos_almoxarifado' then array['descricao', 'sigla', 'quarentena', 'refrigerado', 'controlado', 'umidade_controlada', 'refugo', 'condicao_armazenagem_id']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem_id', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante', 'exige_pesagem', 'diferenca_pesagem_pct']
    when 'funcoes_profissionais'  then array['codigo', 'descricao', 'pode_assinar']
    when 'grupos_usuarios'        then array['codigo', 'nome']
    when 'profissionais'          then array['codigo', 'nome', 'cpf', 'grupo_id', 'setor_id', 'usuario_id',
      'data_nascimento', 'sexo', 'mae', 'pai', 'naturalidade_uf', 'naturalidade_municipio_id',
      'identidade', 'orgao_emissor_id', 'data_emissao', 'identidade_profissional', 'orgao_classe_id',
      'tel1_ddi', 'tel1_ddd', 'tel1_numero', 'tel2_ddi', 'tel2_ddd', 'tel2_numero',
      'cel1_ddi', 'cel1_ddd', 'cel1_numero', 'cel1_operadora_id', 'cel2_ddi', 'cel2_ddd', 'cel2_numero', 'cel2_operadora_id',
      'email', 'pais_id', 'cep', 'logradouro', 'endereco_numero', 'complemento', 'uf', 'municipio_id', 'bairro',
      'codigo_postal', 'cidade', 'cargo', 'matricula', 'especializacao',
      'estado_civil', 'escolaridade_id', 'tipo_funcionario_id']
    when 'estrutura_organizacional' then array['codigo', 'nome', 'tipo', 'pai_id', 'responsavel_id']
    when 'centros_custo'          then array['codigo', 'descricao']
    when 'classificacoes_material' then array['codigo', 'nome', 'pai_id']
    when 'materiais_insumo'       then array['dcb', 'importado']
    when 'materiais_medicamento'  then array['notificacao_simplificada', 'registro_anvisa', 'registro_validade', 'validade_produto_meses',
      'classe_terapeutica', 'forma_farmaceutica', 'via_administracao', 'restricao_uso', 'destinacao', 'conservacao', 'composicao', 'gtin']
    when 'materiais_embalagem'    then array['acondicionamento', 'apresentacao']
    when 'materiais_fornecedores' then array['codigo_no_fornecedor']
    when 'condicoes_armazenagem'  then array['nome', 'temperatura_min', 'temperatura_max', 'umidade_max', 'proteger_luz', 'observacoes']
    when 'conversoes_unidade'     then array['fator', 'observacoes']
    -- mantido do banco real (migrações da base de conhecimento, feitas em outra linha de trabalho)
    when 'ambientes'              then array['codigo', 'nome', 'local_id', 'grau_microbiologico_id', 'grau_ar_id']
    when 'pontos_agua'            then array['codigo', 'nome', 'ambiente_id', 'tipo_agua_id']
    when 'bens'                   then array['descricao', 'patrimonio', 'modelo', 'numero_serie', 'categoria_id', 'fabricante_id', 'fabricante_outro',
      'fornecedor_id', 'local_id', 'mobilidade', 'capacidade_producao', 'data_fabricacao', 'data_inicio_operacao', 'data_fim_operacao']
    when 'categorias_bem'         then array['nome', 'e_balanca']
    when 'categorias_bem_manutencao' then array['categoria_id', 'tipo_manutencao_id']
    when 'bem_ambientes'          then array['bem_id', 'ambiente_id']
    when 'plano_contas'           then array['nome', 'operacao', 'taxa']
    when 'locais_fisicos'         then array['nome', 'unidade_id', 'centro_custo_id', 'responsavel_id']
    when 'motivos_movimentacao'   then array['codigo', 'nome', 'natureza']
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

notify pgrst, 'reload schema';
