# Formulários para o cliente avaliar o iLabs, e como medir

> **Em uma frase:** quatro formulários curtos que o cliente preenche para dizer se o iLabs serve ao trabalho dele, e uma conta simples que transforma as respostas em notas e em ações para melhorar o sistema.
>
> **Exemplo (ilustrativo):** depois de usar a tela de recebimento, o usuário responde seis perguntas e dá nota 3 em "mensagens claras". O sistema soma as notas das telas, mostra "recebimento: 3,2 de 5" e abre uma melhoria para revisar as mensagens.
>
> **Por que importa:** a IN 134/2022 manda avaliar o fornecedor (arts. 11 a 14 e 21) e registrar a qualidade e o desempenho do sistema em todos os estágios (art. 22). A avaliação do cliente é a prova disso e também a melhor fonte para melhorar o produto.

**Rascunho de 09/12/2026 para validação.** Este documento **substitui o foco** do estudo anterior ([ferramentas de validação](ferramentas-de-validacao-para-o-cliente.md)), que ficou grande e misturou assuntos. Aqui são só três coisas: o contexto da IN (seção 1), os formulários (seção 2) e a medição (seção 3). O texto da norma, para consulta, está em [IN 134/2022: sistemas computadorizados](in-134-2022-sistemas-computadorizados.md).

## 1. Contexto da IN, em poucas linhas
- **O que é:** norma da ANVISA (30/03/2022) sobre sistemas computadorizados nas Boas Práticas de Fabricação. Vale para a empresa que usa o sistema.
- **O que ela pede que interessa aqui:** o usuário deve **avaliar o fornecedor** (arts. 11 a 14 e 21), **registrar a qualidade e o desempenho** do sistema (art. 22), **provar por testes**, incluindo limites e erros (art. 23), **reavaliar com a frequência definida** (art. 35) e **registrar incidentes** (art. 40).
- **Uma coisa é consultar a norma, outra é usá-la para melhorar o sistema.** A consulta fica na página da IN. O uso é este documento: cada pergunta dos formulários abaixo indica o artigo de onde vem, e cada resposta ruim vira uma ação no iLabs.

## 2. Os quatro formulários

Escala das respostas, igual em todos: **Atende**, **Atende em parte**, **Não atende**, **Não se aplica**. Onde a pergunta pede nota, é de 1 a 5.

### Formulário A · Avaliação do fornecedor (a empresa avalia o iLabs como fornecedor)
**Quando:** na contratação e depois a cada [12 meses, parâmetro da empresa]. **Quem responde:** o fornecedor responde e anexa a prova; a Qualidade do cliente avalia cada resposta.

| # | Pergunta | Artigo |
|---|---|---|
| A1 | O sistema é desenvolvido sob um sistema de qualidade? Há documento que prove? | 21 |
| A2 | Os requisitos do sistema são rastreáveis até os testes? | 20 |
| A3 | Há avaliação de risco do sistema e do ciclo de vida? | 8, 9 |
| A4 | Há evidência de testes, com limites de dados e de parâmetros e tratamento de erros? | 23 |
| A5 | O ambiente em que os testes foram feitos é descrito e adequado? | 23 §2 |
| A6 | Há controle de mudança, com aviso do que mudou em cada versão? | 34 |
| A7 | Há cópia de segurança e teste de restauração? | 30, 45 |
| A8 | Há plano de continuidade e de saída do contrato (devolução dos dados)? | 44 |
| A9 | Como os incidentes do sistema são tratados e comunicados ao cliente? | 40 |
| A10 | Onde os dados ficam (nuvem) e quem tem acesso? | 11 a 14 |
| A11 | A empresa aceita auditoria do cliente? | 12 |
| A12 | Há suporte, com prazo de resposta definido? | 13 |

### Formulário B · Avaliação de uma função (por tela, pelo usuário)
**Quando:** depois de usar uma tela (botão "avaliar esta função"). **Quem responde:** quem usou. Leva menos de um minuto.

| # | Pergunta | Resposta |
|---|---|---|
| B1 | Consegui fazer a tarefa? | Sim / Com ajuda / Não |
| B2 | O resultado foi o esperado pelo nosso procedimento? | Atende / Atende em parte / Não atende |
| B3 | As mensagens e os avisos foram claros? | Nota 1 a 5 |
| B4 | Faltou alguma informação ou passo que o nosso procedimento exige? | Texto livre |
| B5 | Nota geral desta função | 1 a 5 |
| B6 | O que é: defeito, melhoria ou dúvida? | Escolha |
| B7 | Se defeito: gravidade (impede o uso, atrapalha, pequeno) | Escolha |

### Formulário C · Aceite de uma versão nova (a Qualidade do cliente)
**Quando:** antes de usar uma versão nova. **Quem responde:** o validador do cliente. **Base:** a lista "o que mudou" que o iLabs publica por versão.

| # | Pergunta | Resposta |
|---|---|---|
| C1 | Li o que mudou nesta versão? | Sim / Não |
| C2 | Os testes das funções afetadas foram repetidos? | Atende / Atende em parte / Não atende |
| C3 | Algum teste que passava na versão anterior falhou? (regressão) | Sim (quais) / Não |
| C4 | Há defeito aberto de gravidade "impede o uso"? | Sim / Não |
| C5 | Decisão | Aceita / Aceita com restrição / Não aceita |
| C6 | Quem decidiu, quando, com assinatura eletrônica | automático |

