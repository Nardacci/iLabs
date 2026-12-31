# Requisitos do fluxo 1: da conta à empresa

> **Em uma frase:** tudo o que o iLabs precisa fazer para que uma pessoa, sem ajuda de ninguém, crie a sua conta, cadastre a empresa (com a matriz) e termine com um ambiente de teste pronto, com ela como administradora.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marina, diretora técnica de um laboratório, cria a conta, confirma o e-mail, preenche o assistente em 10 minutos (os dados dela, da empresa, da fábrica e o aceite dos termos) e cai numa lista de primeiros passos. Se ela digitar um CNPJ errado ou o CNPJ já estiver cadastrado, o sistema explica sem revelar de quem é.
>
> **Por que importa:** é a porta de entrada de todo cliente. A IN 134/2022 (art. 20) pede requisitos rastreáveis; o legado "não validava o CNPJ nem impedia empresa duplicada"; e a decisão do responsável (23/12/2026) é que o cliente faz o próprio cadastro, em teste livre, o que torna cada regra deste fluxo uma defesa contra erro e abuso.

> **Rascunho de 24/12/2026, primeiro documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md).** O que vem do código ou do banco real (conferido hoje, só leitura) está como **Existe** ou **Parcial**, com o arquivo. O que é recomendação minha está como **Proposto** e **precisa da sua confirmação** (seção "Conclusão da análise"). Nada foi construído nem aplicado. Palavras que não conhece estão no [Glossário](glossario.md).

*Este documento segue o [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md), que adota o modelo de documento de análise da equipe (capa, histórico, acrônimos, seções numeradas, rodapé). O Word é gerado deste texto.*

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-EMP-01 |
| Fluxo | Da conta à empresa (imagem: `diagramas/saas-01-da-conta-a-empresa.png`) |
| Versão | 0.1 |
| Data | 24/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Rascunho |
| Origem do pedido | Responsável, 24/12/2026: "criar padrão, modelo e depois faremos o mesmo para os outros" |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 24/12/2026 | Claude | Primeira versão |

## 1. Acrônimos e abreviações

No Word, esta seção é a tabela de siglas do modelo da equipe, preenchida sozinha com as siglas que aparecem no texto. Para os termos de uso corrente, veja o [Glossário](glossario.md).

## 2. Visão geral

O fluxo **da conta à empresa** é a porta de entrada de todo cliente do iLabs. É o caminho que leva uma pessoa, sozinha, de "ainda não tenho nada no sistema" a "tenho uma empresa de teste, com a matriz cadastrada, e sou a administradora". Ele existe porque o iLabs é oferecido como serviço (SaaS): vários clientes, cada um isolado dos outros, cada um criando o próprio ambiente.

Este documento descreve o fluxo, o que o sistema deve fazer em cada passo, as regras que o banco impõe, as mensagens, o que fica registrado, o que pode dar errado e como se prova que funciona. Ele não escreve as histórias de usuário: serve de base para elas.

### Escopo

![Fluxo 1: da conta à empresa](diagramas/saas-01-da-conta-a-empresa.png)

*Como ler: **laranja** = o sistema confere (trava); **vermelho** = recusa; **verde** = resultado; **azul** = novidade em relação ao que existe hoje.*

| Dentro | Fora (e onde será tratado) |
|---|---|
| Cadastro da conta (nome, e-mail, senha) e confirmação do e-mail | Entrar no sistema e as telas que dependem da situação da empresa → AR-ACE-02 |
| Assistente de cadastro da empresa em 5 passos | Cadastro de **outras** filiais, convite de pessoas → AR-EMP-03 |
| Criação, de uma vez só, da empresa, da matriz, do administrador, dos perfis padrão, da política de segurança, das unidades padrão e dos aceites | Ativar a empresa, verificar a posse do CNPJ, suspensão, encerramento → AR-EMP-04 e AR-PLA-06 |
| Entrega da pessoa na lista de primeiros passos | A lista de primeiros passos em si (a função que a marca sozinha) → documento próprio, depois |
| Teste livre (empresa nasce em teste) | Planos, módulos contratados e cobrança → etapa comercial |

### Atores

| Ator | Quem é | O que faz neste fluxo |
|---|---|---|
| Visitante | Pessoa sem conta | Cria a conta |
| Titular da conta | Conta criada, ainda sem empresa | Confirma o e-mail, entra e preenche o assistente |
| Administrador | O titular, depois de a empresa existir | Recebe o ambiente pronto |
| Sistema | Banco e funções de servidor | Confere cada regra e cria tudo de uma vez |
| Serviço de CEP | Consulta externa (a função `buscar-cep` do iLabs usa a base própria e, se faltar, a BrasilAPI; só o CEP sai na chamada) | Devolve o endereço |
| Plataforma | Nossa equipe | Não age neste fluxo; entra na contestação de CNPJ (AR-PLA-06) |

### Antes e depois

| | Condição |
|---|---|
| **Antes** | A pessoa tem um e-mail que consegue abrir. Para o assistente: conta criada, e-mail confirmado, sessão aberta, conta **sem** empresa. |
| **Depois (deu certo)** | Existe uma empresa em **teste** (prazo = `dias_teste`), **não verificada**, com a matriz cadastrada; a pessoa é administradora vinculada à matriz; existem os perfis padrão, a política de segurança e as unidades padrão; os aceites dos termos estão gravados com versão, quem e quando; tudo consta na auditoria. |
| **Se falhar** | **Nada** foi criado: nem empresa, nem matriz, nem perfil, nem aceite. O que a pessoa digitou continua no rascunho. |

## 3. Resumo

O fluxo tem **três momentos**: a **conta** (nome, e-mail e senha, com confirmação do e-mail), o **assistente de cadastro da empresa** (cinco passos: Você, Empresa, Matriz, Combinados e Revisão) e a **criação**, feita pelo banco de uma vez só, que entrega a empresa em teste, a matriz, a pessoa como administradora, os perfis padrão, a política de segurança, as unidades de medida padrão e os aceites dos termos.

Pelas decisões do responsável de 23/12/2026, o cliente faz o próprio cadastro, o teste é livre e o assistente cadastra **só a matriz**; as outras filiais são cadastradas depois, dentro da tela Empresa.

**Situação de hoje, requisito por requisito (20 requisitos funcionais):**

