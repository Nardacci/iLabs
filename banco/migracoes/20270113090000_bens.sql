-- Migração 44: Bens (equipamento, instrumento, utensílio, utilidade), categorias e ligação com ambientes, Principal fatia P3.
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md).
-- Análise AR-BEM-01, decisões D-BEM-01 a 09 aprovadas em 31/12/2026.
--
--  1. ilab.categorias_bem (nome, tipo de bem) e ilab.categorias_bem_manutencao (manutenções exigidas, da lista Tipo de manutenção).
--  2. ilab.bens: um cadastro para os quatro tipos. Código (TAG) obrigatório, único e imutável; tipo imutável; fabricante cadastrado
--     ou nome livre (nunca os dois); fornecedor cadastrado; móvel/fixo só em equipamento e instrumento; capacidade só no equipamento;
--     datas conferidas; categoria ativa do mesmo tipo.
--  3. ilab.bem_ambientes: o bem em vários ambientes; liga, desliga (inativa, com motivo) e religa (reativa); o histórico fica.
--  4. Inativar um ambiente passa a ser recusado também com bem ativo ligado (estende a regra da migração 43).
--  5. manutencoes_exigidas_do_bem (o bem herda da categoria) e exportação de bens e de categorias.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table ilab.categorias_bem (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  nome           text not null check (char_length(btrim(nome)) between 1 and 100),
  tipo_bem       text not null check (tipo_bem in ('equipamento', 'instrumento', 'utensilio', 'utilidade')),
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id)
);
create unique index categorias_bem_nome_vivo on ilab.categorias_bem (empresa_id, tipo_bem, lower(btrim(nome))) where situacao <> 'excluido';

create table ilab.categorias_bem_manutencao (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references ilab.empresas (id),
  categoria_id        uuid not null,
  tipo_manutencao_id  uuid not null,
  situacao            text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo               boolean generated always as (situacao = 'ativo') stored,
  criado_em           timestamptz not null default now(),
  criado_por          uuid default auth.uid(),
  atualizado_em       timestamptz,
  atualizado_por      uuid,
  unique (id, empresa_id),
  foreign key (categoria_id, empresa_id) references ilab.categorias_bem (id, empresa_id),
  foreign key (tipo_manutencao_id, empresa_id) references ilab.lista_valores (id, empresa_id)
);
create unique index categorias_bem_manutencao_par on ilab.categorias_bem_manutencao (categoria_id, tipo_manutencao_id) where situacao <> 'excluido';

