# Passo 3, fluxo P1: entrar no sistema, ter permissão e assinar (acesso e assinatura, Principal)

![Fluxo P1: acesso e assinatura](diagramas/fluxo-p1-acesso-e-assinatura.png)

*Como ler: **laranja** = o sistema confere (trava); **vermelho** = bloqueio; **verde** = resultado. Clique na imagem para ampliar.*

*Coluna "Onde no sistema": o caminho no sistema atual (legado), no formato **Módulo › Menu › Tela**. Onde diz "tela nova", a tela não existe hoje e será criada.*

> **Em uma frase:** é o caminho de **quem pode entrar, o que cada pessoa pode fazer e como cada decisão importante fica assinada**: do convite até a assinatura que aprova um laudo.
>
> **Exemplo do dia a dia (ilustrativo, os nomes são inventados):** a Renata é convidada por e-mail, define a senha e liga a verificação em duas etapas. Ela tem o perfil de analista: pode digitar resultados, mas não pode aprovar o laudo. Se ela tentar aprovar pelo endereço da tela, o banco recusa. Quando o chefe do laboratório aprova, ele digita a senha de novo, e o sistema grava quem assinou, quando e por quê.
>
> **Por que importa:** a norma pede que cada ação tenha **dono identificado** e que o sistema controle o acesso e proteja os dados contra mudança não autorizada. No sistema atual, o usuário só de consulta gravava em 12 telas e a conferência era feita só na tela.
>
> *Palavra que não conhece? Veja o documento "Glossário" (grupo "Para começar" da lista do estudo). Aqui: **perfil** é o conjunto de funções e ações que uma pessoa pode usar; **2FA** é a segunda etapa de verificação, com código do celular; **assinatura eletrônica** é a confirmação com senha de novo, que grava o significado da decisão.*

**Análise de 30/11/2026. Rascunho para validação do responsável.** Primeira das fichas do **Principal**, que ficou sem fluxo escrito: até aqui havia o desenho de acesso, a matriz de permissões e as telas de exemplo. Esta ficha junta o que as decisões do responsável já fixaram (02, 05, 06 e 07/11/2026) com o que o sistema atual faz.

**Fontes:** o desenho "Segurança e acesso" do iLabs (`docs/seguranca-e-acesso.md`), a [matriz de permissões do iLabs](matriz-de-permissoes-ilabs.md), o documento [Funções do profissional](funcoes-do-profissional.md) e, no repositório do legado, o plano de testes do Principal (casos `CT-PRI-001` a `CT-PRI-125`) e os achados de segurança `SEG-PRI-01` a `17`. **O que não fiz:** não testei as telas aqui; o que é "legado" vem desses documentos.

## 1. O caminho, em uma linha
**Cadastrar a empresa** → **convidar a pessoa** → **entrar** → **ligar a verificação em duas etapas** (quem aprova) → **cuidar da senha** → **definir perfis e permissões** → **dar e tirar acesso** → **assinar as decisões** → **consultar acessos e auditoria**.

### A situação da conta de uma pessoa
```mermaid
stateDiagram-v2
  [*] --> Convidada: convite enviado
  Convidada --> Ativa: senha definida e termos aceitos
  Convidada --> ConviteExpirado: link venceu
  ConviteExpirado --> Convidada: novo convite
  Ativa --> SenhaATrocar: troca exigida
  SenhaATrocar --> Ativa: senha trocada
  Ativa --> Bloqueada: tentativas erradas
  Bloqueada --> Ativa: desbloqueio pelo administrador, com motivo
  Ativa --> Inativa: inativação, com motivo
  Inativa --> Ativa: reativação, com motivo
```
No legado **a situação da conta não era uma regra do banco**: o bloqueio dependia de contagem feita pela aplicação, e a troca obrigatória de senha era conferida só na entrada. No iLabs a situação é **guardada e conferida pelo banco em toda chamada**: conta com senha a trocar tem a sessão inteira recusada até trocar.

## 2. Etapa a etapa

