# Um só cadastro de material (proposta para enxugar as telas)

**Rascunho de 04/12/2026, para validação do responsável.** O modelo no banco está desenhado, testado e **aplicado no Supabase em 04/12/2026** (migração 24): ver a seção 8. **Para ver a tela na prática, use o botão "Ver na prática" desta página** (7 passos, com as abas do Material e o que o banco recusa). Pedido do responsável: "temos vários cadastros de produtos, minha ideia é ter um só; quero enxugar essas telas espalhadas pelos módulos". No iLabs o alcance é **todos os módulos** (Principal, Estoque, Controle da Qualidade, Garantia da Qualidade, Controle de Documentos, Produção, Comercial, Rastreabilidade e OPE).

**O que este documento faz:** mostra onde o legado guarda produto, item e material (com os campos contados nas tabelas), o que se repete, propõe **um cadastro único** com extensões e diz quais telas deixam de existir. Continua o estudo [`cadastros-repetidos.md`](cadastros-repetidos.md), que já concluía "Item no Principal, Produto como complemento", e o detalha.

**O que ele não faz:** não olhei dados cadastrados (o banco é do DBA) nem abri as telas uma a uma. Onde o nome da tabela não basta, está escrito **"a confirmar"**. Os números de campos vêm da leitura direta dos arquivos `*.DB/Tables/*.sql` do legado e são o **total de colunas** da tabela (o Item tem 74, das quais 65 são úteis sem as de auditoria).

## 1. Resumo

- Hoje há **20 cadastros** ligados a produto, item e material, espalhados em **quatro módulos** (Estoque 9, Produção 8, Controle da Qualidade 2, Garantia da Qualidade 1). Comercial, Rastreabilidade e OPE **não têm cadastro de produto próprio**: guardam só o código do produto ou **copiam** os dados dele.
- O **mesmo material é cadastrado duas vezes**: no Estoque (como Item, para guardar) e na Produção (como Produto ou Insumo, para fabricar). O Produto e o Insumo da Produção ficam pendurados no Item pelo campo `ID_ITEM_ESTOQUE`.
- A **mesma regra é configurada em três lugares**: no Item (Estoque), em "Insumos Diversos" e em "Insumos de Produção" (Produção). Os dois da Produção repetem 11 campos entre si, e 8 dos 9 controles têm par no Item (lote, validade, destruição, ANVISA, Polícia Federal, quarentena, exige fabricante e exige fornecedor; pela leitura dos nomes, a confirmar nas telas). Se alguém marca "controla validade" em um e não em outro, o sistema fica contraditório.
- **Proposta:** um cadastro **Material**, no Principal, com um **núcleo** igual para todos, **controles** num só conjunto e **extensões** só quando o tipo pede (insumo farmacêutico, medicamento, embalagem). **Os 20 cadastros viram 3 telas:** Material (com abas), Classificação do material (árvore única) e as listas de apoio do Principal.

## 2. Onde o legado guarda produto, item e material (evidência)

![Hoje: cadastros de produto, item e material espalhados pelos módulos](diagramas/cadastro-unico-hoje.png)

*Figura 1: cadastros de produto e material hoje. Borda laranja = cadastro que se repete ou duplica outro.*

