# Requisitos das telas Material e Classificação do material (AR-MA-01)

> **Em uma frase:** o que o iLabs precisa fazer para que a empresa cadastre **cada material** (matéria-prima, embalagem, produto acabado, material de apoio) **uma só vez**, com os controles de qualidade e regulatórios que a norma exige, e o classifique numa árvore única.
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a Rita cadastra "Lactose monoidratada" como excipiente, marca que controla lote e validade, escolhe a classificação "Excipientes › Diluentes", a condição "Ambiente 15 a 30 °C", o almoxarifado padrão e o fornecedor Alfa Química. Depois cadastra o medicamento "Dipirona 500 mg" como produto acabado e informa o registro na ANVISA e a validade dele. Se o registro estiver vencido, o sistema recusa e diz o motivo; 90 dias antes do vencimento, ele aparece num aviso.
>
> **Por que importa:** o material é a base de tudo: lote, quarentena, análise, fórmula, venda e rastreabilidade. A RDC 658/2022 e o Guia 33/2020 pedem identificação e rastreabilidade do material e do lote. No legado o mesmo material era cadastrado em dois ou três lugares, com os controles repetidos e conflitantes (CT-PRO-054).

> **Rascunho de 29/12/2026, quinto documento feito pelo [Padrão de análise de requisitos](padrao-de-analise-de-requisitos.md).** O desenho do cadastro único já foi aprovado e o banco aplicado em 04/12/2026 ([Um só cadastro de material](cadastro-unico-de-material.md)); este documento fecha o que **falta para a tela**. O que vem do banco está como **Existe**; o que é recomendação minha está como **Proposto** e **precisa da sua confirmação** (seção 13). Nada foi construído nem aplicado. Palavras que não conhece estão no [Glossário](glossario.md).

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-MA-01 |
| Telas | Material (com abas) · Classificação do material (árvore) |
| Versão | 0.1 |
| Data | 29/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovado em 29/12/2026 (D-MA-01 a 06). Migração 30 e telas feitas; aguardam aplicação no Supabase |
| Origem do pedido | Responsável, 29/12/2026: "Pode seguir" (próximo da Onda 1) |

**Histórico de revisões**

| Versão | Data | Quem | O que mudou |
|---|---|---|---|
| 0.1 | 29/12/2026 | Claude | Primeira versão |

## 1. Acrônimos e abreviações

No Word, esta seção é a tabela de siglas do modelo da equipe. Siglas usadas aqui: **DCB** (Denominação Comum Brasileira, o nome oficial da substância), **NCM** (código fiscal de 8 dígitos), **GTIN** (código de barras do produto), **IUM** (identificador único de medicamento). Termos de uso corrente estão no [Glossário](glossario.md).

## 2. Visão geral

**Material** é qualquer coisa que a fábrica compra, guarda, usa ou vende. A tela é **uma só**, com abas: **Geral**, **Controles**, **Armazenagem**, **Fornecedores** e a aba da **extensão** que o tipo pede (insumo farmacêutico, medicamento ou embalagem). **Classificação do material** é uma árvore de até quatro níveis que agrupa os materiais (no legado eram seis cadastros: grupo, subgrupo, classe, classificação, categoria de produto e classificação de insumos).

### Escopo

**Dentro:** lista de materiais com busca e filtros (tipo, classificação, situação, registro a vencer); formulário com abas; extensões por tipo; fornecedores e fabricantes do material; árvore de classificação; inclusão, alteração com motivo, inativação e reativação com motivo, histórico, impressão e exportação; aviso de registro a vencer; gravação do material com tudo o que ele leva, **tudo ou nada**.

**Fora (outras telas ou decisões):** lote, saldo e movimentação (Estoque, Onda 2); regras de amostragem e análise do CQ (apontam para o material, depois); fórmula e ficha técnica (Produção); preço, custo e dados fiscais além da NCM (Comercial); peso, medidas, empilhamento (Estoque); SJB e nível de segurança (D12); substância controlada e DCB como listas de apoio (Portaria 344, D6); histórico do produto na ANVISA como consulta da GQ.

### Atores

