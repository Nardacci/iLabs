# Requisitos da Devolução de sobra da produção e da Devolução ao fornecedor (AR-EST-03, fatia E3)

> **Em uma frase:** quando sobra material que a produção recebeu, ele volta ao estoque **ligado ao pedido de origem**, sem inventar quantidade; e quando um lote precisa voltar ao fornecedor, a saída é **assinada, aprovada por outra pessoa e rastreada** até a nota de devolução.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marina recebeu 20 kg de lactose para a OP-0142 (SOL-000007) e usou 17. Ela devolve 3 kg. O sistema só aceita até 20 kg menos o que já voltou, e o Paulo, do almoxarifado, guarda no endereço certo. Outro caso: o lote LAC-77 foi reprovado; o Carlos pede a devolução ao fornecedor com o número da nota de devolução, a Ana aprova, e o lote sai do estoque com a trilha completa.
>
> **Por que importa:** a RDC 658/2022 exige rastreabilidade do material e controle do que volta à área de estoque (sobra aberta pode ter sido contaminada) e do que sai por reprovação.

> **Versão 0.2 de 31/12/2026 (decisões D-DEV-01 a 08 aprovadas; construído na migração 50, ainda não aplicada).** Terceira fatia do Estoque ([quadro](quadro-estoque.md), D-EST-07), em cima do saldo e movimentação (AR-EST-01) e da solicitação (AR-EST-02).

## Ficha do documento
| Campo | Valor |
|---|---|
| Código | AR-EST-03 |
| Telas | Devolução da produção; Devolução ao fornecedor |
| Versão | 0.1 (rascunho) |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (E3) |
| Fonte no legado | Fluxo "Devolução e Entradas" (`devolucao-entrada-producao.md`), telas Devolução da Produção e Devolução de Material; `MOVIMENTACAO` e `SAIDA` |

## 1. Escopo
- **Já existe (migração 38, não se refaz):** a **Entrada de material** com os tipos produto acabado, devolução (de material de lote já existente, que vira lote novo `…-DEVn` e abre análise) e outras. Tudo isso com lote, validade, fabricante, endereçamento e etiqueta.
- **Já existe (migração 48):** a **saída avulsa** (descarte, consumo) e a transferência, com motivo e estorno.
- **Entra nesta fatia:**
  1. **Devolução da produção (sobra):** a pessoa que recebeu material de uma solicitação **atendida** devolve parte dele. O vínculo com a solicitação limita a quantidade e dá a rastreabilidade (o legado não tinha vínculo nem limite).
  2. **Devolução ao fornecedor:** saída de um lote por devolução ao fornecedor, com aprovação, assinatura e número da nota de devolução (o legado só gravava a saída).
- **Não entra:** fiscal (D-EST-01); reanálise do lote devolvido (E4, usa o CQ); remessa a cliente (E6); entrada de produto acabado (já feita na m38).
- **Tabelas novas (2):** `devolucoes` e `devolucao_itens` (tipo: sobra da produção ou fornecedor). Situação e tipo são valores fixos conferidos no banco.

## 2. Requisitos funcionais
- **RF-DEV-001** A **devolução** tem código automático (DEV-000001), tipo, motivo/justificativa (≥ 5 caracteres) e situação: registrada → aprovada → concluída, ou recusada ou cancelada (antes de concluir).
- **RF-DEV-002** **Sobra da produção:** escolhe-se uma solicitação **atendida**; o sistema lista os lotes que foram entregues nela e, para cada um, o **quanto ainda pode voltar** (entregue menos já devolvido). Quem devolve informa a quantidade.
- **RF-DEV-003** Aprovada a devolução, o estoque **recebe**: escolhe o endereço e confirma. Conforme o parâmetro (D-DEV-01), a sobra **volta ao mesmo lote** em endereço comum (retorno direto) ou **vira entrada de devolução** com análise do CQ (lote `…-DEVn`, fluxo da m38).
- **RF-DEV-004** **Devolução ao fornecedor:** escolhe-se o lote e o endereço de onde sai, a quantidade (até o saldo livre, respeitando a reserva), o fornecedor (do cadastro de pessoas jurídicas) e o **número da nota de devolução** (texto, só como referência).
- **RF-DEV-005** A devolução ao fornecedor é **aprovada por outra pessoa** (quem registrou nunca aprova) e **concluída com assinatura** de quem faz a saída; o banco grava o movimento de saída com o motivo `DEV-FORN`.
- **RF-DEV-006** **Cancelar/recusar** exige motivo; devolução concluída não se cancela (corrige-se por estorno do movimento, E1).
- **RF-DEV-007** Lista com filtro por tipo e situação, ficha com linha do tempo e exportação, como nas outras telas do Estoque.

