# Banco da nova versão (Supabase)

Primeira migração do banco do iLabPharma: **empresas, acesso, cadastros base e trilha de auditoria**. É a base sobre a qual entram o Estoque, a Produção e a Qualidade (a cadeia do lote vem na migração 2). Decisão do responsável (03/11/2026): o banco é novo e vazio, e as alterações são aplicadas direto no banco, com a documentação no git (esta pasta).

## O que há aqui

| Arquivo | Para quê |
|---|---|
| `migracoes/` | Quatro arquivos, em ordem: `..._base.sql` (tabelas, regras de acesso, auditoria, catálogo), `..._corrigir_search_path.sql` (aviso de segurança), `..._desempenho.sql` (índices e políticas mais eficientes) e `20261105090000_login_seguranca.sql` (**migração 3**, ainda não aplicada) |
| `modelo-de-dados.md` | Cada tabela, para que serve e que falha do legado ela resolve |
| `PROMPT-APLICAR-BANCO.md` | Passo a passo para o robô do seu PC aplicar as migrações 1, 1.1 e 1.2 no Supabase e registrar o resultado |
| `PROMPT-APLICAR-BANCO-3.md` | Passo a passo para aplicar a **migração 3** (só com autorização do responsável) |
| `testes/rodar_com_pglite.mjs` | 215 testes (32 da migração 1 e 183 da migração 3), num PostgreSQL de teste (sem tocar no Supabase) |
| `testes/testes_login_seguranca.mjs` | Os 183 testes da migração 3: critérios RF-ACE-001 a 010 e demais regras de login e segurança |
| `testes/verificar_estrutura.sql` | Consultas de leitura para conferir a estrutura no Supabase depois de aplicar (a parte da migração 3 está no fim) |
| `migracoes/20261106090000_criar_minha_empresa.sql` | **Migração 4 (não aplicada):** a pessoa logada cria a própria empresa (`ilab.criar_minha_empresa`), com CNPJ validado, responsável técnico e perfis, de forma atômica |
| `migracoes/20261106100000_inativar_cadastro_com_motivo.sql` | **Migração 5 (não aplicada):** inativar e reativar cadastros com motivo obrigatório (`ilab.mudar_situacao_cadastro`) |
| `testes/testes_criar_empresa.mjs`, `testes/testes_inativar_cadastro.mjs` | Os 34 testes das migrações 4 e 5 (total do banco: **249 testes**) |
| `migracoes/20261204090000_material_cadastro_unico.sql` | **Migração 24 (aplicada em 04/12/2026, ver `execucao/2026-12-04-migracao-24/`):** cadastro único de material (núcleo completo, classificação em árvore, extensões de insumo, medicamento e embalagem, fornecedores do material, alerta de vencimento do registro na ANVISA). 91 testes em `testes/testes_material_cadastro_unico.mjs` |
| `execucao/` | Registro de cada aplicação e de cada rodada de testes (sem credenciais) |

## Decisões

| Decisão | Motivo |
|---|---|
| **Um schema por produto:** tudo em `ilab`, apoios internos em `ilab_interno` | Mesmo padrão do schema `finances` do KORbuild Finances; evita colisão se o projeto Supabase for compartilhado |
| **`empresas` e `usuarios` como no KORbuild** (usuário = `auth.users.id`, `empresa_id`, `ativo`) | Mesma estrutura de SaaS que o responsável já usa nos produtos KORbuild |
| **Isolamento por empresa em todas as tabelas** (RLS com `empresa_id`) | Cada cliente vê só os seus dados; os testes confirmam que a empresa A não lê nem grava na B |
| **Permissão por função e ação** (consultar, incluir, alterar, excluir, imprimir, histórico), como no legado | O legado já organizava assim; agora o banco recusa, e não só a tela esconde |
| **Sem exclusão física nos cadastros** (inativa-se) | Registro de BPF não some; a trilha de auditoria guarda a história |
| **Trilha de auditoria feita por gatilhos**, imutável, com o valor anterior e o novo | RDC 658 art. 125 e Guia 33; no legado a trilha dependia de cada tela (DV-EST-xxx, SEG-PRI) |
| **Chaves estrangeiras que incluem a empresa** (`unidade_id` + `empresa_id`) | Um material nunca aponta para a unidade de outra empresa |
| **`ilab_interno.criar_empresa`** só para o dono do banco | A primeira empresa e o primeiro administrador nascem juntos; nenhum usuário da API cria empresa |

