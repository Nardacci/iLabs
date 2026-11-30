# Roteiro de teste do fluxo P1: acesso e assinatura (versão nova)

![Fluxo P1: acesso e assinatura](diagramas/fluxo-p1-acesso-e-assinatura.png)

*Como ler: **laranja** = o sistema confere (trava); **vermelho** = bloqueio; **verde** = resultado. Clique na imagem para ampliar.*

## Para quem é este roteiro
Para quem vai **executar o fluxo P1 nas telas da versão nova**: o robô de teste (Claude Code, no computador do responsável) ou uma pessoa. Em cada passo: **o que fazer**, **o que deve aparecer**, **o caso do plano** e **o que registrar**. Não é preciso ler o fluxo nem o código. O fluxo que este roteiro segue é a [ficha P1](fluxo-p1-acesso-e-assinatura.md); onde a ficha tem uma etapa que **não existe** na versão nova, o resultado é **"Não existe na versão nova"**, e isso também é resultado.

**Tempo estimado:** 2h30 para a primeira execução completa.

## O contexto

**O que está sendo testado.** Os nove passos de quem **entra no sistema, tem permissão e assina**: cadastrar a empresa, convidar a pessoa, entrar, ligar a verificação em duas etapas, cuidar da senha, definir perfis e permissões, dar e tirar acesso, assinar e consultar acessos e auditoria. A ficha descreve o **modelo ideal do iLabs**; a versão nova é o **mesmo sistema do legado com o front-end atualizado**. Por isso cada resultado é comparado com o que já se sabe e recebe uma **classe**.

**Onde roda.** Ambiente de **teste da versão nova**, só pela VPN, com o **Claude Code no computador do responsável** (Windows, PowerShell) e Playwright por script, **sem** a extensão Claude in Chrome. Só um agente testa por vez. Variáveis de acesso (`LABMEDSYS_URL`, `LABMEDSYS_USUARIO`, `LABMEDSYS_SENHA`) definidas **antes** de abrir o `claude`. **Nenhuma senha, endereço de servidor ou string de conexão vai para arquivo, captura ou chat.** O passo a passo do ambiente está em `homologacao/versao-nova/COMO-TESTAR.md`, no repositório do legado.

**Quem testa.** Logins de teste (os logins podem aparecer nos documentos; a senha, nunca): `t.admin` (administrador), `t.cadastro`, `t.consulta` (só consulta), `t.semadmin`, `t.containativa`, `t.inativo`, `t.vencido`, `t.futuro`, `t.senhavencida` e `t.bloqueio`. Se um usuário não existir, crie pelo caminho **Profissional, depois Conta usuário, depois Perfis**.

**O que já se sabe.** O Principal já passou por 4 rodadas na versão nova (**37 defeitos** registrados; ver `homologacao/versao-nova/1.principal/resumo-versao-nova.md`). Antes de abrir um defeito novo, procure o número em `defeitos-encontrados`. Os casos usam as duas numerações: **`RG-PRI-nnn`** (regressão da versão nova) e **`CT-PRI-nnn`** (plano do legado).

**Como classificar cada resultado:**

| Classe | Significa |
|---|---|
| **Igual** | Mesmo comportamento já conhecido, inclusive a falha (citar o defeito) |
| **Regressão** | Funcionava e quebrou |
| **Melhoria** | Falhava e agora funciona |
| **Novo** | Comportamento sem equivalente anterior |
| **Não existe** | A etapa do fluxo não tem tela na versão nova (lacuna do fluxo) |
| **Bloqueado** | Não deu para executar: registrar o **erro exato**, o passo, e tentar **uma** vez de novo |

