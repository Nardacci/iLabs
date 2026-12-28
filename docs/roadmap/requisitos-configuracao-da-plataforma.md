# Requisitos da tela Configuração da Plataforma (AR-CFG-01)

> **Em uma frase:** o que o iLabs precisa fazer para que **cada empresa** defina, num só lugar, os **parâmetros** que a norma deixa para ela decidir (prazos, limites, rigor das regras) e a sua **identidade** (nome, sigla, cidade), com registro de **quem mudou, o quê e por quê**.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** na implantação, a Marina (administradora) abre a Configuração, informa que o prazo de estorno de movimentação é de 24 horas e que o limite de divergência do inventário é 2%. Meses depois, o prazo é reduzido para 12 horas: o sistema pede o motivo, grava, e a auditoria mostra "Marina, 24 → 12, motivo: ...". Se ela deixasse o limite do inventário em branco, o Estoque **recusaria** fechar o inventário e diria "defina o limite em Configuração", em vez de usar um número inventado.
>
> **Por que importa:** a decisão do responsável (22/11/2026) é que o que depende de escolha da empresa vira **parâmetro configurável**, com padrão proposto, e o cliente confirma na implantação ([Como decidir sem a área](como-decidir-sem-a-area.md)). Sem esta tela, cada parâmetro viraria um valor escrito no código, como no legado (a tabela de configuração do Estoque tinha 56 campos soltos, repetidos em três módulos).

> **Rascunho de 29/12/2026, sexto documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md).** Fontes: legado (`SIS_CONFIGURACAO` do Estoque, Produção e Principal), [Como decidir sem a área](como-decidir-sem-a-area.md), [Classificação das perguntas](classificacao-das-perguntas.md), [Cadastros repetidos](cadastros-repetidos.md) (item 12) e o banco atual (`parametros_plataforma`, `politica_seguranca`).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-CFG-01 |
| Tela | Configuração da Plataforma (por empresa) |
| Versão | 0.1 |
| Data | 29/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 29/12/2026 (D-CFG-01 a 06). Migração 31 e tela feitas; aguardam aplicação no Supabase |
| Origem do pedido | Responsável, 29/12/2026: "Pode seguir" (próximo da Onda 1) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 29/12/2026 | Claude | Primeira versão |
| 0.2 | 29/12/2026 | Claude | Decisões D-CFG-01 a 06 aprovadas; migração 31 e tela construídas. Catálogo ficou com 14 parâmetros (4 de identidade e 10 de estoque e qualidade) |

## 1. Acrônimos e abreviações

**RDC** (Resolução da Diretoria Colegiada da ANVISA), **BPF** (Boas Práticas de Fabricação), **RLS** (isolamento dos dados por empresa no banco), **2FA** (dupla verificação de identidade), **FEFO** (o lote que vence primeiro é sugerido primeiro). **Parâmetro** é um ajuste que a empresa define; **padrão** é o valor proposto pelo sistema; **obrigatório sem padrão** é o parâmetro numérico que a empresa **precisa** preencher.

## 2. Visão geral

Hoje existem **dois** tipos de ajuste no banco, e nenhum tem tela:

1. **Parâmetros da plataforma** (`parametros_plataforma`): valores do **produto**, iguais para todas as empresas (dias de teste, carência, renovação de atividade). **Não** são desta tela; continuam sob a guarda de quem opera o iLabs.
2. **Política de segurança** (`politica_seguranca`, uma linha por empresa): senha, bloqueio, inatividade, 2FA. O banco já tem a função `alterar_politica_seguranca` (com motivo e auditoria), **mas não há tela** que a chame.

Esta análise acrescenta o terceiro tipo, os **parâmetros da empresa** (prazos, limites e rigor das regras de cada módulo), e reúne os três grupos numa **única tela com abas**: **Identidade**, **Estoque e qualidade** e **Segurança**.

### Escopo

