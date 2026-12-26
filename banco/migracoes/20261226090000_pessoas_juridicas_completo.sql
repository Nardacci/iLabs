-- iLabs, nova versão. Migração 27: Pessoas jurídicas completo (código gerado, CNPJ alfanumérico, endereços, contatos).
-- APLICADA no Supabase em 26/12/2026, com autorização do responsável (nome da migração lá: pessoas_juridicas_completo). Testes: banco/testes/testes_pessoas_juridicas.mjs.
-- (A migração 26, contar só os aceites assinados no painel de avaliações, continua reservada e não escrita.)
--
-- Origem: docs/roadmap/requisitos-pessoas-juridicas.md (AR-PJ-01, 26/12/2026) e as decisões D-PJ-01 a 06, aprovadas pelo
-- responsável em 26/12/2026. O legado guardava a pessoa jurídica em cópias por módulo, sem conferir os dígitos do CNPJ, com
-- filiais, contatos e dados bancários soltos. Aqui:
--  1. ilab_interno.cnpj_valido passa a aceitar o CNPJ alfanumérico (14 posições; letras valem código ASCII - 48), que a
--     Receita emite desde 07/2026 (D-PJ-01). Para quem digita só números nada muda.
--  2. ilab.pessoas_juridicas: o CNPJ é normalizado (sem máscara, em maiúsculas) e conferido pelos dígitos; ganha CÓDIGO
--     gerado pelo sistema (PJ-000001, sequencial por empresa, D-PJ-03), inscrição estadual, inscrição municipal e site.
--     Razão social até 150 caracteres; pelo menos um papel; retirar um papel que o material usa é recusado.
--  3. ilab.pessoa_juridica_enderecos e ilab.pessoa_juridica_contatos: vários por pessoa jurídica (D-PJ-02). Nunca se
--     apagam: o que sai fica inativo, com motivo.
--  4. ilab.salvar_pessoa_juridica: grava tudo numa transação só (dados, endereços e contatos), com motivo na alteração.
--     Fornecedor e transportadora exigem um contato com e-mail ou telefone (D-PJ-04).
--  5. ilab.usos_pessoa_juridica (onde é usada) e ilab.exportar_pessoas_juridicas (exportar com permissão e registro).
-- Dados bancários não entram aqui (D-PJ-05): ficam no cadastro de contas.

