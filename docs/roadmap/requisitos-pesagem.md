# Requisitos da Pesagem de material (AR-EST-07, fatia E7)

> **Em uma frase:** registrar a pesagem do material separado (balança, volumes, lacre, tara, peso bruto e líquido), conferir se o peso bate com o pedido dentro da diferença permitida, exigir uma segunda pessoa que confira e assine, e travar a entrega do material que exige pesagem até a pesagem estar finalizada.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a solicitação do lote de produção pede 10 kg de um insumo; o Estoque separa o lote 2027-000310. O Paulo pesa em dois volumes na balança BAL-02: volume A bruto 5,30 kg, tara 0,30; volume B bruto 5,25, tara 0,30. Líquido total: 9,95 kg, diferença de 0,5% (o limite do material é 1%). A Marta, que não pesou, confere e assina. Só então o Estoque consegue entregar. Se a soma desse 9,70 kg (3%), o sistema recusa finalizar.
>
> **Por que importa:** a RDC 658/2022 exige que a pesagem de insumo seja registrada e conferida por uma segunda pessoa (art. 193), com rastro de quem pesou, em qual balança e com qual lote. O Guia 33/2020 exige trilha de auditoria e assinatura.

> **Versão 0.2 de 31/12/2026 (decisões D-PES-01 a 10 aprovadas; construído e migração 54 aplicada em 31/12/2026).** Sétima fatia do Estoque ([quadro](quadro-estoque.md), D-EST-07), em cima da separação (E2). Fluxo de origem: [ficha 6](fluxo-06-solicitacao-separacao-atendimento.md), passo 4.

## Ficha do documento
| Campo | Valor |
|---|---|
| Código | AR-EST-07 |
| Telas | Central de Pesagem (fila, pesar, conferir); Pesagens do lote (consulta); campos novos no Material e na categoria de bem |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (E7) |
| Fonte no legado | Fluxo "Solicitação, separação e atendimento" (RN004, RN005; CT-EST-076, 077); achados DV-EST-032, 067, 089, 090; ficha 6 |

## 1. Escopo
- **Já existe e não se refaz:** solicitação, separação com reserva por lote e endereço, entrega que baixa o saldo (E2), bens (balança é um bem), assinatura, auditoria, `lote_impedimento`.
- **Entra nesta fatia:** campo "exige pesagem" e "diferença permitida (%)" no material; marca "é balança" na categoria de bem; pesagem de cada item separado, em volumes; conferência por segunda pessoa com assinatura; travar a entrega do que exige pesagem; consulta "pesagens do lote"; lista e exportação.
- **Tabelas novas (2):** `pesagens` (uma por item separado) e `pesagem_volumes`. O legado usava `PESAGEM`, `PESAGEM_ITEM` e `CONTROLE_PESAGEM` (3 ou mais). Mais **3 colunas** em tabelas existentes (`materiais`, `categorias_bem`).
- **Não entra:** leitura automática da balança (interface com o aparelho); calibração da balança (Produção, ficha 14a; aqui só fica o gancho, D-PES-04); pesagem de amostra do CQ como tela própria (passa pela mesma pesagem, D-PES-07); kit de pesagem (E8).