**Dentro:** tela com abas; catálogo de parâmetros no banco (rótulo, tipo, faixa, padrão, se é obrigatório); valores por empresa; gravação de **todas as mudanças de uma vez** com motivo; marca "diferente do padrão"; histórico por parâmetro (da auditoria); exportação; uso do mesmo catálogo pelos outros módulos.

**Fora:** logotipos e imagens (dependem de armazenamento de arquivos; D-CFG-06); modelos de etiqueta e de relatório (viram cadastro próprio quando o módulo chegar); assinaturas digitadas em relatório (substituídas pela assinatura eletrônica); os parâmetros da plataforma (`parametros_plataforma`).

### Atores

| Quem | O que faz |
|---|---|
| Administrador da empresa | Define e altera os parâmetros (função `cadastros.parametros`, alterar) |
| Qualidade | Consulta e imprime; confirma os parâmetros de rigor na implantação |
| Demais usuários | Não veem a tela; sofrem o efeito dos parâmetros nas outras telas |
| Auditor/inspetor | Lê o histórico de cada parâmetro |

### Antes e depois

| Hoje (legado) | No iLabs |
|---|---|
| 56 campos soltos numa tabela de configuração por módulo, repetidos | Um catálogo único; cada parâmetro tem dono (módulo), rótulo, faixa e padrão |
| Número escrito no código ou chutado | Parâmetro numérico **obrigatório sem padrão**: vazio bloqueia o uso e diz o que falta |
| Quem mudou e por quê: ninguém sabe | Toda mudança tem motivo, autor e valor anterior na auditoria |
| Nome de quem assina o relatório digitado na configuração | Assinatura eletrônica da pessoa autenticada; nada digitado |
| Política de segurança sem tela | Aba **Segurança** chama a função que já existe |

## 3. Resumo

Uma tela com três abas. Cada parâmetro aparece com **rótulo claro**, **ajuda** (o que muda se alterar), **valor atual**, **padrão** e selo **"diferente do padrão"**. O botão **Salvar** pede **um motivo** e grava todas as mudanças **de uma vez** (ou nenhuma). O banco confere tipo e faixa em toda gravação; a tela só ajuda.

## 4. Fluxo da tela

### Fluxo principal

1. A administradora abre **Configuração da Plataforma**; a tela lista os parâmetros por aba, com o valor atual (ou "não definido" nos obrigatórios).
2. Altera um ou mais valores. A tela marca em destaque os obrigatórios ainda vazios.
3. Clica em **Salvar**; a janela mostra **o que mudou** (antes → depois) e pede o **motivo**.
4. Confirma. O banco confere permissão, tipo, faixa e motivo, grava tudo numa transação e registra na auditoria.
5. A tela recarrega e mostra a confirmação.

### Fluxos alternativos e de exceção

| Situação | O que acontece |
|---|---|
| Nenhum valor mudou | "Nada mudou." (não grava, não registra) |
| Valor fora da faixa (ex.: inatividade de 500 minutos) | Recusa com a faixa permitida, nada é gravado |
| Obrigatório apagado depois de definido | Permitido só para os que a norma não exige sempre; a mensagem avisa que a função que usa o parâmetro ficará bloqueada |
| Parâmetro de rigor afrouxado (ex.: deixar de exigir justificativa no FEFO) | Grava, mas a auditoria marca "afrouxou o padrão" e a tela mostra o selo (D-CFG-04) |
| Quem só consulta | Vê tudo, não altera |
| Outra empresa | Não vê nada (RLS) |
| Duas pessoas editam ao mesmo tempo | A segunda grava sobre o valor já mudado; a auditoria guarda os dois; a tela avisa se o valor mudou desde que abriu (conferência por data de atualização) |

## 5. Telas e campos

### Aba Identidade

| Campo | Tipo | Regra |
|---|---|---|
| Nome de exibição | texto, até 100 | Obrigatório; aparece nos relatórios e cabeçalhos |
| Sigla | texto, até 20 | Opcional; maiúsculas |
| Cidade padrão | texto | Opcional; só sugere nos formulários de endereço |
| UF padrão | lista de UF | Opcional; só sugere |

