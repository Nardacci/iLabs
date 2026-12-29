# Requisitos da tela Pessoas jurídicas (AR-PJ-01)

> **Em uma frase:** tudo o que o iLabs precisa fazer para que a empresa cadastre, consulte e mantenha os seus fornecedores, fabricantes, transportadoras, clientes e laboratórios, uma única vez, para todos os módulos usarem.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Rita, do Estoque, vai receber um lote de lactose do fornecedor "Insumos Alfa Ltda". Ela não digita o fornecedor de novo: escolhe o que já está no cadastro, e o sistema sabe que ele é fornecedor e que o CNPJ está certo.
>
> **Por que importa:** o legado tinha **cópias** da pessoa jurídica em cada módulo (o fornecedor do Estoque era outro registro que o do CQ) e não conferia o CNPJ. O recebimento, o laudo e a avaliação de fornecedor dependem de um cadastro único e correto.

> **Rascunho de 26/12/2026, segundo documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md), no formato do modelo da equipe.** O que vem do código ou do banco está como **Existe** ou **Parcial**, com o arquivo. O que é recomendação minha está como **Proposto** e **precisa da sua confirmação** (seção "Conclusão da análise"). Nada foi construído nem aplicado. Palavras que não conhece estão no [Glossário](glossario.md).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-PJ-01 |
| Tela | Pessoas jurídicas (menu "Tabelas Compartilhadas") |
| Versão | 0.1 |
| Data | 26/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado (D-PJ-01 a 06, 26/12/2026); migração 27 e tela feitas, aguardam aplicação no Supabase |
| Origem do pedido | Responsável, 26/12/2026: "pode sim" (começar a Onda 1 por Pessoas jurídicas, análise primeiro) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 26/12/2026 | Claude | Primeira versão |

## 1. Acrônimos e abreviações

No Word, esta seção é a tabela de siglas do modelo da equipe. Para termos de uso corrente, veja o [Glossário](glossario.md).

## 2. Visão geral

**Pessoas jurídicas** é o cadastro das empresas com as quais a fábrica se relaciona: quem fornece, quem fabrica, quem transporta, quem compra e quem analisa. É um **dado mestre**: os outros módulos apenas escolhem um registro daqui, nunca guardam a sua própria cópia.

### Escopo

**Dentro:** lista com busca e filtros, inclusão, alteração com motivo, inativação e reativação com motivo, histórico (log) de cada registro, impressão e exportação, vários contatos e endereços por pessoa jurídica.

**Fora (outras telas):** avaliação e qualificação de fornecedor (Garantia da Qualidade, onda 5), lista de materiais que o fornecedor entrega (aba do Material, onda 1), contas bancárias da própria empresa (cadastro de contas, a decidir), filiais **da própria empresa** (tela Empresa, fluxo 3).

### Atores

| Ator | Quem é | O que faz nesta tela |
|---|---|---|
| Quem cadastra | Pessoa com a função `cadastros.pessoas_juridicas` com permissão de incluir e alterar | Cria e altera |
| Quem consulta | Pessoa com permissão só de consulta | Lê, pesquisa, imprime |
| Administrador | Titular da empresa | Concede as permissões |
| Outros módulos | Estoque, CQ, GQ, Produção, Comercial | Escolhem a pessoa jurídica; não a alteram |

### Antes e depois

| | Condição |
|---|---|
| **Antes (legado)** | Cadastro por módulo, com cópias; CNPJ sem conferência dos dígitos; "tipo de cadastro" escolhe **um** papel; inscrição, banco, fax e home page em campos soltos. |
| **Depois (iLabs)** | Um cadastro só, por empresa; CNPJ conferido; **vários papéis** por marcação; vários contatos e endereços; só inativa, com motivo; trilha imutável. |
| **Se falhar** | Nada é gravado e a pessoa vê o motivo em linguagem simples. |

## 3. Resumo

A tela segue o **cadastro por metadados** do iLabs (lista com busca e paginação, formulário, motivo nas ações críticas, histórico, impressão), mas precisa de **formulário próprio** com abas, porque tem vários papéis, contatos e endereços.

**Situação de hoje, requisito por requisito (14 requisitos funcionais):**

- **5 já existem** no banco (tabela, CNPJ único por empresa, sem exclusão física, situação de três valores, auditoria e permissão `cadastros.pessoas_juridicas`);
- **3 existem em parte** (o CNPJ só tem o formato conferido, os dígitos verificadores **não**; o banco só aceita 14 **números**, e o CNPJ alfanumérico já está em uso);
- **6 são novos** (a tela, contatos, endereços, dados cadastrais ampliados, impressão/exportação, aviso de uso por outros módulos).