create table ilab.bens (
  id                    uuid primary key default gen_random_uuid(),
  empresa_id            uuid not null references ilab.empresas (id),
  tipo                  text not null check (tipo in ('equipamento', 'instrumento', 'utensilio', 'utilidade')),
  codigo                text not null,
  descricao             text not null check (char_length(btrim(descricao)) between 1 and 255),
  patrimonio            text check (patrimonio is null or char_length(patrimonio) <= 30),
  modelo                text check (modelo is null or char_length(modelo) <= 30),
  numero_serie          text check (numero_serie is null or char_length(numero_serie) <= 30),
  categoria_id          uuid,
  fabricante_id         uuid,
  fabricante_outro      text check (fabricante_outro is null or char_length(fabricante_outro) <= 255),
  fornecedor_id         uuid,
  local_id              uuid,
  mobilidade            text check (mobilidade is null or mobilidade in ('movel', 'fixo')),
  capacidade_producao   text check (capacidade_producao is null or char_length(capacidade_producao) <= 255),
  data_fabricacao       date,
  data_inicio_operacao  date,
  data_fim_operacao     date,
  situacao              text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo                 boolean generated always as (situacao = 'ativo') stored,
  criado_em             timestamptz not null default now(),
  criado_por            uuid default auth.uid(),
  atualizado_em         timestamptz,
  atualizado_por        uuid,
  unique (id, empresa_id),
  foreign key (categoria_id, empresa_id) references ilab.categorias_bem (id, empresa_id),
  foreign key (fabricante_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (fornecedor_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  foreign key (local_id, empresa_id) references ilab.estrutura_organizacional (id, empresa_id)
);
create unique index bens_codigo_vivo on ilab.bens (empresa_id, upper(codigo)) where situacao <> 'excluido';
create index bens_categoria on ilab.bens (categoria_id) where categoria_id is not null;

create table ilab.bem_ambientes (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references ilab.empresas (id),
  bem_id         uuid not null,
  ambiente_id    uuid not null,
  situacao       text not null default 'ativo' check (situacao in ('ativo', 'inativo', 'excluido')),
  ativo          boolean generated always as (situacao = 'ativo') stored,
  criado_em      timestamptz not null default now(),
  criado_por     uuid default auth.uid(),
  atualizado_em  timestamptz,
  atualizado_por uuid,
  unique (id, empresa_id),
  foreign key (bem_id, empresa_id) references ilab.bens (id, empresa_id),
  foreign key (ambiente_id, empresa_id) references ilab.ambientes (id, empresa_id)
);
create unique index bem_ambientes_par on ilab.bem_ambientes (bem_id, ambiente_id) where situacao <> 'excluido';
create index bem_ambientes_ambiente on ilab.bem_ambientes (ambiente_id);

-- ---------------------------------------------------------------------------
-- 2. Regras conferidas em toda gravação
-- ---------------------------------------------------------------------------
create function ilab_interno.validar_categoria_bem() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.nome := btrim(coalesce(new.nome, ''));
  if new.nome = '' then raise exception 'Informe o nome da categoria.'; end if;
  if char_length(new.nome) > 100 then raise exception 'O nome da categoria aceita até 100 caracteres.'; end if;
  if tg_op = 'UPDATE' and new.tipo_bem is distinct from old.tipo_bem then
    raise exception 'O tipo de bem de uma categoria não muda. Inative esta e cadastre outra.';
  end if;
  if new.situacao <> 'excluido' and exists (select 1 from ilab.categorias_bem c where c.empresa_id = new.empresa_id
       and c.tipo_bem = new.tipo_bem and lower(btrim(c.nome)) = lower(new.nome) and c.situacao <> 'excluido' and c.id is distinct from new.id) then
    raise exception 'Já existe uma categoria com este nome.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_categoria_bem() from public, anon, authenticated;

create function ilab_interno.validar_manutencao_da_categoria() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  if tg_op = 'UPDATE' and (new.categoria_id is distinct from old.categoria_id or new.tipo_manutencao_id is distinct from old.tipo_manutencao_id) then
    raise exception 'A categoria e a manutenção não mudam. Inative esta e cadastre outra.';
  end if;
  if tg_op = 'INSERT' or (new.situacao = 'ativo' and old.situacao is distinct from 'ativo') then
    select c.situacao into v_sit from ilab.categorias_bem c where c.id = new.categoria_id and c.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'A categoria deve existir e estar ativa.'; end if;
    perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.tipo_manutencao_id, 'tipo_manutencao');
  end if;
  if tg_op = 'INSERT' and exists (select 1 from ilab.categorias_bem_manutencao m where m.categoria_id = new.categoria_id
       and m.tipo_manutencao_id = new.tipo_manutencao_id and m.situacao <> 'excluido') then
    raise exception 'Esta manutenção já está na categoria (se foi desfeita, reative-a).';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_manutencao_da_categoria() from public, anon, authenticated;

create function ilab_interno.validar_bem() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text; v_tipo text; v_papeis text[];
begin
  new.codigo := upper(btrim(coalesce(new.codigo, '')));
  new.descricao := btrim(coalesce(new.descricao, ''));
  new.patrimonio := nullif(btrim(coalesce(new.patrimonio, '')), '');
  new.modelo := nullif(btrim(coalesce(new.modelo, '')), '');
  new.numero_serie := nullif(btrim(coalesce(new.numero_serie, '')), '');
  new.fabricante_outro := nullif(btrim(coalesce(new.fabricante_outro, '')), '');
  new.capacidade_producao := nullif(btrim(coalesce(new.capacidade_producao, '')), '');
  if new.codigo !~ '^[A-Z0-9._-]{1,30}$' then
    raise exception 'O código do bem deve ter de 1 a 30 letras, números, ponto, hífen ou sublinhado.';
  end if;
  if new.descricao = '' then raise exception 'Informe a descrição do bem.'; end if;
  if tg_op = 'UPDATE' and (new.codigo is distinct from old.codigo or new.tipo is distinct from old.tipo) then
    raise exception 'O código e o tipo do bem não mudam depois de criados.';
  end if;
  if new.situacao <> 'excluido' and exists (select 1 from ilab.bens b where b.empresa_id = new.empresa_id
       and upper(b.codigo) = new.codigo and b.situacao <> 'excluido' and b.id is distinct from new.id) then
    raise exception 'Já existe um bem com este código.';
  end if;
  -- fabricante: cadastrado ou nome livre, nunca os dois
  if new.fabricante_id is not null and new.fabricante_outro is not null then
    raise exception 'Informe o fabricante cadastrado ou o nome de outro fabricante, não os dois.';
  end if;
  if new.fabricante_id is not null and (tg_op = 'INSERT' or new.fabricante_id is distinct from old.fabricante_id) then
    select p.situacao, p.tipos into v_sit, v_papeis from ilab.pessoas_juridicas p where p.id = new.fabricante_id and p.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' or not ('fabricante' = any (coalesce(v_papeis, '{}'))) then
      raise exception 'O fabricante escolhido não existe, não tem esse papel ou está inativo.';
    end if;
  end if;
  if new.fornecedor_id is not null and (tg_op = 'INSERT' or new.fornecedor_id is distinct from old.fornecedor_id) then
    select p.situacao, p.tipos into v_sit, v_papeis from ilab.pessoas_juridicas p where p.id = new.fornecedor_id and p.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' or not ('fornecedor' = any (coalesce(v_papeis, '{}'))) then
      raise exception 'O fornecedor escolhido não existe, não tem esse papel ou está inativo.';
    end if;
  end if;
  -- móvel ou fixo: só equipamento e instrumento (e obrigatório neles)
  if new.tipo in ('equipamento', 'instrumento') then
    if new.mobilidade is null then raise exception 'Informe se o bem é móvel ou fixo.'; end if;
  elsif new.mobilidade is not null then
    raise exception 'Este campo não se aplica a este tipo de bem (móvel ou fixo).';
  end if;
  if new.capacidade_producao is not null and new.tipo <> 'equipamento' then
    raise exception 'Este campo não se aplica a este tipo de bem (capacidade de produção).';
  end if;
  -- datas
  if new.data_fabricacao > current_date or new.data_inicio_operacao > current_date or new.data_fim_operacao > current_date then
    raise exception 'A data não pode estar no futuro.';
  end if;
  if (new.data_fabricacao is not null and new.data_inicio_operacao is not null and new.data_fabricacao > new.data_inicio_operacao)
     or (new.data_inicio_operacao is not null and new.data_fim_operacao is not null and new.data_inicio_operacao > new.data_fim_operacao) then
    raise exception 'A fabricação não pode ser depois do início de operação; o início não pode ser depois do fim.';
  end if;
  -- categoria: ativa e do mesmo tipo
  if new.categoria_id is not null and (tg_op = 'INSERT' or new.categoria_id is distinct from old.categoria_id) then
    select c.situacao, c.tipo_bem into v_sit, v_tipo from ilab.categorias_bem c where c.id = new.categoria_id and c.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' or v_tipo is distinct from new.tipo then
      raise exception 'A categoria escolhida não existe, está inativa ou é de outro tipo de bem.';
    end if;
  end if;
  if new.local_id is not null and (tg_op = 'INSERT' or new.local_id is distinct from old.local_id) then
    select e.situacao into v_sit from ilab.estrutura_organizacional e where e.id = new.local_id and e.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'A localização escolhida não existe ou está inativa.'; end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_bem() from public, anon, authenticated;

create function ilab_interno.validar_bem_ambiente() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  if tg_op = 'UPDATE' and (new.bem_id is distinct from old.bem_id or new.ambiente_id is distinct from old.ambiente_id) then
    raise exception 'O bem e o ambiente de uma ligação não mudam. Desligue esta e crie outra.';
  end if;
  if tg_op = 'INSERT' and exists (select 1 from ilab.bem_ambientes l where l.bem_id = new.bem_id and l.ambiente_id = new.ambiente_id
       and l.situacao <> 'excluido') then
    raise exception 'O bem já está ligado a este ambiente (se a ligação foi desfeita, reative-a).';
  end if;
  if tg_op = 'INSERT' or (new.situacao = 'ativo' and old.situacao is distinct from 'ativo') then
    select b.situacao into v_sit from ilab.bens b where b.id = new.bem_id and b.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'O bem deve existir e estar ativo.'; end if;
    select a.situacao into v_sit from ilab.ambientes a where a.id = new.ambiente_id and a.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'O ambiente deve existir e estar ativo.'; end if;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_bem_ambiente() from public, anon, authenticated;

-- inativar ambiente: agora também recusa com bem ativo ligado
create or replace function ilab_interno.validar_ambiente() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sit text;
begin
  new.codigo := upper(btrim(coalesce(new.codigo, '')));
  new.nome := btrim(coalesce(new.nome, ''));
  if new.codigo !~ '^[A-Z0-9._-]{1,20}$' then
    raise exception 'O código do ambiente deve ter de 1 a 20 letras, números, ponto, hífen ou sublinhado.';
  end if;
  if new.nome = '' then raise exception 'Informe o nome do ambiente.'; end if;
  if char_length(new.nome) > 120 then raise exception 'O nome do ambiente aceita até 120 caracteres.'; end if;
  if tg_op = 'UPDATE' and new.codigo is distinct from old.codigo then
    raise exception 'O código não pode ser alterado depois de criado.';
  end if;
  if new.situacao <> 'excluido' then
    if exists (select 1 from ilab.ambientes a where a.empresa_id = new.empresa_id and upper(a.codigo) = new.codigo
                and a.situacao <> 'excluido' and a.id is distinct from new.id) then
      raise exception 'Já existe um ambiente com este código.';
    end if;
    if exists (select 1 from ilab.ambientes a where a.empresa_id = new.empresa_id and a.local_id = new.local_id
                and lower(btrim(a.nome)) = lower(new.nome) and a.situacao <> 'excluido' and a.id is distinct from new.id) then
      raise exception 'Já existe um ambiente com este nome nesta localização.';
    end if;
  end if;
  if tg_op = 'INSERT' or new.local_id is distinct from old.local_id then
    select e.situacao into v_sit from ilab.estrutura_organizacional e where e.id = new.local_id and e.empresa_id = new.empresa_id;
    if v_sit is distinct from 'ativo' then raise exception 'A localização escolhida não existe ou está inativa.'; end if;
  end if;
  if new.grau_microbiologico_id is not null and (tg_op = 'INSERT' or new.grau_microbiologico_id is distinct from old.grau_microbiologico_id) then
    perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.grau_microbiologico_id, 'grau_contaminacao');
  end if;
  if new.grau_ar_id is not null and (tg_op = 'INSERT' or new.grau_ar_id is distinct from old.grau_ar_id) then
    perform ilab_interno.conferir_valor_de_lista(new.empresa_id, new.grau_ar_id, 'grau_contaminacao');
  end if;
  if tg_op = 'UPDATE' and old.situacao = 'ativo' and new.situacao <> 'ativo'
     and exists (select 1 from ilab.pontos_agua p where p.ambiente_id = new.id and p.situacao = 'ativo') then
    raise exception 'Não é possível inativar: há pontos de água ativos neste ambiente.';
  end if;
  if tg_op = 'UPDATE' and old.situacao = 'ativo' and new.situacao <> 'ativo'
     and exists (select 1 from ilab.bem_ambientes l join ilab.bens b on b.id = l.bem_id
                  where l.ambiente_id = new.id and l.situacao = 'ativo' and b.situacao = 'ativo') then
    raise exception 'Não é possível inativar: há bens ativos ligados a este ambiente.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_ambiente() from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- 3. Gatilhos comuns, funções de acesso e proteção por empresa
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['categorias_bem', 'categorias_bem_manutencao', 'bens', 'bem_ambientes'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before insert or update on ilab.%I for each row execute function ilab_interno.guardar_situacao()', t || '_guarda_situacao', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.exigir_motivo_na_alteracao()', t || '_motivo_na_alteracao', t);
  end loop;
