# Modelo de dados, migração 1

Schema `ilab`. Todas as tabelas têm `empresa_id` (direto ou pela tabela-mãe) e regras de acesso por linha. Diagrama:

```mermaid
erDiagram
  empresas ||--o{ usuarios : tem
  empresas ||--o{ perfis : tem
  perfis ||--o{ perfil_funcoes : "permite"
  funcoes ||--o{ perfil_funcoes : "é permitida em"
  usuarios ||--o{ usuario_perfis : "tem"
  perfis ||--o{ usuario_perfis : "é de"
  empresas ||--o{ unidades_medida : tem
  empresas ||--o{ pessoas_juridicas : tem
  empresas ||--o{ almoxarifados : tem
  almoxarifados ||--o{ enderecos_almoxarifado : tem
  unidades_medida ||--o{ materiais : "mede"
  empresas ||--o{ materiais : tem
  empresas ||--o{ auditoria : "registra"
```

## Tabelas

| Tabela | Para que serve | Falha do legado que resolve |
|---|---|---|
| `empresas` | O cliente (inquilino) do SaaS | O legado era instalado por cliente; aqui um ambiente atende várias empresas, isoladas |
| `usuarios` | Pessoas com acesso; o `id` é o do login do Supabase | Usuários e perfis copiados entre Principal e Estoque (`01-telas-repetidas.md`) |
| `perfis`, `perfil_funcoes`, `usuario_perfis` | Quem pode o quê (função e ação) | Perfil sem histórico no Estoque; função ligada à configuração errada (DV-EST-076) |
| `funcoes` | Catálogo das telas e rotinas controladas | Função inexistente no cadastro derrubava a tela para todos (DV-CQ-046) |
| `unidades_medida` | **Um só cadastro** de unidades | Três telas de unidade de medida em módulos diferentes |
| `pessoas_juridicas` | Fornecedores, fabricantes, transportadoras, clientes e laboratórios, com CNPJ válido e único | Cópias da pessoa jurídica por módulo |
| `almoxarifados`, `enderecos_almoxarifado` | Estrutura de armazenagem (quarentena, aprovado, reprovado, produção...) | Endereçamento que "finalizava com sucesso" e não gravava (DV-EST-016) |
| `materiais` | Insumos, embalagens e produtos, com unidade, controle de lote, exigência de análise e prazo de reteste | Vínculo frágil entre insumo da Produção e item do Estoque (regra de um item por insumo, mensagem genérica) |
| `auditoria` | Quem, o quê, quando, valor anterior e novo, motivo (quando informado). Só leitura e imutável | Trilha de auditoria por tela, sem garantia; RDC 658 art. 125 |

## Regras que o banco impõe

- Uma empresa nunca lê nem grava dados de outra, e o `empresa_id` de um registro não muda.
- Sigla de unidade, código de almoxarifado e de material, e CNPJ são únicos **dentro da empresa**.
- O CNPJ tem 14 dígitos; o tipo de pessoa jurídica, o de almoxarifado e o de material vêm de listas fechadas.
- Cadastros não são apagados: inativa-se, e a auditoria guarda o histórico.
- A auditoria não aceita alteração, exclusão nem esvaziamento, nem pelo dono do banco.
- Visitante sem login não vê nada.

## Migração 3: login e segurança

Arquivo `migracoes/20261105090000_login_seguranca.sql`. **Ainda não aplicada no Supabase** (só testada; ver `execucao/2026-11-05-migracao-3/resultado.md`). Desenho em `../docs/seguranca-e-acesso.md`.

```mermaid
erDiagram
  empresas ||--|| politica_seguranca : "regras de segurança"
  empresas ||--o{ convites : "convida"
  perfis ||--o{ convites : "perfil proposto"
  empresas ||--o{ acessos : "registra"
  empresas ||--o{ assinaturas : "registra"
  empresas ||--o{ avisos_admin : "avisa"
  usuarios ||--o{ acessos : "faz"
  usuarios ||--o{ assinaturas : "assina"
```

### Tabelas novas

| Tabela | Para que serve | Falha do legado ou do teste que resolve |
|---|---|---|
| `politica_seguranca` | Uma linha por empresa: senha mínima (12), validade da senha (desligada), inatividade (10 min), tentativas e janela (5 em 15 min), bloqueio (15 min), validade do convite (48 h), duas etapas para quem aprova (sim) e para administradores (não, a validar) | Regras fixas no código no legado (SEG-PRI-11 e 12) |
| `convites` | Convite com **resumo do token** (nunca o token), validade, uso único, quem convidou, perfil proposto, cancelamento | SEG-PRI-09: senha provisória previsível e visível |
| `acessos` | Entradas, falhas, bloqueios, trocas e redefinições de senha, assinaturas; quem, quando, resultado, IP e navegador como texto. **Sem campo de senha.** Imutável | SEG-PRI-02: senha digitada gravada no registro de acessos |
| `avisos_admin` | Aviso ao administrador (hoje: bloqueio por tentativas). O envio por e-mail é do servidor | SEG-PRI-12 |
| `assinaturas` | Quem assinou (sempre o usuário autenticado), significado (autor, revisor, aprovador, reprovador, liberador, anulador), hora do servidor, motivo, segundo fator, registro assinado. Imutável | Aprovações sem assinatura no legado (Guia 33, 9.3.2.3) |
| `parametros_plataforma` | Valores da plataforma que não ficam no código: `dias_teste` (365, provisório) e `dias_carencia` (6, provisório) | `docs/antes-de-lancar.md` |

### Campos novos

- `empresas`: `situacao_acesso` (teste, ativa, em carência, suspensa) e `teste_ate`. A situação **efetiva** é calculada pelas datas: passado o teste, entra em carência (só leitura) e depois suspensa (sem acesso).
- `usuarios`: `senha_a_trocar` (a sessão inteira é recusada até trocar), `senha_alterada_em` (para a validade da senha, se a empresa ligar) e `bloqueado_ate`.

### Regras que o banco passa a impor

- **Toda gravação confere função e ação no servidor.** Só 7 tabelas aceitam gravação direta pela API (cadastros, perfis e o nome do usuário). Ligar e desligar usuário, perfis de usuário, permissões de perfil, política, convites, acessos e assinaturas só mudam por funções que conferem a permissão, exigem motivo (quando é decisão) e deixam antes e depois na auditoria.
- **Quem elaborou não revisa, aprova, reprova, libera nem anula o próprio registro** (elaborou = criou o registro ou o assinou como autor).
- **Assinatura:** confere a senha de novo no servidor; quem aprova precisa do segundo fator; senha errada vira falha no registro de acessos e conta para o bloqueio.
- **Inativar usuário (por qualquer caminho) encerra as sessões na hora.** Ninguém inativa nem muda o perfil de si mesmo.
- **Bloqueio:** a 5ª falha em 15 minutos bloqueia por 15 minutos, avisa o administrador e recusa tudo da pessoa até o fim do bloqueio ou o desbloqueio com motivo.
- **Listas sem limite:** `listar_perfis` e `listar_usuarios` devolvem tudo; `vinculos_do_usuario` mostra o vínculo gravado mesmo de perfil inativo.
- **Quem executa o quê:** o visitante só consulta o estado de um convite; quem está logado chama as funções da pessoa (conferindo a permissão); `registrar_acesso`, `bloquear_por_tentativas` e `registrar_troca_de_senha` são só do servidor (chave de serviço).

### Funções novas (schema `ilab`)

`meu_estado`, `listar_perfis`, `vinculos_do_usuario`, `listar_usuarios`, `criar_convite`, `cancelar_convite`, `consultar_convite`, `aceitar_convite`, `inativar_usuario`, `reativar_usuario`, `trocar_perfil_usuario`, `exigir_troca_de_senha`, `desbloquear_usuario`, `marcar_aviso_lido`, `definir_permissao_perfil`, `definir_situacao_perfil`, `alterar_politica_seguranca`, `assinar_registro`, `registrar_acesso`, `bloquear_por_tentativas`, `registrar_troca_de_senha` (e `minhas_permissoes`, que passou a devolver vazio para quem não pode usar o sistema).

### Funções de catálogo novas

`acesso.registro_acessos`, `acesso.politica_seguranca`, `assinatura.consulta` e uma por significado de assinatura (`assinatura.autor`, `.revisor`, `.aprovador`, `.reprovador`, `.liberador`, `.anulador`).

### Perfis

O Administrador criado com a empresa tem tudo **menos** assinar aprovações (regra de ouro, a validar). `ilab_interno.criar_perfis_de_teste(empresa)` cria os 22 perfis de teste (prefixo `T-`), um por papel da matriz proposta; **só para dados de teste**. Por enquanto só têm as funções de cadastro, acesso e assinatura: as funções da cadeia do lote entram com a migração 2.

## Base de conhecimento, etapa 1 (migração 15, não aplicada)

| Tabela | Para que serve |
|---|---|
| `kb_documentos` | Um documento da base: título, legenda opcional, tipo (norma, regra de negócio, especificação, fluxo, guia, outro), origem (ANVISA, legado, upload próprio, outro), confidencialidade (público, interno, confidencial), data da fonte, identificação oficial (por exemplo "RDC 658/2022"), data da consulta e situação lida (vigente, revogada, alterada, não verificada). Situação do cadastro: ativo, inativo ou excluído. |
| `kb_documento_versoes` | Cada arquivo enviado do documento: número da versão (dado pelo banco), caminho no Storage, nome original, tipo (txt, docx, pdf), tamanho (até 50 MB) e checksum SHA-256. **Nunca se altera nem se apaga.** A versão atual é a de maior número. |

Regras: escrita só pelas funções `ilab.kb_criar_documento`, `ilab.kb_nova_versao`, `ilab.alterar_cadastro` e `ilab.mudar_situacao`; documento da ANVISA exige a data da consulta; confidencial só para a função `kb.documentos_confidenciais`; o arquivo fica no bucket privado `kb-documentos`, no caminho `empresa/documento/versão.extensão`. `ilab.kb_arquivo_ja_existe(checksum)` avisa de arquivo repetido.

## Migração 24: cadastro único de material

Arquivo `migracoes/20261204090000_material_cadastro_unico.sql`. **Aplicada no Supabase em 04/12/2026** (ver `execucao/2026-12-04-migracao-24/resultado.md`); 91 testes em `testes/testes_material_cadastro_unico.mjs`, total do banco: 1112. Desenho e decisões em `../docs/roadmap/cadastro-unico-de-material.md`.

