# Requisitos da tela Central de Notificações (AR-NOT-01)

> **Em uma frase:** o que o iLabs precisa fazer para que cada pessoa veja, num só lugar, os **avisos de prazo e de pendência** que dependem dela (registro a vencer, parâmetro por definir, conta bloqueada) e vá direto ao ponto onde resolve.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Rita, da Qualidade, entra no sistema e vê um sino com **3**. Ao abrir, a Central mostra: "Registro ANVISA da Dipirona 500 mg vence em 12 dias", "Defina o prazo de estorno em Configuração" e "A conta do Paulo foi bloqueada por tentativas". Ela clica no primeiro e cai direto no material. Marca como lido; o sino baixa para 2, mas o registro **continua na lista de pendências** até alguém renová-lo. Se a renovação for feita, o aviso some sozinho.
>
> **Por que importa:** a RDC 658/2022 exige que prazos e validades sejam controlados (registro, reanálise, treinamento, qualificação). No legado, os avisos eram cinco telas soltas, com destinatários digitados como listas de texto e a mesma mensagem lida por uma pessoa valendo para outra. Aqui o aviso nasce **do dado** (nunca esquecido por rotina que falhou) e só some quando o problema é resolvido na origem.

> **Rascunho de 29/12/2026, sétimo documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md).** Fontes: legado (Principal: `TBL_NOTIFICACAO`, `TBL_NOTIFICACAO_PADRAO`, `GST_EVENTO`, `GST_NOTIFICACAO`, `GST_NOTIFICACAO_USUARIO`, `GST_NOTIFICACAO_EMAIL_USUARIO` e as telas de notificação da administração), as fichas de fluxo (cada uma cita "Notificações (serviço comum)"), [Configuração da Plataforma](requisitos-configuracao-da-plataforma.md) e o banco atual (`avisos_admin`, `marcar_aviso_lido`).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-NOT-01 |
| Tela | Central de Notificações (com o sino no cabeçalho) |
| Versão | 0.1 |
| Data | 29/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 29/12/2026 (D-NOT-01 a 06). Migração 32 aplicada no Supabase em 29/12/2026; telas feitas |
| Origem do pedido | Responsável, 29/12/2026: "Pode seguir" (último item da Onda 1) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 29/12/2026 | Claude | Primeira versão |
| 0.2 | 29/12/2026 | Claude | Decisões aprovadas; migração 32, Central e sino construídos. Refinamento: o aviso de conta bloqueada lê o estado real da conta (bloqueada até quando), e não a marca de leitura única de `avisos_admin`; some sozinho quando o bloqueio termina |

## 1. Acrônimos e abreviações

**RDC** (Resolução da Diretoria Colegiada da ANVISA), **RLS** (isolamento dos dados por empresa no banco), **Tipo de aviso** (um motivo de aviso previsto, como "registro a vencer"), **Fonte** (a regra do banco que descobre os avisos de um tipo), **Pendência** (aviso cujo problema ainda existe na origem). **Lido** significa "já vi"; **resolvido** significa "o problema acabou".

## 2. Visão geral

Hoje o banco tem só um aviso de verdade: o de **conta bloqueada por tentativas** (`avisos_admin`), sem tela. Esta análise cria a **Central**: uma lista única de avisos por pessoa, mais o **sino** com a contagem dos não lidos.

O desenho central é: **o aviso é calculado a partir do dado**, na hora de olhar. Não há rotina noturna que possa falhar e deixar um registro vencido sem aviso. Cada tipo de aviso tem uma **fonte** (uma regra do banco) e um **destino** (a função de acesso de quem deve ser avisado). Módulos que chegarem depois (Estoque, Controle da Qualidade, Treinamento, Documentos) só **registram a fonte** do seu tipo; a Central não muda.

### Escopo

**Dentro:** sino com contagem; tela Central (lista, filtros, marcar lido, ir à origem); catálogo de tipos de aviso; três tipos iniciais; leitura por pessoa; avisos de prazo calculados com os parâmetros da Configuração.

