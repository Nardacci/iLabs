# Confronto das apostilas de Garantia da Qualidade e de Controle de Documentos com o portal

**Rascunho de 08/12/2026, para o responsável.** As apostilas são **material informativo**, feito para a equipe entender as funcionalidades dos módulos (decisão do responsável, 08/12/2026). Não são regra, não são requisito e não substituem os testes. Aqui está só a comparação com o que o portal diz.

## 1. O que são as apostilas

| | Garantia da Qualidade | Controle de Documentos |
|---|---|---|
| Título | Fundamentos, processos e integração (Volume 02 da coleção de capacitação) | Fundamentos, ciclo de vida e GED |
| Tamanho e data | 30 páginas, dezembro de 2026, versão 1.0 | 13 páginas, dezembro de 2026, versão 1.0 |
| Conteúdo | Aulas 4 a 10: fundamentos, desvios e CAPA, controle de mudanças, autoinspeção e auditoria, treinamento, assuntos regulatórios e um estudo de caso integrado | Aulas 1 a 3: tipos documentais e POP, ciclo (revisão, vigência, validade, externo, legado, cópias) e GED |
| Base declarada | Reconhecimento das telas e rodadas anteriores (GQ-R01, GQ-R02A/B/C) | Rodadas CD-R01 a CD-R04A |

Elas dizem de si mesmas: exemplos fictícios, hipóteses que não são regras confirmadas, não são avaliação de conformidade. **Não há apostila do Controle da Qualidade (CQ)**; os dois arquivos recebidos são GQ e Controle de Documentos.

As apostilas descrevem a **versão Nova** (o mesmo sistema com tela atualizada): contam 40 telas na GQ (14 de Desvios, 8 de Mudanças, 7 de Auditoria, 7 de Treinamento, 3 de Regulatório e 1 de Grupo Perfil) e 13 telas no Controle de Documentos.

## 2. O que bate com o portal

- **GQ e CQ:** a GQ é o sistema de prevenção e melhoria; o CQ é o laboratório que decide se o material atende. O glossário do estudo diz o mesmo.
- **Desvio não é prova de produto comprometido:** é preciso avaliar o impacto. O portal (ficha de desvios e CAPA) trata a avaliação e a decisão sobre abrir CAPA como etapas próprias.
- **Execução não é eficácia:** o CAPA só fecha depois de verificar a eficácia. A ficha de desvios e CAPA já tem o estado "verificando eficácia".
- **Fluxos da GQ:** os ciclos de desvios, mudanças, auditoria, treinamento e assuntos regulatórios seguem as mesmas etapas das fichas 13a a 13e.
- **Independência de quem audita** (não avaliar o próprio trabalho): é regra do portal e tem defeitos registrados (DV-GQ-N-005 e N-043).
- **Documentos:** o ciclo (inclusão, revisão, pré-aprovação, aprovação, vigência, substituição e obsolescência), documento externo, legado e a cópia que precisa ser recolhida batem com as fichas 12a e 12b. A apostila coloca o treinamento **antes** da vigência quando o tipo de documento o exige, e é a mesma exigência que o portal propõe.
- **Os nomes de tela da apostila são os do menu:** "Registro de RNC" é a entrada do menu cujo título de tela é "Relatório de Desvios", e "Plano de Ação Relatório Não Conformidade" é a entrada cujo título é "Plano de Ação Corretiva" (o manual da Nova no portal diz isso nas duas telas). Então não é divergência.
- **Dois achados de teste da apostila já estão no portal:** a pesquisa de Produto no registro de desvio que dá erro 500 (DV-GQ-N-340) e o tipo de documento que exige treinamento sem como pôr em vigor pela tela (DV-DOC-N-009 e N-010; relacionado: DV-GQ-N-031).

## 3. O que no portal está defasado

Pelo diário do portal, em 02/12/2026 o GQ tinha "39 telas reais testadas em parte" e o Controle de Documentos tinha "13 entradas, todas reais". Algumas páginas do portal ainda dizem o contrário:

| Página do portal | Diz | O que o diário e as apostilas mostram |
|---|---|---|
| Menu de Controle de Desvios (visão geral, 30/11) | As 14 telas são provisórias | Reais, testadas em parte (manuais 12 a 25) |
| Menu de Controle de Mudanças (visão geral, 30/11) | Só a Solicitação é real | Existem manuais da Pré-avaliação, Avaliação, Liberação, Plano, Finalização, Controle Mudança Produto e Solicitação |
| Resumo do Controle de Documentos novo | Cinco das 13 telas são provisórias (Externo, Cópias, Tipo, GED modelos e GED arquivos) | As 13 abrem e a apostila descreve Externo, Legado, Tipo, Modelos e Arquivos como usados nos testes |
| Inventário de telas da Nova (19 e 20/11) | Estado de cada tela naquela data | Ficou antigo para GQ e Controle de Documentos |

Também há **duas pastas** de Desvios nos manuais da GQ (`controle-de-desvio` com as telas 19 a 25 e `controle-de-desvios` com 12 a 18), e a numeração GQ-01 a GQ-40 da apostila **só coincide com a do portal nas telas 12 a 25** (a apostila diz que esses números são do projeto de testes, não códigos oficiais). Para as outras telas, a correspondência precisa de uma tabela de conversão.

Duas diferenças de escopo para decidir:
- **Assuntos Regulatórios:** a apostila fala de 3 telas (Processo Regulatório, Programação e Monitoramento). A ficha do portal tem dois caminhos, as obrigações e o registro de produto (Check-list, Solicitação de Registro, Exigências da ANVISA). Falta conferir se as três do registro de produto estão no menu de hoje.
- **Treinamento:** a apostila tem 7 telas e nenhuma "Acompanhamento dos Treinamentos"; a ficha e o inventário do portal têm essa tela (provisória).

## 4. O que as apostilas ensinam e o portal ainda não tem

Só candidatos; nada foi adotado.

**Garantia da Qualidade**
- **Ferramentas de investigação e de plano:** 5 Porquês, Ishikawa (os 6 Ms), 5W2H, PDCA. Sempre com a regra de que são técnicas e não provas de causa.
- **Matriz de risco** (probabilidade × gravidade) e **risco residual**, com a nota de que os limites são da organização. É um bom caso de parâmetro configurável por empresa.
- **Fatos, hipóteses e conclusões** separados na investigação; **contenção, correção, ação corretiva e preventiva** como medidas diferentes.
- **Auditoria:** tipos (autoinspeção, 1ª, 2ª e 3ª parte, inspeção sanitária); classificação das constatações (conforme, não conforme, não aplicável, não avaliado, observação, oportunidade de melhoria), com a regra de que "não aplicável" não pode esconder falta de evidência; gravidade menor, maior e crítica; o percentual de conformidade não substitui o julgamento.
- **Treinamento:** matriz de treinamento (válido, pendente, vencido) separada da **matriz de competências** (escala 0 a 4); quatro dimensões de avaliação (participação, aprendizagem, aplicação e eficácia); "presença não é competência".
- **Mudanças:** qualificação (DQ, IQ, OQ e PQ) e validação ligadas ao plano; mudança temporária com condição de encerramento; o próprio sistema como objeto de mudança.
- **Assuntos regulatórios:** vocabulário (AFE, AE, licença sanitária, CBPF, IFA, DOU, CTD), dossiê, exigência técnica que não é rejeição, prazo interno separado do prazo regulatório, lista de mudanças pós-registro.
- **Estudo de caso integrado** (recebimento de um insumo ativo, resultado de teor fora da especificação, desvio, reprovação do lote, CAPA, troca de fabricante, qualificação e avaliação pós-registro). Daria uma boa prática para o "Ver na prática" do iLabs.