## 2. Requisitos funcionais
- **RF-PES-001** **Material:** campo "exige pesagem" (sim/não, padrão não) e "diferença permitida (%)" opcional; vazio vale o parâmetro padrão da empresa. Mudança nesses campos vai para a trilha de auditoria **com motivo** (corrige DV-EST-090) e o percentual tem limite de 0 a 20 (corrige DV-EST-089).
- **RF-PES-002** **Balança:** categoria de bem ganha a marca "é balança"; só bem ativo de categoria-balança pode ser escolhido.
- **RF-PES-003** **Fila:** a Central lista os itens separados cujo material exige pesagem e ainda não têm pesagem finalizada (solicitação, material, lote, quantidade separada, situação).
- **RF-PES-004** **Pesar:** para um item separado, escolher a balança e lançar um ou mais **volumes**, cada um com lacre, peso bruto e tara; o líquido é calculado pelo banco. Volume pode ser corrigido ou removido enquanto a pesagem estiver aberta.
- **RF-PES-005** **Finalizar:** quem pesou pede a conferência; o banco calcula a diferença contra a quantidade separada e só aceita dentro do limite.
- **RF-PES-006** **Conferir:** outra pessoa, com a função própria, **assina** (autor) e a pesagem fica **finalizada**; a assinatura registra quem pesou e quem conferiu.
- **RF-PES-007** **Anular** pesagem finalizada (antes da entrega), com motivo, para pesar de novo.
- **RF-PES-008** **Travar a entrega:** o atendimento (`entregar_solicitacao`) recusa item que exige pesagem sem pesagem finalizada.
- **RF-PES-009** **Pesagens do lote:** dado um lote, listar pesagens (solicitação, volumes, balança, quem pesou e conferiu, data).
- **RF-PES-010** **Lista, ficha e exportação** com registro da emissão.

## 3. Regras de negócio (conferidas no banco, em toda gravação)
- **RN-PES-001** Só item separado (reserva ativa) de material que exige pesagem tem pesagem; uma pesagem ativa por item separado.
- **RN-PES-002** Balança: bem ativo, de categoria marcada "é balança"; ao pesar, o banco confere de novo.
- **RN-PES-003** Cada volume tem lacre (1 a 30 caracteres, único dentro da pesagem), bruto maior que a tara, tara maior ou igual a zero; **líquido = bruto − tara** sempre calculado pelo banco.
- **RN-PES-004** Diferença (%) = |soma dos líquidos − quantidade separada| ÷ quantidade separada × 100. Acima do limite do material (ou do parâmetro), **não finaliza**; mensagem diz a diferença e o limite.
- **RN-PES-005** **Segregação:** quem pesou não confere; conferência exige a função `estoque.pesagem_conferir` e **assinatura**.
- **RN-PES-006** Pesagem finalizada não se edita; engano se corrige anulando (motivo, outra função) e pesando de novo.
- **RN-PES-007** Cancelar a separação do item cancela a pesagem; a separação com pesagem finalizada não muda de quantidade.
- **RN-PES-008** **Entrega travada** enquanto o item exigir pesagem e não houver pesagem finalizada (parâmetro `exige_pesagem_antes_da_entrega`, padrão ligado e rígido).
- **RN-PES-009** Vale para **todos os tipos de pedido**, inclusive amostra do CQ (corrige DV-EST-032).
- **RN-PES-010** Unidade do volume é a do material; só materiais em unidade de massa ou volume aceitam pesagem (o cadastro confere).
- **RN-PES-011** Versão contra edição simultânea; tabelas só leitura por RLS; auditoria por gatilho; histórico imutável.

## 4. Mensagens
M-01 "A diferença de [x]% passa do limite de [y]% deste material." · M-02 "Quem pesou não confere a pesagem." · M-03 "Informe o lacre do volume." · M-04 "O peso bruto precisa ser maior que a tara." · M-05 "A balança precisa ser um bem ativo de categoria balança." · M-06 "O item [material] exige pesagem finalizada antes da entrega." · M-07 "A pesagem já foi finalizada: para corrigir, anule." · M-08 "Lacre repetido nesta pesagem." · M-09 "A pesagem não tem volumes." · M-10 "A diferença permitida vai de 0 a 20%."

## 5. Auditoria e estresse
- Auditoria de abertura, cada volume, finalização, conferência e anulação; mudança de "exige pesagem" e "diferença permitida" no material com motivo.
- **Estresse:** duas pessoas pesando o mesmo item (uma pesagem ativa só); conferir com a pesagem alterada entre a leitura e a assinatura (a versão recusa); entrega no mesmo instante da anulação (a entrega recusa); lote que vence entre a separação e a pesagem (a separação já o travou; a pesagem não muda isso).

