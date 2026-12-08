# Passo 3, fluxo 12c: arquivos eletrônicos com tipo, modelo e integridade (GED, Controle de Documentos)

*Coluna "Onde no sistema": o caminho no sistema atual (legado), no formato **Módulo › Menu › Tela**. O GED foi visto só pela apostila do Controle de Documentos e pelas rodadas que ela cita; **as telas não foram lidas uma a uma por mim**. Onde diz "tela nova", a tela não existe hoje e será criada.*

> **Em uma frase:** O **GED** (gerenciamento eletrônico de documentos) guarda **arquivos que não são procedimentos**, como certificados, laudos e evidências, com **tipo, modelo, dados que os descrevem e prova de que o conteúdo não foi alterado**.
>
> **Exemplo do dia a dia (ilustrativo, os números são inventados):** O certificado de calibração da balança BAL-001 é guardado junto com o relatório. Um ano depois, o auditor abre o certificado e o sistema mostra que o conteúdo é **exatamente** o que foi guardado.
>
> **Por que importa:** Evidência que pode ser trocada, apagada ou perdida sem rastro não serve numa inspeção.
>
> *Palavra que não conhece? Veja a documento "Glossário" (grupo "Para começar" da lista do estudo).*

**Análise de 08/12/2026. Rascunho para validação do responsável.** Terceira parte da ficha 12 (as outras são o [ciclo do documento](fluxo-12a-ciclo-do-documento.md) e as [cópias, o documento externo e o legado](fluxo-12b-copias-externo-legado.md)). **O GED não tinha ficha**; esta nasce da **apostila do Controle de Documentos** (aula 3, páginas 8 a 10), que é **informativa**: descreve o que os testes viram, não é regra. As rodadas que ela cita (CD-R03A e CD-R03B) **não estão neste repositório**, então o que vem delas está marcado **"segundo a apostila"**.

## 1. O caminho, em uma linha
**Tipo de documento** com GED ligado → **Modelo** (referência reutilizável, com revisão e setor) → **Arquivo** (um registro com seus dados, ligado ao modelo e à revisão) → **Anexos** (o conteúdo guardado) → **concluído** (só leitura) → **nova versão**, se mudar; nada se apaga, só se retira.

### A estrutura (quem contém quem)
```mermaid
flowchart TD
  T[Tipo de documento<br/>controle GED ligado] --> M[Modelo<br/>com revisão e setor]
  M --> A1[Arquivo BAL-001]
  M --> A2[Arquivo BAL-002]
  A1 --> X1[Anexo: certificado]
  A1 --> X2[Anexo: relatório]
  A2 --> X3[Anexo: certificado]
```
Um modelo organiza **vários arquivos**, e cada arquivo pode ter **vários anexos**. O modelo **não é só um formulário em branco**.

### A situação do arquivo
```mermaid
stateDiagram-v2
  [*] --> EmAndamento: cadastro inicial com os dados
  EmAndamento --> EmAndamento: incluir anexo ou salvar parcial
  EmAndamento --> Concluido: concluir com ao menos um anexo
  Concluido --> Concluido: nova versão do anexo, com o motivo
  Concluido --> Retirado: retirada com justificativa
```
Na apostila o arquivo **concluiu sem nenhum anexo** numa amostra, e a edição depois de concluído **não foi apresentada**. No iLabs a situação é **uma só, guardada e conferida pelo banco**.

## 2. Etapa a etapa

