# Requisitos da Entrada avulsa e das Etiquetas do lote (AR-ENT-01)

> **Em uma frase:** o que o iLabs precisa fazer para que **todo material que entra fora da compra** (produto acabado sem a Produção, devolução, outras entradas) passe pela **mesma trava do recebimento** (lote rastreável, validade boa, quarentena, autorização por outra pessoa) e para que **cada lote tenha uma etiqueta** gerada pelo banco, com cada emissão registrada.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Marta devolve ao estoque 12 kg de lactose que sobraram de um teste de bancada. Ela escolhe o motivo "Devolução de material", informa o lote de origem, a validade e a quantidade, e justifica. O Carlos, que não foi quem registrou, autoriza com a senha. O sistema cria um **novo lote em quarentena**, ligado ao lote de origem, abre a análise sozinho e libera a **etiqueta de quarentena**. Se alguém reimprime a etiqueta, fica registrado quem, quando e por quê.
>
> **Por que importa:** a RDC 658/2022 exige rastreabilidade e que nada entre no estoque sem controle. No legado a entrada avulsa aceitava **lote inventado** (DV-EST-024), **lote vencido** (DV-EST-025), **motivo inativo** (DV-EST-104), abria a análise com o tipo errado (DV-EST-026) e o material devolvido entrava **direto como disponível** (CT-EST-093). A etiqueta era um conteúdo "não conferido" (impressão não abria).

> **Rascunho de 31/12/2026, fatia 5 da Onda 2a ([proposta](proposta-onda-2a.md)).** Fontes: `fluxo-08-devolucao-e-entradas.md` (etapas 1, 2, 4 e 5), [AR-LOT-01](requisitos-lote-e-situacao.md), [AR-REC-01](requisitos-recebimento-e-inspecao-do-veiculo.md) e `fluxo-01-recebimento-quarentena.md` (etapa 11, etiqueta). **Reaproveita** o que já existe: criação de lote, qualificação de fornecedor, assinatura, endereçamento e solicitação de análise.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-ENT-01 |
| Telas | Entrada de material (avulsa) · Etiqueta do lote (dentro da tela Lotes) |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 31/12/2026 (D-ENT-01 a 06). Migração 38 aplicada em 31/12/2026 e telas prontas |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia 5 da Onda 2a) |

## 1. Escopo

**Dentro:**
- **Entrada avulsa** com três tipos: produto acabado (sem a Produção), devolução de material e outras entradas.
- **Cadastro de motivos de entrada** (ativo/inativo), por empresa.
- **Etiqueta do lote** (quarentena, em análise, aprovado, reprovado, retido) gerada pelo banco, com registro de cada emissão e reimpressão.

**Fora:** devolução de **sobra da produção** e entrada de **produção de serviço** (dependem da ordem de produção, módulo Produção); saldo e movimentação (Onda 3); aprovação e reprovação por laudo (Onda 2b); modelos gráficos de etiqueta por empresa e leitura de código de barras (depois); SJB e Nível de Segurança (D12, não construir).

**Atores:** Estoque (registra e endereça), Autorizador (outra pessoa, assina), Qualidade (consulta e emite etiqueta), o sistema.

## 2. Fluxo

1. A pessoa de Estoque **registra a entrada**: tipo, motivo, material, lote do fabricante, validade, quantidade, fabricante (quando houver), justificativa e, conforme o tipo, o número da ordem de produção ou o lote de origem.
2. O banco confere tudo no ato (ver regras) e grava **tudo ou nada**. Situação: **registrada**.
3. **Outra pessoa autoriza**, assinando com a senha. Só então o **lote nasce** (em quarentena se o material exige análise, senão aprovado) e a entrada vira **autorizada**.
4. A pessoa com a função de endereçar **endereça** o lote: material que exige análise só vai para almoxarifado de **quarentena**; a **solicitação de análise** abre sozinha.
5. A **etiqueta** pode ser emitida a partir da autorização; cada emissão fica registrada.
6. Antes da autorização a entrada pode ser **recusada** com motivo.

## 3. Requisitos funcionais