Um só cadastro de material no lugar dos 20 cadastros de produto, item e material do legado (Estoque, Produção, CQ e GQ). `materiais` ganha o núcleo completo; o que só alguns tipos têm vai para extensões de um para um.

```mermaid
erDiagram
  empresas ||--o{ classificacoes_material : tem
  classificacoes_material ||--o{ classificacoes_material : "contém (até 4 níveis)"
  classificacoes_material ||--o{ materiais : classifica
  almoxarifados ||--o{ materiais : "almoxarifado padrão"
  materiais ||--o| materiais_insumo : "insumo farmacêutico"
  materiais ||--o| materiais_medicamento : "medicamento"
  materiais ||--o| materiais_embalagem : "embalagem"
  materiais ||--o{ materiais_fornecedores : "fornecedor ou fabricante"
  pessoas_juridicas ||--o{ materiais_fornecedores : "é"
```

| Tabela | Para que serve | Falha do legado que resolve |
|---|---|---|
| `materiais` (ampliada) | Núcleo: tipo (agora com "material de apoio"), classificação, NCM, **um só conjunto** de controles de qualidade (lote, validade, destruição, teor, umidade, retenção, referência, estabilidade) e regulatórios (ANVISA, Polícia Federal, Exército, substância controlada), armazenagem, estoque mínimo e máximo, fornecedor aprovado | Os mesmos controles configurados em três lugares (Item, Insumos diversos e Insumos de produção), que podiam se contradizer (CT-PRO-054); estoque mínimo maior que o máximo aceito |
| `classificacoes_material` | Uma árvore (até 4 níveis) | Grupo, subgrupo, classe, classificação do item, categoria de produto e classificação de insumos |
| `materiais_insumo` | DCB e importado, só para insumo ativo e excipiente | Insumo principal, diversos e de produção (três cadastros) |
| `materiais_medicamento` | Registro na ANVISA e validade (ou notificação simplificada), forma, via, classe terapêutica, composição, conservação, GTIN com dígito verificador | Registro vencido aceito (CT-PRO-041 a 045); registro em três lugares (Produto, histórico da GQ e pedido de IUM) |
| `materiais_embalagem` | Acondicionamento e apresentação, só para embalagens | Embalagem/apresentação e acondicionamento duplicados entre Estoque e Produção |
| `materiais_fornecedores` | Pessoa jurídica (fornecedor ou fabricante) por material, com o código dele no fornecedor | Qualificação presa à nota fiscal; a da GQ passa a ligar a este vínculo |

Regras que o banco impõe (a tela só mostra): o tipo define a extensão; insumo ativo exige DCB; medicamento exige registro e validade, ou notificação simplificada, e **não aceita registro vencido**; o material que já foi usado por outro registro não muda de tipo nem dos controles de lote e validade; a classificação não forma ciclo nem passa de 4 níveis; só vira fornecedor quem tem o papel na pessoa jurídica; código (letras, ponto, hífen e sublinhado) e descrição únicos entre os não excluídos; os dados das extensões e dos fornecedores não contam como "uso" para a exclusão do material. Alerta: `ilab.registros_a_vencer(dias)`. Os dois cadastros de tabela usam a situação em três valores, o motivo na alteração e a auditoria das migrações 9 e 10.


## Migração 35: Checklist e inspeção do veículo, fatia 3a (aplicada em 30/12/2026)

Arquivo `banco/migracoes/20270104090000_checklist_e_inspecao_do_veiculo.sql`; análise AR-REC-01 (D-REC-01 a 07 aprovadas em 30/12/2026).

- `checklist_modelos` e `checklist_modelo_perguntas` (a pergunta que sai do modelo fica inativa, não se apaga).
- `inspecoes_veiculo` e `inspecao_respostas`: **imutáveis** (nem pelo dono do banco; só o vínculo com o recebimento pode ser gravado, uma vez). A inspeção guarda o texto das perguntas da época.
- `salvar_checklist_modelo`, `listar_checklist_modelos`, `registrar_inspecao_veiculo` (o **parecer é calculado no banco**: reprovado se alguma pergunta obrigatória não for "conforme"; todas as perguntas precisam de resposta; não conformidade exige explicação; placa validada), `listar_inspecoes_veiculo`, `respostas_da_inspecao`, `exportar_inspecoes_veiculo` (registrada) e `ilab_interno.inspecao_impedimento` (aprovada, dentro do prazo, ainda não usada; será chamada pelo recebimento, fatia 3b).
- Funções de acesso `estoque.checklist_veiculo` e `estoque.inspecao_veiculo`; parâmetro `validade_inspecao_veiculo_horas` (padrão 24).

## Migração 34: Qualificação de fornecedor, versão mínima (aplicada em 29/12/2026)

Arquivo `banco/migracoes/20270103090000_qualificacao_de_fornecedor.sql`; análise AR-QUA-01 (D-QUA-01 a 06 aprovadas em 29/12/2026).

- `qualificacoes_fornecedor` (uma por vínculo `materiais_fornecedores`: situação, validade, restrições, avaliação e decisão) e `qualificacao_historico` (imutável; guarda a assinatura usada, que vale para uma só decisão). Só funções gravam.
- `ilab.avaliar_fornecedor` (quem avalia fica registrado) e `ilab.decidir_qualificacao`: exige função, avaliação pendente, **quem avaliou não decide**, assinatura própria (aprovador, ou reprovador ao desqualificar) feita há no máximo 10 minutos e depois da avaliação, validade futura e restrições no condicional.
- `ilab_interno.fornecedor_impedimento` / `ilab.fornecedor_pode_fornecer`: a pergunta única do recebimento. Só material que exige análise exige qualificação; vencida vale como sem qualificação; condicional depende do parâmetro `aceita_fornecedor_condicional`.
- `listar_qualificacoes`, `historico_da_qualificacao`, `exportar_qualificacoes` (registrada). Função de acesso `qualidade.qualificacao_fornecedor`. Parâmetros `aceita_fornecedor_condicional`, `validade_padrao_qualificacao_meses` e `dias_aviso_qualificacao`; tipo de aviso `qualificacao_de_fornecedor` na Central.

## Migração 33: Lote e situação única do lote (aplicada em 29/12/2026)

Arquivo `banco/migracoes/20270102090000_lote_e_situacao.sql`; análise AR-LOT-01 (D-LOT-01 a 06 aprovadas em 29/12/2026).

- `lotes` (material, número interno `AAAA-NNNNNN`, lote do fabricante, validade, quantidade inicial, **situação única**: quarentena, em análise, aprovado, reprovado, retido), `lote_historico` (imutável, também por truncate) e `lote_sequencias`. Só funções gravam.
- `ilab_interno.criar_lote` (usada pelo recebimento): recusa lote vencido e exige validade quando o material controla; nasce em quarentena se o material exige análise, senão aprovado. `ilab_interno.mudar_situacao_lote`: matriz de transições; aprovar e reprovar só com origem "laudo" (Onda 2b); confere a situação que a tela mostrava; muda situação e histórico num só ato. `ilab_interno.lote_impedimento`: a pergunta única "o lote pode ser usado?" (aprovado e dentro da validade).
- API: `reter_lote`, `liberar_retencao_lote` (motivo obrigatório), `listar_lotes`, `historico_do_lote`, `exportar_lotes` (registrada), `lote_pode_ser_usado`. Função de acesso `estoque.lotes`.
- Parâmetro `dias_aviso_validade_lote` (padrão 30) e tipo de aviso `validade_de_lote` na Central de Notificações.

## Migração 32: Central de Notificações (aplicada em 29/12/2026)

Arquivo `banco/migracoes/20261231090000_central_de_notificacoes.sql`; análise AR-NOT-01 (decisões D-NOT-01 a 06 aprovadas em 29/12/2026).

- `notificacao_tipos` (catálogo, só por migração: módulo, função de acesso de destino, função-fonte `avisos_*`) e `notificacao_leituras` (lido por pessoa, por aviso e versão do prazo; só as funções gravam).
- Fontes (`ilab_interno.avisos_*`): `avisos_registro_anvisa` (usa o parâmetro `dias_aviso_registro_anvisa`; vencido é crítico), `avisos_parametro_nao_definido` e `avisos_conta_bloqueada`. Calculam do dado na hora; sem rotina agendada.
- `ilab.minhas_notificacoes` (modos "não lidos" e "pendências", filtros, paginação, mais graves primeiro), `ilab.contar_notificacoes` (sino), `marcar_notificacao_lida`, `marcar_notificacoes_lidas`. Uma fonte com erro não derruba a Central.
- Lido não é resolvido: a pendência fica até a origem ser corrigida; prazo que muda vira aviso novo.

## Migração 31: Configuração da Plataforma (aplicada em 29/12/2026)

Arquivo `banco/migracoes/20261230090000_configuracao_da_plataforma.sql`; análise AR-CFG-01 (decisões D-CFG-01 a 06 aprovadas em 29/12/2026).

- `parametros_catalogo` (14 parâmetros, definidos só por migração: tipo, faixa, padrão, se é obrigatório, valor rigoroso) e `parametros_empresa` (valor por empresa, com marca "afrouxou"; só as funções gravam; auditada).
- Parâmetro numérico obrigatório **não tem padrão** (o banco recusa um catálogo que tente inventar um).
- `ilab.salvar_parametros(valores, motivo, lido_em)`: tudo ou nada, motivo obrigatório, "Nada mudou.", recusa de valor mudado desde que a tela abriu; marca quando sai do valor mais rigoroso.
- `ilab.listar_parametros`, `historico_do_parametro`, `exportar_parametros` (permissão de imprimir, auditada), `ilab.valor_do_parametro` (leitura única para os módulos; obrigatório vazio recusa com «Defina … em Configuração»).
- `ilab.registros_a_vencer_da_empresa`: o aviso de registro ANVISA usa `dias_aviso_registro_anvisa` (antes eram 90 dias escritos na tela).
- Função nova `cadastros.parametros`, dada ao perfil Administrador. A aba Segurança usa a função que já existia (`alterar_politica_seguranca`).

## Migração 30: salvar material tudo ou nada e exportações (aplicada em 29/12/2026)

