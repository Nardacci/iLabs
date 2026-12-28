-- Migração 31: Configuração da Plataforma (parâmetros por empresa). Análise AR-CFG-01, decisões D-CFG-01 a 06 aprovadas em 29/12/2026.
-- APLICADA no Supabase em 29/12/2026, com autorização do responsável (nome lá: configuracao_da_plataforma).
--
--  1. ilab.parametros_catalogo: o que existe, com tipo, faixa, padrão e se é obrigatório (definido só por migração).
--  2. ilab.parametros_empresa: o valor de cada empresa; só as funções abaixo gravam; auditada.
--  3. ilab.salvar_parametros: grava várias mudanças juntas (tudo ou nada), com motivo; marca quando afrouxa o padrão.
--  4. ilab.listar_parametros, historico_do_parametro, exportar_parametros, valor_do_parametro (leitura única para os módulos).
--  5. ilab.registros_a_vencer_da_empresa: o aviso do registro ANVISA passa a usar o parâmetro (era 90 dias escritos na tela).

-- ---------------------------------------------------------------------------
-- 1. Catálogo
-- ---------------------------------------------------------------------------
create table ilab.parametros_catalogo (
  chave          text primary key check (chave ~ '^[a-z][a-z0-9_]{2,60}$'),
  aba            text not null check (aba in ('identidade', 'estoque')),
  grupo          text not null,
  rotulo         text not null,
  ajuda          text not null,
  tipo           text not null check (tipo in ('texto', 'inteiro', 'decimal', 'simnao', 'uf')),
  minimo         numeric,
  maximo         numeric,
  tamanho_max    integer check (tamanho_max > 0),
  obrigatorio    boolean not null default false,      -- a empresa precisa definir; vazio bloqueia o uso
  padrao         text,
  valor_rigoroso text,                                -- o valor mais seguro: sair dele é "afrouxar"
  nao_apagavel   boolean not null default false,
  usado_por      text,
  ordem          integer not null,
  descontinuado  boolean not null default false,
  check (not obrigatorio or padrao is null)           -- número da empresa não tem padrão inventado
);
alter table ilab.parametros_catalogo enable row level security;
create policy parametros_catalogo_sel on ilab.parametros_catalogo for select to authenticated using (true);