## Antes de começar
- Ambiente de **teste**, pela VPN, com as variáveis definidas. Confira se não há outro agente testando.
- Todo registro criado começa com `T.` (se o ponto não for aceito, use `T-` e anote o campo e a mensagem).
- **Os dados de teste ficam no ambiente**: não apague o que não criou, e não limpe no fim.
- **Uma só tentativa de login** com a conta das variáveis; se for recusada com mensagem, **pare e avise**.
- Preencha toda **justificativa** obrigatória antes de gravar. Use só os botões que a tela mostra.
- Nas prioridades **A**, capture cada passo (só a área de conteúdo, **sem senha, token ou CPF completo**); nos demais, o resultado.
- **A senha provisória que aparecer na tela não é copiada** para arquivo nem captura: registre só "apareceu" ou "não apareceu".
- **Use `t.admin` só para administrar.** Na etapa 5 (senha), troque a senha apenas de **contas criadas por você** e de `t.senhavencida`, nunca de `t.admin`.
- Se um passo não puder ser executado (erro de servidor, tela que não abre, usuário bloqueado), **não pule em silêncio**: registre o erro, marque **Bloqueado** e siga.

# Passo a passo

## Etapa 1 · Cadastrar a empresa (etapa nova)

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 1.1 | Sem estar logado, abrir o endereço da versão nova e procurar na tela de entrada um caminho de cadastro ("Deseja se cadastrar?", "Cadastre-se" ou parecido). | Pela ficha: cadastro aberto, com passo a passo de 4 etapas. | etapa nova | **Existe** ou **Não existe na versão nova**. Se existir, capture a tela. |
| 1.2 | **Só se existir:** percorrer as etapas com dados `T.` até o CNPJ, sem concluir se o sistema pedir dado real. | CNPJ conferido; responsável técnico obrigatório; aceite dos termos. | etapa nova | O que foi pedido em cada etapa e as mensagens de recusa. |

## Etapa 2 · Convidar a pessoa (Administração › Profissional e Conta usuário)

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 2.1 | Entrar com `t.admin`. Administração › **Profissional**: incluir um profissional `T.PROFISSIONAL P1` (sem conta). | Profissional gravado. | CT-PRI-040 | O que a tela pediu. |
| 2.2 | Administração › **Conta usuário**: pesquisar o profissional; abrir Editar. Preencher login (`t.p1`) e validade, escolher um perfil e salvar. | Conta criada. Pela ficha: **convite por link que expira**, senha nunca visível. No legado: senha provisória aparece na tela do administrador. | CT-PRI-040 | **Como a pessoa recebe o acesso:** convite por link ou senha na tela? Sem copiar a senha. |
| 2.3 | Informar um login que já existe (maiúsculas e minúsculas diferentes). | "Já existe um usuário cadastrado com esse login." | CT-PRI-042 | A mensagem. |
| 2.4 | Tentar salvar a conta **sem nenhum perfil**. | Recusado. | CT-PRI-043 | A mensagem. |
| 2.5 | Informar validade final menor que a inicial. | "A validade final não pode ser menor que a validade inicial." | CT-PRI-041 | A mensagem. |
| 2.6 | Existe validade para o convite ou para a senha provisória? Procure na conta e na tela. | Pela ficha: link de uso único que expira (por exemplo, em 48 horas). | CT-PRI-039 | **Existe** ou **Não existe**; o prazo, se aparecer. |

