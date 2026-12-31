# Almoxarifado, locais de armazenagem e grupos de usuários numa tela só (AR-ALM-02)

> **Em uma frase:** juntar em **uma tela** o que no legado eram três (Almoxarifado, Local de armazenagem e Grupo usuário - Almoxarifado) e fazer o **grupo de usuários** decidir **quais almoxarifados a pessoa enxerga e movimenta**.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** o grupo "Qualidade" enxerga o almoxarifado de Quarentena e o Geral; o grupo "Produção" enxerga o Geral e o de Produção. A Ana, do grupo Produção, abre o estoque e só vê o Geral e o de Produção; mesmo que tente chamar a função por outro caminho, o banco recusa.
>
> **Por que importa:** hoje o acesso ao almoxarifado depende do **setor** do perfil, o que prende o estoque ao organograma. O legado já separava "quem pode fazer" (perfil) de "onde pode fazer" (grupo); a decisão de 06/11/2026 manteve essa divisão.

> **Versão 0.2 de 31/12/2026: decisões D-ALM-01 a 06 aprovadas pelo responsável ("aprovo").**

## Ficha do documento

| Campo | Valor |
|---|---|
| Código | AR-ALM-02 |
| Telas | Almoxarifados (substitui "Almoxarifados" e "Endereços do estoque") |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Situação | Decisões aprovadas em 31/12/2026 |
| Origem do pedido | Responsável, 31/12/2026: "Vamos manter o grupo de usuários enxergando os almoxarifados" |
| Fonte no legado | `TBL_GRUPO_USUARIO_ALMOXARIFADO` (D-EST-05), telas Almoxarifado e Local de armazenagem; CT-EST-014 |

## 1. Situação hoje

| Peça | Como está no iLabs |
|---|---|
| Almoxarifado | Tela "Almoxarifados" (migração 29). Campo opcional `local_id` (setor da estrutura organizacional). |
| Local de armazenagem | Tela "Endereços do estoque": árvore local, rua, coluna e andar (migração 29). |
| Grupo de usuários | Cadastro em Governança de Acesso (`grupos_usuarios`); a pessoa (profissional) pertence a **um** grupo (`grupo_id`). Hoje o grupo **não** libera nem restringe nada. |
| Quem enxerga o almoxarifado | Pelo **setor** do perfil: `ilab.setor_permitido(local_id)`, conferida em 8 migrações do Estoque (movimentação, separação, devolução, reanálise, inventário, remessa, pesagem). |

## 2. O que muda

1. **Uma tela, três abas.** Dados do almoxarifado · Locais de armazenagem (a árvore atual) · Grupos que enxergam (nova).
2. **Ligação grupo × almoxarifado** (tabela nova). O grupo passa a ser o **escopo**: a função de acesso diz *o que* a pessoa faz; o grupo diz *onde*.
3. **O banco confere em toda leitura e gravação.** A função `exigir_acesso_almoxarifado` e as consultas que hoje usam o setor passam a usar o grupo.

## 3. Regras propostas

| # | Regra | Origem |
|---|---|---|
| RN-ALM-01 | Almoxarifado **sem nenhum grupo ligado** é visível a **todos** os que têm a função de estoque (não trava a implantação). Com um ou mais grupos, **só** os desses grupos enxergam e movimentam. | Decisão 06/11/2026 (grupo = onde) |
| RN-ALM-02 | O grupo **nunca** libera função nem ação; só restringe o alcance. | Decisão 06/11/2026 |
| RN-ALM-03 | Perfil com abrangência "todos" (administrador) enxerga todos os almoxarifados, como já ocorre. | Perfil por setor (migração 41) |
| RN-ALM-04 | Pessoa **sem grupo** só enxerga almoxarifados **sem grupo ligado**. | Defeito do legado: pessoa sem grupo via tudo |
| RN-ALM-05 | Ligar ou desligar um grupo exige **motivo**, vai para a auditoria e **não** apaga histórico (desligar = inativar a ligação). | CLAUDE.md (sem exclusão física) |
| RN-ALM-06 | Desligar o último grupo de um almoxarifado que tem **saldo** é recusado com aviso (senão ele "reaparece" para todos sem querer). | Segurança: evitar abertura acidental |
| RN-ALM-07 | O grupo inativo não conta como acesso. | Cadastro sem exclusão |

## 4. Decisões para aprovar