Arquivo `banco/migracoes/20261229090000_salvar_material_e_exportacoes.sql`; análise AR-MA-01 (decisões D-MA-01 a 06 aprovadas em 29/12/2026).

- `ilab.salvar_material(id, dados, extensão, fornecedores, motivo)`: grava o material, os dados do seu tipo (insumo, medicamento ou embalagem) e os fornecedores numa transação só; qualquer falha desfaz tudo. Exige os dados do tipo (DCB no insumo ativo; medicamento no produto acabado; acondicionamento ou apresentação na embalagem). Alteração exige motivo e recusa "Nada mudou". Fornecedor retirado fica inativo; o mesmo volta reativado, sem duplicar.
- `ilab.exportar_materiais` e `ilab.exportar_classificacoes_material` (permissão imprimir, registradas na auditoria).
- As funções genéricas não mudam.

## Migração 29: almoxarifados e endereços do estoque (aplicada em 28/12/2026)

Arquivo `banco/migracoes/20261228090000_almoxarifados_e_enderecos.sql`; análise AR-AL-01 (decisões D-AL-01 a 06 aprovadas em 28/12/2026).

- `almoxarifados`: código conferido (maiúsculas, único sem diferenciar caixa, não muda); o tipo só muda se não contradisser as marcações dos locais.
- `enderecos_almoxarifado` vira árvore de quatro níveis: `nivel` (local, rua, coluna, andar), `pai_id`, `codigo_completo` (montado pelo banco), código único dentro do mesmo pai. Só no local: `sigla` (1 a 4, única no almoxarifado), marcações `quarentena`, `refrigerado`, `controlado`, `umidade_controlada`, `refugo` (texto em `marcacoes`) e `condicao_armazenagem_id`.
- Segregação: quarentena só em almoxarifado de quarentena ou geral; refugo só em reprovado ou geral. Inativa-se de baixo para cima.
- Funções `ilab.exportar_almoxarifados` e `ilab.exportar_enderecos_almoxarifado`.
- Fora (Onda 2): ligação grupo x almoxarifado e travas que dependem de saldo.

## Migração 28: condições de armazenagem e conversão de unidades (aplicada em 27/12/2026)

| Tabela | O que guarda |
|---|---|
| `condicoes_armazenagem` | Código gerado (CA-0001), nome único, temperatura mínima e máxima (°C), umidade máxima (%), proteger da luz, observações. O Material aponta para ela (`materiais.condicao_armazenagem_id`, no lugar do texto livre). |
| `conversoes_unidade` | Unidade de origem e de destino, fator (0,000001 a 1.000.000) e, se for o caso, o material. Sem material: só mesma grandeza. A inversa não se cadastra. |

Conta pela função `ilab.converter_quantidade` (recusa se não há conversão cadastrada).

## Migração 27: pessoas jurídicas completo (aplicada em 26/12/2026)

| Tabela | O que guarda |
|---|---|
| `pessoas_juridicas` (ampliada) | Ganha `codigo` (PJ-000001, por empresa, imutável), `inscricao_estadual`, `inscricao_municipal` e `site`. O CNPJ aceita letras e números (14 caracteres, dígitos verificadores conferidos). Pelo menos um papel; papel em uso por material ativo não se retira. |
| `pessoa_juridica_enderecos` | Matriz, filial, entrega ou cobrança (uma matriz ativa por pessoa). Retirar = inativar, com motivo. |
| `pessoa_juridica_contatos` | Nome, função, e-mail e telefone (e-mail ou telefone obrigatório). Fornecedor e transportadora ativos exigem um contato. |
| `ilab_interno.sequencias` | Contador por empresa e nome (hoje, o código das pessoas jurídicas). |

Gravação pela função `ilab.salvar_pessoa_juridica` (uma transação só); leitura direta por RLS.

## Migração 25: avaliação do iLabs pelo cliente (aplicada em 01/01/2027)

Origem: `docs/roadmap/formularios-de-avaliacao-do-cliente.md` (09/12/2026). Arquivo: `banco/migracoes/20261209090000_avaliacao_do_cliente.sql`; testes em `banco/testes/testes_avaliacao_do_cliente.mjs`.

| Tabela | Formulário | Para que serve |
|---|---|---|
| `avaliacoes_fornecedor` e `avaliacoes_fornecedor_itens` | A | Avaliação do fornecedor com as 12 perguntas (A1 a A12); só conclui com todas avaliadas; concluída, não muda |
| `avaliacoes_funcao` | B | Uma avaliação por uso de uma tela: tarefa, resultado, notas, tipo (defeito, melhoria, dúvida) e gravidade; não se altera |
| `aceites_versao` | C | Decisão sobre uma versão nova; não aceita se há defeito que impede o uso, se os testes não foram repetidos com sucesso ou se a pessoa não leu o que mudou; não se altera |
| `avaliacoes_periodicas` | D | Avaliação do art. 35: adequação, incidentes, satisfação, recomendação (0 a 10), revalidação; não se altera |

`ilab.painel_avaliacoes()` calcula as contas do painel (pontuação do fornecedor, nota e taxas das funções, aceite sem regressão, satisfação e NPS) só sobre a empresa de quem chama. Tudo por empresa (RLS), com trilha de auditoria e sem exclusão física. Quatro funções novas no catálogo ("Avaliação do sistema"), dadas ao perfil Administrador.

## Migração 36: Recebimento de material, fatia 3b (aplicada em 31/12/2026)

Arquivo `banco/migracoes/20270105090000_recebimento_de_material.sql`; análise AR-REC-01.

- **Tabelas:** `recebimentos` (situação registrado → conferido → autorizado → endereçado, ou recusado; `versao` sobe a cada passo, para o aviso "o recebimento mudou desde que você abriu a tela"), `recebimento_itens`, `recebimento_historico` e `recebimento_enderecamentos` (os dois últimos não se alteram nem se apagam), `recebimento_sequencias` (número REC-AAAA-NNNNNN), `solicitacoes_analise` (mínima: abre sozinha ao endereçar material que exige análise; o Controle da Qualidade completo é da Onda 3).
- **Funções:** `registrar_recebimento`, `conferir_recebimento` (assina como revisor), `autorizar_recebimento` (assina como aprovador; **cria os lotes** com a quantidade conferida), `enderecar_item_recebimento`, `recusar_recebimento`, `listar_recebimentos`, `itens_do_recebimento`, `historico_do_recebimento`, `exportar_recebimentos`.
- **Regras no banco:** inspeção aprovada, recente e ainda não usada; fornecedor qualificado (conferido de novo na autorização); validade obrigatória e não vencida; lote exatamente como digitado; quem registra, quem confere e quem autoriza são pessoas diferentes; divergência de quantidade exige justificativa; material que exige análise só vai para almoxarifado de quarentena; recusa só antes da autorização.
- **Funções de acesso:** `estoque.recebimento`, `estoque.recebimento_conferir`, `estoque.recebimento_autorizar`, `estoque.recebimento_enderecar`. **Parâmetro:** `horas_aviso_recebimento_parado` (padrão 24; agora 20 parâmetros). **Aviso:** `recebimento_parado`.
- Testes: `testes_recebimento.mjs` (suíte: 1731 passaram, 0 falharam).

## Migração 37: Ficha do lote, fatia 4 (aplicada em 31/12/2026)

Arquivo `banco/migracoes/20270106090000_ficha_do_lote.sql`; análise AR-LOT-02. **Só consulta: nenhuma tabela nova.**

- **Funções:** `ficha_do_lote(lote)` (origem, inspeção do veículo, quem registrou/conferiu/autorizou, endereço do recebimento, solicitação de análise, disponibilidade pela regra única `lote_impedimento`, linha do tempo reunida) e `exportar_ficha_do_lote(lote)` (seção, campo, valor; registra emissão).
- **Permissões por parte:** lote e disponibilidade exigem `estoque.lotes`; origem, inspeção, responsáveis, localização e análise exigem `estoque.recebimento`; a linha do tempo mostra os passos do lote com o histórico de lotes e os do recebimento com o histórico de recebimento. Parte sem permissão volta como "sem permissão".
- Lote sem recebimento (entrada avulsa) abre sem erro. Testes: `testes_ficha_lote.mjs` (suíte: 1759 passaram, 0 falharam).

## Migração 38: Entrada avulsa e etiquetas do lote, fatia 5 (aplicada em 31/12/2026)

Arquivo `banco/migracoes/20270107090000_entrada_avulsa_e_etiquetas.sql`; análise AR-ENT-01.

- **Tabelas:** `motivos_entrada` (por empresa, ativo/inativo, tipo a que se aplica), `entradas` (registrada → autorizada → endereçada, ou recusada; `versao` para "mudou desde que você abriu a tela"), `entrada_itens`, `entrada_historico` e `entrada_enderecamentos` (imutáveis), `entrada_sequencias` (número ENT-AAAA-NNNNNN), `etiqueta_emissoes` (imutável; uma linha por via). `solicitacoes_analise` passou a aceitar a origem "entrada" e ganhou o tipo de análise (normal ou produto acabado).
- **Funções:** `registrar_entrada`, `autorizar_entrada` (assina como aprovador; **cria os lotes**), `enderecar_item_entrada`, `recusar_entrada`, `listar_entradas`, `itens_da_entrada`, `historico_da_entrada`, `exportar_entradas`, `salvar_motivo_entrada`, `listar_motivos_entrada`, `emitir_etiqueta_lote`, `listar_etiquetas_do_lote`.
- **Regras no banco:** motivo ativo e do tipo certo; produto acabado exige ordem de produção; lote vencido, em branco ou repetido recusado; devolução exige lote de origem do mesmo material e cria **lote novo** (número do origem + `-DEV`n, validade do origem), em quarentena quando o material exige análise; quem registra não autoriza; etiqueta traz a situação real do lote, segunda via exige motivo e etiqueta de aprovado só sai para lote aprovado e dentro da validade.
- **Funções de acesso:** `estoque.entrada`, `estoque.entrada_autorizar`, `estoque.entrada_enderecar`, `estoque.motivos_entrada`, `estoque.etiquetas`. **Aviso:** `entrada_parada` (usa o parâmetro `horas_aviso_recebimento_parado`).
- Testes: `testes_entrada_etiquetas.mjs` (suíte: 1837 passaram, 0 falharam).

## Migração 39: Amostras de retenção e referência, fatia 6 (aplicada em 31/12/2026)