| Código | Requisito | Onde mora | Origem |
|---|---|---|---|
| RF-ENT-001 | O sistema deve permitir registrar uma entrada de material fora da compra, com tipo (produto acabado, devolução, outras), motivo, material, lote, validade, quantidade, justificativa e fabricante opcional | Banco | Fluxo 8, etapas 4 e 5 |
| RF-ENT-002 | O sistema deve permitir **vários itens** na mesma entrada, e gravar todos ou nenhum | Banco | RN-REC-02 (recebimento) |
| RF-ENT-003 | A entrada de **produto acabado** deve exigir o **número da ordem de produção** informado em texto e deve avisar que a certificação para venda é da Onda 2b | Banco | D1 da proposta |
| RF-ENT-004 | A entrada de **devolução** deve exigir o **lote de origem** (lote existente do mesmo material); o lote devolvido nasce como **novo lote**, ligado ao de origem | Banco | CT-EST-092/093; DV-EST-064 |
| RF-ENT-005 | O sistema deve manter o **cadastro de motivos de entrada** por empresa, com ativo e inativo, e oferecer só os ativos | Banco | DV-EST-104 |
| RF-ENT-006 | A entrada deve ser **autorizada por pessoa diferente** de quem a registrou, com assinatura da senha | Banco | DV-EST-009; RN-REC-04 |
| RF-ENT-007 | Só a autorização cria o lote, com a quantidade registrada, pela mesma função de criação de lote do recebimento | Banco | AR-LOT-01 |
| RF-ENT-008 | O lote da entrada avulsa deve nascer em **quarentena** quando o material exige análise (nunca "disponível direto") | Banco | CT-EST-093 |
| RF-ENT-009 | O endereçamento deve seguir a regra do recebimento: material que exige análise só em almoxarifado de quarentena; a solicitação de análise abre sozinha com o tipo **correto** (produto acabado ou normal) | Banco | DV-EST-026 |
| RF-ENT-010 | A entrada pode ser **recusada** com motivo, antes da autorização | Banco | Padrão do recebimento |
| RF-ENT-011 | O sistema deve manter **histórico imutável** da entrada (quem, quando, de qual situação para qual, motivo, assinatura) | Banco | RDC 658/2022 |
| RF-ENT-012 | O sistema deve permitir **consultar e exportar** as entradas, com registro da exportação | Banco | Padrão de exportação |
| RF-ENT-013 | O banco deve emitir a **etiqueta do lote** com: número interno, lote do fabricante, material, validade, quantidade, **situação no momento da emissão** e o texto de destaque da situação (por exemplo, "QUARENTENA: NÃO USAR") | Banco | Fluxo 1, etapa 11 |
| RF-ENT-014 | Cada emissão de etiqueta deve ficar **registrada** (quem, quando, via número, situação, motivo da reimpressão a partir da segunda via) e não pode ser apagada | Banco | RDC 658/2022 |
| RF-ENT-015 | A etiqueta de **aprovado** só pode ser emitida para lote **aprovado e dentro da validade**; para os demais, a etiqueta traz a situação real | Banco | RN-LOT-004 |
| RF-ENT-016 | A etiqueta deve poder ser **impressa pelo navegador** a partir da tela, sem alterar o que o banco emitiu | Tela só apresenta | Uso |
| RF-ENT-017 | O sistema deve avisar na Central de Notificações a entrada **parada** (registrada, ou autorizada sem endereçar) além do prazo do mesmo parâmetro do recebimento | Banco | RF-REC-014 |

## 4. Regras de negócio

| Código | Regra | Mensagem |
|---|---|---|
| RN-ENT-001 | Material inativo, motivo inativo ou de outra empresa são recusados | M-01 |
| RN-ENT-002 | Lote em branco é recusado; o lote fica **exatamente como digitado** (só se tiram espaços das pontas) | M-02 |
| RN-ENT-003 | Material que controla validade exige validade; **lote vencido** é recusado; lote repetido (mesmo material e lote) é recusado. Na devolução o lote novo recebe sozinho o número do lote de origem + `-DEV`n e a validade do lote de origem | M-03 |
| RN-ENT-004 | Quantidade maior que zero | M-04 |
| RN-ENT-005 | Se o fabricante é informado, ele deve estar qualificado para o material; o fornecedor não se aplica à entrada avulsa | M-05 |
| RN-ENT-006 | Devolução: o lote de origem deve existir, ser do mesmo material, e o **novo lote** nunca herda a situação do lote de origem | M-06 |
| RN-ENT-007 | Produto acabado: ordem de produção em branco é recusada | M-07 |
| RN-ENT-008 | Quem registrou não autoriza | M-08 |
| RN-ENT-009 | A autorização exige assinatura própria, de até 10 minutos, posterior ao registro e ainda não usada | M-09 |
| RN-ENT-010 | A versão da entrada é conferida em cada passo; se mudou desde que a tela abriu, recusa | M-10 |
| RN-ENT-011 | Justificativa da entrada tem ao menos 5 caracteres | M-11 |
| RN-ENT-012 | A segunda via da etiqueta exige motivo | M-12 |
| RN-ENT-013 | Etiqueta de aprovado para lote que não está aprovado ou está vencido é recusada | M-13 |
| RN-ENT-014 | Tudo por empresa: uma empresa não vê entrada, lote ou etiqueta de outra | — |

## 5. Dados

- **Motivos de entrada:** código, nome, tipo a que se aplica (produto acabado, devolução, outras, todos), ativo.
- **Entrada:** número `ENT-AAAA-NNNNNN`, tipo, motivo, justificativa, ordem de produção (produto acabado), situação, versão, quem registrou e autorizou, datas.
- **Item da entrada:** material, fabricante, lote do fabricante, validade, quantidade, lote de origem (devolução), lote criado.
- **Histórico da entrada** e **endereçamento** (como no recebimento).
- **Emissões de etiqueta:** lote, via, situação na emissão, motivo, quem, quando.