| # | Etapa | Onde no sistema (legado) | Quem faz | Exige antes | O que entra | O banco garante (iLabs) | Falha do legado (segundo a apostila) |
|---|---|---|---|---|---|---|---|
| 1 | **Ligar o GED ao tipo** | **Controle de Documentos** › Tabelas de Apoio › Tipo de Documento (campo "Controle GED") | Qualidade documental | Tipo cadastrado ([ficha 12a](fluxo-12a-ciclo-do-documento.md), etapa 1) | Marca "controla arquivos" | Só o tipo com GED ligado aceita modelo e arquivo; **desligar com arquivo ativo é recusado** | O campo existe e define quais tipos entram no GED; a apostila **não diz se o desligamento é conferido** |
| 2 | **Criar o modelo** | **Controle de Documentos** › GED › Modelo *(nome do menu a conferir)* | Qualidade documental | Tipo com GED, setor | Nome, **revisão**, setor elaborador | Revisão **numerada pelo banco**; o nome não se repete no tipo; **mudar o modelo cria nova revisão**, não sobrescreve | O modelo ficou em "Pré-inclusão" e **já mostrou a revisão 0**; o setor elaborador foi **preenchido sozinho** ao escolher a revisão (isso funcionou) |
| 3 | **Cadastrar o arquivo** | **Controle de Documentos** › GED › Arquivo *(a conferir)* | Quem produz o registro | Modelo existente | **Tipo, modelo, revisão, chave** (por exemplo BAL-001-2026), **descrição, criação, validade, setor elaborador, responsável** | O arquivo nasce **Em andamento**; a **chave não se repete**; **criação e validade em datas válidas** (validade depois da criação); responsável **cadastrado e ativo** | O cadastro inicial gravou os dados e criou o registro Em andamento (**funcionou**, segundo a apostila) |
| 4 | **Anexar o conteúdo** | Mesma tela do arquivo | Quem produz o registro | Arquivo Em andamento | Um ou mais arquivos (PDF, texto, Word...) | O banco **calcula e guarda o resumo SHA-256** de cada anexo, mais **tipo, tamanho e quem anexou**; **o anexo nunca é alterado nem apagado** | Os anexos recuperados tiveram **resumo idêntico ao original** (PDF, TXT e DOCX): **funcionou**, mas a apostila avisa que **o resumo não prova autoria, aprovação nem vigência** |
| 5 | **Salvar parcial e concluir** | Mesma tela (botões Salvar Parcial e Salvar) | Quem produz o registro | Dados obrigatórios | — | **Salvar parcial** mantém Em andamento; **concluir exige ao menos um anexo** (padrão proposto, ver 3); **concluído não se edita** | A conclusão **sem anexos foi possível** numa amostra (a obrigatoriedade ficou "pendente de confirmação"); a **edição depois de concluído não foi apresentada** |
| 6 | **Versionar (não é anexar)** | Não comprovado no legado | Quem produz o registro | Arquivo concluído | Novo conteúdo e **motivo** | **Nova versão** guarda o conteúdo novo **sem apagar o anterior**, com número, motivo, data e quem fez; a versão atual é a de maior número; **anexar um segundo arquivo não é versionar** | **Não foi demonstrado versionamento formal** dos anexos: dois arquivos no mesmo registro apenas **coexistem** |
| 7 | **Consultar e recuperar** | **Controle de Documentos** › GED › consulta *(a conferir)* | Quem tem acesso ao tipo | Arquivo concluído | Busca por tipo, modelo, chave, setor, validade | **Só quem tem acesso ao tipo vê**; ao baixar, o sistema **recalcula o resumo e confere**; divergência **gera alerta e registro** | A recuperação funcionou; o **registro do que cada pessoa consultou não foi confirmado** (a cobertura do log do GED "continua em investigação") |
| 8 | **Retirar sem quebrar vínculos** | Não existe de forma segura no legado | Qualidade documental | Justificativa | Motivo | **Modelo ou arquivo ligado a outro registro não se retira**; o que não tem vínculo é **retirado de forma lógica** (some das listas, **fica no histórico**); **nada é apagado de verdade** | **Excluiu-se o Modelo 1240 com o Arquivo 21 ainda ligado a ele**, e a consulta ao modelo voltou **erro 404** (inconsistência vista, não prova de exclusão física do banco) |
| 9 | **Ligar a outros registros** | Não existe no legado (tela nova) | Quem produz o registro | Arquivo concluído | O registro de destino | O vínculo é **explícito e guardado** (por exemplo, certificado → equipamento; laudo → lote; documento do fornecedor → fornecedor; evidência → desvio ou auditoria); **ver o arquivo exige o acesso do destino** | A apostila diz que **não se presume vínculo automático** entre o GED e os outros módulos: hoje cada área "organiza" sem ligação conferida |