Arquivo `banco/migracoes/20270108090000_amostras_de_retencao.sql`; análise AR-AMO-01.

- **Tabelas:** `amostras` (número AMO-AAAA-NNNNNN, lote, tipo retenção/referência, categoria de guarda, saldo, **data limite calculada pelo banco**, situação guardada/encerrada, versão), `amostra_pedidos` (saída antes do prazo: pendente, autorizado, recusado), `amostra_movimentos` (imutável: entrada e cada saída, com assinatura e autorizador), `motivos_saida_amostra` (por empresa), `amostra_sequencias`. `almoxarifados` ganha o tipo **amostra**.
- **Funções:** `guardar_amostra`, `dar_saida_amostra` (só depois do prazo, com assinatura "autor"), `pedir_saida_antecipada`, `autorizar_saida_antecipada` (assinatura "aprovador" de outra pessoa), `recusar_saida_antecipada`, `listar_amostras`, `pedidos_da_amostra`, `historico_da_amostra`, `exportar_amostras`, `salvar_motivo_saida_amostra`, `listar_motivos_saida_amostra`.
- **Regras no banco:** só lote aprovado e material com a marca do tipo; data limite = validade do lote + dias de guarda (produto acabado 365, grande volume 30, matéria-prima 0), **sempre pelo menos o mínimo da norma**, mesmo que o parâmetro da empresa seja menor; endereço só de almoxarifado ativo do tipo amostra ou geral; saída antes do prazo exige justificativa e outra pessoa assinando; quem pediu não autoriza; assinatura própria, de até 10 minutos, não reutilizada; amostra não entra no saldo do lote.
- **Funções de acesso:** `estoque.amostras`, `estoque.amostras_autorizar`, `estoque.motivos_saida_amostra`. **Parâmetros novos (agora 23):** `dias_guarda_amostra_produto_acabado` (mín. 365), `dias_guarda_amostra_grande_volume` (mín. 30), `dias_aviso_prazo_amostra`. **Aviso:** `amostra_prazo`.
- **Pendência registrada:** o recebimento ainda aceita endereçar material de estoque comum num almoxarifado do tipo "amostra" (o saldo disponível é da Onda 3); revisar quando houver disponibilidade.
- Testes: `testes_amostras.mjs` (suíte: 1897 passaram, 0 falharam).

## Migração 40: Regras de amostragem e de análise com versão aprovada, Onda 2b fatia 1 (aplicada em 31/12/2026)

Arquivo `banco/migracoes/20270109090000_regras_de_amostragem_e_analise.sql`; análise AR-REG-01 (decisões D-REG-01 a 06 aprovadas em 31/12/2026).

- **Tabelas:** `regras_amostragem` e `regras_analise` (número RAM/RAN-NNNNNN, número de versão da regra, situação rascunho, em aprovação, vigente, substituída ou descartada, quem cadastrou, enviou e aprovou, versão de controle de gravação); `regra_historico` (imutável); `padroes_referencia` (código, lote, validade, fornecedor, material); `regra_sequencias`.
- **Garantias no banco:** só uma regra vigente e só uma aberta (rascunho ou em aprovação) por material, tipo de análise e (na análise) ensaio; mínimo nunca maior que o máximo (inclusive com zero e negativos); quantidade maior que zero; tolerância percentual até 100; regra vigente nunca é alterada no mesmo registro; aprovação exige assinatura "aprovador" própria (até 10 min, posterior ao envio, não reutilizada), a função `qualidade.regras_aprovar` e pessoa diferente de quem cadastrou; aprovar a nova versão marca a anterior como substituída na mesma transação.
- **Funções:** `salvar_regra_amostragem`, `salvar_regra_analise`, `enviar_regra`, `aprovar_regra`, `devolver_regra`, `descartar_regra`, `nova_versao_regra`, `listar_regras`, `detalhe_da_regra`, `historico_da_regra`, `regra_vigente` (a pergunta única que as fatias 2 e 3 usarão), `exportar_regras`, `salvar_padrao_referencia`, `listar_padroes_referencia`; internas `padrao_impedimento` (padrão vencido ou inativo não pode ser usado) e avisos.
- **Funções de acesso:** `qualidade.regras`, `qualidade.regras_aprovar`, `qualidade.padroes_referencia`. **Parâmetros novos (agora 25):** `horas_aviso_regra_em_aprovacao` (48) e `dias_aviso_padrao_referencia` (30), na aba Estoque, grupo Qualidade. **Avisos:** `regra_em_aprovacao`, `padrao_referencia`.
- **Fora desta fatia:** nada trava ainda por falta de regra vigente; a trava entra na fatia 2 (amostragem), onde a regra é usada.
- Testes: `testes_regras.mjs` (suíte: 1979 passaram, 0 falharam). Telas: Regras de amostragem e de análise (`qualidade/regras`) e Padrões de referência (`qualidade/padroes-de-referencia`).

## Migração 58: grupos de usuários enxergam os almoxarifados (aplicada em 31/12/2026)

- **Tabelas (2):** `almoxarifado_grupos` (almoxarifado × grupo, ativo ou inativo, auditada) e `profissional_grupos` (grupos adicionais da pessoa; o principal segue em `profissionais.grupo_id`). Só leitura por RLS; escrita só pelas funções.
- **Regra:** almoxarifado sem grupo ativo ligado é visível a todos; com grupo, só a quem pertence a um deles (nenhum perfil escapa no estoque). O grupo inativo não conta. Desligar o último grupo de um almoxarifado com saldo é recusado.
- **Funções novas:** `ligar_grupo_almoxarifado`, `desligar_grupo_almoxarifado`, `adicionar_grupo_profissional`, `retirar_grupo_profissional`, `grupos_do_almoxarifado`, `grupos_para_ligar`; interna `almoxarifado_visivel`.
- **Substituídas (mesmas assinaturas):** `exigir_acesso_almoxarifado`, `exigir_acesso_endereco`, `listar_saldos`, `historico_de_movimentos`, `listar_solicitacoes` (trocam o setor pelo grupo). Sem função de acesso nova (usa `cadastros.almoxarifados` e `acesso.profissionais`).

## Migração 57: Laudo do CQ, fatia 4 da Onda 2b (aplicada em 31/12/2026)

- **Tabelas (2):** `laudos` (LAU-AAAA-NNNNNN; aprovado ou reprovado; vigente ou substituído; validade; assinatura; uma vigente por análise) e `laudo_historico` (imutável: emitido, reaberto, etiqueta impressa com cópias). Só leitura por RLS; escrita só pelas funções. A tabela `analises` ganha `pedido_id` (reanálise ou revalidação).
- **Funções de acesso (2):** `qualidade.laudo` e `qualidade.etiqueta`.
- **Parâmetros (2, catálogo 40 → 42):** `laudo_validade_padrao_dias` (365) e `laudo_dias_aviso_vencer` (30). **Aviso:** `laudo_a_vencer`.
- **Regras:** só emite laudo de análise concluída; quem digitou ou concluiu ensaio não emite; resultado fora do limite só se reprova; reprovar exige motivo e aprovar exige validade futura; assinatura de aprovador; mesma transação muda o lote (`laudo`), a solicitação e o pedido de reanálise; lote só aprova com laudo aprovado em todos os tipos exigidos, e uma reprovação reprova; laudo emitido não se altera nem se cancela, só se reabre (justificativa e assinatura), e o lote volta a "em análise"; etiqueta só de laudo vigente, com cada impressão registrada.
- **Substituídas:** `mudar_situacao_lote` (aceita reabrir: aprovado ou reprovado para em análise, origem laudo), `programar_analise` e `solicitacoes_para_analise` (aceitam a rodada de reanálise).
- **Funções:** `emitir_laudo`, `reabrir_laudo`, `analises_para_laudo`, `ensaios_para_laudo`, `listar_laudos`, `historico_do_laudo`, `exportar_laudos`, `laudos_para_etiqueta`, `registrar_etiqueta`.

## Migração 56: Análise do CQ, fatia 3 da Onda 2b (aplicada em 31/12/2026)

- **Tabelas (3):** `analises` (ANA-AAAA-NNNNNN; programada, em_andamento, concluida, cancelada; uma ativa por solicitação e tipo; marca `tem_fora_limite`), `analise_ensaios` (copiados da regra de análise vigente na programação, com número e versão da regra, limites, resultado, classificação dentro ou fora, equipamento, padrão, cálculo, teor) e `analise_historico` (imutável, com o valor anterior das correções). Só leitura por RLS; escrita só pelas funções.
- **Funções de acesso (3):** `qualidade.analise` (programar e consultar), `qualidade.analise_fq` e `qualidade.analise_micro` (o analista do tipo digita e conclui).
- **Parâmetros (4, catálogo 36 → 40):** `analise_exige_treinamento`, `analise_exige_calibracao_valida` e `analise_exige_padrao` (desligados; ganchos `analista_treinado` e `equipamento_calibrado`) e `analise_dias_sem_laudo` (5).
- **Regras:** só programa com amostragem concluída do tipo e regra de análise vigente; só o analista programado digita e conclui; resultado numérico nunca vira zero; limites incluídos; fora do limite exige observação; equipamento obrigatório (bem ativo, equipamento ou instrumento); padrão ativo e dentro da validade na data do ensaio; ensaio que exige teor exige o teor; correção só antes de concluir, com motivo; concluir exige todos os ensaios e a assinatura do analista (autor); concluída não muda nem cancela; o primeiro resultado leva o lote de quarentena a em análise (origem `analise`).
- **Avisos (2):** `analise_atrasada` e `analise_sem_laudo`.
- **Funções:** `programar_analise`, `reagendar_analise`, `cancelar_analise`, `registrar_resultado`, `concluir_analise`, `solicitacoes_para_analise`, `analistas`, `equipamentos_para_analise`, `padroes_para_analise`, `listar_analises`, `detalhe_da_analise`, `historico_da_analise`, `exportar_analises`.

## Migração 55: Composição do material, com versão aprovada (aplicada em 31/12/2026)