## O que já foi testado

**215 testes passam** no PostgreSQL de teste com as quatro migrações em sequência (registro em `execucao/2026-11-05-migracao-3/`). Os 32 primeiros cobrem (com as três primeiras migrações): isolamento entre empresas, permissão por perfil (inclui só consulta e sem perfil), visitante sem login, integridade entre empresas, CNPJ, ausência de exclusão física, e auditoria (valor anterior, novo, autor, motivo, e **nem o dono do banco** consegue alterar ou apagar a auditoria). Os 183 novos cobrem a migração 3: convites, registro de acessos sem senha, assinatura eletrônica, quem elabora não aprova, inativar encerra sessões, mudança de perfil com motivo, bloqueio por tentativas, perfil só de consulta recusado em toda tabela, prazo de teste como parâmetro, entre outros. Para repetir: `cd testes && npm install && npm test`.

Os testes **não substituem** a verificação no Supabase de verdade: o PostgreSQL de teste simula só o `auth.uid()` e os papéis `anon` e `authenticated`.

## Situação

**Migração 8 (entrar sem empresa) aplicada em 06/11/2026**, com a função `login` v3 (registro em `execucao/2026-11-06-migracao-8/resultado.md`): quem confirmou o e-mail e ainda não criou a empresa passa a entrar e é levado a criar a empresa. Corrige defeito achado no primeiro uso real.

**Migração 9 (situação de três valores) aplicada em 06/11/2026**, com autorização do responsável (registro em `execucao/2026-11-06-migracao-9/resultado.md`): os cadastros passam a ter ativo, inativo e excluído (nada é apagado; excluir só o que nunca foi usado; restaurar com função própria; motivo e auditoria em toda mudança). Arquivo `migracoes/20261109090000_situacao_tres_valores.sql`; testes em `testes/testes_situacao_tres_valores.mjs` (367 de 367 passam no PGlite). O app (motor de cadastros) já usa as funções novas; ver o diário de bordo.

**Migração 10 (motivo obrigatório na alteração) aplicada em 06/11/2026**, com autorização do responsável (registro em `execucao/2026-11-06-migracao-10/resultado.md`): a alteração de cadastro só vale pela função `ilab.alterar_cadastro`, com motivo; arquivo `migracoes/20261110090000_motivo_na_alteracao.sql`; testes em `testes/testes_motivo_na_alteracao.mjs` (398 de 398 no PGlite).

**Migração 11 (Governança de Acesso: funções profissionais, grupos de usuários e profissionais) aplicada em 06/11/2026**, com autorização do responsável (registro em `execucao/2026-11-06-migracao-11/resultado.md`): arquivo `migracoes/20261111090000_governanca_acesso_cadastros.sql`; testes em `testes/testes_governanca_acesso.mjs` (434 de 434 no PGlite).

**Migração 16 (Base de conhecimento, etapa 2: fontes, Markdown, tipo Defeito e importação): escrita, testada e APLICADA no Supabase em 14/11/2026** (conferência em `execucao/2026-11-14-migracao-16/resultado.md`): arquivo `migracoes/20261116090000_base_conhecimento_fontes_e_importacao.sql`; testes em `testes/testes_kb_importacao.mjs` (total do banco: 669). As funções de importação só executam com a chave de serviço.

