# Diagnóstico das tabelas do legado: o que é global, o que é do módulo, e quanto dá para reduzir

**Rascunho de 31/12/2026, para validação do responsável.** Pedido: checar todos os módulos, separar cadastro global de cadastro do módulo e avaliar se dá para reduzir as ~500 tabelas e as telas. **A leitura é do legado (LabMedSys) e da versão nova dele**, não do que já foi construído no iLabs.

## 1. Como foi feito (e o que não foi)
- Script `ferramentas/inventario_tabelas.py` lê os `*.DB/Tables/*.sql` dos sete módulos do legado que têm tabelas e conta colunas, ligações (chaves estrangeiras) e nomes repetidos entre módulos. Resultado completo: [`inventario-tabelas.csv`](inventario-tabelas.csv) (555 linhas, separador ponto e vírgula).
- Para a versão nova, contei as entidades declaradas em cada `DbContext` da API (foto de 18/11/2026).
- **Não li os dados cadastrados** (o banco é do DBA) **nem abri as telas**. As pistas abaixo vêm só de nomes, tamanho e ligações. Servem para **priorizar**, não para decidir: cada tabela ainda precisa ser conferida na revisão por módulo (seção 5).

## 2. Quantas tabelas existem de verdade
| Módulo | Legado | Versão nova (entidades no `DbContext`) |
|---|---|---|
| Principal | 84 | 66 |
| Produção | 137 | 16 |
| Estoque | 165 | não dá para contar (usa consultas e DTOs, não uma entidade por tabela) |
| Controle da Qualidade | 36 | 11 |
| Garantia da Qualidade | 91 | 91 |
| Controle de Documentos | 15 | 21 |
| Comercial | 27 | sem `DbContext` na foto |
| **Total** | **555** | |

- O número do legado é **555** (o estudo de 18/11 falava em 650 porque contava mais arquivos; vale este, que vem do script).
- **Achado:** onde a versão nova já foi feita, ela **reproduz o legado tabela a tabela** (Garantia da Qualidade: 91 de 91). Ou seja, ela **não reduziu** nada; a redução é uma oportunidade que o iLabs ainda não tem em lugar nenhum.

## 3. Onde o legado repete e incha (pistas por nome e tamanho)
| Pista | Tabelas | O que significa |
|---|---|---|
| Mesmo conceito em 2 ou mais módulos | **60** (25 conceitos) | Ex.: unidade de medida, tipo de função, centro de custo, DCB, acondicionamento, equipamento, anexo (4 cópias), log de alteração (5 cópias), configuração (3), especificação (3). Cada conceito deveria existir **uma vez**. |
| Lista pequena (até 4 colunas e sem ligação) | **87** | Tabelas de “tipo de…”, “situação de…”. Candidatas a uma estrutura única de listas (seção 4). |
| Log, histórico ou auditoria próprios | **19** | O iLabs já tem **uma** trilha de auditoria por gatilho, que não se apaga. Essas viram a trilha única. |
| Temporárias | **2** | `TMP_FORNECEDORES` e `TMP_LOCAL` (Estoque): ficam de fora. |

Somando as pistas sem contar duas vezes, **até 151 das 555 tabelas (27%) são candidatas** a sair, juntar ou virar parte de uma estrutura comum. **É um teto, não uma previsão:** parte das “repetidas” precisa continuar existindo uma vez, e parte das listas pequenas precisa ficar. Por módulo (candidatas): Estoque 49, Principal 38, Produção 24, Garantia da Qualidade 14, Controle da Qualidade 11, Controle de Documentos 9, Comercial 6.

**O que a pista não mostra e a revisão precisa olhar:** tabelas grandes que talvez escondam várias coisas num só lugar (`TBL_ITEM` com 74 colunas, `SIS_USUARIO` com 73, `TBL_REMESSA` com 53, `TBL_SOLICITACAO_ANALISE` com 48), e famílias grandes de tabelas parecidas (Produção: insumo 9, registro 9, tipo 9, programação 8; Estoque: tipo 16, análise 10; Garantia da Qualidade: avaliação 7, ação 6).

## 4. O que “reduzir” pode querer dizer (três alavancas, com o cuidado de cada uma)
1. **Juntar repetidas (60 tabelas, 25 conceitos).** Maior ganho e menor risco: um cadastro global de cada. É o que `cadastros-repetidos.md` já propôs para 15 conceitos; faltam os outros 10.
2. **Estrutura única para listas pequenas (até 87 tabelas).** Em vez de uma tabela por lista, uma só (lista, código, nome, ativo, ordem), sempre com `empresa_id` e RLS. **Cuidado:** perde-se a ligação direta por tabela (a integridade passa a ser conferida pela lista) e listas que ganham colunas depois não cabem. Regra proposta: só entram listas **de verdade simples** e sem regra própria (nada com prazo, sinal de bloqueio ou comportamento).
3. **Trilha de auditoria única no lugar de logs por módulo (19 tabelas).** Já é decisão do iLabs; é só não recriar.

**Telas:** o número de telas segue o das tabelas. Reduzir tabelas de cadastro reduz telas de cadastro; a tela de listas pequenas pode ser **uma só, com seletor da lista**. Ainda não contei as telas do legado; é o passo seguinte (seção 5).

## 5. Como proponho fechar (um módulo de cada vez, na ordem que você indicou)
Para cada módulo, na ordem Principal, Estoque, Controle da Qualidade, Garantia da Qualidade, Controle de Documentos, Produção, Comercial, entrego **um quadro de decisão** com uma linha por tabela:
- **Classe:** global (Principal) · do módulo · plataforma (serviço comum) · juntar com outra · lista (estrutura única) · descartar.
- **Evidência:** colunas, ligações, nome repetido, tela que a usa (legado e versão nova).
- **Telas do módulo** e quais caem junto.
- **Já existe no iLabs?** (hoje o iLabs tem 93 tabelas no banco).

Para o **Principal** a leitura é a mais pesada (84 tabelas, onde nasce o que os outros usam). **Critério (já usado no estudo de 18/11):** global é o que dois ou mais módulos usam ou descreve algo do mundo real (pessoa, lugar, equipamento, material); do módulo é o que só tem sentido ali, ainda que outros consultem.

## 6. Decisões que preciso de você
1. **Critério global × módulo** acima: concorda?
2. **Listas pequenas:** aceita a estrutura única só para listas realmente simples (alavanca 2), ou prefere manter uma tabela por lista?
3. **Meta:** quer uma **meta numérica** de redução (por exemplo, abaixo de 400 tabelas) ou prefere ver o resultado do Principal antes de fixar?
4. **Ordem:** começo pelo **Principal** (quadro de decisão das 84 tabelas e das telas dele)?

## 7. Limites
Nomes e tamanhos não provam que duas tabelas são iguais (por isso o teto de 151 é só um teto). A versão nova do Estoque não declara uma entidade por tabela, então só o legado dá o número exato lá. Nada disto altera código ou banco do iLabs.