- **Tabelas (3):** `material_composicoes` (COM-NNNNNN; versão; rascunho, em_aprovacao, vigente, substituida, descartada; quantidade-base e rendimento esperado), `material_composicao_itens` (item, quantidade e perda de 0 a 50 %; só mudam em rascunho) e `material_composicao_historico` (imutável). Só leitura por RLS; escrita só pelas funções.
- **Regras:** só produto acabado e produto intermediário têm composição; item de qualquer tipo, menos produto acabado, ativo, sem repetir e sem ciclo (mesmo em três níveis); uma só versão vigente e uma só aberta por material; aprova quem não elaborou nem enviou, com assinatura (aprovador); nova versão copia a vigente e guarda a versão de origem e o motivo; a aprovação substitui a anterior na mesma transação. Gatilho em `materiais`: tipo e unidade não mudam com composição nem como item de composição vigente.
- **Funções de acesso (2):** `principal.composicao` (elaborar, consultar, exportar), `principal.composicao_aprovar` (aprovar e devolver).
- **Parâmetro (1, catálogo 35 → 36):** `composicao_exige_mudanca` (padrão desligado; gancho para o Controle de Mudanças).
- **Aviso (1):** `composicao_item_inativo` (composição vigente com item inativado).
- **Funções:** `salvar_composicao`, `enviar_composicao`, `aprovar_composicao`, `devolver_composicao`, `descartar_composicao`, `nova_versao_composicao`, `listar_composicoes`, `detalhe_da_composicao`, `historico_da_composicao`, `composicao_vigente`, `necessidade_da_composicao` (níveis expandidos, com a perda), `onde_e_usado`, `exportar_composicoes`.

## Migração 54: Pesagem de material, Estoque fatia E7 (aplicada em 31/12/2026)

- **Tabelas (2):** `pesagens` (PES-NNNNNN; aberta, aguardando_conferencia, finalizada, anulada, cancelada; uma ativa por item separado) e `pesagem_volumes` (lacre, bruto, tara e líquido calculado pelo banco; ativo ou removido). Só leitura por RLS; escrita só pelas funções.
- **Colunas novas (3):** `materiais.exige_pesagem`, `materiais.diferenca_pesagem_pct` (0 a 20; só com pesagem exigida; unidade de massa ou volume) e `categorias_bem.e_balanca` (só equipamento ou instrumento). A auditoria e o motivo na alteração das tabelas já valem.
- **Funções de acesso (2):** `estoque.pesagem` (pesar e consultar), `estoque.pesagem_conferir` (conferir e anular).
- **Parâmetros (4, catálogo 31 → 35):** `pesagem_diferenca_padrao_pct` (1%), `pesagem_exige_conferencia` (ligado), `pesagem_exige_calibracao_valida` (desligado; gancho `ilab_interno.balanca_calibrada`) e `exige_pesagem_antes_da_entrega` (ligado).
- **Regras:** diferença entre o líquido pesado e o separado acima do limite não finaliza; quem pesou não confere; conferência assinada (autor); anular com motivo antes da entrega; separação desfeita cancela a pesagem (gatilho). A entrega (`entregar_solicitacao`, recriada) recusa item que exige pesagem sem pesagem finalizada.
- **Funções:** `abrir_pesagem`, `lancar_volume_pesagem`, `remover_volume_pesagem`, `finalizar_pesagem`, `conferir_pesagem`, `anular_pesagem`, `fila_de_pesagem`, `listar_pesagens`, `ficha_da_pesagem`, `pesagens_do_lote`, `exportar_pesagens`. A lista de colunas editáveis do cadastro foi recriada com os campos novos.

## Migração 53: Remessa de material, Estoque fatia E6 (aplicada em 31/12/2026)

- **Tabelas (2):** `remessas` (REM-NNNNNN; aberta, liberada, cancelada, estornada) e `remessa_itens` (reservada, liberada, removida, cancelada, estornada). Só leitura por RLS; escrita só pelas funções.
- **Funções de acesso (3):** `estoque.remessa` (montar e consultar), `estoque.remessa_liberar`, `estoque.remessa_estornar`.
- **Parâmetros (2, catálogo 29 → 31):** `dias_estorno_remessa` (padrão 3) e `remessa_exige_justificativa_fefo` (padrão ligado).
- **Reserva:** o item montado entra em `ilab_interno.reservado`; ninguém mais separa nem dá saída desse saldo. A assinatura de remessa é de uso único (`assinatura_livre`).
- **Baixa e estorno:** liberar grava um movimento de saída (motivo `REMESSA`, assinado, origem `remessas`); estornar grava o movimento de estorno, por outra pessoa, assinado e dentro do prazo.
- **Funções:** `criar_remessa`, `incluir_item_remessa`, `remover_item_remessa`, `liberar_remessa`, `cancelar_remessa`, `estornar_remessa`, `listar_remessas`, `ficha_da_remessa`, `destinos_do_lote`, `exportar_remessas`.

## Migração 52: Inventário do estoque, Estoque fatia E5 (aplicada em 31/12/2026)

- **Tabelas (3):** `inventarios` (INV-NNNNNN; aberto, processado, cancelado), `inventario_itens` (fotografia do saldo por lote e endereço; situações pendente, divergente, a_justificar, fechado, justificado), `inventario_contagens` (até 3 por rodada; imutável). Só leitura por RLS; escrita só pelas funções.
- **Funções de acesso (4):** `estoque.inventario` (abrir, contar, consultar), `estoque.inventario_justificar`, `estoque.inventario_apurar` (apurar, reabrir, cancelar, exportar), `estoque.inventario_aprovar` (aprovação da Qualidade). Itens e contagens só são lidos por quem justifica ou apura (contagem cega).
- **Trava:** `ilab_interno.endereco_em_inventario` + gatilhos em `movimentacao_itens` e `separacao_itens` recusam movimento e reserva em endereço de inventário aberto (a única exceção é o próprio ajuste do inventário).
- **Ajuste:** um movimento só (`transferencia` com linhas de entrada e saída, origem `inventarios`, motivo novo `AJ-INV`), assinado pelo apurador; `assinatura_livre` passa a considerar também as assinaturas de inventário.
- **Funções:** `abrir_inventario`, `itens_para_contar`, `contar_item`, `justificar_item`, `reabrir_item_inventario`, `cancelar_inventario`, `aprovar_divergencia_inventario`, `apurar_inventario`, `listar_inventarios`, `ficha_do_inventario`, `exportar_inventario`.
- **Parâmetro usado:** `limite_divergencia_inventario_pct` (obrigatório, sem padrão: sem ele a apuração com diferença fica bloqueada).

## Migração 51: Reprovado, reanálise e revalidação do lote, Estoque fatia E4 (aplicada em 31/12/2026)

- **Tabela nova (1):** `pedidos_reanalise` (código PRE-NNNNNN; tipo reanálise ou revalidação; situação aberto, concluído, cancelado; um só pedido aberto por lote). Só leitura por RLS; escrita pelas funções.
- **Colunas e regras:** `lotes.proxima_reanalise` (calculada com o intervalo `prazo_reteste_dias` do material); a pergunta única `lote_impedimento` passa a recusar lote com reanálise vencida (parâmetro `bloqueia_reanalise_vencida`, padrão ligado); `devolucoes.tipo` ganha `destruicao`.
- **Função de acesso nova:** `estoque.reanalise`. **Parâmetros novos:** `bloqueia_reanalise_vencida`, `dias_alerta_pedido_reanalise` (catálogo com 29).
- **Funções:** `pedir_reanalise`, `cancelar_pedido_reanalise`, `agenda_de_reanalise`, `listar_pedidos_reanalise`, `exportar_pedidos_reanalise`; interna `concluir_pedido_reanalise` (para o CQ). `registrar_devolucao`, `concluir_devolucao` e `exportar_devolucoes` passam a aceitar a destruição.
- **Avisos na Central:** reanálise de lote vencida ou a vencer; pedido parado.
- Testes: `testes_reanalise.mjs` (suíte: 2567 passaram, 0 falharam). Telas: Agenda de reanálise, Revalidação de lote, Destruição de reprovado.

## Migração 50: Devolução da sobra e ao fornecedor, Estoque fatia E3 (aplicada em 31/12/2026)

- **Tabelas novas (2):** `devolucoes` (código DEV-NNNNNN; tipo sobra da produção ou fornecedor; situações registrada, aprovada, concluída, recusada, cancelada; vínculo com a solicitação, o fornecedor, o movimento e a entrada) e `devolucao_itens` (lote, endereço e quantidade). Só leitura por RLS; a escrita é pelas funções.
- **Regras no banco:** sobra só de solicitação atendida e nunca acima do entregue menos o já devolvido; quem registrou não aprova; conclusão assinada; fornecedor ativo e nota obrigatória; saída respeita a reserva.
- **Parâmetro novo:** `devolucao_sobra_direta` (padrão desligado: a sobra entra pela entrada de devolução, com análise do CQ).
- **Funções:** `registrar_devolucao`, `aprovar_devolucao`, `recusar_devolucao`, `cancelar_devolucao`, `concluir_devolucao`, `sobras_da_solicitacao`, `listar_devolucoes`, `ficha_da_devolucao`, `exportar_devolucoes`.
- Testes: `testes_devolucao.mjs` (suíte: 2503 passaram, 0 falharam). Telas: Devolução da produção e Devolução ao fornecedor.

## Migração 49: Solicitação, separação e atendimento de material, Estoque fatia E2 (aplicada em 31/12/2026)

- **Tabelas novas (4):** `solicitacoes_material` (código SOL-NNNNNN; tipo produção ou consumo interno; prioridade; almoxarifado de origem; centro de custo obrigatório; situações aberta, aprovada, em separação, separada, atendida, recusada, cancelada; aprovação e entrega com assinatura), `solicitacao_itens` (pedida, separada, entregue, não atendido), `separacoes` (uma ativa por solicitação) e `separacao_itens` (lote e endereço reservados, justificativa de não seguir o primeiro a vencer). Todas só leitura por RLS; a escrita é pelas funções.
- **Regras no banco:** quem pediu não aprova nem recusa; aprovar e entregar exigem assinatura recente (aprovador e autor); separar só lote que pode ser usado, em endereço comum do almoxarifado; a reserva nunca passa do saldo e vale também para saídas e transferências da E1; entrega parcial exige justificativa; entrega aborta tudo se o banco recusar o movimento de saída.
- **Parâmetro novo:** `separacao_exige_conferencia` (padrão desligado). Usa `fefo_exige_justificativa` (já existia).
- **Funções:** `salvar_solicitacao`, `aprovar_solicitacao`, `recusar_solicitacao`, `cancelar_solicitacao`, `iniciar_separacao`, `sugerir_lotes`, `separar_item`, `remover_linha_da_separacao`, `confirmar_separacao`, `cancelar_separacao`, `entregar_solicitacao`, `listar_solicitacoes`, `ficha_da_solicitacao`, `exportar_solicitacoes`; `listar_saldos` ganha `reservado` e `livre`.
- Testes: `testes_solicitacao_separacao.mjs` (suíte: 2456 passaram, 0 falharam). Telas: Solicitação de material, Aprovação, Separação e Atendimento.