## 6. Mensagens

| Código | Texto |
|---|---|
| M-01 | Material, motivo ou fabricante não encontrado ou inativo. |
| M-02 | Item {n}: informe o lote do fabricante. |
| M-03 | Lote «{lote}» vencido em {data}: não pode ser recebido. / O lote «{lote}» já existe para este material. |
| M-04 | Item {n}: a quantidade deve ser maior que zero. |
| M-05 | «{fabricante}» não está qualificado para «{material}». |
| M-06 | O lote de origem não existe ou é de outro material. |
| M-07 | Informe o número da ordem de produção do produto acabado. |
| M-08 | Quem registrou a entrada não pode autorizá-la. |
| M-09 | Assine a autorização com a sua senha antes de confirmar. |
| M-10 | A entrada mudou desde que você abriu a tela. Atualize e confira. |
| M-11 | Informe a justificativa da entrada (pelo menos 5 caracteres). |
| M-12 | Informe o motivo da segunda via da etiqueta. |
| M-13 | Só lote aprovado e dentro da validade pode receber etiqueta de aprovado. |

## 7. Auditoria

Registrar, autorizar, recusar, endereçar, **cada emissão de etiqueta** e cada exportação ficam gravados. Histórico e emissões de etiqueta não podem ser alterados nem apagados. A etiqueta não mostra assinatura nem senha.

## 8. Estresse

| Cenário | O que deve acontecer | Requisito |
|---|---|---|
| Lote inventado de produto acabado, sem ordem de produção | Recusado (M-07) | RN-ENT-007 |
| Lote vencido | Recusado (M-03) | RN-ENT-003 |
| Devolução de lote que não existe | Recusado (M-06) | RN-ENT-006 |
| Material devolvido entra como disponível | Nunca: nasce em quarentena se exige análise | RF-ENT-008 |
| Motivo desativado continua na lista | Banco recusa mesmo se a tela oferecer | RN-ENT-001 |
| A mesma pessoa registra e autoriza | Recusado (M-08) | RN-ENT-008 |
| Etiqueta de aprovado para lote em quarentena | Recusada (M-13) | RN-ENT-013 |
| Reimpressão sem motivo | Recusada (M-12) | RN-ENT-012 |
| Duas pessoas autorizam ao mesmo tempo | Só uma passa; a outra recebe M-10 | RN-ENT-010 |

## 9. Casos de teste (resumo)

CT-ENT-001 a 035: registro completo dos três tipos; cada recusa de RN-ENT-001 a 007; tudo ou nada com item inválido no meio; motivo inativo; segregação registrador e autorizador; assinatura ausente, vencida, reutilizada; versão desatualizada; criação do lote só na autorização; lote nasce em quarentena (e aprovado quando o material não exige análise); endereçamento (quarentena obrigatória, solicitação de análise com o tipo certo); recusa; histórico imutável; outra empresa; permissões; exportação; etiqueta (conteúdo por situação, via 1, via 2 com e sem motivo, aprovado só se aprovado e válido, emissões imutáveis); aviso de entrada parada.

## 10. Decisões e pendências (padrão proposto; o cliente confirma na implantação)

| Código | Pergunta | Recomendação |
|---|---|---|
| D-ENT-01 | Quais tipos de entrada avulsa entram agora? | Produto acabado (sem a Produção), devolução de material e outras. **Sobra da produção e entrada de serviço** esperam o módulo Produção (dependem da ordem de produção) |
| D-ENT-02 | Os motivos de entrada são fixos ou cadastrados? | **Cadastrados por empresa** (ativo/inativo), com um conjunto inicial proposto: devolução de material, produto acabado, ajuste de cadastro, doação/amostra recebida, outros. O cliente confirma na implantação |
| D-ENT-03 | Quantas pessoas? | **Duas**: quem registra e quem autoriza (assinando). Sem conferência separada, porque não há carga física a conferir; a justificativa é obrigatória |
| D-ENT-04 | A devolução soma ao lote de origem ou cria lote novo? | **Cria lote novo**, ligado ao de origem, sempre em quarentena quando o material exige análise. Somar ao lote de origem exige saldo e movimentação (Onda 3) |
| D-ENT-05 | Como é a etiqueta? | **Gerada pelo banco** (conteúdo e situação), uma por emissão registrada, **segunda via exige motivo**, impressão pelo navegador. Modelos gráficos por empresa e código de barras ficam para depois |
| D-ENT-06 | A sobra devolvida da produção precisa de análise (ficha 8, ponto 1)? | Fica **fora** desta fatia e **sem decisão**: volta quando o módulo Produção for analisado |

## 11. Pronto para virar HU?

Depende de D-ENT-01 a 06. A construção reaproveita as funções do recebimento (criação de lote, assinatura, endereçamento, solicitação de análise), então a migração é de tamanho médio: tabelas de motivos, entradas, itens, histórico, endereçamento e emissões de etiqueta.