## 3. Padrões propostos (a empresa confirma na implantação)
Seguem a regra de que o que depende de escolha da empresa vira **parâmetro com padrão proposto**.

| # | Pergunta | Padrão proposto |
|---|---|---|
| 12c-1 | O arquivo pode concluir **sem anexo**? | **Não.** Concluir exige ao menos um anexo |
| 12c-2 | Quais tipos usam o GED **sem aprovação**? | A apostila mostra que o GED tem fluxo básico, **sem aprovação**, e avisa que isso **não significa que todo documento dispense aprovação**. Padrão: **o GED guarda registros e evidências; procedimento (POP) segue o ciclo completo da [ficha 12a](fluxo-12a-ciclo-do-documento.md)**. Tipo que usa o fluxo básico é **decisão assinada da Qualidade** |
| 12c-3 | Como retirar o que está errado? | **Retirada lógica, com justificativa, bloqueada se houver vínculo**; nunca apagar |
| 12c-4 | Por quanto tempo guardar? | **Parâmetro por tipo** (prazo de guarda), com **alerta antes do vencimento** e **sem exclusão automática** |
| 12c-5 | Quem lê o quê? | **Acesso por tipo** e confidencialidade (público, interno, confidencial), como já existe na base de conhecimento |

## 4. O que este fluxo exige de cada cadastro global

| Cadastro (passo 1) | O que o fluxo precisa que ele guarde |
|---|---|
| **Tipo de documento** | **Controle GED**, prazo de guarda, confidencialidade |
| **Estrutura organizacional (setor)** | Setor **elaborador** e **responsável** do arquivo |
| **Profissional e função** | Quem **cadastra**, **conclui**, **versiona** e **retira**: funções separadas, **com assinatura** na retirada |
| **Equipamento, fornecedor, material e lote** | Os **destinos** do vínculo (certificado, documento do fornecedor, laudo) |
| **Notificações (serviço comum)** | **Aviso** de arquivo com validade chegando e de divergência de integridade |

## 5. Os registros que nascem no fluxo (não são cadastros)
Modelo e suas revisões · arquivo · anexos · versões do anexo (com SHA-256) · vínculos · retirada · histórico de consulta e de alteração.

## 6. Já existe no banco do iLabs
A **base de conhecimento** (`kb_documentos` e `kb_documento_versoes`) já faz, para os documentos do estudo, três coisas que o GED precisa: **versão numerada pelo banco**, **resumo SHA-256 guardado** e **versão que nunca se altera nem se apaga**, com arquivo repetido avisado. O GED de produção **reaproveita essa ideia**; a tabela e as funções do GED ainda **não existem** (seriam uma migração nova, só depois de o responsável decidir).

## 7. O que muda nos documentos anteriores
- **Roteiro de implantação:** o tipo de documento passa a ter **"controla arquivos"** e **prazo de guarda**; o ensaio inclui **um arquivo com dois anexos**, **uma nova versão** e **uma retirada recusada por haver vínculo**.
- **Ficha 12a:** o GED é o caminho para **registros e evidências**; **procedimento não entra pelo fluxo básico**.
- **Fichas 13b, 13c e 13d:** evidência de investigação, de mudança e de auditoria **fica no GED, ligada ao desvio, à mudança ou à auditoria** (vínculo explícito, etapa 9).
- **Equipamentos e fornecedores:** o certificado e o documento do fornecedor passam a ser **arquivos do GED ligados** ao equipamento ou ao fornecedor.

## 8. Pontos a validar com a área (a apostila não responde)
1. **Obrigatoriedade de anexo:** confirmar o padrão (12c-1).
2. **Edição depois de concluído:** o legado não mostrou; o padrão proposto é **só nova versão**.
3. **Log do GED:** quais ações o legado registra (cadastro, anexação, edição, consulta)? A apostila diz que a cobertura **segue em investigação**.
4. **Exclusão:** o legado tem alguma tela de exclusão segura? O caso do Modelo 1240 mostra que **não bloqueia o vínculo**.
5. **Prazo de guarda por tipo:** quais tipos e quais prazos a empresa adota.