O banco já tem a regra de que o **fornecedor de um material precisa ter o papel de fornecedor** (migração 24). Esta tela é o que falta para esse papel poder ser marcado por alguém.

## 4. Fluxo da tela

### Fluxo principal

| Passo | Ator | O que acontece |
|---|---|---|
| P1 | Quem cadastra | Abre **Pessoas jurídicas** e vê a lista (padrão: ativas), com busca por código, razão social, nome fantasia e CNPJ. |
| P2 | Quem cadastra | Clica em **Nova pessoa jurídica**. |
| P3 | Quem cadastra | Aba **Dados**: papéis (marcação), razão social, nome fantasia, CNPJ, inscrição estadual e municipal, site. |
| P4 | Quem cadastra | Aba **Endereços**: acrescenta um ou mais (CEP preenche o resto). |
| P5 | Quem cadastra | Aba **Contatos**: acrescenta nome, função, e-mail e telefone. |
| P6 | Sistema | Confere tudo no banco e grava; mostra o registro com código gerado. |
| P7 | Sistema | Grava a criação na trilha de auditoria. |

### Fluxos alternativos e de exceção

| Id | Passo | Condição | O que o sistema faz | Requisito | Mensagem |
|---|---|---|---|---|---|
| A1 | P3 | CNPJ inválido | Não grava; aponta o campo | RN-PJ-001 | M-01 |
| A2 | P3 | CNPJ já cadastrado na empresa | Não grava; mostra a pessoa existente | RN-PJ-002 | M-02 |
| A3 | P3 | Nenhum papel marcado | Não grava | RN-PJ-004 | M-03 |
| A4 | P4 | Falha na consulta do CEP | Deixa digitar à mão | RF-PJ-007 | M-04 |
| A5 | Alterar | Sem motivo | Não grava | RN-PJ-006 | M-05 |
| A6 | Inativar | Em uso ativo por outro módulo | Avisa o que depende; inativa só com motivo | RN-PJ-007 | M-06 |
| A7 | Retirar papel | Há material ou lote que usa aquele papel | Recusa | RN-PJ-008 | M-07 |
| A8 | Qualquer | Sem permissão | A tela nem aparece no menu; se chamada direta, o banco recusa | RN-PJ-010 | M-08 |

## 5. Telas e campos

### Pessoas jurídicas (pesquisa)

**Objetivo**

Encontrar uma pessoa jurídica e ver a situação dela.

**Campos (filtros)**

| Nome | Descrição | Tipo | Observação |
|---|---|---|---|
| Busca | Código, razão social, nome fantasia ou CNPJ | Texto | Aceita CNPJ com ou sem máscara |
| Papel | Todos, fornecedor, fabricante, transportadora, cliente, laboratório | Seleção | Filtra por qualquer papel marcado |
| Situação | Ativos, inativos, todos | Seleção | Padrão: ativos |

**Botões**

| Nome | Função |
|---|---|
| Nova pessoa jurídica | Abre o cadastro |
| Imprimir | Relatório da lista filtrada, com registro na auditoria |
| Exportar | Arquivo CSV da lista filtrada, com registro na auditoria |

**Colunas da lista**

| Nome | Função |
|---|---|
| Código | Gerado pelo sistema |
| Razão social | Nome legal |
| Nome fantasia | Nome comercial |
| CNPJ | Com máscara |
| Papéis | Fornecedor, fabricante etc. |
| Situação | Ativo ou inativo |
| Editar / Histórico | Abre o registro / mostra o log |

### Pessoa jurídica (cadastro)

**Objetivo**

Criar ou alterar uma pessoa jurídica, com seus endereços e contatos.

**Aba Dados**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Código | Identificador interno | Texto | Automático | Gerado pelo banco, único na empresa (RN-PJ-003) |
| Data do cadastro | Quando foi criada | Data | Automático | |
| Papéis | Fornecedor, fabricante, transportadora, cliente, laboratório | Marcação (várias) | Sim (pelo menos um) | RN-PJ-004 |
| Razão social | Nome legal | Texto | Sim | Até 150 caracteres |
| Nome fantasia | Nome comercial | Texto | Não | |
| CNPJ | Cadastro nacional | Alfanumérico | Sim | RN-PJ-001, 002; aceita o CNPJ alfanumérico (D-PJ-01) |
| Inscrição estadual | Registro estadual | Texto | Não | Pode ser "isento" |
| Inscrição municipal | Registro municipal | Texto | Não | |
| Site | Endereço na internet | Texto | Não | |
| Situação | Ativo ou inativo | Seleção | Sim | Muda só pela ação Inativar/Reativar, com motivo |

