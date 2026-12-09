# IN 134/2022: sistemas computadorizados na fabricação de medicamentos

> **Em uma frase:** a norma diz o que um sistema como o iLabs precisa ter para ser aceito numa fábrica de medicamentos: validação, trilha de auditoria, assinatura eletrônica, backup, segurança e liberação de lote controlada.
>
> **Exemplo do dia a dia (ilustrativo):** hoje a fábrica confere o lote no papel. Se um sistema passa a fazer isso, a norma pede que ele confira **ao menos tão bem** quanto o papel, e que alguém prove que ele continua funcionando bem com o passar do tempo.
>
> **Por que importa:** esta norma é **obrigatória** e vale **especificamente para sistemas**; descumprir é infração sanitária (art. 46). O Guia 33/2020 orienta; a IN 134/2022 exige.

**Análise de 09/12/2026. Rascunho para validação do responsável.** Fonte: o texto da **Instrução Normativa DC/ANVISA nº 134, de 30/03/2022** (publicada no DOU em 31/03/2022; vale desde 02/05/2022; revoga a IN 43/2019), enviado pelo responsável em PDF. Ela adota as diretrizes de BPF do PIC/S sobre sistemas computadorizados, **em adição** às diretrizes gerais de BPF de medicamentos (RDC 658/2022), e vale para **todos os sistemas** usados em atividades de BPF.

## 1. Como foi feito, e limites
- Li os **48 artigos inteiros** (o PDF é uma imagem do site, com anúncios no meio; ignorei os anúncios).
- Comparei cada artigo com **o que o iLabs tem hoje**, pelo que está nos documentos e no desenho do banco (auditoria, assinaturas, acessos, testes). **Nada foi testado contra esta norma.** Onde escrevo "Atende", é pelo **desenho e pelos testes do banco**; a tela de administração ainda não existe.
- A busca por **backup**, **incidente**, **avaliação periódica** e **inventário de sistemas** nos documentos do projeto não achou nada; "Falta" significa **não achei**, não que não exista na empresa.
- **Situação:** **Atende** = o desenho cobre; **Em parte** = cobre um pedaço; **Falta** = não achei nada; **Informativo** = não é exigência de sistema.

## 2. Resultado em números
**30 grupos de artigos:** 2 Atende · 17 Em parte · 9 Falta · 2 Informativo.

## 3. Artigo por artigo

