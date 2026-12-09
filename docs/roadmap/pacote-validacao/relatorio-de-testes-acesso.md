# Relatório de testes: Acesso e assinatura

> **Em uma frase:** o que os testes automáticos do banco verificam hoje para cada requisito de acesso e assinatura.
>
> **Por que importa:** a IN 134/2022 (arts. 22 e 23) pede evidência dos testes; este relatório mostra o que existe e o que ainda falta.

> **Rascunho de 09/12/2026, gerado por script a partir do repositório.** Nada aqui foi assinado: quem declara o sistema apto para uso é a empresa. Campos entre colchetes são da empresa.

## 1. Resumo
- **10 requisitos**, **89 verificações automáticas** ligadas a eles. Todas passam na verificação automática do repositório a cada alteração (316 testes da aplicação mais os do banco).
- **Execuções assinadas pelo cliente: 0.** Elas só existirão com as telas de execução (fase 1) ou pelo preenchimento da aba "Execuções" da planilha.
- **Limites e erros (art. 23 §1):** ainda não classificados por tipo; sem esta classificação não há como afirmar a cobertura.
- **Ambiente (art. 23 §2):** os testes rodam em um banco em memória, que **não é** o banco do serviço real; a adequação do ambiente deve ser avaliada pela empresa.

## 2. Verificações por requisito
### RF-ACE-001: Login com e-mail inexistente e com senha errada mostra a mesma mensagem

3 verificações automáticas.

1. registrar falha devolve o mesmo tipo de resposta para e-mail inexistente e existente (`testes_login_seguranca.mjs:45`)
2. bloquear_por_tentativas responde igual (falso) para e-mail inexistente e existente com poucas falhas (`testes_login_seguranca.mjs:48`)
3. a falha de e-mail inexistente não aparece para nenhuma empresa (`testes_login_seguranca.mjs:50`)

### RF-ACE-002: A senha digitada nunca aparece em registro, tela ou e-mail

3 verificações automáticas.

1. nenhuma tabela de segurança tem coluna de senha ou token (`testes_login_seguranca.mjs:55`)
2. as funções de registro de acesso não recebem senha (`testes_login_seguranca.mjs:56`)
3. assinar_registro não recebe o usuário (vem do servidor) (`testes_login_seguranca.mjs:57`)

### RF-ACE-003: Perfil só de consulta não grava em nenhuma tabela (o banco recusa)

4 verificações automáticas.

1. função ${nome} confere a permissão no servidor (consulta recusado) (`testes_login_seguranca.mjs:98`)
2. só 17 tabelas aceitam gravação pela API (cadastros, perfis, profissionais, estrutura, material e o nome do usuário) (`testes_login_seguranca.mjs:107`)
3. toda política de gravação confere função e ação (pode) (`testes_login_seguranca.mjs:109`)
4. todas as tabelas do schema ilab têm RLS ligada (`testes_login_seguranca.mjs:112`)

### RF-ACE-004: A empresa A não lê nem grava dados da B

9 verificações automáticas.

1. administrador B cria convite na empresa B (`testes_login_seguranca.mjs:118`)
2. A não lê convites da B (`testes_login_seguranca.mjs:120`)
3. A não lê a política da B (`testes_login_seguranca.mjs:121`)
4. A não lê acessos da B (`testes_login_seguranca.mjs:122`)
5. A não lê assinaturas da B (`testes_login_seguranca.mjs:123`)
6. A não convida com perfil da B (`testes_login_seguranca.mjs:125`)
7. A não inativa usuário da B (`testes_login_seguranca.mjs:127`)
8. A não troca o perfil de usuário da B (`testes_login_seguranca.mjs:129`)
9. listar_usuarios da A não traz usuários da B (`testes_login_seguranca.mjs:130`)

### RF-ACE-005: Convite expirado ou já usado é recusado

16 verificações automáticas.

1. convite vale 48 horas por padrão (`testes_login_seguranca.mjs:136`)
2. o token não fica gravado (só o hash de 64 caracteres) (`testes_login_seguranca.mjs:138`)
3. a API não lê nem o hash do token (`testes_login_seguranca.mjs:143`)
4. a auditoria do convite não guarda o hash (`testes_login_seguranca.mjs:145`)
5. convite com token errado é recusado (`testes_login_seguranca.mjs:149`)
6. convite de outro e-mail é recusado (`testes_login_seguranca.mjs:152`)
7. convite vencido é recusado (`testes_login_seguranca.mjs:157`)
8. a tela vê "vencido" sem estar logada (`testes_login_seguranca.mjs:159`)
9. token inventado aparece como inválido (`testes_login_seguranca.mjs:160`)
10. visitante sem login não aceita convite (`testes_login_seguranca.mjs:162`)
11. reenviar o convite cancela o anterior (`testes_login_seguranca.mjs:166`)
12. convite válido cria o usuário com o perfil proposto (`testes_login_seguranca.mjs:169`)
13. convite já usado é recusado (`testes_login_seguranca.mjs:171`)
14. a tela vê "usado" sem estar logada (`testes_login_seguranca.mjs:173`)
15. o convite aceito fica registrado nos acessos (`testes_login_seguranca.mjs:175`)
16. não convida e-mail que já é usuário (`testes_login_seguranca.mjs:178`)

### RF-ACE-006: Aprovar, reprovar ou liberar exige nova assinatura e grava o significado

16 verificações automáticas.