- **9 já existem** e foram conferidos no código ou no banco real;
- **6 existem em parte** (por exemplo, o assistente tem 4 passos e passa a ter 5);
- **4 são novos** (matriz como filial, tipo do estabelecimento, aceite dos termos gravado, reenvio da confirmação);
- **1 depende de conferência no teste** (a trilha de auditoria da criação).

Regras que hoje só existem na tela (obrigatoriedade de cargo, telefone e cidade; as regras da senha; a caixa "aceito") passam a ser conferidas **no banco**, conforme a regra permanente do projeto: regra de negócio nunca fica só no front.

O que vem do código ou do banco está dito como fato, com o arquivo. O que é recomendação está como **Proposto** e só vale depois de confirmado pelo responsável.

## 4. Fluxo da conta à empresa

### Fluxo principal

| Passo | Ator | O que acontece |
|---|---|---|
| P1 | Visitante | Abre "Deseja se cadastrar?" e informa nome completo, e-mail e senha. |
| P2 | Sistema | Cria a conta e envia o link de confirmação. Mostra a mesma mensagem, o e-mail sendo novo ou já existente. |
| P3 | Titular | Abre o link e confirma o e-mail. |
| P4 | Titular | Entra. O banco responde que a conta ainda não tem empresa e o app leva ao assistente. |
| P5 | Titular | **Passo "Você":** cargo e telefone. |
| P6 | Titular | **Passo "Empresa":** razão social, nome fantasia, CNPJ da matriz, telefone e e-mail da empresa. |
| P7 | Titular | **Passo "Matriz":** CEP (o endereço vem sozinho), número, complemento, tipo, AFE, responsável técnico e CRF. |
| P8 | Titular | **Passo "Combinados":** lê e aceita os termos de uso e o tratamento de dados (LGPD) e declara ter poderes para representar a empresa. |
| P9 | Titular | **Passo "Revisão":** confere tudo, corrige se preciso e confirma "Criar empresa". |
| P10 | Sistema | Confere todas as regras e cria tudo de uma vez. |
| P11 | Titular | Vê a lista de primeiros passos. |

### Fluxos alternativos e de exceção

| Código | No passo | Condição | O que o sistema faz | Requisito | Mensagem |
|---|---|---|---|---|---|
| A1 | P2 | E-mail já cadastrado | Mesma tela de "confira o seu e-mail", sem dizer que já existe | RF-EMP-003 | M-01 |
| A2 | P2 | Senha fora da regra | Não cria a conta e mostra qual regra falhou | RF-EMP-002, RN-EMP-016 | M-02 |
| A3 | P4 | E-mail ainda não confirmado | Não entra; oferece reenviar a confirmação | RF-EMP-004, RF-EMP-005 | M-03 |
| A4 | P4 | Conta já tem empresa e a pessoa abre o assistente | Leva ao início do sistema | RF-EMP-006 | — |
| A5 | P5 a P9 | A sessão expira por inatividade | Guarda o que foi digitado; ao voltar, volta ao mesmo passo | RF-EMP-008 | M-04 |
| A6 | P5 a P9 | A pessoa fecha o navegador | Rascunho guardado **neste computador**; ao voltar, continua | RF-EMP-008 | — |
| A7 | P6 | CNPJ inválido | Não avança; aponta o campo | RN-EMP-001 | M-05 |
| A8 | P6 | CNPJ não termina em 0001 | Não avança; pede o CNPJ da matriz | RN-EMP-002 | M-06 |
| A9 | P6/P10 | CNPJ já em uso (já existia ou outra pessoa criou no mesmo instante) | Nada é criado; volta ao passo "Empresa" com a mensagem genérica e o caminho de contestação | RN-EMP-003 | M-07 |
| A10 | P7 | CEP não encontrado ou serviço de CEP fora do ar | Deixa preencher o endereço à mão; não bloqueia | RF-EMP-009 | M-08 |
| A11 | P7 | Responsável técnico sem sobrenome ou CRF fora do padrão | Não avança; aponta o campo | RN-EMP-006, RN-EMP-007 | M-09, M-10 |
| A12 | P7 | AFE em branco | Permitido (teste) | RN-EMP-008 | — |
| A13 | P8/P10 | Os termos mudaram enquanto a pessoa preenchia | Nada é criado; volta ao passo "Combinados" com o texto novo | RN-EMP-010 | M-11 |
| A14 | P8 | Não aceitou os termos ou a declaração de poderes | Não avança | RN-EMP-011 | M-12 |
| A15 | P10 | Clique duplo ou duas abas | A segunda chamada é recusada; a tela trata como sucesso e segue | RN-EMP-013 | — |
| A16 | P10 | Falha de rede ou do servidor | Nada é criado; mantém os dados e permite tentar de novo | RNF-EMP-007 | M-13 |
| A17 | P10 | Cargo, telefone ou cidade em branco (hoje só a tela cobra) | O banco recusa | RN-EMP-009 | M-14 |
| A18 | P10 | Excesso de tentativas de criar empresa pelo mesmo endereço de rede | Recusa temporária | RN-EMP-014 | M-15 |

## 5. Telas e campos do assistente

*Cada tela segue o formato do modelo da equipe: objetivo, campos e botões. A coluna "Observação" diz onde a regra mora e de onde vem o dado.*

### Cadastro da conta ("Deseja se cadastrar?")

**Objetivo**

Criar a conta de acesso (nome, e-mail e senha) e disparar a confirmação do e-mail. Ainda não existe empresa.

**Campos**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Nome completo | Nome da pessoa | Texto | Sim | Mínimo de 5 caracteres; fica na conta (Supabase Auth) |
| E-mail | Endereço de acesso | Texto | Sim | Formato de e-mail; será o e-mail do administrador (RN-EMP-012) |
| Senha | Senha de acesso | Texto | Sim | RN-EMP-016; nunca gravada em tabela do iLabs |
| Aceito (hoje) | Caixa de aceite que existe só na tela | Marca | Sim (hoje) | **Não é gravada.** Proposta D-EMP-05: sai daqui e o aceite passa a ser gravado no passo Combinados |

**Botões**

| Nome | Função |
|---|---|
| Cadastrar | Cria a conta e envia o link de confirmação (mensagem M-01, igual para e-mail novo e existente) |
| Entrar | Leva à tela de entrada, para quem já tem conta |

