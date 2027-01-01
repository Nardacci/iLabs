# Análise do cadastro de Produto (Produção) e de Item (Estoque) do legado contra o que o iLabs tem (AR-PRD-01)

**Rascunho de 01/01/2027, para validação do responsável.** Pedido do responsável: o cadastro que temos está "muito aquém do planejado"; comparar com as telas do legado. Diretrizes novas (01/01/2027): **teremos um único cadastro, o de Produto**, e **nele ficam também a estrutura do produto, as fórmulas e o que mais o produto precisar** (abas do mesmo cadastro, e não telas soltas).

## 1. Resposta curta

**Sim, o cadastro está aquém do legado, e a causa é clara.** O desenho de dezembro (cadastro único de material, `cadastro-unico-de-material.md`) foi feito **só com nomes de tabela e contagem de colunas**; o próprio documento diz "não abri as telas uma a uma". Agora conferi as duas telas do legado (as colunas reais, as regras de tela e as mensagens) contra a tela, as tabelas e a função de gravação que temos. Resultado:

| Cadastro do legado | Situação do que o iLabs tem hoje |
|---|---|
| **Produto (Produção)** | 35 pontos: **12** já temos, **10** em parte, **10** faltam, **3** somem ou são consulta |
| **Item (Estoque)** | 39 pontos: **17** já temos, **7** em parte, **14** faltam, **1** somem ou são consulta |
| **Juntos** | 74 pontos: **29** temos, **17** em parte, **24** faltam, **4** somem ou são consulta |

O que pesa mais, em ordem de risco para a ANVISA e as BPF:

1. **O medicamento está raso.** Forma, via, classe, restrição, destinação e conservação são **texto livre**: o legado usa lista, e texto livre permite "comprimido", "Comprimido" e "comp." como três formas. Faltam a **data do registro**, a **faixa etária** (adulto e pediátrico, com idade mínima), a **validade em dias, meses e anos**, o **acondicionamento e a embalagem de apresentação** do produto acabado, a **conservação em vários itens** e os dois textos do IUM (cuidados e conteúdo).
2. **A fórmula não tem a concentração do ativo.** Temos quantidade e perda, com versão e assinatura (melhor que o legado), mas a RDC 658/2022 pede a **concentração** na fórmula mestra, e o legado guardava concentração, unidade e percentual. Também falta o **revestimento**.
3. **O Item perdeu os dados físicos e de armazenagem:** peso, altura, largura, profundidade, empilhamento, dias de reposição e os almoxarifados em que o produto pode ser movimentado. Sem eles o endereçamento não sabe se o produto cabe.
4. **Regras do Item sem equivalente:** grau de pureza quando há teor; pesagem também na **entrada**; tipo de substância da Portaria 344; "comercializado".
5. **Onde já estamos melhores que o legado** (para não perder de vista): um só conjunto de controles (o legado repetia em 3 telas), registro vencido recusado com alerta, GTIN com dígito verificador, fórmula com versão aprovada por assinatura, histórico imutável, e **nenhum vínculo manual entre Produto e Item**.

## 2. Como li as telas

- **Produto (Produção):** `2.producao/app/LaboSys_UI/administrativas/produto_ed.aspx` (982 linhas), `produto_ed.aspx.cs` (2.679) e `TBL_PRODUTO.sql`, `TBL_ITENS_FORMULA.sql`, `TBL_CUIDADOS_CONSERVACAO_PRODUTO.sql` e as listas de apoio.
- **Item (Estoque):** `3.estoque/app/LaboSys_UI/administracao/tabelas_apoio/item_ed.aspx` (802), `item_ed.aspx.cs` (1.126) e `TBL_ITEM.sql` (74 colunas).
- **O que temos:** `banco/migracoes/20261204090000_material_cadastro_unico.sql`, as colunas acrescentadas depois, `salvar_material` e `app/src/app/cadastros/material/formulario-material.ts`.
- As imagens que o responsável enviou batem com o que li no código.

## 3. Produto (Produção), ponto a ponto

*Estado: **Tem** = já está; **Parcial** = existe mas incompleto; **Falta** = não existe; **Fora** = some ou vira consulta (não é campo).*