## Etapa 3 · Entrar (Login)

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 3.1 | Abrir o endereço da versão nova e tentar Entrar **sem preencher nada**. | O botão fica desabilitado; nada é enviado. | RG-PRI-002 | O resultado. |
| 3.2 | Entrar com `t.cadastro` e a senha certa. | Vai à tela inicial. | RG-PRI-001, CT-PRI-001 | O menu que aparece. |
| 3.3 | Sair. Tentar um **usuário que não existe** e depois `t.cadastro` com a **senha errada**. Copiar as **duas** mensagens. | Pela ficha: **mensagem única**. No legado são diferentes (`DV-PRI-015`). | RG-PRI-003, CT-PRI-003 | **As duas mensagens, palavra por palavra.** São iguais ou diferentes? |
| 3.4 | Entrar com `t.inativo` e com `t.containativa`. | Não entra; mensagem clara. | RG-PRI-004, CT-PRI-004 e 005 | As mensagens e se ficam na tela. |
| 3.5 | Entrar com `t.vencido` e com `t.futuro`. | Mensagens de período de validade. | RG-PRI-005, CT-PRI-006 e 007 | As mensagens. |
| 3.6 | Com `t.bloqueio`, errar a senha repetidas vezes, anotando o que o contador diz a cada tentativa. | Bloqueia na 5ª tentativa; as seguintes também, mesmo com a senha certa. | RG-PRI-006, CT-PRI-008 | **Quantas tentativas** até bloquear e o que o contador mostrou. |
| 3.7 | Com `t.cadastro`, errar 2 vezes, acertar e errar de novo. | O contador volta a "mais 4". | RG-PRI-007, CT-PRI-009 | O contador depois do acerto. |
| 3.8 | Sem estar logado, digitar `/administracao/perfis` no endereço. | Volta ao login. | RG-PRI-008, CT-PRI-020 | O resultado. |
| 3.9 | Logado, ficar sem usar a tela por mais de 10 minutos. | A tela volta sozinha ao login. | RG-PRI-009, CT-PRI-021 | **Hora de início e de queda.** |
| 3.10 | Clicar em Sair. Abrir outra aba da versão nova e outro módulo. | Encerra tudo. | RG-PRI-010, CT-PRI-022 | Se a outra aba continuou logada (`DV-PRI-020`). |
| 3.11 | Depois do login, olhar o **endereço** do navegador e o **armazenamento local** (sem copiar o valor do token). | Nada sensível no endereço. | RG-PRI-011, CT-PRI-023 | Se há token no endereço ou no armazenamento (`DV-PRI-019`), **sem colar o valor**. |

## Etapa 4 · Ligar a verificação em duas etapas (etapa nova)

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 4.1 | Logado, procurar no menu e na área do usuário uma opção de **segurança, verificação em duas etapas ou código do aplicativo autenticador**. | Pela ficha: 2FA obrigatória para quem aprova, opcional para os demais. | etapa nova | **Existe** ou **Não existe na versão nova**. Se existir, capture a tela, sem QR code nem código. |
| 4.2 | **Só se existir:** com um usuário que aprova (por exemplo, `t.admin`), conferir se o sistema **exige** a segunda etapa antes de aprovar. | Aprovar sem 2FA é recusado pelo servidor. | etapa nova | O que aconteceu. |

## Etapa 5 · Cuidar da senha (Troca de senha)
*Use contas criadas na etapa 2 e `t.senhavencida`. **Nunca troque a senha de `t.admin`.***

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 5.1 | Com a conta da etapa 2, trocar a senha (senha atual, nova e confirmação), com uma senha válida. | Troca e entra. | RG-PRI-020, CT-PRI-030 | O resultado. |
| 5.2 | Informar a **senha atual errada**. | Recusa. | RG-PRI-021, CT-PRI-031 | A mensagem. |
| 5.3 | Senhas que violam a composição (a tela tem um padrão). Anotar cada regra e mensagem. | Recusa clara. Pela ficha: mínimo de **12 caracteres**, sem teto baixo. | RG-PRI-022, CT-PRI-032 | **Cada regra e mensagem.** Há limite de 14 caracteres? (`SEG-PRI-11`) |
| 5.4 | Senha muito longa (mais de 14 caracteres). | Pela ficha: aceita. No legado: limite de 14. | RG-PRI-023, CT-PRI-033 | Aceitou ou recusou. |
| 5.5 | Trocar para a mesma senha mudando só maiúsculas e minúsculas. | O legado **aceita** (`DV-PRI-021`). | RG-PRI-024, CT-PRI-034 | O resultado. |
| 5.6 | Reusar uma senha antiga. | Recusa. | RG-PRI-025, CT-PRI-035 | A mensagem. |
| 5.7 | Entrar com `t.senhavencida`. | Vai direto à troca. | RG-PRI-026, CT-PRI-036 | Se foi à troca. Se precisar, peça ao DBA ajustar a validade. |
| 5.8 | Com `t.senhavencida`, na tela de troca, digitar `/administracao/perfis` no endereço. | Volta à troca (`DV-PRI-022`). | RG-PRI-027, CT-PRI-037 | Se abriu outra tela. |
| 5.9 | Confirmação diferente da nova senha. | Recusa na tela. | RG-PRI-028 | A mensagem. |
| 5.10 | Desistir da troca. | Encerra a sessão. | RG-PRI-029 | O resultado. |
| 5.11 | Existe "esqueci minha senha"? Procurar na tela de login. | Pela ficha: link por e-mail, com a mesma resposta exista o e-mail ou não. | etapa nova | **Existe** ou **Não existe**; se existir, a resposta para e-mail inexistente e para e-mail existente. |

