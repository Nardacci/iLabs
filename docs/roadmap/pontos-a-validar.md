# Pontos a validar: todas as perguntas das fichas, por área

**Reunidos em 30/11/2026, de forma automática, a partir da seção "Pontos a validar com a área" de cada uma das 32 fichas de fluxo.** São **233 perguntas**. Este documento **não tem conteúdo novo**: serve para levar às reuniões, uma área por vez. Quem responde cada grupo está indicado no título. Cada pergunta tem um código (por exemplo `14d-3` = ficha 14d, pergunta 3) para você anotar a resposta no chat e eu atualizar a ficha.

> **Atenção (decisão de 22/11/2026):** **não há áreas da empresa para consultar** (o sistema é feito para um cliente futuro). Por isso esta lista serve para **a implantação com o cliente**; enquanto isso, valem as **propostas** do documento "Como decidir quando não há área para perguntar". Quem responde cada grupo (títulos abaixo) é o **papel que o cliente terá**.

## Resumo por área

| Quem responde | Fichas | Perguntas |
|---|---|---|
| Administrador do sistema e Qualidade (acesso e cadastros) | 2 | 14 |
| Estoque e Compras (com a Qualidade quando tocar a liberação do lote) | 9 | 58 |
| Controle da Qualidade | 3 | 23 |
| Garantia da Qualidade | 5 | 37 |
| Garantia da Qualidade (controle de documentos) | 2 | 13 |
| Produção (com a Qualidade) | 5 | 39 |
| Comercial (com a Qualidade e Assuntos Regulatórios) | 3 | 24 |
| Assuntos Regulatórios | 2 | 16 |
| Produção e Garantia da Qualidade | 1 | 9 |
| **Total** | **32** | **233** |

## Antes das reuniões: textos que precisamos pedir à Qualidade

Várias perguntas dependem de documentos que **não estão no repositório**. Sem eles, a resposta fica em aberto:

1. **Lei 11.903/2009 (com a Lei 14.338/2022) e a regulamentação do SNCM** (identificador único de medicamento e declaração à ANVISA): fichas 16a e 16b. **Lido em 22/11/2026: a Lei 14.338/2022 mudou o modelo (mapa de distribuição por lote e destinatário) e a RDC 157/2017 consta como revogada; falta conferir o ato revogador e ler eventual regulamentação do mapa.**
2. **RDC 430/2020** (Boas Práticas de Distribuição): licença sanitária e responsável técnico do cliente, ficha 15a.
3. **Instrução normativa das amostras de retenção e de referência** (prazo e quantidade de guarda): ficha 7.
4. **Norma de registro de medicamentos** (texto que proíbe vender sem registro válido e prazos de revalidação): ficha 13e.
5. **Farmacopeia e normas específicas** (limites de água e de ambiente): ficha 11a.
6. **Regulamento de estabilidade** (condições padronizadas dos estudos): ficha 11b.

A lista vem do documento "O que a norma diz", seção final, e das fichas 15a, 16a e 16b.

## Principal: responde Administrador do sistema e Qualidade (acesso e cadastros)

### Ficha P1 · Acesso e assinatura

- **P1-1** **Duas etapas para administradores:** hoje só obrigatória para quem aprova; incluir os administradores?
- **P1-2** **Administrador sem poder de aprovar:** numa empresa nova com uma só pessoa, ninguém aprova até existir um segundo perfil. Aceitável?
- **P1-3** **Bloqueio por tentativas:** 5 erros em 15 minutos e bloqueio de 15 minutos são adequados? Quem desbloqueia e com que motivo?
- **P1-4** **Validade do convite:** 48 horas bastam?
- **P1-5** **Troca periódica de senha:** algum procedimento da empresa exige? Se sim, vira parâmetro por empresa, desligado por padrão.
- **P1-6** **Mais de um perfil:** as permissões se **somam**, ou a pessoa escolhe o perfil ativo na sessão? (O caso `CT-PRI-052` do legado trata da soma.)
- **P1-7** **Inatividade:** 10 minutos servem para todos os módulos, inclusive o laboratório, onde a digitação de resultado pode demorar?
- **P1-8** **Motivo mínimo:** 5 caracteres bastam como piso para qualquer decisão que exige motivo?

### Ficha P2 · Cadastros-base e ordem de cadastro

- **P2-1** **Estrutura organizacional:** a empresa tem mais de uma planta ou prédio? Quantos níveis a árvore precisa ter hoje?
- **P2-2** **Empresa com vários papéis:** o mesmo CNPJ pode ser fornecedor e cliente ao mesmo tempo? Há restrição por papel?
- **P2-3** **Material e produto:** o produto (medicamento) é sempre um material, ou há produto sem material (por exemplo, produto em desenvolvimento)?
- **P2-4** **Inativar com dependentes:** ao inativar um cadastro em uso (por exemplo, um local com saldo), o sistema **bloqueia**, **avisa** ou deixa inativar e mantém o uso antigo?
- **P2-5** **Carga inicial:** a implantação carrega os dados por planilha uma única vez, ou a importação fica aberta para uso contínuo?
- **P2-6** **Calibração do equipamento de medição:** os intervalos e a tolerância são da empresa? Quem registra o resultado da calibração?

