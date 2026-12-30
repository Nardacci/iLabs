# Requisitos de Bens: equipamentos, instrumentos, utensílios e utilidades (AR-BEM-01)

> **Em uma frase:** o que o iLabs precisa fazer para cadastrar **tudo o que a fábrica usa e precisa manter em ordem** (equipamentos, instrumentos de medição, utensílios e utilidades como ar e vapor), dizer em que **ambientes** cada um está e quais **manutenções** a categoria dele exige.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marta cadastra a balança analítica BAL-012 como **instrumento**, da categoria "Balanças" (que exige calibração e qualificação), fabricante "Marca Exemplo", fixa, ligada às salas "Pesagem" e "Sala de controle". Quando a Qualidade pergunta "o que existe na sala Pesagem?", a resposta sai de uma lista só.
>
> **Por que importa:** a norma exige equipamentos identificados, em local conhecido e com manutenção e calibração controladas. No legado, quatro cadastros quase iguais (cada um com a sua tela de lista, edição e relatório) guardavam a mesma coisa; a identificação (TAG) podia ficar em branco e repetida, e o vínculo com a sala era feito dentro da tela da sala. Aqui, um cadastro só, com regras conferidas no banco.

> **Versão 0.2 de 31/12/2026 (decisões D-BEM-01 a 09 aprovadas).** Terceira fatia (P3) da implementação do Principal. Fontes (só leitura do legado): `TBL_EQUIPAMENTO`, `TBL_INSTRUMENTO`, `TBL_UTENSILIO`, `TBL_UTILIDADE`, `TBL_CATEGORIA_EQUIPAMENTO`, `TBL_CATEGORIA_EQUIPAMENTO_TIPO_MANUTENCAO`, `TBL_EQUIPAMENTO_TIPO_MANUTENCAO`, as três ligações `*_AMBIENTE`; telas `equipamento_*`, `instrumento_*`, `utensilio_*`, `utilidade_*` e `categoria_equipamento_*`. Quadro do Principal: `quadro-principal.md`.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-BEM-01 |
| Telas | Bens (um cadastro, quatro atalhos de menu); Categorias de bens |
| Versão | 0.1 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovada em 31/12/2026; migração 44 escrita e testada, aguardando autorização para aplicar |
| Desvio da construção | A ligação bem×ambiente e as manutenções exigidas por categoria ganharam **telas próprias** ("Bens nos ambientes" e "Manutenções por categoria"), em vez de ficarem dentro do formulário do bem. Mesmas regras; só muda o lugar da tela. Os quatro atalhos (Equipamentos, Instrumentos, Utensílios, Utilidades) abrem a mesma tabela `bens` filtrada pelo tipo. |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia P3 do Principal) |

## 1. Escopo e limites
- **Entra:** cadastro de bens (4 tipos), categorias de bens com as manutenções exigidas, ligação do bem com ambientes, histórico e exportação. Usa as listas **Tipo de manutenção** (P1), a estrutura organizacional, os ambientes (P2) e as pessoas jurídicas (fabricante e fornecedor).
- **Não entra (outros módulos):** agenda de manutenção e calibração, ordens de serviço, qualificação e o uso do bem na produção ou no CQ. Esses módulos só **usam** o bem cadastrado aqui. As tabelas "cópia mínima" de equipamento que o legado tem no Estoque e na Produção deixam de existir: todos leem este cadastro.
- **O que o legado tem:** 11 tabelas (4 de bens, 1 de categoria, 2 de manutenção, 3 de ligação com ambiente e a lista de tipos de manutenção) e 15 páginas. **No iLabs:** 4 tabelas (`bens`, `categorias_bem`, `categorias_bem_manutencao`, `bem_ambientes`), mais a lista de tipos de manutenção que já existe, e 2 telas.