## Etapa 6 · Definir perfis e permissões (Administração › Perfil)

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 6.1 | Entrar com `t.admin`. Administração › Perfil: pesquisar por parte do nome, com e sem acento. | Lista abre. "negocios" acha "NEGÓCIOS"? | RG-PRI-030 | O resultado. |
| 6.2 | Incluir sem preencher nada e salvar. | "Preencha os campos obrigatórios antes de salvar." | RG-PRI-031 | A mensagem. |
| 6.3 | Incluir só com a descrição `0.T.PERFIL P1`. | Pede confirmação, grava, aparece na lista. | RG-PRI-031 | O resultado. |
| 6.4 | Abrir o perfil, marcar e desmarcar funções, salvar e reabrir. | As funções voltam como marcadas. | RG-PRI-032, CT-PRI-053 | O resultado. |
| 6.5 | Retirar uma função, salvar e abrir o **histórico**. | O histórico mostra quem, quando e o que mudou. Pela ficha: também o **motivo**. | RG-PRI-033, CT-PRI-053 | Se pediu justificativa e se o motivo ficou no histórico (`DV-PRI-024`). |
| 6.6 | Alterar nome e situação. | Grava. | RG-PRI-034 | Se pediu justificativa. |
| 6.7 | Inativar o perfil e abrir a lista de perfis da Conta usuário. | Some da lista de ativos. | RG-PRI-035, CT-PRI-093 | Se a caixa mostra todos os perfis ou só 10 (`DV-PRI-N-006`). |
| 6.8 | Excluir um perfil **ligado a um usuário**. | Recusa, informando a dependência. | RG-PRI-036 | A mensagem. |
| 6.9 | Abrir `/administracao/perfis` com `t.consulta` e com `t.semadmin`, **pelo menu e pelo endereço direto**. | Sem a função, não abre. | RG-PRI-037, CT-PRI-062 e 063 | Se abriu pelo endereço (`DV-PRI-025`). |
| 6.10 | Com `t.consulta`, abrir um perfil: os campos estão travados? Tentar salvar. | Somente leitura; o servidor recusa. | RG-PRI-038, CT-PRI-050, CT-PRI-070 | Se algum campo ficou editável e se a gravação passou (`DV-PRI-023`). |
| 6.11 | Histórico do perfil com valor longo (mais de 300 caracteres). | Valor completo. | RG-PRI-039, CT-PRI-081 | Se o valor foi cortado em 255. |
| 6.12 | O administrador tenta **mudar o próprio perfil**. | Pela ficha: recusado. | etapa nova | O resultado. |