insert into ilab.parametros_catalogo
  (chave, aba, grupo, rotulo, ajuda, tipo, minimo, maximo, tamanho_max, obrigatorio, padrao, valor_rigoroso, nao_apagavel, usado_por, ordem) values
  ('nome_exibicao', 'identidade', 'Empresa', 'Nome de exibição',
   'Aparece nos relatórios e nos cabeçalhos. O nome oficial e o CNPJ ficam em Pessoas jurídicas.',
   'texto', null, null, 100, true, null, null, true, 'Todos os módulos', 10),
  ('sigla', 'identidade', 'Empresa', 'Sigla',
   'Abreviação da empresa, usada em etiquetas e relatórios.',
   'texto', null, null, 20, false, null, null, false, 'Todos os módulos', 20),
  ('cidade_padrao', 'identidade', 'Endereços', 'Cidade padrão',
   'Só sugere a cidade nos formulários de endereço; a pessoa pode trocar.',
   'texto', null, null, 100, false, null, null, false, 'Formulários de endereço', 30),
  ('uf_padrao', 'identidade', 'Endereços', 'UF padrão',
   'Só sugere o estado nos formulários de endereço; a pessoa pode trocar.',
   'uf', null, null, null, false, null, null, false, 'Formulários de endereço', 40),

  ('fefo_exige_justificativa', 'estoque', 'Saída de lotes', 'Exigir justificativa ao usar lote que não é o que vence primeiro',
   'O sistema sugere o lote que vence primeiro e aceita outro. Ligado, a escolha de outro lote pede justificativa.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque (saída e separação)', 110),
  ('reserva_desde_aprovacao', 'estoque', 'Saída de lotes', 'O pedido reserva o lote desde a aprovação',
   'Ligado, o saldo fica reservado quando o pedido é aprovado. Desligado, só quando começa a separação.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque (pedidos)', 120),
  ('bloqueia_capacidade_endereco', 'estoque', 'Armazenagem', 'Bloquear entrada que passa da capacidade do endereço',
   'Ligado, a entrada que passa da capacidade é recusada; a exceção exige justificativa assinada.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque (movimentação)', 130),
  ('reanalise_bloqueia_saldo_inteiro', 'estoque', 'Qualidade', 'Reanálise bloqueia o saldo inteiro do lote',
   'Ligado, o lote em reanálise fica bloqueado por inteiro. Desligado, só o saldo ainda não usado.',
   'simnao', null, null, null, false, 'true', 'true', false, 'Estoque e Controle da Qualidade', 140),
  ('prazo_estorno_horas', 'estoque', 'Movimentações', 'Prazo máximo para estornar uma movimentação (horas)',
   'Depois deste prazo a movimentação não pode mais ser estornada. A empresa precisa definir.',
   'inteiro', 1, 8760, null, true, null, null, false, 'Estoque (estorno)', 150),
  ('limite_divergencia_inventario_pct', 'estoque', 'Inventário', 'Divergência do inventário que exige aprovação da Qualidade (%)',
   'Acima deste percentual, o ajuste do inventário só vale com aprovação da Qualidade. A empresa precisa definir.',
   'decimal', 0, 100, null, true, null, null, false, 'Estoque (inventário)', 160),
  ('validade_kit_dias', 'estoque', 'Pesagem e kits', 'Validade padrão de um kit de pesagem (dias)',
   'Prazo que um kit montado pode esperar antes de ser usado. A empresa precisa definir.',
   'inteiro', 1, 3650, null, true, null, null, false, 'Produção (kits)', 170),
  ('margem_remessa_pct', 'estoque', 'Remessa', 'Margem de tolerância na remessa (%)',
   'Diferença aceita entre o pedido e o que foi remetido. A empresa precisa definir.',
   'decimal', 0, 100, null, true, null, null, false, 'Estoque (remessa)', 180),
  ('dias_aviso_registro_anvisa', 'estoque', 'Avisos', 'Avisar registro na ANVISA a vencer com antecedência de (dias)',
   'Quantos dias antes do vencimento o registro aparece no aviso da lista de Materiais.',
   'inteiro', 1, 730, null, false, '90', null, false, 'Material', 190),
  ('dias_aviso_reteste', 'estoque', 'Avisos', 'Avisar reanálise (reteste) a vencer com antecedência de (dias)',
   'Quantos dias antes da data de reteste o lote entra no aviso. A empresa precisa definir.',
   'inteiro', 1, 730, null, true, null, null, false, 'Central de Notificações', 200);

-- ---------------------------------------------------------------------------
-- 2. Valores da empresa
-- ---------------------------------------------------------------------------
create table ilab.parametros_empresa (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  chave          text not null references ilab.parametros_catalogo (chave),
  valor          text,
  afrouxou       boolean not null default false,      -- a última mudança saiu do valor mais rigoroso
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  unique (empresa_id, chave)
);
create trigger parametros_empresa_carimbo before update on ilab.parametros_empresa
  for each row execute function ilab_interno.carimbar();
create trigger parametros_empresa_auditoria after insert or update or delete on ilab.parametros_empresa
  for each row execute function ilab_interno.registrar_auditoria();
alter table ilab.parametros_empresa enable row level security;
create policy parametros_empresa_sel on ilab.parametros_empresa for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode('cadastros.parametros', 'consultar'));

grant select on ilab.parametros_catalogo, ilab.parametros_empresa to authenticated;
revoke all on ilab.parametros_catalogo, ilab.parametros_empresa from anon;
revoke insert, update, delete, truncate on ilab.parametros_catalogo, ilab.parametros_empresa from authenticated;
grant all on ilab.parametros_catalogo, ilab.parametros_empresa to service_role;

