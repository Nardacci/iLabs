# Especificação dos requisitos do usuário: Acesso e assinatura

> **Em uma frase:** a lista dos requisitos de acesso e assinatura que o iLabs deve cumprir, cada um com a sua origem, para a empresa confirmar quais valem para ela.
>
> **Por que importa:** a IN 134/2022 (art. 20) exige requisitos rastreáveis durante todo o ciclo de vida.

> **Rascunho de 09/12/2026, gerado por script a partir do repositório.** Nada aqui foi assinado: quem declara o sistema apto para uso é a empresa. Campos entre colchetes são da empresa.

| Código | Requisito | Origem | Situação |
|---|---|---|---|
| RF-ACE-001 | Login com e-mail inexistente e com senha errada mostra a mesma mensagem | SEG-PRI-07 | vigente [confirmar] |
| RF-ACE-002 | A senha digitada nunca aparece em registro, tela ou e-mail | SEG-PRI-02 e 09 | vigente [confirmar] |
| RF-ACE-003 | Perfil só de consulta não grava em nenhuma tabela (o banco recusa) | DV-CQ-027 a 037 | vigente [confirmar] |
| RF-ACE-004 | A empresa A não lê nem grava dados da B | Já testado no banco (32 testes) | vigente [confirmar] |
| RF-ACE-005 | Convite expirado ou já usado é recusado | SEG-PRI-09 | vigente [confirmar] |
| RF-ACE-006 | Aprovar, reprovar ou liberar exige nova assinatura e grava o significado | Guia 33 9.3.2.3 | vigente [confirmar] |
| RF-ACE-007 | Quem elaborou não aprova o próprio registro | DV do Lote Padrão e Ordem de Produção | vigente [confirmar] |
| RF-ACE-008 | Inativar usuário encerra as sessões dele na hora | Novo | vigente [confirmar] |
| RF-ACE-009 | Mudança de perfil e de permissão deixa histórico com antes, depois e motivo | SEG-PRI-14 | vigente [confirmar] |
| RF-ACE-010 | Depois do limite de tentativas erradas, o acesso é bloqueado e o administrador é avisado | SEG-PRI-12 | vigente [confirmar] |

## Como a empresa usa esta lista
- Confirma cada requisito ou o inativa com justificativa (nada se apaga).
- Acrescenta requisitos próprios com código novo.
- A rastreabilidade (requisito → teste → execução) está na planilha, aba "Rastreabilidade".