end $$;
create trigger categorias_bem_valida before insert or update on ilab.categorias_bem
  for each row execute function ilab_interno.validar_categoria_bem();
create trigger categorias_bem_manutencao_valida before insert or update on ilab.categorias_bem_manutencao
  for each row execute function ilab_interno.validar_manutencao_da_categoria();
create trigger bens_valida before insert or update on ilab.bens
  for each row execute function ilab_interno.validar_bem();
create trigger bem_ambientes_valida before insert or update on ilab.bem_ambientes
  for each row execute function ilab_interno.validar_bem_ambiente();

insert into ilab.funcoes (chave, modulo, nome) values
  ('cadastros.bens', 'Cadastros', 'Bens (equipamentos, instrumentos, utensílios e utilidades)'),
  ('cadastros.categorias_bem', 'Cadastros', 'Categorias de bens');
insert into ilab.perfil_funcoes (perfil_id, funcao_chave, consultar, incluir, alterar, excluir, imprimir, consultar_historico)
  select p.id, f.chave, true, true, true, false, true, true
    from ilab.perfis p cross join (values ('cadastros.bens'), ('cadastros.categorias_bem')) f(chave)
   where p.nome = 'Administrador'
  on conflict do nothing;

call ilab_interno.proteger_tabela('categorias_bem', 'cadastros.categorias_bem');
call ilab_interno.proteger_tabela('categorias_bem_manutencao', 'cadastros.categorias_bem');
call ilab_interno.proteger_tabela('bens', 'cadastros.bens');
call ilab_interno.proteger_tabela('bem_ambientes', 'cadastros.bens');
grant select, insert, update on ilab.categorias_bem, ilab.categorias_bem_manutencao, ilab.bens, ilab.bem_ambientes to authenticated;
revoke delete, truncate on ilab.categorias_bem, ilab.categorias_bem_manutencao, ilab.bens, ilab.bem_ambientes from authenticated, anon;
grant all on ilab.categorias_bem, ilab.categorias_bem_manutencao, ilab.bens, ilab.bem_ambientes to service_role;