> O nome oficial e o CNPJ da empresa continuam em **Pessoas jurídicas** (a empresa é uma delas), sem repetir aqui (Cadastros repetidos, item 12).

### Aba Estoque e qualidade (catálogo inicial)

Só entram parâmetros que a análise **já decidiu** que existem. Os de módulos futuros entram no catálogo quando o módulo chegar.

| Chave | Rótulo | Tipo | Padrão | Origem |
|---|---|---|---|---|
| `fefo_exige_justificativa` | Exigir justificativa ao usar lote que não é o que vence primeiro | sim/não | **sim** | Decisão 22/11/2026 (item 5) |
| `reserva_desde_aprovacao` | O pedido reserva o lote desde a aprovação (e não só da separação) | sim/não | **sim** | Pergunta 6-3 |
| `bloqueia_capacidade_endereco` | Bloquear entrada que passa da capacidade do endereço | sim/não | **sim** | Pergunta 5-2, art. 159 |
| `prazo_estorno_horas` | Prazo máximo para estornar uma movimentação | inteiro (horas) | **obrigatório sem padrão** | Pergunta 5-3, art. 125 |
| `limite_divergencia_inventario_pct` | Divergência do inventário que exige aprovação da Qualidade | decimal (%) | **obrigatório sem padrão** | Fluxo 10 |
| `reanalise_bloqueia_saldo_inteiro` | Reanálise bloqueia o saldo inteiro do lote (e não só o não usado) | sim/não | **sim** | Pergunta 4-5, art. 189 |
| `validade_kit_dias` | Validade padrão de um kit de pesagem | inteiro (dias) | **obrigatório sem padrão** | Legado `VALIDADE_KIT` |
| `margem_remessa_pct` | Margem de tolerância na remessa | decimal (%) | **obrigatório sem padrão** | Legado `MARGEM_REMESSA` |
| `dias_aviso_registro_anvisa` | Avisar registro ANVISA a vencer com antecedência de | inteiro (dias) | 90 | Hoje fixo na tela do Material (D-MA-04) |
| `dias_aviso_reteste` | Avisar reanálise (reteste) a vencer com antecedência de | inteiro (dias) | **obrigatório sem padrão** | Central de Notificações |

### Aba Segurança

Os nove campos que já existem em `politica_seguranca` (tamanho e validade da senha, minutos de inatividade, tentativas, janela e tempo de bloqueio, validade do convite, 2FA para quem aprova e para administradores), **com as faixas que o banco já impõe** (por exemplo, senha de no mínimo 12 caracteres). A gravação usa a função existente `alterar_politica_seguranca`.

## 6. Requisitos funcionais