| Ator | Quem é | O que faz nestas telas |
|---|---|---|
| Quem cadastra | Pessoa com `cadastros.materiais` com permissão de incluir e alterar | Cria e altera |
| Quem consulta | Pessoa com permissão só de consulta | Lê, pesquisa, imprime |
| Qualidade | Quem confere controles e registro | Consulta o aviso de registro a vencer |
| Outros módulos | Estoque, CQ, Produção, Comercial, GQ, Rastreabilidade | Escolhem o material; não alteram |

### Antes e depois

| | Condição |
|---|---|
| **Antes (legado)** | 20 cadastros ligados a produto, item e material em quatro módulos; os mesmos 9 controles em três lugares; registro ANVISA em três lugares; registro vencido aceito (CT-PRO-041 a 045). |
| **No iLabs hoje** | **Parcial:** o banco está pronto e aplicado (migração 24, ampliada pela 28): núcleo, controles, armazenagem, três extensões, fornecedores, classificação, regras e alerta de registro. **Faltam as telas** e uma gravação que leve o material e a extensão juntos. |
| **Depois (iLabs)** | Uma tela de material com abas e uma de classificação; tudo conferido pelo banco; um controle em um lugar só. |
| **Se falhar** | Nada é gravado, nem o material sem a extensão, nem o contrário; a pessoa vê o motivo em linguagem simples. |

## 3. Resumo

O banco já impõe as regras de negócio do material (tipo e controles que não mudam depois do uso, DCB obrigatória no insumo ativo, registro ANVISA vencido recusado, GTIN com dígito verificador, fornecedor com o papel certo, código e descrição únicos, classificação sem ciclo e com no máximo 4 níveis). **O trabalho novo é a tela e dois pontos de banco:** a **gravação atômica** do material com sua extensão (hoje seriam duas gravações separadas, e a segunda pode falhar deixando o material pela metade) e a **exportação**.

Situação de hoje, requisito por requisito (18 requisitos funcionais): **11 já existem** no banco, **2 existem em parte** e **5 são novos** (a tela do material com abas, a tela da árvore, a gravação atômica, as duas exportações e o aviso na lista).

## 4. Fluxo das telas

### Fluxo principal

1. A pessoa abre **Classificação do material** e monta a árvore ("Excipientes" › "Diluentes").
2. Abre **Material › Novo** e preenche a aba **Geral**: código, descrição, **tipo**, unidade, classificação, NCM.
3. Na aba **Controles**: lote, validade, quarentena/análise, destruição, teor, umidade, amostras de retenção e de referência, estudo de estabilidade, ANVISA, Polícia Federal, Exército, substância controlada.
4. Na aba **Armazenagem**: condição de armazenagem (do cadastro), refrigerado, estoque mínimo e máximo, almoxarifado padrão, exige fornecedor aprovado, exige fabricante.
5. Na aba da **extensão** (aparece conforme o tipo): DCB e importado (insumo); registro ANVISA, validade, forma, via, GTIN (medicamento); acondicionamento e apresentação (embalagem).
6. Na aba **Fornecedores**: pessoas jurídicas com o papel de fornecedor ou fabricante e o código do material no fornecedor.
7. **Salvar:** o banco confere tudo e grava **tudo ou nada**. **Alterar:** mostra o que mudou e pede o motivo (mínimo 5 caracteres). **Inativar:** exige motivo e mostra onde o material é usado.

### Fluxos alternativos e de exceção

| Situação | O que acontece |
|---|---|
| Insumo ativo sem DCB | Recusado: "O insumo ativo precisa da DCB (nome oficial da substância)." |
| Medicamento com registro vencido | Recusado: "O registro na ANVISA está vencido. Informe o registro renovado." |
| Medicamento sem registro e sem marcar notificação simplificada | Recusado (o banco exige um ou outro). |
| Mudar tipo ou controle de lote/validade de material já usado | Recusado: "Este material já foi usado… Inative-o e cadastre outro." |
| Dados de extensão que não combinam com o tipo | Recusado, com a mensagem de qual extensão sobra. |
| Fornecedor sem o papel de fornecedor (ou fabricante) | Recusado: "A pessoa jurídica não está cadastrada como …". |
| Condição de armazenagem inativa | Recusada ao escolher. |
| Classificação em ciclo ou com mais de 4 níveis | Recusada. |
| Código ou descrição repetidos | Recusado, dizendo qual é o existente. |

