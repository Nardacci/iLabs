# Requisitos da Composição do Material (AR-MAT-02)

> **Em uma frase:** o que o iLabs precisa fazer para que o cadastro único de **Material**, quando o tipo é **produto acabado** ou **produto intermediário (semiacabado)**, guarde também a sua **composição** (a fórmula: o que entra, em que quantidade, com que perda e que rendimento se espera), **com versão aprovada por assinatura** e tudo conferido pelo banco.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** o xarope de Lactulose é um material do tipo produto acabado. A Júlia (Produção) cria a composição versão 1 para a quantidade-base de 1.000 L: 100 kg de princípio ativo, 400 kg de açúcar, 500 L de água, com 2 % de perda na água. O Carlos (Qualidade), que não a elaborou, a aprova com assinatura e ela passa a **vigente**. Meses depois, uma mudança aprovada pede 90 kg de princípio ativo: a Júlia cria a **versão 2** a partir da 1; a versão 1 fica guardada como **substituída**.
>
> **Por que importa:** a RDC 658/2022 pede a fórmula mestra com nome, forma, concentração, tamanho do lote, matérias-primas, quantidades e rendimento esperado, aprovada e controlada. No legado a fórmula **não tinha versão nem aprovação** (RN008), o produto com lote padrão se destravava na configuração "em migração" (RN011) e "Duplicar" **não guardava de qual produto veio** (RN012). Um material, uma composição vigente, com histórico: é o que permite provar, depois, com que receita cada lote foi feito.

> **Versão 0.2 de 31/12/2026: decisões D-COM-01 a 10 aprovadas pelo responsável ("1. OK"), com um ajuste: não existe cadastro de "item" separado; os itens da composição são **produtos do mesmo cadastro único** (no banco e no código a tabela continua se chamando `materiais`).** Decisão do responsável (31/12/2026): *um só cadastro de produto, com a estrutura dentro dele*. **Fontes:** [cadastro único de material](cadastro-unico-de-material.md), [AR-MAT-01](requisitos-material-e-classificacao.md) (o Material já construído), [fluxo 14b](fluxo-14b-produto-formula-ordem.md) (produto, fórmula, lote padrão e ordem, etapas 3 e 5), [AR-REG-01](requisitos-regras-de-amostragem-e-analise.md) (mesmo padrão de versão aprovada).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-MAT-02 |
| Telas | Composição, como **aba do Material** (só aparece nos tipos acabado e intermediário); consulta "Onde é usado" |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Decisões aprovadas em 31/12/2026 |
| Origem do pedido | Responsável, 31/12/2026 |
| Fonte no legado | Fluxo 14b (etapas 3 e 5); `RN008`, `RN010`, `RN011`, `RN012`; arts. 133 e 176 da RDC 658/2022 |

## 1. Escopo e limites

**Dentro:**
- **Composição versionada** de um material do tipo `produto_acabado` ou `produto_intermediario`: **quantidade-base** (ex.: 1.000 L), **rendimento esperado** (mínimo e máximo, em %) e **itens** (cada item é um Material, com quantidade para a quantidade-base e perda prevista em %).
- **Níveis:** um item pode ser outro produto intermediário (o granel que entra no acabado). O banco **recusa ciclo** (um material que, direta ou indiretamente, contém a si mesmo).
- **Versão aprovada:** rascunho → em aprovação → **vigente** → substituída (e descartada). Quem aprova **não** é quem elaborou, com **assinatura**. Uma só versão vigente por material.
- **Nova versão** a partir da vigente (cópia dos itens, guardando **de qual versão veio**), com motivo e referência opcional à mudança aprovada da GQ.
- **Consultas para os outros módulos:** a composição vigente de um material e a **necessidade** para uma quantidade pedida (insumo por insumo, com a perda), e **onde um material é usado** (para recolhimento e rastreabilidade).
- Histórico imutável, exportação registrada e aviso de material usado em composição vigente que foi **inativado**.

**Fora desta fatia (e por quê):**
- **Lote padrão, ordem de produção, registro de lote e horas-padrão:** são da Produção (fichas 14b a 14d). Eles **apontam** para a composição vigente (número e versão); a Produção ainda não está construída.
- **Baixa de estoque na produção e reserva de insumos:** vêm com a Produção; esta fatia só entrega a conta da necessidade.
- **Registro ANVISA e validade do registro:** já estão no Material (medicamento). A trava "só produz com registro válido" é da Produção.
- **Custo da composição:** do Comercial e do financeiro; fica de fora.
- **Fórmula alternativa por fornecedor ou por equipamento:** não existe no legado; fora.

**Atores:** Produção (elabora), Controle da Qualidade ou Garantia da Qualidade (aprova), Assuntos Regulatórios e Estoque (consultam), o sistema.