## 6. Casos de teste previstos (CT-PES-001 a 040)
Material sem "exige pesagem" não aparece na fila; pesar sem balança, com balança inativa ou de categoria errada; volume sem lacre, lacre repetido, tara maior que o bruto, líquido calculado; diferença dentro e fora do limite; limite do material versus parâmetro; percentual acima de 20 recusado; mudança do limite sem motivo recusada e com motivo auditada; quem pesou tentando conferir; conferir sem função, sem assinatura; editar pesagem finalizada; anular e pesar de novo; entregar sem pesagem (recusa) e com (baixa normal); pedido do CQ também exige; cancelar separação cancela pesagem; versão desatualizada; exportação registra emissão; RLS entre empresas.

## 7. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Decisão | Padrão proposto |
|---|---|---|
| D-PES-01 | Onde fica "exige pesagem" | **Campo no material** (sim/não, padrão não), sem tabela nova |
| D-PES-02 | Onde fica a diferença permitida | **Por material**, opcional; vazio vale o parâmetro `pesagem_diferenca_padrao_pct` (padrão **1%**, limite 0 a 20). O legado usava o subgrupo, mas a classificação aqui é uma árvore sem nível fixo de "subgrupo" |
| D-PES-03 | Como saber que um bem é balança | **Marca "é balança" na categoria de bem** (sem tabela nova) |
| D-PES-04 | Calibração da balança | **Gancho pronto, regra desligada:** parâmetro `pesagem_exige_calibracao_valida`, padrão **desligado** até a calibração existir (Produção, ficha 14a); a pesagem já grava a balança usada, para o rastro |
| D-PES-05 | Divergência acima do limite | **Não finaliza**, vale para todo tipo de pedido; corrige-se refazendo o volume. Sem exceção por justificativa |
| D-PES-06 | Quantidade que baixa no estoque | **A separada (como hoje)**; a diferença dentro do limite fica registrada na pesagem e o inventário ajusta. A alternativa (baixar o líquido pesado) mexe nas reservas |
| D-PES-07 | Amostra do CQ | **Passa pela mesma pesagem**, se o material exige (corrige DV-EST-032) |
| D-PES-08 | Conferência | **Segunda pessoa obrigatória**, função `estoque.pesagem_conferir`, **assinatura (autor)**; parâmetro `pesagem_exige_conferencia`, padrão **ligado e rígido** |
| D-PES-09 | Entrega travada | Parâmetro `exige_pesagem_antes_da_entrega`, padrão **ligado** (era "desligado até a E7", D-SOL-08) |
| D-PES-10 | Tabelas | **2** novas (`pesagens`, `pesagem_volumes`) e **3 colunas** (`exige_pesagem`, `diferenca_pesagem_pct` em material; `e_balanca` em categoria de bem) |

## 8. Pronto para virar HU?
Decisões aprovadas e fatia construída. Itens da migração 54: migração 54 (2 tabelas, 3 colunas, 3 parâmetros, 2 funções de acesso `estoque.pesagem` e `estoque.pesagem_conferir`, funções de abrir, lançar e remover volume, finalizar, conferir, anular, listar fila, ficha, pesagens do lote e exportar; ajuste na entrega), testes de banco, tela Central de Pesagem e consulta, e a tela do Material com os campos novos.

## 9. Ajustes feitos ao construir
- **Parâmetro da entrega:** `exige_pesagem_antes_da_entrega` não existia no catálogo (a análise da E2 só o previa); nasceu agora, com padrão ligado. São 4 parâmetros novos, não 3.
- **Mensagem de limite:** "A diferença de 3,5 % passa do limite de 3 % deste material."
- **Anular:** vale para pesagem em andamento, aguardando conferência ou finalizada, enquanto o material não foi entregue.
- **Material:** além do campo, o banco recusa "diferença permitida" em material que não exige pesagem.
- **Balança:** a tela só lista bens ativos de categoria marcada "é balança"; o banco confere de novo.
- **Telas:** Central de Pesagem (fila, pesar, conferir, anular, recentes) e Pesagens do lote; campos novos no cadastro de Material e na Categoria de bem.
- **Fica para depois:** botão de exportar na tela (a função `exportar_pesagens` já existe e registra a emissão); leitura automática da balança; calibração real (gancho `balanca_calibrada`).
