# Plano de validação: Acesso e assinatura

> **Em uma frase:** este plano diz o que a empresa vai provar sobre o acesso e a assinatura eletrônica do iLabs, como, e com que critério aceita o resultado.
>
> **Exemplo (ilustrativo):** a Qualidade do cliente executa o roteiro "aprovador não aprova o próprio registro", anexa a prova e assina; só então o requisito passa a "provado".
>
> **Por que importa:** a IN 134/2022 (arts. 15, 16, 22 e 23) pede plano, evidência e registro de cada teste.

> **Rascunho de 09/12/2026, gerado por script a partir do repositório.** Nada aqui foi assinado: quem declara o sistema apto para uso é a empresa. Campos entre colchetes são da empresa.

## 1. Escopo
Módulo **Acesso e assinatura** do iLabs: login, perfis e permissões, isolamento entre empresas, convites, assinatura eletrônica, bloqueio por tentativas, histórico de alterações. Fora do escopo: os demais módulos (planos próprios).

## 2. Estratégia
- **Por risco:** os requisitos de acesso e assinatura são de risco alto (integridade e autoria dos dados, Guia 33/2020 e IN 134/2022); a escala de risco é da empresa [definir].
- **Testes automáticos já existem:** 89 verificações do banco ligadas a 10 requisitos (ver o relatório de testes). O cliente confirma por execução própria, no ambiente dele [definir ambiente e dados de teste, art. 23 §2].
- **Limites e erros:** cada requisito deve ter, além do caminho normal, teste de limite e de tratamento de erro (art. 23 §1). A classificação dos testes por tipo ainda está "a classificar".

## 3. Critérios de aceite (propostos)
1. Todo requisito vigente tem ao menos um teste.
2. A última execução de cada teste passou, **na versão do sistema em uso**.
3. Falha aberta tem incidente ligado antes de qualquer aprovação.
4. Quem executa não aprova o próprio resultado.

## 4. Papéis
| Papel | Responsabilidade | Quem |
|---|---|---|
| Executor | Executa o roteiro e anexa a evidência | [definir] |
| Aprovador (Qualidade) | Confere e assina o resultado | [definir] |
| Responsável pela validação | Assina o relatório de validação | [definir] |

## 5. Revalidação
Cada versão nova do sistema pede a reexecução dos testes dos requisitos que ela afeta (art. 34). A lista vem da aba "Versões" da planilha.

## 6. Documentos relacionados
Especificação dos requisitos, relatório de testes e a planilha `pacote-acesso-e-assinatura.xlsx`.