1. quem aprova precisa do segundo fator (política da empresa) (`testes_login_seguranca.mjs:183`)
2. senha errada: assinatura não é gravada (`testes_login_seguranca.mjs:186`)
3. senha errada vira falha no registro de acessos (`testes_login_seguranca.mjs:188`)
4. motivo curto é recusado (`testes_login_seguranca.mjs:191`)
5. perfil sem a função não assina com outro significado (`testes_login_seguranca.mjs:193`)
6. não se assina registro da trilha (`testes_login_seguranca.mjs:195`)
7. registro inexistente é recusado (`testes_login_seguranca.mjs:197`)
8. senha correta: assinatura gravada (`testes_login_seguranca.mjs:199`)
9. assinatura grava o usuário autenticado, o significado, o motivo e o segundo fator (`testes_login_seguranca.mjs:202`)
10. a data e a hora vêm do servidor (`testes_login_seguranca.mjs:204`)
11. a senha digitada não está em nenhum registro (`testes_login_seguranca.mjs:205`)
12. o administrador não assina aprovação (a validar com a Qualidade) (`testes_login_seguranca.mjs:208`)
13. o administrador lê as assinaturas da empresa (`testes_login_seguranca.mjs:209`)
14. autor assina sem segundo fator (não aprova) (`testes_login_seguranca.mjs:212`)
15. quem tem 2FA cadastrado precisa confirmar o código para assinar (`testes_login_seguranca.mjs:217`)
16. com o código confirmado, assina (`testes_login_seguranca.mjs:220`)

### RF-ACE-007: Quem elaborou não aprova o próprio registro

6 verificações automáticas.

1. quem criou o registro não o aprova (`testes_login_seguranca.mjs:229`)
2. outra pessoa aprova o mesmo registro (`testes_login_seguranca.mjs:232`)
3. quem assinou como autor não aprova o mesmo registro (`testes_login_seguranca.mjs:236`)
4. usuário com mais de um perfil aparece com os dois (`testes_login_seguranca.mjs:238`)
5. controle: quem tem a função grava o mesmo endereço que a consulta não grava (`testes_login_seguranca.mjs:242`)
6. controle: quem tem a função grava a pessoa jurídica (`testes_login_seguranca.mjs:244`)

### RF-ACE-008: Inativar usuário encerra as sessões dele na hora

9 verificações automáticas.

1. inativar sem motivo é recusado (`testes_login_seguranca.mjs:251`)
2. ninguém inativa a si mesmo (`testes_login_seguranca.mjs:253`)
3. as sessões ainda existem antes de inativar (`testes_login_seguranca.mjs:255`)
4. inativar com motivo funciona (`testes_login_seguranca.mjs:258`)
5. as sessões da pessoa inativada foram encerradas na hora (`testes_login_seguranca.mjs:260`)
6. a inativação e o motivo ficam na auditoria (`testes_login_seguranca.mjs:261`)
7. a pessoa inativada não lê mais nada, mesmo com o login ainda válido (`testes_login_seguranca.mjs:263`)
8. inativar por qualquer caminho encerra as sessões (`testes_login_seguranca.mjs:267`)
9. reativar também exige motivo e funciona (`testes_login_seguranca.mjs:271`)

### RF-ACE-009: Mudança de perfil e de permissão deixa histórico com antes, depois e motivo

10 verificações automáticas.

1. trocar perfil sem motivo é recusado (`testes_login_seguranca.mjs:276`)
2. ninguém muda o próprio perfil (`testes_login_seguranca.mjs:278`)
3. trocar para nenhum perfil é recusado (para retirar o acesso, inativa-se) (`testes_login_seguranca.mjs:280`)
4. trocar perfil com motivo funciona (dois perfis) (`testes_login_seguranca.mjs:282`)
5. a auditoria guarda os perfis de antes e de depois, o motivo e quem mudou (`testes_login_seguranca.mjs:285`)
6. mudar permissão do perfil sem motivo é recusado (`testes_login_seguranca.mjs:289`)
7. mudar permissão do perfil com motivo funciona (`testes_login_seguranca.mjs:291`)
8. a auditoria da permissão guarda antes, depois e motivo (`testes_login_seguranca.mjs:294`)
9. não se altera permissão de perfil de outra empresa (`testes_login_seguranca.mjs:297`)
10. depois da operação o motivo não vaza para as gravações seguintes (`testes_login_seguranca.mjs:300`)

### RF-ACE-010: Depois do limite de tentativas erradas, o acesso é bloqueado e o administrador é avisado

13 verificações automáticas.

1. 4 falhas ainda não bloqueiam (`testes_login_seguranca.mjs:305`)
2. a 5ª falha em 15 minutos bloqueia (`testes_login_seguranca.mjs:307`)
3. repetir não bloqueia de novo nem duplica o aviso (`testes_login_seguranca.mjs:308`)
4. o administrador recebe 1 aviso do bloqueio (`testes_login_seguranca.mjs:310`)
5. o bloqueio fica no registro de acessos (`testes_login_seguranca.mjs:311`)
6. a pessoa bloqueada não lê nem grava, mesmo com o login certo (`testes_login_seguranca.mjs:313`)
7. a pessoa bloqueada consegue ver o próprio estado (a tela explica) (`testes_login_seguranca.mjs:314`)
8. falhas antigas (fora dos 15 minutos) não contam (`testes_login_seguranca.mjs:321`)
9. o administrador desbloqueia com motivo (`testes_login_seguranca.mjs:324`)
10. depois de desbloquear a pessoa volta a ler (`testes_login_seguranca.mjs:326`)
11. depois do desbloqueio a contagem recomeça (`testes_login_seguranca.mjs:328`)
12. o administrador lê o registro de acessos da empresa (`testes_login_seguranca.mjs:330`)
13. quem não tem a função só lê os próprios acessos (`testes_login_seguranca.mjs:332`)