## Estoque: responde Estoque e Compras (com a Qualidade quando tocar a liberação do lote)

### Ficha 1 · Recebimento e quarentena

- **1-1** **Ordem exata de conferência e autorização** (o fluxo da equipe diz "aprovação antes"; o código autoriza depois do cadastro).
- **1-2** **Quando exigir aprovação prévia** para receber (por tipo de material? por fornecedor?).
- **1-3** **Divergência de quantidade:** como registrar entrega a menor ou a maior (hoje só bloqueia).
- **1-4** **Quem é o "revisor"** (a função "48 CQ - Chefe de Subdivisão" tem número fixo no código) e se há **pessoa designada** para liberar (RDC 658/2022, art. 8º, XV).
- **1-5** A **balança** precisa ter calibração válida para pesar?
- **1-6** **Fiscal:** entra já nesta fatia (nota fiscal na entrada) ou a entrada é só por documento do fornecedor?

### Ficha 2 · Compras e fornecedor

- **2-1** **Recusar ou exigir decisão registrada:** o recebimento de fornecedor não qualificado é **bloqueado sempre**, ou a Garantia da Qualidade pode **autorizar uma exceção** com assinatura e motivo (por exemplo, uma compra emergencial)?
- **2-2** **Qualificação por quê:** por **fornecedor + material**, por **fabricante + material**, ou por fornecedor apenas? (O modelo ideal diz "por material"; o legado era por entrega.)
- **2-3** **Critérios:** quais perguntas, qual **nota de corte**, qual **validade** da qualificação e do que depende (risco do material).
- **2-4** **Auditoria de fornecedor:** quais tipos (documental, questionário, no local) e **quem** faz.
- **2-5** **Compras fica no sistema?** A curva ABC, a análise do estoque e o pedido de compra são parte do sistema completo, como Kits foi retirado? (Se ficarem, a Parte B segue como está; se saírem, só a Parte A permanece.)
- **2-6** **Mudança de fabricante ou de fornecedor** exige requalificação? (O legado lista "mudança de fornecedor" como tipo de desvio, mas nada a ligava.)
- **2-7** **Quem aprova:** só a Garantia da Qualidade, ou o Controle da Qualidade também para certos materiais?

### Ficha 4 · Reprovado, reanálise e revalidação

- **4-1** **Destino final do reprovado:** devolução ao fornecedor, destruição ou os dois? Quem assina? Existe documento (termo de destruição)?
- **4-2** **Prazo e regra da reanálise:** por tipo de material? Quem define? O que **bloqueia** (a reanálise vencida bloqueia o uso, como a validade vencida)?
- **4-3** **Revalidação:** vale para qualquer material, ou só para alguns? Quantas vezes pode ser feita? Quem decide a nova validade?
- **4-4** **Material de produção reprovado:** o aviso "lote de produção reprovado" ganha um caminho próprio (retrabalho ou descarte)?
- **4-5** **Reanálise de lote em uso:** o lote fica **bloqueado inteiro** ou só o saldo ainda não usado?
- **4-6** **Quarentena na movimentação comum:** a lista de movimentação de material deve mostrar lote em quarentena (`DV-EST-033`)? A proposta é não mostrar.

### Ficha 5 · Movimentação interna

- **5-1** **Um endereço guarda só um material?** (O legado exigia; confirmar se vale para todos, ou se há endereço de vários materiais, como prateleira comum.)
- **5-2** **Capacidade:** é regra que **bloqueia** ou **aviso**? Quem pode ultrapassar?
- **5-3** **Estorno:** quem pode, em quanto tempo, e para que tipos de movimentação?
- **5-4** **Movimentação de lote em reanálise ou bloqueado:** só consulta, ou também movimenta (por exemplo, levar para a quarentena)?
- **5-5** **Item controlado (Portaria 344):** a movimentação exige **assinatura** e **segunda pessoa**?
- **5-6** **Movimentação entre almoxarifados** (de uma unidade da empresa para outra): é a mesma tela ou uma **transferência** com envio e recebimento?
- **5-7** **Inventário** e movimentação: durante a contagem, o endereço fica **congelado**?

### Ficha 6 · Pedir, separar e entregar o material