**Fora:** envio por **e-mail** (D-NOT-04); preferências pessoais de silenciar avisos (D-NOT-05); avisos dos módulos que ainda não existem (reanálise de lote, treinamento, documento, desvio, mudança), que entram quando o módulo chegar; push no celular.

### Atores

| Quem | O que faz |
|---|---|
| Qualquer pessoa logada | Vê os avisos dos tipos cujo destino ela tem permissão de consultar; marca como lido |
| Administrador | Recebe os avisos de acesso (conta bloqueada) e de configuração (parâmetro por definir) |
| Qualidade | Recebe os avisos de registro e, depois, de reanálise, treinamento e documento |
| Módulos (futuros) | Registram a fonte do seu tipo de aviso |

### Antes e depois

| Hoje (legado) | No iLabs |
|---|---|
| Cinco telas de notificação, duas famílias de tabelas paralelas (simples e "GST") | Uma Central e um catálogo de tipos |
| Destinatários digitados como listas de usuários, perfis e cargos em texto | Destino = quem tem a permissão da função do tipo; muda com o perfil, sem manutenção de lista |
| Aviso gravado uma vez; se a rotina falhasse, ninguém era avisado | Aviso calculado do dado: se o problema existe, o aviso existe |
| Lido era marca única, sem saber de quem | Lido **por pessoa** |
| Aviso lido some e o problema continua escondido | Lido ≠ resolvido: a pendência fica na lista até resolver na origem |
| E-mail misturado ao aviso na mesma tela de configuração | E-mail fica para depois (D-NOT-04) |

## 3. Resumo

O **sino** no cabeçalho mostra quantos avisos você ainda não leu. A **Central** lista os avisos com tipo, gravidade (informativo, atenção, crítico), mensagem, data de referência e um botão **Ir para** que abre a tela de origem. Você pode **marcar como lido** (um ou todos). Há dois modos: **Não lidos** e **Pendências** (tudo que ainda existe na origem, lido ou não). O banco decide quem vê o quê, calcula os prazos e guarda o lido.

## 4. Fluxo da tela

### Fluxo principal

1. A pessoa entra; o sino mostra a contagem de não lidos (calculada pelo banco).
2. Abre a Central; vê a lista dos não lidos, os mais graves primeiro.
3. Clica em **Ir para**; a tela de origem abre já no registro. (Só abre se a pessoa tem permissão nela; senão o botão não aparece.)
4. Volta e clica em **Marcar como lido** (ou **Marcar todos**). O sino baixa.
5. Em **Pendências**, vê tudo que ainda precisa de ação, inclusive o que já leu.
6. Quando o problema é resolvido na origem (registro renovado, parâmetro definido), o aviso **some** sem ninguém mexer.

### Fluxos alternativos e de exceção

| Situação | O que acontece |
|---|---|
| Pessoa sem permissão do destino do tipo | Nunca vê esse aviso (nem na contagem) |
| Prazo renovado depois de lido | O aviso antigo some; se vencer de novo, **é um aviso novo** (nova versão) e volta como não lido |
| Parâmetro de antecedência obrigatório sem valor (ex.: aviso de reanálise) | Aparece o aviso "Defina em Configuração…" no lugar do aviso de prazo, com atalho para a Configuração |
| Outra empresa | Não vê nada (RLS) |
| Aviso de conta bloqueada | Continua usando a marca de leitura que já existe; some quando a pessoa é desbloqueada ou a marca é feita |
| Muitos avisos | A lista é paginada; a contagem do sino mostra "99+" a partir de 100 |

## 5. Telas e campos

### Sino (cabeçalho)

Ícone com contagem de não lidos, texto acessível "N avisos não lidos", leva à Central. Atualiza ao entrar e ao navegar (sem consulta repetida a cada segundo).

### Central de Notificações

