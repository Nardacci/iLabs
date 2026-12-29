# Requisitos do Recebimento com inspeção do veículo (AR-REC-01)

> **Em uma frase:** o que o iLabs precisa fazer para que **nenhum material entre no estoque sem antes inspecionar o veículo, conferir o que chegou e ter a entrada autorizada por outra pessoa**, e para que o material que exige análise **vá sozinho para a quarentena**, com o lote, a validade e o fornecedor conferidos pelo banco.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** chega um caminhão com 200 kg de lactose da "Distribuidora Alfa". O Carlos, da portaria, preenche o **checklist do veículo** (limpo, sem odor, lacre intacto…) e o parecer sai "Aprovado". O Jorge, do estoque, **registra o recebimento** com o lote do fabricante e a validade. A Ana **confere** o que chegou (pesa, compara com o documento) e assina. O Paulo, que não cadastrou nem conferiu, **autoriza** a entrada. O Jorge **endereça** a lactose num local de quarentena, e a **solicitação de análise nasce sozinha**. Se o caminhão estivesse sujo, ou se a Alfa não estivesse qualificada para lactose, ou se a validade já tivesse passado, o sistema **recusava** na hora.
>
> **Por que importa:** a RDC 658/2022 exige verificar o transporte e a integridade do que chega, qualificar o fornecedor, manter o material em quarentena até a liberação e rastrear cada passo. No legado o parecer da inspeção saía "Aprovado" com as 15 perguntas em branco (DV-EST-004), a validade em branco virava 31/12/2099, o código do lote era alterado ao gravar (DV-EST-001), a quantidade mudava de casa decimal (DV-EST-002) e a conferência aceitava qualquer login (DV-EST-009).

> **Rascunho de 30/12/2026, décimo documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md); fatia 3 da Onda 2a ([proposta](proposta-onda-2a.md)).** Fontes: `fluxo-01-recebimento-quarentena.md` (etapas 2, 4, 5, 6 e 7), `requisitos-lote-e-situacao.md` (AR-LOT-01), `requisitos-qualificacao-de-fornecedor.md` (AR-QUA-01) e os achados do legado citados. Nada foi construído.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-REC-01 |
| Telas | Modelos de checklist do veículo · Inspeção do veículo · Recebimento de material (com conferência, autorização e endereçamento) |
| Versão | 0.1 |
| Data | 30/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 30/12/2026 (D-REC-01 a 07). Fatia 3a (checklist e inspeção do veículo): migração 35 aplicada no Supabase em 30/12/2026 e telas prontas. Fatia 3b (recebimento): migração 36 aplicada no Supabase em 31/12/2026 e tela pronta. Ajustes de desenho na 3b: o lote só é criado na autorização; a solicitação de análise é mínima; a recusa só vale antes da autorização e a inspeção fica consumida |
| Origem do pedido | Responsável, 30/12/2026: "Pode seguir" (fatia 3 da Onda 2a) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 30/12/2026 | Claude | Primeira versão |
| 0.2 | 30/12/2026 | Claude | Decisões aprovadas; fatia 3a construída (migração 35, telas Modelos de checklist e Inspeção do veículo). A inspeção ganhou resposta "não se aplica" e explicação obrigatória para não conformidade |

## 1. Acrônimos e abreviações

| Sigla | Significado |
|---|---|
| RDC | Resolução da Diretoria Colegiada (ANVISA) |
| CQ | Controle da Qualidade |
| RLS | Segurança por linha: cada empresa só vê os seus dados |
| BPF | Boas Práticas de Fabricação |

## 2. Visão geral

### Escopo
- **Dentro:** modelo de checklist do veículo (perguntas), inspeção do veículo com parecer, **recebimento** (cabeçalho, itens e lotes), **conferência**, **autorização**, **endereçamento em quarentena** e a abertura automática da **solicitação de análise**.
- **Fora (decisões D11, D1, D12):** nota fiscal e impostos (o recebimento usa o **documento do fornecedor**, a nota fica como anexo); produto acabado sem Produção (fatia 5, entrada avulsa); etiquetas (fatia 5); amostragem, pesagem, análise e laudo (Controle da Qualidade, Onda 3); amostra de retenção (fatia 6).

