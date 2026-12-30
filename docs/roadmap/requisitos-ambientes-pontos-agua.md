# Requisitos de Ambientes e Pontos de água (AR-AMB-01)

> **Em uma frase:** o que o iLabs precisa fazer para cadastrar as **salas e áreas da fábrica** (ambientes), com o grau de limpeza exigido em cada uma, e os **pontos de coleta de água** que ficam dentro delas.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marta cadastra a sala "Envase de líquidos", código ENV-01, no setor Produção, com grau microbiológico C e grau do ar C. Dentro dela, cadastra o ponto "Torneira da pia" (código PA-ENV-01), de água purificada. Mais tarde, a Produção e o CQ vão registrar as análises de água desse ponto.
>
> **Por que importa:** a norma exige que cada área tenha classificação e identificação própria, para saber que exigência de limpeza e monitoramento vale onde. No legado, a identificação (TAG) podia ficar em branco e repetida, e o ponto de água podia ficar sem sala. Aqui isso é conferido no banco.

> **Versão 0.2 de 31/12/2026 (aprovada: D-AMB-01 a 07).** Segunda fatia (P2) da implementação do Principal. Fontes (só leitura do legado): `TBL_AMBIENTE`, `TBL_PONTOS_AGUA`, `TBL_GRAU_CONTAMINACAO`, `TBL_TIPO_AGUA`; telas `ambiente_lst/_ed/_rel` e `ponto_agua_lst/_ed/_rel`; regra de exclusão em `bllPontoAgua`. Quadro do Principal: `quadro-principal.md`.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-AMB-01 |
| Telas | Ambientes; Pontos de água (duas telas) |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovada em 31/12/2026 (D-AMB-01 a 07); migração 43 pronta, aguardando autorização para aplicar |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia P2 do Principal) |

## 1. Escopo e limites
- **Entra:** cadastro de ambientes e de pontos de água, com inclusão, alteração, inativação, histórico e exportação; uso das listas **Grau de contaminação** e **Tipo de água** (já criadas na P1) e da estrutura organizacional (já existente).
- **Não entra (fica na P3):** a ligação entre ambiente e equipamentos, instrumentos, utensílios e utilidades. No legado ela é feita dentro da tela do ambiente; no iLabs será feita na tela do bem (P3), com a mesma regra de inativação.
- **Não entra (outros módulos):** registro das análises de água (Produção e CQ), que só **usam** o ponto cadastrado aqui.
- **O que o legado tem:** 2 tabelas, 6 páginas (lista, edição e relatório de cada). **No iLabs:** 2 tabelas e 2 telas.

## 2. Requisitos funcionais
- **RF-AMB-001** Cadastrar ambiente com: código (a antiga TAG), nome, localização na estrutura organizacional, grau microbiológico, grau do ar e situação.
- **RF-AMB-002** O código é obrigatório e único por empresa (sem diferença de maiúsculas e espaços). *Corrige o legado: TAG opcional e repetível.*
- **RF-AMB-003** O nome é obrigatório e único por empresa e localização.
- **RF-AMB-004** A localização é obrigatória e deve ser um nó **ativo** da estrutura organizacional da mesma empresa (D-AMB-03).
- **RF-AMB-005** Os graus (microbiológico e do ar) vêm da lista Grau de contaminação; o banco confere que o valor existe, é da lista, da empresa e está ativo (inativo só se já era o valor gravado).
- **RF-AMB-006** Ambiente nunca se exclui: inativa-se e reativa-se, com motivo.
- **RF-AMB-007** Cadastrar ponto de água com: código, nome, ambiente, tipo de água e situação. Código obrigatório e único por empresa; ambiente e tipo de água obrigatórios (D-AMB-02). *Corrige o legado: ponto sem ambiente.*
- **RF-AMB-008** O ambiente do ponto deve estar ativo ao incluir ou trocar; o tipo de água é conferido como os graus.
- **RF-AMB-009** Ponto de água nunca se exclui: inativa-se e reativa-se, com motivo. *Corrige o legado, que excluía de verdade quando não havia referências.*
- **RF-AMB-010** Inativar um ambiente é recusado enquanto houver ponto de água **ativo** nele (D-AMB-04). Na P3 a mesma regra passa a valer para bens ligados.
- **RF-AMB-011** Alterar exige motivo (mínimo 5 caracteres) e a versão que a pessoa viu (se outra pessoa alterou antes, recusa e pede para atualizar).
- **RF-AMB-012** Cada tela lista com busca por código ou nome, filtro de situação (e, nos pontos, por ambiente e tipo de água), mostra o histórico de alterações e exporta CSV; a exportação fica registrada na auditoria.
- **RF-AMB-013** Funções de acesso `cadastros.ambientes` e `cadastros.pontos_agua`, com consultar, incluir, alterar, imprimir e histórico; o perfil Administrador recebe tudo, menos excluir.

