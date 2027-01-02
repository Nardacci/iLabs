# Cadastros do Estoque no menu (02/01/2027)

Pedido do responsável: começar o menu do módulo Estoque pelos **cadastros**. Base: a imagem do menu "Cadastros" do legado (30 entradas). O iLabs é enxuto: várias entradas do legado viram **uma** tela ou uma aba.

## O que entrou no menu (grupo "Cadastros do Estoque")

| # | Tela no iLabs | Substitui no legado |
|---|---|---|
| 1 | Almoxarifados (aba Locais) | Almoxarifado, Estoque andar, Estoque coluna, Estoque rua, Local de armazenagem |
| 2 | Produto | Item, NCM, Substância controlada |
| 3 | Classificação do material | Classe do item, Classificação do item, Grupo do item, Subgrupo do item |
| 4 | Condições de armazenagem | Condição de armazenagem |
| 5 | Unidades de medida | Unidade de medida |
| 6 | Conversão de unidades | Conversão de unidade, Conversão fornecedor |
| 7 | Motivos de movimentação | Motivo da movimentação |
| 8 | Centros de custo | Centro de custo |

As telas continuam nos grupos de origem (Principal, Tabelas Compartilhadas); o menu do Estoque só traz atalhos. Os atalhos não se repetem na pesquisa (Ctrl + K).

## O que do menu antigo não entrou (a decidir)

| Legado | Situação no iLabs |
|---|---|
| Grupo usuário – almoxarifado | Acesso por almoxarifado: a confirmar se é necessário (hoje: Grupos de usuários, no Principal) |
| Parâmetros do estoque | Configuração da Plataforma (parâmetros por empresa) |
| Conta corrente, Conta financeira | Financeiro, fora do Estoque (Plano de contas, no Principal) |
| Natureza da operação, NCM (tabela), dados fiscais | Fiscal: só quando o módulo que usa for construído (`cadastros-globais.md`, item 6) |
| Tipo de movimentação, Tipo de referência | A confirmar: hoje a movimentação usa o motivo; ver `requisitos-saldo-e-movimentacao.md` |
| Nível de segurança, SJB | Ninguém soube explicar no legado (`cadastros-globais.md`, item 4); ficam sem tela |

## Como foi feito

`CADASTROS_DO_ESTOQUE`, em `app/src/app/compartilhado/menu.ts`, lista os caminhos na ordem do menu. Para tirar ou acrescentar um cadastro, basta mexer nessa lista.