| Artigos | O que a norma pede | O que o iLabs tem hoje | Situação |
|---|---|---|---|
| 1 a 3 | Objetivo, abrangência (todos os sistemas usados em atividades de BPF, inclusive medicamentos experimentais) e definições (proprietário do processo e do sistema, sistema sob medida, software pronto, terceiro) | Serve de base para o resto; o iLabs é sistema sob medida e a empresa é a proprietária do processo | **Informativo** |
| 4 a 6 | O aplicativo deve ser validado e a infraestrutura de TI, qualificada | Aplicativo: mais de mil testes automáticos do banco, 316 da aplicação, 8 verificações a cada alteração e homologação por rodadas. **Falta** o plano e o relatório de validação formais e a **qualificação da infraestrutura** (o banco roda num serviço de nuvem de terceiro) | **Em parte** |
| 7 | Ao trocar uma operação manual por sistema, não pode cair a qualidade, o controle do processo ou a garantia da qualidade, nem subir o risco geral | O princípio já é do projeto: **regra no banco, conferida em toda gravação**, e falha do legado vira requisito corrigido. **Falta** registrar, por processo trocado, a comparação 'antes (manual) e depois (sistema)' | **Em parte** |
| 8 e 9 | Gestão de riscos em todo o ciclo de vida; decisões sobre a extensão da validação e da integridade dos dados justificadas por avaliação de risco documentada | Não há avaliação de risco documentada do iLabs. Os riscos aparecem espalhados nas fichas | **Falta** |
| 10 | Proprietário do processo, do sistema, pessoas autorizadas e TI com qualificação, nível de acesso e responsabilidades definidas | Perfis e funções com acesso por função e 22 perfis de teste; treinamento na ficha 13a. **Falta** nomear o proprietário do processo e o do sistema (hoje não existem como papéis) e a matriz de competências, que é proposta | **Em parte** |
| 11 a 14 | Contrato com cada terceiro que fornece, instala, mantém ou armazena dados do sistema, com responsabilidades claras; avaliação do fornecedor por risco (auditoria quando preciso); revisão da documentação de software pronto; informações de auditorias disponíveis ao inspetor | Nada documentado para o banco em nuvem e demais serviços de terceiros | **Falta** |
| 15 a 17 | Documentação de validação cobre as etapas do ciclo de vida, justifica padrões e critérios por risco e inclui controles de mudança e relatórios de desvio | Há migrações numeradas, testes, registros de execução e diário de bordo. **Falta** reuni-los num pacote de validação com critérios de aceitação justificados | **Em parte** |
| 18 | Inventário de todos os sistemas relevantes e das funções ligadas a BPF | Não existe | **Falta** |
| 19 | Descrição atualizada dos sistemas críticos: arranjo físico e lógico, fluxo de dados, interfaces, pré-requisitos e segurança | Há o modelo de dados e os diagramas do banco. **Falta** o desenho de arquitetura e de fluxo de dados em um só lugar | **Em parte** |
| 20 | Especificação dos requisitos do usuário baseada em risco e rastreável durante todo o ciclo de vida | Requisitos com identificador (RF-ACE etc.) e norma de origem nas fichas. **Falta** a rastreabilidade requisito → teste | **Em parte** |
| 21 e 22 | Sistema desenvolvido sob um sistema da qualidade apropriado; para sistema sob medida, processo que garanta avaliação formal e registro da qualidade em todas as etapas | Revisão por PR, verificações automáticas e diário. **Falta** o procedimento escrito que formalize isso | **Em parte** |
| 23 | Evidências de métodos e cenários de teste, incluindo limites de parâmetros, de dados e tratamento de erros; ferramentas automatizadas e ambientes de teste com adequação avaliada | Os testes de banco rodam num banco de teste em memória, que **não é o mesmo** do serviço real: **falta** avaliar e documentar essa adequação | **Em parte** |
| 24 | Migração de dados validada: valor e significado não podem mudar | O importador da base de conhecimento guarda o resumo SHA-256. **Falta** a validação da carga de cadastros vindos do legado, quando houver | **Falta** |
| 25 | Troca de dados com outros sistemas com verificações acopladas | Gravações passam por funções que conferem no banco. **Falta** definir as verificações das integrações futuras (por exemplo, o envio de IUM) | **Em parte** |
| 26 | Dado crítico digitado: segunda verificação, por outro operador ou meio eletrônico validado, conforme a criticidade | Há separação de funções ('quem conta não ajusta'). **Falta** a lista de dados críticos e a regra de dupla conferência em cada um (por exemplo, pesagem e resultado de análise) | **Em parte** |
| 27 a 29 | Dados protegidos contra danos; verificados quanto a acessibilidade, legibilidade e exatidão; acesso garantido por todo o período de guarda | Isolamento por empresa, sem exclusão física nos cadastros, arquivos com resumo SHA-256. **Falta** o prazo de guarda por tipo (proposto na ficha 12c) e a verificação periódica de legibilidade | **Em parte** |
| 30 | Backup de todos os dados relevantes; integridade, exatidão e capacidade de restaurar verificadas na validação e monitoradas | **Não achei nada documentado** sobre backup e restauração do banco. É a lacuna mais crítica | **Falta** |
| 31 | Os dados armazenados devem gerar cópias impressas claras | Padrão de cabeçalho e rodapé dos relatórios (proposto em 08/12/2026), com número da emissão | **Em parte** |
| 32 | Registros que sustentam a liberação de lotes: impressão indicando se algum dado foi alterado desde a inserção original | Não existe. A auditoria guarda a alteração, mas o **relatório não a mostra** | **Falta** |
| 33 | Trilha de auditoria das alterações e exclusões relevantes; razão documentada; disponível em formato compreensível; revisada regularmente | Trilha por gatilho, imutável, com motivo obrigatório na alteração. **Falta** a tela e o relatório de trilha e a rotina de revisão periódica (§3) | **Em parte** |
| 34 | Mudanças no sistema e nas configurações feitas de forma controlada, por procedimento definido | Mudanças de código e de banco passam por migração, teste e PR; parâmetros por empresa mudam com motivo e trilha. **Falta** o procedimento escrito e o controle de configuração por ambiente | **Em parte** |
| 35 | Avaliação periódica de que o sistema continua validado (funções, desvios, incidentes, atualizações, desempenho, segurança) | Não existe rotina nem relatório | **Falta** |
| 36 a 38 | Acesso só a pessoas autorizadas; métodos conforme a criticidade (senha, biometria...); criação, alteração e cancelamento de autorizações registrados | Login com bloqueio e segundo fator, acesso por função, `acessos` e `auditoria` imutáveis. **Atende no banco**; a tela de administração ainda não existe | **Atende** |
| 39 | Sistemas de gestão de dados e documentos registram a identidade, a data e a hora de quem insere, altera, confirma ou exclui | Usuário e hora **do servidor** em cada gravação, e na trilha | **Atende** |
| 40 | Todos os incidentes, não só falhas e erros de dados, registrados e avaliados; causa raiz dos críticos entra nas ações corretivas e preventivas | Não há registro de incidente do **sistema** (o desvio atual é o de produção) | **Falta** |
| 41 e 42 | Assinatura eletrônica com o mesmo impacto da manuscrita, ligada permanentemente ao registro, com data e hora; para uso externo, certificação digital local | Assinatura que confere a senha de novo, com segundo fator para aprovar, significado, hora do servidor e imutável. **Falta** decidir a **certificação digital** para registros usados fora da empresa | **Em parte** |
| 43 | Liberação de lote por sistema: só a Pessoa Delegada pelo sistema da qualidade, com registro da pessoa e assinatura eletrônica | Função de liberar com assinatura, e quem elaborou não libera. **Falta** o cadastro da **delegação** (quem foi delegado, desde quando, para quê) | **Em parte** |
| 44 | Continuidade: medidas para falha do sistema (sistema alternativo ou registro manual), com tempo baseado em risco, documentadas e testadas | Não existe plano de contingência | **Falta** |
| 45 | Arquivamento: dados acessíveis, legíveis e íntegros; recuperação testada se o sistema mudar | Ver arts. 27 a 30: o arquivamento depende do prazo de guarda e do teste de restauração | **Em parte** |
| 46 a 48 | Descumprir é infração sanitária (Lei 6.437/1977); revoga a IN 43/2019; vale desde 02/05/2022 | Informativo | **Informativo** |

