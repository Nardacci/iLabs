# iLabs: nova versão do iLabPharma

## Contexto
- Repositório **independente** da nova versão (decisão do responsável, 02/11/2026). O legado e a sua análise ficam em repositório privado do legado (privado, fora deste repositório); aqui não se copia código do legado.
- **Não há áreas da empresa para consultar** (decisão registrada em 22/11/2026): o sistema foi comprado de um fornecedor que faliu e é desenvolvido para um cliente futuro. As fontes são o legado e as normas da ANVISA. O que depende de escolha da empresa vira **parâmetro configurável por empresa**, com padrão proposto; o cliente confirma na implantação (`docs/roadmap/como-decidir-sem-a-area.md`).
- Quem conduz é analista de negócio e de homologação, não desenvolvedor: português claro, sem jargão sem explicação.
- Objetivo: um ERP SaaS (Supabase, PostgreSQL) que atenda à RDC 658/2022 e ao Guia 33/2020, corrigindo as falhas encontradas no legado.

## Estrutura
| Pasta | Conteúdo |
|---|---|
| `app/` | Aplicação Angular (o protótipo foi encerrado em 09/11/2026; está no histórico, commit `a814205`) |
| `banco/` | Migrações SQL, testes (PGlite) e modelo de dados do Supabase |
| `docs/` | Decisões e ponteiros para os requisitos do legado |

## Regras permanentes
- **Segurança:** nunca senhas, chaves, strings de conexão nem endereços de servidor em arquivo, commit ou chat. Credenciais só por variável de ambiente.
- **Banco:** toda mudança é uma migração nova em `banco/migracoes/`, numerada por data e hora; migração já aplicada não se edita. Toda tabela tem RLS por `empresa_id`. Sem exclusão física nos cadastros (inativa-se). A trilha de auditoria é feita por gatilhos e não pode ser apagada.
- **Aplicar no Supabase:** só com autorização do responsável, depois de passar nos testes de `banco/testes/`.
- **Documentação no git:** tudo fica no repositório, e não só no chat. Prompts para agentes ficam em arquivos `PROMPT-*.md`.
- **Mais de um agente:** ao começar, leia a primeira entrada de `DIARIO-DE-BORDO.md`; ao terminar, acrescente a sua no topo.
- **Regra de negócio nunca no front** (decisão do responsável, 05/11/2026). O front só apresenta, coleta e formata. Toda regra (quem pode, quando pode, limites, prazos, sequência, assinatura, segregação de funções, inatividade, bloqueio) mora no banco ou em função de servidor e é conferida **em toda gravação**. Validação no front é só conveniência (aviso rápido) e vem do mesmo contrato do banco, nunca é a única conferência. Se uma regra só existe no front, é defeito.
- **Código do front-end** (quando existir): Angular com componentes standalone, signals e acessibilidade (WCAG AA).
- **Ordem dos módulos e diretrizes (decisão do responsável, 31/12/2026):** fechar o Principal, depois o Estoque, depois o Controle da Qualidade (a GQ vem depois do CQ). O iLabs é o legado com as nossas melhorias, **enxuto** (o legado tem cerca de 500 tabelas; não repetir: reunir tabelas e telas), moderno e fácil de usar, e **dentro da ANVISA e das BPF** acima de tudo. Detalhe: `docs/roadmap/diretrizes-e-ordem-dos-modulos.md`.
- Falha do legado não vira requisito: vira requisito **corrigido**, citando o achado de origem.
