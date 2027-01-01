# Conhecimento fabril: como se fabrica um medicamento e o que isso pede do iLabs

**Estudo de 01/01/2027. Rascunho para validação do responsável e da Qualidade.** Reúne o que a norma (RDC 658/2022) manda sobre a fabricação e o que se sabe do setor, para orientar o cadastro de Produto, a Produção e o Estoque.

**Como ler:** cada afirmação vem marcada. **Norma** = está no texto da RDC 658/2022 (tradução oficial em inglês, no repositório do legado), com o artigo. **Setor** = prática comum da indústria farmacêutica, que **não está escrita na norma com estes termos** e deve ser confirmada com a Qualidade do cliente antes de virar regra. Nada aqui foi validado por quem opera uma fábrica.

## 1. A resposta curta sobre estrutura (semiacabado também tem)

**Sim.** Produto semiacabado (também chamado granel ou intermediário) tem estrutura, e o iLabs já trata assim:
- O cadastro tem o tipo **"Produto a granel ou intermediário"**, que pode ter composição, como o produto acabado.
- Na fórmula, o item pode ser de **qualquer tipo, menos produto acabado**. Por isso um granel entra como item do acabado (por exemplo, o granel de comprimidos entra na fórmula do produto embalado).
- **Norma, art. 158:** o intermediário ou granel comprado deve ser tratado, no recebimento, como matéria-prima (quarentena, amostra, análise).
- **Norma, art. 134, IV:** a fórmula informa o rendimento final esperado **e o rendimento dos intermediários**, quando houver.

## 2. O caminho de um medicamento, da matéria-prima ao lote liberado

1. **Recebimento e quarentena** (norma, arts. 155 a 157): confere a carga com o pedido; todo material entra em quarentena até ser liberado.
2. **Amostragem e análise** (arts. 143 a 146, 189): só se usa matéria-prima liberada pelo Controle da Qualidade e dentro do prazo de reteste.
3. **Pesagem** (arts. 192 a 194): só pessoa designada pesa; **cada pesagem é verificada de forma independente** e registrada; os materiais pesados para um lote ficam juntos e identificados.
4. **Fabricação do granel ou intermediário** (arts. 195 a 199): área e equipamento limpos e sem resíduo de produto anterior; controles em processo; **desvio relevante de rendimento é registrado e investigado**.
5. **Embalagem** (arts. 205 a 219): liberação de linha por lista de conferência, identificação do produto e lote em cada posto, impressão de lote e validade verificada, **reconciliação** entre granel, material impresso e unidades produzidas, destruição do impresso codificado que sobrar.
6. **Produto acabado em quarentena** até a liberação final (arts. 220 e 221); depois vira estoque utilizável (art. 222).
7. **Liberação do lote** pela pessoa delegada do sistema da qualidade, com o dossiê do lote (art. 146).
8. **Distribuição rastreável**: há registro de distribuição de cada lote para permitir o recolhimento (art. 147).

## 3. O que a norma pede da fórmula e do dossiê de lote

**Fórmula de fabricação (art. 133 e 134).** Deve haver fórmula aprovada e por escrito **para cada produto e cada tamanho de lote**, com:
- nome e código do produto, ligados à especificação;
- forma farmacêutica, concentração e tamanho do lote;
- **todas** as matérias-primas, com a quantidade de cada uma, **indicando as substâncias que podem desaparecer durante o processo** (por exemplo, solvente ou água que evapora);
- rendimento final esperado, com limites aceitáveis, e o rendimento dos intermediários.

**Instruções de processo (art. 135):** local e equipamentos principais; preparo do equipamento (limpeza, montagem, calibração); conferência de que a área e o equipamento estão livres de produto anterior; instruções detalhadas por etapa (conferência de materiais, ordem de adição, parâmetros críticos como tempo e temperatura); controles em processo e limites; armazenamento do granel; precauções especiais.

**Instruções de embalagem (art. 136):** lista completa dos materiais de embalagem, com quantidades e códigos; modelo dos impressos; onde aplicar lote e validade; liberação de linha; controles em processo.

**Registro de produção do lote (art. 137):** nome e lote; datas e horas das etapas; quem fez e quem conferiu cada etapa; **lote e quantidade de cada matéria-prima efetivamente pesada**; eventos e equipamentos; controles em processo; **rendimento em cada etapa relevante**; desvios com autorização assinada; aprovação do responsável.

**Registro de embalagem do lote (art. 138 e 139):** inclui a reconciliação das quantidades (impressos e granel recebidos, usados, destruídos, devolvidos e o produto obtido).