-- ---------------------------------------------------------------------------
-- 4. O que o bem herda da categoria; exportações
-- ---------------------------------------------------------------------------
create function ilab.manutencoes_exigidas_do_bem(p_bem uuid)
returns table (id uuid, codigo text, nome text)
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.bens', 'consultar') then
    raise exception 'Você não tem permissão para consultar bens.';
  end if;
  return query
    select v.id, v.codigo, v.nome
      from ilab.bens b
      join ilab.categorias_bem_manutencao m on m.categoria_id = b.categoria_id and m.situacao = 'ativo'
      join ilab.lista_valores v on v.id = m.tipo_manutencao_id
     where b.id = p_bem and b.empresa_id = v_emp
     order by v.ordem, v.nome;
end $$;
revoke execute on function ilab.manutencoes_exigidas_do_bem(uuid) from public, anon;
grant execute on function ilab.manutencoes_exigidas_do_bem(uuid) to authenticated;

create function ilab.exportar_bens(p_busca text default null, p_situacoes text[] default null, p_tipo text default null, p_categoria uuid default null)
returns table (tipo text, codigo text, descricao text, patrimonio text, modelo text, numero_serie text, categoria text, fabricante text,
               fornecedor text, mobilidade text, ambientes text, sem_ambiente text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.bens', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar bens.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  if p_tipo is not null and p_tipo not in ('equipamento', 'instrumento', 'utensilio', 'utilidade') then raise exception 'Tipo de bem inválido.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.tipo, x.codigo), '[]'::jsonb) into v_n, v_dados
    from (
      select b.tipo, b.codigo, b.descricao, coalesce(b.patrimonio, '') as patrimonio, coalesce(b.modelo, '') as modelo,
             coalesce(b.numero_serie, '') as numero_serie, coalesce(c.nome, '') as categoria,
             coalesce(f.razao_social, b.fabricante_outro, '') as fabricante, coalesce(fo.razao_social, '') as fornecedor,
             case b.mobilidade when 'movel' then 'Móvel' when 'fixo' then 'Fixo' else '' end as mobilidade,
             coalesce((select string_agg(a.nome, ', ' order by a.nome) from ilab.bem_ambientes l join ilab.ambientes a on a.id = l.ambiente_id
                        where l.bem_id = b.id and l.situacao = 'ativo'), '') as ambientes,
             case when exists (select 1 from ilab.bem_ambientes l where l.bem_id = b.id and l.situacao = 'ativo') then 'Não' else 'Sim' end as sem_ambiente,
             b.situacao
        from ilab.bens b
        left join ilab.categorias_bem c on c.id = b.categoria_id
        left join ilab.pessoas_juridicas f on f.id = b.fabricante_id
        left join ilab.pessoas_juridicas fo on fo.id = b.fornecedor_id
       where b.empresa_id = v_emp and b.situacao = any (v_sit)
         and (p_tipo is null or b.tipo = p_tipo) and (p_categoria is null or b.categoria_id = p_categoria)
         and (v_busca is null or b.codigo ilike '%' || v_busca || '%' or b.descricao ilike '%' || v_busca || '%'
              or coalesce(b.patrimonio, '') ilike '%' || v_busca || '%' or coalesce(b.numero_serie, '') ilike '%' || v_busca || '%')
    ) x;
  perform ilab_interno.registrar_emissao('bens', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'tipo', p_tipo, 'categoria', p_categoria)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    tipo text, codigo text, descricao text, patrimonio text, modelo text, numero_serie text, categoria text, fabricante text,
    fornecedor text, mobilidade text, ambientes text, sem_ambiente text, situacao text);