**Controle de Documentos**
- **GED** como estrutura: Tipo de Documento, Modelo, Arquivo e Anexo; o arquivo é um registro com metadados e não só um PDF; salvar parcial e concluir; **integridade por SHA-256**; **versionar não é anexar**; estratégias para excluir sem quebrar vínculos (bloquear, excluir logicamente, inativar, arquivar). O portal do iLabs não tem o GED em nenhuma ficha.
- **Configurações do Tipo de Documento:** controle GED, controle do ciclo de vida, treinamento obrigatório, código automático, validade e alerta (em meses) e prazo de resposta por etapa (em dias).
- **Papéis do ciclo:** elaborador, revisor ou pré-aprovador, aprovador, responsável pela vigência e usuário final.
- **Tipos documentais** (POP, instrução de trabalho, formulário, registro, especificação, manual, certificado) e a hierarquia.
- **Datas:** emissão, vigência, validade, vencimento e alerta, com exemplo; a revisão anterior continua valendo até a nova entrar em vigor.
- **Cópia controlada e não controlada**, com um exemplo de acompanhamento das cópias.

## 5. Observações de teste das apostilas que não achei no portal

Busquei no portal (defeitos, manuais e resultados da GQ e do Controle de Documentos) as palavras de cada observação. As apostilas citam rodadas que **não estão no repositório do portal** (CD-R03A/B, CD-R04A, GQ-R02A/B/C), então não consigo conferir a evidência.

| Observação da apostila | No portal |
|---|---|
| GED: Modelo 1240 excluído com Arquivo 21 ainda vinculado; a consulta ao modelo responde 404 e ele continua aparecendo como sugestão (candidata de prioridade 1) | Não achei |
| PDFs filtrados de Modelos trazem "EXIBIR TUDO" no cabeçalho (candidata de apresentação) | Só aparece em outra tela (Planejamento de Autoinspeção); no GED não achei |
| Documento Legado: revisão 07 gravada em Pré-inclusão; o caminho até o uso operacional não foi demonstrado | Não achei (o DV-DOC-N-004 é outro assunto) |
| Hashes SHA-256 idênticos para PDF, TXT e DOCX recuperados | Não achei (é um resultado positivo) |
| Documento Externo: tipo sem validade tratado como zero meses, recusando validade posterior à emissão | Não achei (uma busca ampla por "0 meses" só trouxe outro assunto, a emissão retroativa, DV-DOC-007) |
| Avaliação de Mudanças pede perfil GQ de nível 2 ou 3 para pesquisar | Aparece nos manuais de Mudanças e do Grupo Perfil, sem defeito próprio |

## 6. Limites

- Comparei **textos**: as apostilas com os documentos do portal e do estudo. Não abri a Nova nem repeti nenhum teste.
- A busca no portal foi por palavras; "não achei" não prova que o assunto não existe com outra redação.
- As apostilas não trazem quem testou nem os dados brutos; os números de registros (modelo 1240, arquivo 21, treinamento 43) vêm de rodadas que não temos.

## 7. O que sugiro

1. **Atualizar as páginas defasadas do portal** (menu de Desvios, menu de Mudanças, resumo do Controle de Documentos) com o estado atual, a partir do diário. É o ajuste mais barato e evita confundir quem lê.
2. **Usar as apostilas como texto de apoio**, com o aviso de que são informativas: por exemplo, ligar o glossário do estudo a elas.
3. **Decidir quais conceitos da seção 4 entram nas fichas do iLabs** (minha sugestão: o GED como ficha nova, a matriz de risco e a investigação em 13b e 13c, a classificação das constatações em 13d e o vocabulário regulatório em 13e).
4. **Pedir os resultados das rodadas** citadas (CD-R03A/B, CD-R04A, GQ-R02A/B/C) se quiserem que as observações da seção 5 virem defeitos ou casos de teste.

## 8. O que foi feito com isto (08/12/2026)
Por decisão do responsável, o portal serve para construir o iLabs; as páginas defasadas da versão Nova **não** serão atualizadas por causa das apostilas. O que serve ao iLabs entrou nas fichas, como **proposta a validar**: nova ficha [12c, GED](fluxo-12c-ged-arquivos-e-integridade.md) e uma seção 7 ("O que a apostila de GQ acrescenta") em [13a](fluxo-13a-treinamento.md) (competências), [13b](fluxo-13b-desvios-e-capa.md) (risco e investigação), [13c](fluxo-13c-controle-de-mudancas.md) (qualificação e natureza da mudança), [13d](fluxo-13d-autoinspecao-e-auditoria.md) (constatações) e [13e](fluxo-13e-assuntos-regulatorios.md) (vocabulário e prazos).