| # | Decisão | Proposta |
|---|---|---|
| D-ALM-01 | O que acontece com o acesso **por setor** que já existe (`local_id`)? | **Substituir** pelo grupo: o campo `local_id` do almoxarifado deixa de decidir acesso (fica só como informação de onde o almoxarifado fica) e o perfil por setor continua valendo **para as demais telas**, não para o estoque. |
| D-ALM-02 | Pessoa pertence a um grupo só ou a vários? | **Vários** (ex.: o CQ também atende a produção). Hoje o cadastro tem um só; a migração criaria a ligação pessoa × grupo e manteria o campo atual como grupo principal. |
| D-ALM-03 | Almoxarifado sem grupo é visível a todos? | **Sim** (RN-ALM-01), para o cliente começar sem configurar tudo; a implantação liga os grupos. |
| D-ALM-04 | Dados que já existem (almoxarifados com `local_id`)? | Nenhum grupo é ligado automaticamente: ficam abertos até o cliente configurar (não há dados reais em uso). |
| D-ALM-05 | A tela única **mantém** as funções de acesso atuais (`estoque.almoxarifados`, `estoque.enderecos`)? | **Sim**; a aba "Grupos que enxergam" exige alterar almoxarifado; nenhuma função nova. |
| D-ALM-06 | Exportação? | A lista de almoxarifados e a de locais continuam exportáveis; a de ligações entra na mesma exportação (aba extra). |

## 5. Impacto técnico previsto (para dimensionar)

- **Banco:** tabela `almoxarifado_grupos` (almoxarifado, grupo, situação, versão, motivo; RLS por empresa; imutabilidade do histórico); função `ilab.ligar_grupo_almoxarifado` e `ilab.desligar_grupo_almoxarifado`; função de apoio `ilab_interno.almoxarifado_visivel(almoxarifado)`; troca de `setor_permitido(a.local_id)` por essa função nas 8 migrações de consulta (reescritas por `create or replace`, sem editar migração aplicada); se D-ALM-02 = vários, tabela `usuario_grupos`.
- **Testes de banco:** visibilidade por grupo em cada consulta do Estoque, pessoa sem grupo, grupo inativo, administrador, isolamento por empresa.
- **Front:** nova tela "Almoxarifados" com três abas (reaproveita os dois cadastros atuais); remove "Endereços do estoque" do menu.
- **Migração:** uma só, numerada **58**, aplicada só com a sua autorização.

## 6. O que não muda

Código único do almoxarifado, tipos, segregação de quarentena e refugo, inativar de baixo para cima, árvore de quatro níveis e todas as regras do Estoque que já passaram nos testes.

## 7. Ajustes feitos ao construir
- **RN-ALM-03 mudou (nenhum perfil escapa).** A proposta dizia que o perfil com abrangência "todos" enxerga todos os almoxarifados. Como **todo perfil nasce com abrangência "todos"**, isso anularia o grupo. Na construção, **ninguém escapa no estoque**: nem o administrador enxerga um almoxarifado com grupo se não pertencer a um deles. A abrangência do perfil continua valendo nas demais telas. Os **cadastros** (lista de almoxarifados e de locais) seguem visíveis a quem tem a função de cadastro.
- **Grupo inativo não conta.** Se todos os grupos ligados a um almoxarifado forem inativados, ele volta a ficar sem grupo ativo e, pela RN-ALM-01, **visível a todos**. A recusa de desligar o último grupo com saldo (RN-ALM-06) vale para o desligamento da ligação, não para a inativação do grupo em si.
- **Grupos adicionais da pessoa:** tabela `profissional_grupos` e funções `adicionar_grupo_profissional` e `retirar_grupo_profissional`. **A tela para adicionar grupos adicionais ainda não existe** (hoje só o banco); o grupo principal continua sendo escolhido no cadastro do Profissional.
- **Abas:** "Dados" e "Locais de armazenagem" reaproveitam as telas que já existiam; só a aba "Grupos que enxergam" é nova. O endereço antigo `cadastros/enderecos-estoque` continua valendo e abre a aba de locais.
- **Campo "Setor responsável" do almoxarifado** continua existindo, mas **não decide mais o acesso** (só informa onde o almoxarifado fica).
- **Mexeu em:** `exigir_acesso_almoxarifado`, `exigir_acesso_endereco`, `listar_saldos`, `historico_de_movimentos` e `listar_solicitacoes` (mesmas assinaturas). Um teste antigo da migração 48 (acesso por setor) foi trocado por um teste de acesso por grupo, porque a regra mudou (D-ALM-01).

