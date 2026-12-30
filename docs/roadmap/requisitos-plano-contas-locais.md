# Requisitos de Plano de contas e Locais físicos (AR-PLC-01)

> **Em uma frase:** o que o iLabs precisa fazer para guardar o **plano de contas contábil** (a árvore de contas da empresa) e os **locais físicos** (onde as coisas ficam, com responsável e centro de custo).
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a contabilidade cadastra a conta "1.1.2.0.0.00.00 Imobilizado" (sintética) e, abaixo dela, "1.1.2.1.0.00.00 Máquinas e equipamentos" (analítica, com taxa de depreciação de 10%). O almoxarife cadastra o local físico "Galpão 2" da unidade matriz, responsável Marta, centro de custo "Armazenagem".
>
> **Por que importa:** o legado deixava a conta principal ser escolhida sem conferir o código, aceitava taxa e tipo incoerentes com o nível e mantinha três cadastros encadeados (conta gerencial, local físico, centro de custo) onde um deles só servia de pasta. Aqui as regras ficam no banco.

> **Versão 0.2 de 31/12/2026 (decisões D-PLC-01 a 08 aprovadas).** Quarta fatia (P4) do Principal. Fontes (só leitura do legado): `TBL_CONTA_CONTABIL`, `TBL_CONTA_GERENCIAL`, `TBL_LOCAL_FISICO`, `TBL_CENTRO_CUSTO` (este já existe no iLabs: `centros_custo`); telas `conta_contabil_*`, `conta_gerencial_*`, `local_fisico_*`; regras lidas dos serviços `ContaContabilService`, `ContaGerencialService` e `LocalFisicoService` da versão nova do legado (só leitura). Decisão anterior (31/12/2026): o local físico fica **separado** da estrutura organizacional.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-PLC-01 |
| Telas | Plano de contas; Locais físicos |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovada em 31/12/2026; migração 45 escrita e testada, aguardando autorização para aplicar |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia P4 do Principal) |

## 1. Escopo e limites
- **Entra:** plano de contas contábil (árvore de 7 níveis, sintética ou analítica, depreciação ou amortização, taxa), locais físicos (nome, unidade, centro de custo, responsável), histórico e exportação. Usa `centros_custo`, `profissionais` e `pessoas_juridicas` (que já existem).
- **Não entra:** lançamentos contábeis, depreciação calculada, orçamento (são do financeiro, fora do foco da qualidade). Outros módulos só **usam** conta e local.
- **O que o legado tem:** 3 tabelas (conta contábil, conta gerencial, local físico) e 6 telas (lista e edição de cada uma). **No iLabs:** 2 tabelas (`plano_contas`, `locais_fisicos`) e 2 telas.
- **O que a conta gerencial era:** um nome (até 50 letras) amarrado a uma pessoa jurídica da empresa, usado **só** pelo local físico, como "pasta". Proposta: **ela some**, e o local físico passa a apontar direto para a **unidade** (pessoa jurídica, matriz ou filial) a que pertence (D-PLC-03).

## 2. Requisitos funcionais
- **RF-PLC-001** Cadastrar conta contábil com: código no formato `9.9.9.9.9.99.99` (sete níveis; os níveis não usados ficam em zero, sempre à direita), nome (até 255), tipo (**sintética**, que agrupa, ou **analítica**, que recebe lançamento), operação (**depreciação** ou **amortização**) e taxa (0 a 999,9999).
- **RF-PLC-002** O código é obrigatório, único por empresa e **não muda** depois de criado. *Corrige o legado: o código só era travado quando havia filhas.*
- **RF-PLC-003** Hierarquia: a conta principal é deduzida do código (os níveis à esquerda iguais, o resto zero) e precisa existir e estar ativa; a conta de primeiro nível não tem principal; ninguém é principal de si mesmo.
- **RF-PLC-004** Tipo coerente com o nível: a conta do **último** nível é sempre analítica; a que ainda pode ter filhas é sempre sintética. O banco recusa o contrário.
- **RF-PLC-005** Não se inativa conta que tenha filhas ativas; nada se exclui (inativa-se, com motivo).
- **RF-PLC-006** Cadastrar local físico com: nome (até 50, único por unidade), unidade (pessoa jurídica ativa), centro de custo (opcional, ativo) e responsável (opcional, profissional ativo).
- **RF-PLC-007** Inativar centro de custo ou profissional não afeta o local já gravado (continua válido); mas o local não aceita, em gravação nova, um centro de custo ou responsável inativo.
- **RF-PLC-008** Alterar exige motivo e a versão que a pessoa viu; inclusão, alteração e inativação ficam na trilha de auditoria, por gatilho.
- **RF-PLC-009** Telas com busca (código ou nome), filtros de situação (e tipo, na conta; unidade, no local), histórico e exportação CSV registrada na auditoria. A conta aparece em **árvore**.
- **RF-PLC-010** Funções de acesso `cadastros.plano_contas` e `cadastros.locais_fisicos` (Administrador: tudo, menos excluir).

