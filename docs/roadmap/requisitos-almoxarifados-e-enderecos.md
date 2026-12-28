# Requisitos das telas Almoxarifados e Endereços do estoque (AR-AL-01)

> **Em uma frase:** o que o iLabs precisa fazer para que a empresa cadastre **onde o material fica guardado**: os almoxarifados e, dentro de cada um, os locais, ruas, colunas e andares, com as marcações que a norma exige para separar o que está em quarentena, refrigerado, controlado ou reprovado.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a fábrica tem o almoxarifado "Matéria-prima". Dentro dele há o local "Câmara fria" (refrigerado), com a rua R02, a coluna C03 e o andar A1. Quando a Rita recebe um lote de antibiótico, o sistema indica um endereço livre dentro de um local refrigerado; ela não pode guardá-lo num local comum nem num local de quarentena que já está cheio de outro material.
>
> **Por que importa:** a RDC 658/2022 pede que o material seja armazenado de forma identificada, segregada (quarentena separada do aprovado e do reprovado) e rastreável até o endereço. No legado eram **sete cadastros soltos**, e o endereçamento dizia "sucesso" e não gravava (DV-EST-016).

> **Rascunho de 28/12/2026, quarto documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md).** O que vem do código ou do banco está como **Existe** ou **Parcial**; o que é recomendação minha está como **Proposto** e **precisa da sua confirmação** (seção 13). Nada foi construído nem aplicado. Palavras que não conhece estão no [Glossário](glossario.md).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-AL-01 |
| Telas | Almoxarifados · Endereços do estoque (menu "Tabelas Compartilhadas") |
| Versão | 0.1 |
| Data | 28/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 28/12/2026 (D-AL-01 a 06). Migração 29 e telas feitas; aguardam aplicação no Supabase |
| Origem do pedido | Responsável, 28/12/2026: "Pode seguir" (próximo da Onda 1) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 28/12/2026 | Claude | Primeira versão |

## 1. Acrônimos e abreviações

No Word, esta seção é a tabela de siglas do modelo da equipe. Para termos de uso corrente, veja o [Glossário](glossario.md).

## 2. Visão geral

**Almoxarifado** é o grande depósito (Matéria-prima, Embalagem, Produto acabado, Quarentena). **Endereço** é cada lugar dentro dele, em até quatro níveis: **local** (por exemplo, uma câmara ou sala), **rua**, **coluna** e **andar**. As duas telas formam **uma estrutura só**: o almoxarifado é a raiz e os endereços são a árvore embaixo dele. São **dados mestres**: o Material, o Recebimento, a Movimentação e o Inventário só escolhem; não alteram.

### Escopo

**Dentro:** lista de almoxarifados com busca e filtros; árvore de endereços por almoxarifado; marcações do local (quarentena, refrigerado, controlado, umidade controlada, refugo); sigla do local; condição de armazenagem do local; inclusão, alteração com motivo, inativação e reativação com motivo, histórico, impressão e exportação; código completo do endereço montado pelo banco.

**Fora (outras telas ou decisões):** ligação grupo × almoxarifado e quem enxerga o quê (Estoque, Onda 2, D-AL-05); saldo e movimentação (Onda 2); a trava "só inativa se estiver vazio" e a segregação no recebimento (Onda 2, junto com o saldo); dimensões, peso máximo e empilhamento do endereço (depois do Inventário); SJB e nível de segurança (D12); o formato do número do lote (Onda 2, pergunta 14c-4); plantas, prédios e salas (Estrutura organizacional e Ambientes).

### Atores

| Ator | Quem é | O que faz nestas telas |
|---|---|---|
| Quem cadastra | Pessoa com `cadastros.almoxarifados` com permissão de incluir e alterar | Cria e altera |
| Quem consulta | Pessoa com permissão só de consulta | Lê, pesquisa, imprime |
| Administrador | Titular da empresa | Concede as permissões |
| Outros módulos | Estoque, CQ, Produção | Escolhem o endereço; não alteram |

### Antes e depois

| | Condição |
|---|---|
| **Antes (legado)** | Sete cadastros separados no Estoque (Almoxarifado, Local de armazenagem, Rua, Coluna, Andar, Tipo e Condição de armazenagem), cada um numa tela; o Item apontava para o Local e o Local apontava de volta para Item, Grupo e Subgrupo (círculo). Endereçamento dizia "sucesso" sem gravar (DV-EST-016). |
| **No iLabs hoje** | **Parcial:** existem a tabela de almoxarifados (código, nome, tipo, situação de três valores) e uma lista **plana** de endereços por almoxarifado (código e descrição). Sem telas, sem níveis, sem marcações. |
| **Depois (iLabs)** | Almoxarifado + árvore de endereços numa estrutura só, com marcações conferidas pelo banco; o Local **não depende do Item**; só inativa, com motivo; trilha imutável. |
| **Se falhar** | Nada é gravado e a pessoa vê o motivo em linguagem simples (o endereçamento do legado "dava sucesso" sem gravar: aqui é tudo ou nada). |