## 2. Requisitos funcionais
- **RF-BEM-001** Cadastrar bem com: tipo (equipamento, instrumento, utensílio ou utilidade), código (a antiga TAG), descrição, patrimônio, modelo, número de série, categoria, fabricante, fornecedor, localização na estrutura organizacional, datas de fabricação, início e fim de operação.
- **RF-BEM-002** O código é obrigatório e único por empresa (sem diferença de maiúsculas e espaços) e **não muda** depois de criado; o tipo também não muda. *Corrige o legado: TAG opcional e repetível.*
- **RF-BEM-003** Fabricante: escolhe-se uma pessoa jurídica ativa com o papel de fabricante **ou** informa-se o nome de um fabricante que não está cadastrado ("outro fabricante"); nunca os dois ao mesmo tempo. Fornecedor: pessoa jurídica ativa com o papel de fornecedor. Os dois são opcionais.
- **RF-BEM-004** Equipamento e instrumento informam se são **móveis ou fixos** (obrigatório); utensílio e utilidade não têm esse campo, e o banco recusa se vier preenchido.
- **RF-BEM-005** Só o equipamento tem **capacidade de produção** (opcional); o banco recusa nos outros tipos.
- **RF-BEM-006** Datas: nenhuma data pode estar no futuro; a fabricação não pode ser depois do início de operação; o início não pode ser depois do fim.
- **RF-BEM-007** Categoria: nome, tipo de bem a que se aplica e as **manutenções exigidas** (valores da lista Tipo de manutenção: preventiva, corretiva, calibração, qualificação…). O bem só aceita categoria ativa **do mesmo tipo**. O bem **herda** as manutenções da categoria; não se marcam manutenções bem a bem.
- **RF-BEM-008** Localização: nó ativo da estrutura organizacional da mesma empresa (opcional, D-BEM-08).
- **RF-BEM-009** Ligação com ambientes: um bem pode estar em **vários** ambientes. Liga-se e desliga-se pelo próprio bem, com motivo; a ligação desfeita fica no histórico (nunca se apaga). Só se liga a ambiente **ativo** e o mesmo par não pode estar ligado duas vezes.
- **RF-BEM-010** Bem e categoria nunca se excluem: inativam-se e reativam-se, com motivo.
- **RF-BEM-011** Inativar um **ambiente** passa a ser recusado também enquanto houver bem **ativo** ligado a ele (estende RF-AMB-010).
- **RF-BEM-012** Alterar exige motivo e a versão que a pessoa viu (como nos demais cadastros).
- **RF-BEM-013** A tela de bens lista com busca por código, descrição, patrimônio e série; filtros de tipo, situação, categoria e ambiente; mostra histórico e exporta CSV (registrada na auditoria). A exportação traz uma coluna "ambientes" e destaca os bens **sem ambiente**.
- **RF-BEM-014** Funções de acesso `cadastros.bens` e `cadastros.categorias_bem` (Administrador: tudo, menos excluir).

## 3. Regras de negócio (todas conferidas no banco)
- **RN-BEM-001** Toda gravação confere permissão, empresa, versão, motivo (na alteração), as listas, as pessoas jurídicas e as datas.
- **RN-BEM-002** Cada alteração, ligação e desligamento ficam na trilha de auditoria, por gatilho; a trilha não se apaga.
- **RN-BEM-003** Bem inativo não recebe ligação nova; ambiente inativo não recebe bem novo; categoria inativa não é escolhida em bem novo (o bem que já a tinha continua válido).
- **RN-BEM-004** O que o legado guardava e **não** vem: endereço de rede e porta do equipamento (integração direta ainda não existe no iLabs; entra com o módulo que a usar), valor em reais (é do financeiro, não da qualidade) e a marca "categoria fixa" (D-BEM-05).