## 4. O que mais pesa (proposta de prioridade, a validar)
1. **Backup e restauração (art. 30 e 45):** definir a rotina, **testar a restauração** e repetir de tempos em tempos. Sem isso, a trilha e os registros de lote não têm garantia.
2. **Avaliação de risco documentada e pacote de validação (arts. 8, 9, 15 a 17, 20, 23):** é o que a inspeção pede primeiro e também decide a **extensão** de tudo o mais.
3. **Fornecedores e infraestrutura (arts. 6, 11 a 14):** o serviço de nuvem do banco é um terceiro: contrato, responsabilidades e avaliação por risco.
4. **Incidentes do sistema (art. 40) e avaliação periódica (art. 35):** um cadastro de incidente ligado ao desvio e ao CAPA (ficha 13b), e um relatório periódico de situação da validação.
5. **Impressão que mostra alteração (art. 32):** em relatório de registro que apoia liberação de lote, **marcar o dado alterado depois da inserção original**.
6. **Delegação para liberar lote (art. 43):** cadastrar a Pessoa Delegada (quem, desde quando, para quê) e só deixar assinar a liberação quem tem delegação vigente.
7. **Contingência (art. 44), inventário (art. 18) e papéis de proprietário do processo e do sistema (art. 10).**
8. **Certificação digital (art. 42, IV):** decidir se algum registro vai para fora da empresa.

## 5. O que muda no que fizemos hoje
- **Relatórios (padrão de cabeçalho e rodapé):** o art. 31 pede cópia impressa clara (o padrão atende) e o **art. 32** pede indicar **dado alterado desde a inserção**. Proposta: cada definição de relatório ganha o parâmetro **"indica alteração"**, ligado nos relatórios que apoiam liberação de lote, e a linha alterada recebe uma marca.
- **Trilha de auditoria:** vira também **relatório e tela** (proposta 4 da análise dos relatórios), com **revisão periódica** registrada (art. 33 §3).
- **Art. 7:** vale como **critério de aceite** de cada fluxo que troca papel por sistema: a ficha deve dizer **o que o papel garantia** e **como o banco garante o mesmo ou mais**.
- **Fichas 13b (desvios) e 13c (mudanças):** passam a valer **também para o sistema** (incidente de sistema, mudança de configuração).
- **Banco não muda por causa desta análise.** Incidente, delegação e relatório de trilha seriam migrações novas, só depois da decisão do responsável.

## 6. O que esta norma não resolve sozinha
- A norma **não define prazos** nem **tipos de backup**: isso é decisão da empresa, por risco (arts. 9 e 30), e entra como parâmetro com padrão proposto, como nas outras fichas.
- Ela **não substitui** o Guia 33/2020 nem a RDC 658/2022: soma-se a elas. A comparação linha a linha com o Guia 33 **ainda não foi feita**.