- **6-1** **Lote que vence primeiro:** ~~obrigatório ou recomendado?~~ **Decidido pelo responsável em 22/11/2026: não é obrigatório.** O sistema **sugere** o lote que vence primeiro e **aceita outro**, registrando a escolha (parâmetro por empresa para exigir justificativa). A norma só manda girar o estoque e proíbe usar material vencido ou não liberado (arts. 159 e 189).
- **6-2** **Aprovação:** vale **sempre**, só para certos almoxarifados (como hoje) ou **por tipo e por valor**? Quem aprova pode ser da mesma área de quem pediu?
- **6-3** **Reserva:** o pedido **reserva** o lote desde a aprovação ou só desde a separação?
- **6-4** **Diferença de pesagem:** qual é o limite por subgrupo? Vale para todos os tipos de pedido ou só para produção?
- **6-5** **Pedido de produção:** nasce **da ordem de produção** (como o código sugere) ou também pode ser aberto no Estoque?
- **6-6** **Situações do pedido:** a ordem exata entre separada, atendida, fechada e finalizada (e se "fechada" e "finalizada" são a mesma coisa).
- **6-7** **Cancelamento de atendimento já entregue:** é permitido? Gera **devolução** ([fluxo 8](fluxos-do-legado.md)) ou estorno?

### Ficha 7 · Guardar as amostras do CQ

- **7-1** **Prazo de guarda:** a **IN 139/2022** (lida pela orientação da ANVISA de 15/02/2023, não pelo texto integral) fixa, no art. 10, **pelo menos um ano depois da data de validade do lote**, para referência e retenção do produto acabado; para **soluções parenterais de grande volume** e **concentrados para hemodiálise** são **30 dias** depois da validade. Na **matéria-prima**, a guarda vai **até a validade dela**, mesmo que vença antes do produto (art. 11, parágrafo único). O sistema guarda o prazo **por produto**, com **mínimo da norma** que não se pode reduzir. Falta só conferir o texto integral.
- **7-2** **Saída antes do prazo:** é **proibida** ou permitida **com justificativa assinada** pela Qualidade? Quem assina?
- **7-3** **Motivos de saída:** consumo em análise, descarte e devolução bastam? Descarte precisa de **termo** e testemunha?
- **7-4** **Estabilidade:** quem define os **pontos** e as condições? O acompanhamento nasce **na entrada** ou depois da **regra de estabilidade** aprovada?
- **7-5** **Amostra de referência e de retenção** do **medicamento acabado** e da **matéria-prima**: as duas seguem o mesmo fluxo? (Orientação da ANVISA sobre a IN 139/2022: a **quantidade** é a de **duas análises completas** e vale também para matéria-prima e material de embalagem (art. 13); a retenção pode **substituir** a referência se tiver todos os lotes de embalagem representados (arts. 5º e 12); a referência fica só na **embalagem primária**; o **importador** guarda só a retenção. O sistema deve registrar **o tipo da amostra, a quantidade e os lotes de embalagem representados**.)
- **7-6** **Amostra do CQ que sai pelo pedido do CQ** (ficha 6): passa pela pesagem como as demais (`DV-EST-032`)?

### Ficha 8 · Devolução e entradas

- **8-1** **Sobra devolvida da produção:** precisa de **análise** antes de ser usada de novo (por exemplo, embalagem aberta) ou volta direto ao saldo?
- **8-2** **Produto acabado:** o lote **nasce sempre** da ordem de produção, ou pode haver **entrada sem ordem** (importação, terceirizado)? Se pode, quem autoriza?
- **8-3** **Entrada de produção de serviço:** quando é usada (produção terceirizada?) e o que são os custos **FR170** e **FR180**?
- **8-4** **Devolução de material:** de quem (cliente, outra unidade)? O lote devolvido volta **à quarentena** sempre?
- **8-5** **Entrada avulsa:** quais motivos existem de fato e quem os pode usar? Vale para **material de produção**?
- **8-6** **Tipo de análise do produto acabado:** é o mesmo da matéria-prima ou tem regras próprias (`DV-EST-026`)?

### Ficha 9 · Remessa e expedição

- **9-1** **GMM:** o que significa a sigla, e a remessa por guia ainda é usada?
- **9-2** **Saída por nota fiscal:** é o caminho de **venda** (módulo Comercial) ou só de remessas especiais? Quem emite a nota?
- **9-3** **Rastreabilidade:** a remessa liberada **deve chegar** ao módulo Rastreabilidade para o **envio à ANVISA**? Ou o IUM é digitado à parte? (`DV-EST-072`)
- **9-4** **Lote vencido e FEFO:** a remessa só aceita lote **na validade** e o que vence primeiro? Há exceção para **devolução ao fornecedor** de lote vencido ou reprovado?
- **9-5** **Estorno:** é permitido depois de o material sair? Até quando? Quem assina?
- **9-6** **Remessa de kit:** o kit ainda existe? (Decisão do responsável: **não existe mais**, o que tira os defeitos `DV-EST-058` e `121` do iLabs.)

### Ficha 10 · Inventário