**Guarda (art. 127):** a documentação do lote fica **um ano após a validade do lote ou, no mínimo, cinco anos após a certificação, o que for maior**.

## 4. Regras que valem para o dia a dia da fábrica

| Tema | O que a norma diz | Onde |
|---|---|---|
| Contaminação cruzada | Evitar a contaminação de um material ou produto por outro; avaliar o risco por gestão de risco da qualidade (toxicidade e potência); a conclusão define o que precisa ser dedicado. Medidas técnicas e organizativas (campanha, limpeza validada, vestimenta específica). | arts. 170 a 174 |
| Mais de um produto na mesma sala | Não fazer operações com produtos diferentes ao mesmo tempo ou em sequência na mesma sala, salvo se não houver risco de mistura. | art. 161 |
| Poeira | Cuidado especial com materiais secos; mais ainda com os muito perigosos ou sensibilizantes. | art. 163 |
| Identificação | Materiais, recipientes, equipamentos e salas identificados com produto, concentração, lote e etapa; cores para o status (quarentena, aprovado, reprovado, limpo) são recomendadas. | arts. 164 e 165 |
| Desvio | Evitar; se ocorrer, aprovação formal por pessoa competente, com a Qualidade quando couber. | art. 167 |
| Validação | Processo novo ou fórmula nova deve ter adequação demonstrada; alterações significativas de processo, equipamento ou material são validadas; revalidação periódica. Processos críticos são validados. | arts. 176 a 178 e 197 |
| Fornecedor | Seleção, qualificação e manutenção documentadas, com supervisão proporcional ao risco; insumo farmacêutico ativo exige rastreio da cadeia e auditoria do fabricante; excipiente controlado por avaliação de risco. | arts. 179 a 182 |
| Uso de matéria-prima | Só a liberada pelo Controle da Qualidade e dentro do reteste. Se a carga tem vários lotes, cada lote é amostrado, analisado e liberado separadamente. Mesmo aceitando o certificado do fabricante, o teste de identidade é feito em cada lote. | arts. 184, 189 e 190 |
| Rejeitado | Identificado e guardado separado, em área restrita; devolvido, reprocessado ou destruído com aprovação registrada. | art. 223 |
| Reprocesso | Evento excepcional: só se a qualidade não for afetada, com procedimento autorizado e avaliação de risco; considerar análise adicional do produto. | arts. 224 e 226 |
| Recuperação | Incorporar lote anterior conforme a um lote do mesmo produto exige autorização prévia, procedimento e avaliação do efeito na validade. | art. 225 |
| Devolução do mercado | Destruir, salvo qualidade comprovadamente satisfatória após avaliação crítica. | art. 227 |
| Falta de produto | Se uma restrição de fabricação pode causar desabastecimento, avisar o detentor do registro, para ele comunicar à autoridade. | art. 228 |

## 5. Como se fabrica, por forma farmacêutica (setor)

**Conhecimento geral do setor; confirmar com a Qualidade e com a Produção do cliente.**

- **Sólidos orais (comprimido, cápsula):** pesagem, peneiramento, mistura, granulação (úmida, seca ou compressão direta), secagem, mistura final com lubrificante, **compressão** ou **encapsulamento**, **revestimento** (quando há), embalagem primária (blíster ou frasco) e secundária (cartucho e bula). O comprimido revestido tem **núcleo** e **revestimento**, e a fórmula costuma trazer as duas partes (o iLabs já tem o campo "parte"). Controles em processo típicos: peso médio, dureza, friabilidade, desintegração, uniformidade de conteúdo.
- **Líquidos orais (solução, suspensão, xarope):** preparo de soluções e dispersões em tanque, ajuste de pH, **filtração**, envase e tampa, rotulagem. Controle em processo: pH, densidade, volume de envase, aspecto. A água é matéria-prima crítica (tipo e qualidade definidos).
- **Semissólidos (creme, pomada, gel):** fase oleosa e fase aquosa aquecidas separadamente, **emulsificação** e homogeneização, resfriamento, envase em bisnaga ou pote. Controle: viscosidade, pH, aspecto.
- **Estéreis (injetáveis, colírios):** fabricação em áreas de classificação de ar controlada, esterilização terminal ou preparo asséptico, controle de partículas, endotoxinas e esterilidade. Exigem o grau de ambiente (o iLabs já tem grau microbiológico em Ambientes).
- **Em todas:** o processo tem **tamanho de lote** definido; o rendimento real é comparado com o teórico; a embalagem fecha com a reconciliação.

## 6. Termos do dia a dia (setor)