insert into ilab.funcoes (chave, modulo, nome) values
  ('cadastros.parametros', 'Cadastros', 'Configuração da Plataforma');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, 'cadastros.parametros', true, false, true, false, true, true
    from ilab.perfis p where p.nome = 'Administrador'
  on conflict do nothing;

-- O nome de exibição das empresas que já existem parte do nome cadastrado.
insert into ilab.parametros_empresa (empresa_id, chave, valor)
  select e.id, 'nome_exibicao', left(e.nome, 100) from ilab.empresas e;

-- ---------------------------------------------------------------------------
-- 3. Conferência de tipo e faixa (o banco confere em toda gravação)
-- ---------------------------------------------------------------------------
create function ilab_interno.validar_valor_parametro(c ilab.parametros_catalogo, p_valor text)
returns text language plpgsql set search_path = '' as $$
declare v text := nullif(btrim(coalesce(p_valor, '')), ''); n numeric;
begin
  if v is null then return null; end if;
  case c.tipo
    when 'texto' then
      if c.tamanho_max is not null and length(v) > c.tamanho_max then
        raise exception 'O valor de «%» passa de % caracteres.', c.rotulo, c.tamanho_max;
      end if;
      return v;
    when 'inteiro' then
      if v !~ '^-?[0-9]{1,9}$' then raise exception 'Informe um número inteiro em «%».', c.rotulo; end if;
      n := v::numeric;
    when 'decimal' then
      v := replace(v, ',', '.');
      if v !~ '^-?[0-9]{1,9}(\.[0-9]{1,4})?$' then raise exception 'Informe um número em «%» (até 4 casas decimais).', c.rotulo; end if;
      n := v::numeric;
    when 'simnao' then
      if lower(v) in ('true', 'sim', '1') then return 'true'; end if;
      if lower(v) in ('false', 'nao', 'não', '0') then return 'false'; end if;
      raise exception 'Informe Sim ou Não em «%».', c.rotulo;
    when 'uf' then
      v := upper(v);
      if not exists (select 1 from ilab.ufs u where u.sigla = v) then raise exception 'UF inválida em «%».', c.rotulo; end if;
      return v;
  end case;
  if (c.minimo is not null and n < c.minimo) or (c.maximo is not null and n > c.maximo) then
    raise exception 'Valor fora da faixa permitida em «%» (% a %).', c.rotulo, coalesce(c.minimo::text, '...'), coalesce(c.maximo::text, '...');
  end if;
  return trim_scale(n)::text;