| # | Módulo | Cadastro | Tabela (legado) | Campos | O que guarda |
|---|---|---|---|---|---|
| 1 | Estoque | **Item** | `ITEM` | 74 (65 úteis) | Código, nome, classificação, controles (lote, qualidade, validade, destruição, ANVISA, Polícia Federal, Exército, teor, umidade, retenção, referência, estabilidade, refrigerado, controlado), estoque mínimo e máximo, peso e medidas, custos, NCM, armazenagem, tipo de item, substância controlada, cliente dono |
| 2 | Estoque | Grupo de itens | `ITEM_GRUPO` | poucos | Primeiro nível da classificação |
| 3 | Estoque | Subgrupo de itens | `ITEM_SUBGRUPO` | poucos | Segundo nível (depende do grupo) |
| 4 | Estoque | Classe do item | `CLASSE_ITEM` | poucos | Outra classificação |
| 5 | Estoque | Classificação do item | `CLASSIFICACAO_ITEM` | poucos | Mais uma classificação |
| 6 | Estoque | Apresentação do item | `APRESENTACAO_PRODUTO` | 15 | Como o item vem embalado |
| 7 | Estoque | Apresentação do fornecedor | `APRESENTACAO_FORN` | 12 | O código do item no fornecedor |
| 8 | Estoque | Embalagem/apresentação | `EMBALAGEM_APRESENTACAO` | 10 | Cópia do cadastro da Produção |
| 9 | Estoque | Acondicionamento | (lista de apoio) | poucos | Cópia do cadastro da Produção (a confirmar a tela) |
| 10 | Produção | **Produto** | `PRODUTO` | 41 (32 úteis) | Registro ANVISA e validade, classe terapêutica, forma, via, restrições de uso, destinação, conservação, acondicionamento, embalagem, categoria, campos do IUM; **liga ao Item** por `ID_ITEM_ESTOQUE` |
| 11 | Produção | Categoria de produto | `PRODUTO_CATEGORIA` | poucos | Classificação do produto |
| 12 | Produção | **Insumo principal** | `INSUMO_PRINCIPAL` | 13 | Nome, DCB, classe, medida, importado; liga ao Item |
| 13 | Produção | **Insumos diversos** | `INSUMO_DIVERSOS` | 21 | Limpeza e consumo geral, mais 9 controles |
| 14 | Produção | **Insumos de produção** | `INSUMO_PRODUCAO` | 27 | Substância ativa, excipiente, bula, rótulo, embalagens, mais os **mesmos** 9 controles |
| 15 | Produção | Classificação de insumos | `CLASS_INSUMO` | poucos | Mais uma classificação |
| 16 | Produção | Embalagem/apresentação | `EMBALAGEM_APRESENTACAO` | 10 | Cópia do cadastro do Estoque |
| 17 | Produção | Acondicionamento | (lista de apoio) | poucos | Cópia do cadastro do Estoque (a confirmar a tela) |
| 18 | Controle da Qualidade | **Item de análise** | `ITEM_ANALISE` | 5 | Nome, código externo e tipo: lista paralela do "que se analisa"; as regras de amostragem e de análise apontam para ela |
| 19 | Controle da Qualidade | Tipo de material | `TIPO_MATERIAL` | poucos | Mais uma lista de tipos |
| 20 | Garantia da Qualidade | Histórico do produto na ANVISA | `HISTORICO_PRODUTO_ANVISA` | 30 | Cópia dos dados da ANVISA: registro, princípio ativo, apresentação comercial, validade, vencimento, situação |

*Fora da contagem de 20:* **Substância controlada** e **DCB** (cópias idênticas no Estoque e na Produção; o Item aponta para elas). Já decidido em `cadastros-repetidos.md`: vão para o **Principal** como apoio.

**Quem só consome produto (não tem cadastro próprio):**
- **Comercial:** `PRECO` (produto e tipo de cliente), `REQUISICAO_ITEM`, `PRODUTO_REQUISICAO`, `CONVENIO_PRODUTO`, `RESPOSTA_COTACAO_ITEM`. Todos guardam só `ID_PRODUTO`.
- **Rastreabilidade:** o pedido de IUM (`DETALHE_IUM`) **copia** descrição, composição, regras de conservação, utilização, uso adulto e pediátrico e **GTIN** do produto, e guarda número de registro, lote e validade.
- **OPE:** não tem tabelas; gera arquivos XML de registro de lote a partir do produto da Produção.
- **Garantia da Qualidade:** "Controle Mudança Produto" e "Produtos Enviados para Registro ANVISA" apontam para produto (no plano do iLabs, "depende de produto e Produção").

## 3. O que a comparação mostra