## Migração 48: Saldo e movimentação de estoque, Estoque fatia E1 (aplicada em 31/12/2026)

- **Tabelas novas (4):** `motivos_movimentacao` (cadastro com natureza: consumo, descarte, devolução ao fornecedor, transferência, outra; seis motivos padrão para cada empresa, inclusive as novas), `movimentacoes` (código MOV-NNNNNN, tipo entrada, transferência, saída ou estorno; imutável), `movimentacao_itens` (linhas do movimento, com sentido entrada ou saída; imutável) e `saldos_estoque` (saldo por lote e endereço; só os gatilhos das linhas do movimento mexem, nunca fica negativo).
- **Almoxarifado:** campo opcional `local_id` (nível da estrutura organizacional); com ele, só o perfil que tem esse setor enxerga e movimenta o almoxarifado.
- **Regras no banco:** lote em quarentena, em análise ou retido só em endereço de quarentena; aprovado só em endereço comum; reprovado em refugo ou quarentena; almoxarifado de amostras não recebe estoque comum; material refrigerado, controlado ou com limite de umidade exige endereço compatível; consumo só de lote que pode ser usado (aprovado e dentro da validade); descarte, devolução e outras saídas exigem assinatura (aprovador, sobre o lote); estorno exige motivo e assinatura (anulador, sobre o movimento; quem fez o movimento não o estorna), não se estorna estorno e só se o saldo permitir.
- **Integração:** o endereçamento do recebimento e da entrada avulsa gera o movimento de entrada por gatilho (as funções já aplicadas não mudaram); as linhas já endereçadas viram movimentos na própria migração.
- **Funções:** `transferir_estoque`, `registrar_saida_estoque`, `estornar_movimento`, `listar_saldos`, `historico_de_movimentos`, `conferir_saldos` (devolve só o que não bate com a soma dos movimentos), `exportar_disponibilidade`, `exportar_motivos_movimentacao`. Funções de acesso: `estoque.disponibilidade`, `estoque.movimentacao`, `estoque.movimentacao_estornar`, `cadastros.motivos_movimentacao`.
- Testes: `testes_saldo_movimentacao.mjs` (suíte: 2395 passaram, 0 falharam). Telas: Disponibilidade de estoque, Movimentações de estoque e Motivos de movimentação.

## Migração 47: Filial e unidade própria, Principal fatia P6 (aplicada em 31/12/2026)

Análise: `docs/roadmap/requisitos-filial-e-unidade-propria.md` (AR-PJF-01 v0.2). Arquivo: `banco/migracoes/20270116090000_filial_e_unidade_propria.sql`. Testes: `testes_filial_unidade.mjs`. Nenhuma tabela nova.

- **`pessoas_juridicas.matriz_id`**: a filial aponta para a matriz (mesma empresa, ativa, que não seja filial); o CNPJ da filial tem a mesma raiz (8 primeiros caracteres). Matriz com filial ativa não se inativa; filial não reativa com a matriz inativa; quem já tem filiais não vira filial.
- **Papel novo `unidade_propria`**: não se retira de quem tem local físico ativo.
- **`locais_fisicos`**: a unidade passa a ser só pessoa jurídica ativa com o papel Unidade própria.
- `salvar_pessoa_juridica` aceita `matriz_id`; `exportar_pessoas_juridicas` ganha a coluna `matriz` e o filtro `p_vinculo` (filiais ou matrizes).
- Tela: campo Matriz no formulário da pessoa jurídica; papel Unidade própria; Locais físicos oferece só unidades próprias; a opção de endereço "Filial" sai (só aparece em endereço antigo que a tenha).

## Migração 46: Perfil por setor, Principal fatia P5 (aplicada em 31/12/2026)

Análise: `docs/roadmap/requisitos-perfil-por-setor.md` (AR-PRF-01 v0.2). Arquivo: `banco/migracoes/20270115090000_perfil_por_setor.sql`. Testes: `testes_perfil_setor.mjs` (43 verificações)

- **`ilab.perfis.abrangencia`**: `todos` (padrão, como os perfis de hoje) ou `setores`. Não se grava direto pela API; muda só por `ilab.definir_abrangencia_perfil` (exige `acesso.perfis` alterar e motivo; fica na auditoria).
- **`ilab.perfil_locais`**: os nós da estrutura organizacional liberados a cada perfil, com situação (ativo ou inativo) para guardar o histórico; liga, desliga e religa a mesma linha; perfil e setor da ligação não mudam. Sem escrita direta pela API: só por `ilab.definir_setores_perfil` (recebe a lista completa; desliga o que saiu, liga ou religa o que entrou; só nó ativo da mesma empresa; tudo ou nada).
- **`ilab.setores_do_perfil`** (para a tela) e **`ilab.setor_permitido(local)`**: a resposta que os módulos usam. Algum perfil ativo "todos" libera tudo; senão vale a soma dos perfis restritos, e um nó liberado ativo cobre ele mesmo e tudo que está abaixo; perfil restrito sem setor ativo não acessa nenhum; perfil ou usuário inativo não vale.
- Tela: janela "Setores" na tela de Perfis (abrangência e árvore de níveis com os liberados marcados).

## Migração 45: Plano de contas e Locais físicos, Principal fatia P4 (aplicada em 31/12/2026)

Análise: `docs/roadmap/requisitos-plano-contas-locais.md` (AR-PLC-01 v0.2). Arquivo: `banco/migracoes/20270114090000_plano_contas_e_locais_fisicos.sql`. Testes: `testes_plano_contas.mjs` (57 verificações)

- **`ilab.plano_contas`**: código no formato 9.9.9.9.9.99.99 (único, imutável), nome, tipo (sintética ou analítica, imutável e coerente com o nível: o último nível é analítico), conta principal deduzida do código (`pai_id`, preenchida pelo gatilho; precisa existir e estar ativa), operação (depreciação ou amortização) e taxa (0 a 999,9999; só na analítica). Não se inativa conta com filhas ativas; não se reativa filha com a principal inativa.
- **`ilab.locais_fisicos`**: nome (até 50, único por unidade), unidade (pessoa jurídica ativa), centro de custo e responsável opcionais (ativos na gravação nova). A conta gerencial do legado deixa de existir.
- Exportações `exportar_plano_contas` e `exportar_locais_fisicos`; funções de acesso `cadastros.plano_contas` e `cadastros.locais_fisicos`.
- Telas: Plano de contas (em árvore) e Locais físicos, no menu Tabelas Compartilhadas.

## Migração 44: Bens, categorias e ligação com ambientes, Principal fatia P3 (aplicada em 31/12/2026)

Análise: `docs/roadmap/requisitos-bens.md` (AR-BEM-01 v0.2). Arquivo: `banco/migracoes/20270113090000_bens.sql`. Testes: `testes_bens.mjs` (66 verificações)

- **`ilab.bens`**: um cadastro para equipamento, instrumento, utensílio e utilidade. Código (TAG) obrigatório, único por empresa sem diferença de caixa, imutável; tipo imutável. Fabricante é pessoa jurídica com papel de fabricante **ou** nome livre (nunca os dois); fornecedor é pessoa jurídica com papel de fornecedor. Móvel/fixo só em equipamento e instrumento (obrigatório); capacidade de produção só em equipamento. Datas não futuras e em ordem. Categoria ativa do mesmo tipo; localização ativa.
- **`ilab.categorias_bem`** (nome único por tipo de bem; tipo imutável) e **`ilab.categorias_bem_manutencao`** (manutenções exigidas = valores da lista Tipo de manutenção; o bem herda da categoria; função `ilab.manutencoes_exigidas_do_bem`).
- **`ilab.bem_ambientes`**: um bem em vários ambientes; liga, desliga (inativa, com motivo) e religa; histórico preservado; só ambiente e bem ativos; par único.
- Inativar um **ambiente** passa a ser recusado também com bem ativo ligado (estende a regra da migração 43).
- Exportações `exportar_bens` (com coluna de ambientes e destaque de bens sem ambiente) e `exportar_categorias_bem`. Funções de acesso `cadastros.bens` e `cadastros.categorias_bem`.
- Telas: Equipamentos, Instrumentos, Utensílios, Utilidades, Bens nos ambientes, Categorias de bens e Manutenções por categoria, no menu Tabelas Compartilhadas. O cadastro genérico ganhou `valoresFixos` (o tipo vai junto na lista, na inclusão e na exportação).

## Migração 43: Ambientes e Pontos de água, Principal fatia P2 (aplicada em 31/12/2026)

Análise: `docs/roadmap/requisitos-ambientes-pontos-agua.md` (AR-AMB-01 v0.2). Arquivo: `banco/migracoes/20270112090000_ambientes_e_pontos_agua.sql`. Testes: `testes_ambientes.mjs` (banco com 2130 passando).

- **`ilab.ambientes`**: código (maiúsculas, único por empresa, não muda), nome (único na mesma localização), localização obrigatória (nó ativo da estrutura organizacional), grau microbiológico e grau do ar (opcionais; valor da lista Grau de contaminação, ativo). Só se inativa, com motivo, e só sem ponto de água ativo.
- **`ilab.pontos_agua`**: código (único, não muda), nome, ambiente (ativo) e tipo de água (lista Tipo de água), os dois obrigatórios. Só se inativa, com motivo; não se reativa ponto de ambiente inativo.
- Mesmo padrão dos demais cadastros (situação em três valores, motivo na alteração, auditoria por gatilho, sem exclusão física). Funções de acesso `cadastros.ambientes` e `cadastros.pontos_agua` (Administrador: tudo, menos excluir). Exportações `exportar_ambientes` e `exportar_pontos_agua`.
- **`ilab.lista_valores`**: a leitura passa a exigir só pertencer à empresa (antes exigia `cadastros.listas`), porque quem cadastra ambiente precisa ler os graus. A tela Listas e as funções de listagem continuam exigindo `cadastros.listas`.
- Telas: Ambientes (`cadastros/ambientes`) e Pontos de água (`cadastros/pontos-agua`), no menu Tabelas Compartilhadas.