end $$;
revoke execute on function ilab.exportar_bens(text, text[], text, uuid) from public, anon;
grant execute on function ilab.exportar_bens(text, text[], text, uuid) to authenticated;

create function ilab.exportar_categorias_bem(p_busca text default null, p_situacoes text[] default null)
returns table (nome text, tipo_bem text, manutencoes text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(replace(replace(btrim(coalesce(p_busca, '')), '%', ''), '_', ''), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.categorias_bem', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar categorias de bens.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(x) order by x.tipo_bem, x.nome), '[]'::jsonb) into v_n, v_dados
    from (
      select c.nome, c.tipo_bem,
             coalesce((select string_agg(v.nome, ', ' order by v.ordem, v.nome) from ilab.categorias_bem_manutencao m
                         join ilab.lista_valores v on v.id = m.tipo_manutencao_id
                        where m.categoria_id = c.id and m.situacao = 'ativo'), '') as manutencoes,
             c.situacao
        from ilab.categorias_bem c
       where c.empresa_id = v_emp and c.situacao = any (v_sit)
         and (v_busca is null or c.nome ilike '%' || v_busca || '%')
    ) x;
  perform ilab_interno.registrar_emissao('categorias_bem', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit))), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(nome text, tipo_bem text, manutencoes text, situacao text);