-- ---------------------------------------------------------------------------
-- 1. CNPJ com dígitos verificadores, numérico ou alfanumérico
-- ---------------------------------------------------------------------------
create or replace function ilab_interno.cnpj_valido(p_cnpj text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  d      text := upper(regexp_replace(coalesce(p_cnpj, ''), '[^0-9A-Za-z]', '', 'g'));
  pesos1 integer[] := array[5,4,3,2,9,8,7,6,5,4,3,2];
  pesos2 integer[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
  soma   integer;
  dv1    integer;
  dv2    integer;
  i      integer;
begin
  if d !~ '^[0-9A-Z]{12}[0-9]{2}$' or d ~ '^(.)\1{13}$' then return false; end if;
  soma := 0;
  for i in 1..12 loop soma := soma + (ascii(substr(d, i, 1)) - 48) * pesos1[i]; end loop;
  dv1 := case when soma % 11 < 2 then 0 else 11 - soma % 11 end;
  soma := 0;
  for i in 1..13 loop soma := soma + (ascii(substr(d, i, 1)) - 48) * pesos2[i]; end loop;
  dv2 := case when soma % 11 < 2 then 0 else 11 - soma % 11 end;
  return dv1 = (ascii(substr(d, 13, 1)) - 48) and dv2 = (ascii(substr(d, 14, 1)) - 48);
end $$;

-- ---------------------------------------------------------------------------
-- 2. Sequência por empresa (o código nunca é reaproveitado) e colunas novas
-- ---------------------------------------------------------------------------
create table ilab_interno.sequencias (
  empresa_id uuid not null references ilab.empresas (id),
  nome       text not null,
  ultimo     integer not null default 0,
  primary key (empresa_id, nome)
);
revoke all on ilab_interno.sequencias from public, anon, authenticated;

create function ilab_interno.proximo_numero(p_empresa uuid, p_nome text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v integer;
begin
  insert into ilab_interno.sequencias as s (empresa_id, nome, ultimo) values (p_empresa, p_nome, 1)
  on conflict (empresa_id, nome) do update set ultimo = s.ultimo + 1
  returning s.ultimo into v;
  return v;
end $$;
revoke execute on function ilab_interno.proximo_numero(uuid, text) from public, anon, authenticated;

alter table ilab.pessoas_juridicas
  add column codigo             text,
  add column inscricao_estadual text check (inscricao_estadual is null or char_length(inscricao_estadual) <= 30),
  add column inscricao_municipal text check (inscricao_municipal is null or char_length(inscricao_municipal) <= 30),
  add column site               text check (site is null or char_length(site) <= 200);

alter table ilab.pessoas_juridicas drop constraint pessoas_juridicas_cnpj_check;
alter table ilab.pessoas_juridicas add constraint pessoas_juridicas_cnpj_check check (cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$');
alter table ilab.pessoas_juridicas add constraint pessoas_juridicas_nome_fantasia_tam check (nome_fantasia is null or char_length(nome_fantasia) <= 150);

-- Códigos das pessoas jurídicas que já existem (sem gravar na auditoria: é só a numeração inicial)
alter table ilab.pessoas_juridicas disable trigger user;
with n as (
  select id, empresa_id, row_number() over (partition by empresa_id order by criado_em, id) as rn
    from ilab.pessoas_juridicas
)
update ilab.pessoas_juridicas p set codigo = 'PJ-' || lpad(n.rn::text, 6, '0') from n where n.id = p.id;
alter table ilab.pessoas_juridicas enable trigger user;
insert into ilab_interno.sequencias (empresa_id, nome, ultimo)
  select empresa_id, 'pessoas_juridicas', count(*) from ilab.pessoas_juridicas group by empresa_id;
alter table ilab.pessoas_juridicas alter column codigo set not null;
create unique index pessoas_juridicas_codigo_unico on ilab.pessoas_juridicas (empresa_id, codigo);

-- ---------------------------------------------------------------------------
-- 3. Regras da pessoa jurídica (no banco; a tela só mostra)
-- ---------------------------------------------------------------------------
create function ilab_interno.validar_pessoa_juridica() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_tipo  text;
  v_n     integer;
begin
  new.razao_social := btrim(coalesce(new.razao_social, ''));
  if char_length(new.razao_social) not between 1 and 150 then
    raise exception 'Informe a razão social (até 150 caracteres).';
  end if;
  new.nome_fantasia := nullif(btrim(coalesce(new.nome_fantasia, '')), '');
  new.inscricao_estadual := nullif(btrim(coalesce(new.inscricao_estadual, '')), '');
  new.inscricao_municipal := nullif(btrim(coalesce(new.inscricao_municipal, '')), '');
  new.site := nullif(btrim(coalesce(new.site, '')), '');
  if new.site is not null and new.site !~* '^(https?://)?[a-z0-9-]+(\.[a-z0-9-]+)+(/\S*)?$' then
    raise exception 'Confira o endereço do site (por exemplo, www.empresa.com.br).';
  end if;

  if tg_op = 'INSERT' or new.cnpj is distinct from old.cnpj then
    new.cnpj := upper(regexp_replace(coalesce(new.cnpj, ''), '[^0-9A-Za-z]', '', 'g'));
    if not ilab_interno.cnpj_valido(new.cnpj) then
      raise exception 'CNPJ inválido. Confira os 14 caracteres.';
    end if;
  end if;

  select coalesce(array_agg(t.x order by t.primeiro), array[]::text[]) into new.tipos
    from (select x, min(ord) as primeiro from unnest(coalesce(new.tipos, array[]::text[])) with ordinality as u(x, ord) group by x) t;
  if (tg_op = 'INSERT' or new.tipos is distinct from old.tipos) and cardinality(new.tipos) = 0 then
    raise exception 'Marque pelo menos um papel (por exemplo, fornecedor).';
  end if;

  if tg_op = 'INSERT' then
    -- o código é gerado pelo sistema; só o dono do banco (carga inicial) pode trazer um
    if new.codigo is null or coalesce(current_setting('role', true), '') in ('authenticated', 'anon') then
      new.codigo := 'PJ-' || lpad(ilab_interno.proximo_numero(new.empresa_id, 'pessoas_juridicas')::text, 6, '0');
    end if;
  elsif new.codigo is distinct from old.codigo then
    raise exception 'O código da pessoa jurídica é gerado pelo sistema e não muda.';
  end if;

  if tg_op = 'UPDATE' and new.tipos is distinct from old.tipos then
    -- um papel não sai enquanto um material depende dele (a regra vale hoje para fornecedor e fabricante)
    for v_tipo in select x from unnest(old.tipos) x where not (x = any (new.tipos)) loop
      select count(*)::integer into v_n from ilab.materiais_fornecedores mf
       where mf.pessoa_juridica_id = old.id and mf.empresa_id = old.empresa_id and mf.papel = v_tipo and mf.situacao = 'ativo';
      if v_n > 0 then
        raise exception 'Não é possível retirar o papel "%": há % material(is) que dependem dele.', v_tipo, v_n;
      end if;
    end loop;
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_pessoa_juridica() from public, anon, authenticated;
create trigger pessoas_juridicas_valida before insert or update on ilab.pessoas_juridicas
  for each row execute function ilab_interno.validar_pessoa_juridica();

-- ---------------------------------------------------------------------------
-- 4. Endereços e contatos (vários por pessoa jurídica; nunca se apagam)
-- ---------------------------------------------------------------------------
create table ilab.pessoa_juridica_enderecos (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  pessoa_juridica_id uuid not null,
  tipo               text not null check (tipo in ('matriz', 'filial', 'entrega', 'cobranca')),
  cep                text not null check (cep ~ '^[0-9]{8}$'),
  logradouro         text not null check (char_length(logradouro) between 1 and 150),
  numero             text not null check (char_length(numero) between 1 and 20),
  complemento        text check (complemento is null or char_length(complemento) <= 80),
  bairro             text not null check (char_length(bairro) between 1 and 80),
  municipio          text not null check (char_length(municipio) between 1 and 80),
  uf                 text not null check (uf in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
  ativo              boolean not null default true,
  criado_em          timestamptz not null default now(),
  criado_por         uuid default auth.uid(),
  atualizado_em      timestamptz,
  atualizado_por     uuid,
  retirado_em        timestamptz,
  retirado_por       uuid,
  motivo_retirada    text,
  foreign key (pessoa_juridica_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  check (ativo or (retirado_em is not null and motivo_retirada is not null))
);
create index pessoa_juridica_enderecos_pj on ilab.pessoa_juridica_enderecos (pessoa_juridica_id);
create unique index pessoa_juridica_enderecos_matriz on ilab.pessoa_juridica_enderecos (pessoa_juridica_id) where ativo and tipo = 'matriz';

create table ilab.pessoa_juridica_contatos (
  id                 uuid primary key default gen_random_uuid(),
  empresa_id         uuid not null references ilab.empresas (id),
  pessoa_juridica_id uuid not null,
  nome               text not null check (char_length(nome) between 1 and 120),
  funcao             text check (funcao is null or char_length(funcao) <= 80),
  email              text check (email is null or (char_length(email) <= 150 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  telefone           text check (telefone is null or telefone ~ '^[0-9]{10,11}$'),
  ativo              boolean not null default true,
  criado_em          timestamptz not null default now(),
  criado_por         uuid default auth.uid(),
  atualizado_em      timestamptz,
  atualizado_por     uuid,
  retirado_em        timestamptz,
  retirado_por       uuid,
  motivo_retirada    text,
  foreign key (pessoa_juridica_id, empresa_id) references ilab.pessoas_juridicas (id, empresa_id),
  check (email is not null or telefone is not null),
  check (ativo or (retirado_em is not null and motivo_retirada is not null))
);
create index pessoa_juridica_contatos_pj on ilab.pessoa_juridica_contatos (pessoa_juridica_id);

create function ilab_interno.validar_pj_endereco() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.cep := regexp_replace(coalesce(new.cep, ''), '\D', '', 'g');
  new.uf := upper(btrim(coalesce(new.uf, '')));
  new.logradouro := btrim(coalesce(new.logradouro, ''));
  new.numero := btrim(coalesce(new.numero, ''));
  new.complemento := nullif(btrim(coalesce(new.complemento, '')), '');
  new.bairro := btrim(coalesce(new.bairro, ''));
  new.municipio := btrim(coalesce(new.municipio, ''));
  if new.cep !~ '^[0-9]{8}$' then raise exception 'CEP inválido. Informe os 8 números.'; end if;
  if new.logradouro = '' or new.numero = '' or new.bairro = '' or new.municipio = '' then
    raise exception 'Preencha logradouro, número, bairro e município do endereço.';
  end if;
  if tg_op = 'UPDATE' and (new.pessoa_juridica_id is distinct from old.pessoa_juridica_id) then
    raise exception 'O endereço não muda de pessoa jurídica.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_pj_endereco() from public, anon, authenticated;

create function ilab_interno.validar_pj_contato() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.nome := btrim(coalesce(new.nome, ''));
  new.funcao := nullif(btrim(coalesce(new.funcao, '')), '');
  new.email := nullif(lower(btrim(coalesce(new.email, ''))), '');
  new.telefone := nullif(regexp_replace(coalesce(new.telefone, ''), '\D', '', 'g'), '');
  if new.nome = '' then raise exception 'Informe o nome do contato.'; end if;
  if new.email is null and new.telefone is null then raise exception 'Informe o e-mail ou o telefone do contato.'; end if;
  if new.email is not null and new.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Confira o e-mail ou o telefone (com DDD).';
  end if;
  if new.telefone is not null and new.telefone !~ '^[0-9]{10,11}$' then
    raise exception 'Confira o e-mail ou o telefone (com DDD).';
  end if;
  if tg_op = 'UPDATE' and (new.pessoa_juridica_id is distinct from old.pessoa_juridica_id) then
    raise exception 'O contato não muda de pessoa jurídica.';
  end if;
  return new;
end $$;
revoke execute on function ilab_interno.validar_pj_contato() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['pessoa_juridica_enderecos', 'pessoa_juridica_contatos'] loop
    execute format('create trigger %I before insert on ilab.%I for each row execute function ilab_interno.preencher_empresa()', t || '_empresa', t);
    execute format('create trigger %I before update on ilab.%I for each row execute function ilab_interno.carimbar()', t || '_carimbo', t);
    execute format('create trigger %I after insert or update or delete on ilab.%I for each row execute function ilab_interno.registrar_auditoria()', t || '_auditoria', t);
    execute format('create trigger %I before delete on ilab.%I for each row execute function ilab_interno.sem_exclusao_fisica()', t || '_sem_exclusao', t);
    execute format('alter table ilab.%I enable row level security', t);
    execute format('create policy %I on ilab.%I for select to authenticated using (empresa_id = ilab_interno.empresa_atual() and ilab_interno.pode(''cadastros.pessoas_juridicas'', ''consultar''))', t || '_sel', t);
    execute format('revoke all on ilab.%I from public, anon, authenticated', t);
    execute format('grant select on ilab.%I to authenticated', t);   -- gravação só por ilab.salvar_pessoa_juridica
    execute format('grant all on ilab.%I to service_role', t);
  end loop;
end $$;
create trigger pessoa_juridica_enderecos_valida before insert or update on ilab.pessoa_juridica_enderecos
  for each row execute function ilab_interno.validar_pj_endereco();
create trigger pessoa_juridica_contatos_valida before insert or update on ilab.pessoa_juridica_contatos
  for each row execute function ilab_interno.validar_pj_contato();

-- ---------------------------------------------------------------------------
-- 5. Salvar a pessoa jurídica inteira, numa transação só
-- ---------------------------------------------------------------------------
-- Sincroniza uma lista (endereços ou contatos): o item com id é alterado, o sem id entra, o que não veio fica inativo
-- com motivo. Devolve se algo mudou.
create function ilab_interno.sincronizar_itens_pj(p_tabela text, p_pj uuid, p_emp uuid, p_itens jsonb, p_cols text[], p_motivo text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_mudou boolean := false;
  v_it    jsonb;
  v_iid   uuid;
  v_ids   uuid[] := array[]::uuid[];
  v_chave text;
  v_cols  text;
  v_vals  text;
  v_antes jsonb;
  v_dep   jsonb;
  v_n     integer;
  v_novo  uuid;
begin
  for v_it in select e from jsonb_array_elements(p_itens) e loop
    if jsonb_typeof(v_it) <> 'object' then raise exception 'Dados inválidos.'; end if;
    for v_chave in select k from jsonb_object_keys(v_it) k loop
      if v_chave <> 'id' and not (v_chave = any (p_cols)) then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
    end loop;
    v_iid := nullif(v_it ->> 'id', '')::uuid;
    select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_it - 'id') k;
    if v_iid is null then
      if v_cols is null then raise exception 'Preencha os dados do item.'; end if;
      execute format('insert into ilab.%I (empresa_id, pessoa_juridica_id, %s) select $1, $2, %s from jsonb_populate_record(null::ilab.%I, $3) r returning id',
                     p_tabela, v_cols, v_vals, p_tabela) into v_novo using p_emp, p_pj, v_it - 'id';
      v_ids := v_ids || v_novo;
      v_mudou := true;
    else
      execute format('select to_jsonb(t) from ilab.%I t where t.id = $1 and t.pessoa_juridica_id = $2 and t.empresa_id = $3 and t.ativo', p_tabela)
        into v_antes using v_iid, p_pj, p_emp;
      if v_antes is null then raise exception 'O item informado não pertence a esta pessoa jurídica ou já foi retirado.'; end if;
      v_ids := v_ids || v_iid;
      if v_cols is not null then
        execute format('update ilab.%I t set (%s) = (select %s from jsonb_populate_record(null::ilab.%I, $1) r) where t.id = $2', p_tabela, v_cols, v_vals, p_tabela)
          using v_it - 'id', v_iid;
        execute format('select to_jsonb(t) from ilab.%I t where t.id = $1', p_tabela) into v_dep using v_iid;
        if (v_dep - 'atualizado_em' - 'atualizado_por') is distinct from (v_antes - 'atualizado_em' - 'atualizado_por') then v_mudou := true; end if;
      end if;
    end if;
  end loop;
  execute format('update ilab.%I set ativo = false, retirado_em = now(), retirado_por = auth.uid(), motivo_retirada = $3
                   where pessoa_juridica_id = $1 and empresa_id = $2 and ativo and not (id = any ($4))', p_tabela)
    using p_pj, p_emp, btrim(coalesce(p_motivo, '')), v_ids;
  get diagnostics v_n = row_count;
  if v_n > 0 then v_mudou := true; end if;
  return v_mudou;
end $$;
revoke execute on function ilab_interno.sincronizar_itens_pj(text, uuid, uuid, jsonb, text[], text) from public, anon, authenticated;

create function ilab.salvar_pessoa_juridica(p_id uuid, p_dados jsonb, p_enderecos jsonb, p_contatos jsonb, p_motivo text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_emp    uuid := ilab_interno.empresa_atual();
  v_editav text[] := array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site'];
  v_dados  jsonb := coalesce(p_dados, '{}'::jsonb);
  v_chaves text[];
  v_chave  text;
  v_cols   text;
  v_vals   text;
  v_id     uuid := p_id;
  v_atual  text;
  v_antes  jsonb;
  v_depois jsonb;
  v_mudou  boolean := false;
  v_cnpj   text;
  v_dup    text;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.pessoas_juridicas', case when p_id is null then 'incluir' else 'alterar' end) then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  if jsonb_typeof(v_dados) <> 'object' then raise exception 'Dados inválidos.'; end if;
  if p_enderecos is not null and jsonb_typeof(p_enderecos) <> 'array' then raise exception 'Dados inválidos.'; end if;
  if p_contatos is not null and jsonb_typeof(p_contatos) <> 'array' then raise exception 'Dados inválidos.'; end if;
  select array_agg(k) into v_chaves from jsonb_object_keys(v_dados) k;
  foreach v_chave in array coalesce(v_chaves, array[]::text[]) loop
    if not (v_chave = any (v_editav)) then raise exception 'O campo "%" não pode ser gravado.', v_chave; end if;
  end loop;
  if p_id is not null then perform ilab_interno.exigir_motivo(p_motivo); end if;

  if p_id is not null then
    select situacao, to_jsonb(t) into v_atual, v_antes from ilab.pessoas_juridicas t where id = p_id and empresa_id = v_emp;
    if v_atual is null then raise exception 'Registro não encontrado.'; end if;
    if v_atual = 'excluido' then raise exception 'Cadastro excluído não se altera. Restaure antes (exige função própria).'; end if;
  end if;

  if v_dados ? 'cnpj' then
    v_cnpj := upper(regexp_replace(coalesce(v_dados ->> 'cnpj', ''), '[^0-9A-Za-z]', '', 'g'));
    select razao_social into v_dup from ilab.pessoas_juridicas where empresa_id = v_emp and cnpj = v_cnpj and id is distinct from p_id limit 1;
    if v_dup is not null then raise exception 'Já existe uma pessoa jurídica com este CNPJ: %.', v_dup; end if;
  end if;

  begin
    if p_id is null then
      select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_dados) k;
      if v_cols is null then raise exception 'Preencha os dados da pessoa jurídica.'; end if;
      execute format('insert into ilab.pessoas_juridicas (%s) select %s from jsonb_populate_record(null::ilab.pessoas_juridicas, $1) r returning id', v_cols, v_vals)
        into v_id using v_dados;
    else
      perform ilab_interno.definir_motivo(btrim(p_motivo));
      perform set_config('ilab.alteracao_via_funcao', '1', true);
      select string_agg(format('%I', k), ', '), string_agg(format('r.%I', k), ', ') into v_cols, v_vals from jsonb_object_keys(v_dados) k;
      if v_cols is not null then
        execute format('update ilab.pessoas_juridicas t set (%s) = (select %s from jsonb_populate_record(null::ilab.pessoas_juridicas, $1) r) where t.id = $2 and t.empresa_id = $3', v_cols, v_vals)
          using v_dados, p_id, v_emp;
        select to_jsonb(t) into v_depois from ilab.pessoas_juridicas t where id = p_id;
        v_mudou := (v_depois - 'atualizado_em' - 'atualizado_por') is distinct from (v_antes - 'atualizado_em' - 'atualizado_por');
      end if;
    end if;
  exception when unique_violation then
    raise exception 'Já existe uma pessoa jurídica com este CNPJ.';
  end;

  if p_enderecos is not null then
    if ilab_interno.sincronizar_itens_pj('pessoa_juridica_enderecos', v_id, v_emp, p_enderecos,
         array['tipo', 'cep', 'logradouro', 'numero', 'complemento', 'bairro', 'municipio', 'uf'], p_motivo) then v_mudou := true; end if;
  end if;
  if p_contatos is not null then
    if ilab_interno.sincronizar_itens_pj('pessoa_juridica_contatos', v_id, v_emp, p_contatos,
         array['nome', 'funcao', 'email', 'telefone'], p_motivo) then v_mudou := true; end if;
  end if;

  -- fornecedor e transportadora ativos precisam de um contato com e-mail ou telefone
  if exists (select 1 from ilab.pessoas_juridicas p where p.id = v_id and p.situacao = 'ativo' and p.tipos && array['fornecedor', 'transportadora'])
     and not exists (select 1 from ilab.pessoa_juridica_contatos c where c.pessoa_juridica_id = v_id and c.ativo) then
    raise exception 'Informe pelo menos um contato com e-mail ou telefone.';
  end if;

  if p_id is not null then
    if not v_mudou then raise exception 'Nada mudou.'; end if;   -- desfaz tudo
    perform set_config('ilab.alteracao_via_funcao', '', true);
    perform ilab_interno.definir_motivo('');
  end if;
  return v_id;
end $$;
revoke execute on function ilab.salvar_pessoa_juridica(uuid, jsonb, jsonb, jsonb, text) from public, anon;
grant execute on function ilab.salvar_pessoa_juridica(uuid, jsonb, jsonb, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Onde a pessoa jurídica é usada (a tela mostra antes de inativar)
-- ---------------------------------------------------------------------------
create function ilab.usos_pessoa_juridica(p_id uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare v_emp uuid := ilab_interno.empresa_atual();
begin
  if v_emp is null or not ilab_interno.pode('cadastros.pessoas_juridicas', 'consultar') then
    raise exception 'Você não tem permissão para esta ação.';
  end if;
  return (select count(distinct mf.material_id)::integer from ilab.materiais_fornecedores mf
           where mf.pessoa_juridica_id = p_id and mf.empresa_id = v_emp and mf.situacao = 'ativo');
end $$;
revoke execute on function ilab.usos_pessoa_juridica(uuid) from public, anon;
grant execute on function ilab.usos_pessoa_juridica(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Exportar a lista (os mesmos filtros da lista; sem contatos; permissão "imprimir"; registrada)
-- ---------------------------------------------------------------------------
create function ilab.exportar_pessoas_juridicas(p_busca text default null, p_situacoes text[] default null, p_papel text default null)
returns table (codigo text, razao_social text, nome_fantasia text, cnpj text, papeis text, situacao text)
language plpgsql security definer set search_path = '' as $$
declare
  v_emp   uuid := ilab_interno.empresa_atual();
  v_busca text := nullif(btrim(coalesce(p_busca, '')), '');
  v_dig   text := nullif(upper(regexp_replace(coalesce(p_busca, ''), '[^0-9A-Za-z]', '', 'g')), '');
  v_sit   text[] := coalesce(p_situacoes, array['ativo', 'inativo']);
  v_n     integer;
  v_dados jsonb;
begin
  if v_emp is null or not ilab_interno.pode('cadastros.pessoas_juridicas', 'imprimir') then
    raise exception 'Sem permissão para imprimir ou exportar pessoas jurídicas.';
  end if;
  if not (v_sit <@ array['ativo', 'inativo', 'excluido']) then raise exception 'Situação inválida.'; end if;
  if p_papel is not null and not (p_papel = any (array['fornecedor', 'fabricante', 'transportadora', 'cliente', 'laboratorio'])) then
    raise exception 'Papel inválido.';
  end if;
  select count(*)::integer, coalesce(jsonb_agg(to_jsonb(b) order by b.razao_social), '[]'::jsonb) into v_n, v_dados
    from (
      select p.codigo, p.razao_social, p.nome_fantasia, p.cnpj, array_to_string(p.tipos, ', ') as papeis, p.situacao
        from ilab.pessoas_juridicas p
       where p.empresa_id = v_emp
         and p.situacao = any (v_sit)
         and (p_papel is null or p_papel = any (p.tipos))
         and (v_busca is null
              or p.codigo ilike '%' || replace(replace(v_busca, '%', ''), '_', '') || '%'
              or p.razao_social ilike '%' || replace(replace(v_busca, '%', ''), '_', '') || '%'
              or coalesce(p.nome_fantasia, '') ilike '%' || replace(replace(v_busca, '%', ''), '_', '') || '%'
              or (v_dig is not null and p.cnpj like '%' || v_dig || '%'))
    ) b;
  perform ilab_interno.registrar_emissao('pessoas_juridicas', 'exportacao',
    jsonb_strip_nulls(jsonb_build_object('busca', v_busca, 'situacoes', to_jsonb(v_sit), 'papel', p_papel)), v_n);
  return query select t.* from jsonb_to_recordset(v_dados) as t(
    codigo text, razao_social text, nome_fantasia text, cnpj text, papeis text, situacao text);
end $$;
revoke execute on function ilab.exportar_pessoas_juridicas(text, text[], text) from public, anon;
grant execute on function ilab.exportar_pessoas_juridicas(text, text[], text) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. As funções genéricas (reescritas por inteiro; texto vigente da migração 24 mais as linhas novas)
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
    when 'kb_documentos'           then 'kb.documentos'
  end
$$;

create or replace function ilab_interno.colunas_editaveis(p_tabela text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_tabela
    when 'unidades_medida'        then array['sigla', 'nome', 'grandeza']
    when 'pessoas_juridicas'      then array['cnpj', 'razao_social', 'nome_fantasia', 'tipos', 'inscricao_estadual', 'inscricao_municipal', 'site']
    when 'almoxarifados'          then array['codigo', 'nome', 'tipo']
    when 'enderecos_almoxarifado' then array['codigo', 'descricao']
    when 'materiais'              then array['codigo', 'descricao', 'tipo', 'unidade_id', 'controla_lote', 'exige_analise', 'prazo_reteste_dias',
      'classificacao_id', 'ncm', 'controla_validade', 'controla_destruicao', 'exige_teor', 'exige_umidade',
      'exige_amostra_retencao', 'exige_amostra_referencia', 'exige_estudo_estabilidade',
      'controle_anvisa', 'controle_policia_federal', 'controle_exercito', 'substancia_controlada',
      'condicao_armazenagem', 'refrigerado', 'estoque_minimo', 'estoque_maximo', 'almoxarifado_padrao_id',
      'exige_fornecedor_aprovado', 'exige_fabricante']
    when 'funcoes_profissionais'  then array['codigo', 'descricao', 'pode_assinar']
    when 'grupos_usuarios'        then array['codigo', 'nome']
    when 'profissionais'          then array['codigo', 'nome', 'cpf', 'grupo_id', 'setor_id', 'usuario_id',
      'data_nascimento', 'sexo', 'mae', 'pai', 'naturalidade_uf', 'naturalidade_municipio_id',
      'identidade', 'orgao_emissor_id', 'data_emissao', 'identidade_profissional', 'orgao_classe_id',
      'tel1_ddi', 'tel1_ddd', 'tel1_numero', 'tel2_ddi', 'tel2_ddd', 'tel2_numero',
      'cel1_ddi', 'cel1_ddd', 'cel1_numero', 'cel1_operadora_id', 'cel2_ddi', 'cel2_ddd', 'cel2_numero', 'cel2_operadora_id',
      'email', 'pais_id', 'cep', 'logradouro', 'endereco_numero', 'complemento', 'uf', 'municipio_id', 'bairro',
      'codigo_postal', 'cidade', 'cargo', 'matricula', 'especializacao']
    when 'estrutura_organizacional' then array['codigo', 'nome', 'tipo', 'pai_id', 'responsavel_id']
    when 'centros_custo'          then array['codigo', 'descricao']
    when 'classificacoes_material' then array['codigo', 'nome', 'pai_id']
    when 'materiais_insumo'       then array['dcb', 'importado']
    when 'materiais_medicamento'  then array['notificacao_simplificada', 'registro_anvisa', 'registro_validade', 'validade_produto_meses',
      'classe_terapeutica', 'forma_farmaceutica', 'via_administracao', 'restricao_uso', 'destinacao', 'conservacao', 'composicao', 'gtin']
    when 'materiais_embalagem'    then array['acondicionamento', 'apresentacao']
    when 'materiais_fornecedores' then array['codigo_no_fornecedor']
    -- mantido do banco real (migrações da base de conhecimento, feitas em outra linha de trabalho)
    when 'kb_documentos'          then array['titulo', 'legenda', 'tipo', 'origem', 'confidencialidade', 'data_fonte', 'identificacao_oficial', 'consultado_em', 'situacao_lida']
  end
$$;

-- Os endereços e contatos da pessoa jurídica não contam como "uso" por outros registros (como as extensões do material).
create or replace function ilab_interno.contar_usos(p_tabela text, p_id uuid) returns integer
language plpgsql stable security definer set search_path = '' as $$
declare
  r       record;
  v_cond  text;
  v_n     integer;
  v_total integer := 0;
begin
  for r in
    select c.conrelid, c.conrelid::regclass::text as origem, c.conkey, c.confkey
      from pg_constraint c
     where c.contype = 'f' and c.confrelid = ('ilab.' || quote_ident(p_tabela))::regclass
       and not (p_tabela = 'profissionais'
                and c.conrelid in ('ilab.profissional_ocupacoes'::regclass, 'ilab.profissional_funcoes'::regclass))
       and not (p_tabela = 'materiais'
                and c.conrelid in ('ilab.materiais_insumo'::regclass, 'ilab.materiais_medicamento'::regclass,
                                   'ilab.materiais_embalagem'::regclass, 'ilab.materiais_fornecedores'::regclass))
       and not (p_tabela = 'pessoas_juridicas'
                and c.conrelid in ('ilab.pessoa_juridica_enderecos'::regclass, 'ilab.pessoa_juridica_contatos'::regclass))
  loop
    select string_agg(format('o.%I = t.%I', ao.attname, ar.attname), ' and ' order by k.ord) into v_cond
      from unnest(r.conkey, r.confkey) with ordinality as k(o, ref, ord)
      join pg_attribute ao on ao.attrelid = r.conrelid and ao.attnum = k.o
      join pg_attribute ar on ar.attrelid = ('ilab.' || quote_ident(p_tabela))::regclass and ar.attnum = k.ref;
    execute format('select count(*)::int from %s o join ilab.%I t on %s where t.id = $1', r.origem, p_tabela, v_cond)
      into v_n using p_id;
    v_total := v_total + v_n;
  end loop;
  return v_total;
end $$;

notify pgrst, 'reload schema';