## 3. Resumo

O **almoxarifado** segue o cadastro genérico por metadados (lista, formulário, motivo, histórico). Os **endereços** seguem o mesmo cadastro em **árvore** da Estrutura organizacional e da Classificação do material. O trabalho de verdade está no banco: níveis em ordem, código completo, marcações herdadas e conferência de coerência com o tipo do almoxarifado.

Situação de hoje, requisito por requisito (16 requisitos funcionais): **5 já existem** (tabelas, situação de três valores, motivo, auditoria, permissão `cadastros.almoxarifados`), **2 existem em parte** (tipo do almoxarifado e a lista plana de endereços) e **9 são novos** (as telas, os níveis, a árvore, as marcações, a sigla, a condição do local, o código completo, a exportação, o aviso de uso).

## 4. Fluxo das telas

### Fluxo principal

1. A pessoa abre **Almoxarifados**, inclui "Matéria-prima" e escolhe o tipo (quarentena, aprovado, reprovado, produção, expedição ou geral).
2. Abre **Endereços do estoque**, escolhe o almoxarifado e inclui um **local** ("Câmara fria"), marcando "refrigerado" e a sigla "CF".
3. Dentro do local inclui a **rua** R02, a **coluna** C03 e o **andar** A1. O banco monta o código completo (`MP › CF › R02 › C03 › A1`).
4. **Alterar:** mostra o que mudou e pede o motivo (mínimo 5 caracteres); o banco registra o antes e o depois.
5. **Inativar:** informa o motivo; a tela mostra onde o registro é usado antes de confirmar.

### Fluxos alternativos e de exceção

| Situação | O que acontece |
|---|---|
| Rua dentro de uma coluna (ordem errada) | O banco recusa: "Um nível só fica dentro de um nível maior: local, rua, coluna e andar, nessa ordem." |
| Mesmo código dentro do mesmo pai | Recusado, dizendo qual é o existente. |
| Marcação "quarentena" num local de almoxarifado "aprovado" | Recusada (segregação, D-AL-02). |
| Inativar um local com endereços ativos dentro | Recusado: inative antes os de dentro (ou o banco inativa em cascata com o mesmo motivo, ver D-AL-01). |
| Mudar a marcação de um local que já tem saldo | Recusado quando houver saldo (a trava entra com o Estoque, D-AL-06). |
| Almoxarifado inativo | Seus endereços deixam de ser oferecidos; o histórico continua. |

## 5. Telas e campos

### Almoxarifados

| Campo | Obrigatório | Regra |
|---|---|---|
| Código | sim | Até 20 caracteres, único por empresa |
| Nome | sim | Até 120 caracteres |
| Tipo | sim | Quarentena, aprovado, reprovado, produção, expedição ou geral |
| Situação | sistema | Ativo, inativo, excluído |

### Endereços do estoque (árvore)

| Campo | Obrigatório | Regra |
|---|---|---|
| Almoxarifado | sim | Escolhido da lista (ativos); não muda depois |
| Nível | sim | Local, rua, coluna ou andar, nessa ordem |
| Está dentro de | conforme o nível | O local não tem pai; os demais ficam dentro do nível de cima |
| Código | sim | Até 20 caracteres, único dentro do mesmo pai |
| Descrição | não | Até 120 caracteres |
| Sigla | só no local | De 1 a 4 letras ou números, única no almoxarifado (entra no número do lote) |
| Marcações | só no local | Quarentena, refrigerado, controlado, umidade controlada, refugo (valem para tudo dentro dele) |
| Condição de armazenagem | só no local, opcional | Escolhida do cadastro de condições |
| Código completo | gerado | `almoxarifado › local › rua › coluna › andar`, só leitura |
| Situação | sistema | Ativo, inativo, excluído |

## 6. Requisitos funcionais