| # | O que o legado pede | Hoje no iLabs | O que temos | O que fazer |
|---|---|---|---|---|
| 1 | Data do cadastro (automática) | **Tem** | `criado_em` |  |
| 2 | Ativo (sim/não) | **Tem** | `situacao` | Inativa com motivo; nunca apaga |
| 3 | Código (automático) | **Tem** | `codigo` | O nosso é digitado; ver D-PRD-08 |
| 4 | Código origem (de qual produto foi duplicado) e botão Duplicar | **Falta** | — | Duplicar copia os dados e grava o produto de origem (rastro) |
| 5 | Código interno | **Tem** | `codigo` |  |
| 6 | Descrição | **Tem** | `descricao` |  |
| 7 | Complemento da descrição | **Falta** | — | Campo novo no núcleo |
| 8 | Nº do registro no MS (máscara de 13 dígitos; vazio pede confirmação) | **Parcial** | `registro_anvisa` (texto de 5 a 30) | Validar o formato do número; continua exigido (ou notificação simplificada) |
| 9 | Notificação simplificada | **Tem** | `notificacao_simplificada` |  |
| 10 | Data do registro (não futura, não anterior a 1980) | **Falta** | — | Campo novo no medicamento, com as duas regras no banco |
| 11 | Validade do registro | **Tem** | `registro_validade` | Regra nossa é mais forte: registro vencido é recusado e há alerta |
| 12 | Tempo de validade do produto em dias, meses e anos (pelo menos um) | **Parcial** | só `validade_produto_meses` | Prazo com número e unidade (dias, meses, anos) |
| 13 | Classe terapêutica/categoria (lista, obrigatória) | **Parcial** | texto livre | Vira lista de apoio |
| 14 | Forma física (lista, obrigatória) | **Parcial** | texto livre | Vira lista de apoio |
| 15 | Via de administração (lista, obrigatória) | **Parcial** | texto livre | Vira lista de apoio |
| 16 | Restrição de uso por faixa etária (adulto, pediátrico, idade mínima em anos e meses; pelo menos um) | **Falta** | — | Campos novos no medicamento; o IUM usa |
| 17 | Categoria do produto (obrigatória) | **Tem** | `classificacao_id` (árvore única) | Já coberta pela classificação |
| 18 | Dados de estoque: vínculo com o Item (código e descrição do estoque) | **Fora** | — | Some: com um só cadastro não há o que vincular (ganho do cadastro único) |
| 19 | Destinação (institucional, industrial/profissional, comercial, restrito a hospitais; pelo menos uma) | **Parcial** | texto livre | Escolha múltipla de lista |
| 20 | Restrição de uso/venda (lista, obrigatória) | **Parcial** | texto livre | Vira lista de apoio |
| 21 | Acondicionamento / embalagem primária (obrigatório) | **Falta** | só existe na extensão de embalagem | Vale também para o produto acabado |
| 22 | Embalagem de apresentação (obrigatória) | **Falta** | só existe na extensão de embalagem | Vale também para o produto acabado |
| 23 | Cuidados de conservação (vários, sem repetir, obrigatório) | **Parcial** | um texto só | Escolha múltipla de lista |
| 24 | IUM: composição | **Tem** | `composicao` (texto) |  |
| 25 | IUM: cuidados de conservação (texto de impressão) | **Falta** | — | Campo novo |
| 26 | IUM: quantitativo/conteúdo da embalagem | **Falta** | — | Campo novo |
| 27 | Fórmula padrão: tipo (ativa/excipiente), insumo, DCB, concentração e unidade, percentual | **Parcial** | composição versionada (quantidade e perda) | Falta a concentração do ativo e o percentual; tipo e DCB vêm do insumo |
| 28 | Soma dos percentuais entre 98% e 102% (pede confirmação) | **Parcial** | rendimento mínimo e máximo | A conferir se o rendimento substitui; ver 5.2 |
| 29 | Justificativa ao alterar item da fórmula | **Tem** | nova versão com motivo e assinatura | Nossa regra é mais forte |
| 30 | Revestimento (insumo, quantidade, unidade, percentual, justificativa) | **Falta** | — | Cada item da composição ganha a parte: núcleo ou revestimento |
| 31 | Correlações (código do produto em outros sistemas) | **Falta** | — | Códigos externos (ver Item) |
| 32 | Justificativa na edição do produto | **Tem** | motivo obrigatório |  |
| 33 | Ficha técnica (procedimento da Produção) | **Fora** | — | Não analisada aqui: pertence ao fluxo Produto, fórmula e ordem (14b) |
| 34 | Avisos ao cadastrar (criar lote padrão, OPE e o item de estoque) | **Fora** | — | Some o aviso do item; o resto vira pendência do produto (produto sem composição vigente) |
| 35 | GTIN (o legado não tem) | **Tem** | `gtin` com dígito verificador | Melhoria nossa |