**Migração 17 (Base de conhecimento, Fase 2a: trechos, situação da leitura e busca por texto): escrita, testada e APLICADA no Supabase em 14/11/2026** (conferência em `execucao/2026-11-14-migracao-17/resultado.md`; a função `processar-versao` também foi publicada): arquivo `migracoes/20261117090000_base_conhecimento_trechos_e_busca.sql`; testes em `testes/testes_kb_busca.mjs` (total do banco: 741). Cria `kb_trechos`, `kb_processamento`, `sem_acento`, a busca `kb_buscar` e três funções que só a chave de serviço executa; a função de servidor `processar-versao` (em `supabase/functions/`) é quem lê o texto e grava os trechos.

**Migração 18 (Base de conhecimento, catálogo de regras de negócio): escrita, testada e APLICADA no Supabase em 14/11/2026** (conferência em `execucao/2026-11-14-migracao-18/resultado.md`): arquivo `migracoes/20261118090000_base_conhecimento_catalogo_de_regras.sql`; testes em `testes/testes_kb_regras.mjs` (total do banco: 813). Cria `kb_regras` (uma regra por linha, com a confidencialidade de cada regra), as funções de importação que só a chave de serviço executa (`kb_importar_regras`, `kb_marcar_regras_sumidas`) e a consulta `kb_buscar_regras` e `kb_regras_telas` (com o acesso de quem chama).


**Migração 19 (Base de conhecimento: imagens, filtro por módulo e busca por título e legenda): escrita, testada e APLICADA no Supabase em 14/11/2026** (conferência em `execucao/2026-11-14-migracao-19/resultado.md`): arquivo `migracoes/20261119090000_base_conhecimento_imagens_modulo_e_busca_por_titulo.sql`; testes em `testes/testes_kb_imagens_e_modulo.mjs` (total do banco: 857). Documentos aceitam imagem (PNG, JPG, JPEG e WEBP; a versão de imagem já nasce "pronta", sem texto a ler); `kb_buscar` passa a achar também pelo título, pela legenda e pela identificação oficial e aceita o filtro por módulo (novo parâmetro `p_modulo`, que sai do caminho do arquivo na fonte); `kb_modulos` lista os módulos.
**Migração 15 (Base de conhecimento, etapa 1: documentos e versões): escrita, testada e APLICADA no Supabase em 13/11/2026** (conferência em `execucao/2026-11-13-migracao-15/resultado.md`): arquivo `migracoes/20261115090000_base_conhecimento_documentos.sql`; testes em `testes/testes_base_conhecimento.mjs` (total do banco: 615). Cria `kb_documentos` e `kb_documento_versoes`, as funções de envio e o bucket privado `kb-documentos` do Storage; as regras do Storage precisam ser conferidas no Supabase real (`testes/verificar_estrutura.sql`).
**Migração 23 (Base de conhecimento, Fase 2c: perguntar à IA / AI Know): escrita e testada, AINDA NÃO APLICADA no Supabase** (aguarda a autorização do responsável): arquivo `migracoes/20261120090000_base_conhecimento_ia_perguntar.sql`; testes em `testes/testes_kb_ia_perguntar.mjs` (total do banco: 990). `kb_buscar_para_ia` acha os trechos que vão ao provedor de IA: roda com o acesso da própria pessoa, devolve só documento Público ou Interno (**Confidencial nunca vai**), aceita "qualquer palavra da pergunta" e tira texto repetido; `kb_ia_interacoes` registra cada pergunta (quem, quando, modelo, consumo, identificadores das fontes; nasce "não validada"), visível só para quem perguntou; `kb_registrar_interacao` é a única porta de gravação (só a chave de serviço). A permissão própria da IA (`kb.ia`) vem em outra migração; por enquanto vale `kb.documentos`.

**Migração 23 (exportar e imprimir a lista de Profissionais): APLICADA no Supabase em 18/11/2026** com autorização do responsável (registro e conferência em `execucao/2026-11-18-migracao-23/resultado.md`): `migracoes/20261120090000_exportar_profissionais.sql`; testes em `testes/testes_exportar_profissionais.mjs` (1.020 de 1.020 no PGlite, com os de todas as migrações). Cria `ilab.exportar_profissionais` (dados mínimos, CPF mascarado, filtros da lista, permissão "imprimir"), `ilab.registrar_impressao` e a ação **X** na auditoria. A migração já está no banco, então o app novo pode ser publicado (a lista chama `registrar_impressao` ao imprimir, em qualquer cadastro).