- **Lote:** quantidade produzida num ciclo, com características homogêneas e um número único.
- **Tamanho de lote / quantidade base:** a fórmula vale para um tamanho de lote; para outro tamanho, recalcula-se (e a norma pede fórmula por tamanho).
- **Rendimento teórico e real:** o teórico é o que a fórmula prevê; o real é o obtido; o desvio acima do limite é investigado (art. 199).
- **Reconciliação:** contas de quantidades recebidas, usadas, sobras e produzidas.
- **Excesso (overage):** quantidade extra de um ativo para compensar perda prevista no prazo de validade. Só se usa se houver justificativa técnica e registro.
- **Correção por teor ou potência:** quando o insumo chega com teor diferente de 100%, pesa-se mais (ou menos) para entregar a mesma quantidade de ativo. Por isso o **teor do lote do insumo** importa na pesagem.
- **q.s.p.:** "quantidade suficiente para": completa o lote até a quantidade final (comum com água ou excipiente de enchimento).
- **Base seca e umidade:** o teor pode ser expresso em base seca; a umidade do lote entra na correção.
- **Reteste:** nova análise de matéria-prima perto do fim do prazo; sem ela, o material não é usado (art. 189).
- **Quarentena, aprovado, reprovado:** os status do material; a norma exige separação física ou administrativa.
- **Liberação de linha:** conferência, por lista, de que a linha de embalagem está livre de material do lote anterior.
- **Campanha:** vários lotes do mesmo produto em sequência, com limpeza completa só entre produtos diferentes.
- **Dossiê ou registro do lote:** conjunto das instruções e registros do lote; é a base da liberação.

## 7. O que isso muda ou confirma no iLabs

| Achado | Situação hoje | Proposta |
|---|---|---|
| Semiacabado com estrutura (art. 134, IV) | Já existe: tipo granel ou intermediário tem composição e entra como item do acabado | Só ajustar o texto da tela, para deixar claro que vale para os dois tipos |
| Fórmula "por tamanho de lote" (art. 133) | A composição tem quantidade base, e cada versão vale para uma base | Manter; decidir com a Qualidade se o sistema recalcula para outro tamanho ou se exige uma fórmula por tamanho |
| Substância que desaparece no processo (art. 134, III) | **Falta** marcar no item da fórmula | Acrescentar a marca "perde-se no processo" (solvente, água), para a fórmula e o rendimento fazerem sentido |
| Rendimento de intermediários (art. 134, IV) | Há rendimento mínimo e máximo só do produto | Confirmar se basta o do produto; o do intermediário fica no próprio granel |
| Correção por teor e excesso | Hoje o item tem quantidade, percentual, concentração e parte; **não há correção por teor nem excesso** | Discutir com a Qualidade; se for usar, entram como campos da fórmula, com justificativa obrigatória |
| Instruções de processo e de embalagem (arts. 135 e 136) | **Fora do Produto**; são do módulo de Produção (roteiro, equipamentos, controles em processo) | Desenhar na Produção, ligadas à composição aprovada |
| Registro do lote (arts. 137 e 139) | Módulo de Produção, ainda não feito | Modelo desta seção 3 como base |
| Pesagem verificada de forma independente (art. 193) | A migração de pesagem já trata da conferência | Conferir se cobre a verificação registrada por segunda pessoa |
| Liberação de linha e reconciliação (arts. 206 e 218) | Módulo de Produção | Lista de conferência e conta de quantidades no registro da embalagem |
| Produto intermediário comprado (art. 158) | O Estoque já trata o recebimento por tipo | Conferir se o granel comprado passa por quarentena e análise como matéria-prima |
| Reprocesso e recuperação (arts. 224 e 225) | A ficha do fluxo 04 cobre reprovado e reanálise | Conferir se reprocesso e recuperação estão no desenho |

## 8. Limites deste estudo

- A fonte da norma é o texto oficial em inglês da RDC 658/2022, lido nos capítulos V (documentação) e VI (produção). Os capítulos de instalações, qualidade, liberação e recolhimento foram tratados em estudos anteriores (`o-que-a-norma-diz.md` e `cobertura-dos-fluxos-pela-norma.md`).
- **Não li** as normas específicas por tipo de produto (estéreis, biológicos, hemoderivados), os guias de validação de limpeza nem a RDC de mudanças pós-registro. São os próximos estudos recomendados, junto com a RDC de rotulagem e bula.
- As seções 5 e 6 são conhecimento geral do setor, escrito de memória: servem de roteiro de perguntas para a Qualidade, não de regra.