| # | Etapa | Onde no sistema (legado) | Quem faz | Exige antes | O que entra | O banco garante (iLabs) | Falha do legado |
|---|---|---|---|---|---|---|---|
| 1 | **Cadastrar a empresa** | Tela nova | Quem faz o cadastro, que vira o **responsável** pela empresa | — | "Deseja se cadastrar?"; nome, e-mail, senha pela política, aceite dos termos; confirmação do e-mail; passo a passo de 4 etapas com CNPJ e **responsável técnico** | CNPJ conferido; **responsável técnico obrigatório**; a empresa nasce em período de teste (valor provisório) e fica isolada das demais por `empresa_id` | Não existe no legado: não havia cadastro pela tela |
| 2 | **Convidar uma pessoa** | **Principal** › Administração › Conta usuário | Responsável ou administrador | Profissional cadastrado ([P2](fluxo-p2-cadastros-base.md)); perfil | E-mail da pessoa e perfil proposto | **Convite por link que expira** (por exemplo, 48 horas), de **uso único**; guardado só o resumo do token; a senha **nunca** é vista por ninguém | `SEG-PRI-09`: senha provisória previsível e visível ao administrador |
| 3 | **Entrar** | Login (página inicial); sessão | Qualquer pessoa com conta | Conta ativa | E-mail e senha | **Mensagem única** para qualquer falha ("e-mail ou senha incorretos"); **bloqueio progressivo** (por exemplo, 5 erros em 15 minutos) com aviso ao administrador; **sessão encerra em 10 minutos sem atividade, conferido no servidor**; token nunca no endereço | `SEG-PRI-07` (revelava se o usuário existe), `SEG-PRI-11` e `12` (limite de 14 caracteres e contagem de tentativas), `SEG-PRI-06` (troca obrigatória só na entrada), `SEG-PRI-08` (token no endereço) |
| 4 | **Ligar a verificação em duas etapas** | Tela nova | Quem aprova (obrigatória); os demais (opcional) | Primeiro acesso | Aplicativo autenticador (código de 6 dígitos) e códigos de recuperação | **Obrigatória para quem aprova, reprova, libera ou anula**, recusada no servidor; códigos de recuperação guardados pela pessoa | Não existe no legado |
| 5 | **Cuidar da senha** | Troca de senha; Conta usuário | A própria pessoa; o administrador envia link | Conta ativa | Alterar: senha atual, nova e confirmação; esqueci: link por e-mail; redefinir: link enviado pelo administrador | **Mínimo de 12 caracteres, sem teto baixo e sem validade periódica** (troca por vontade ou suspeita); alterar encerra as outras sessões; "esqueci" responde **igual** exista o e-mail ou não; o administrador **nunca vê** a senha | `SEG-PRI-01` (senha reversível com chave fixa), `SEG-PRI-02` (senha digitada gravada no registro de acessos), `SEG-PRI-11` e `12` |
| 6 | **Definir perfis e permissões** | **Principal** › Administração › Perfil | Administrador | Funções cadastradas | Perfil, **função × ação** (consultar, incluir, alterar, excluir, imprimir, histórico) e motivo da mudança | **Toda gravação confere função e ação no servidor**; a mudança de perfil deixa **antes, depois e motivo**; ninguém muda o próprio perfil; o administrador do sistema **não aprova nada na Qualidade** (a validar) | `SEG-PRI-05` (telas sem bloqueio de entrada); o perfil só de consulta gravava em 12 telas; a conferência era só da tela (casos `CT-PRI-060` a `071`) |
| 7 | **Dar e tirar acesso** | **Principal** › Administração › Conta usuário e Profissional | Administrador | Perfil | Perfil(is) da pessoa, situação e motivo | **Inativar encerra as sessões na hora**; nada se exclui, só se inativa; ninguém inativa a si mesmo; uma pessoa pode ter **mais de um perfil** | `SEG-PRI-15` a `17` (exclusão e alteração sem justificativa) |
| 8 | **Assinar** (aprovar, reprovar, liberar, anular) | Tela nova (no legado a aprovação era um botão) | Quem tem a função, com 2FA | Registro pronto para decisão | **Senha de novo** (e o código, se tiver 2FA), significado (autor, revisor, aprovador) e motivo | A assinatura grava **quem assinou** (o usuário autenticado, nunca informado pelo navegador), o **significado**, a **hora do servidor** e o motivo; **quem elaborou o registro não o assina**; imutável | Aprovações sem assinatura (Guia 33, item 9.3.2.3); a mesma pessoa criava e aprovava em vários fluxos |
| 9 | **Consultar acessos e auditoria** | **Principal** › Administração (revisão de acessos) | Administrador e Garantia da Qualidade | — | Período, pessoa, tela | Duas visões **só de leitura e imutáveis**: **acessos** (entradas, falhas, bloqueios, trocas de senha, sem campo de senha) e **auditoria** (valor anterior e novo, sem limite de tamanho) | `SEG-PRI-13` e `14` (histórico de 255 caracteres e trilha feita pela aplicação) |