### Atores
| Ator | O que faz |
|---|---|
| Portaria / Estoque | Inspeciona o veículo; registra o recebimento |
| Conferente | Confere a quantidade e o documento; assina |
| Autorizador | Autoriza a entrada (pessoa diferente de quem registrou e de quem conferiu) |
| Estoque | Endereça o lote em quarentena |
| Qualidade | Mantém os modelos de checklist; recebe a solicitação de análise |

### Antes e depois
| Hoje (legado) | No iLabs |
|---|---|
| Parecer "Aprovado" com perguntas em branco | Parecer "Aprovado" só com **todas** as perguntas respondidas |
| Checklist reprovado aparecia para vincular ao recebimento | **Reprovado não se vincula**; só aprovado e recente |
| Fornecedor nunca conferido | Recusa fornecedor **não qualificado** para o material (AR-QUA-01) |
| Validade em branco virava 31/12/2099; vencida aceita | Validade **obrigatória** quando o material a controla; **vencida é recusada** |
| Lote e quantidade alterados ao gravar | Grava **exatamente** o digitado |
| Conferência com qualquer login | Função de conferente e **pessoa diferente** de quem registrou |
| Gatilhos de conferência e de local desligados | Tudo conferido **no banco**, em toda gravação |

## 3. Resumo
Três cadastros/registros novos: **modelo de checklist** (lista de perguntas), **inspeção do veículo** (respostas e parecer) e **recebimento** (documento, itens e lotes). O recebimento anda por situações fixas: **registrado → conferido → autorizado → endereçado** (ou **recusado/cancelado**, com motivo). Cada passo só acontece se o anterior estiver certo e é feito por pessoa diferente. Ao endereçar, o lote entra em **quarentena** (AR-LOT-01) e a solicitação de análise é aberta sozinha.

## 4. Fluxo da tela

### Fluxo principal
1. A Qualidade mantém o **modelo de checklist** (perguntas ativas).
2. A portaria faz a **inspeção**: placa, condutor, transportadora, resposta a cada pergunta, parecer.
3. O estoque **registra o recebimento**: fornecedor, documento, inspeção aprovada, itens e lotes (código do fabricante, validade, quantidade, unidade).
4. O conferente **confere** cada lote (quantidade conferida, divergência) e **assina**.
5. O autorizador **autoriza** com assinatura.
6. O estoque **endereça** cada lote em local do almoxarifado; material que exige análise só aceita local de quarentena; a solicitação de análise é aberta.

### Fluxos alternativos e de exceção
| Situação | O que o sistema faz |
|---|---|
| Inspeção reprovada | Não pode ser vinculada; o material **não é recebido** (recebimento recusado com motivo, se já iniciado) |
| Fornecedor não qualificado, lote vencido, validade em branco | Recusa na gravação (M-02, M-03) |
| Quantidade conferida diferente da registrada | **Registra a divergência** com justificativa; a autorização vê a divergência e decide |
| Quem registrou tenta conferir ou autorizar | Recusa (segregação) |
| Tentativa de endereçar antes da autorização | Recusa |
| Material de quarentena em local comum | Recusa no banco |
| Cancelar recebimento já autorizado | Só com motivo, antes do endereçamento; depois, é a movimentação do lote |
| Duas pessoas mexendo no mesmo recebimento | A segunda recebe "mudou desde que você abriu" |

## 5. Telas e campos

### Modelos de checklist
Código, nome, ativo, lista de perguntas (texto, **obrigatória sim/não**, ordem). Modelo em uso não se apaga: inativa-se; alterar o modelo **não altera** inspeções já feitas (a inspeção guarda o texto das perguntas da época).

### Inspeção do veículo
Modelo, data e hora, placa, condutor, documento do condutor, transportadora (pessoa jurídica com papel transportadora), resposta a cada pergunta (conforme / não conforme / não se aplica + observação), parecer (aprovado / reprovado), responsável. **Aprovado** só se todas as perguntas obrigatórias forem respondidas e nenhuma obrigatória estiver "não conforme".

### Recebimento de material
Cabeçalho: fornecedor, transportadora, inspeção aprovada, número e data do documento do fornecedor, almoxarifado de destino, observações. **Itens**: material, lote do fabricante, validade, quantidade, unidade, fabricante. Situação, histórico (quem, quando, por quê). Botões Conferir, Autorizar, Endereçar, Recusar/Cancelar.