### Passo 1: Você

**Objetivo**

Registrar quem é a pessoa que está criando a empresa (ela será a administradora).

**Campos**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Cargo | Função da pessoa na empresa | Texto | Sim | RN-EMP-009; guardado no usuário |
| Telefone com DDD | Contato da administradora | Texto | Sim | RN-EMP-009; formato de telefone |

### Passo 2: Empresa

**Objetivo**

Identificar a empresa pelo CNPJ da **matriz**.

**Campos**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Razão social | Nome legal da empresa | Texto | Sim | Mínimo de 3 caracteres (RN-EMP-004) |
| Nome fantasia | Nome comercial | Texto | Não | — |
| CNPJ da matriz | Cadastro nacional da pessoa jurídica | Alfanumérico | Sim | RN-EMP-001 a 003; o banco guarda também o raiz (8 primeiros dígitos). Preparar para o CNPJ alfanumérico |
| Telefone da empresa | Contato | Texto | Não | RN-EMP-017 |
| E-mail da empresa | Contato | Texto | Não | RN-EMP-017 |

### Passo 3: Matriz

**Objetivo**

Cadastrar o estabelecimento matriz: endereço, tipo, autorização da ANVISA e responsável técnico. É a primeira filial da empresa.

**Campos**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| CEP | Código postal | Texto | Não | Preenche o endereço sozinho; se a consulta falhar, digita-se à mão (RF-EMP-009) |
| Logradouro | Rua ou avenida | Texto | Não | — |
| Número | Número do endereço | Texto | Não | — |
| Complemento | Complemento do endereço | Texto | Não | — |
| Cidade | Município | Texto | Sim | RN-EMP-009 |
| UF | Unidade federativa | Seleção | Sim | RN-EMP-005 (27 opções) |
| Tipo do estabelecimento | Fabril, administrativa ou distribuição | Seleção | Sim | Proposto (RF-EMP-010) |
| AFE da ANVISA | Autorização de funcionamento | Texto | Não (no teste) | RN-EMP-008 |
| Responsável técnico | Nome completo | Texto | Sim | RN-EMP-006 |
| CRF do responsável técnico | Registro no conselho (UF e número) | Texto | Sim | RN-EMP-007; exemplo: SP 12345 |
| Fuso horário | Fuso da matriz | Seleção | Sim | Sugerido pela UF; a pessoa confirma (D-EMP-09) |

### Passo 4: Combinados

**Objetivo**

Registrar que quem cria a empresa leu e aceitou os termos e tem poderes para representá-la.

**Campos**

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Termos de uso | Aceite da versão vigente | Marca | Sim | Grava versão, quem e quando (RF-EMP-017, RN-EMP-010) |
| Tratamento de dados (LGPD) | Aceite da versão vigente | Marca | Sim | Idem |
| Declaração de poderes | "Tenho poderes para representar a empresa" | Marca | Sim | RN-EMP-011 |

### Passo 5: Revisão

**Objetivo**

Mostrar tudo o que foi digitado, permitir corrigir qualquer passo e criar a empresa.

**Botões**

| Nome | Função |
|---|---|
| Voltar | Volta ao passo anterior, mantendo os dados |
| Corrigir (em cada bloco) | Leva direto ao passo daquele bloco |
| Criar empresa | Envia tudo ao banco, que cria tudo ou nada (RF-EMP-012) |

### Criado pelo sistema

| Nome | Descrição | Tipo | Obrigatório | Observação |
|---|---|---|---|---|
| Código da matriz | Primeiro código de filial | Texto | Automático | 01; gerado, único na empresa |
| Situação da empresa | Teste, com prazo | Seleção | Automático | Prazo = parâmetro `dias_teste` (RN-EMP-015) |
| Verificação do CNPJ | Não verificada | Sim/Não | Automático | Proposto (D-EMP-01) |
| Vínculo | Administrador ligado à matriz | — | Automático | RF-EMP-015 |
| Perfis, política de segurança e unidades | Padrões da empresa nova | — | Automático | RF-EMP-016 |

## 6. Requisitos funcionais