## 5. Telas e campos

### Material (abas)

| Aba | Campos | Obrigatório |
|---|---|---|
| Geral | Código (até 30 caracteres), Descrição, Tipo, Unidade de medida, Classificação, NCM (8 dígitos) | Código, descrição, tipo e unidade |
| Controles | Controla lote, controla validade, exige análise, prazo de reteste (dias), controla destruição, exige teor, exige umidade, exige amostra de retenção, de referência, estudo de estabilidade, controle ANVISA, Polícia Federal, Exército, substância controlada | Sim/Não, com padrão |
| Armazenagem | Condição de armazenagem, refrigerado, estoque mínimo e máximo, almoxarifado padrão, exige fornecedor aprovado, exige fabricante | Não |
| Insumo farmacêutico (tipos insumo ativo e excipiente) | DCB, importado | DCB no insumo ativo |
| Medicamento (produto acabado) | Notificação simplificada, registro ANVISA, validade do registro, validade do produto (meses), classe terapêutica, forma farmacêutica, via de administração, restrição de uso, destinação, conservação, composição, GTIN | Registro e validade, ou notificação simplificada |
| Embalagem (primária e secundária) | Acondicionamento, apresentação | Um dos dois |
| Fornecedores | Pessoa jurídica, papel (fornecedor ou fabricante), código no fornecedor | Pessoa e papel |

### Classificação do material (árvore)

| Campo | Obrigatório | Regra |
|---|---|---|
| Código | sim | Até 20 caracteres, único na empresa |
| Nome | sim | Até 120 caracteres, único dentro do mesmo pai |
| Está dentro de | não | Vazio para o nível mais alto; no máximo 4 níveis |
| Situação | sistema | Ativo, inativo, excluído |

## 6. Requisitos funcionais

| Código | Requisito | Hoje |
|---|---|---|
| RF-MA-001 | Material por empresa, com RLS, código e descrição únicos | Existe |
| RF-MA-002 | Tipo de uma lista fixa (insumo ativo, excipiente, embalagem primária e secundária, material de apoio, intermediário, produto acabado) | Existe |
| RF-MA-003 | Controles de qualidade e regulatórios em um só conjunto | Existe |
| RF-MA-004 | Armazenagem: condição (do cadastro), refrigerado, estoque mínimo e máximo, almoxarifado padrão | Existe |
| RF-MA-005 | Extensão por tipo (insumo, medicamento, embalagem), uma para um | Existe |
| RF-MA-006 | Fornecedores e fabricantes do material, com o papel conferido | Existe |
| RF-MA-007 | Tipo e controles de lote/validade não mudam depois do uso | Existe (vale de verdade quando o lote existir) |
| RF-MA-008 | Registro ANVISA vencido é recusado; notificação simplificada dispensa o registro | Existe |
| RF-MA-009 | GTIN com dígito verificador (8, 12, 13 ou 14 dígitos) | Existe |
| RF-MA-010 | Classificação em árvore, até 4 níveis, sem ciclo | Existe |
| RF-MA-011 | Situação de três valores, motivo, histórico imutável, sem exclusão física | Existe |
| RF-MA-012 | Gravação **tudo ou nada** do material com sua extensão e fornecedores | Parcial (hoje são gravações separadas) |
| RF-MA-013 | Alerta de registro ANVISA a vencer | Parcial (função existe; falta o aviso na tela) |
| RF-MA-014 | Tela de lista, busca e filtros do material | Novo |
| RF-MA-015 | Formulário do material com abas e a aba da extensão conforme o tipo | Novo |
| RF-MA-016 | Tela de árvore da classificação | Novo |
| RF-MA-017 | Exportação do material (com extensão resumida) | Novo |
| RF-MA-018 | Exportação da classificação | Novo |

## 7. Regras de negócio