1. **Item e Produto não são cópias, são metades do mesmo material.** Quase nenhum campo de negócio coincide (os que coincidem são só de auditoria), e o Produto aponta para o Item. Hoje o usuário cadastra duas vezes e mantém duas coisas em dia.
2. **Três cadastros de insumo na Produção** (principal, diversos, de produção), e dois deles repetem **11 campos**, 9 deles controles. Os mesmos controles existem no Item. O próprio teste do legado registra: "controles repetidos com o item do Estoque" (CT-PRO-054). Um item só se liga a um insumo.
3. **Quatro telas para classificar o item** (grupo, subgrupo, classe, classificação), mais "classificação de insumos" e "categoria de produto" na Produção. O iLabs já decidiu: **árvore única** de classificação do material.
4. **"Item de análise" do CQ (5 campos)** é uma lista paralela do que se analisa. **A confirmar:** se inclui só material e produto ou também água e ambiente, que não são material.
5. **Registro ANVISA em três lugares:** no Produto (número do registro e validade), no histórico da ANVISA (30 campos) e copiado no pedido de IUM. O registro deve morar **uma vez**, no medicamento.
6. **Embalagem, apresentação e acondicionamento** estão duplicados (Estoque e Produção).
7. **A Rastreabilidade copia o produto.** Para a identificação da embalagem (registro, lote, validade, GTIN), a cópia **no momento da geração** pode ser necessária como prova; o que precisa mudar é que ela venha do cadastro e não seja redigitada.
8. **O GTIN** não aparece no cadastro do Produto da Produção (só campos de composição, cuidados e conteúdo do IUM): **a confirmar** onde ele nasce. No iLabs ele fica no medicamento.

## 4. Proposta: um cadastro, com extensões

![Proposta: um cadastro de material com extensões, usado por todos os módulos](diagramas/cadastro-unico-proposta.png)

*Figura 2: o Material único e quem o usa.*

**Material (um registro por material, no Principal):**

| Bloco | O que guarda | Substitui |
|---|---|---|
| **Núcleo** | Código, descrição, **tipo** (matéria-prima ativa, excipiente, embalagem primária, embalagem secundária, material de apoio e limpeza, produto a granel ou intermediário, produto acabado), situação (ativo, inativo, bloqueado), unidade, classificação (árvore), NCM | Item (Estoque), Produto e Insumos (Produção), Item de análise e Tipo de material (CQ), Grupo, Subgrupo, Classe, Classificação, Categoria de produto e Classificação de insumos |
| **Controles de qualidade** (um só conjunto) | Lote, validade, quarentena, destruição, teor, umidade, retenção, referência, estabilidade, amostragem exigida | Controles do Item e os 9 controles repetidos de Insumos Diversos e de Insumos de Produção |
| **Controles regulatórios** | ANVISA, Polícia Federal e Exército (substância controlada, com o apoio do Principal) | Idem |
| **Armazenagem** | Condição de armazenagem, refrigerado, nível de segurança, empilhamento, peso e medidas, estoque mínimo e máximo, almoxarifado padrão, exige fornecedor e fabricante | Campos do Item |
| **Fornecedores** (aba) | Pessoa jurídica, código do material no fornecedor, apresentação do fornecedor | Apresentação do fornecedor |

**Extensões (uma para um, só quando o tipo pede):**

| Extensão | Quando | O que guarda |
|---|---|---|
| **Insumo farmacêutico** | Matéria-prima ativa ou excipiente | DCB, classe, importado, ativa ou excipiente |
| **Medicamento** | Produto acabado | Registro ANVISA e validade do registro (com alerta de vencimento), classe terapêutica, forma, via, restrições de uso, destinação, conservação, composição, GTIN e identificação do IUM |
| **Embalagem** | Embalagens | Acondicionamento e apresentação |

**Como os outros módulos usam:** Estoque (lote, saldo e endereço do material), CQ (as regras de amostragem e de análise apontam para o material; sai o "item de análise"), Produção (a fórmula usa material), Comercial (preço, requisição, convênio e cotação escolhem o material), GQ (registro e histórico da ANVISA ficam no medicamento; a GQ consulta e historiza), Rastreabilidade (o IUM lê o medicamento e grava a foto do momento).

## 5. Telas: antes e depois