| Elemento | Descrição |
|---|---|
| Modo | Não lidos (padrão) · Pendências (lidos e não lidos que ainda existem) |
| Filtros | Tipo, gravidade, módulo |
| Linha do aviso | Gravidade (selo), tipo, mensagem, data de referência (ex.: "vence em 12/01/2027"), módulo |
| Ações | **Ir para** (abre a origem), **Marcar como lido**; no topo, **Marcar todos como lidos** |
| Vazio | "Nenhum aviso. Tudo em dia." |

### Tipos de aviso iniciais

| Tipo | Quando existe | Quem vê (destino) | Gravidade | Antecedência |
|---|---|---|---|---|
| `registro_anvisa_a_vencer` | Registro de medicamento vencido ou vencendo | `cadastros.materiais` (consultar) | Atenção; **crítico** se já venceu | Parâmetro `dias_aviso_registro_anvisa` (padrão 90) |
| `parametro_nao_definido` | Parâmetro obrigatório da Configuração sem valor | `cadastros.parametros` (alterar) | Atenção | Não se aplica |
| `bloqueio_por_tentativas` | Conta bloqueada por tentativas de senha, ainda não vista | `acesso.usuarios` (alterar) | Crítico | Não se aplica (usa `avisos_admin`) |

## 6. Requisitos funcionais

| Código | Requisito |
|---|---|
| RF-NOT-001 | O sino mostra a contagem de avisos não lidos da pessoa, calculada pelo banco |
| RF-NOT-002 | A Central lista os avisos da pessoa, dos mais graves para os mais leves e, dentro da gravidade, do prazo mais próximo |
| RF-NOT-003 | O modo Pendências mostra tudo que ainda existe na origem, lido ou não |
| RF-NOT-004 | Filtros por tipo, gravidade e módulo |
| RF-NOT-005 | Cada aviso traz um atalho "Ir para" para a tela de origem, só se a pessoa tem acesso a ela |
| RF-NOT-006 | Marcar um aviso como lido vale só para a pessoa que marcou |
| RF-NOT-007 | Marcar todos como lidos (opcionalmente só de um tipo) |
| RF-NOT-008 | Avisos de prazo são calculados do dado na hora da consulta, sem rotina agendada |
| RF-NOT-009 | O aviso some quando o problema é resolvido na origem |
| RF-NOT-010 | Prazo que muda (renovação, novo vencimento) gera aviso novo, não lido |
| RF-NOT-011 | A antecedência de cada aviso vem de parâmetro da Configuração; se for obrigatório e estiver vazio, aparece o aviso de "defina em Configuração" |
| RF-NOT-012 | O aviso de conta bloqueada (`avisos_admin`) aparece na Central sem ser copiado |
| RF-NOT-013 | Um novo módulo registra o seu tipo de aviso por migração (fonte, destino, gravidade), sem mexer na Central |
| RF-NOT-014 | A Central é paginada e mostra "99+" no sino acima de 99 |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-NOT-001 | **Lido não é resolvido.** Marcar como lido só tira o aviso da contagem; a pendência permanece até a origem ser corrigida |
| RN-NOT-002 | O destino de um tipo é uma **função de acesso**; quem tem a permissão vê o aviso. Não há lista de pessoas digitada |
| RN-NOT-003 | Aviso **crítico** não pode ser silenciado nem escondido; sempre entra na contagem enquanto existir |
| RN-NOT-004 | Aviso de prazo vencido é **crítico**; a vencer é **atenção** |
| RN-NOT-005 | A "versão" do aviso é o prazo de origem (data do vencimento); mudou o prazo, mudou a versão |
| RN-NOT-006 | O catálogo de tipos é definido por migração; a empresa não cria tipo de aviso |
| RN-NOT-007 | Só o banco decide quem vê, calcula prazos e grava o lido; a tela apenas apresenta |
| RN-NOT-008 | O aviso não carrega dado sigiloso além do necessário (nome do material, prazo); nunca senha nem dado pessoal |
| RN-NOT-009 | A leitura é da pessoa autenticada (nunca informada pela tela) |