| Código | Regra |
|---|---|
| RN-MA-001 | Um controle, um lugar: lote, validade, quarentena, destruição, ANVISA e Polícia Federal são definidos no material e lidos pelos outros módulos (origem: CT-PRO-054) |
| RN-MA-002 | O tipo define a extensão: insumo (ativo e excipiente), medicamento (produto acabado), embalagem (primária e secundária) |
| RN-MA-003 | Insumo ativo exige DCB |
| RN-MA-004 | Medicamento exige registro e validade, ou notificação simplificada; registro vencido não entra (origem: CT-PRO-041 a 045) |
| RN-MA-005 | Material usado não muda de tipo nem de controle de lote e validade |
| RN-MA-006 | Material sem exclusão física; inativa-se com motivo |
| RN-MA-007 | Código com letras, números, ponto, hífen e sublinhado, sem descartar nada em silêncio (origem: DV-EST-N-009) |
| RN-MA-008 | Fornecedor do material precisa ter o papel certo no cadastro de pessoas jurídicas |
| RN-MA-009 | A qualificação do fornecedor liga pessoa jurídica e material, não a nota fiscal |
| RN-MA-010 | Estoque mínimo não passa do máximo; nenhum é negativo |
| RN-MA-011 | Classificação com no máximo 4 níveis e sem ciclo; só se inativa de baixo para cima |
| RN-MA-012 | A classificação não carrega controles: ela só agrupa (os controles moram no material) |

## 8. Governança e segurança

### Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF-MA-001 | Toda regra acima é conferida **no banco**, em toda gravação; a tela só avisa |
| RNF-MA-002 | Isolamento por empresa (RLS) e permissão por função do catálogo |
| RNF-MA-003 | Gravação tudo ou nada: sem material pela metade |
| RNF-MA-004 | Sem exclusão física; histórico não se apaga |
| RNF-MA-005 | Acessibilidade WCAG AA; as abas e a árvore navegáveis por teclado |

## 9. Mensagens do sistema

| Código | Mensagem |
|---|---|
| M-01 | O insumo ativo precisa da DCB (nome oficial da substância). |
| M-02 | O registro na ANVISA está vencido. Informe o registro renovado. |
| M-03 | Este material já foi usado: o tipo e os controles de lote e validade não mudam mais. Inative-o e cadastre outro. |
| M-04 | A pessoa jurídica não está cadastrada como {papel}. |
| M-05 | A classificação do material tem no máximo 4 níveis. |
| M-06 | Já existe um material com este código ou esta descrição: {nome}. |
| M-07 | Os dados de {extensão} não valem para o tipo escolhido. Retire-os antes. |

## 10. Rastreabilidade e auditoria

Auditoria por gatilho (antes e depois, quem, quando, motivo), imutável, em cada tabela (material, extensões, fornecedores, classificação). Impressão e exportação registradas (ação "X"). Quando houver lote, cada lote guardará **a foto do material no momento** (controles e registro), para que mudar o cadastro depois não reescreva o passado.

## 11. Riscos operacionais (estresse)

| # | Cenário | O que o sistema faz |
|---|---|---|
| E1 | Salvar material novo e a extensão falhar | Tudo ou nada: nada fica gravado (RF-MA-012) |
| E2 | Duas pessoas cadastram o mesmo código | O índice único recusa a segunda |
| E3 | Trocar o tipo de um material usado | Recusado (M-03) |
| E4 | Registro vence com o material ativo | Aparece no aviso de registro a vencer; a renovação é nova gravação com motivo |
| E5 | Inativar uma classificação com materiais | Permitido com motivo; o material mantém a classificação, e a tela avisa o uso |
| E6 | Escolher condição, almoxarifado ou classificação inativos | Recusado ao gravar |
| E7 | Pessoa de outra empresa lê o material | RLS: nada aparece |
| E8 | Colar um GTIN com dígito errado | Recusado (conferência GS1) |

## 12. Casos de teste