## 6. Requisitos funcionais

| Código | Requisito |
|---|---|
| RF-REC-001 | Manter modelos de checklist com perguntas ordenadas e obrigatórias; inativar em vez de apagar |
| RF-REC-002 | Registrar a inspeção do veículo guardando o texto das perguntas da época |
| RF-REC-003 | Calcular o parecer da inspeção no banco (aprovado só com tudo respondido e sem não conformidade obrigatória) |
| RF-REC-004 | Registrar o recebimento com itens e lotes em uma só gravação (tudo ou nada) |
| RF-REC-005 | Exigir inspeção **aprovada**, do dia (prazo parametrizável), ainda **não usada** em outro recebimento |
| RF-REC-006 | Recusar fornecedor/fabricante não qualificado para o material (função `fornecedor_pode_fornecer`, AR-QUA-01) |
| RF-REC-007 | Criar o lote pela função existente `criar_lote` (validade, vencido, quantidade, sequência) |
| RF-REC-008 | Conferir por lote, com divergência registrada e justificada; assinatura eletrônica |
| RF-REC-009 | Autorizar por pessoa diferente de quem registrou e de quem conferiu; assinatura eletrônica |
| RF-REC-010 | Endereçar o lote só em endereço ativo; material que exige análise só em almoxarifado de tipo quarentena |
| RF-REC-011 | Abrir a solicitação de análise automaticamente ao endereçar material que exige análise |
| RF-REC-012 | Manter a situação do recebimento por função de servidor e histórico imutável |
| RF-REC-013 | Listar, consultar e exportar recebimentos (exportação registrada) |
| RF-REC-014 | Avisar na Central de Notificações recebimento parado (sem conferir, autorizar ou endereçar) além de N horas |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-REC-01 | O recebimento só nasce com inspeção do veículo **aprovada** e não vinculada a outro recebimento |
| RN-REC-02 | Fornecedor sem qualificação em vigor para o material que exige análise é recusado |
| RN-REC-03 | Validade vencida é recusada; validade obrigatória quando o material controla validade |
| RN-REC-04 | Quem registra não confere; quem confere não autoriza (segregação de funções) |
| RN-REC-05 | Divergência de quantidade nunca é descartada em silêncio: fica registrada e visível à autorização |
| RN-REC-06 | O lote criado pelo recebimento nasce em **quarentena** se o material exige análise, **aprovado** se não exige (regra do AR-LOT-01) |
| RN-REC-07 | Material que exige análise só é endereçado em almoxarifado de tipo **quarentena** |
| RN-REC-08 | A situação do recebimento só muda por função de servidor, em sequência: registrado → conferido → autorizado → endereçado |
| RN-REC-09 | Cancelar ou recusar exige motivo e fica no histórico; lote já criado vai para **retido** ou é inativado conforme AR-LOT-01 |
| RN-REC-10 | A assinatura vale uma só vez, é do próprio usuário, recente (10 min) e posterior ao passo (mesmo padrão do AR-QUA-01) |

## 8. Governança e segurança

### Requisitos não funcionais
| Código | Requisito |
|---|---|
| RNF-REC-001 | Tabelas com RLS por empresa; só funções gravam |
| RNF-REC-002 | Funções de acesso: `estoque.checklist_veiculo`, `estoque.inspecao_veiculo`, `estoque.recebimento`, `estoque.recebimento_conferir`, `estoque.recebimento_autorizar`, `estoque.recebimento_enderecar` (cada uma consultar/incluir/alterar/imprimir/histórico) |
| RNF-REC-003 | Histórico imutável (nem pelo dono do banco), auditoria por gatilho |
| RNF-REC-004 | Conferência e autorização com assinatura eletrônica (`assinar_registro`) |
| RNF-REC-005 | WCAG AA nas telas |

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | Inspeção do veículo reprovada ou não encontrada: o material não pode ser recebido. |
| M-02 | «{fornecedor}» não está qualificado para «{material}». |
| M-03 | Lote «{lote}» vencido em {data}: não pode ser recebido. |
| M-04 | Responda todas as perguntas obrigatórias antes de aprovar a inspeção. |
| M-05 | Quem registrou o recebimento não pode conferi-lo. |
| M-06 | Quem conferiu não pode autorizar o recebimento. |
| M-07 | O recebimento mudou desde que você abriu a tela. Atualize e confira. |
| M-08 | Este material exige análise: só pode ser endereçado em almoxarifado de quarentena. |
| M-09 | Assine com a sua senha antes de confirmar. |