### Formulário D · Avaliação periódica do sistema (art. 35)
**Quando:** a cada [6 ou 12 meses, parâmetro da empresa]. **Quem responde:** o responsável pelo sistema no cliente.

| # | Pergunta | Resposta |
|---|---|---|
| D1 | O sistema continua adequado ao nosso procedimento? | Atende / Atende em parte / Não atende |
| D2 | Quantos incidentes tivemos no período e quantos foram resolvidos? | Números (o sistema preenche) |
| D3 | Houve mudança no nosso processo que o sistema não acompanhou? | Texto livre |
| D4 | Satisfação geral | Nota 1 a 5 |
| D5 | De 0 a 10, quanto recomendaria o iLabs a outra fábrica? | 0 a 10 |
| D6 | Precisamos revalidar alguma parte? | Sim (quais) / Não |

## 3. Como medir

### 3.1 As contas (simples e iguais para todos)
| Indicador | Conta | Vem de |
|---|---|---|
| **Pontuação do fornecedor** | Atende = 2, Atende em parte = 1, Não atende = 0, "Não se aplica" fora da conta; soma ÷ máximo possível | Formulário A |
| **Nota da função** | média das notas B5 (1 a 5) das últimas avaliações | B |
| **Funções que atendem** | funções com B2 "Atende" ÷ funções avaliadas | B |
| **Taxa de conclusão da tarefa** | B1 "Sim" ÷ respostas | B |
| **Defeitos abertos por gravidade** | contagem | B6 e B7 |
| **Aceite de versão sem regressão** | versões aceitas com C3 = Não ÷ versões avaliadas | C |
| **Satisfação** | média de D4 | D |
| **Recomendação (NPS)** | % de notas 9 e 10 menos % de notas 0 a 6 | D5 |
| **Tempo para tratar** | dias entre uma avaliação ruim e a ação (incidente ou melhoria) fechada | B, ligada ao incidente |

**Faixas propostas** (a empresa ajusta): nota da função **4 a 5 = boa**, **3 a 3,9 = rever**, **abaixo de 3 = crítica**; pontuação do fornecedor **80% ou mais = adequado**, **60 a 79% = adequado com ressalvas**, **abaixo de 60% = inadequado, pede auditoria**.

### 3.2 Do resultado à ação (é aqui que a IN melhora o sistema)
| O que a avaliação mostra | O que acontece |
|---|---|
| Defeito (B6) | Vira **incidente**; de gravidade "impede o uso" bloqueia o aceite da versão (C4) |
| Melhoria (B6) | Vira **requisito candidato**; entra na fila de decisão do produto |
| Dúvida (B6) | Vira **texto de ajuda** na tela ou **pergunta frequente** |
| Função com nota abaixo de 3 | Entra na **lista de revisão** da próxima versão |
| Pontuação do fornecedor baixa em uma pergunta | Vira **plano de ação do fornecedor** (nós) com prazo |
| Regressão em C3 | Vira **teste obrigatório** para as próximas versões |

### 3.3 "Por cliente" e "entre clientes" (a sua ideia de pensar em "o cliente")
- **Por cliente:** o painel mostra as contas acima só da empresa dele, com a evolução no tempo.
- **Entre clientes (para nós):** a média de cada função e de cada pergunta do fornecedor, **sem identificar** a empresa e só com **no mínimo [3] clientes**, para não expor ninguém. Serve para decidir o que melhorar primeiro.
- **Regra de isolamento:** nenhuma empresa vê dado de outra; a visão entre clientes é só do fornecedor e só agregada.

## 4. Como isso vira ferramenta
| Canal | Para quê |
|---|---|
| **Telas no portal** (cadastro, consulta, alteração) | Formulários A a D preenchidos no sistema, com assinatura nos A e C; painel com as contas da seção 3.1 |
| **Planilha** | **Já gerada em 09/12/2026** (`pacote-validacao/planilha-formularios-de-avaliacao.xlsx`, por `gerar_planilha_formularios.py`, a partir deste documento): uma aba por formulário (A a D) com listas de resposta e uma aba **Painel** com as contas da seção 3.1 por fórmula. Conferida com respostas de exemplo: as contas fecham. Fica no repositório; o portal não abre planilhas |
| **Documento** | Relatório da avaliação do fornecedor e relatório de aceite da versão, com o [cabeçalho padrão](modelos-de-relatorio/padrao-cabecalho-rodape.md) |

**Regras de banco propostas:** a resposta enviada não se altera (corrige-se com nova resposta); o aceite de versão exige assinatura eletrônica de quem não executou os testes; a versão do sistema é gravada pelo servidor; nenhuma exclusão; a visão entre clientes só existe agregada.

## 5. O que fica do estudo anterior
O [estudo de ferramentas de validação](ferramentas-de-validacao-para-o-cliente.md) e o pacote do Acesso e assinatura (requisitos, testes e execuções) continuam valendo como **parte da avaliação técnica** (art. 23). Este documento cobre o que faltava: a **voz do cliente** (formulários) e a **medição**.

## 6. Pontos para o responsável decidir
1. Os **quatro formulários** (A a D) cobrem o que você imaginou, ou falta algum?
2. As **perguntas** de cada formulário: quer cortar ou acrescentar alguma?
3. As **faixas** (4 e 5 boa; 80% adequado) servem como padrão?
4. A **visão entre clientes** (só para nós, agregada, com mínimo de clientes) está de acordo?
5. **Primeiro entregável:** a **planilha** com os quatro formulários e o painel (rápida, serve já) ou direto as **telas**?