- **10-1** **Segregação:** contar, justificar e apurar precisam ser **três pessoas diferentes**? Ou duas bastam (quem conta ≠ quem apura)?
- **10-2** **Contagem cega:** o contador **pode ver** o saldo do sistema, ou a contagem deve ser cega?
- **10-3** **Limite de divergência:** a partir de quanto o ajuste **exige aprovação da Qualidade**? Muda por tipo de material (controlado, matéria-prima, produto acabado)?
- **10-4** **Frequência:** o inventário é por **rotação** (cíclico) ou geral? Quem agenda?
- **10-5** **Ajuste de lote em quarentena, reprovado ou vencido:** entra no inventário? Como é tratado?
- **10-6** **Estorno de ajuste:** é permitido depois de processado? Até quando? Quem assina?
- **10-7** **Carga inicial de saldo:** o primeiro saldo do cliente entra por **inventário** ou por entrada avulsa?

## Controle da Qualidade: responde Controle da Qualidade

### Ficha 3 · Regras de amostragem, análise e laudo

- **3-1** **Plano de amostragem:** qual critério (raiz de N + 1, por número de volumes, outro) por tipo de material, e se haverá **plano estatístico** no sistema.
- **3-2** **Versão da regra:** quem aprova (chefe do CQ, Garantia da Qualidade), e o que fazer com **análises em andamento** quando a regra muda.
- **3-3** **Resultado fora do limite:** abre **investigação** na hora (trava 10 do modelo ideal) ou só marca? Quem investiga?
- **3-4** **Teor:** em quais materiais é obrigatório.
- **3-5** **Reanálise e retenção:** prazos e quem decide; quando o lote **vence antes do laudo**.
- **3-6** **Padrões de referência:** como controlam hoje (lote, validade, uso).
- **3-7** **Equipamento na análise:** é obrigatório registrar por ensaio? A calibração vencida **impede** o registro?
- **3-8** **Cancelar depois do laudo:** realmente nunca? Quem pode **reabrir** um laudo, e como?
- **3-9** **Ambiente e água** usam esta mesma sequência? (Pelo legado, a digitação de ambiente e água tinha defeitos próprios, `DV-CQ-008` e `009`; o fluxo de água e ambiente é uma ficha à parte.)

### Ficha 11a · Água e ambiente

- **11a-1** **Frequência:** como a empresa garante hoje a frequência de coleta (planilha, procedimento)? Muda por ponto e por classe de sala?
- **11a-2** **Limites:** quais os **limites de alerta e de ação** por tipo de água e por classe de sala? Quem os define e os aprova?
- **11a-3** **Resultado acima do limite de ação:** abre **desvio** automaticamente? Bloqueia o ponto ou a sala até a investigação?
- **11a-4** **Validade do laudo de água e de ambiente:** quanto tempo o laudo autoriza o uso?
- **11a-5** **Produção:** deve **consultar** o laudo do CQ para liberar o ponto, ou o controle dela continua à parte? Se continua, de quem é a decisão final?
- **11a-6** **Condições da sala na coleta:** quais registrar (sala vazia, fluxo, ar, em atividade e outras)?
- **11a-7** **Reanálise e coleta repetida** de água: quando se repete e quem autoriza (`DV-CQ-056`: a reanálise cancelava a solicitação de origem)?

### Ficha 11b · Estabilidade

- **11b-1** **Protocolo:** quais campos a empresa quer na regra (condição, métodos, critérios de aceitação, número de lotes)? O protocolo já existe em documento à parte?
- **11b-2** **Cobertura:** ao menos **um lote por ano** de cada produto entra no programa? Quem confere? Hoje o sistema não confere.
- **11b-3** **Tempos:** as datas de cada tempo contam **da entrada do lote** ou **da fabricação**? E os tipos de estudo (acelerado, longa duração, acompanhamento, prateleira) valem para todo produto?
- **11b-4** **Resultado fora da especificação:** abre **investigação** e **comunicação** automaticamente? Quem decide manter o produto no mercado?
- **11b-5** **Quem conclui:** a função de estabilidade é de **uma pessoa** ou **de um grupo**? Precisa de segunda assinatura?
- **11b-6** **Câmaras:** a **qualificação** das câmaras de estabilidade entra neste fluxo ou é do módulo de equipamentos?
- **11b-7** **Interrupção:** em que casos (produto retirado do mercado, lote descartado) e quem autoriza?

## Garantia da Qualidade: responde Garantia da Qualidade

### Ficha 13a · Treinamento

- **13a-1** **Nota mínima:** qual a nota que torna o treinando "suficiente"? A mesma para todos os treinamentos, ou por tipo?
- **13a-2** **Bloqueio da tarefa:** o treinamento vencido ou pendente **bloqueia** a tarefa, ou só **avisa**? Há exceções (supervisão, tarefa urgente)?
- **13a-3** **Aviso de vencimento:** com quantos dias de antecedência, e para quem (a pessoa, a chefia, a Qualidade)?
- **13a-4** **Programa de treinamento:** quem **aprova** o programa (responsável da Produção, do CQ, da Qualidade)?
- **13a-5** **Treinamento externo:** o certificado externo substitui a avaliação interna? Quem confere a instituição?
- **13a-6** **POP novo:** o treinamento é **obrigatório antes** de o documento entrar em vigor, ou pode ocorrer **depois**, com prazo?
- **13a-7** **Instrutor:** qualquer profissional pode ser instrutor? É conferido por função ou por designação em cada turma (hoje, pelo nome)?

