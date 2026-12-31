-- Migração 60: da conta à empresa (AR-EMP-01, decisões D-EMP-01 a 03 aprovadas em 31/12/2026).
-- NÃO APLICADA: depende da autorização do responsável (CLAUDE.md). Testes: banco/testes/testes_criar_empresa.mjs.
--
-- O que muda em ilab.criar_minha_empresa (a pessoa logada cria a própria empresa):
--  - RN-EMP-002: o CNPJ é o da matriz (final /0001);
--  - RN-EMP-003: o CNPJ e a raiz (8 primeiros dígitos) só existem uma vez; a recusa não diz de quem é (RNF-EMP-002);
--  - D-EMP-01 / RF-EMP-013: a empresa nasce com o CNPJ "não verificado" (a verificação da posse e a ativação são o AR-EMP-04);
--  - D-EMP-03 / RF-EMP-010: pede o tipo do estabelecimento da matriz (fabril, administrativa ou distribuição);
--  - RN-EMP-009: cargo, telefone do administrador e cidade passam a ser conferidos pelo banco (hoje só a tela exigia);
--  - RN-EMP-017: telefone e e-mail da empresa, se informados, têm formato válido;
--  - RF-EMP-017 / RN-EMP-010 e 011: grava o aceite dos termos, da LGPD e da declaração de poderes, na versão vigente (imutável);
--  - RF-EMP-014: cria a matriz como a primeira unidade própria no cadastro de pessoas jurídicas (o mesmo cadastro das filiais).
-- Falha do legado que isto corrige: o legado não validava o CNPJ, não impedia empresa duplicada e não guardava o aceite.
-- Fica para depois (documentados): limite de criação por endereço de rede (RN-EMP-014, é do servidor de borda).

-- 1. Colunas novas da empresa
alter table ilab.empresas
  add column cnpj_raiz text generated always as (substr(cnpj, 1, 8)) stored,
  add column cnpj_verificado boolean not null default false,
  add column tipo_estabelecimento text check (tipo_estabelecimento in ('fabril', 'administrativa', 'distribuicao'));
create unique index empresas_cnpj_raiz_unico on ilab.empresas (cnpj_raiz) where cnpj_raiz is not null;

-- 2. Versão vigente dos termos (parâmetro da plataforma) e o aceite gravado
insert into ilab.parametros_plataforma (chave, valor_inteiro, descricao, provisorio) values
  ('termos_versao', 1, 'Versão vigente dos termos de uso, da LGPD e da declaração de poderes (aceitos ao criar a empresa)', true);

create table ilab.aceites_termos (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references ilab.empresas (id),
  usuario_id  uuid not null,
  versao      integer not null check (versao >= 1),
  termos      boolean not null,
  lgpd        boolean not null,
  poderes     boolean not null,
  aceito_em   timestamptz not null default now(),
  check (termos and lgpd and poderes)
);
create index aceites_termos_empresa on ilab.aceites_termos (empresa_id);
alter table ilab.aceites_termos enable row level security;
create policy aceites_termos_sel on ilab.aceites_termos for select to authenticated
  using (empresa_id = ilab_interno.empresa_atual());
create trigger aceites_termos_imutavel before update or delete on ilab.aceites_termos
  for each row execute function ilab_interno.bloquear_registro_imutavel();
create trigger aceites_termos_auditoria after insert on ilab.aceites_termos
  for each row execute function ilab_interno.registrar_auditoria();
revoke all on ilab.aceites_termos from authenticated, anon;
grant select on ilab.aceites_termos to authenticated;
grant all on ilab.aceites_termos to service_role;

-- 3. A função da pessoa logada (nova assinatura: tipo do estabelecimento e os aceites)
drop function ilab.criar_minha_empresa(text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text);

