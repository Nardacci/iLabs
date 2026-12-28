# Proposta da Onda 2a: Recebimento e quarentena

**Estado:** proposta de 29/12/2026, aguarda aprovação do responsável. Nada foi construído. Base: `roadmap-de-telas.md` (seção 5), `fluxo-01-recebimento-quarentena.md` e as migrações 27 a 32 (Onda 1 fechada).

## Ponto de partida
O banco **ainda não tem lote, recebimento nem situação do lote**. Já existem: Material, Pessoas jurídicas (fornecedor, fabricante), Almoxarifados e Endereços, Condições de armazenagem, Conversão de unidades, Configuração e Central de Notificações (que passa a avisar prazos de lote e reanálise).

## O que a onda entrega
Receber um material com inspeção obrigatória; fornecedor não qualificado e lote vencido são recusados; o lote entra em quarentena e abre a solicitação de análise sozinho; a quarentena trava a saída.

## Fatias propostas (cada uma: análise AR-xxx → decisões → migração → testes → tela → "Autorizo aplicar")
| # | Fatia | Regra que nasce no banco |
|---|---|---|
| 1 | **Lote e situação única do lote** (modelo, numeração com a sigla do local, histórico) | Um lote tem uma só situação; mudança só por função de servidor; trava 1 (quarentena não sai); prepara a correção do DV-EST-016 |
| 2 | **Qualificação de fornecedor (mínima)** | Recebimento recusa fornecedor não qualificado para o material |
| 3 | **Recebimento** (entrada, conferência, endereçamento) com **inspeção do veículo** obrigatória | Grava tudo ou nada; quem cadastra não autoriza; recusa lote vencido; abre a análise sozinho |
| 4 | **Situação do lote, histórico do lote e disponibilidade** (consulta) | Quem, quando e por quê, imutável |
| 5 | **Entrada avulsa** e **etiquetas** | Mesma regra do recebimento |
| 6 | **Amostras de retenção** | Prazo mínimo de guarda, trava de saída |

Sugestão: começar pela fatia 1, porque todas as outras dependem dela.

## Decisões a tomar antes (padrões propostos, o cliente confirma na implantação)
- **D1** produto acabado sem Produção: entra por entrada avulsa, com lote, validade e número da ordem informado; certificação para venda fica na Onda 2b.
- **D11** recebimento por nota fiscal: padrão proposto, o recebimento usa o documento do fornecedor e a nota fica como anexo.
- **D12** SJB e Nível de Segurança: ninguém explicou; padrão proposto, **não construir** agora.
- **D6** substâncias controladas (Portaria 344): padrão proposto, o cadastro de material já tem a marca; relatório próprio fica para depois.
- **Assinatura eletrônica:** a Onda 0 deixou pendente a tela de assinar dentro de qualquer ação; a fatia 3 precisa dela para a autorização do recebimento.