### Ficha 13b · Desvios e CAPA

- **13b-1** **Retenção do lote:** o desvio aberto **bloqueia** o lote até a contenção, ou só **avisa**? Quem libera?
- **13b-2** **Classificação de risco:** quando fazer (na pré-avaliação ou no CAPA) e quais níveis (crítico, maior, menor) exigem o quê?
- **13b-3** **Aprovação do plano:** quem aprova o plano **antes** da execução? É a mesma pessoa que monitora?
- **13b-4** **Eficácia:** com quantos dias depois de concluir a ação se verifica? Quem verifica?
- **13b-5** **Erro humano como causa:** exige **justificativa e plano de treinamento** (a ficha 13a)?
- **13b-6** **Abrangência:** o desvio de um lote **alcança outros lotes** do mesmo produto ou material? Quem decide?
- **13b-7** **Reprovar o plano:** volta ao plano, à CAPA ou ao desvio? Quantas vezes pode?
- **13b-8** **Desvio vindo da auditoria:** a auditoria "não conforme" abre o desvio automaticamente (ficha 13d)?

### Ficha 13c · Controle de mudanças

- **13c-1** **Liberação:** a Qualidade pode aprovar com uma área "não aceito"? Em que condição (justificativa, comitê)?
- **13c-2** **Recusa da solicitação:** quem pode recusar? Precisa de justificativa **assinada**?
- **13c-3** **Eficácia:** com quantos dias depois de finalizar o plano se verifica? Quem verifica?
- **13c-4** **Plano:** quem aprova o plano **antes** da execução? É a mesma pessoa que o escreve?
- **13c-5** **Mudança temporária:** o que acontece na validade: encerra, exige prorrogação com nova avaliação ou só avisa?
- **13c-6** **Produto e lote:** a mudança de produto exige **qual lote** (o primeiro fabricado depois da mudança)? A Produção informa?
- **13c-7** **Validação e qualificação:** a mudança deve **exigir validação** ou qualificação (hoje, só protótipo na GQ)?
- **13c-8** **Documentos:** a mudança lista os **documentos a revisar** e só se conclui com eles em vigor?

### Ficha 13d · Autoinspeção e auditoria

- **13d-1** **Independência:** o inspetor **não pode ser de nenhuma pessoa da área auditada**, ou só do **responsável**? Quem pode auditar quem?
- **13d-2** **Coordenador:** a auditoria exige um **coordenador**? Quem?
- **13d-3** **Tipos:** além de autoinspeção de rotina, completa, específica e auditoria interna, há **auditoria de fornecedor** e **auditoria externa** (cliente, ANVISA)?
- **13d-4** **Qualificação das perguntas:** crítico, maior e menor, ou outra classificação? O resultado depende dela?
- **13d-5** **Reabertura:** quem pode reabrir uma avaliação, até quando e com qual justificativa?
- **13d-6** **Desvio da auditoria:** todo "não conforme" abre desvio, ou só os **críticos e maiores**?
- **13d-7** **Frequência:** quem **acompanha o programa anual**? O sistema deve avisar a autoinspeção a vencer?

### Ficha 13e · Assuntos regulatórios

- **13e-1** **Duas listas ou uma:** obrigações regulatórias (licenças, certificados) e registro de produto são **a mesma tela** ou **duas**? Quem cuida de cada uma?
- **13e-2** **Registro e produção:** o registro **indeferido ou vencido** bloqueia a **produção**, a **venda**, ou só avisa? E o produto **em exigência**?
- **13e-3** **Aviso:** com quantos dias de antecedência do prazo e da validade, e para quem?
- **13e-4** **Check-list:** o envio à ANVISA **só com todos os documentos concluídos**? Quem assina o envio?
- **13e-5** **Exigência da ANVISA:** tem **prazo de resposta**? Quem acompanha? (A tela do legado estava quebrada.)
- **13e-6** **Mudança regulatória:** toda mudança com item "regulatórios" **abre uma obrigação**? Quem decide?
- **13e-7** **Lote piloto e HMP:** têm fluxo próprio (protótipo no legado) ou seguem o mesmo?

## Controle de Documentos: responde Garantia da Qualidade (controle de documentos)

### Ficha 12a · Ciclo do documento

- **12a-1** **Tipos sem aprovação:** algum tipo de documento **pode** ir à vigência sem aprovação (por exemplo, formulário)? Se pode, quem autoriza esse tipo?
- **12a-2** **Quem aprova:** a pré-aprovação e a aprovação são **duas pessoas** sempre? O **autor** pode ser aprovador de outro documento do mesmo setor?
- **12a-3** **Emissão e validade:** a emissão é a **data da aprovação** ou da **vigência**? A validade vem **do tipo**? Pode ser alterada, com justificativa?
- **12a-4** **Ciclo básico (Arquivos e Modelos):** os modelos e arquivos **precisam** do ciclo completo? Quais tipos usam o ciclo básico, que põe o documento **em vigor ao salvar**?
- **12a-5** **Treinamento:** o documento só entra em vigor com o treinamento concluído, ou o treinamento **pode vir depois**?
- **12a-6** **Obsolescência:** quem pode obsoletar? A justificativa é obrigatória? Obsoleta também as **cópias**?
- **12a-7** **Nova revisão sem aprovação:** é permitida? O que acontece com o vigente enquanto a nova espera aprovação (hoje, segue vigente)?