create function ilab.criar_minha_empresa(
  p_responsavel_cargo text, p_responsavel_telefone text,
  p_razao_social text, p_nome_fantasia text, p_cnpj text, p_telefone text, p_email_contato text,
  p_cep text, p_logradouro text, p_numero text, p_complemento text, p_cidade text, p_uf text,
  p_tipo_estabelecimento text, p_afe text, p_responsavel_tecnico_nome text, p_responsavel_tecnico_crf text,
  p_termos_versao integer, p_aceita_termos boolean, p_aceita_lgpd boolean, p_declara_poderes boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
  v_nome  text;
  v_cnpj  text := regexp_replace(coalesce(p_cnpj, ''), '[^0-9]', '', 'g');
  v_crf   text := upper(btrim(coalesce(p_responsavel_tecnico_crf, '')));
  v_uf    text := upper(btrim(coalesce(p_uf, '')));
  v_cidade text := btrim(coalesce(p_cidade, ''));
  v_cargo text := btrim(coalesce(p_responsavel_cargo, ''));
  v_tel   text := regexp_replace(coalesce(p_responsavel_telefone, ''), '[^0-9]', '', 'g');
  v_telemp text := regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g');
  v_mail  text := btrim(coalesce(p_email_contato, ''));
  v_vigente integer;
  v_emp   uuid;
begin
  if v_uid is null then raise exception 'Entre com a conta criada no cadastro.'; end if;
  select x.email into v_email from auth.users x where x.id = v_uid;
  if v_email is null then raise exception 'Conta não encontrada.'; end if;
  if exists (select 1 from ilab.usuarios u where u.id = v_uid) then
    raise exception 'Esta conta já pertence a uma empresa.';
  end if;

  -- campos obrigatórios (M-14): o banco confere, e não só a tela
  if v_cargo = '' then raise exception 'Preencha o cargo.'; end if;
  if length(v_tel) not between 10 and 11 then raise exception 'Preencha o telefone com DDD.'; end if;
  if v_cidade = '' then raise exception 'Preencha a cidade.'; end if;
  if length(btrim(coalesce(p_razao_social, ''))) < 3 then raise exception 'Informe a razão social.'; end if;
  if not ilab_interno.cnpj_valido(v_cnpj) then raise exception 'CNPJ inválido. Confira os 14 dígitos.'; end if;
  if substr(v_cnpj, 9, 4) <> '0001' then
    raise exception 'Informe o CNPJ da matriz da empresa (o que termina em /0001). As filiais você cadastra depois.';
  end if;
  if v_uf !~ '^(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)$' then
    raise exception 'Informe a UF da fábrica.';
  end if;
  if coalesce(p_tipo_estabelecimento, '') not in ('fabril', 'administrativa', 'distribuicao') then
    raise exception 'Informe o tipo do estabelecimento (fabril, administrativa ou distribuição).';
  end if;
  if length(btrim(coalesce(p_responsavel_tecnico_nome, ''))) < 5 or btrim(p_responsavel_tecnico_nome) !~ '\s' then
    raise exception 'Informe o nome completo do responsável técnico.';
  end if;
  if v_crf !~ '^[A-Z]{2}[ -]?[0-9]{1,8}$' then
    raise exception 'Informe o CRF do responsável técnico com a UF e o número (exemplo: SP 12345).';
  end if;
  if v_telemp <> '' and length(v_telemp) not between 10 and 11 then raise exception 'Confira o telefone da empresa.'; end if;
  if v_mail <> '' and v_mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Confira o e-mail da empresa.'; end if;

  -- termos: só vale a versão vigente no momento de criar, e os três aceites
  select valor_inteiro into v_vigente from ilab.parametros_plataforma where chave = 'termos_versao';
  if p_termos_versao is distinct from v_vigente then
    raise exception 'Os termos foram atualizados enquanto você preenchia. Leia a nova versão e aceite de novo.';
  end if;
  if not (coalesce(p_aceita_termos, false) and coalesce(p_aceita_lgpd, false) and coalesce(p_declara_poderes, false)) then
    raise exception 'Para criar a empresa é preciso aceitar os termos de uso, o tratamento de dados e declarar que você pode representar a empresa.';
  end if;

  -- CNPJ ou raiz já em uso: mensagem única, sem dizer de quem é
  if exists (select 1 from ilab.empresas e where e.cnpj = v_cnpj or e.cnpj_raiz = substr(v_cnpj, 1, 8)) then
    raise exception 'Não foi possível usar este CNPJ. Se a sua empresa já usa o iLabs, peça um convite ao responsável. Se acha que há um engano, abra uma contestação.';
  end if;

  v_nome := nullif(btrim(coalesce(auth.jwt() -> 'user_metadata' ->> 'nome', '')), '');
  v_nome := coalesce(v_nome, split_part(v_email, '@', 1));

  v_emp := ilab_interno.criar_empresa('CNPJ-' || v_cnpj, btrim(p_razao_social), v_uid, v_nome, lower(v_email));
  begin
    update ilab.empresas set
      cnpj = v_cnpj, razao_social = btrim(p_razao_social), nome_fantasia = nullif(btrim(coalesce(p_nome_fantasia, '')), ''),
      telefone = nullif(v_telemp, ''), email_contato = nullif(v_mail, ''),
      cep = nullif(btrim(coalesce(p_cep, '')), ''), logradouro = nullif(btrim(coalesce(p_logradouro, '')), ''),
      numero = nullif(btrim(coalesce(p_numero, '')), ''), complemento = nullif(btrim(coalesce(p_complemento, '')), ''),
      cidade = v_cidade, uf = v_uf, afe = nullif(btrim(coalesce(p_afe, '')), ''),
      tipo_estabelecimento = p_tipo_estabelecimento, cnpj_verificado = false,
      responsavel_tecnico_nome = btrim(p_responsavel_tecnico_nome), responsavel_tecnico_crf = v_crf,
      responsavel_cargo = v_cargo, responsavel_telefone = v_tel
     where id = v_emp;
  exception when unique_violation then
    -- duas pessoas criando a mesma empresa no mesmo instante: a segunda é recusada com a mesma mensagem
    raise exception 'Não foi possível usar este CNPJ. Se a sua empresa já usa o iLabs, peça um convite ao responsável. Se acha que há um engano, abra uma contestação.';
  end;

  insert into ilab.aceites_termos (empresa_id, usuario_id, versao, termos, lgpd, poderes)
  values (v_emp, v_uid, v_vigente, true, true, true);

  -- a matriz é a primeira unidade própria (mesmo cadastro das filiais)
  insert into ilab.pessoas_juridicas (empresa_id, cnpj, razao_social, nome_fantasia, tipos)
  values (v_emp, v_cnpj, btrim(p_razao_social), nullif(btrim(coalesce(p_nome_fantasia, '')), ''), array['unidade_propria']);

  return v_emp;
end $$;

revoke execute on function ilab.criar_minha_empresa(text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, integer, boolean, boolean, boolean) from public, anon;
grant execute on function ilab.criar_minha_empresa(text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, text, integer, boolean, boolean, boolean) to authenticated;

notify pgrst, 'reload schema';