end $$;
revoke execute on function ilab_interno.validar_valor_parametro(ilab.parametros_catalogo, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Gravação tudo ou nada, com motivo
-- ---------------------------------------------------------------------------
create function ilab.salvar_parametros(p_valores jsonb, p_motivo text, p_lido_em timestamptz default null)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_emp    uuid := ilab_interno.empresa_atual();
  v_chave  text;
  v_bruto  jsonb;
  c        ilab.parametros_catalogo;
  v_novo   text;
  v_atual  text;
  v_quando timestamptz;
  v_tem    boolean;
  v_antes  text;
  v_depois text;
  v_afrouxou boolean;
  v_n      integer := 0;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.parametros', 'alterar') then
    raise exception 'Sem permissão para alterar a configuração.';
  end if;
  if p_valores is null or jsonb_typeof(p_valores) <> 'object' or p_valores = '{}'::jsonb then
    raise exception 'Informe os valores a gravar.';
  end if;
  perform ilab_interno.definir_motivo(ilab_interno.exigir_motivo(p_motivo));
  for v_chave, v_bruto in select key, value from jsonb_each(p_valores) loop
    select * into c from ilab.parametros_catalogo where chave = v_chave and not descontinuado;
    if not found then raise exception 'O parâmetro "%" não existe.', v_chave; end if;
    v_novo := ilab_interno.validar_valor_parametro(c,
      case when jsonb_typeof(v_bruto) = 'null' then null else v_bruto #>> '{}' end);
    if c.nao_apagavel and v_novo is null then
      raise exception 'O parâmetro «%» não pode ficar vazio.', c.rotulo;
    end if;
    select valor, atualizado_em, true into v_atual, v_quando, v_tem
      from ilab.parametros_empresa where empresa_id = v_emp and chave = v_chave;
    v_tem := coalesce(v_tem, false);
    if v_tem and v_novo is not distinct from v_atual then continue; end if;
    if not v_tem and v_novo is null then continue; end if;
    if v_tem and p_lido_em is not null and v_quando > p_lido_em then
      raise exception 'O valor de «%» mudou desde que você abriu a tela. Recarregue e confira.', c.rotulo;
    end if;
    v_antes  := coalesce(v_atual, c.padrao);
    v_depois := coalesce(v_novo, c.padrao);
    v_afrouxou := c.valor_rigoroso is not null and v_antes is not distinct from c.valor_rigoroso
                  and v_depois is distinct from c.valor_rigoroso;
    insert into ilab.parametros_empresa (empresa_id, chave, valor, afrouxou)
      values (v_emp, v_chave, v_novo, v_afrouxou)
      on conflict (empresa_id, chave) do update set valor = excluded.valor, afrouxou = excluded.afrouxou;
    v_n := v_n + 1;
  end loop;
  if v_n = 0 then raise exception 'Nada mudou.'; end if;
  perform ilab_interno.definir_motivo('');
  return v_n;
end $$;
revoke execute on function ilab.salvar_parametros(jsonb, text, timestamptz) from public, anon;
grant execute on function ilab.salvar_parametros(jsonb, text, timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Leitura: lista para a tela, histórico, exportação e valor para os módulos
-- ---------------------------------------------------------------------------
create function ilab.listar_parametros()
returns table (chave text, aba text, grupo text, rotulo text, ajuda text, tipo text, minimo numeric, maximo numeric,
               tamanho_max integer, obrigatorio boolean, padrao text, valor_rigoroso text, usado_por text, ordem integer,
               valor text, definido boolean, diferente_do_padrao boolean, afrouxou boolean, atualizado_em timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.parametros', 'consultar') then
    raise exception 'Sem permissão para ver a configuração.';
  end if;
  return query
    select c.chave, c.aba, c.grupo, c.rotulo, c.ajuda, c.tipo, c.minimo, c.maximo, c.tamanho_max, c.obrigatorio,
           c.padrao, c.valor_rigoroso, c.usado_por, c.ordem,
           pe.valor,
           coalesce(pe.valor, c.padrao) is not null,
           coalesce(pe.valor, c.padrao) is distinct from c.padrao,
           coalesce(pe.afrouxou, false),
           pe.atualizado_em
      from ilab.parametros_catalogo c
      left join ilab.parametros_empresa pe on pe.chave = c.chave and pe.empresa_id = v_emp
     where not c.descontinuado
     order by c.ordem;
end $$;
revoke execute on function ilab.listar_parametros() from public, anon;
grant execute on function ilab.listar_parametros() to authenticated;

create function ilab.historico_do_parametro(p_chave text)
returns table (em timestamptz, quem text, antes text, depois text, afrouxou boolean, motivo text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.parametros', 'historico') then
    raise exception 'Sem permissão para ver o histórico.';
  end if;
  return query
    select a.em, coalesce(u.nome, 'Sistema'), a.antes ->> 'valor', a.depois ->> 'valor',
           coalesce((a.depois ->> 'afrouxou')::boolean, false), a.motivo
      from ilab.auditoria a
      join ilab.parametros_empresa pe on pe.id::text = a.registro_id and pe.empresa_id = v_emp
      left join ilab.usuarios u on u.id = a.usuario_id
     where a.tabela = 'parametros_empresa' and a.empresa_id = v_emp and pe.chave = p_chave
     order by a.em desc, a.id desc;
end $$;
revoke execute on function ilab.historico_do_parametro(text) from public, anon;
grant execute on function ilab.historico_do_parametro(text) to authenticated;

create function ilab.exportar_parametros()
returns table (aba text, grupo text, parametro text, valor text, padrao text, situacao text, usado_por text)
language plpgsql security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual(); v_n integer; v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.parametros', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar a configuração.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.ordem), '[]'::jsonb) into v_n, v_dados
    from (select c.ordem, case c.aba when 'identidade' then 'Identidade' else 'Estoque e qualidade' end as aba,
                 c.grupo, c.rotulo as parametro,
                 case c.tipo when 'simnao' then case coalesce(pe.valor, c.padrao) when 'true' then 'Sim' when 'false' then 'Não' end
                             else coalesce(pe.valor, c.padrao, '') end as valor,
                 case c.tipo when 'simnao' then case c.padrao when 'true' then 'Sim' when 'false' then 'Não' else '' end
                             else coalesce(c.padrao, '') end as padrao,
                 case when coalesce(pe.valor, c.padrao) is null then 'Não definido'
                      when coalesce(pe.valor, c.padrao) is distinct from c.padrao then 'Diferente do padrão'
                      else 'Padrão' end as situacao,
                 coalesce(c.usado_por, '') as usado_por
            from ilab.parametros_catalogo c
            left join ilab.parametros_empresa pe on pe.chave = c.chave and pe.empresa_id = v_emp
           where not c.descontinuado) b;
  perform ilab_interno.registrar_emissao('parametros_empresa', 'exportacao', '{}'::jsonb, v_n);
  return query select t.aba, t.grupo, t.parametro, t.valor, t.padrao, t.situacao, t.usado_por
    from jsonb_to_recordset(v_dados) as t(aba text, grupo text, parametro text, valor text, padrao text, situacao text, usado_por text);
end $$;
revoke execute on function ilab.exportar_parametros() from public, anon;
grant execute on function ilab.exportar_parametros() to authenticated;

-- Leitura única para os módulos: valor da empresa ou padrão; obrigatório vazio recusa com mensagem clara.
create function ilab_interno.valor_do_parametro(p_empresa uuid, p_chave text) returns text
language plpgsql security definer set search_path = '' as $$
declare c ilab.parametros_catalogo; v text;
begin
  select * into c from ilab.parametros_catalogo where chave = p_chave;
  if not found then raise exception 'O parâmetro "%" não existe.', p_chave; end if;
  select pe.valor into v from ilab.parametros_empresa pe where pe.empresa_id = p_empresa and pe.chave = p_chave;
  v := coalesce(v, c.padrao);
  if v is null and c.obrigatorio then
    raise exception 'Defina «%» em Configuração antes de usar esta função.', c.rotulo;
  end if;
  return v;
end $$;
revoke execute on function ilab_interno.valor_do_parametro(uuid, text) from public, anon, authenticated;

create function ilab.valor_do_parametro(p_chave text) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if ilab_interno.empresa_atual() is null then raise exception 'Sem permissão.'; end if;
  return ilab_interno.valor_do_parametro(ilab_interno.empresa_atual(), p_chave);
end $$;
revoke execute on function ilab.valor_do_parametro(text) from public, anon;
grant execute on function ilab.valor_do_parametro(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. O aviso do registro ANVISA passa a usar o parâmetro da empresa
-- ---------------------------------------------------------------------------
create function ilab.registros_a_vencer_da_empresa()
returns table (material_id uuid, codigo text, descricao text, registro_anvisa text, registro_validade date, dias_restantes integer)
language sql stable security invoker set search_path = '' as $$
  select * from ilab.registros_a_vencer(ilab.valor_do_parametro('dias_aviso_registro_anvisa')::integer)
$$;
revoke execute on function ilab.registros_a_vencer_da_empresa() from public, anon;
grant execute on function ilab.registros_a_vencer_da_empresa() to authenticated;

notify pgrst, 'reload schema';