**Migrações 20, 21 e 22 (Profissional completo, dados de apoio e correção do search_path; a base de conhecimento usa 15 a 19): APLICADAS no Supabase em 15/11/2026** com autorização do responsável (registro e conferência em `execucao/2026-11-15-migracoes-20-22/resultado.md`): arquivos `migracoes/20261115090000_profissional_completo.sql` (colunas de dados pessoais, documentos, contatos, endereço e trabalho; regras no banco; ocupações e funções como vínculos com autor e data, que inativam e não apagam; `ilab.salvar_profissional`, `ilab.buscar_cep`; tabelas de apoio) e `migracoes/20261115100000_dados_de_apoio_profissional.sql` (UF e 5.571 municípios do IBGE, CBO, órgãos, operadoras; migra o CBO e a função já gravados). Testes em `testes/testes_profissional_completo.mjs` (635 de 635 no PGlite, com os das migrações anteriores). Os testes das migrações 11 a 14 passaram a usar `testes/_profissional_obrigatorio.mjs` (campos que o banco agora exige). Não havia profissionais gravados. A migração 22 (`20261115110000_sem_exclusao_fisica_search_path.sql`) fixa o `search_path` de uma função da 15 (aviso do Supabase).

**Migração 14 (Setor do profissional e a regra do "entrar de novo"): escrita, testada e APLICADA no Supabase em 13/11/2026** (conferência em `execucao/2026-11-13-migracao-14/resultado.md`): arquivo `migracoes/20261114090000_setor_e_novo_login.sql`; testes em `testes/testes_setor_e_novo_login.mjs` (548 de 548 no PGlite, com os das migrações anteriores). Cria `profissionais.setor_id` (só nível do tipo setor, ativo, da mesma empresa), a lista `ilab_interno.campos_que_exigem_novo_login` (hoje: setor e grupo do profissional) e `ilab.efeito_da_ultima_alteracao`, que lê a auditoria e diz se alguém precisa entrar de novo (só se o profissional tem conta). O app novo depende dela (já está no banco, então pode publicar).

**Migração 13 (Conta de usuário: ligada ao Profissional, com validade de, até): aplicada em 11/11/2026**, com autorização do responsável (registro em `execucao/2026-11-11-migracao-13/resultado.md`): arquivo `migracoes/20261113090000_conta_de_usuario.sql`; testes em `testes/testes_conta_de_usuario.mjs` (528 de 528 no PGlite, com os das migrações anteriores). Cria `ilab.criar_conta_usuario`, `ilab.alterar_conta_usuario` (perfis e validade, tudo ou nada), `ilab.alterar_validade_conta`, `ilab.listar_contas_usuario` e `ilab.listar_profissionais_sem_conta`; a validade entra em `empresa_atual()` e em `proximo_passo()` (login). A tela nova de Contas de usuário depende dela.

**Migração 12 (Governança Organizacional: estrutura em árvore e centros de custo) aplicada em 06/11/2026**, com autorização do responsável (registro em `execucao/2026-11-06-migracao-12/resultado.md`): arquivo `migracoes/20261112090000_governanca_organizacional.sql`; testes em `testes/testes_governanca_organizacional.mjs` (472 de 472 no PGlite).

**Migração 6 (inatividade conferida pelo servidor): aplicada em 05/11/2026** (21:38), sozinha, depois das 4, 5 e 7 (registro em `execucao/2026-11-05-aplicacao-4-5-7/resultado.md`). Conferido: portão ligado ao PostgREST, tabela `sessoes_atividade` com RLS, visitante só com `consultar_convite`. **A API responde com o portão ligado** (chamada de visitante em `consultar_convite`, com o schema `ilab` exposto por SQL em `pgrst.db_schemas`). Falta provar o portão com pessoa logada, que depende do app e da função `login` publicada.

