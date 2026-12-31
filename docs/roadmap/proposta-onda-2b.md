# Proposta da Onda 2b: Controle da Qualidade (regras, amostragem, análise e laudo)

**Estado:** proposta de 31/12/2026, **aprovada em 31/12/2026** (D-CQ-01 a 08). Fatia 1: análise AR-REG-01 escrita (rascunho). Base: `roadmap-de-telas.md` (Onda 2b), [fluxo 3](fluxo-03-regras-analise-e-laudo.md), [fluxo 4](fluxo-04-reprovado-reanalise-revalidacao.md) e a Onda 2a já aplicada (migrações 33 a 39).

## Ponto de partida
Já existem no banco: **lote com situação única e histórico**, **solicitação de análise** (abre sozinha no recebimento e na entrada avulsa, com o tipo normal ou produto acabado), **assinatura eletrônica**, checklist versionado, materiais com os tipos de análise e as marcas de amostra, **amostras de retenção e referência**, Central de Notificações e Configuração. **Falta tudo o que acontece entre a solicitação e o lote aprovado ou reprovado**: hoje nada faz o lote sair da quarentena (trava 2).

## O que a onda entrega
O Controle da Qualidade cadastra e **aprova a versão das regras**; programa e registra a amostragem; programa a análise e digita os resultados; **o chefe emite o laudo assinado, por pessoa diferente de quem analisou**; o lote muda de situação **na mesma transação** do laudo. Ao fim há o primeiro ciclo completo (do recebimento à liberação) e um bom ponto para demonstração e teste de aceite com os casos do legado.

## Fatias propostas (cada uma: análise AR-xxx → decisões → migração → testes → tela → "Autorizo aplicar")
| # | Fatia | Regra que nasce no banco |
|---|---|---|
| 1 | **Regras de amostragem e de análise, com versão aprovada** | Regra só vale depois de aprovada por assinatura; cada mudança gera nova versão; mínimo ≤ máximo sempre; uma regra ativa por material e tipo de análise (corrige DV-CQ-002) |
| 2 | **Amostragem** (programar, registrar, checklist, baixa de saldo, amostras de retenção e referência) | Programar só uma vez (DV-CQ-010); verificador e amostrador são pessoas diferentes; só quem tem a função; datas não futuras; estabilidade entra na conta do saldo |
| 3 | **Análise** (programar e digitar resultados) | Só analista com a função e treinado no método; resultado fora do limite classificado pelo banco, com observação obrigatória; laudo liberado não se altera (DV-CQ-052) |
| 4 | **Laudo assinado e etiqueta do CQ** | Aprovador tem a função e não digitou ensaio (DV-CQ-003); reprovar exige motivo (DV-CQ-005); só aprova com tudo na especificação; muda a situação do lote na hora; etiqueta só com laudo emitido; depois do laudo não se cancela |

Sugestão: começar pela fatia 1, porque todas as outras dependem da regra aprovada. Os **motivos do CQ** entram na fatia 2 (como os motivos de entrada e de saída de amostra).

## Fora desta onda (já previsto para depois)
- **Reanálise, revalidação e reprovado** (fluxo 4): Onda 3.
- **Investigação de resultado fora do limite** (desvio e CAPA, fluxo 13b): nesta onda o banco só **marca e exige observação**; a investigação completa vem com a Garantia da Qualidade.
- **Água, ambiente e estabilidade** (fichas 11a e 11b).
- **Liberação para venda do produto acabado pela Pessoa Delegada** (D1, certificação): ver D-CQ-06.

## Decisões a tomar antes (padrões propostos, o cliente confirma na implantação)
| Código | Pergunta | Padrão proposto |
|---|---|---|
| D-CQ-01 | Quem aprova a versão da regra? | Quem tem a função "aprovador de regras" (padrão: chefe do CQ), assinando; quem cadastrou a regra não a aprova |
| D-CQ-02 | O que acontece com análises em andamento quando a regra muda? | Elas **mantêm a versão com que começaram**; a nova versão vale para as próximas |
| D-CQ-03 | Resultado fora do limite abre investigação na hora? | O banco **classifica como fora do limite**, exige observação e **impede aprovar** o laudo; a investigação formal fica para a Garantia da Qualidade |
| D-CQ-04 | Equipamento na análise é obrigatório? Calibração vencida impede? | **Obrigatório por ensaio**, e calibração vencida **impede** o registro (depende do cadastro de equipamento; se ele ainda não existir, vira campo de texto com aviso) |
| D-CQ-05 | Depois do laudo pode cancelar ou corrigir? | **Nunca cancela.** Correção só por **novo laudo** (reabertura com justificativa e assinatura), mantendo o anterior no histórico |
| D-CQ-06 | Certificação do produto acabado (Pessoa Delegada)? | Fica **fora** desta onda; o laudo de produto acabado segue o mesmo caminho, e a certificação para venda vem depois, com decisão do cliente |
| D-CQ-07 | Plano de amostragem (raiz de N+1, por volumes, estatístico)? | **Campo de regra por material** com o critério escolhido (raiz de N+1 como padrão); plano estatístico fora desta onda |
| D-CQ-08 | Padrões de referência (lote e validade do padrão)? | Cadastro simples **de padrões com lote e validade**, e o ensaio registra qual padrão usou; padrão vencido impede o registro |

## Pontos que dependem de alguém fora do projeto
O texto integral da RDC 658/2022 (arts. 247, 253 e 255) e da orientação da ANVISA sobre amostragem não foi relido nesta proposta; a Qualidade do cliente confirma na implantação os critérios de amostragem e os limites.

## Próximo passo
Aprovando, escrevo a **análise da fatia 1 (AR-REG-01)**, no mesmo padrão das anteriores, com as decisões específicas dela.