## 2. Fluxo

1. O Material já existe com tipo acabado ou intermediário (AR-MAT-01).
2. A Produção abre a aba **Composição** e cria a **versão 1** (rascunho): quantidade-base, rendimento esperado e itens.
3. **Envia para aprovação.** O banco confere tudo (itens, quantidades, ciclo, itens ativos).
4. Outra pessoa, com a função de aprovar, **assina e aprova**. A versão fica **vigente**; a anterior (se houver) fica **substituída**.
5. Para mudar, a Produção cria **nova versão** a partir da vigente. A vigente continua valendo até a nova ser aprovada.
6. Quem precisar sabe a **necessidade** de uma quantidade e **onde** cada material é usado.

### Situação da versão da composição
```mermaid
stateDiagram-v2
  [*] --> Rascunho: criar (ou nova versão)
  Rascunho --> EmAprovacao: enviar
  EmAprovacao --> Rascunho: devolver (com motivo)
  EmAprovacao --> Vigente: aprovar (assinatura de outra pessoa)
  Vigente --> Substituida: outra versão aprovada
  Rascunho --> Descartada: descartar (com motivo)
```

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-COM-001 | Só material de tipo **produto acabado** ou **produto intermediário** tem composição; outros tipos são recusados | Banco | Cadastro único, regra 5 |
| RF-COM-002 | Criar a composição (rascunho) com **quantidade-base** (> 0, na unidade do material) e **rendimento esperado** mínimo e máximo (0 a 200 %, mínimo ≤ máximo) | Banco | Fluxo 14b, etapa 3; art. 133 |
| RF-COM-003 | Itens: material **ativo**, quantidade > 0 na unidade do item, **perda prevista** de 0 a 50 %; nenhum item repetido na mesma versão; ao menos um item para enviar | Banco | Fluxo 14b, etapa 3 |
| RF-COM-004 | O item não pode ser o próprio material nem formar **ciclo** (A contém B, B contém A) | Banco | Estrutura em níveis |
| RF-COM-005 | O item pode ser de qualquer tipo, **menos** produto acabado | Banco | D-COM-02 |
| RF-COM-006 | **Enviar para aprovação**: o banco reconfere itens ativos, quantidades e ciclo; versão sem itens não envia | Banco | Padrão de versão aprovada (AR-REG-01) |
| RF-COM-007 | **Aprovar**: função própria, assinatura (autor), pessoa **diferente** de quem elaborou e de quem enviou; a versão vira vigente e a anterior vira substituída, na mesma transação | Banco | Fluxo 14b, etapa 8; RN017 |
| RF-COM-008 | **Devolver** e **descartar** exigem motivo | Banco | Padrão do projeto |
| RF-COM-009 | Só **uma versão vigente** por material | Banco | Cadastro único |
| RF-COM-010 | Versão **vigente, substituída ou em aprovação não se altera**; mudar = **nova versão** | Banco | Fluxo 14b, etapa 5; RN010, RN011 (sem exceção "em migração") |
| RF-COM-011 | **Nova versão** a partir da vigente copia itens e valores, guarda a **versão de origem**, exige motivo e aceita referência à mudança aprovada (texto) | Banco | RN012; arts. 8º XII e 176 |
| RF-COM-012 | Só uma versão em rascunho ou em aprovação por material de cada vez | Banco | Evita versões paralelas |
| RF-COM-013 | **Material com composição** (qualquer versão que não seja descartada) **não muda de tipo** para um tipo sem composição | Banco | Cadastro único, regra 5 |
| RF-COM-014 | **Material usado como item** em composição vigente **não muda de tipo** nem de unidade; se for inativado, gera **aviso** na Central | Banco | Cadastro único, regra 5 |
| RF-COM-015 | Consulta da **composição vigente** de um material (cabeçalho e itens, com o número e a versão) | Banco | Para a Produção |
| RF-COM-016 | **Necessidade** para uma quantidade pedida do produto: cada insumo na quantidade proporcional **mais a perda prevista**, com os níveis expandidos até o último insumo, na unidade de cada item; perdas e quantidades em 6 casas, sem arredondar antes da soma | Banco | Fluxo 14b |
| RF-COM-017 | **Onde é usado:** dado um material, lista as composições **vigentes** (e, em separado, as substituídas) que o usam, com produto, versão e quantidade | Banco | Rastreabilidade |
| RF-COM-018 | Lista com filtros (produto, situação, tipo), detalhe com itens e histórico, exportação registrada | Banco | Padrão de exportação |
| RF-COM-019 | Histórico imutável (criar, editar, enviar, aprovar, devolver, descartar, nova versão) | Banco | RDC 658/2022; Guia 33/2020 |
| RF-COM-020 | Tudo por empresa | Banco | RLS |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-COM-001 | Composição só em material de tipo acabado ou intermediário | M-01 |
| RN-COM-002 | Quantidade-base, quantidades e perda dentro dos limites | M-02 |
| RN-COM-003 | Item repetido, inativo, igual ao próprio material ou que forma ciclo é recusado | M-03 |
| RN-COM-004 | Item do tipo produto acabado é recusado | M-04 |
| RN-COM-005 | Versão sem itens não vai para aprovação | M-05 |
| RN-COM-006 | Quem elaborou ou enviou não aprova | M-06 |
| RN-COM-007 | Aprovar exige assinatura válida | M-07 |
| RN-COM-008 | Devolver, descartar e criar nova versão exigem motivo (mínimo 5 caracteres) | M-08 |
| RN-COM-009 | Versão fora do rascunho não se altera | M-09 |
| RN-COM-010 | Já existe versão em rascunho ou em aprovação deste material | M-10 |
| RN-COM-011 | Não há versão vigente para criar nova versão a partir dela | M-11 |
| RN-COM-012 | O material tem composição ou é item de composição vigente: tipo e unidade não mudam | M-12 |
| RN-COM-013 | A versão mudou desde que a tela abriu: recusa | M-13 |
| RN-COM-014 | Rendimento mínimo maior que o máximo | M-14 |