## 3. O que este fluxo exige de cada cadastro global

| Cadastro (passo 1) | O que o fluxo precisa que ele guarde |
|---|---|
| **Empresa** | CNPJ, responsável, responsável técnico, situação de acesso (teste, ativa), isolamento por `empresa_id` |
| **Profissional** | Pessoa, ocupação, setor (opcional) e funções; é a base do convite |
| **Função** | Catálogo da empresa, sem número fixo no código |
| **Perfil e permissões** | Função × ação, com histórico de cada mudança |
| **Conta de usuário** | E-mail, situação (convidada, ativa, bloqueada, inativa), perfis, 2FA |
| **Política de segurança (por empresa)** | Tamanho mínimo da senha, tentativas e janela, inatividade, 2FA para quem aprova |
| **Estrutura organizacional** | Área e setor de cada pessoa, para as telas que mostram só o que é da área |

## 4. Os registros que nascem no fluxo (não são cadastros)
Convite (resumo do token, validade, uso, quem convidou) · sessão · acesso (entradas, falhas, bloqueios, trocas, sem senha) · assinatura (quem, significado, hora, motivo) · auditoria (antes e depois) · aviso ao administrador (bloqueio).

## 5. O que muda nos documentos anteriores
- **[Matriz de permissões](matriz-de-permissoes-ilabs.md):** esta ficha é o fluxo por trás da matriz; os perfis de teste do banco (22) já seguem a divisão por assinatura.
- **Telas de exemplo (Principal):** a prática "Preparar o Principal" mostra os passos 6 a 9.
- **Fichas 12a, 13b, 13c e 3:** toda **assinatura** de aprovação segue a etapa 8 desta ficha.
- **Ficha 13a (treinamento):** o bloqueio por **treinamento vencido** depende da função cadastrada aqui.

## 6. Pontos a validar com a área (não consegui tirar do código)
1. **Duas etapas para administradores:** hoje só obrigatória para quem aprova; incluir os administradores?
2. **Administrador sem poder de aprovar:** numa empresa nova com uma só pessoa, ninguém aprova até existir um segundo perfil. Aceitável?
3. **Bloqueio por tentativas:** 5 erros em 15 minutos e bloqueio de 15 minutos são adequados? Quem desbloqueia e com que motivo?
4. **Validade do convite:** 48 horas bastam?
5. **Troca periódica de senha:** algum procedimento da empresa exige? Se sim, vira parâmetro por empresa, desligado por padrão.
6. **Mais de um perfil:** as permissões se **somam**, ou a pessoa escolhe o perfil ativo na sessão? (O caso `CT-PRI-052` do legado trata da soma.)
7. **Inatividade:** 10 minutos servem para todos os módulos, inclusive o laboratório, onde a digitação de resultado pode demorar?
8. **Motivo mínimo:** 5 caracteres bastam como piso para qualquer decisão que exige motivo?

## 7. Casos de teste do fluxo
Os casos abaixo vêm do plano de testes do Principal (legado) e valem para a versão nova. **Cada etapa lista os casos que a cobrem.** Os robôs de teste executam esta tabela, na ordem das etapas.

| Etapa | Casos do plano (`CT-PRI`) | O que o teste confirma |
|---|---|---|
| 1 Cadastrar a empresa | sem caso no plano (etapa nova) | Cadastro com CNPJ, responsável técnico e isolamento entre empresas |
| 2 Convidar | `038`, `039` | Convite com link que expira; senha provisória não visível; convite usado não vale de novo |
| 3 Entrar | `001` a `012`, `020` a `023` | Login válido e inválido, mensagem única, bloqueio, sessão, sair, token fora do endereço |
| 4 Duas etapas | sem caso no plano (etapa nova) | 2FA obrigatória para quem aprova, recusada no servidor |
| 5 Senha | `030` a `037`, `114`, `115` e `117` | Troca válida, regras de composição, senha longa, burlar a troca obrigatória |
| 6 Perfis e permissões | `050` a `054`, `060` a `071` | Perfil só de consulta, soma de perfis, telas abertas pelo endereço, ação sem permissão pelo servidor |
| 7 Dar e tirar acesso | `040` a `049` | Incluir, editar, inativar, excluir com e sem histórico, exclusão sem justificativa |
| 8 Assinar | sem caso no plano (etapa nova) | Assinatura com senha de novo; quem elaborou não assina; imutável |
| 9 Acessos e auditoria | `080` a `085` | Histórico de inclusão, alteração e exclusão; valor longo; não editável; data e hora |