**Aba Endereços (vários)**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Tipo | Matriz, filial, entrega, cobrança | Seleção | Sim | As filiais do legado viram endereços com tipo |
| CEP | Código postal | Texto | Sim | Preenche o endereço sozinho (função `buscar-cep`) |
| Logradouro | Rua ou avenida | Texto | Sim | |
| Número | Número | Texto | Sim | "S/N" aceito |
| Complemento | Complemento | Texto | Não | |
| Bairro | Bairro | Texto | Sim | |
| Município | Cidade | Texto | Sim | |
| UF | Unidade federativa | Seleção | Sim | 27 opções |

**Aba Contatos (vários)**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Nome | Pessoa de contato | Texto | Sim | Dado pessoal (RNF-PJ-004) |
| Função | Cargo ou área | Texto | Não | |
| E-mail | Endereço de e-mail | E-mail | Um dos dois | |
| Telefone | Com DDD | Texto | Um dos dois | |

**Botões**

| Nome | Função |
|---|---|
| Salvar | Grava (pede o motivo, se for alteração) |
| Cancelar | Volta sem gravar |
| Inativar / Reativar | Pede o motivo e grava na auditoria |
| Histórico | Mostra o log do registro |

## 6. Requisitos funcionais

| Código | Requisito | Prioridade | Origem | Hoje | Decisão | Onde mora |
|---|---|---|---|---|---|---|
| RF-PJ-001 | O sistema deve manter um único cadastro de pessoas jurídicas por empresa, usado por todos os módulos. | Essencial | `docs/principal/cadastros-corporativos.md` 2.1; legado: cópias por módulo | Existe (`ilab.pessoas_juridicas`, migração base) | Decidido | banco |
| RF-PJ-002 | A pessoa jurídica deve poder ter **mais de um papel** (fornecedor, fabricante, transportadora, cliente, laboratório). | Essencial | Proposta de 06/11/2026 | Existe (coluna `tipos`, só conferida por lista) | Decidido | banco |
| RF-PJ-003 | O sistema deve oferecer tela de lista com busca por código, razão social, nome fantasia e CNPJ, filtro por papel e por situação, e paginação. | Essencial | Legado: tela de pesquisa | Novo (sem tela) | Decidido | tela e banco |
| RF-PJ-004 | O sistema deve permitir incluir e alterar, com formulário em abas (Dados, Endereços, Contatos). | Essencial | Legado: cadastro | Novo | Decidido | tela e banco |
| RF-PJ-005 | O sistema deve permitir **vários endereços** com tipo (matriz, filial, entrega, cobrança). | Importante | Legado: filiais da pessoa jurídica | Novo (tabela nova) | Proposto | banco |
| RF-PJ-006 | O sistema deve permitir **vários contatos** (nome, função, e-mail, telefone). | Importante | Legado: contatos | Novo (tabela nova) | Proposto | banco |
| RF-PJ-007 | O endereço deve ser preenchido a partir do CEP; se a consulta falhar, digita-se à mão. | Importante | Função `buscar-cep` já existe | Existe (função de servidor) | Decidido | servidor |
| RF-PJ-008 | O sistema deve guardar também inscrição estadual, inscrição municipal e site. | Importante | Legado | Novo (colunas novas) | Proposto | banco |
| RF-PJ-009 | O sistema deve **inativar e reativar** com motivo obrigatório, sem exclusão física. | Essencial | Regra permanente do projeto; RN-PRI-064 | Existe (situação de três valores, migração 10) | Decidido | banco |
| RF-PJ-010 | Toda alteração deve exigir motivo e ficar na trilha de auditoria imutável, com valor antigo e novo. | Essencial | RDC 658/2022 art. 125 | Existe (gatilhos comuns) | Decidido | banco |
| RF-PJ-011 | Cada registro deve ter um botão de histórico que mostra o log. | Importante | Legado: botão Log | Novo (a tela de histórico genérica existe) | Decidido | tela e banco |
| RF-PJ-012 | O sistema deve imprimir e exportar a lista filtrada, com permissão própria e registro na auditoria. | Importante | Legado: Imprimir e Excel | Novo | Decidido | banco |
| RF-PJ-013 | O sistema deve mostrar, ao inativar, **onde a pessoa jurídica é usada** (materiais, lotes, avaliações) e recusar a inativação se houver pendência crítica. | Importante | Estresse E5 | Novo | Proposto | banco |
| RF-PJ-014 | O CNPJ deve aceitar o formato **alfanumérico** (14 posições) além do numérico. | Essencial | Legado: "Preparar máscara para o novo CNPJ"; regra da Receita em vigor desde 07/2026 | **Parcial:** o banco só aceita 14 números (`check (cnpj ~ '^[0-9]{14}$')`) | Proposto (D-PJ-01) | banco e tela |