## 3. Regras de negócio (todas conferidas no banco)
- **RN-AMB-001** Toda gravação confere permissão, empresa, versão, motivo (na alteração) e as listas citadas acima.
- **RN-AMB-002** Cada alteração fica na trilha de auditoria (quem, quando, o que mudou e o motivo), por gatilho; a trilha não se apaga.
- **RN-AMB-003** O código de ambiente e de ponto de água **não muda depois de criado**, porque outros módulos vão citá-lo (análises de água, equipamentos).
- **RN-AMB-004** Ambiente inativo não recebe ponto novo nem bem novo; o que já estava ligado a ele continua visível.

## 4. Decisões para o responsável
| # | Pergunta | Proposta |
|---|---|---|
| D-AMB-01 | Código (TAG) obrigatório e único? | **Sim**, obrigatório e único por empresa (até 20 caracteres) |
| D-AMB-02 | Ponto de água precisa de ambiente e de tipo de água? | **Sim**, os dois obrigatórios |
| D-AMB-03 | A localização do ambiente pode ser qualquer nível da estrutura (planta, prédio, departamento, setor)? | **Qualquer nível**, desde que ativo; o legado também aceitava qualquer nó |
| D-AMB-04 | Pode inativar ambiente que ainda tem ponto de água ativo? | **Não**: primeiro inativa-se os pontos (e, na P3, desliga-se os bens) |
| D-AMB-05 | Graus microbiológico e do ar são obrigatórios? | **Opcionais** na gravação; o relatório de ambientes destaca os que estão sem grau. Obrigatório pode virar parâmetro por empresa depois |
| D-AMB-06 | Ponto de água e bens ligados a ambiente inativo? | Continuam visíveis e marcados "ambiente inativo"; só não se criam novos |
| D-AMB-07 | O mesmo nome de ambiente pode repetir em prédios diferentes? | **Sim** (ex.: "Sala de pesagem" em dois prédios), mas não dentro da mesma localização |

## 5. Mensagens ao usuário (o banco devolve, a tela mostra)
- M-01 "Já existe um ambiente com este código." · M-02 "Já existe um ambiente com este nome nesta localização." · M-03 "A localização escolhida não existe ou está inativa." · M-04 "O grau escolhido não existe, não é desta lista ou está inativo."
- M-05 "Já existe um ponto de água com este código." · M-06 "O ambiente do ponto deve existir e estar ativo." · M-07 "O tipo de água escolhido não existe, não é desta lista ou está inativo."
- M-08 "Não é possível inativar: há pontos de água ativos neste ambiente." · M-09 "O código não pode ser alterado depois de criado." · M-10 "O registro mudou desde que você abriu a tela. Atualize e confira."

## 6. Casos de teste previstos (CT-AMB-001 a 028)
Inclusão com todos os campos; recusa de código repetido (maiúscula e espaços); recusa de nome repetido na mesma localização e aceite em outra; localização inativa ou de outra empresa; grau de outra lista, de outra empresa, inativo; alterar nome e graus com motivo e sem motivo; mudar o código; versão velha; inativar ambiente com e sem ponto ativo; reativar; ponto sem ambiente, ambiente inativo, tipo de água errado; inativar e reativar ponto; ninguém exclui (nem o dono do banco); quem só consulta não grava; empresa B não vê nem altera os da A; histórico e exportação na auditoria; filtros da lista.

## 7. Efeito na meta de tabelas
2 tabelas do legado → 2 tabelas (as listas de grau e de tipo de água já estão na estrutura única da P1). O ganho desta fatia é de **telas** (6 → 2) e de **regras corrigidas**.