## 4. Item (Estoque), ponto a ponto

| # | O que o legado pede | Hoje no iLabs | O que temos | O que fazer |
|---|---|---|---|---|
| 1 | Código (até 10) | **Tem** | `codigo` (até 30) |  |
| 2 | Descrição | **Tem** | `descricao` |  |
| 3 | Código externo | **Falta** | — | Códigos externos (pequena lista; serve também às correlações do Produto) |
| 4 | Código de barras interno (NEB) e GTIN | **Parcial** | GTIN só no medicamento | GTIN e código de barras interno no núcleo, para qualquer produto |
| 5 | Ativo (sim/não) e data do cadastro | **Tem** | `situacao`, `criado_em` |  |
| 6 | Tipo do item | **Tem** | `tipo` (7 tipos) | Conferir a correspondência com a lista do legado |
| 7 | Cliente (dono do item) | **Falta** | — | D-PRD-05: só se o cliente guardar ou fabricar para terceiros |
| 8 | Grupo, subgrupo, classe e classificação do item | **Tem** | árvore única | Quatro telas viraram uma |
| 9 | NCM | **Parcial** | texto de 8 dígitos | Conferir contra a tabela oficial de NCM |
| 10 | Custo inicial (obrigatório), último, médio, FR170 e FR180 | **Falta** | — | D-PRD-04: o custo médio é calculado pelo Estoque, não digitado |
| 11 | Conta contábil, conta financeira e conta corrente | **Falta** | — | O plano de contas já existe no Principal; falta ligar |
| 12 | Nível de segurança | **Falta** | — | Lista de apoio (a confirmar o uso no Estoque) |
| 13 | Condição de armazenagem | **Tem** | `condicao_armazenagem_id` |  |
| 14 | SJB | **Falta** | — | Não consegui identificar o significado no código lido: perguntar |
| 15 | Ativo imobilizado | **Falta** | — | Já existe o cadastro de Bens; decidir se o imobilizado é bem e não produto |
| 16 | Almoxarifado de identificação | **Tem** | `almoxarifado_padrao_id` |  |
| 17 | Unidade de medida (obrigatória) | **Tem** | `unidade_id` |  |
| 18 | Estoque mínimo e máximo (obrigatórios) | **Tem** | `estoque_minimo`, `estoque_maximo` | Nossa regra: mínimo não passa do máximo |
| 19 | Peso, altura, largura, profundidade e empilhamento máximo (obrigatórios) | **Falta** | — | Campos de armazenagem; alimentam o endereçamento |
| 20 | Nº de dias de reposição | **Falta** | — | Campo de armazenagem |
| 21 | Refrigerado | **Tem** | `refrigerado` |  |
| 22 | Movimenta fracionado | **Falta** | — | Está comentado na tela do legado: não trazer |
| 23 | Controles de lote, validade, destruição, umidade, retenção, referência e estabilidade | **Tem** | colunas de controle | Nosso conjunto é único (o legado repetia em 3 telas) |
| 24 | Controles da Polícia Federal, Exército e ANVISA | **Tem** | colunas de controle |  |
| 25 | Quarentena e tipo de análise (físico-química e/ou microbiológica) | **Parcial** | `exige_analise` | O tipo vem das regras do CQ; conferir se recusa quarentena sem regra |
| 26 | Item produzido | **Tem** | pelo tipo do produto |  |
| 27 | Exigir fabricante e exigir fornecedor | **Tem** | colunas de controle |  |
| 28 | Obrigar pesagem na entrada | **Parcial** | só `exige_pesagem` (saída) | Campo novo |
| 29 | Obrigar pesagem na saída | **Tem** | `exige_pesagem` |  |
| 30 | Controle de teor e grau de pureza esperado (obrigatório com teor) | **Parcial** | `exige_teor` sem o grau | Campo novo, exigido quando há teor |
| 31 | Controle Portaria 344 e tipo de substância | **Parcial** | `substancia_controlada` (marca) | Lista de substâncias da Portaria 344 no Principal |
| 32 | Comercializado (permite venda) | **Falta** | — | Campo novo |
| 33 | Último inventário (data, tipo, saldo e apuração; só leitura) | **Fora** | — | Não é cadastro: mostrar na ficha a partir do inventário que já existe |
| 34 | Almoxarifados de movimentação (pelo menos um) | **Falta** | só o padrão | Lista de almoxarifados permitidos para o produto |
| 35 | Justificativa | **Tem** | motivo obrigatório |  |
| 36 | Classificação de reanálise | **Falta** | — | A confirmar com o fluxo de reanálise |
| 37 | Item de referência e referências (PA, MC) | **Falta** | — | A confirmar (pode ser o padrão de referência) |
| 38 | Não inativar com saldo ou em kit | **Parcial** | inativa com motivo | Conferir se o banco recusa inativar com saldo; kits foram retirados |
| 39 | Apresentação do fornecedor (código do item no fornecedor) | **Tem** | `materiais_fornecedores` |  |