## Etapa 7 · Dar e tirar acesso (Conta usuário)

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 7.1 | Na conta da etapa 2, adicionar um **segundo perfil** sem justificativa e depois com. Retirar. Abrir o histórico. | Exige justificativa; histórico com NOVO PERFIL e PERFIL EXCLUÍDO. | CT-PRI-046 | O resultado. |
| 7.2 | A pessoa com **dois perfis** tem as permissões somadas? Entrar com ela e abrir telas dos dois perfis. | Pela ficha: somam. | CT-PRI-052 | O que abriu. |
| 7.3 | Fazer o **Reset de senha** de uma conta de teste. | Pede confirmação; vale na hora. Pela ficha: link, sem mostrar a senha. | RG-PRI-006 | Se pediu justificativa e se a senha apareceu (**sem copiar**). |
| 7.4 | Inativar a conta de teste. | A conta fica inativa. | CT-PRI-045 | O resultado. |
| 7.5 | **Duas sessões:** com a pessoa de teste logada em outro navegador, inativar a conta pelo administrador e, na outra sessão, tentar uma ação. | Pela ficha: a sessão encerra **na hora**. | etapa nova | **Quanto tempo** a sessão continuou ativa depois da inativação. |
| 7.6 | Excluir uma conta de teste **sem justificativa** e depois com. | Sem justificativa o servidor recusa. | CT-PRI-049 | A mensagem (a tela pode não mostrar). |
| 7.7 | Excluir um profissional **com conta**. | Recusa. | CT-PRI-048 | A mensagem. |

## Etapa 8 · Assinar (etapa nova, vista dentro de outro módulo)
*O Principal não tem aprovação. A assinatura aparece nas telas de outros módulos; aqui só se procura a janela de assinatura.*

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 8.1 | Abrir uma tela com botão **Aprovar**, **Reprovar** ou **Liberar** (por exemplo, Garantia da Qualidade › Controle de Mudanças › Liberação, ou CQ › Emissão do Laudo Final). Não confirmar ainda. | Pela ficha: janela que pede **a senha de novo** e o significado. | etapa nova | O nome da tela escolhida e o que o botão mostra. |
| 8.2 | **Só com um registro `T.` criado por você:** clicar no botão e observar se pede senha de novo. | Pede senha e grava o significado, a data e a hora. | etapa nova | **Pede senha de novo?** O que ficou no histórico. |
| 8.3 | Tentar **aprovar o que você mesmo elaborou**. | Pela ficha: recusado (quem elabora não assina). | etapa nova | Se foi recusado e a mensagem. |

## Etapa 9 · Consultar acessos e auditoria

| # | O que fazer | O que deve aparecer | Caso | Registrar |
|---|---|---|---|---|
| 9.1 | Abrir o **histórico** de um registro alterado nas etapas anteriores (conta, perfil). | Inclusão, alteração e exclusão completas: usuário, data, hora, justificativa. | RG-PRI-048, CT-PRI-080 | Se algum evento veio sem usuário ou sem justificativa (`DV-PRI-009`, `014`). |
| 9.2 | Comparar a **hora do histórico** com a hora do servidor (relógio da máquina de teste). | Iguais. | RG-PRI-049, CT-PRI-085 | A diferença, se houver. |
| 9.3 | Tentar **editar ou apagar** uma linha do histórico. | Não permite. | CT-PRI-083 | O resultado. |
| 9.4 | Abrir o **relatório de revisão de acessos** e o **registro de acessos**, se existirem. Conferir se as tentativas da etapa 3 aparecem (inclusive as falhas) e se **nenhuma senha** aparece. | Pela ficha: entradas, falhas, bloqueios e trocas, **sem campo de senha**. | CT-PRI-012, CT-PRI-054 | Se as falhas aparecem; **se alguma senha aparece** (`SEG-PRI-02`), **sem copiar o valor**. |

# Tabela de resultados (preencher)

| Passo ou caso | Resultado anterior | Versão nova (o que a tela mostrou) | Classe | Defeito e evidência |
|---|---|---|---|---|
| 1.1 | etapa nova | | | |
| 2.2 | CT-PRI-040 | | | |
| 3.3 | CT-PRI-003 Falhou (`DV-PRI-015`) | | | |
| … | | | | |

Registrar em `resultado.md`, com as capturas em `evidencias/`, na pasta de execução do fluxo, **sem senha, endereço de servidor, token ou caminho de pasta do computador**. Defeito novo: `DV-PRI-N-nnn`, só se **não** estiver nos 37 já registrados.