## 7. Regras de negócio

| Código | Regra | Limite ou valor | Mensagem | Onde mora | Decisão |
|---|---|---|---|---|---|
| RN-PJ-001 | O CNPJ deve ter 14 posições e **dígitos verificadores corretos**; aceita com ou sem máscara. | 14 posições; não aceita todos iguais | M-01 | banco | **Parcial:** só o formato é conferido hoje; os dígitos não (a função `cnpj_valido` existe, mas só serve ao cadastro da empresa) |
| RN-PJ-002 | O CNPJ é **único por empresa**, mesmo entre inativos. | `unique (empresa_id, cnpj)` | M-02 | banco | Existe (base) |
| RN-PJ-003 | O código é gerado pelo sistema, sequencial por empresa, e nunca é reaproveitado. | Prefixo e tamanho a definir | — | banco | Proposto (D-PJ-03); hoje a tabela não tem a coluna código |
| RN-PJ-004 | Deve haver pelo menos um papel, e só valem os papéis da lista. | Cinco papéis | M-03 | banco | Existe em parte (a lista, sim; o "pelo menos um", não: o padrão é vazio) |
| RN-PJ-005 | Razão social obrigatória, com até 150 caracteres. | 150 | M-09 | banco | Proposto |
| RN-PJ-006 | Toda alteração, inativação e reativação exige **motivo**. | Mínimo de 5 caracteres | M-05 | banco | Existe (migração 11) |
| RN-PJ-007 | A inativação mostra o que depende da pessoa jurídica antes de gravar. | — | M-06 | banco | Proposto |
| RN-PJ-008 | Um papel não é retirado se existir material, lote ou avaliação que dependa dele. | — | M-07 | banco | Existe em parte (a regra vale na ligação do material, não na retirada do papel) |
| RN-PJ-009 | Não há exclusão física. | — | — | banco | Existe |
| RN-PJ-010 | Só vê a tela e só grava quem tem a função `cadastros.pessoas_juridicas` com a permissão da ação; cada empresa enxerga só os seus registros. | — | M-08 | banco (RLS) | Existe |
| RN-PJ-011 | Pelo menos um contato com e-mail ou telefone, quando o papel for fornecedor ou transportadora. | — | M-10 | banco | Proposto (D-PJ-04) |
| RN-PJ-012 | E-mail com formato válido; telefone só com dígitos, com DDD. | — | M-11 | banco | Proposto |

## 8. Governança e segurança

A pessoa jurídica alimenta o recebimento, o laudo e a qualificação de fornecedor. Um cadastro errado ou alterado sem rastro contamina a rastreabilidade do lote.

### Requisitos não funcionais

| Código | Requisito | Valor | Onde mora |
|---|---|---|---|
| RNF-PJ-001 | Isolamento entre empresas: cada empresa só lê e grava os seus registros. | RLS por `empresa_id` | banco |
| RNF-PJ-002 | Trilha de auditoria por gatilho, que ninguém apaga. | — | banco |
| RNF-PJ-003 | A tela segue acessibilidade WCAG AA e funciona só pelo teclado. | — | tela |
| RNF-PJ-004 | Contatos são dados pessoais: guardar só o necessário (LGPD) e mostrar aos que têm permissão. | — | banco e tela |
| RNF-PJ-005 | A lista de 5.000 registros abre em até 2 segundos, com paginação. | 2 s | banco e tela |
| RNF-PJ-006 | A exportação e a impressão registram quem e quando. | — | banco |

## 9. Mensagens do sistema