| Código | Requisito | Prioridade | Origem | Hoje | Decisão | Onde mora |
|---|---|---|---|---|---|---|
| RF-EMP-001 | O sistema deve permitir que uma pessoa crie conta com nome completo (mínimo 5 caracteres), e-mail e senha. | Essencial | `docs/seguranca-e-acesso.md` 3.1 | Existe (`acesso/cadastro/cadastro.ts`) | Decidido | tela e servidor (Supabase Auth) |
| RF-EMP-002 | O sistema deve recusar senha com menos de 12 caracteres, senha comum ou senha que contém o e-mail. | Essencial | `docs/seguranca-e-acesso.md` 3.5; SEG-PRI-11 e 12 | **Parcial:** só a tela confere (`compartilhado/senha.ts`); a configuração do painel do Supabase nunca foi conferida | Decidido | **servidor** (hoje só tela) |
| RF-EMP-003 | O sistema deve mostrar a mesma resposta no cadastro da conta, seja o e-mail novo ou já cadastrado. | Essencial | SEG-PRI-07 | Existe (`cadastro.ts`) | Decidido | tela e servidor |
| RF-EMP-004 | A conta só deve funcionar depois de confirmar o e-mail. | Essencial | Decisão de segurança; `docs/antes-de-lancar.md` | **Parcial:** depende de ajuste no painel do Supabase, não conferido | Decidido | servidor (Supabase Auth) |
| RF-EMP-005 | O sistema deve permitir reenviar o link de confirmação, com intervalo mínimo entre pedidos. | Importante | Novo | Novo | Proposto | servidor |
| RF-EMP-006 | O sistema deve levar ao assistente apenas contas sem empresa, e ao início quem já tem empresa. | Essencial | `ilab.proximo_passo` (migração 8) | Existe | Decidido | banco |
| RF-EMP-007 | O assistente deve ter 5 passos, nesta ordem: Você, Empresa, Matriz, Combinados, Revisão; deve mostrar em que passo a pessoa está e permitir voltar. | Essencial | Decisão 23/12/2026 | **Parcial:** hoje são 4 passos, sem "Combinados" (`acesso/empresa/empresa.ts`) | Decidido | tela |
| RF-EMP-008 | O sistema deve guardar o que a pessoa digitou como rascunho e apagá-lo quando a empresa for criada. | Importante | `RascunhoService` | Existe (rascunho neste navegador) | Decidido | tela |
| RF-EMP-009 | O sistema deve preencher o endereço a partir do CEP e, se a consulta falhar, deixar digitar à mão. | Importante | Existente | Existe (função `buscar-cep`) | Decidido | servidor |
| RF-EMP-010 | O passo "Matriz" deve pedir o **tipo** do estabelecimento (fabril, administrativa ou distribuição). | Importante | Estresse E7 (a matriz nem sempre é a fábrica) | Novo | Proposto | tela e banco |
| RF-EMP-011 | A revisão deve mostrar todos os dados e permitir corrigir qualquer passo antes de criar. | Essencial | Existente | Existe | Decidido | tela |
| RF-EMP-012 | O sistema deve criar a empresa e tudo que depende dela **de uma vez só**: ou cria tudo, ou não cria nada. | Essencial | `ilab.criar_minha_empresa` | Existe | Decidido | banco |
| RF-EMP-013 | A empresa deve nascer em situação **teste**, com prazo igual ao parâmetro de dias de teste, e **não verificada**. | Essencial | Decisão 23/12/2026 (teste livre) | **Parcial:** teste existe; "não verificada" é novo | Decidido (teste) · Proposto (verificação) | banco |
| RF-EMP-014 | O sistema deve criar a **matriz** como a primeira filial, marcada como matriz, com CNPJ, endereço, tipo, AFE, responsável técnico e CRF. | Essencial | Decisão 23/12/2026 (modelo de filiais) | Novo (hoje esses dados ficam na empresa) | Decidido | banco |
| RF-EMP-015 | A pessoa que cria deve ficar como administradora e vinculada à matriz. | Essencial | `ilab_interno.criar_empresa` | **Parcial:** vira administradora; vínculo com a matriz é novo | Decidido | banco |
| RF-EMP-016 | O sistema deve criar os perfis padrão, a política de segurança da empresa e as unidades de medida padrão. | Essencial | `ilab_interno.criar_empresa` | Existe | Decidido | banco |
| RF-EMP-017 | O sistema deve gravar o aceite dos termos de uso e da LGPD: versão aceita, quem aceitou, quando e a declaração de poderes. | Essencial | Decisão 23/12/2026; LGPD | Novo (hoje a caixa "aceito" do cadastro da conta existe só na tela e não é gravada) | Decidido | banco |
| RF-EMP-018 | O sistema deve registrar na auditoria a criação da conta, da empresa, da matriz e dos aceites. | Essencial | RDC 658/2022 art. 125 (trilha de auditoria, como no restante do iLabs) | A confirmar no teste | Decidido | banco |
| RF-EMP-019 | Ao terminar, a pessoa deve ser levada à lista de primeiros passos. | Importante | Decisão 23/12/2026 | **Parcial:** hoje só um aviso de texto | Decidido | tela |
| RF-EMP-020 | O sistema deve permitir a retomada do assistente se a pessoa sair no meio. | Importante | Experiência | Existe (rascunho) | Decidido | tela |

**Notas de "Hoje":**
- `ilab.criar_minha_empresa`: `banco/migracoes/20261106090000_criar_minha_empresa.sql` (conferido: a função existe no banco real).
- `ilab_interno.criar_empresa` (empresa, política, usuário, perfil Administrador, funções do perfil, vínculo e unidades): `banco/migracoes/20261105090000_login_seguranca.sql:852`.
- O perfil Administrador criado hoje tem "acesso total, exceto assinar aprovações". Numa empresa nova nenhuma pessoa consegue aprovar até existir outro perfil com essa função; isso é tratado nos primeiros passos (RF-EMP-019).

## 7. Regras de negócio

| Código | Regra | Limite ou valor | Mensagem | Onde mora | Decisão |
|---|---|---|---|---|---|
| RN-EMP-001 | O CNPJ deve ter 14 dígitos e dígitos verificadores corretos; aceita com ou sem máscara. | 14 dígitos; não aceita todos iguais | M-05 | banco | Decidido (existe) |
| RN-EMP-002 | O CNPJ da matriz deve ter o número de ordem **0001** (final `/0001-DD`). | posições 9 a 12 = `0001` | M-06 | banco | Proposto |
| RN-EMP-003 | O CNPJ completo e o raiz (8 primeiros dígitos) só podem existir uma vez no sistema. A recusa não revela de quem é. | único no sistema | M-07 | banco (restrição única) | Parcial: hoje só o CNPJ completo é único |
| RN-EMP-004 | A razão social deve ter ao menos 3 caracteres. | mínimo 3 | M-16 | banco | Decidido (existe) |
| RN-EMP-005 | A UF deve ser uma das 27 da lista. | lista fechada | M-17 | banco | Decidido (existe) |
| RN-EMP-006 | O responsável técnico deve ser informado com nome completo (nome e sobrenome). | mínimo 5 caracteres e um espaço | M-09 | banco | Decidido (existe) |
| RN-EMP-007 | O CRF deve ter a UF e o número. | duas letras, separador opcional, 1 a 8 dígitos (exemplo: SP 12345) | M-10 | banco | Decidido (existe) |
| RN-EMP-008 | A AFE é opcional no teste. Ativar a empresa exige AFE em ao menos uma filial fabril (documento AR-EMP-04). | — | — | banco | Decidido |
| RN-EMP-009 | Cargo, telefone do administrador e cidade são obrigatórios e o banco confere. | não vazios | M-14 | banco | **Novo (hoje só a tela exige)** |
| RN-EMP-010 | O aceite só vale para a versão **vigente** dos termos no momento de criar. | versão = vigente | M-11 | banco | Decidido |
| RN-EMP-011 | Sem aceitar os termos de uso, a LGPD e a declaração de poderes, a empresa não é criada. | os três marcados | M-12 | banco | Decidido |
| RN-EMP-012 | O e-mail do administrador é o da conta e não pode ser trocado no assistente. | — | — | banco | Decidido (existe) |
| RN-EMP-013 | Uma conta pertence a uma única empresa; quem já pertence a uma não cria outra. | 1 conta, 1 empresa | M-18 | banco | Decidido (existe, com a decisão de 23/12/2026) |
| RN-EMP-014 | Limitar a criação de empresas por endereço de rede para impedir cadastro em massa. | **a definir** (ex.: 5 por dia por endereço) | M-15 | servidor | Proposto |
| RN-EMP-015 | O prazo do teste vem do parâmetro de plataforma `dias_teste` (hoje 365, provisório). | parâmetro | — | banco | Decidido (existe); valor final a definir (`docs/antes-de-lancar.md`) |
| RN-EMP-016 | A senha tem no mínimo 12 caracteres, não pode ser comum nem conter o e-mail. | 12 a 128 | M-02 | servidor | Decidido (regra existe só na tela) |
| RN-EMP-017 | O nome fantasia é opcional; telefone e e-mail da empresa são opcionais mas, se informados, têm formato válido. | formato | M-19 | banco | Proposto |