## Migração 42: Listas simples, Principal fatia P1 (aplicada em 31/12/2026)

Análise: `docs/roadmap/requisitos-listas-simples.md` (AR-LST-01 v0.2). Arquivo: `banco/migracoes/20270111090000_listas_simples.sql`. Testes: `testes_listas.mjs` (41 verificações; banco com 2084 passando).

- **`ilab.listas`** (catálogo do sistema, leitura para todos): escolaridade, tipo de funcionário, especificação, grau de contaminação, tipo de água, tipo de manutenção.
- **`ilab.lista_valores`** (por empresa, RLS): código e nome únicos por lista e empresa (sem diferença de maiúsculas/espaços), ordem, situação, versão. **Nunca se exclui** (gatilho barra delete e truncate) e o **código não muda** depois de criado. Auditada por gatilho.
- **Funções:** `listar_listas`, `listar_valores_lista`, `valores_ativos_da_lista` (para combos; traz também o valor já gravado, marcado inativo), `salvar_valor_lista`, `mudar_situacao_valor_lista` (motivo obrigatório), `exportar_valores_lista` (registrada na auditoria).
- **Valores iniciais** por empresa (função `semear_listas`, gatilho em empresa nova e carga das existentes).
- **Profissional** ganha `estado_civil` (opções fixas, conferidas pelo banco), `escolaridade_id` e `tipo_funcionario_id` (conferidos: existe, é da lista, da empresa, ativo; inativo só se já era o valor).
- **Acesso:** função `cadastros.listas` (Administrador recebe tudo, menos excluir). Tela `Listas` em `cadastros/listas`.

## Migração 41: Amostragem, Onda 2b fatia 2 (aplicada em 31/12/2026)

Arquivo `banco/migracoes/20270110090000_amostragem.sql`; análise AR-AGM-01 (decisões D-AGM-01 a 07 aprovadas em 31/12/2026).

- **Tabelas:** `amostragens` (número AGM-AAAA-NNNNNN, solicitação, lote, tipo de análise, regra e versão da regra usadas, responsável, data de início, situação programada, amostrada, concluída ou cancelada, quantidades de análise, retenção, referência e estabilidade, amostrador e verificador), `amostragem_respostas` (checklist respondido, guardado com o texto da pergunta, imutável) e `amostragem_historico` (imutável). Todas com RLS por empresa.
- **Garantias no banco:** uma amostragem por solicitação e tipo de análise (cancelada não conta); só programa com regra de amostragem vigente; o responsável precisa ter a função de amostrador; só o responsável registra, com assinatura de autor; outra pessoa verifica, com assinatura de revisor; quantidades nunca negativas, total maior que zero e dentro da quantidade do lote (a estabilidade entra na soma); retenção, referência e estabilidade só com a marca no material; checklist obrigatório respondido; fora da tolerância da regra exige observação; verificada ou cancelada não se altera.
- **Funções:** `programar_amostragem`, `reagendar_amostragem`, `cancelar_amostragem`, `registrar_amostragem`, `verificar_amostragem`, `solicitacoes_para_amostragem`, `amostradores`, `listar_amostragens`, `detalhe_da_amostragem`, `historico_da_amostragem`, `exportar_amostragens`.
- **Funções de acesso:** `qualidade.amostragem`, `qualidade.amostragem_registrar`, `qualidade.amostragem_verificar`. **Aviso novo:** amostragem atrasada (sem parâmetro novo).
- **Fora desta fatia:** baixa de saldo e separação pelo Estoque (Onda 3); a tolerância só é conferida quando a regra é de quantidade fixa na mesma unidade do lote.
- Testes: `testes_amostragem.mjs` (suíte: 2043 passaram, 0 falharam). Tela: Amostragens (`qualidade/amostragens`).

## Migração 59: painel de avaliações só conta o aceite de versão assinado (aplicada em 31/12/2026)

Arquivo: `banco/migracoes/20270203090000_painel_so_com_assinatura.sql`. Nenhuma tabela muda. A função `ilab.painel_avaliacoes()` (mesma assinatura) passa a calcular `versoes_avaliadas` e `aceite_sem_regressao` só sobre os aceites de versão que têm assinatura de **aprovador** (`assinaturas` com `tabela = 'aceites_versao'`). Antes contava toda decisão registrada. A regra "quem registrou não assina" continua em `ilab.assinar_registro`. Testes: `testes_painel_assinado.mjs` (7 verificações) e ajuste do teste da migração 25, que agora assina os aceites antes de conferir o painel.

## Migração 60: da conta à empresa, regras da criação (aplicada em 31/12/2026)

Arquivo: `banco/migracoes/20270204090000_criar_empresa_regras.sql` (AR-EMP-01; D-EMP-01 a 03).

- **`empresas`:** colunas novas `cnpj_raiz` (8 primeiros dígitos, gerada, única), `cnpj_verificado` (nasce falso; a prova de posse e a ativação são o AR-EMP-04) e `tipo_estabelecimento` (fabril, administrativa ou distribuição).
- **Tabela nova `aceites_termos`** (RLS por empresa, só leitura para quem usa, imutável, auditada): versão dos termos, quem aceitou, quando, e os três aceites (termos, LGPD, declaração de poderes). A versão vigente é o parâmetro de plataforma `termos_versao` (valor 1, provisório).
- **`ilab.criar_minha_empresa`** (nova assinatura, 21 parâmetros): o CNPJ tem de ser o da matriz (/0001); CNPJ ou raiz já em uso dá uma só mensagem, sem dizer de quem é; tipo do estabelecimento obrigatório; cargo, telefone do administrador e cidade conferidos no banco; telefone e e-mail da empresa, se informados, com formato válido; aceite só vale na versão vigente. Cria também a **matriz como a primeira unidade própria** no cadastro de pessoas jurídicas (o mesmo das filiais).
- **Fica para depois:** limite de criação por endereço de rede (RN-EMP-014, do servidor de borda); verificação do CNPJ e ativação (AR-EMP-04); cadastro das outras filiais (AR-EMP-03).
- **Tabelas e telas do legado que isto substitui:** a empresa, a matriz e os termos não ganharam tabela por filial nem tela nova: a matriz é uma linha do cadastro de pessoas jurídicas já existente; só `aceites_termos` é tabela nova.

## Migração 61: aviso de remessa aberta parada (aplicada em 31/12/2026)

Arquivo: `banco/migracoes/20270205090000_aviso_remessa_parada.sql`.

- Aviso `remessa_parada` na Central de Notificações, para quem tem `estoque.remessa`: remessa aberta sem andamento além do prazo (atenção) ou além do dobro (crítico). Reaproveita o parâmetro `horas_aviso_recebimento_parado` (padrão 24), o mesmo da entrada e do recebimento parados. Nenhuma tabela nem parâmetro novo.
- **Calibração da balança:** não entra no Estoque. É cadastro do módulo Produção (ficha 14a); o gancho `balanca_calibrada` e o parâmetro `pesagem_exige_calibracao_valida` já esperam por ela.

## Migração 70: Cliente no local de armazenagem (ainda não aplicada)

Arquivo: `banco/migracoes/20270214090000_cliente_no_local.sql`. Teste: `banco/testes/testes_cliente_do_local.mjs` (11 verificações).

- **`enderecos_almoxarifado.cliente_id`:** opcional, só no local (rua, coluna e andar seguem o local). Precisa ser pessoa jurídica ativa do tipo "cliente", da mesma empresa. Em branco, o local é de uso geral. Vem da tela "Local de armazenagem" do legado.
- **Gravação:** `colunas_editaveis` passa a aceitar `cliente_id` no endereço (o resto da função é o da migração 63).
- **Limite:** o produto ainda não tem dono (cliente); por isso o Estoque ainda não impede guardar material de outro dono num local de cliente. A regra entra junto com o dono do produto.
- **Tela:** campo Cliente no formulário do local (só clientes); o almoxarifado deixa de ser perguntado (vem do filtro já escolhido); Sim/Não viram botões de opção.

## Migração 69: Teor e laudo do fornecedor por lote (AR-LOT-03, D-LOT-11; aplicada em 02/01/2027)

Arquivo: `banco/migracoes/20270213090000_teor_e_laudo_do_lote.sql`. Teste: `banco/testes/testes_teor_do_lote.mjs` (27 verificações).

- **`lote_teores`:** número do laudo, validade do laudo, teor (maior que 0 e até 120 %), grau de pureza (opcional, até 100 %), situação (vigente ou substituído), motivo e quem registrou. Um só vigente por lote; o laudo gravado não se altera nem se apaga (só passa de vigente para substituído); auditada.
- **`registrar_teor_do_lote`:** só para material que exige teor; laudo vencido é recusado; o mesmo número de laudo não se repete no lote; substituir o vigente exige motivo (mínimo de 10 caracteres). Permissão `estoque.lotes` (alterar).
- **`teores_do_lote`:** o vigente (com marca de vencido) e o histórico, para a tela; o histórico só para quem pode ver o histórico do lote.
- **Tela:** botão "Teor" na lista de Lotes (registrar, substituir e ver o histórico dos laudos).
- **Falta (próximos passos):** a pesagem e a fórmula passarem a exigir teor vigente quando o item é corrigido por teor; fabricante e fornecedor no lote (D-LOT-14).

## Migração 68: Produto completo, 6ª fatia: estrutura informada junto com o produto novo (aplicada em 01/01/2027)

Arquivo: `banco/migracoes/20270212090000_produto_com_estrutura.sql` (PRD-6). Teste: `banco/testes/testes_produto_com_estrutura.mjs` (13 verificações).

- **`salvar_material`:** na inclusão aceita a chave especial `estrutura` (`quantidade_base`, `rendimento_min`, `rendimento_max`, `itens`). A fórmula nasce como **rascunho**, na mesma transação: se `salvar_composicao` recusar (tipo sem fórmula, item inativo, excesso sem justificativa etc.), o produto também não é gravado. Na alteração a chave é recusada (a fórmula tem versão e aprovação próprias).
- **Tela:** no produto novo (acabado ou intermediário) a aba "Estrutura e fórmula" tem quantidade-base, rendimentos, escolha de item com quantidade e perda, botão "Incluir item" e grade com os itens (com "Remover"). O botão Salvar fica visível na aba.
- **Falta:** no produto novo a grade só tem item, quantidade e perda; concentração, percentual, parte, excesso e correção por teor são preenchidos depois, na tela de composições.