| Antes (20 cadastros) | Depois |
|---|---|
| Item (Estoque) + Produto (Produção) + Insumo principal, diversos e de produção (3) = **5** | **Material**: uma tela com abas (Geral, Controles, Armazenagem, Fornecedores e a aba da extensão que o tipo pede) |
| Grupo, Subgrupo, Classe, Classificação do item + Categoria de produto + Classificação de insumos = **6** | **Classificação do material**: uma tela em árvore |
| Apresentação do item e do fornecedor (2) + Embalagem/apresentação (2) + Acondicionamento (2) = **6** | Dentro de Material (aba Fornecedores e extensão Embalagem) e uma lista de apoio de **apresentação** no Principal |
| Item de análise e Tipo de material (CQ) = **2** | **Somem**: o CQ aponta para o Material |
| Histórico do produto na ANVISA (GQ) = **1** | **Some como cadastro**: vira consulta e histórico do medicamento |
| **Total: 20** | **3 telas** (Material, Classificação do material, lista de apoio) |

*Os números contam cadastros (telas ou listas de apoio) pela análise das tabelas; a contagem exata de telas deve ser conferida contra o menu do legado (Estoque: Cadastros, 28 telas).*

**O que não muda de lugar:** Comercial (preço, requisição, convênio, cotação) continua sendo operação, só passa a escolher o Material. Substância controlada, DCB e NCM continuam como apoio no Principal (já decidido). Fórmula, ficha técnica e etapas ficam na Produção.

## 6. Regras que o cadastro único precisa garantir (no banco, em toda gravação)

Falha do legado vira requisito corrigido, com o achado de origem:

1. **Um controle, um lugar.** Lote, validade, quarentena, destruição, ANVISA e Polícia Federal são definidos no Material e lidos pelos outros módulos (origem: CT-PRO-054, controles repetidos).
2. **O tipo define o que é obrigatório.** Medicamento exige registro ANVISA; insumo ativo exige DCB; substância controlada exige o apoio do Principal.
3. **Registro ANVISA vencido não pode ser aceito** em medicamento ativo e gera alerta antes do vencimento (origem: "registro vencido aceito", CT-PRO-041 a 045).
4. **O material não muda de tipo depois de ter lote**, nem de controle de lote ou validade sem justificativa e registro na trilha (a mudança de controle de um material com lote é decisão de qualidade).
5. **Sem exclusão física:** material se inativa, com motivo (regra permanente do projeto). Material em uso por lote, fórmula ou regra não pode ser removido nem trocado de tipo.
6. **Código e descrição únicos** na empresa; o ponto, o hífen e as letras do código não são descartados em silêncio (falha da versão nova, DV-EST-N-009).
7. **Histórico imutável** de toda alteração: quem, quando, valor antigo, valor novo e justificativa (gatilho do banco).
8. **Fornecedor aprovado por material:** a qualificação liga **Pessoa jurídica + Material**, não a nota fiscal (já decidido em `cadastros-repetidos.md`).

*Base normativa:* identificação e rastreabilidade do material e do lote (RDC 658/2022 e Guia 33/2020), amostras de retenção e referência (IN 139/2022) e identificação do medicamento (IUM). Os artigos conferidos estão em [`textos-oficiais-lidos.md`](textos-oficiais-lidos.md); a ficha com os artigos específicos do cadastro de material é o próximo passo.

## 7. Decisões (com a proposta padrão, para você corrigir onde discordar)

*Em 04/12/2026 o responsável respondeu "pode seguir": as decisões 3 a 10 foram seguidas **como padrão** para desenhar o banco. Qualquer uma pode ser corrigida; a migração foi aplicada em 04/12/2026, então um ajuste vira uma migração nova.*