| Código | Quando aparece | Texto |
|---|---|---|
| M-01 | CNPJ inválido | "CNPJ inválido. Confira os 14 caracteres." |
| M-02 | CNPJ já cadastrado | "Já existe uma pessoa jurídica com este CNPJ: [razão social]." |
| M-03 | Nenhum papel | "Marque pelo menos um papel (por exemplo, fornecedor)." |
| M-04 | CEP não encontrado | "Não encontramos este CEP. Preencha o endereço à mão." |
| M-05 | Sem motivo | "Informe o motivo da alteração (mínimo de 5 caracteres)." |
| M-06 | Inativação com uso | "Esta pessoa jurídica é usada em [n] materiais e [n] lotes. Confirme o motivo para inativar." |
| M-07 | Retirada de papel em uso | "Não é possível retirar o papel [papel]: há [n] registros que dependem dele." |
| M-08 | Sem permissão | "Você não tem permissão para esta ação." |
| M-09 | Razão social vazia ou longa | "Informe a razão social (até 150 caracteres)." |
| M-10 | Sem contato | "Informe pelo menos um contato com e-mail ou telefone." |
| M-11 | E-mail ou telefone fora do formato | "Confira o e-mail ou o telefone (com DDD)." |

## 10. Rastreabilidade e auditoria

### Auditoria

| O que | Registrado | Quando |
|---|---|---|
| Criação, alteração, inativação e reativação | Quem, quando, valor antigo e novo, motivo | Em toda gravação, por gatilho |
| Endereços e contatos | Idem, ligados à pessoa jurídica | Em toda gravação |
| Impressão e exportação | Quem, quando, filtros usados | Em cada pedido |

### Rastreabilidade

| Requisito | Regras | Caso de teste | Origem |
|---|---|---|---|
| RF-PJ-001 | RN-PJ-010 | CT-PJ-001 | Cadastros corporativos 2.1 |
| RF-PJ-002 | RN-PJ-004, 008 | CT-PJ-003, 013 | Proposta 06/11/2026 |
| RF-PJ-003 | — | CT-PJ-002 | Legado: pesquisa |
| RF-PJ-004 | RN-PJ-001, 002, 005 | CT-PJ-004 a 008 | Legado: cadastro |
| RF-PJ-005, 006 | RN-PJ-011, 012 | CT-PJ-009, 010 | Legado: filiais e contatos |
| RF-PJ-009, 010 | RN-PJ-006, 009 | CT-PJ-011, 012 | RN-PRI-064 |
| RF-PJ-013 | RN-PJ-007 | CT-PJ-014 | Estresse E5 |
| RF-PJ-014 | RN-PJ-001 | CT-PJ-015 | Regra da Receita |
| RF-PJ-012 | RNF-PJ-006 | CT-PJ-016 | Legado: Imprimir e Excel |

## 11. Riscos operacionais

**Cadastro duplicado (mesmo CNPJ com grafias diferentes)** causa dois fornecedores para a mesma empresa, avaliações separadas e lotes sem histórico unificado. **Papel errado** deixa o recebimento recusar ou aceitar quem não devia. **Inativar quem ainda tem lote** esconde a origem do material. A tabela reúne os cenários testados no papel.

| Id | Cenário | O que deve acontecer | Requisito |
|---|---|---|---|
| E1 | Mesmo CNPJ digitado com e sem máscara | Reconhece como o mesmo e recusa o segundo | RN-PJ-002 |
| E2 | Duas pessoas cadastram o mesmo CNPJ ao mesmo tempo | O banco aceita um e recusa o outro | RN-PJ-002 |
| E3 | CNPJ com dígito verificador errado | Recusa | RN-PJ-001 |
| E4 | CNPJ alfanumérico válido | Aceita | RF-PJ-014 |
| E5 | Inativar fornecedor com lote em quarentena | Mostra a dependência; exige motivo | RF-PJ-013 |
| E6 | Tirar o papel "fornecedor" de quem tem material vinculado | Recusa | RN-PJ-008 |
| E7 | Alterar a razão social sem motivo | Recusa | RN-PJ-006 |
| E8 | Usuário de outra empresa tenta abrir o registro pelo endereço | Não encontra (RLS) | RNF-PJ-001 |
| E9 | Consulta de CEP fora do ar | Deixa digitar à mão | RF-PJ-007 |
| E10 | Razão social com 5.000 caracteres ou código de programação | Recusa e grava só texto | RN-PJ-005 |

## 12. Casos de teste