**Migrações 4, 5 e 7 aplicadas em 05/11/2026** no projeto `LabPharma`, pelo responsável (registro em `execucao/2026-11-05-aplicacao-4-5-7/resultado.md`): empresa criada pela própria pessoa (validador de CNPJ), inativar e reativar cadastro com motivo, próximo passo do login e limites de tamanho. Conferido: 3 funções novas, validador de CNPJ correto, 18 de 18 tabelas com RLS, visitante só com `consultar_convite`. Antes delas, as provas reais da migração 3 passaram (8 de 8, limpeza 0 e 0).

**Migração 3 (login e segurança): aplicada em 05/11/2026** no projeto `LabPharma` (São Paulo), pelo responsável (registro em `execucao/2026-11-05-aplicacao-3/resultado.md`). Conferido: 18 tabelas com RLS, 38 políticas, 16 funções no catálogo, visitante sem privilégio em tabela e só com `consultar_convite`, 4 gatilhos de imutabilidade, só 7 tabelas com gravação direta, Health e Security Advisor sem avisos; Performance Advisor só com 13 sugestões Info de índice ainda sem uso (esperado em banco novo). **Pendentes:** as provas reais de senha, segundo fator e sessões, e o que depende do painel e do app.

**Migrações 1, 1.1 e 1.2 aplicadas em 03/11/2026** no projeto `LabPharma` do Supabase, na região **São Paulo** (registro em `execucao/2026-11-03-aplicacao-1/resultado.md`). Conferido: 12 tabelas com RLS, 32 políticas, 7 funções no catálogo, nenhum privilégio para visitante, e **nenhum aviso de segurança** do Supabase. Falta o que depende do painel (expor o schema `ilab`, desligar o cadastro público) e criar a primeira empresa.

## Como aplicar

1. Siga `PROMPT-APLICAR-BANCO.md` com o robô do seu PC, ou cole o arquivo da migração no **SQL Editor** do Supabase (funciona sem ferramenta nenhuma).
2. No painel: **Settings > API > Exposed schemas**, acrescente `ilab`.
3. Crie o primeiro usuário em **Authentication > Users** e anote o `id` dele. No SQL Editor: `select ilab_interno.criar_empresa('CODIGO-DA-EMPRESA', 'Nome da empresa', '<id do usuário>', 'Nome do administrador', 'e-mail do administrador');`.
4. Rode `testes/verificar_estrutura.sql` e confira os resultados esperados.

## Configurações do Supabase que a migração não faz

- **Região:** `sa-east-1` (São Paulo), pela LGPD e pelo acesso da ANVISA aos registros.
- **Cadastro público desligado** em Authentication (só entra quem foi convidado) e **verificação em duas etapas** ligada.
- **Nunca** colocar a chave de serviço (`service_role`) no navegador ou no git. O navegador usa só a chave pública (`anon`), e as regras de acesso protegem os dados.

## Próximos passos (ainda não feitos)

1. **Migração 2, a cadeia do lote:** recebimento, quarentena, amostragem, análise e laudo, aprovação, produção e liberação, ligadas por lote e usando os cadastros desta migração.
2. **Equipamentos e ambientes**, pontos de água e tipo de água (um só cadastro, sem a colisão que quebrou o CQ no legado).
3. **Planos e cobrança:** reaproveitar do KORbuild Finances o ciclo teste, carência e bloqueio (`workspace_subscriptions` e `get_workspace_access_status`) e a lista de super administradores da plataforma.
4. ~~Motivo da alteração por funções (RPC)~~ e ~~assinatura eletrônica~~: **feitos na migração 3** (`inativar_usuario`, `trocar_perfil_usuario`, `definir_permissao_perfil`, `assinar_registro` e outras). Falta aplicar a migração e ligar o app.
5. **Camada do app para o login:** função de borda que chama `registrar_acesso`, `bloquear_por_tentativas` e `registrar_troca_de_senha` com a chave de serviço, e envio dos e-mails de convite, aviso e nova senha.