| # | Decisão | Proposta padrão |
|---|---|---|
| 1 | Um só cadastro de material, com tipo e extensões | **Confirmado pelo responsável em 04/12/2026** |
| 2 | Onde mora | No **Principal**, como cadastro global; os módulos consomem |
| 3 | Nome da tela | **Material** (cobre matéria-prima, embalagem e produto acabado); o rótulo "produto" aparece no tipo "produto acabado" |
| 4 | Insumos de limpeza e consumo geral ("Insumos diversos") | Entram como **tipo "material de apoio"**, sem fórmula |
| 5 | Semielaborado que também é insumo de outro produto | **Um registro só**; o tipo "produto a granel ou intermediário" pode ser usado como insumo |
| 6 | Item de análise do CQ | Some; **água e ambiente continuam fora do material** (ponto de água e ambiente já são do Principal) |
| 7 | Registro ANVISA | Mora **uma vez** no medicamento, com alerta de vencimento; o histórico da ANVISA vira consulta da GQ |
| 8 | Custo e dados fiscais (NCM está no núcleo; CFOP, CST etc.) | Ficam com o **Estoque/Comercial** quando esses módulos forem construídos (segunda opção do estudo anterior) |
| 9 | Kits | **Fora**: já removido do iLabs (decisão anterior) |
| 10 | GTIN | No medicamento; a confirmar com a Rastreabilidade onde nasce hoje |

## 8. O que o banco impõe (migração 24)

Arquivo `banco/migracoes/20261204090000_material_cadastro_unico.sql` (**aplicada no Supabase em 04/12/2026**, com autorização do responsável; ver `banco/execucao/2026-12-04-migracao-24/resultado.md`) e `banco/testes/testes_material_cadastro_unico.mjs` (91 testes; total do banco: 1112, nenhum dos 1021 anteriores quebrou). Modelo em `banco/modelo-de-dados.md`.

| Decisão deste documento | Como ficou no banco |
|---|---|
| Material único, tipo e extensões | `materiais` ampliada; `materiais_insumo`, `materiais_medicamento` e `materiais_embalagem` (um para um); o tipo define qual extensão vale |
| Classificação em árvore | `classificacoes_material`, até 4 níveis, sem ciclo |
| Insumos diversos como "material de apoio" | Novo tipo `material_apoio` |
| Item de análise do CQ some | Não há tabela equivalente: o CQ vai apontar para `materiais` |
| Registro ANVISA uma vez, com alerta | No medicamento; registro vencido é recusado; `ilab.registros_a_vencer(dias)`; produto com notificação simplificada não precisa de registro |
| GTIN no medicamento | Com dígito verificador (GS1); aceita GTIN-8, 12, 13 e 14 |
| Um controle, um lugar | Um só conjunto de controles em `materiais` |
| Tipo e controles não mudam depois do uso | Recusado quando outro registro já aponta para o material (hoje só os vínculos de fornecedor e extensão apontam, e esses não contam) |
| Fornecedor aprovado por material | `materiais_fornecedores` (pessoa jurídica com o papel de fornecedor ou fabricante) |
| Código e descrição únicos | Entre os não excluídos; código com letras, ponto, hífen e sublinhado |
| Custo e dados fiscais depois | Fora desta migração (Estoque e Comercial) |

**O que ficou de fora de propósito:** peso e medidas, empilhamento e nível de segurança (dependem do Estoque); substância controlada e DCB como listas de apoio (por ora, a DCB é texto e a substância controlada é uma marca); classe terapêutica, forma e via como texto; lote (ainda não existe no banco do iLabs); a regra "um material usado por lote" só passa a valer de verdade quando o lote existir.

## 9. Próximos passos

1. Você corrige as decisões 3 a 10 onde discordar (a migração já foi aplicada: um ajuste vira uma migração nova).
2. ~~Autorizar a aplicação da migração 24 no Supabase~~ **Feito (04/12/2026):** autorizada e aplicada, conferida no banco real.
3. ~~Protótipo clicável da tela Material~~ **Feito (04/12/2026):** botão "Ver na prática" desta página, com 7 passos (classificação, núcleo e controles em abas, insumo, fornecedor, medicamento em abas, alerta de vencimento e o que muda depois do uso). Dados inventados; nada é gravado.
4. Atualizar o roteiro de telas e as fichas dos fluxos que citam Item, Produto e Insumo (recebimento, regras de análise, produto, fórmula e ordem).
5. Só depois, a ordem de construção dentro do passo 2 do estudo.