### Ficha 12b · Cópias, documento externo e legado

- **12b-1** **Cópias em papel:** a empresa ainda distribui cópia em papel, ou todo uso é pela tela? Se distribui, **quem recolhe** e como comprova?
- **12b-2** **Marca d'água:** o texto "Cópia controlada, impressão não autorizada" é o desejado? Vale para a **cópia não controlada**?
- **12b-3** **Documento externo:** precisa de **análise de aceitação** antes do uso? Quem faz? Quais externos entram (normas, bulas, certificados)?
- **12b-4** **Documento legado:** a carga dos documentos **anteriores ao sistema** é **uma só vez**, na implantação? Depois, a tela deve **fechar**? O **original assinado** fica anexado?
- **12b-5** **Quem põe em vigor o legado:** só a Qualidade? Com senha?
- **12b-6** **Arquivos e Modelos (ciclo básico, fora do menu):** a empresa usa? Se usa, quais tipos? (O código põe o documento **em vigor ao salvar** e **tira o anterior de uso** ao criar a nova revisão.)

## Produção: responde Produção (com a Qualidade)

### Ficha 14a · Preparação

- **14a-1** **Frequência:** de quanto em quanto tempo cada sala, equipamento e instrumento precisa de limpeza, calibração e análise? Muda por tipo?
- **14a-2** **Resultado da análise:** qual resultado **bloqueia** a sala ou o ponto de água? Quem define os **limites**?
- **14a-3** **Calibração reprovada:** o que acontece com o que **foi produzido** desde a última calibração boa (rastrear lotes)?
- **14a-4** **Exceção:** quem pode **autorizar** o uso de um item pendente? Em que caso?
- **14a-5** **Água e ambiente:** a análise da Produção e a do CQ são **a mesma coisa**? Quem é o dono do dado?
- **14a-6** **Calendário de pessoal:** para que serve na prática (escala, bloqueio de tarefa)?
- **14a-7** **Limpeza entre lotes:** qual **tempo máximo** entre a limpeza e o uso do equipamento (a validade da limpeza)?

### Ficha 14b · Produto, fórmula e ordem

- **14b-1** **Fórmula:** quem **aprova** a fórmula (e a mudança dela)? A mudança de fórmula **sempre** passa pela GQ?
- **14b-2** **Lote padrão:** um lote padrão por **tamanho de lote** e por **produto**? Quando o lote padrão é **substituído**, o antigo ainda vale para ordens abertas?
- **14b-3** **Ordem de produção:** quem **elabora**, **aprova**, faz a **análise crítica** e a **GQ**? São pessoas ou funções?
- **14b-4** **Modelo do registro (XML):** quem **monta e aprova** o modelo (o Gerador de OPE, módulo OPE)? Ele pode mudar durante uma produção?
- **14b-5** **Registro do produto vencido:** impede **pedir** a produção, **iniciá-la**, ou só **vender**? ([ficha 13e](fluxo-13e-assuntos-regulatorios.md))
- **14b-6** **Insumo:** os controles de lote, validade e quarentena ficam no **item do Estoque** ou no **insumo da Produção**? Qual manda?
- **14b-7** **Demandas:** ainda se usam? Ligam ao **Comercial**?
- **14b-8** **Em migração:** a configuração que **desliga a trava do produto** deve existir? Quem pode ligá-la, por quanto tempo?

### Ficha 14c · Autorização, início e final

- **14c-1** **Quem autoriza cada área?** O Estoque autoriza a parte do Estoque, o CQ a do CQ, a GQ a da GQ? Ou é a Produção quem marca em nome deles?
- **14c-2** **Área que nega:** a produção **pode** ser autorizada assim mesmo? Em que caso e com quem aprovando?
- **14c-3** **Item pendente** (equipamento, sala): quem pode **autorizar a exceção** e como se registra o **desvio**?
- **14c-4** **Número de lote:** quem define o **formato**? A **validade** conta da **fabricação** ou da **liberação**?
- **14c-5** **Quarentena do produto acabado:** o produto entra no Estoque **antes** ou **depois** da liberação? (Pela norma, art. 220, em quarentena até a liberação final.)
- **14c-6** **Pessoa Delegada:** quem é na empresa? É a mesma que **reconcilia**? A liberação é feita **no sistema** ou no papel?
- **14c-7** **Rendimento:** qual a **faixa aceitável** por produto? Fora dela, abre **desvio**?
- **14c-8** **Reabertura** de final, reconciliação e liberação: **quem pode** e **com qual justificativa**?
- **14c-9** **Reprovação do lote:** **o que acontece** com o produto já enviado ao Estoque (retém, descarta, retrabalha)?