| Código | Requisito |
|---|---|
| RF-CFG-001 | A tela tem as abas Identidade, Estoque e qualidade e Segurança |
| RF-CFG-002 | Cada parâmetro mostra rótulo, ajuda, valor atual, padrão e selo "diferente do padrão" |
| RF-CFG-003 | Parâmetro obrigatório sem padrão aparece como "não definido" até a empresa preencher |
| RF-CFG-004 | Salvar mostra o que mudou (antes → depois) e exige motivo |
| RF-CFG-005 | Todas as mudanças de uma gravação entram juntas ou nenhuma entra |
| RF-CFG-006 | Tipo e faixa de cada valor são conferidos pelo banco em toda gravação |
| RF-CFG-007 | Outra funcionalidade lê o parâmetro por uma função única do banco, que devolve o valor da empresa ou o padrão; se o parâmetro é obrigatório e está vazio, recusa com a mensagem M-02 |
| RF-CFG-008 | Cada parâmetro tem histórico (quem, quando, antes, depois, motivo) lido da auditoria |
| RF-CFG-009 | A aba Segurança grava pela função `alterar_politica_seguranca` já existente |
| RF-CFG-010 | Exportação da lista de parâmetros e valores (permissão de imprimir), registrada na auditoria |
| RF-CFG-011 | O aviso de registro ANVISA a vencer, hoje com 90 dias escrito na tela do Material, passa a ler `dias_aviso_registro_anvisa` |
| RF-CFG-012 | Mudança que afrouxa um parâmetro de rigor é marcada na auditoria como "afrouxou o padrão" |
| RF-CFG-013 | A tela avisa se algum valor mudou desde que foi aberta, antes de gravar |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-CFG-001 | O catálogo (chave, tipo, faixa, padrão, obrigatoriedade) é definido **por migração**; a empresa só preenche valores. Ninguém cria parâmetro pela tela |
| RN-CFG-002 | Número que a norma deixa para a empresa **não tem padrão inventado**: é obrigatório e o uso fica bloqueado até ser preenchido ([Como decidir sem a área](como-decidir-sem-a-area.md), regra do tipo B) |
| RN-CFG-003 | Escolha de rigor tem padrão **mais seguro**; afrouxar exige motivo e fica marcado |
| RN-CFG-004 | Toda alteração exige motivo e é auditada; a auditoria não se apaga |
| RN-CFG-005 | Só a própria empresa lê e altera os seus parâmetros (RLS) |
| RN-CFG-006 | O padrão de um parâmetro **mudado por migração** não altera o valor já definido pela empresa |
| RN-CFG-007 | Parâmetros da plataforma (`parametros_plataforma`) **não** aparecem nesta tela |
| RN-CFG-008 | Parâmetro não se exclui: se sai do catálogo, fica marcado como "descontinuado" e a empresa deixa de vê-lo |
| RN-CFG-009 | Nenhum parâmetro guarda senha, chave, endereço de servidor ou arquivo |
| RN-CFG-010 | Quem altera um parâmetro de rigor não pode ser quem o usa para aprovar a própria exceção (segregação: registrada na auditoria; conferência completa vem com o fluxo de exceções) |

## 8. Governança e segurança

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF-CFG-001 | Permissão por função: `cadastros.parametros` (consultar, alterar, imprimir) e a existente `acesso.politica_seguranca` |
| RNF-CFG-002 | Toda tabela nova com RLS por `empresa_id`; catálogo legível por todos e não gravável pela tela |
| RNF-CFG-003 | Gravação só por função do banco (nunca `update` direto) |
| RNF-CFG-004 | Acessibilidade WCAG AA: abas por teclado, foco, rótulos, erro lido por leitor de tela |
| RNF-CFG-005 | O valor anterior fica na auditoria mesmo depois de nova mudança |

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | "Sem permissão para alterar a configuração." |
| M-02 | "Defina «{rótulo}» em Configuração antes de usar esta função." |
| M-03 | "Valor fora da faixa permitida ({mín} a {máx})." |
| M-04 | "Nada mudou." |
| M-05 | "Informe o motivo da alteração." |
| M-06 | "O valor de «{rótulo}» mudou desde que você abriu a tela. Recarregue e confira." |
| M-07 | "Configuração salva. {n} parâmetros alterados." |

## 10. Rastreabilidade e auditoria

Cada valor alterado gera uma linha na auditoria (tabela, chave, antes, depois, motivo, quem, quando). O histórico por parâmetro lê essas linhas. **Origem das regras:** RDC 658/2022 (arts. 121, 125, 159, 189, 362) e Guia 33/2020 (controle de configuração: itens sobre segurança e gerenciamento de mudanças). Falha do legado corrigida: configuração sem registro de mudança e com assinatura digitada.

## 11. Riscos operacionais (estresse)