## 3. Regras de negócio (todas conferidas no banco)
- **RN-PLC-001** Toda gravação confere permissão, empresa, versão, motivo e as referências (conta principal, unidade, centro de custo, responsável).
- **RN-PLC-002** O que o legado guardava e **não** vem: a conta gerencial como cadastro à parte (vira a unidade do local) e o texto livre `CONTA_CONTABIL` do item do estoque, que será tratado quando o Estoque for implementado (passa a apontar para `plano_contas`).
- **RN-PLC-003** Nada se exclui; a trilha não se apaga.

## 4. Decisões para o responsável
| # | Pergunta | Proposta |
|---|---|---|
| D-PLC-01 | Plano de contas com 7 níveis no formato do legado (`9.9.9.9.9.99.99`)? | **Sim**, mantém o formato que a contabilidade já conhece. |
| D-PLC-02 | Código e conta principal imutáveis, tipo coerente com o nível (último nível analítico)? | **Sim** (corrige o legado). |
| D-PLC-03 | Eliminar a conta gerencial e ligar o local físico direto à unidade (pessoa jurídica)? | **Sim**: 3 tabelas viram 2. O nome da conta gerencial vira a própria unidade. |
| D-PLC-04 | Manter "depreciação ou amortização" e taxa em conta analítica e sintética? | **Sim**, mas a taxa só é obrigatória na analítica (na sintética fica em zero). |
| D-PLC-05 | Não inativar conta com filhas ativas? | **Sim** |
| D-PLC-06 | Nome do local único por unidade? | **Sim** (como o legado, mas por unidade e não por conta gerencial). |
| D-PLC-07 | Centro de custo e responsável do local opcionais? | **Sim** (no legado também eram). |
| D-PLC-08 | Plano de contas e locais físicos ficam no grupo Tabelas Compartilhadas? | **Sim** |

## 5. Mensagens ao usuário (o banco devolve, a tela mostra)
- M-01 "O código da conta deve seguir o formato 9.9.9.9.9.99.99." · M-02 "Já existe uma conta com este código." · M-03 "O código da conta não muda depois de criado." · M-04 "A conta principal não existe, está inativa ou não combina com o código." · M-05 "O tipo da conta não combina com o nível do código." · M-06 "A taxa deve estar entre 0 e 999,9999." · M-07 "Não é possível inativar: há contas ativas abaixo desta."
- M-08 "Já existe um local físico com este nome nesta unidade." · M-09 "A unidade escolhida não existe ou está inativa." · M-10 "O centro de custo escolhido não existe ou está inativo." · M-11 "O responsável escolhido não existe ou está inativo."

## 6. Casos de teste previstos (CT-PLC-001 a 035)
Código fora do formato, zero no meio, repetido, imutável; conta de primeiro nível sem principal; filha com principal errada, inexistente ou inativa; último nível sintético e nível intermediário analítico; taxa negativa e acima do limite; inativar conta com filhas ativas e sem filhas; local sem nome, nome repetido na mesma unidade e em outra unidade; unidade, centro de custo e responsável inativos, de outra empresa e inexistentes; local já gravado continua válido após inativar o centro de custo; alteração sem motivo; permissões; isolamento entre empresas; exportação na auditoria.

## 7. Efeito na meta de tabelas
3 tabelas do legado → 2 (a conta gerencial some); 6 páginas → 2 telas. Corrige 4 falhas do legado: código da conta alterável, tipo incoerente com o nível, conta principal sem conferência de código e conta gerencial como cadastro sem função própria.