## 3. Regras de negócio (conferidas no banco, em toda gravação)
- **RN-DEV-001** Sobra só de solicitação **atendida**, e só dos lotes entregues nela. A soma devolvida de um lote nunca passa do entregue na solicitação (achado do legado: devolução sem limite nem vínculo).
- **RN-DEV-002** Quem registra a devolução **não aprova** a própria.
- **RN-DEV-003** Retorno direto da sobra (se o parâmetro permitir) só se o lote **ainda pode ser usado** (não vencido, não reprovado, não retido) e entra **só em endereço comum**; senão, a devolução segue pela entrada com análise.
- **RN-DEV-004** A devolução ao fornecedor sai de qualquer endereço permitido do lote, inclusive de refugo (lote reprovado), mas **nunca** mais que o saldo livre (a reserva vale).
- **RN-DEV-005** O fornecedor precisa ser uma pessoa jurídica **ativa** do tipo fornecedor; o número da nota é obrigatório.
- **RN-DEV-006** A conclusão grava o movimento (E1) e o vínculo `devolucao → movimento`; se o banco recusar o movimento, nada muda.
- **RN-DEV-007** Setor/almoxarifado: quem não tem acesso ao almoxarifado do endereço não vê nem mexe (mesma regra da E1).
- **RN-DEV-008** Mudanças só pelas funções; as tabelas são leitura por RLS; auditoria e versão contra edição simultânea.

## 4. Mensagens
M-01 "A devolução passa do que foi entregue: ainda podem voltar [x] [un] deste lote." · M-02 "Só se devolve sobra de solicitação atendida." · M-03 "Quem registrou não pode aprovar a própria devolução." · M-04 "O lote [L] não pode voltar direto ao estoque: [motivo]. Use a entrada de devolução." · M-05 "Informe o número da nota de devolução." · M-06 "Escolha um fornecedor ativo." · M-07 "Saldo insuficiente: há [x] livres no endereço escolhido." · M-08 "Assine antes: a conclusão exige assinatura." · M-09 "Esta devolução não pode passar de [a] para [b]."

## 5. Auditoria e estresse
- Auditoria de registro, aprovação, recusa, cancelamento e conclusão; movimento imutável.
- **Estresse:** duas devoluções da mesma solicitação ao mesmo tempo (a soma nunca passa do entregue: bloqueio de linha); devolução ao fornecedor concorrendo com uma separação pelo mesmo saldo; falha no meio da conclusão (nada gravado).

## 6. Casos de teste previstos (CT-DEV-001 a 030)
Sobra: solicitação não atendida; lote que não foi entregue; quantidade acima do entregue; duas devoluções que somadas passam; aprovar a própria; retorno direto com lote vencido; retorno direto em endereço de quarentena; modo "com análise" gera lote DEV; permissões. Fornecedor: sem nota; fornecedor inativo ou de outra empresa; quantidade acima do saldo livre; saldo reservado; lote reprovado em refugo (permitido); sem assinatura; concluir duas vezes; cancelar concluída; lote de outra empresa; setor sem acesso; exportação registrada; estorno do movimento depois de concluída.

## 7. Decisões para o responsável (padrão proposto; o cliente confirma na implantação)
| # | Decisão | Padrão proposto |
|---|---|---|
| D-DEV-01 | A sobra volta direto ao mesmo lote? | **Não**: padrão `devolucao_sobra_direta` desligado, a sobra entra pela **entrada de devolução** (lote novo `…-DEVn`, análise do CQ), por segurança sanitária (embalagem pode ter sido aberta). O cliente pode ligar o retorno direto |
| D-DEV-02 | Sobra sem solicitação (material que volta de outra origem) | Continua pela **Entrada de material, tipo devolução** (já existe); a tela nova é só para sobra ligada ao pedido |
| D-DEV-03 | Limite da devolução | Até o **entregue menos já devolvido** por lote; sem tolerância |
| D-DEV-04 | Quem aprova | Função de acesso própria; quem registrou nunca aprova |
| D-DEV-05 | Devolução ao fornecedor: aprovação e assinatura | **Aprovada por outra pessoa** e **concluída com assinatura** (autor) |
| D-DEV-06 | Nota de devolução | **Número em texto**, obrigatório; sem dados fiscais (D-EST-01) |
| D-DEV-07 | Lote reprovado volta ao fornecedor | Permitido, saindo do endereço de refugo; não exige reanálise |
| D-DEV-08 | Devolução parcial do lote ao fornecedor | Permitida (quantidade ≤ saldo livre) |

## 8. Pronto para virar HU?
Ainda não: faltam as decisões D-DEV-01 a 08. Depois delas: migração 50, testes de banco, duas telas (Devolução da produção e Devolução ao fornecedor), pipeline do front e pedido de autorização para aplicar.