| # | Cenário | O que o sistema faz |
|---|---|---|
| E1 | Obrigatório esquecido na implantação | A função que o usa recusa com M-02; a Configuração mostra "não definido" em destaque |
| E2 | Empresa afrouxa regra para "passar" numa inspeção | O registro fica marcado "afrouxou o padrão", com motivo e autor |
| E3 | Duas pessoas gravam ao mesmo tempo | Conferência por data de atualização (M-06); auditoria guarda as duas |
| E4 | Valor com tipo errado (texto no lugar de número) | Recusa do banco (M-03) |
| E5 | Migração futura muda um padrão | Valor já definido pela empresa é mantido (RN-CFG-006) |
| E6 | Pessoa de outra empresa tenta ler | RLS: nada aparece |
| E7 | Alguém tenta gravar direto na tabela | Sem permissão de `update`; só a função grava |
| E8 | 2FA exigido a quem aprova, mas ninguém tem 2FA | A função de segurança mantém as regras já existentes; a tela avisa quantas pessoas ficariam sem acesso (cenário a tratar na análise de acesso) |

## 12. Casos de teste

| Código | O que testar | Resultado esperado |
|---|---|---|
| CT-CFG-001 | Abrir a tela como administrador | Mostra as três abas com valores e padrões |
| CT-CFG-002 | Obrigatório sem padrão nunca preenchido | Aparece "não definido" |
| CT-CFG-003 | Salvar sem motivo | Recusa (M-05) |
| CT-CFG-004 | Salvar sem mudar nada | "Nada mudou." |
| CT-CFG-005 | Valor fora da faixa | Recusa (M-03), nada gravado |
| CT-CFG-006 | Duas mudanças, uma inválida | Nenhuma é gravada |
| CT-CFG-007 | Alterar prazo de estorno de 24 para 12 | Grava; auditoria tem 24 → 12 e o motivo |
| CT-CFG-008 | Afrouxar `fefo_exige_justificativa` | Grava; marcado "afrouxou" |
| CT-CFG-009 | Função do Estoque usa parâmetro obrigatório vazio | Recusa com M-02 |
| CT-CFG-010 | Usuário só com consulta tenta salvar | Recusa (M-01) |
| CT-CFG-011 | Outra empresa lê os parâmetros | Nada aparece |
| CT-CFG-012 | `update` direto na tabela pela API | Recusado |
| CT-CFG-013 | Aba Segurança: senha mínima 8 | Recusa pela faixa do banco |
| CT-CFG-014 | Mudar `dias_aviso_registro_anvisa` para 30 | O aviso do Material passa a usar 30 |
| CT-CFG-015 | Valor mudou em outra janela | Aviso M-06 antes de gravar |
| CT-CFG-016 | Exportar | Arquivo gerado e linha de emissão na auditoria |
| CT-CFG-017 | Migração muda o padrão de um parâmetro já definido | Valor da empresa não muda |

## 13. Conclusão da análise

### O que fazer com os 56 campos do legado

| Grupo do legado | Campos | Destino no iLabs |
|---|---|---|
| Identidade | nome, sigla, cidade e estado padrão, cliente padrão | Aba Identidade (nome, sigla, cidade, UF); "cliente padrão" e "empresa padrão" saem (a empresa é o contexto) |
| Imagens | logotipo, logotipo do relatório, 4 imagens | **Adiados** (D-CFG-06), dependem de armazenamento de arquivos |
| Versão e ambiente | `VERSAO_SISTEMA`, `AMBIENTE_SISTEMA` | **Saem:** pertencem ao produto, não à empresa |
| Centros de custo por módulo | produção, CQ, comercial, SGE | **Saem:** o centro de custo é atributo do processo, pelo cadastro **Centros de custo** |
| Assinaturas de relatório (título e nome digitados, 6 pares) | `GMM_ASSINATURA*`, `REL_ASSINATURA*` | **Saem:** assinatura eletrônica da pessoa autenticada. Nome digitado em configuração é falha do legado |
| Formato do código (`GMM_COD_*`, ano, mês, dia, fixo, sequência) | 6 campos | **Adiados** para a análise do lote/código (Onda 2a) |
| Quarentena e recebimento | `AUTORIZA_RECEBIMENTO`, `AGUARDAR_LIBERACAO_PA` | **Saem:** o lote nasce em quarentena sempre (pergunta 1-1, art. 157); não é opção |
| Amostra | `AMOSTRA_PRODUCAO`, `AUTO_ATENDIMENTO_AMOSTRA`, `LACRE_AMOSTRA_CQ/NF` | Analisados com o CQ (Onda 2b); entram no catálogo se sobreviverem |
| Etiqueta do CQ | 3 versões | **Saem:** modelo de etiqueta vira cadastro próprio |
| Pesagem | `PERCENTUAL_PESAGEM`, `CONFERENCIA_PESAGEM`, `VALIDADE_KIT` | Com a Produção; `validade_kit_dias` já entra (obrigatório sem padrão) |
| Remessa | `ID_TIPO_REMESSA`, `MARGEM_REMESSA` | `margem_remessa_pct` entra; tipo de remessa é cadastro |
| Endereço e integração | `CTRL_ENDERECO`, `INTEGRACAO_PRODUCAO` | **Saem:** controle de endereço é regra fixa do Estoque; integração é desenho, não opção |