## 5. O que a comparação mostra

### 5.1 O cadastro único está certo, mas a extensão "medicamento" foi desenhada curta
O Produto da Produção tem **41 colunas** e nós trouxemos **11** para o medicamento. Dos 35 pontos do Produto, só 12 estão completos. A lacuna não é de arquitetura (o desenho de um cadastro com extensões continua correto); é de **conteúdo**.

### 5.2 Texto livre onde o legado tem lista (e onde a norma pede padrão)
Oito campos do medicamento são texto livre (classe, forma, via, restrição de uso, destinação, conservação e os de acondicionamento). Na dezembro isso foi deixado "até existirem as listas de apoio no Principal". **Elas já existem** (`listas` e `lista_valores`, migração de 11/01/2027, e a tela Listas). Falta usar.

### 5.3 A fórmula ficou sem a concentração
A composição (migração de 24/01/2027) acertou no controle (versão, assinatura, histórico), mas guarda só quantidade e perda por item. O legado guardava **concentração** (valor e unidade) e **percentual** do ativo e do excipiente, e avisava quando a soma fugia de 98% a 102%. **A confirmar:** se o nosso rendimento mínimo e máximo dispensa essa soma, ou se a soma dos percentuais continua sendo uma conferência à parte. Proponho manter as duas.

### 5.3b A estrutura e as fórmulas entram no cadastro do Produto
Hoje a composição tem **tela própria** (`cadastros/composicoes`), por um desvio que registrei ao construir (AR-MAT-02, seção 12). Com a diretriz de um cadastro só, esse desvio deixa de valer: o Produto passa a ter as abas **Geral, Controles, Armazenagem, Fornecedores, Dados do tipo** (as que já existem) e **Estrutura e fórmula**, onde ficam a composição versionada, a concentração dos ativos, o revestimento e o rendimento. O banco não muda por causa disso: só a tela passa a abrir a composição de dentro do produto, com o mesmo controle de versão, assinatura e histórico. O "etc." (ficha técnica, etapas e ordem de produção) **não entra nesta análise**: pertence ao fluxo 14b e, quando for construído, entra como mais abas do mesmo cadastro.

### 5.4 Campos que não trago, com o motivo
- **Vínculo Produto e Item:** some com o cadastro único.
- **Último inventário:** é consulta, não campo.
- **Movimenta fracionado:** está comentado na tela do legado.
- **Custos FR170 e FR180:** parecem de um fechamento específico do legado; a decidir (D-PRD-04).