## 8. Governança e segurança

Este fluxo é a porta por onde entra todo o resto do sistema. Por isso a identificação de quem cria a empresa, a proteção contra cadastro indevido e a prova do que foi aceito são tratadas como requisitos de governança, e não só de tela.

**Objetivos**

- impedir que alguém contorne as regras chamando o banco direto (toda regra mora no banco);
- não revelar, em nenhuma mensagem, se um e-mail ou uma empresa já existe, além do mínimo necessário;
- deixar o aceite dos termos como registro imutável;
- limitar o cadastro em massa;
- pedir só os dados pessoais necessários.

### Requisitos não funcionais

| Código | Requisito | Como se mede | Origem | Decisão |
|---|---|---|---|---|
| RNF-EMP-001 | Só pessoa logada executa a criação da empresa; visitante não chama a função. | Chamada sem login é recusada pelo banco | `criar_minha_empresa` (revoga `public` e `anon`) | Decidido (existe) |
| RNF-EMP-002 | Nenhuma mensagem do fluxo pode revelar se um e-mail ou um CNPJ pertence a uma pessoa ou empresa específica, além do mínimo da mensagem M-07. | Revisão de todas as mensagens + testes CT-EMP-003, 010 | SEG-PRI-07 | Decidido |
| RNF-EMP-003 | A auditoria dos eventos do fluxo não pode ser alterada nem apagada, nem pelo dono do banco. | Teste de imutabilidade | `banco/modelo-de-dados.md` (auditoria) | Decidido (existe) |
| RNF-EMP-004 | O assistente deve atender a WCAG AA: foco visível, navegação por teclado, passo atual anunciado, erro ligado ao campo, contraste mínimo. | Verificação AXE sem falhas | CLAUDE.md do projeto | Decidido |
| RNF-EMP-005 | O rascunho no navegador não deve ficar em computador compartilhado: deve ser apagado ao sair da conta e ao criar a empresa. | Teste de tela | LGPD (minimização) | Proposto |
| RNF-EMP-006 | A criação completa deve responder em até 5 segundos em condições normais. | Medição no teste | Experiência | Proposto |
| RNF-EMP-007 | Nenhuma falha (rede, banco, tempo esgotado) pode deixar empresa criada pela metade. | CT-EMP-016 | RF-EMP-012 | Decidido |
| RNF-EMP-008 | Todos os textos em português do Brasil, em linguagem clara, sem jargão. | Revisão do responsável | CLAUDE.md do projeto | Decidido |
| RNF-EMP-009 | Os dados pessoais pedidos devem ser só os necessários (nome, e-mail, cargo, telefone). | Revisão dos campos (parte 8) | LGPD | Proposto |

## 9. Mensagens do sistema

| Código | Quando aparece | Texto exato | Revela algo que não deveria? |
|---|---|---|---|
| M-01 | Cadastro da conta enviado (e-mail novo ou existente) | "Se o endereço puder ser cadastrado, enviamos um link de confirmação. Clique nele para seguir com o cadastro da empresa." | Não (texto atual) |
| M-02 | Senha fora da regra | "A senha precisa cumprir a regra: [regra que falhou]." | Não (texto atual) |
| M-03 | E-mail ainda não confirmado ao entrar | "Confirme o seu e-mail para continuar. Não recebeu? Reenviar o link." | Não (proposta) |
| M-04 | Sessão encerrada por inatividade durante o assistente | "Sua sessão terminou por inatividade. O que você digitou foi guardado." | Não (proposta) |
| M-05 | CNPJ inválido | "CNPJ inválido. Confira os 14 dígitos." | Não (texto atual) |
| M-06 | CNPJ não é de matriz | "Informe o CNPJ da matriz da empresa (o que termina em /0001). As filiais você cadastra depois." | Não (proposta) |
| M-07 | CNPJ já em uso | "Não foi possível usar este CNPJ. Se a sua empresa já usa o iLabs, peça um convite ao responsável. Se acha que há um engano, abra uma contestação." | Mínimo (confirma que o CNPJ já está em uso). Hoje o texto é "Este CNPJ já está cadastrado. Peça um convite ao responsável da empresa." |
| M-08 | CEP não encontrado ou serviço fora do ar | "Não encontramos este CEP agora. Você pode preencher o endereço à mão." | Não (proposta) |
| M-09 | Responsável técnico sem sobrenome | "Informe o nome completo do responsável técnico." | Não (texto atual) |
| M-10 | CRF fora do padrão | "Informe o CRF do responsável técnico com a UF e o número (exemplo: SP 12345)." | Não (texto atual) |
| M-11 | Termos mudaram | "Os termos foram atualizados enquanto você preenchia. Leia a nova versão e aceite de novo." | Não (proposta) |
| M-12 | Faltou aceitar | "Para criar a empresa é preciso aceitar os termos de uso, o tratamento de dados e declarar que você pode representar a empresa." | Não (proposta) |
| M-13 | Falha de rede ou servidor | "Não conseguimos criar a empresa agora. Nada foi criado. Tente de novo em instantes." | Não (proposta) |
| M-14 | Campo obrigatório em branco | "Preencha [nome do campo]." | Não (proposta) |
| M-15 | Excesso de tentativas | "Muitas tentativas por aqui. Tente de novo mais tarde." | Não (proposta) |
| M-16 | Razão social curta | "Informe a razão social." | Não (texto atual) |
| M-17 | UF inválida | "Informe a UF da fábrica." | Não (texto atual) |
| M-18 | Conta já tem empresa | "Esta conta já pertence a uma empresa." | Não (texto atual) |
| M-19 | Telefone ou e-mail da empresa fora do formato | "Confira o [telefone ou e-mail] da empresa." | Não (proposta) |