### Decisões e pendências

| Código | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **D-CFG-01** | O catálogo de parâmetros fica **no banco**, definido por migração, e a empresa só preenche valores? | **Sim.** Garante tipo, faixa e padrão iguais para todos e deixa a regra no banco. | Tabela livre de chave e valor (a empresa cria o que quiser; sem conferência de tipo). |
| **D-CFG-02** | A tela grava **todas as mudanças de uma vez**, por uma função do banco, com um motivo só? | **Sim.** Evita configuração pela metade. | Um motivo por parâmetro (mais registro, mais cliques). |
| **D-CFG-03** | Parâmetro numérico **obrigatório sem padrão** bloqueia a função que o usa até ser preenchido? | **Sim**, com a mensagem M-02. Não inventa número (regra do tipo B). | Usar um padrão provisório e avisar. |
| **D-CFG-04** | Afrouxar um parâmetro de rigor grava a mudança **marcada na auditoria** e com selo "diferente do padrão", sem exigir segunda pessoa? | **Sim** nesta fase. Uma segunda assinatura entra com o fluxo de exceções. | Exigir assinatura de uma segunda pessoa (Qualidade) já agora. |
| **D-CFG-05** | A aba Segurança entra nesta tela, usando a função `alterar_politica_seguranca` que já existe? | **Sim.** Tira a política de segurança do "sem tela". | Tela própria em "Minha conta" ou em Acesso. |
| **D-CFG-06** | Logotipos e imagens ficam **fora** desta fatia, até haver armazenamento de arquivos? | **Sim.** Identidade só com texto agora. | Guardar o caminho do arquivo como texto (frágil). |

Dependem de decisão externa a esta tela: o valor de cada obrigatório sem padrão (**cliente confirma na implantação**).

### Pronto para virar HU?

Não ainda: faltam as respostas D-CFG-01 a 06. Com elas, o trabalho cabe em três fatias: (1) migração 31 (catálogo, valores, funções de leitura e gravação, permissão, testes), (2) tela com abas reaproveitando o padrão de formulário próprio, (3) ligação do aviso do Material ao parâmetro (RF-CFG-011).

## 14. Pontos de atenção

### O que a norma espera destas telas

- **RDC 658/2022:** a empresa deve ter controle de mudanças e registro de quem alterou o quê (arts. 121 e 125); o sistema computadorizado deve restringir o acesso e manter trilha de auditoria (Guia 33/2020).
- **Boa prática:** configuração é "dado mestre": mudou, registra, e a mudança não se faz sem justificativa.

### Achados desta análise

| # | Achado |
|---|---|
| A-01 | A política de segurança existe no banco, com função de alteração, mas **não tem tela**: hoje só dá para mudá-la por SQL |
| A-02 | O aviso de registro a vencer usa **90 dias escritos na tela** do Material: regra no front, que passa a vir do parâmetro (RF-CFG-011) |
| A-03 | No legado, nome e cargo de quem assina relatório eram **digitados na configuração**: não é assinatura, é texto |
| A-04 | A mesma configuração (nome do cliente, sigla, logotipo) era digitada em três módulos |