### 5.5 O que não conferi
Não vi os **dados** cadastrados (o banco do legado é do DBA), não li a **ficha técnica** da Produção (pertence ao fluxo 14b), não entendi o significado de **SJB** nem dos campos de **referência**, e não confirmei a lista de **tipos de item** do legado contra os nossos 7 tipos. Nada foi visto rodando.

## 6. Decisões (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Padrão proposto |
|---|---|---|
| D-PRD-01 | Nome da tela e do menu | **Produto** (a tabela no banco continua `materiais`, como já decidido na composição). Tipos: insumo ativo, excipiente, embalagem, material de apoio, intermediário e **produto acabado** |
| D-PRD-02 | Forma, via, classe, restrição de uso/venda, destinação, conservação, acondicionamento e embalagem de apresentação | **Listas de apoio** no Principal, com os termos padronizados da ANVISA como carga inicial (a conferir com a Qualidade); conservação e destinação aceitam **vários** valores |
| D-PRD-03 | Validade do produto | Um **prazo com número e unidade** (dias, meses ou anos), no lugar dos três campos do legado |
| D-PRD-04 | Custos | **Custo inicial** opcional no cadastro; último e médio **calculados** pelo Estoque; FR170 e FR180 ficam de fora até alguém explicar para que servem |
| D-PRD-05 | Cliente (dono do item) | **Não trazer agora**; entra por parâmetro se o cliente guardar ou fabricar para terceiros |
| D-PRD-06 | Concentração na fórmula | **Sim**: valor, unidade e percentual por item ativo, com aviso quando a soma sai de 98% a 102% (como no legado) |
| D-PRD-07 | Revestimento | Cada item da composição tem a **parte**: núcleo ou revestimento (no lugar de uma segunda lista) |
| D-PRD-08 | Códigos externos e correlações | **Uma só lista pequena** de códigos do produto em outros sistemas, que atende o "código externo" do Item e as "correlações" do Produto |
| D-PRD-09 | Duplicar produto | **Sim**, gravando o produto de origem; o duplicado nasce em rascunho e sem registro ANVISA |
| D-PRD-11 | Onde fica a estrutura do produto e as fórmulas | **Dentro do Produto, como aba** "Estrutura e fórmula" (a tela solta de composições deixa de existir como cadastro; a lista de composições vira consulta). Ficha técnica e etapas entram depois, como novas abas |
| D-PRD-10 | Dados físicos e armazenagem | Peso, medidas, empilhamento, dias de reposição e **almoxarifados permitidos** entram na aba Armazenagem; o endereçamento passa a conferir se o produto cabe |

## 7. Como construir (fatias pequenas, cada uma com migração, testes de banco e tela)

| Fatia | Conteúdo | Tamanho |
|---|---|---|
| **PRD-1** | Medicamento completo: data do registro, prazo de validade, faixa etária, embalagem do produto acabado, textos do IUM; listas de apoio no lugar do texto livre; conservação e destinação com vários valores | Média (1 migração, alterações no formulário) |
| **PRD-2** | Aba **Estrutura e fórmula** dentro do Produto: a composição que já existe passa a abrir de dentro do cadastro, com concentração, percentual, parte (núcleo ou revestimento) e aviso de 98% a 102% | Média |
| **PRD-3** | Item: dados físicos, armazenagem, almoxarifados permitidos, grau de pureza, pesagem na entrada, tipo de substância, comercializado, códigos externos e GTIN para todos | Média |
| **PRD-4** | Duplicar, rótulo "Produto" no menu, pendências do produto e revisão das mensagens | Pequena |

**Este documento não altera banco nem tela.** Cada fatia passa por migração nova, testes de `banco/testes/` e o seu "Autorizo aplicar", como sempre.

*Base normativa:* identificação e rastreabilidade do material (RDC 658/2022 e Guia 33/2020), fórmula mestra com concentração (RDC 658/2022), amostras de retenção e referência (IN 139/2022), identificação do medicamento (IUM). Os artigos exatos do cadastro ficam para a ficha da próxima etapa.