| Código | O que testar | Resultado esperado |
|---|---|---|
| CT-MA-001 | Incluir excipiente com os campos mínimos | Grava |
| CT-MA-002 | Insumo ativo sem DCB | Recusa (M-01) |
| CT-MA-003 | Medicamento sem registro e sem notificação simplificada | Recusa |
| CT-MA-004 | Medicamento com registro vencido | Recusa (M-02) |
| CT-MA-005 | Medicamento com notificação simplificada, sem registro | Grava |
| CT-MA-006 | GTIN com dígito verificador errado | Recusa |
| CT-MA-007 | Embalagem sem acondicionamento e sem apresentação | Recusa |
| CT-MA-008 | Fornecedor sem o papel certo | Recusa (M-04) |
| CT-MA-009 | Material novo com extensão inválida: nada fica gravado | Tudo ou nada |
| CT-MA-010 | Código ou descrição repetidos (outra caixa) | Recusa (M-06) |
| CT-MA-011 | Estoque mínimo maior que o máximo | Recusa |
| CT-MA-012 | Condição de armazenagem inativa | Recusa |
| CT-MA-013 | Classificação em ciclo e com 5 níveis | Recusa (M-05) |
| CT-MA-014 | Inativar classificação com filho ativo | Recusa; de baixo para cima grava |
| CT-MA-015 | Alterar sem motivo / com motivo | Recusa / grava com antes e depois |
| CT-MA-016 | Aviso de registro a vencer em 90 dias | O material aparece |
| CT-MA-017 | Quem só consulta tenta incluir | Recusa por permissão |
| CT-MA-018 | Empresa B tenta ler o material da A | Nada aparece |
| CT-MA-019 | Exportar a lista | Arquivo gerado e registro na auditoria |

## 13. Conclusão da análise

### Decisões e pendências

| Código | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **D-MA-01** | O material é gravado **tudo ou nada**, por uma função do banco que leva o material, a extensão e os fornecedores juntos (como na Pessoa jurídica)? | **Sim.** Evita material pela metade e mantém a regra no banco. | Gravar em etapas, uma tabela por vez (pode deixar material sem extensão). |
| **D-MA-02** | O código do material continua **digitado** pela pessoa (formato conferido e único), não gerado pelo sistema? | **Sim.** A empresa já tem a sua codificação; o legado também era digitado. | Gerado pelo sistema (`MAT-000001`), como a condição de armazenagem. |
| **D-MA-03** | A situação "bloqueado" por qualidade fica **fora** desta tela e vem com o CQ e o Estoque (Onda 2)? | **Sim.** Hoje o material só tem ativo, inativo e excluído; bloqueio de lote é outra coisa. | Criar já o estado "bloqueado" no material. |
| **D-MA-04** | O aviso de registro ANVISA a vencer aparece **na lista** (filtro "vence em 90 dias" e marca na linha), com o prazo de 90 dias? | **Sim.** A função já existe; o prazo vira parâmetro da empresa depois. | Só um relatório à parte. |
| **D-MA-05** | Almoxarifado padrão, condição de armazenagem e classificação oferecem **só os ativos**, e a comparação entre a condição do material e a do local fica para o recebimento (Onda 2)? | **Sim.** A comparação só tem sentido com o lote entrando. | Comparar já na tela do material. |
| **D-MA-06** | A classificação **só agrupa** (código, nome, pai), sem carregar controles que o material herde? | **Sim.** Um controle, um lugar (RN-MA-001). | Herança de controles da classificação para o material. |

Dependem de decisão externa a estas telas: **D12** (SJB e nível de segurança), **D6** (substâncias controladas, Portaria 344) e **D11** (dados fiscais além da NCM).

### Pronto para virar HU?

Não ainda: faltam as respostas D-MA-01 a 06. Com elas, o trabalho cabe em três fatias: (1) classificação do material (tela genérica em árvore), (2) migração 30 com a gravação atômica e as exportações, (3) tela do material com abas.

## 14. Pontos de atenção

### O que a norma espera destas telas

A RDC 658/2022 e o Guia 33/2020 pedem identificação e rastreabilidade do material e do lote; a IN 139/2022, amostras de retenção e referência; e a identificação do medicamento (IUM), a Lei 11.903/2009 atualizada. Isto é **Proposto** como leitura de negócio; a confirmação dos artigos exatos fica com a Qualidade ([`textos-oficiais-lidos.md`](textos-oficiais-lidos.md)).

### Achados desta análise

- O banco está pronto e aplicado, mas **não há nenhuma tela** de material nem de classificação.
- A gravação em tabelas separadas (material, extensão, fornecedores) **não é atômica** hoje: a tela precisaria de várias chamadas, e a falha de uma deixaria o material pela metade (RNF-MA-003).
- A condição de armazenagem do material já é uma lista (migração 28), e o almoxarifado padrão aponta para a tabela de almoxarifados (migração 29).
- As tabelas de material e classificação estão **vazias** no Supabase (conferir antes de aplicar a migração 30).