## 5. Dados

- **Composições (versões):** número (COM-NNNNNN, o mesmo em todas as versões do material), versão, material, **quantidade-base**, **rendimento mínimo e máximo**, situação, versão de origem, motivo da nova versão, referência da mudança, elaborado por e em, enviado por e em, aprovado por e em, assinatura, versão de controle de gravação.
- **Itens da composição:** versão da composição, ordem, material do item, quantidade, **perda prevista (%)**, observação. Imutáveis fora do rascunho.
- **Histórico da composição** (imutável): passo, de, para, motivo, assinatura, quem, quando.
- **Tabelas novas: 3** (`material_composicoes`, `material_composicao_itens`, `material_composicao_historico`). O legado tinha produto, fórmula, fórmula-item e tabelas de apoio separadas por módulo.
- **Nenhuma coluna nova** em `materiais`: o vínculo é pelo material.

## 6. Mensagens

| Código | Texto |
|---|---|
| M-01 | Só produto acabado ou produto intermediário tem composição. |
| M-02 | Confira os números: quantidade-base e quantidades maiores que zero, perda de 0 a 50 %. |
| M-03 | O item não pode ser repetido, inativo, o próprio produto, nem formar ciclo com outra composição. |
| M-04 | Um produto acabado não pode ser item de composição. |
| M-05 | A composição não tem itens. |
| M-06 | Quem elaborou ou enviou a composição não pode aprová-la. |
| M-07 | Assine com a sua senha antes de aprovar. |
| M-08 | Informe o motivo (pelo menos 5 caracteres). |
| M-09 | Esta versão já foi enviada ou aprovada e não pode ser alterada. Crie uma nova versão. |
| M-10 | Este material já tem uma versão em rascunho ou em aprovação. |
| M-11 | Este material não tem composição vigente. |
| M-12 | O material tem composição ou é usado em composição vigente: o tipo e a unidade não mudam. |
| M-13 | A composição mudou desde que você abriu a tela. Atualize e confira. |
| M-14 | O rendimento mínimo não pode ser maior que o máximo. |

## 7. Auditoria

Criar, editar, enviar, aprovar, devolver, descartar, criar nova versão e exportar ficam gravados; o histórico e os itens de versão aprovada **não podem ser alterados nem apagados**. A leitura não é auditada; a exportação é.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Composição em material do tipo insumo | Recusada (M-01) | RN-COM-001 |
| A contém B e B contém A | O segundo vínculo é recusado (M-03) | RF-COM-004 |
| A contém A | Recusado (M-03) | RF-COM-004 |
| Contém C, que contém B, que contém A, e A passa a conter C | Recusado (ciclo de três níveis) | RF-COM-004 |
| Mesmo insumo duas vezes na versão | Recusado (M-03) | RF-COM-003 |
| Quantidade 0, negativa, "abc" ou em branco | Recusada, nunca vira zero (M-02) | RN-COM-002 |
| Perda de 60 % | Recusada (M-02) | RN-COM-002 |
| Rendimento mínimo 105, máximo 95 | Recusado (M-14) | RN-COM-014 |
| Elaborador aprova a própria composição | Recusado (M-06) | RN-COM-006 |
| Quem enviou aprova | Recusado (M-06) | RN-COM-006 |
| Editar versão vigente | Recusado (M-09), vale só nova versão | RN-COM-009 |
| Duas versões abertas ao mesmo tempo | A segunda é recusada (M-10) | RN-COM-010 |
| Mudar o tipo do produto que tem composição | Recusado (M-12) | RN-COM-012 |
| Mudar a unidade de um insumo usado em composição vigente | Recusado (M-12) | RN-COM-012 |
| Duas pessoas aprovam ao mesmo tempo | Só uma passa (M-13) | RN-COM-013 |
| Necessidade com dois níveis e perdas | Soma correta, sem erro de arredondamento antes da soma | RF-COM-016 |
| Empresa B vê composição da A | Não vê | RF-COM-020 |