## 8. Governança e segurança

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF-NOT-001 | Toda tabela nova com RLS por empresa; a pessoa só lê e grava a **própria** leitura |
| RNF-NOT-002 | A fonte de um tipo só pode ser função do catálogo, nunca texto vindo da tela (sem injeção) |
| RNF-NOT-003 | A contagem do sino responde rápido (meta: abaixo de 300 ms com 50 mil materiais) |
| RNF-NOT-004 | Acessibilidade WCAG AA: sino com texto alternativo, contagem anunciada, lista navegável por teclado, gravidade além da cor |
| RNF-NOT-005 | Nenhum canal externo (e-mail, push) nesta fase |

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | "Registro ANVISA de «{material}» vence em {n} dia(s) ({data})." |
| M-02 | "Registro ANVISA de «{material}» venceu em {data}." |
| M-03 | "Defina «{parâmetro}» em Configuração." |
| M-04 | "A conta de {pessoa} foi bloqueada por tentativas de senha." |
| M-05 | "Nenhum aviso. Tudo em dia." |
| M-06 | "Aviso não encontrado ou sem permissão." |

## 10. Rastreabilidade e auditoria

Os avisos **não são registro regulado**: são ferramenta de gestão. Por isso a leitura não entra na trilha de auditoria; ela é guardada por pessoa, com data. O que é regulado (o registro do medicamento, o parâmetro, o bloqueio da conta) continua auditado na sua própria tabela. **Origem das regras:** RDC 658/2022 (controle de validades e prazos), Guia 33/2020 (alertas de eventos e períodos de revisão em sistemas computadorizados). Falha do legado corrigida: aviso dependente de rotina e destinatário em lista digitada.

## 11. Riscos operacionais (estresse)

| # | Cenário | O que o sistema faz |
|---|---|---|
| E1 | Rotina de avisos para de rodar | Não existe rotina: o aviso é calculado do dado a cada consulta |
| E2 | Alguém marca "lido" para fazer o sino zerar | A pendência continua em Pendências; o aviso crítico segue na contagem de pendências críticas |
| E3 | Perfil perde a permissão do destino | Deixa de ver o aviso imediatamente |
| E4 | Empresa grande com milhares de materiais | A fonte usa índice por validade; meta de resposta no RNF-NOT-003 |
| E5 | Parâmetro de antecedência apagado | Cai no aviso M-03 (nunca em silêncio) |
| E6 | Pessoa de outra empresa tenta ler | RLS: nada aparece |
| E7 | Alguém grava leitura de outra pessoa | O banco ignora o usuário informado e usa a pessoa autenticada |
| E8 | Fonte de módulo novo com erro | O erro de uma fonte não derruba a Central: a fonte é isolada e o tipo aparece como "indisponível" para o administrador |

## 12. Casos de teste

| Código | O que testar | Resultado esperado |
|---|---|---|
| CT-NOT-001 | Registro vence em 40 dias, aviso de 90 | Aparece como atenção |
| CT-NOT-002 | Registro vence em 120 dias, aviso de 90 | Não aparece |
| CT-NOT-003 | Registro já vencido | Aparece como crítico |
| CT-NOT-004 | Mudar o parâmetro de 90 para 30 | O aviso de 40 dias some |
| CT-NOT-005 | Renovar o registro | O aviso some sem ação |
| CT-NOT-006 | Marcar como lido | Sai da contagem e continua em Pendências |
| CT-NOT-007 | Renovar para nova data que vence perto | Novo aviso, não lido |
| CT-NOT-008 | Marcar todos como lidos | Contagem zera; pendências intactas |
| CT-NOT-009 | Parâmetro obrigatório sem valor | Aviso "Defina… em Configuração" para quem altera parâmetros |
| CT-NOT-010 | Pessoa sem permissão do destino | Não vê o aviso nem na contagem |
| CT-NOT-011 | Conta bloqueada por tentativas | Administrador vê o aviso crítico |
| CT-NOT-012 | Outra empresa | Não vê nada |
| CT-NOT-013 | Marcar lido de outra pessoa pela API | Recusado (só a própria leitura) |
| CT-NOT-014 | Marcar aviso inexistente | M-06 |
| CT-NOT-015 | Filtrar por tipo e gravidade | Só o filtrado |
| CT-NOT-016 | Mais de 99 avisos | Sino mostra "99+" |
| CT-NOT-017 | Leitura de uma pessoa não afeta a de outra com o mesmo destino | Cada uma com a sua |