### Ficha 14d · Registro de lote

- **14d-1** **Limites de especificação:** quem os define e **onde ficam** (no modelo do registro, no cadastro do produto, na Qualidade)? **Mudam por lote**?
- **14d-2** **Assinatura:** **todo** campo crítico exige assinatura de executor **e** de conferente, ou só alguns? Quem pode ser conferente?
- **14d-3** **Análise do CQ em processo reprovada:** **ninguém** pode liberar a etapa seguinte, ou pode, **com investigação e aprovação da Qualidade**? Quem decide?
- **14d-4** **Correção de campo assinado:** **quem aprova**? Há **prazo** para corrigir?
- **14d-5** **Rascunho:** deve existir? Se existir, **não pode aparecer como registro concluído** na impressão.
- **14d-6** **Pesagem:** vale **só a do Estoque** ou também a da Produção? A **segunda verificação** (art. 193) é de quem?
- **14d-7** **Horas e insumos extras:** qual a regra de **aprovação** e de **motivo**?
- **14d-8** **Nome de produto no código** ("Glibenclamida"): como ficam **os produtos novos** sem programador?

### Ficha 14e · Terceirização e validade da ordem de produção

- **14e-1** **Terceirização:** a empresa terceiriza hoje alguma etapa? Quais (esterilização, análise, embalagem)? Se não, a tela **deve existir**?
- **14e-2** **Contrato e qualificação:** onde ficam hoje? Quem **confere** antes de terceirizar?
- **14e-3** **Registro do terceiro:** como o relatório do terceiro **entra no caderno do lote** e **quem o revisa**?
- **14e-4** **Validade do lote:** a empresa **altera** a validade de um lote já fabricado? Em que caso, e **com qual prova**?
- **14e-5** **Aprovadores:** quem **confirma** e quem **aprova** a nova validade? Podem ser a mesma pessoa que **pediu**?
- **14e-6** **Tela fora do menu:** ainda é usada? Ou o pedido de validade **deve ser retirado** do iLabs?
- **14e-7** **Pedido reprovado:** a validade **nunca** muda se uma decisão é desfavorável?

## Comercial: responde Comercial (com a Qualidade e Assuntos Regulatórios)

### Ficha 15a · Cliente e cadastros de venda

- **15a-1** **Autorização do cliente:** onde a empresa confere hoje a licença sanitária e o responsável técnico de quem compra? Quem **confere**?
- **15a-2** **Tipos de cliente:** quais existem (hospital, distribuidor, governo, farmácia)? A regra de venda **muda** conforme o tipo?
- **15a-3** **Tipo de fornecimento:** a regra do "primeiro vínculo" e a do "qualquer vínculo" são **intencionais**? O que o **número 3** (lista inteira do Principal) tenta resolver?
- **15a-4** **Convênio:** tem **prazo**? Quem **aprova**? O que acontece quando o **limite** acaba?
- **15a-5** **Preço:** quem pode alterar? Precisa de **vigência**? Há **preço por contrato**?
- **15a-6** **Pregão:** a empresa participa de pregões? Ele deve **virar cotação** automaticamente?
- **15a-7** **Histórico:** quem pediria o histórico de uma alteração de preço ou de endereço, e **por quanto tempo** deve ser guardado?
- **15a-8** **Licença do cliente (RDC 430/2020):** as Perguntas e Respostas da ANVISA dizem que só se fornece a empresa **licenciada e autorizada**; o **texto da norma** não foi lido, e vale confirmar se ela se aplica ao **fabricante que vende direto**.

### Ficha 15b · Cotação, requisição e reserva

- **15b-1** **Certificação da Pessoa Delegada:** onde acontece hoje? Quem é a Pessoa Delegada? O lote só entra no estoque comercial **depois** dela?
- **15b-2** **Validade mínima:** quantos dias os clientes exigem? Varia por cliente, por convênio ou por compra pública?
- **15b-3** **Cotação:** ela **reserva** produto ou é só uma proposta de preço? Tem **prazo de validade**?
- **15b-4** **Reserva:** quanto tempo uma reserva pode ficar parada? Quem a **libera** se o cliente desiste?
- **15b-5** **Falha de reserva:** o que o vendedor faz hoje quando a requisição não aparece para faturar? Alguém acompanha as requisições paradas?
- **15b-6** **Limites do convênio e da cotação:** podem ser **ultrapassados**? Com autorização de quem?
- **15b-7** **Cancelamento:** por que se cancela e quem pode? A justificativa deve ser obrigatória?
- **15b-8** **Ordem de uso dos lotes:** o lote que vence primeiro deve ser **sugerido** (ou imposto) ao escolher o lote?

### Ficha 15c · Fatura, remessa e cancelamento