| Código | Requisito | Hoje |
|---|---|---|
| RF-AL-001 | Cadastro de almoxarifados por empresa, com RLS | Existe |
| RF-AL-002 | Tipo do almoxarifado de uma lista fixa | Existe |
| RF-AL-003 | Situação de três valores, motivo e auditoria | Existe |
| RF-AL-004 | Tela de lista, busca, filtro por tipo e formulário de almoxarifados | Novo |
| RF-AL-005 | Endereços em árvore de quatro níveis (local, rua, coluna, andar) | Parcial (hoje, lista plana) |
| RF-AL-006 | O banco confere a ordem dos níveis e a ausência de ciclo | Novo |
| RF-AL-007 | Código único dentro do mesmo pai | Parcial (hoje, único no almoxarifado) |
| RF-AL-008 | Código completo do endereço montado pelo banco | Novo |
| RF-AL-009 | Marcações do local (quarentena, refrigerado, controlado, umidade, refugo), herdadas | Novo |
| RF-AL-010 | Coerência da marcação com o tipo do almoxarifado | Novo |
| RF-AL-011 | Sigla do local, única no almoxarifado | Novo |
| RF-AL-012 | Condição de armazenagem opcional no local | Novo |
| RF-AL-013 | Tela de árvore de endereços, com filtro por almoxarifado | Novo |
| RF-AL-014 | Inativação e reativação com motivo e aviso de uso, sem exclusão física | Existe (genérico) |
| RF-AL-015 | Histórico, antes e depois, imutável | Existe (gatilho) |
| RF-AL-016 | Impressão e exportação com permissão, registradas | Existe (genérico); exportação nova |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-AL-001 | Código do almoxarifado único por empresa (sem diferenciar maiúsculas) |
| RN-AL-002 | O local não tem pai; a rua fica dentro de um local; a coluna dentro de uma rua; o andar dentro de uma coluna |
| RN-AL-003 | O endereço pertence a um só almoxarifado, e o filho herda o almoxarifado do pai (não muda) |
| RN-AL-004 | Código do endereço único dentro do mesmo pai |
| RN-AL-005 | Marcações e sigla só existem no nível **local**; quem está dentro herda |
| RN-AL-006 | Local marcado "quarentena" só em almoxarifado de tipo quarentena ou geral; "refugo", só em reprovado ou geral (segregação) |
| RN-AL-007 | Sigla única no almoxarifado, de 1 a 4 letras ou números, em maiúsculas |
| RN-AL-008 | Só a **folha ativa** (endereço sem nada dentro) recebe material (regra usada no Estoque) |
| RN-AL-009 | Não se inativa um nível que tem filho ativo; inativa-se de baixo para cima |
| RN-AL-010 | Inativar ou excluir exige motivo; nada se apaga fisicamente |
| RN-AL-011 | O local não depende do Material (o "o que pode ser guardado aqui" é uma ligação opcional, feita depois) |

## 8. Governança e segurança

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF-AL-001 | Toda regra acima é conferida **no banco**, em toda gravação; a tela só avisa |
| RNF-AL-002 | Isolamento por empresa (RLS) e permissão por função do catálogo |
| RNF-AL-003 | Gravação tudo ou nada: sem "sucesso" sem gravar (DV-EST-016) |
| RNF-AL-004 | Sem exclusão física; histórico não se apaga |
| RNF-AL-005 | Acessibilidade WCAG AA, com a árvore navegável por teclado |

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | Um nível só fica dentro de um nível maior: local, rua, coluna e andar, nessa ordem. |
| M-02 | Já existe um endereço com este código neste lugar: {código}. |
| M-03 | Marcações e sigla só se definem no local. |
| M-04 | O local marcado como quarentena só pode ficar num almoxarifado de quarentena ou geral. |
| M-05 | A sigla já é usada pelo local {nome} deste almoxarifado. |
| M-06 | Inative primeiro os endereços de dentro deste nível. |
| M-07 | O almoxarifado está inativo. Reative-o antes de acrescentar endereços. |

## 10. Rastreabilidade e auditoria

Auditoria por gatilho (antes e depois, quem, quando, motivo), imutável. Impressão e exportação registradas (ação "X"). Quando houver saldo (Onda 2), cada movimentação guardará o **código completo do endereço do momento**, para que renomear depois não reescreva o passado.

## 11. Riscos operacionais (estresse)

| # | Cenário | O que o sistema faz |
|---|---|---|
| E1 | Duas pessoas cadastram o mesmo código no mesmo pai | O índice único recusa a segunda |
| E2 | Mover uma rua para outro local | Não se move: inativa e recadastra (RN-AL-003) |
| E3 | Marcar "refrigerado" num local depois de ter material comum | A trava entra com o saldo (Onda 2, D-AL-06); até lá, vale o histórico |
| E4 | Local de quarentena num almoxarifado de aprovado | Recusado (M-04) |
| E5 | Inativar o almoxarifado com endereços ativos | Permitido com motivo; os endereços deixam de ser oferecidos |
| E6 | Árvore profunda demais ou em ciclo | Recusada pela ordem fixa dos níveis |
| E7 | Pessoa de outra empresa lê a árvore | RLS: nada aparece |
| E8 | Gravação interrompida no meio | Tudo ou nada: nada fica pela metade |

## 12. Casos de teste