## Migração 67: Produto completo, 5ª fatia: perda no processo, excesso e correção por teor (aplicada em 01/01/2027)

Arquivo: `banco/migracoes/20270211090000_formula_perda_excesso_teor.sql` (PRD-5; origem: `docs/roadmap/conhecimento-fabril-medicamentos.md`, RDC 658/2022 art. 134, III). Teste: `banco/testes/testes_formula_perda_excesso.mjs`.

- **Item da fórmula (`material_composicao_itens`):** `perde_no_processo` (solvente ou água que evapora), `excesso_pct` (0 a 50, só insumo ativo, com justificativa de 10 a 300 caracteres) e `corrige_por_teor` (só insumo ativo).
- **Regras no banco:** o item que se perde no processo não tem excesso, correção por teor nem concentração e **não entra na soma dos percentuais** do produto final; a nova versão copia tudo.
- **Parâmetro novo (agora 45):** `composicao_permite_excesso` (padrão: sim, com justificativa). Desligado, o banco recusa excesso.
- **`necessidade_da_composicao(produto, quantidade, teores)`:** aplica perda, excesso e correção (quantidade × 100 ÷ teor); sem teor informado, considera 100 % e avisa.
- **Tela:** quatro campos novos por item, coluna "Ajustes" no detalhe e campo de teor no cálculo da necessidade.
- **Falta:** o sistema ainda não guarda o teor de cada lote (quem calcula informa o teor, igual para todos os itens corrigidos); a exportação continua com as colunas antigas.

## Migração 66: Produto completo, 4ª fatia: duplicar e pendências (aplicada em 01/01/2027)

Arquivo: `banco/migracoes/20270210090000_produto_duplicar_e_pendencias.sql` (AR-PRD-01, fatia PRD-4; D-PRD-09). Teste: `banco/testes/testes_produto_duplicar.mjs`.

- **`materiais.origem_id`:** de qual produto este foi duplicado.
- **Duplicar (`ilab.duplicar_material`):** copia os dados do produto, do medicamento (sem registro na ANVISA), do insumo, da embalagem, os fornecedores e os almoxarifados permitidos. Não copia GTIN, códigos externos nem a fórmula. A cópia nasce **inativa** (o "rascunho": todo cadastro nasce ativo e só o material completo pode ser ativado).
- **Uma regra só para "está completo" (`faltas_do_material`):** vale ao salvar um material ativo e agora também ao **ativar** (antes só valia ao salvar). Produto ativo sem registro na ANVISA (e sem notificação simplificada) é recusado por gatilho; a restrição da tabela passou a aceitar o registro ainda não informado.
- **Pendências (`ilab.pendencias_do_produto`):** o que falta para ativar e os avisos (sem composição vigente, comercializado sem GTIN, sem almoxarifado padrão, sem fornecedor), mais a origem da cópia.
- **Falta:** copiar a fórmula (tem versão e aprovação próprias) e os códigos externos.

## Migração 65: Produto completo, 3ª fatia: dados do Item (aplicada em 01/01/2027)

Arquivo: `banco/migracoes/20270209090000_produto_item_dados.sql` (AR-PRD-01, fatia PRD-3; D-PRD-04, 08, 10). Teste: `banco/testes/testes_produto_item.mjs` (40 verificações).

- **`materiais` (12 colunas novas):** `gtin` (para qualquer tipo, sai do medicamento; um GTIN identifica um só produto), `custo_inicial` (opcional), `peso_kg`, `altura_cm`, `largura_cm`, `profundidade_cm`, `empilhamento_max` (1 a 100), `dias_reposicao` (0 a 3650), `exige_pesagem_entrada`, `grau_pureza_pct` (acima de 0 e até 100), `tipo_substancia_id` (lista da Portaria 344) e `comercializado`.
- **Tabelas novas:** `material_almoxarifados` (almoxarifados permitidos) e `material_codigos_externos` (sistema e código do produto em outros sistemas; o mesmo código não repete no mesmo sistema). Sem exclusão física: retirar inativa.
- **Regras no banco (produto ativo, em `salvar_material`):** teor exige o grau de pureza; substância controlada exige o tipo de substância; o tipo só vale em substância controlada; o almoxarifado padrão precisa estar entre os permitidos (quando há permitidos).
- **Lista de apoio nova:** `tipo_substancia` (A1 a F), carga sugerida a conferir com a Qualidade (agora 15 listas).
- **Vem do legado (achados corrigidos):** GTIN só no medicamento; pesagem só na saída; teor sem grau de pureza; substância controlada só como marca.
- **Falta:** o Estoque ainda não confere os almoxarifados permitidos nas movimentações nem se o produto cabe no endereço pelas medidas; nível de segurança, contas contábeis, cliente e SJB ficaram de fora (decisões D-PRD-04 e 05).

## Migração 64: Produto completo, 2ª fatia: fórmula com concentração e percentual (aplicada em 01/01/2027)

Arquivo: `banco/migracoes/20270208090000_formula_com_concentracao.sql` (AR-PRD-01, fatia PRD-2; D-PRD-06 e 07). Teste: `banco/testes/testes_formula_concentracao.mjs` (22 verificações).

- **`material_composicao_itens`:** `concentracao_valor` + `concentracao_unidade_id` (juntos; só para insumo ativo), `percentual` (maior que 0 e até 100) e `parte` (núcleo ou revestimento).
- **`material_composicoes`:** `justificativa_soma` (10 a 500 caracteres), apagada quando a fórmula é alterada.
- **Regra no envio para aprovação:** se algum item tem percentual, todos precisam ter; a soma tem de ficar entre 98 e 102 ou haver justificativa. O legado só avisava e deixava passar; aqui o banco recusa.
- **Funções novas:** `conferencia_da_composicao` (soma e situação) e `justificar_soma_composicao`. **Atualizadas:** `salvar_composicao`, `nova_versao_composicao` (copia os campos novos), `enviar_composicao` e `detalhe_da_composicao`.
- **Tela:** a composição passou a abrir de dentro do Produto, na aba "Estrutura e fórmula" (produto acabado ou intermediário já gravado, para quem pode consultar composições). A tela própria `cadastros/composicoes` continua existindo para a lista geral.
- **Limite:** a exportação da lista de composições continua com as colunas antigas.

## Migração 63: Produto completo, 1ª fatia: medicamento e embalagem (aplicada em 01/01/2027)

Arquivo: `banco/migracoes/20270207090000_produto_medicamento_completo.sql` (AR-PRD-01, fatia PRD-1; D-PRD-01 a 11). Teste: `banco/testes/testes_produto_medicamento.mjs` (37 verificações; apoio em `apoio_produto.mjs`).

- **Listas de apoio (8 novas, total 14):** classe terapêutica (14 grupos ATC), forma farmacêutica, via de administração, restrição de uso e venda, destinação do produto, cuidados de conservação, acondicionamento e embalagem de apresentação. Carga inicial **sugerida** (a Qualidade ajusta na tela Listas); empresa nova recebe por gatilho.
- **`materiais_medicamento`:** saem os seis textos livres e a validade em meses; entram `data_registro`, `validade_produto_valor` + `validade_produto_unidade` (dias até 3650, meses até 120, anos até 10), `uso_adulto`, `uso_pediatrico`, `idade_minima_anos` (0 a 120), `idade_minima_meses` (0 a 11), seis escolhas de lista (classe, forma, via, restrição de venda, acondicionamento, embalagem de apresentação), `destinacoes` e `cuidados_conservacao` (vários valores) e `ium_cuidados`, `ium_conteudo`.
- **`materiais_embalagem`:** acondicionamento e apresentação passam a valores das mesmas listas (pelo menos um).
- **Regras no banco:** registro na ANVISA com 13 dígitos (guardado sem pontuação); data do registro entre 01/01/1980 e hoje e não posterior à validade do registro; valor de lista da lista certa, da empresa e ativo (também entre os vários); `salvar_material` exige do produto acabado ativo: data do registro (se não for notificação simplificada), classe, forma, via, restrição de venda, uso adulto ou pediátrico, validade, destinação, acondicionamento, embalagem de apresentação, cuidados de conservação e classificação.
- **Vem do legado (achados corrigidos):** texto livre onde o legado usa lista; validade do produto só em meses; sem faixa etária; sem data do registro.
- **Falta (próximas fatias):** aba Estrutura e fórmula dentro do Produto (PRD-2), Item (PRD-3), duplicar produto e rótulo "Produto" no menu (PRD-4).

## Migração 62: Estabilidade do produto acabado (aplicada em 01/01/2027)

Arquivo: `banco/migracoes/20270206090000_estabilidade.sql` (AR-ETB-01; D-ETB-01 a 08). Teste: `banco/testes/testes_estabilidade.mjs` (83 verificações).

- **Tabelas (5):** `protocolos_estabilidade` (versionado, com tempos em dias e lista de ensaios; uma versão vigente por material e tipo de estudo), `estudos_estabilidade`, `estudo_tempos`, `estudo_resultados` (classificados dentro ou fora pelo banco) e `estabilidade_historico` (imutável). Estudo concluído ou interrompido não se altera, nem pelo dono.
- **Funções:** salvar, enviar, aprovar, devolver, descartar e nova versão do protocolo; abrir estudo, gerar tempo, registrar resultado, concluir tempo, liberar estudo retido, interromper e concluir estudo; listar protocolos e estudos, detalhe, histórico, lotes para estudo e exportação (registrada).
- **Regras-chave:** só produto acabado com lote aprovado e protocolo vigente; coleta só na janela da data (atrasada pede justificativa); tempo concluído por quem não digitou, com assinatura; resultado fora **retém** o estudo até investigação assinada; estudo com tempo fora só conclui como **reprovado**; quem conclui não pode ser o único que gerou as coletas.
- **Funções de acesso:** `qualidade.estabilidade` e `qualidade.estabilidade_aprovar`. **Parâmetros novos (agora 44):** `estabilidade_janela_dias` (7) e `estabilidade_dias_aviso` (15). **Avisos:** `estabilidade_tempo` e `estabilidade_retida`.
- **Falta:** a tela (protocolos, estudos e ficha) e o aviso de cobertura anual (D-ETB-07).