## 10. Rastreabilidade e auditoria

### Auditoria

| Evento | O que se registra | Quem vê | Pode ser apagado? |
|---|---|---|---|
| Conta criada | Quem (conta), quando, e-mail (sem senha) | Plataforma | Não |
| Empresa criada | Quem, quando, CNPJ-raiz, situação inicial (teste), prazo | Administrador da empresa | Não |
| Matriz criada | Dados da matriz, quem, quando | Administrador da empresa | Não |
| Aceites gravados | Tipo, versão e impressão digital do texto aceito, quem, quando, declaração de poderes | Administrador da empresa | Não |
| Tentativa de criar empresa recusada por CNPJ em uso | Conta, quando, motivo (sem revelar de quem é o CNPJ) | Plataforma | Não |
| Excesso de tentativas | Endereço de rede, quando | Plataforma | Não |

### Rastreabilidade

| Requisito | Origem | Teste | HU |
|---|---|---|---|
| RF-EMP-001 | `seguranca-e-acesso.md` 3.1 | CT-EMP-001 | (depois) |
| RF-EMP-002 | SEG-PRI-11, 12 | CT-EMP-004 | (depois) |
| RF-EMP-003 | SEG-PRI-07 | CT-EMP-002, 003 | (depois) |
| RF-EMP-004 | `antes-de-lancar.md` | CT-EMP-005 | (depois) |
| RF-EMP-005 | Novo | CT-EMP-031 | (depois) |
| RF-EMP-006 | migração 8 | CT-EMP-006, 007 | (depois) |
| RF-EMP-007 | Decisão 23/12 | CT-EMP-021 | (depois) |
| RF-EMP-008 | `RascunhoService` | CT-EMP-019 | (depois) |
| RF-EMP-009 | `buscar-cep` | CT-EMP-020 | (depois) |
| RF-EMP-010 | Estresse E7 | CT-EMP-025 | (depois) |
| RF-EMP-011 | Existente | CT-EMP-021 | (depois) |
| RF-EMP-012 | `criar_minha_empresa` | CT-EMP-015, 016 | (depois) |
| RF-EMP-013 | Decisão 23/12 | CT-EMP-022 | (depois) |
| RF-EMP-014 | Decisão 23/12 | CT-EMP-015 | (depois) |
| RF-EMP-015 | `criar_empresa` | CT-EMP-015 | (depois) |
| RF-EMP-016 | `criar_empresa` | CT-EMP-015 | (depois) |
| RF-EMP-017 | Decisão 23/12, LGPD | CT-EMP-014, 015 | (depois) |
| RF-EMP-018 | RDC 658/2022 art. 125 | CT-EMP-023 | (depois) |
| RF-EMP-019 | Decisão 23/12 | CT-EMP-027 | (depois) |
| RF-EMP-020 | Experiência | CT-EMP-019 | (depois) |
| RN-EMP-001 a 017 | ver parte 6 | CT-EMP-008 a 014, 017, 022, 024, 025, 029, 030 | (depois) |
| RNF-EMP-001 a 009 | ver parte 7 | CT-EMP-003, 016, 018, 019, 023, 026, 032, 033 | (depois) |

## 11. Riscos operacionais

Cadastro de empresa é o ponto em que um erro ou um abuso custa mais caro: um CNPJ digitado errado, uma empresa criada pela metade ou um cadastro em massa afetam todo o resto. A tabela abaixo reúne os cenários testados no papel e o requisito que trata cada um.

**Cadastro de CNPJ alheio**

Pode ocasionar:

- a empresa verdadeira ficar impedida de se cadastrar;
- confirmação indevida de quem é cliente;
- disputa que só a plataforma resolve.

**Empresa criada pela metade**

Pode ocasionar:

- matriz sem administrador, ou perfil sem política;
- ambiente que parece funcionar e falha na primeira liberação.

**Regra só na tela**

Pode ocasionar:

- dados sem cargo, sem telefone ou sem cidade gravados por chamada direta;
- aceite dos termos sem registro.

| # | Cenário | O que poderia dar errado | Requisito que trata | Decisão aberta? |
|---|---|---|---|---|
| E1 | Alguém cadastra o CNPJ de outra empresa (por engano ou má-fé) | A empresa verdadeira fica impedida de se cadastrar | RF-EMP-013 (nasce não verificada), RN-EMP-003, M-07 e contestação (AR-PLA-06) | **D-EMP-01** |
| E2 | Cadastro em massa aproveitando o teste de 365 dias | Lotação do banco, custo, lixo | RF-EMP-004, RN-EMP-014 | D-EMP-04 (valor) |
| E3 | Duas pessoas cadastram o mesmo CNPJ ao mesmo tempo | Duas empresas com o mesmo CNPJ | RN-EMP-003 (restrição única do banco), CT-EMP-010 | Não |
| E4 | Duplo clique em "Criar empresa" ou duas abas abertas | Duas empresas ou erro confuso | RN-EMP-013, A15 | Não |
| E5 | Os termos mudam durante o preenchimento | Aceite de texto desatualizado | RN-EMP-010, M-11 | Não |
| E6 | Falha no meio da criação | Empresa sem matriz, sem perfil ou sem administrador | RF-EMP-012, RNF-EMP-007, CT-EMP-016 | Não |
| E7 | A matriz é só escritório e a fábrica é uma filial | O assistente obriga a "fábrica" na matriz | RF-EMP-010 (tipo do estabelecimento), RN-EMP-008 | **D-EMP-03** |
| E8 | CNPJ válido, mas de outra empresa por erro de digitação | Empresa criada com CNPJ errado e sem prova | Verificação de posse ao ativar (AR-EMP-04) | D-EMP-01 |
| E9 | O administrador criado não consegue aprovar nada | Empresa trava na primeira liberação de lote | RF-EMP-019 (primeiro passo destacado "convidar o aprovador") | Não |
| E10 | Computador compartilhado guarda o rascunho com dados pessoais | Vazamento de dados | RNF-EMP-005 | Não |
| E11 | Serviço de CEP fora do ar | Pessoa travada no passo Matriz | RF-EMP-009, A10 | Não |
| E12 | Regra só na tela (senha, cargo, telefone, cidade, aceite) | Quem chama a função direto contorna tudo | RN-EMP-009, RN-EMP-011, RN-EMP-016 | Não |
| E13 | Pessoa sem poderes aceita os termos pela empresa | Aceite sem valor jurídico | RN-EMP-011 (declaração de poderes) | Não |
| E14 | Responsável técnico não é a pessoa que cadastra | Dados de outra pessoa digitados sem vínculo | Campos próprios de nome e CRF (RN-EMP-006, 007); vínculo com um usuário fica para o módulo de assinatura | D-EMP-06 |