- **15c-1** **Recolhimento:** quem faz a consulta "para quem foi o lote X" hoje, e em quanto tempo? Existe procedimento escrito (art. 343)?
- **15c-2** **Lote bloqueado depois da separação:** o que a empresa faz? A fatura **deve ser recusada**?
- **15c-3** **Remessa só no tipo "guia de simples remessa":** como o material sai nos **outros tipos** de venda?
- **15c-4** **Cancelamento:** quando acontece? O material **volta ao estoque** ou já saiu? Quem **autoriza**?
- **15c-5** **Finalizar:** o que significa na prática? Quem finaliza e para quê?
- **15c-6** **Prazo de pagamento:** os 30 dias fixos estão **certos**? Há contrato com prazo diferente?
- **15c-7** **Itens excluídos:** a remessa deve **ignorar** o item excluído da requisição?
- **15c-8** **Consulta de recolhimento:** quem deve poder usá-la (Qualidade, Comercial, Assuntos Regulatórios)? Quanto tempo de histórico?

## Rastreabilidade: responde Assuntos Regulatórios

### Ficha 16a · Identificação da embalagem e agregação

- **16a-1** **Série por embalagem:** a empresa do cliente quer **seguir cada caixinha** (recurso opcional) ou só o lote? Padrão proposto: **desligado**.
- **16a-2** **Formato da série**, se ligado: usar a ordem da RDC 157/2017 (GTIN, registro, serial até 20 caracteres, validade, lote) como referência, ou outro?
- **16a-3** **Bula digital:** onde o cliente hospeda e **qual endereço a ANVISA autorizou** (art. 3º, §3º)?
- **16a-4** **Etiqueta:** quem é a **empresa titular** em cada produto e **quem é o farmacêutico responsável** na etiqueta?
- **16a-5** **Caixas:** o cliente usa caixas com código próprio (prefixo GS1)? Qual é o prefixo?
- **16a-6** **Rotulagem:** o que a **RDC 71/2009** e a regulamentação atual exigem na etiqueta, além do que a lei lista? (Texto **não lido**.)
- **16a-7** **Regulamentação nova** da Lei 14.338/2022 e o seu **cronograma**: já existe? Muda o que a embalagem traz?
- **16a-8** **Pessoa Delegada:** a certificação do lote **acontece antes** da etiqueta, hoje? Quem faz?

### Ficha 16b · Mapa de distribuição e declaração de eventos

- **16b-1** **Regulamentação nova** do mapa de distribuição (Lei 14.338/2022, art. 3º-A): já existe? Define **formato, periodicidade** ou **envio à ANVISA**? **Não li** nenhuma.
- **16b-2** **Declaração de eventos:** o cliente quer ligar o recurso opcional? Quais eventos? **Padrão proposto: desligado.**
- **16b-3** **Ato revogador da RDC 157/2017:** número e data corretos, e se a **IN 19/2017** e a **IN 100/2021** também caíram.
- **16b-4** **Prazo de guarda** do mapa e dos registros de distribuição: o do art. 127 da RDC 658/2022 basta, ou a norma de distribuição (RDC 430/2020, **não lida**) fixa outro?
- **16b-5** **Saídas que entram no mapa:** além de venda, entram **doação, amostra, devolução ao fornecedor e transferência entre unidades**?
- **16b-6** **Quem consulta** o mapa e em quanto tempo precisa responder a um recolhimento.
- **16b-7** **Retificação:** quem pode retificar e o que vale como motivo?
- **16b-8** **Duas telas de evento do legado** (Rastreabilidade e Estoque): se o recurso for ligado, **um só caminho**?

## OPE: responde Produção e Garantia da Qualidade

### Ficha 17 · Montagem do modelo do registro de lote

- **17-1** **Quem monta os modelos hoje:** foi o fornecedor ou a empresa? A área consegue montar um novo sem programador?
- **17-2** **Quem aprova o modelo:** Produção, Qualidade ou as duas? Hoje há **aprovação em papel** antes de o modelo entrar?
- **17-3** **Mudança do modelo:** o que acontece com uma produção **em andamento** quando o modelo muda? Deve ficar travada na versão antiga?
- **17-4** **Limite de especificação:** onde estão o mínimo e o máximo do produto hoje (no modelo, na fórmula, em outro documento)?
- **17-5** **Classe do produto:** o que os três nomes de programa fazem, e **quantos produtos** precisam de comportamento próprio?
- **17-6** **Dois modelos para o mesmo produto:** existe hoje? É intencional (por exemplo, uma revisão em teste)?
- **17-7** **Duas configurações de "quem pode":** qual a diferença na prática entre "Permissão para Acessar o campo" e "Função Profissional"?
- **17-8** **Subetapas-padrão:** quais a empresa usa? Devem acompanhar **uma versão** quando mudarem?
- **17-9** **Dificuldade de uso (`U1` a `U13`):** qual o treinamento que um usuário da área precisa hoje para criar um campo?