| Código | Prova | Passos resumidos | Resultado esperado |
|---|---|---|---|
| CT-PJ-001 | RF-PJ-001, RN-PJ-010 | Entrar com perfil sem a função e chamar a tela | Menu sem o item; banco recusa a gravação |
| CT-PJ-002 | RF-PJ-003 | Buscar por CNPJ com e sem máscara | Acha a mesma pessoa |
| CT-PJ-003 | RF-PJ-002 | Criar com dois papéis | Grava; filtros por qualquer papel a encontram |
| CT-PJ-004 | RF-PJ-004 | Criar pessoa válida | Grava com código gerado e auditoria |
| CT-PJ-005 | RN-PJ-001 | CNPJ com dígito errado | M-01, nada gravado |
| CT-PJ-006 | RN-PJ-002 | Repetir o CNPJ | M-02 |
| CT-PJ-007 | RN-PJ-004 | Sem papel | M-03 |
| CT-PJ-008 | RN-PJ-005 | Razão social vazia | M-09 |
| CT-PJ-009 | RF-PJ-005 | Incluir dois endereços | Gravam, com tipo |
| CT-PJ-010 | RF-PJ-006, RN-PJ-012 | Contato com e-mail inválido | M-11 |
| CT-PJ-011 | RN-PJ-006 | Alterar sem motivo | M-05 |
| CT-PJ-012 | RF-PJ-009, RN-PJ-009 | Inativar com motivo e tentar excluir | Inativa; exclusão não existe |
| CT-PJ-013 | RN-PJ-008 | Tirar papel em uso | M-07 |
| CT-PJ-014 | RF-PJ-013 | Inativar com dependência | M-06 e motivo |
| CT-PJ-015 | RF-PJ-014 | CNPJ alfanumérico | Grava |
| CT-PJ-016 | RF-PJ-012 | Exportar a lista | Arquivo gerado e registro na auditoria |

## 13. Conclusão da análise

O banco já cobre a base (único por empresa, sem exclusão, motivo, auditoria, permissão). Faltam **a tela**, **contatos e endereços**, **o código gerado**, **os dígitos verificadores do CNPJ no banco** e **o CNPJ alfanumérico**. Este último é o ponto mais urgente: o banco recusa hoje um CNPJ que a Receita já emite.

### Decisões e pendências

| Código | Decisão | Recomendação | Situação |
|---|---|---|---|
| D-PJ-01 | Aceitar CNPJ alfanumérico (14 posições, letras e números, dígitos verificadores pela regra nova) | Sim, já nesta tela | Aguardando |
| D-PJ-02 | Endereços e contatos em **tabelas próprias** ligadas à pessoa jurídica, em vez de colunas | Tabelas próprias | Aguardando |
| D-PJ-03 | Formato do código gerado | `PJ-000001`, sequencial por empresa | Aguardando |
| D-PJ-04 | Contato obrigatório para fornecedor e transportadora | Sim, para fornecedor e transportadora | Aguardando |
| D-PJ-05 | Dados bancários da pessoa jurídica ficam no cadastro de contas (não nesta tela) | Sim; o legado os guardava soltos aqui | Aguardando |
| D-PJ-06 | Papel "laboratório" (terceirizado de análise): manter, pois o CQ precisa | Manter | Aguardando |

### Pronto para virar HU?

- Os requisitos essenciais (RF-PJ-001 a 004, 009, 010) **estão prontos**.
- RF-PJ-005, 006, 008, 013 e 014 dependem das decisões D-PJ-01 a 04.
- Uma tabela de sequência para o código (RN-PJ-003) precisa de migração nova; nenhuma migração foi escrita.

## 14. Pontos de atenção

### O que a norma espera desta tela

*Conferir os capítulos antes de citar fora do projeto.*

| Tema | Referência | Onde está neste documento |
|---|---|---|
| Qualificação de fornecedores e rastreabilidade da origem | RDC 658/2022 (qualificação de fornecedores) | RF-PJ-002, RN-PJ-008 |
| Trilha de auditoria e integridade de dados | RDC 658/2022 art. 125; Guia 33/2020 | RF-PJ-010 |
| Controle de acesso | Guia 33/2020, cap. 11.12 e 11.13 | RN-PJ-010 |
| Proteção de dados pessoais | LGPD (Lei 13.709/2018) | RNF-PJ-004 |

### Achados desta análise

*Viram requisitos corrigidos, não ficam só como observação.*

- O banco só aceita CNPJ com 14 números; o CNPJ alfanumérico (em uso desde 07/2026) seria recusado (RF-PJ-014).
- Os dígitos verificadores do CNPJ são conferidos só no cadastro da empresa, não nesta tabela (RN-PJ-001).
- A tabela não tem coluna de código, de contato, de endereço, de inscrições nem de site, que o legado tinha (RF-PJ-005, 006, 008).
- Retirar o papel de uma pessoa jurídica não confere se há material usando aquele papel (RN-PJ-008).