## 10. Rastreabilidade e auditoria
Cada mudança de situação grava quem, quando e por quê no histórico imutável; as assinaturas ficam ligadas ao passo; a auditoria geral registra inclusão e alteração; exportações ficam registradas (ação X). A inspeção guarda as perguntas da época.

## 11. Riscos operacionais (estresse)
| Risco | Proteção |
|---|---|
| Mesma inspeção usada em dois recebimentos | Vínculo único no banco |
| Duas pessoas conferem ao mesmo tempo | Numeração da conferência/versão esperada |
| Recebimento sem itens ou com item sem quantidade | Recusa na gravação |
| Fornecedor desqualificado depois do registro, antes da autorização | A autorização **reconfere** a qualificação |
| Falha no meio da gravação | Tudo ou nada (uma só transação) |
| Troca do modelo de checklist depois da inspeção | Texto das perguntas copiado na inspeção |

## 12. Casos de teste (resumo)
CT-REC-001 a 030, entre eles: checklist com pergunta em branco não aprova (DV-EST-004); reprovado não vincula; recebimento sem inspeção recusado; fornecedor não qualificado recusado; validade em branco e vencida recusadas; código do lote e quantidade gravados exatamente (DV-EST-001/002); quem registra não confere; quem confere não autoriza; divergência registrada; assinatura reutilizada recusada; endereçamento de material de análise em local comum recusado; solicitação de análise aberta sozinha; recebimento de outra empresa invisível; histórico imutável; exportação registrada; aviso de recebimento parado.

## 13. Conclusão da análise

### O que fazer com as telas e tabelas do legado
Não copiar a tela única de recebimento por nota (fiscal misturado ao físico). Separar: **inspeção**, **recebimento**, **conferência/autorização** e **endereçamento**. Sem herdar os gatilhos desligados nem a data 31/12/2099.

### Decisões e pendências (padrão proposto; o cliente confirma na implantação)
| Código | Decisão | Padrão proposto |
|---|---|---|
| D-REC-01 | **Dividir a fatia 3 em duas entregas**: 3a Checklist e Inspeção do veículo; 3b Recebimento (registro, conferência, autorização, endereçamento) | Sim: cada uma com migração, testes e "Autorizo aplicar" |
| D-REC-02 | Prazo de validade da inspeção para vincular ao recebimento | 24 horas (parâmetro `validade_inspecao_veiculo_horas`) |
| D-REC-03 | Autorização exige **pessoa diferente** de quem registrou **e** de quem conferiu | Sim |
| D-REC-04 | Divergência de quantidade: registra e a autorização decide (aceita com justificativa ou recusa) | Sim; tolerância automática fica fora |
| D-REC-05 | Recebimento por **documento do fornecedor** (número/data), nota fiscal como anexo (D11) | Sim |
| D-REC-06 | Aprovação prévia da Qualidade antes do recebimento (etapa 3 do fluxo) | Fora desta fatia; marca fica no material para depois |
| D-REC-07 | Endereço completo (rua/coluna/andar) | Usa os endereços já cadastrados do almoxarifado; a balança e a amostragem ficam no CQ |

### Pronto para virar HU?
Ainda não: aguarda as decisões D-REC-01 a 07.

## 14. Pontos de atenção

### O que a norma espera destas telas
RDC 658/2022: verificação do transporte e da integridade da carga, qualificação do fornecedor, quarentena até a liberação, identificação e rastreabilidade do lote. Guia 33/2020: assinatura e segregação de funções.

### Achados desta análise
- **DV-EST-004** parecer aprovado sem respostas → corrigido (RF-REC-003).
- **DV-EST-001 / DV-EST-002** lote e quantidade alterados → corrigido (RF-REC-007).
- **DV-EST-009** conferência com qualquer login → corrigido (RN-REC-04).
- Validade em branco → 31/12/2099 → corrigido (RN-REC-03).
- Gatilhos de conferência e de local desligados → toda regra no banco.