## 12. Casos de teste

*Camada "banco" = teste automático no PGlite (como os demais do projeto); "tela" = teste do componente ou, na homologação, execução à mão.*

| Código | Prova | Tipo | Dado | Quando | Então | Camada |
|---|---|---|---|---|---|---|
| CT-EMP-001 | RF-EMP-001, 003 | normal | E-mail novo | Cadastra a conta | Mostra a mensagem M-01 e a conta existe | tela |
| CT-EMP-002 | RF-EMP-003 | erro | E-mail já cadastrado | Cadastra de novo | Mostra a mesma M-01, sem dizer que existe | tela |
| CT-EMP-003 | RNF-EMP-002 | erro | E-mail novo e e-mail existente | Compara as duas respostas (texto e tempo) | São indistinguíveis | servidor |
| CT-EMP-004 | RF-EMP-002, RN-EMP-016 | limite | Senha com 11 caracteres, senha comum, senha com o e-mail | Cadastra | Recusa cada uma com a regra correta; com 12 caracteres válidos, aceita | tela e servidor |
| CT-EMP-005 | RF-EMP-004 | erro | E-mail não confirmado | Tenta entrar | Não entra, M-03 | servidor |
| CT-EMP-006 | RF-EMP-006 | normal | Conta sem empresa | Entra | O banco devolve "criar empresa" e o app abre o assistente | banco |
| CT-EMP-007 | RF-EMP-006 | erro | Conta com empresa | Abre o assistente | É levada ao início | tela |
| CT-EMP-008 | RN-EMP-001 | limite | CNPJ com dígito errado, com todos os dígitos iguais, com máscara | Cria | Recusa os dois primeiros; aceita o terceiro | banco |
| CT-EMP-009 | RN-EMP-002 | erro | CNPJ válido que termina em /0002 | Cria | Recusa com M-06 | banco |
| CT-EMP-010 | RN-EMP-003 | erro | Duas contas criam ao mesmo tempo com o mesmo CNPJ | Ambas confirmam | Uma cria, a outra recebe M-07, nada fica pela metade | banco |
| CT-EMP-011 | RN-EMP-003 | erro | CNPJ com o mesmo raiz de empresa existente | Cria | Recusa com M-07 | banco |
| CT-EMP-012 | RN-EMP-006, 007 | limite | Responsável sem sobrenome; CRF "123", "SP12345", "SP 123456789", "sp 12345" | Cria | Recusa os três primeiros; aceita o último, gravando em maiúsculas | banco |
| CT-EMP-013 | RN-EMP-009 | erro | Chamada direta à função sem cargo, sem telefone ou sem cidade | Cria | Recusa com M-14 | banco |
| CT-EMP-014 | RN-EMP-010, 011 | erro | Termos em versão antiga; sem marcar o aceite; sem a declaração de poderes | Cria | Recusa cada um com M-11 ou M-12 | banco |
| CT-EMP-015 | RF-EMP-012, 014 a 017 | normal | Dados válidos | Cria | Existem: empresa em teste não verificada, matriz com código 01 marcada, administrador vinculado à matriz, perfis, política, unidades, três aceites | banco |
| CT-EMP-016 | RF-EMP-012, RNF-EMP-007 | erro | Uma etapa da criação falha (simulada) | Cria | Não existe nenhuma linha nova em nenhuma tabela | banco |
| CT-EMP-017 | RN-EMP-013 | erro | Conta que já criou empresa | Cria de novo | Recusa com M-18 e não cria outra | banco |
| CT-EMP-018 | RNF-EMP-001 | erro | Chamada sem login | Cria | O banco recusa | banco |
| CT-EMP-019 | RF-EMP-008, 020, RNF-EMP-005 | normal | A pessoa preenche o passo 3 e fecha o navegador | Reabre | Volta ao passo 3 com os dados; ao criar, o rascunho é apagado; ao sair da conta, também | tela |
| CT-EMP-020 | RF-EMP-009 | erro | Serviço de CEP indisponível | Digita o CEP | Mostra M-08 e deixa digitar o endereço | tela |
| CT-EMP-021 | RF-EMP-007, 011 | normal | Assistente aberto | Percorre os 5 passos e volta | Mostra o passo atual, mantém os dados e a revisão aponta cada passo | tela |
| CT-EMP-022 | RF-EMP-013, RN-EMP-015 | normal | Empresa criada | Consulta a situação | Teste, prazo = `dias_teste`, não verificada | banco |
| CT-EMP-023 | RF-EMP-018, RNF-EMP-003 | normal | Empresa criada | Consulta a auditoria; tenta alterar ou apagar um registro | Os quatro eventos aparecem; a alteração e a exclusão são recusadas | banco |
| CT-EMP-024 | RN-EMP-014 | limite | Mesmo endereço de rede cria mais empresas que o limite | Cria | A partir do limite, recusa com M-15 | servidor |
| CT-EMP-025 | RF-EMP-010, RN-EMP-008 | normal | Tipo "administrativa" sem AFE | Cria | Aceita no teste | banco |
| CT-EMP-026 | RNF-EMP-004 | normal | Assistente aberto | Roda a verificação de acessibilidade e o teste só com teclado | Sem falhas; todos os passos alcançáveis | tela |
| CT-EMP-027 | RF-EMP-019 | normal | Empresa recém-criada | Termina o assistente | Vai à lista de primeiros passos, com "convidar o aprovador" em destaque | tela |
| CT-EMP-028 | Isolamento | normal | Duas empresas criadas | A pessoa de uma tenta ler a outra | Não lê nem grava nada da outra | banco |
| CT-EMP-029 | RN-EMP-004, 005 | limite | Razão social com 2 caracteres; UF "XX" | Cria | Recusa com M-16 e M-17; razão social com 3 caracteres e UF "SP" passam | banco |
| CT-EMP-030 | RN-EMP-012, 017 | erro | E-mail do administrador diferente do da conta; telefone ou e-mail da empresa fora do formato | Cria | O e-mail do administrador é sempre o da conta; os outros dois são recusados com M-19 | banco |
| CT-EMP-031 | RF-EMP-005 | limite | E-mail ainda não confirmado | Pede reenvio duas vezes seguidas | O primeiro envia; o segundo, antes do intervalo, é recusado com mensagem | servidor |
| CT-EMP-032 | RNF-EMP-006 | limite | Dados válidos | Cria e mede o tempo | Responde em até 5 segundos | banco |
| CT-EMP-033 | RNF-EMP-008, 009 | normal | Todas as telas e mensagens do fluxo | Revisão do responsável | Português claro, sem jargão; só os dados da parte 8 são pedidos | revisão |