end $$;
revoke execute on function ilab.exportar_categorias_bem(text, text[]) from public, anon;
grant execute on function ilab.exportar_categorias_bem(text, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. As funções genéricas (reescritas por inteiro; texto vigente mais as linhas novas)
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.funcao_do_cadastro(p_tabela text) returns text
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'         then 'cadastros.unidades_medida'
    when 'pessoas_juridicas'       then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_enderecos' then 'cadastros.pessoas_juridicas'
    when 'pessoa_juridica_contatos'  then 'cadastros.pessoas_juridicas'
    when 'almoxarifados'           then 'cadastros.almoxarifados'
    when 'enderecos_almoxarifado'  then 'cadastros.almoxarifados'
    when 'materiais'               then 'cadastros.materiais'
    when 'funcoes_profissionais'   then 'acesso.funcoes_profissionais'
    when 'grupos_usuarios'         then 'acesso.grupos_usuarios'
    when 'profissionais'           then 'acesso.profissionais'
    when 'estrutura_organizacional' then 'organizacao.estrutura'
    when 'centros_custo'           then 'organizacao.centros_custo'
    when 'classificacoes_material' then 'cadastros.classificacoes_material'
    when 'materiais_insumo'        then 'cadastros.materiais'
    when 'materiais_medicamento'   then 'cadastros.materiais'
    when 'materiais_embalagem'     then 'cadastros.materiais'
    when 'materiais_fornecedores'  then 'cadastros.materiais'
    when 'condicoes_armazenagem'   then 'cadastros.condicoes_armazenagem'
    when 'conversoes_unidade'      then 'cadastros.conversoes_unidade'
    when 'ambientes'               then 'cadastros.ambientes'
    when 'pontos_agua'             then 'cadastros.pontos_agua'
    when 'bens'                    then 'cadastros.bens'
    when 'bem_ambientes'           then 'cadastros.bens'
    when 'categorias_bem'          then 'cadastros.categorias_bem'
    when 'categorias_bem_manutencao' then 'cadastros.categorias_bem'
    when 'kb_documentos'           then 'kb.documentos'
  end
$$;

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site']
    when 'almoxarifados'          then array['nome', 'tipo']
    when 'enderecos_almoxarifado' then array['descricao', 'sigla', 'quarentena', 'refrigerado', 'controlado', 'umidade_controlada', 'refugo', 'condicao_armazenagem_id']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem_id', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante']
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
    when 'categorias_bem'         then array['nome']
    when 'categorias_bem_manutencao' then array['categoria_id', 'tipo_manutencao_id']
    when 'bem_ambientes'          then array['bem_id', 'ambiente_id']
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

notify pgrst, 'reload schema';