| Código | O que testar | Resultado esperado |
|---|---|---|
| CT-AL-001 | Incluir almoxarifado e escolher o tipo | Grava |
| CT-AL-002 | Código de almoxarifado repetido (outra caixa) | Recusa |
| CT-AL-003 | Incluir local, rua, coluna e andar em ordem | Grava; código completo montado |
| CT-AL-004 | Rua dentro de coluna | Recusa (M-01) |
| CT-AL-005 | Mesmo código no mesmo pai | Recusa (M-02) |
| CT-AL-006 | Mesmo código em pais diferentes | Grava |
| CT-AL-007 | Marcação ou sigla numa rua | Recusa (M-03) |
| CT-AL-008 | Local "quarentena" em almoxarifado "aprovado" | Recusa (M-04) |
| CT-AL-009 | Sigla repetida no almoxarifado | Recusa (M-05) |
| CT-AL-010 | Inativar nível com filho ativo | Recusa (M-06) |
| CT-AL-011 | Inativar de baixo para cima, com motivo | Grava e registra |
| CT-AL-012 | Endereço em almoxarifado inativo | Recusa (M-07) |
| CT-AL-013 | Alterar sem motivo / com motivo | Recusa / grava com antes e depois |
| CT-AL-014 | Quem só consulta tenta incluir | Recusa por permissão |
| CT-AL-015 | Empresa B tenta ler a árvore da A | Nada aparece |
| CT-AL-016 | Exportar e imprimir | Arquivo gerado e registro na auditoria |

## 13. Conclusão da análise

### Decisões e pendências

| Código | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **D-AL-01** | A estrutura é **almoxarifado + árvore de endereços de quatro níveis** (local, rua, coluna, andar), em duas telas ligadas? | **Sim.** Mantém a tabela de almoxarifados que já existe (e o Material já aponta para ela) e troca a lista plana de endereços pela árvore. Inativar de baixo para cima (RN-AL-009). | Uma tabela só, com o almoxarifado como raiz da árvore (uma tela só; mexe no que já existe). |
| **D-AL-02** | As marcações (quarentena, refrigerado, controlado, umidade controlada, refugo) ficam **no local**, valem para tudo dentro dele, e a quarentena e o refugo só entram em almoxarifado de tipo compatível? | **Sim.** É a segregação que a norma pede, conferida pelo banco. | Marcações livres, sem conferir o tipo do almoxarifado. |
| **D-AL-03** | O local tem uma **sigla** (1 a 4 caracteres, única no almoxarifado) para entrar no número do lote? | **Sim.** O formato do número do lote é decidido depois (Onda 2). | Sem sigla; o lote não carrega o local. |
| **D-AL-04** | O local pode apontar para uma **condição de armazenagem** (opcional)? | **Sim.** Permite, no recebimento, comparar a condição do material com a do local. | Sem ligação; só o texto do tipo. |
| **D-AL-05** | A ligação **grupo × almoxarifado** (quem enxerga qual almoxarifado) fica para o Estoque (Onda 2)? | **Sim.** Só tem efeito junto com a movimentação; fica registrada como pendência. | Fazer agora uma aba de grupos no almoxarifado. |
| **D-AL-06** | As travas que dependem de **saldo** ("só inativa se estiver vazio", "não muda a marcação com material dentro") entram junto com o saldo na Onda 2? | **Sim.** Hoje não existe saldo; a trava será escrita com ele, para não fingir uma conferência. | Bloquear tudo por enquanto (não deixa mudar nada que já tenha sido usado). |

Dependem de decisão externa a estas telas: **D12** (SJB e nível de segurança) e a pergunta 14c-4 (formato do número do lote).

### Pronto para virar HU?

Não ainda: faltam as respostas D-AL-01 a 06. Com elas, o trabalho cabe em duas fatias: (1) almoxarifados (tela genérica) e (2) árvore de endereços, com a migração dos níveis, marcações e código completo.

## 14. Pontos de atenção

### O que a norma espera destas telas

A RDC 658/2022 pede armazenamento identificado e **segregado**, com áreas de quarentena, aprovado e reprovado separadas e rastreabilidade até o endereço. Isso é **Proposto** como leitura de negócio; a confirmação do artigo exato fica com a Qualidade.

### Achados desta análise

- O banco hoje tem o almoxarifado e uma lista **plana** de endereços (código e descrição): sem níveis, sem marcações, sem sigla; as duas tabelas estão **vazias** no Supabase, então a mudança de estrutura não migra dados.
- O Material já aponta para o almoxarifado padrão (`almoxarifado_padrao_id`), por isso o almoxarifado continua sendo uma tabela própria (D-AL-01).
- A ligação grupo × almoxarifado foi adiada de propósito desde 06/11/2026 (migração 11) e segue adiada (D-AL-05).
- O defeito DV-EST-016 (endereçamento dava "sucesso" sem gravar) vira o requisito RNF-AL-003 (tudo ou nada).