## 13. Conclusão da análise

### O que fazer com as telas e tabelas do legado

| Legado | Destino no iLabs |
|---|---|
| Caixa de entrada (`notificacao/default`) | **Central** |
| Notificação padrão (destinatários por usuário, perfil e cargo em texto) | **Sai:** destino é a função de acesso |
| Configurar notificação, tipos e eventos (GST), tempo de resposta e tempo limite | **Adiado:** prazos de resposta de desvio e CAPA vêm com o módulo que os usa, como parâmetro da Configuração |
| Envio de e-mail por evento | **Adiado** (D-NOT-04) |
| Marcas de clique e leitura em tabelas separadas | **Uma leitura por pessoa**, com data |

### Decisões e pendências

| Código | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **D-NOT-01** | Os avisos de prazo são **calculados na hora** a partir do dado, sem rotina agendada? | **Sim.** Nada fica esquecido por falha de rotina e o aviso nunca está desatualizado. | Rotina noturna que grava os avisos (mais rápida de ler, pode falhar e ficar velha). |
| **D-NOT-02** | O destino de cada tipo é **a função de acesso** (quem tem a permissão vê), sem lista de pessoas? | **Sim.** Muda sozinho com perfis e cargos. | Lista de destinatários por tipo, mantida à mão (como no legado). |
| **D-NOT-03** | **Lido não é resolvido**: marcar lido só tira da contagem e o aviso continua em Pendências até resolver na origem? | **Sim.** Evita esconder um vencimento. | Lido some de vez (simples, mas esconde pendência regulatória). |
| **D-NOT-04** | O canal é **só dentro do sistema** agora, com e-mail em fase posterior? | **Sim.** E-mail exige serviço de envio e endereços confirmados. | Já incluir e-mail (maior escopo e dependência externa). |
| **D-NOT-05** | Fica **fora** a opção de a pessoa silenciar tipos de aviso? Aviso crítico nunca se silencia. | **Sim.** Menos tela e menos risco. | Preferências pessoais por tipo (exceto críticos). |
| **D-NOT-06** | Entram já os três tipos (registro ANVISA, parâmetro não definido, conta bloqueada), e os demais com os seus módulos? | **Sim.** São os que têm dado hoje. | Esperar os módulos e lançar a Central vazia. |

### Pronto para virar HU?

Não ainda: faltam as respostas D-NOT-01 a 06. Com elas, o trabalho cabe em três fatias: (1) migração 32 (catálogo de tipos, leitura por pessoa, funções da Central e da contagem, fontes dos três tipos, testes), (2) tela da Central, (3) sino no cabeçalho.

## 14. Pontos de atenção

### O que a norma espera destas telas

- **RDC 658/2022:** validades, reanálises e qualificações precisam ser controladas e vencimentos não podem passar despercebidos.
- **Guia 33/2020:** sistemas computadorizados devem alertar prazos e eventos relevantes e manter registro de quem tomou ciência quando isso for relevante para a qualidade.

### Achados desta análise

| # | Achado |
|---|---|
| A-01 | O legado tem **duas famílias** de tabelas de notificação (a simples e a "GST"), que fazem quase o mesmo |
| A-02 | Os destinatários eram **listas de texto** (usuários, perfis, cargos) dentro de um campo: quebram quando alguém muda de cargo |
| A-03 | O aviso de conta bloqueada existe no banco do iLabs sem nenhuma tela: ninguém o vê |
| A-04 | O aviso de registro ANVISA tinha o prazo escrito na tela; agora vem de parâmetro (já feito na migração 31) |
| A-05 | Dado de decisão pendente: o aviso por e-mail precisa de provedor de envio e de endereços confirmados (D-NOT-04) |