## 4. Decisões para o responsável
| # | Pergunta | Proposta |
|---|---|---|
| D-BEM-01 | Um cadastro só para os 4 tipos? | **Sim**: tabela única com o tipo. No menu ficam **quatro atalhos** (Equipamentos, Instrumentos, Utensílios, Utilidades) que abrem a mesma tela já filtrada, para ninguém estranhar |
| D-BEM-02 | Código (TAG) obrigatório, único e imutável; tipo imutável? | **Sim** |
| D-BEM-03 | Fabricante: pessoa jurídica **ou** nome livre, nunca os dois? | **Sim**; fornecedor só pessoa jurídica |
| D-BEM-04 | Móvel/fixo obrigatório só em equipamento e instrumento; capacidade de produção só no equipamento e opcional? | **Sim** (no legado era obrigatória para todo equipamento, mesmo os que não produzem) |
| D-BEM-05 | Deixar de fora IP e porta, valor e a marca "categoria fixa"? | **Sim**, pelos motivos da RN-BEM-004 |
| D-BEM-06 | Manutenções só na categoria (o bem herda), categoria valendo para os 4 tipos? | **Sim**: assim instrumentos (calibração) e utilidades (qualificação) também têm manutenção exigida; o legado só tinha categoria para equipamento |
| D-BEM-07 | Ligação com ambiente: vários por bem, pelo bem, com histórico; ambiente só inativa sem bem ativo? | **Sim** |
| D-BEM-08 | Bem pode ficar sem ambiente e sem localização? | **Sim** (a ligação pode vir depois), mas a exportação destaca os que ficaram sem ambiente |
| D-BEM-09 | Datas não podem estar no futuro? | **Sim** (como o legado) |

## 5. Mensagens ao usuário (o banco devolve, a tela mostra)
- M-01 "Já existe um bem com este código." · M-02 "O código e o tipo do bem não mudam depois de criados." · M-03 "Informe o fabricante cadastrado ou o nome de outro fabricante, não os dois." · M-04 "O fabricante escolhido não existe, não tem esse papel ou está inativo." · M-05 "O fornecedor escolhido não existe, não tem esse papel ou está inativo."
- M-06 "Informe se o bem é móvel ou fixo." · M-07 "Este campo não se aplica a este tipo de bem." · M-08 "A data não pode estar no futuro." · M-09 "A fabricação não pode ser depois do início de operação; o início não pode ser depois do fim."
- M-10 "A categoria escolhida não existe, está inativa ou é de outro tipo de bem." · M-11 "A localização escolhida não existe ou está inativa."
- M-12 "O bem já está ligado a este ambiente." · M-13 "O ambiente deve existir e estar ativo." · M-14 "Não é possível inativar: há bens ativos ligados a este ambiente." · M-15 "Já existe uma categoria com este nome." · M-16 "A manutenção escolhida não existe, não é desta lista ou está inativa."

## 6. Casos de teste previstos (CT-BEM-001 a 045)
Inclusão dos quatro tipos; código repetido (caixa e espaços), código e tipo imutáveis; fabricante cadastrado, nome livre, os dois juntos, papel errado, inativo, de outra empresa; fornecedor idem; móvel/fixo obrigatório em equipamento e instrumento e recusado em utensílio e utilidade; capacidade só no equipamento; datas no futuro, fabricação depois do início, início depois do fim; categoria de outro tipo, inativa, de outra empresa; manutenção da categoria (lista errada, inativa, repetida); herança das manutenções; ligar a vários ambientes, ligar duas vezes, ambiente inativo, desligar com e sem motivo, histórico da ligação; inativar ambiente com bem ativo ligado e sem; inativar e reativar bem e categoria; ninguém exclui (nem o dono do banco); quem só consulta não grava; empresa B não vê nem altera; filtros, exportação e destaque de bem sem ambiente.

## 7. Efeito na meta de tabelas
11 tabelas do legado → 4 (a lista de tipos de manutenção já está na estrutura única da P1). Páginas: 15 → 2 telas. Corrige 5 falhas do legado: TAG opcional e repetível, quatro cadastros duplicados, vínculo com ambiente escondido na tela da sala, equipamento sem categoria possível para instrumentos e utilidades, e capacidade obrigatória para equipamento que não produz.