## 9. Casos de teste (resumo)

CT-COM-001 a 055: tipos aceitos e recusados; cada limite de quantidade-base, quantidade, perda e rendimento; item repetido, inativo, próprio, de tipo acabado; ciclos de dois e de três níveis; envio sem itens; aprovação por outra pessoa, pelo elaborador e pelo que enviou; assinatura ausente, velha e reutilizada; devolver e descartar com e sem motivo; substituição da vigente na aprovação; nova versão com origem e motivo; duas versões abertas; edição de versão vigente; mudança de tipo e de unidade barradas; inativação de insumo usado (aviso); necessidade em um e em vários níveis, com perda; "onde é usado"; histórico imutável; exportação; isolamento entre empresas.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-COM-01 | Quais tipos têm composição? | **Produto acabado e produto intermediário** (semiacabado). Os demais tipos não mostram a aba |
| D-COM-02 | O que pode ser item? | **Qualquer tipo, menos produto acabado.** O produto intermediário pode ser item (níveis); o banco recusa ciclo |
| D-COM-03 | Quem elabora e quem aprova? | Funções novas **`principal.composicao`** (elaborar, enviar, nova versão) e **`principal.composicao_aprovar`** (aprovar, devolver); quem elaborou ou enviou não aprova; aprovação assina como **autor** |
| D-COM-04 | A aprovação ainda precisa de uma "mudança aprovada" da GQ? | **Referência opcional** (texto) nesta fatia. O parâmetro `composicao_exige_mudanca` nasce **desligado**: quando o Controle de Mudanças (ficha 13c) existir, liga sem mudar a tela |
| D-COM-05 | Quantidade-base: livre ou fixa? | **Livre por composição** (ex.: 1.000 L), na unidade do material. A necessidade para outra quantidade é **proporcional** |
| D-COM-06 | Perda por item? | **Sim**, perda prevista de 0 a 50 % por item, somada à necessidade. Acima de 50 % o banco recusa (padrão proposto; o cliente confirma) |
| D-COM-07 | Rendimento esperado? | **Obrigatório** (mínimo e máximo, em %), como pede a RDC 658/2022; a conferência do rendimento real é do registro de lote (Produção) |
| D-COM-08 | O que acontece se um insumo da composição vigente é inativado ou mudado? | **Tipo e unidade não mudam** enquanto estiver em composição vigente; **inativar é permitido**, com **aviso na Central** para a Produção rever a composição |
| D-COM-09 | Como a Produção, o Estoque e o Comercial usam? | Só por **funções de consulta** (composição vigente, necessidade, onde é usado). O **lote padrão** (Produção) guarda o **número e a versão** que usou; a Produção decide o resto quando for construída |
| D-COM-10 | O que fazer com a configuração "em migração" do legado, que destravava o produto com lote padrão? | **Não existe.** Versão vigente nunca se edita, em nenhuma configuração; só nova versão aprovada |

## 11. Pronto para virar HU?

Depende de D-COM-01 a 10. A construção reaproveita o padrão de versão aprovada das regras de amostragem e de análise (enviar, aprovar, devolver, descartar, nova versão), assinatura, auditoria, exportação, Central de Notificações e o Material já construído. A migração é de tamanho médio (3 tabelas, cerca de 14 funções, 2 funções de acesso, 1 parâmetro). **Limite conhecido:** a necessidade usa a **unidade de cada item** como cadastrada; se a Produção precisar de conversão entre unidades dentro da composição (kg e g), isso usa a tabela de conversões existente e deve ser confirmado na análise da Produção.

## 12. Ajustes feitos ao construir
- **Tela:** a composição abre em uma tela própria, **Composição do produto** (menu Tabelas Compartilhadas), e não como aba dentro do formulário do Material: o formulário genérico do Material não comporta lista de itens com versão. O vínculo com o produto é o mesmo (a tela só oferece produto acabado e intermediário). Se o responsável preferir a aba dentro do Material, é um ajuste só de tela.
- **Aviso:** "composição com item inativo" entra na Central de Notificações (D-COM-08).
- **Itens:** um produto intermediário em rascunho que usa um acabado é barrado também no gatilho do material.

