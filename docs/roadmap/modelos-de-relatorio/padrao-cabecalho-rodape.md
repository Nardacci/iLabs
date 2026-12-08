# Cabeçalho e rodapé padrão dos relatórios

**Rascunho de 08/12/2026, para validação do responsável.** Decisão do responsável: o cabeçalho e o rodapé são **parametrizados**; cada relatório informa só o que é dele (título, tipo, tipo de referência, assinaturas) e o resto é igual em todos. Demonstração em `padrao-cabecalho-rodape.pdf`; os modelos do Mapa e da RM03 agora são **gerados** a partir desse padrão.

## 1. Quatro origens para cada informação
- **Sistema:** gerado na emissão, ninguém edita (número da emissão, data e hora do servidor, usuário, página x de y, tipo do período).
- **Definição do relatório:** guardada num cadastro de relatórios, com **versão** (código, versão do layout, tipo, origem, linha acima do título, título, subtítulo, selo, modo de referência, classificação, assinaturas).
- **Cadastro da empresa:** logo (opcional; no modelo, a marca iLabPharma como exemplo). A faixa da empresa (razão social, CNPJ, AFE, licença) está **desligada**; só se liga por tipo de relatório se a norma ou o cliente exigir.
- **Escolha na emissão:** período, posição, mês e filtros (os filtros ficam guardados na emissão).

## 2. A estrutura
**Cabeçalho (uma faixa, três células de largura simétrica, com o título centralizado):** logo (à esquerda) · título (com linha acima, subtítulo e selo, se houver) · referência (período e tipo do período, posição em, ou mês). **Não** levam no cabeçalho: código, tipo, origem, filtros nem aviso de período em aberto (ajuste do responsável em 08/12/2026). O código e a versão do layout ficam **só no rodapé**; o tipo define regras e não é impresso; os **filtros escolhidos ficam registrados na emissão**.
**Rodapé (toda página):** número da emissão, data e hora, emitido por, classificação · código e versão do layout · página x de y.
**Corpo:** é de cada relatório; só as **assinaturas** são padronizadas (lista de papéis, linhas **sempre em branco**: o `DV-EST-N-174` mostrou nomes fixos impressos).

## 3. Modos de referência
| Modo | Mostra | Exemplo |
|---|---|---|
| Período | de–até e tipo de período (mês fechado, em aberto, livre) | RM03, RC08 |
| Posição em | data e hora de validade do dado | Relatório de endereços |
| Período e posição | os dois | Mapa de movimentação |
| Mês de referência | o mês | relatórios mensais fechados |
| Nenhum | só os filtros | listagens de cadastro |

O **tipo do período** (mês fechado, em aberto ou livre) é escrito pelo sistema.

## 4. Regras que ficam no banco (proposta)
1. **Cadastro de relatórios** com versão: mudar título, tipo ou layout cria **versão nova**; a emissão guarda a versão que usou.
2. **Registro de emissão** (quem, quando, filtros, versão, número): é a **trilha que não se apaga**, e **sem registro não há relatório**.
3. **Obrigatórios:** código, versão, tipo, título, modo de referência e classificação; a definição que não os tem **não é aceita**.
4. **O front não monta o cabeçalho**: recebe o que o banco devolveu e só formata e imprime.
5. **Relatório oficial** mantém título, campos e colunas do formulário da autoridade; o padrão **só acrescenta** o rodapé (a confirmar na implantação).

## 5. Arquivos
`cabecalho.cjs` (a estrutura), `definicoes/*.json` (uma definição por relatório: RM03, Mapa, RC08 e Relatório de endereços, estes dois últimos só de exemplo), `gerar.cjs` (regenera os PDFs; precisa do Playwright).