## 13. Conclusão da análise

O fluxo da conta à empresa tem uma base boa: a criação em bloco, a validação do CNPJ e do CRF, a proteção contra revelar se um e-mail existe e o isolamento entre empresas já existem e foram conferidos no código e no banco real. O que falta é, principalmente, adaptar o fluxo ao modelo SaaS decidido (matriz como filial, aceite dos termos gravado, teste livre com verificação posterior) e **fechar no banco** as regras que hoje só existem na tela.

Os pontos que ainda dependem do responsável estão na tabela abaixo. Três deles (CNPJ não verificado até provar posse, CNPJ da matriz terminando em 0001 e tipo do estabelecimento) alteram outros fluxos e devem ser respondidos antes de escrever as histórias de usuário.

### Decisões e pendências

| Código | Pergunta | Recomendação | Resposta do responsável | Data |
|---|---|---|---|---|
| D-EMP-01 | A empresa nasce "não verificada" e só ativa com prova de posse do CNPJ, com contestação manual nossa quando alguém tenta o mesmo CNPJ? | Sim | Aprovada em 31/12/2026 | |
| D-EMP-02 | O CNPJ da matriz deve terminar em /0001? | Sim (é regra da Receita; o banco confere) | Aprovada em 31/12/2026 | |
| D-EMP-03 | A filial/matriz tem **tipo** (fabril, administrativa, distribuição) e a ativação exige AFE em ao menos uma fabril? | Sim | Aprovada em 31/12/2026 | |
| D-EMP-04 | Limite de criação de empresas por endereço de rede (valor) e reenvio de confirmação (intervalo) | 5 por dia por endereço; reenvio a cada 60 segundos | Aguardando | |
| D-EMP-05 | A caixa "aceito" que hoje existe na tela de cadastro da **conta** (e não é gravada) sai, e o aceite passa a ser gravado só no passo "Combinados"? | Sim (um aceite só, gravado no banco) | Aguardando | |
| D-EMP-06 | O responsável técnico, hoje só nome e CRF, vira depois vínculo com um usuário? | Sim, no módulo de assinatura; por ora só texto | Aguardando | |
| D-EMP-07 | Quem escreve os textos dos termos de uso e da LGPD e quando? | Jurídico do cliente ou nosso; antes do primeiro cliente real | Aguardando | |
| D-EMP-08 | Valor final dos dias de teste (hoje 365, provisório) | Decidir antes do lançamento (a proposta antiga era 15) | Aguardando | |
| D-EMP-09 | Fuso da filial: sugerido pela UF e confirmado pela pessoa? | Sim | Aguardando | |

### Pronto para virar HU?

- [x] Todo requisito tem origem, prioridade, "Hoje", "Decisão" e "Onde mora".
- [x] Todo requisito tem ao menos um caso de teste (33 casos).
- [x] Todo fluxo alternativo tem requisito ou regra e mensagem escrita.
- [x] Todo cenário de estresse tem requisito ou decisão aberta.
- [ ] Nenhum requisito Essencial está "Pendente" (nenhum está; mas RF-EMP-013, RN-EMP-002 e RF-EMP-010 dependem das decisões D-EMP-01 a 03).
- [ ] O responsável revisou.

## 14. Pontos de atenção

### O que a norma espera deste fluxo

*Referências conforme a tabela "O que a ANVISA espera de um sistema GMP" do documento de análise da equipe e conforme o repositório; conferir os capítulos antes de citar fora do projeto.*

| Tema | Referência | Onde está neste documento |
|---|---|---|
| Requisitos rastreáveis em todo o ciclo de vida | IN 134/2022, art. 20 | Rastreabilidade e auditoria |
| Controle de acesso e responsabilidade individual | Guia 33/2020, cap. 11.12 e 11.13 | RF-EMP-015, RN-EMP-013 |
| Segurança do sistema | Guia 33/2020, cap. 11.12 | RF-EMP-002, 004; RNF-EMP-001, 002 |
| Trilha de auditoria | RDC 658/2022, art. 125; Guia 33/2020 (integridade de dados) | RF-EMP-018; RNF-EMP-003 |
| Integridade dos registros (aceites imutáveis) | Guia 33/2020 (integridade de dados) | RF-EMP-017 |
| Proteção de dados pessoais | LGPD (Lei 13.709/2018) | RNF-EMP-005, 009 |

### Achados desta análise

*Viram requisitos corrigidos, não ficam só como observação.*

- A caixa "aceito" do cadastro da conta só existe na tela e não grava nada (RF-EMP-017, D-EMP-05).
- Cargo, telefone e cidade são obrigatórios só na tela (RN-EMP-009).
- As regras da senha (12 caracteres, não comum, não conter o e-mail) existem só na tela; a configuração do painel do Supabase nunca foi conferida (RF-EMP-002, RN-EMP-016).
- O CNPJ é único, mas o raiz não, e a mensagem de CNPJ em uso confirma que a empresa é cliente (RN-EMP-003, M-07).
- Os cabeçalhos das migrações antigas ainda dizem "NÃO APLICADA", embora a função exista no banco real.
