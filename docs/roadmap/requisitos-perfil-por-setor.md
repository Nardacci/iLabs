# Requisitos de Perfil por setor (AR-PRF-01)

> **Em uma frase:** o que o iLabs precisa fazer para dizer **em quais setores da fábrica** cada perfil de acesso pode trabalhar, além de dizer **o que** ele pode fazer.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** o perfil "Analista de CQ - Planta 2" pode consultar e incluir análises, mas só do prédio "Planta 2" e do que está dentro dele. A Marta, que tem esse perfil, não vê nem lança nada do prédio "Planta 1". O perfil "Garantia da Qualidade" não tem restrição e vê todos os setores.
>
> **Por que importa:** a norma pede acesso restrito a quem precisa e segregação de funções. Hoje o iLabs diz o que cada perfil faz, mas não onde. No legado a lista de setores por perfil existia (`SIS_PERFIL_LOCAL`), mas era regravada do zero a cada edição (apagava todas as linhas e inseria de novo), sem histórico de quem liberou o quê, e o serviço que a lia não tinha nenhum uso visível no código. Aqui a regra mora no banco e cada mudança fica na trilha.

> **Versão 0.2 de 31/12/2026 (decisões D-PRF-01 a 08 aprovadas).** Quinta fatia (P5) do Principal. Fontes (só leitura do legado): `SIS_PERFIL_LOCAL`, `dalPerfil` (gravação e leitura), `dalUsuario.retornarLocaisPorUsuario`, `svcLocal.retornarLocalPorUsuario`. Decisão anterior (31/12/2026): levar a lista de setores por perfil (P5), tratada como dado **sensível**, com a regra no banco.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-PRF-01 |
| Telas | Perfis (ganha a seção "Setores do perfil") |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovada em 31/12/2026; migração 46 escrita e testada, aguardando autorização para aplicar |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia P5 do Principal) |

## 1. Escopo e limites
- **Entra:** a abrangência do perfil (todos os setores ou só os escolhidos), a lista de setores do perfil com histórico, a função de banco que responde "o usuário pode agir neste setor?" e a seção na tela de Perfis.
- **Não entra nesta fatia:** aplicar o filtro de setor nas telas dos outros módulos (Estoque, CQ, GQ…). Cada módulo passa a **chamar** a função pronta quando for implementado; aqui ela é construída e testada.
- **O que o legado tem:** 1 tabela (`SIS_PERFIL_LOCAL`, só perfil e local, sem situação nem motivo). **No iLabs:** 1 tabela (`perfil_locais`) e 1 coluna nova em `perfis`.
- **O que é "setor":** um nó da estrutura organizacional (planta, prédio, departamento ou setor). A liberação de um nó vale também para os níveis abaixo dele (D-PRF-03).

## 2. Requisitos funcionais
- **RF-PRF-001** Todo perfil tem uma **abrangência**: "todos os setores" (padrão, é como os perfis já existentes funcionam) ou "só os setores escolhidos".
- **RF-PRF-002** Perfil "só os setores escolhidos" lista os nós da estrutura organizacional liberados. Liga-se e desliga-se cada nó, com motivo; a ligação desfeita fica no histórico (nunca se apaga). Só se liga a nó **ativo**; o mesmo par não se repete.
- **RF-PRF-003** Liberar um nó libera também tudo que está dentro dele (um prédio libera seus departamentos e setores).
- **RF-PRF-004** Perfil "só os setores escolhidos" **sem nenhum setor ativo não acessa nenhum setor** (não vira "todos" por engano).
- **RF-PRF-005** Quem tem mais de um perfil acessa a **soma** dos setores deles; se algum perfil for "todos os setores", vale todos.
- **RF-PRF-006** A função `ilab.setor_permitido(local)` responde se o usuário logado pode agir naquele nó. Os módulos a usam em toda gravação e consulta de dados por setor; a tela só reflete a resposta.
- **RF-PRF-007** Mudar a abrangência e ligar ou desligar setores exige a permissão de alterar perfis (`acesso.perfis`), motivo, e fica na trilha de auditoria por gatilho.
- **RF-PRF-008** Inativar um nó da estrutura não apaga as ligações; o nó inativo deixa de valer como liberação enquanto estiver inativo.
- **RF-PRF-009** A seção "Setores do perfil" na tela de Perfis mostra a abrangência, a árvore de setores com os liberados marcados e o histórico das mudanças.

## 3. Regras de negócio (todas conferidas no banco)
- **RN-PRF-001** Toda gravação confere permissão, empresa e motivo; perfil e nó têm de ser da mesma empresa.
- **RN-PRF-002** Perfil inativo não acessa nada, como já é hoje.
- **RN-PRF-003** Nada se exclui; a trilha não se apaga. *Corrige o legado, que apagava e regravava a lista inteira.*
- **RN-PRF-004** O que o legado fazia e **não** vem: a leitura "locais por usuário" sem nenhum chamador conferido no código. Em seu lugar fica a função `setor_permitido`, que cada módulo usará de fato.

## 4. Decisões para o responsável
| # | Pergunta | Proposta |
|---|---|---|
| D-PRF-01 | Perfil com abrangência "todos" ou "só os escolhidos", sendo "todos" o padrão? | **Sim**; os perfis de hoje continuam funcionando como estão. |
| D-PRF-02 | Ligação perfil×setor com histórico (liga, desliga, motivo), sem apagar e regravar? | **Sim** (corrige o legado). |
| D-PRF-03 | Liberar um nó libera os níveis abaixo dele? | **Sim**: libera-se o prédio e vale para tudo dentro. |
| D-PRF-04 | Vários perfis somam os setores; "todos" num perfil vale para o usuário inteiro? | **Sim** |
| D-PRF-05 | Esta fatia entrega a função `setor_permitido` pronta e testada, e cada módulo a aplica quando for implementado? | **Sim** |
| D-PRF-06 | Perfil restrito sem setor ativo não acessa nenhum setor? | **Sim** (mais seguro). |
| D-PRF-07 | Mudar abrangência ou setores exige `acesso.perfis` (alterar) e motivo, com trilha? | **Sim** |
| D-PRF-08 | Só se liga nó ativo; inativar um nó não apaga a ligação, mas o nó inativo não vale? | **Sim** |

## 5. Mensagens ao usuário (o banco devolve, a tela mostra)
- M-01 "Perfil não encontrado." · M-02 "O setor deve existir e estar ativo." · M-03 "O perfil já está ligado a este setor (se a ligação foi desfeita, reative-a)." · M-04 "A abrangência deve ser 'todos' ou 'setores'." · M-05 "Sem permissão para alterar os setores do perfil." · M-06 "A ligação não muda de perfil nem de setor. Desligue esta e crie outra."

## 6. Casos de teste previstos (CT-PRF-001 a 030)
Padrão "todos"; mudar abrangência com e sem permissão e sem motivo; ligar setor ativo, inativo, de outra empresa e já ligado; desligar e religar; setor filho coberto pelo pai e irmão não coberto; perfil restrito sem setor não acessa nenhum; dois perfis somando setores; um perfil "todos" vencendo; perfil inativo; nó inativo deixa de valer; função devolve falso para usuário sem perfil; trilha de auditoria; isolamento entre empresas.

## 7. Efeito na meta de tabelas
1 tabela do legado → 1 (`perfil_locais`, mais a coluna `abrangencia` em `perfis`); uma seção na tela de Perfis, sem tela nova. Corrige 3 falhas do legado: lista apagada e regravada a cada edição, ausência de histórico e de motivo, e leitura sem uso real que não impedia nada.
