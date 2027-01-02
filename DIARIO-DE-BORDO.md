# Diário de bordo

Quem termina uma sessão acrescenta a sua entrada **no topo**. Quem começa, lê a primeira.

## 2027-01-02 (114) · Claude · Local de armazenagem: cliente, almoxarifado e Sim/Não

- **Pedido:** (1) faltou o Cliente no local; (2) não precisa do combo Almoxarifado, pois já se está no almoxarifado; (3) melhorar os campos Sim/Não (telas do legado e do iLabs lado a lado).
- **Feito (tela):** na aba Locais, "Novo local" só habilita depois de escolher o almoxarifado ao lado; o formulário mostra "Almoxarifado: nome" e não pergunta de novo (vale também ao alterar). Quarentena, Refrigerado, Controlado, Umidade controlada e Refugo viram botões de opção Sim/Não, com Não marcado (componente novo `simnao`, reaproveitável). Campo Cliente (só pessoas jurídicas do tipo cliente).
- **Feito (banco, migração 70, ainda NÃO aplicada):** `enderecos_almoxarifado.cliente_id` com conferência (só no local; cliente ativo). Suíte do banco: 3376 passaram, 0 falharam. Front: 599 testes passaram.
- **Limite:** o produto ainda não tem dono (cliente), então o Estoque ainda não impede material de outro dono num local de cliente. Grupo e Subgrupo de itens do local do legado não entraram (o legado tinha o círculo Local↔Item; decisão D-AL).
- **Em aberto:** autorizar a migração 70; o mesmo Sim/Não nas outras telas (Produto usa lista).

## 2027-01-02 (113) · Claude · Cadastros do Estoque no menu

- **Pedido:** começar o menu do módulo Estoque pelos cadastros (imagem do menu "Cadastros" do legado, 30 entradas).
- **Feito (só tela):** grupo "Cadastros do Estoque" no menu do módulo Estoque com 8 atalhos: Almoxarifados, Produto, Classificação do material, Condições de armazenagem, Unidades de medida, Conversão de unidades, Motivos de movimentação e Centros de custo. As 30 entradas do legado viram essas 8 telas (locais e andar/rua/coluna são abas do Almoxarifado; grupo, subgrupo e classe são a Classificação).
- **Onde ver:** `docs/roadmap/cadastros-do-estoque-no-menu.md` (tabela do que entrou e do que ficou de fora, com o motivo). 595 testes do front passaram.
- **Em aberto:** Grupo usuário–almoxarifado, Tipo de movimentação/referência, fiscal (NCM, natureza da operação), Nível de segurança e SJB.

## 2027-01-02 (112) · Claude · Menu do Estoque esvaziado

- **Pedido:** limpar o menu do módulo Estoque e ir adicionando as telas uma a uma.
- **Feito (só tela):** o grupo Estoque some do menu lateral e da pesquisa (Ctrl + K). As telas e as rotas continuam existindo e abrem pelo endereço; o cartão do módulo Estoque na página inicial segue funcionando. 595 testes do front passaram.
- **Como trazer uma tela de volta:** acrescentar o caminho dela em `ESTOQUE_NO_MENU`, em `app/src/app/compartilhado/menu.ts` (por exemplo `'estoque/lotes'`).
- **Ajuste (mesmo dia):** dentro do módulo Estoque o menu lateral mostra só o Início; os grupos compartilhados (Tabelas Compartilhadas, Avaliação, Central de Notificações, Configuração) também saem desse módulo (`layout.ts`). Nos outros módulos nada mudou.
- **Em aberto:** a ordem em que as telas voltam (o responsável decide).

## 2027-01-02 (111) · Claude · Medicamento sempre com todos os campos

- **Pedido:** a aba Medicamento deve mostrar todos os campos, e não só quando o tipo escolhido é Produto acabado.
- **Causa:** com tipo Insumo ou Embalagem, a aba trocava de nome e mostrava os campos daquele tipo; os de medicamento sumiam.
- **Feito (só tela):** a aba Medicamento mostra sempre os campos de medicamento. Insumo e Embalagem ganharam aba própria ("Insumo farmacêutico", "Embalagem"), que só aparece quando o tipo é um deles. Os dados de medicamento só são gravados quando o tipo é Produto acabado (aviso na aba; a regra segue no banco). 594 testes do front passaram.
- **Em aberto:** a regra de quando cada aba aparece (tipo, permissão) fica para depois, como combinado.

## 2027-01-02 (110) · Claude · Aba Medicamento sempre visível e teor do lote

- **Pedido:** "Sim, agora" para o teor e o laudo do fornecedor no lote (D-LOT-11) e deixar a aba Medicamento sempre visível no Produto, independente do tipo.
- **Feito (tela):** a aba se chama Medicamento e aparece sempre; com outro tipo, um aviso diz que os dados só são gravados quando o tipo é Produto acabado (a gravação continua conferida pelo banco).
- **Feito (banco, migração 69, aplicada no Supabase em 02/01/2027):** tabela `lote_teores`, funções `registrar_teor_do_lote` e `teores_do_lote`; teste novo com 27 verificações; suíte do banco: 3365 passaram, 0 falharam.
- **Feito (tela):** botão "Teor" em Lotes (registrar, substituir com motivo, histórico). Front: 594 testes passaram.
- **Onde ver:** `banco/modelo-de-dados.md` (Migração 69) e `docs/roadmap/analise-lote.md` (D-LOT-11).
- **Em aberto:** a pesagem exigir o teor vigente; D-LOT-12 a 17.

## 2027-01-02 (109) · Claude · Análise do Lote (AR-LOT-03)

- **Pedido:** "analisa tudo sobre o lote" enquanto o responsável valida o Produto.
- **Feito:** `docs/roadmap/analise-lote.md`. "Lote" são cinco coisas no legado (material, lote padrão, lote de fabricação, registro do lote, lote na saída); só a primeira existe no iLabs e está bem coberta; faltam o **teor e o laudo do fornecedor por lote** e fabricante/fornecedor no lote; as outras quatro são da Produção e da Rastreabilidade. Oito decisões (D-LOT-10 a 17). Nenhum código mudou.

## 2027-01-02 (108) · Claude · Aba do tipo sempre visível

- **Pedido:** deixar tudo visível agora; tipo, permissão e afins se decidem depois.
- **Feito (só tela):** a aba "Dados do tipo" aparece sempre, depois de Armazenagem; sem tipo escolhido explica que é preciso escolher o tipo na Geral; escolhido o tipo, o nome vira Medicamento, Insumo farmacêutico ou Embalagem, como antes. 590 testes, lint, formatação e build verdes.

## 2027-01-02 (107) · Claude · Ordem das abas do Produto

- **Pedido:** Geral, Controles, Fórmula, Estrutura, Armazenagem, Fornecedores; e dúvida se "Código externo" precisa de aba.
- **Feito (só tela):** nova ordem; a aba do tipo (Medicamento, Insumo, Embalagem) fica depois de Armazenagem, como antes; Códigos externos por último. No produto já gravado, "Estrutura e fórmula" ocupa o lugar 3. 590 testes, lint, formatação e build verdes.
- **Em aberto:** decisão sobre Códigos externos (manter a aba, ou um campo na Geral).

## 2027-01-02 (106) · Claude · Produto novo: abas Fórmula e Estrutura sobre uma lista só

- **Decisão do responsável:** "uma lista, duas abas" (D-FOR-01 da AR-PRD-02).
- **Feito (só tela, sem mudar o banco):** no produto novo, a aba **Fórmula** (busca do item, concentração e unidade, percentual, parte, "Incluir na fórmula", grade com a soma dos percentuais e aviso fora de 98 % a 102 %) e a aba **Estrutura** (quantidade, perda, base e rendimento). O mesmo insumo aparece nas duas, com campos diferentes; remover numa aba não apaga a outra. Salvar sem a quantidade dos itens da fórmula leva para a aba Estrutura com aviso; o banco continua conferindo tudo.
- **Falta:** no produto já gravado as duas ainda ficam juntas ("Estrutura e fórmula", tela de composições). 590 testes, lint, formatação e build verdes. Não visto no navegador.

## 2027-01-02 (105) · Claude · Análise da fórmula do produto (antes do lote)

- **Pedido:** antes do cadastro do Lote, analisar a parte da fórmula que faltou (tela "Fórmula Padrão" do legado) e separar Estrutura e Fórmula em abas.
- **Feito:** `docs/roadmap/analise-estrutura-e-formula-do-produto.md` (AR-PRD-02): fórmula (o que o produto é, por unidade) e estrutura (o que se gasta por lote) são coisas diferentes; o banco já guarda concentração, percentual e parte (migrações 64 e 67), falta a tela; cinco decisões D-FOR-01 a 05. Nenhum código mudou.

## 2027-01-01 (104) · Claude · Estrutura do produto novo: tela linear, com o botão no fim

- **Pedido:** item primeiro; sem títulos de seção; campos lineares; "Incluir item" no fim da linha, depois de todos os campos obrigatórios; grade já visível e vazia; a estrutura deve dizer a que produto se refere.
- **Feito:** linha 1 (Código do item, Descrição do item, Quantidade do item, Perda prevista), linha 2 (Quantidade-base, Rendimento mínimo e máximo e o botão Incluir item); a pesquisa aparece enquanto digita, "Usar" preenche código e descrição; grade sempre visível ("Nenhum item incluído ainda."); linha "Estrutura do produto: código · descrição" no alto; campos obrigatórios marcados; base e rendimentos permanecem preenchidos ao incluir o próximo item. O Salvar grava produto e estrutura juntos (nunca fica estrutura sem produto).
- **Corrigido de passagem:** as mensagens de validação dessa área não apareciam; agora aparecem em alerta na própria aba. 590 testes, lint, formatação e build verdes. Não visto no navegador.

## 2027-01-01 (103) · Claude · Estrutura do produto novo reorganizada

- **Pedido:** (1) buscar o item por código e descrição; (2) começar pela escolha do item, não pela quantidade-base; (3) no máximo 2 linhas de campos.
- **Feito:** aba "Estrutura e fórmula" do produto novo em dois passos: "1. Item que compõe o produto" (campos Código e Descrição com botão Pesquisar; a lista de resultados aparece e se atualiza enquanto digita, com "Usar"; linha seguinte com quantidade, perda e "Incluir item") e, depois da grade, "2. Dados do lote" (quantidade-base e rendimentos numa linha). Só tela; a busca é conveniência, o banco confere tudo. 590 testes, lint, formatação e build verdes.

## 2027-01-01 (102) · Claude · Estrutura sempre visível no produto novo

- **Pedido:** deixar a estrutura aparecendo no Produto novo independente do tipo.
- **Feito:** no produto novo os campos da estrutura (quantidade-base, rendimentos, item, quantidade, perda, grade) aparecem sempre; se o tipo escolhido não tem fórmula, a tela avisa e o banco recusa ao salvar. Em produto já gravado, a explicação por tipo continua. 590 testes, lint, formatação e build verdes.

## 2027-01-01 (101) · Claude · PRD-6: estrutura informada junto com o produto novo

- **Pedido:** na aba "Estrutura e fórmula" do produto novo, poder incluir um ou mais itens com quantidade e vê-los numa grade.
- **Feito:** migração 68 (`20270212090000_produto_com_estrutura.sql`, **aplicada em 01/01/2027 e conferida no banco real**): `salvar_material` aceita a estrutura na inclusão e grava a fórmula em rascunho na mesma transação; tela com os campos, "Incluir item" e grade. Detalhe em `banco/modelo-de-dados.md`.
- **Testes:** banco 3338 passaram, 0 falharam; front 590 testes, lint, formatação e build verdes.
- **Falta:** PR. A regra de quando a aba aparece (só acabado e semiacabado) fica para depois, por decisão do responsável.

## 2027-01-01 (100) · Claude · Aba "Estrutura e fórmula" sempre visível; teste instável corrigido

- **Problema:** o responsável abriu "Novo produto" e não viu a estrutura: a aba só aparecia depois de escolher o tipo (acabado ou intermediário).
- **Feito:** a aba agora aparece sempre no cadastro de Produto; dentro dela, a tela explica se falta escolher o tipo, se o tipo não tem estrutura (só acabado e granel/intermediário têm) ou se falta gravar o produto.
- **CI:** os testes de exportação falhavam de vez em quando porque um teste deixava `URL.revokeObjectURL` somente leitura; corrigido (`writable: true`). 589 testes passaram em 3 rodadas seguidas.

## 2027-01-01 (99) · Claude · PRD-5: perda no processo, excesso e correção por teor

- **Pedido:** "os dois itens" (marca "perde-se no processo" e excesso/correção por teor).
- **Feito:** migração 67 (`20270211090000_formula_perda_excesso_teor.sql`, **aplicada em 01/01/2027**) com os campos no item da fórmula, o parâmetro `composicao_permite_excesso` (padrão sim, com justificativa) e o cálculo da necessidade com excesso e teor; tela com os campos, coluna "Ajustes" e teor no cálculo. Detalhe em `banco/modelo-de-dados.md`.
- **Testes:** banco 3325 passaram, 0 falharam; front 589 testes, lint, formatação e build verdes.
- **Decisões a confirmar com a Qualidade:** padrão do excesso (permitido com justificativa); o teor é informado por quem calcula, pois o lote ainda não guarda teor.
- **Aplicada** no Supabase em 01/01/2027 e conferida no banco real. **Falta:** PR.

## 2027-01-01 (98) · Claude · Estudo do conhecimento fabril

- **Pedido:** estudar e reunir o maior conhecimento possível sobre fabricação de medicamentos; o responsável também lembrou que o produto semiacabado tem estrutura.
- **Feito:** `docs/roadmap/conhecimento-fabril-medicamentos.md`: o caminho do medicamento, o que a RDC 658/2022 pede da fórmula e do dossiê de lote (arts. 133 a 139), regras de produção (arts. 152 a 228), forma por forma farmacêutica, termos do setor e uma tabela do que muda no iLabs. Semiacabado já tem estrutura no sistema.
- **Achados:** falta marcar na fórmula a substância que se perde no processo (art. 134, III); não há correção por teor nem excesso; instruções de processo e registro do lote são da Produção.
- **Limite:** seções de forma farmacêutica e termos são conhecimento do setor, a confirmar com a Qualidade. Não li as normas de estéreis, validação de limpeza e mudanças pós-registro.

## 2027-01-01 (97) · Claude · Aba "Estrutura e fórmula" sempre visível no produto

- **Pedido:** o responsável, validando o Produto, não viu a estrutura (itens e quantidades para produzir, ex.: Paracetamol).
- **Causa:** a aba só aparecia com o produto já gravado e para quem tem a função "Composição do material: elaborar e consultar"; sem isso, sumia sem explicação.
- **Feito:** a aba aparece sempre que o tipo é produto acabado ou intermediário; produto novo mostra "grave o produto primeiro"; perfil sem acesso mostra qual função pedir. 588 testes do front, lint, formatação e build verdes. Só tela; o banco não mudou.
- **Onde ver:** Produto, abrir um produto acabado gravado, aba "Estrutura e fórmula".

## 2027-01-01 (96) · Claude · Produto completo, fatia PRD-4: duplicar e pendências

- **Pedido:** "Começar PRD-4" (AR-PRD-01).
- **Feito no banco:** migração `20270210090000_produto_duplicar_e_pendencias.sql` (**aplicada no Supabase em 01/01/2027, com autorização; conferida no banco real**): duplicar produto com rastro da origem (cópia nasce inativa, sem registro ANVISA, GTIN e fórmula); uma regra única do que falta para o material estar ativo, agora também exigida ao **ativar**; função de pendências. Testes de banco: 3305 passam, 0 falham (ajustados dois testes antigos: fixture de embalagem sem dados e texto da recusa da DCB).
- **Feito na tela:** menu e título passam a "Produto"; no cadastro aparecem a origem, o que falta para ativar, os avisos e o botão "Duplicar produto". 588 testes do front, lint, formatação e build verdes.
- **Efeito a saber:** um material inativo incompleto não pode mais ser reativado até ser completado.
- **Onde ver:** `banco/modelo-de-dados.md` (Migração 66).
- **Não fiz:** não vi a tela no navegador; a fórmula e os códigos externos não são copiados.
- **Próximo:** ver o cadastro de Produto no navegador; depois os itens do Principal e do Estoque em aberto.

## 2027-01-01 (95) · Claude · Produto completo, fatia PRD-3: dados do Item

- **Pedido:** "Começar PRD-3" (AR-PRD-01): trazer para o único cadastro de Produto os dados do Item do legado.
- **Feito no banco:** migração `20270209090000_produto_item_dados.sql` (**aplicada no Supabase em 01/01/2027, com autorização; conferida no banco real: 12 colunas, 2 tabelas, 15 listas**): GTIN para todos os tipos, custo inicial, peso, medidas, empilhamento, dias de reposição, pesagem na entrada, grau de pureza, tipo de substância (Portaria 344, lista nova) e comercializado; almoxarifados permitidos e códigos externos em tabelas próprias; regras: teor exige grau de pureza, substância controlada exige tipo, padrão entre os permitidos. Testes de banco: 3280 passam, 0 falham (ajustados os que tratavam o GTIN no medicamento).
- **Feito na tela:** novos campos nas abas Geral, Controles e Armazenagem, escolha múltipla dos almoxarifados permitidos e aba "Códigos externos". 586 testes do front, lint, formatação e build verdes.
- **Onde ver:** `banco/modelo-de-dados.md` (Migração 65).
- **Não fiz:** não vi a tela no navegador; o Estoque ainda não confere almoxarifados permitidos nem o "cabe no endereço".
- **Próximo:** PRD-4 (duplicar produto, rótulo "Produto" no menu, pendências).

## 2027-01-01 (94) · Claude · Migração 64 aplicada no Supabase

- **Feito:** autorizada pelo responsável, a migração `20270208090000_formula_com_concentracao.sql` foi aplicada e conferida: 4 colunas novas nos itens da fórmula, a justificativa da soma, as 3 funções novas e o envio para aprovação já com a conferência dos percentuais. Cabeçalho e `banco/modelo-de-dados.md` marcados como aplicada.
- **Próximo:** PRD-3 (Item: dados físicos, armazenagem, almoxarifados permitidos, grau de pureza, pesagem na entrada, tipo de substância, códigos externos, GTIN).

## 2027-01-01 (93) · Claude · Produto completo, fatia PRD-2: fórmula com concentração e aba dentro do Produto

- **Pedido:** "Começar PRD-2" (AR-PRD-01): a estrutura e a fórmula passam a ser uma aba do único cadastro de Produto, com concentração, percentual e parte.
- **Feito no banco:** migração `20270208090000_formula_com_concentracao.sql` (**NÃO aplicada**): concentração (valor e unidade, só insumo ativo), percentual e parte (núcleo ou revestimento) em cada item; no envio para aprovação a soma dos percentuais precisa ficar entre 98 e 102, ou ter justificativa (o legado só avisava). Testes de banco: 3244 passam, 0 falham.
- **Feito na tela:** aba "Estrutura e fórmula" no Produto (produto acabado ou intermediário já gravado, para quem pode consultar composições); formulário da fórmula com os campos novos, soma dos percentuais e campo de justificativa. 585 testes do front, lint, formatação e build verdes.
- **Onde ver:** `banco/modelo-de-dados.md` (Migração 64).
- **Não fiz:** não vi a tela no navegador (e2e só no CI); a exportação da lista de composições não traz os campos novos.
- **Próximo:** aplicar a migração 64 (aguarda "Autorizo aplicar"); depois PRD-3 (Item).

## 2027-01-01 (92) · Claude · Migração 63 aplicada no Supabase

- **Feito:** o responsável autorizou; a migração `20270207090000_produto_medicamento_completo.sql` foi aplicada e conferida no banco: 14 listas, 81 valores novos da carga inicial, colunas novas no medicamento e na embalagem, colunas antigas removidas. Cabeçalho e `banco/modelo-de-dados.md` marcados como aplicada.
- **Próximo:** PRD-2 (aba Estrutura e fórmula dentro do Produto).

## 2027-01-01 (91) · Claude · Produto completo, fatia PRD-1 (medicamento): migração 63 e formulário

- **Pedido:** o responsável confirmou as decisões D-PRD-01 a 11 ("Confirmar e começar"); esta é a fatia PRD-1 da análise AR-PRD-01.
- **Feito no banco:** migração `20270207090000_produto_medicamento_completo.sql` (**NÃO aplicada**): 8 listas de apoio novas com carga sugerida; medicamento com data do registro, validade em dias/meses/anos, faixa etária, classe/forma/via/restrição/acondicionamento/embalagem de apresentação por lista, destinação e conservação múltiplas e textos do IUM; embalagem por lista; registro com 13 dígitos; produto acabado ativo só grava completo. Tabelas de medicamento e embalagem estavam vazias no banco aplicado (conferido), sem perda de dados. Testes: 3222 passam, 0 falham (novo `testes_produto_medicamento.mjs`; ajustados os testes antigos que criavam produto com poucos dados).
- **Feito na tela:** aba "Medicamento" do Produto com listas, caixas de marcação (destinação e conservação), validade com número e unidade, faixa etária, data do registro e os três textos do IUM. Tipos do banco regerados. 582 testes do front, lint, formatação e build verdes.
- **Onde ver:** `banco/modelo-de-dados.md` (Migração 63); `docs/roadmap/analise-produto-item-legado.md`.
- **Não fiz:** não vi a tela no navegador (e2e só no CI). A carga das listas é sugestão, a conferir com a Qualidade.
- **Próximo:** aplicar a migração 63 (aguarda "Autorizo aplicar"); depois PRD-2 (Estrutura e fórmula dentro do Produto).

## 2027-01-01 (90) · Claude · Análise do cadastro de Produto e de Item do legado (AR-PRD-01)

- **Pedido do responsável:** o cadastro que temos está "muito aquém do planejado"; analisar o cadastro de Produto (Produção) e o de Item (Estoque) do legado. **Diretrizes dadas no mesmo pedido:** um único cadastro, o de **Produto**; e nele ficam a estrutura do produto, as fórmulas e o que mais o produto precisar.
- **Feito:** `docs/roadmap/analise-produto-item-legado.md`, com 74 pontos conferidos nas telas (`produto_ed`, `item_ed`) e nas tabelas do legado, contra o nosso banco e a tela do Material: **29 já temos, 17 em parte, 24 faltam, 4 somem ou viram consulta**. Conclusão: a arquitetura (um cadastro com extensões) está certa, mas o medicamento foi desenhado curto (texto livre onde o legado tem lista, sem data do registro, faixa etária, validade em dias e anos, embalagem do produto acabado), a fórmula não guarda concentração, e o Item perdeu dados físicos e de armazenagem. Propõe 11 decisões (D-PRD-01 a 11) e 4 fatias (PRD-1 a 4).
- **Não fiz:** nenhuma mudança de banco ou de tela. Não conferi dados cadastrados, a ficha técnica, o significado de SJB e das referências, nem a lista de tipos de item do legado.
- **Próximo:** o responsável confirma as decisões (ou corrige) e autoriza a fatia PRD-1.

## 2027-01-01 (89) · Claude · Telas da Estabilidade (protocolos e estudos)

- **Feito:** duas telas no menu Qualidade, ligadas às funções já aplicadas (migração 62): **Protocolos de estabilidade** (criar/editar rascunho, enviar, aprovar com assinatura, devolver, descartar, nova versão, histórico) e **Estudos de estabilidade** (abrir estudo de lote liberado, ficha com os tempos, gerar coleta, digitar resultados, concluir tempo com assinatura, liberar estudo retido, interromper, concluir, exportar lista). O front só coleta e mostra: toda regra (ordem dos tempos, janela, fora da especificação, segregação, assinatura) é do banco.
- **Conferido:** 581 testes (14 novos), lint, formatação, tipos e build. Não visto no navegador; o teste de tela (e2e) fica com o CI.
- **Onde ver:** `app/src/app/qualidade/estabilidade-protocolos.ts` e `estabilidade-estudos.ts`; rotas em `app/src/app/app.rotas-internas.ts`.
- **Falta:** aviso de cobertura anual (D-ETB-07) e o Monitoramento de água e ambiente (fatia E2).

## 2027-01-01 (88) · Claude · Migração 62 (Estabilidade) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Conferido no banco real: 5 tabelas com RLS, 20 funções, 2 funções de acesso, 2 parâmetros e 2 tipos de aviso. Cabeçalho da migração e `banco/modelo-de-dados.md` atualizados (a entrada 87 dizia 18 funções; são 20).
- **Falta:** a tela da Estabilidade (protocolos, estudos, ficha) e o aviso de cobertura anual. Depois, o Monitoramento de água e ambiente (fatia E2).

## 2027-01-01 (87) · Claude · Estabilidade construída no banco (migração 62, não aplicada)

- **Pedido:** "Aprovo todas" (D-ETB-01 a 08).
- **Feito:** migração 62 (`20270206090000_estabilidade.sql`): 5 tabelas, 18 funções, 2 funções de acesso, 2 parâmetros e 2 avisos. Teste novo `testes_estabilidade.mjs` (83 verificações). Banco: **3183 passaram, 0 falharam**. `tipos-do-banco.ts` regerado.
- **Mudanças em relação à análise (registradas no AR-ETB-01 v0.2):** a coleta de cada tempo **não usa a análise do CQ** (ela mexeria na situação do lote, que já está aprovado), então são **5 tabelas**, não 4; tempo fora da especificação nunca vira conforme, e o estudo só conclui como reprovado; avisos são 2; **não alterei a função de laudo**.
- **Testes antigos ajustados:** contagens do catálogo de parâmetros (42 para 44) e um teste de ano que dependia do fuso (o ano mudou em 01/01/2027 e o banco usa o horário de São Paulo).
- **Falta:** a tela (protocolos, estudos, ficha) e o aviso de cobertura anual. Migração 62 aguarda "Autorizo aplicar".

## 2026-12-31 (86) · Claude · Análise AR-ETB-01 (Estabilidade, CQ fatia E1, rascunho)

- **Pedido:** "Aprovo todas" (D-CQ-09 a 13).
- **Feito:** `docs/roadmap/requisitos-estabilidade.md`: 19 RF, 11 RN, 4 tabelas novas (protocolo, estudo, tempos, histórico), 2 funções de acesso, decisões D-ETB-01 a 08. Correção do quadro: a estabilidade tem 4 tabelas novas (não 3); CQ fica com 6 novas e cerca de 18 no total.
- **Ponto de atenção:** o laudo reprovado deve reter o estudo, o que pede uma pequena alteração na função de emitir laudo (migração nova).
- **Aguarda:** aprovação de D-ETB-01 a 08 antes de construir.

## 2026-12-31 (85) · Claude · Controle da Qualidade: quadro de decisão AR-CQ-00 (rascunho)

- **Pedido:** "já mesclei. podemos continuar" (PR #146 mesclado). Início do CQ.
- **Feito:** `docs/roadmap/quadro-cq.md`: 36 tabelas do legado contra o que o iLabs já tem. Conclusão: 22 já construídas, 5 viram lista, **5 tabelas novas** em duas fatias (Estabilidade; Monitoramento de água e ambiente), 1 a confirmar. De 36 para cerca de 17. Decisões D-CQ-09 a 13 aguardam o responsável.
- **Limite:** contei por nome de arquivo; não li o código das tabelas "a confirmar".

## 2026-12-31 (84) · Claude · Migração 61 aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Conferido no banco real: função `avisos_remessa_parada` e tipo de aviso `remessa_parada` existem (1 cada). Cabeçalho da migração, `banco/modelo-de-dados.md` e requisitos da remessa atualizados.
- **Estoque fechado** no que depende só dele; a calibração da balança espera o módulo Produção. Próximo: Controle da Qualidade.

## 2026-12-31 (83) · Claude · Estoque: aviso de remessa parada (migração 61, não aplicada) e calibração da balança

- **Pedido:** "Pode seguir".
- **Feito:** aviso `remessa_parada` na Central (migração 61), com o mesmo prazo da entrada e do recebimento parados (parâmetro `horas_aviso_recebimento_parado`, 24 h): atenção acima do prazo, crítico acima do dobro. Banco: **3098 passaram, 0 falharam** (4 testes novos: recente não avisa, 60 h avisa crítico, sem a função não vê, outra empresa não vê).
- **Calibração da balança: não construída, de propósito.** A calibração é cadastro do módulo Produção (ficha 14a), não do Estoque. A pesagem já guarda a balança usada e tem o gancho `balanca_calibrada` e o parâmetro `pesagem_exige_calibracao_valida` (desligado) esperando por ela. Fica para quando o módulo Produção for analisado.
- **Com isto o Estoque está fechado** no que depende só dele. Falta aplicar a migração 61 (aguarda "Autorizo aplicar").

## 2026-12-31 (82) · Claude · Estoque: botão de exportar em Remessa, Pesagem e Inventário

- **Pedido:** "vamos seguir" (pendências do Estoque).
- **Feito (só front; as funções de exportação já existiam no banco):** "Exportar lista" na Central de Remessas e na Central de Pesagem, e "Exportar inventário" na ficha do Inventário. Só aparece a quem tem a permissão de imprimir da tela, e a exportação é registrada na auditoria pelo banco.
- **Testes:** front 567 passaram; lint, formato e build sem erro. Nada visto no navegador.
- **Falta no Estoque:** calibração da balança; aviso da Central para remessa aberta parada.

## 2026-12-31 (81) · Claude · Migração 60 aplicada no Supabase

- **Autorizado:** "Autorizo aplicar".
- **Conferido no banco real:** `aceites_termos` com RLS; função `criar_minha_empresa` única, com 21 parâmetros; 3 colunas novas em `empresas`; índice único da raiz do CNPJ; parâmetro `termos_versao` = 1.
- **Atenção:** o assistente do site só usa a nova assinatura depois que o PR com o front for mesclado; até lá o site publicado chama a assinatura antiga, que deixou de existir. Quem tentar criar empresa no site atual verá erro até a publicação.
- **Registros:** cabeçalho da migração e `banco/modelo-de-dados.md` marcados como aplicados.

## 2026-12-31 (80) · Claude · AR-EMP-01, fatia 1: regras da criação da empresa (migração 60, não aplicada)

- **Pedido:** "Começar AR-EMP-01".
- **Feito no banco (migração 60, `20270204090000_criar_empresa_regras.sql`):** CNPJ da matriz (/0001) e raiz única, com mensagem que não revela de quem é; CNPJ nasce **não verificado** (D-EMP-01); **tipo do estabelecimento** (D-EMP-03); cargo, telefone e cidade conferidos pelo banco; formato do telefone e e-mail da empresa; **aceite dos termos, da LGPD e da declaração de poderes gravado e imutável** (tabela `aceites_termos`, versão vigente em parâmetro); a **matriz** é criada como primeira unidade própria no cadastro de pessoas jurídicas. Testes: banco **3094 passaram, 0 falharam**.
- **Feito no front:** o assistente ganhou o campo "Tipo do estabelecimento", a versão dos termos e três caixas de aceite na revisão; a revisão mostra o rótulo da lista. O teste de ponta a ponta do assistente foi atualizado.
- **Não verificado:** o teste de ponta a ponta não roda neste ambiente (navegador de versão diferente); quem confere é a verificação do GitHub. Nada visto no navegador contra o banco real.
- **Tabelas e telas:** nenhuma tela nova; uma tabela nova (`aceites_termos`); a matriz reaproveita o cadastro de pessoas jurídicas.
- **Falta no AR-EMP-01:** limite por endereço de rede (RN-EMP-014, borda), reenvio da confirmação do e-mail (RF-EMP-005), lista de primeiros passos (RF-EMP-019), verificação do CNPJ e ativação (AR-EMP-04), outras filiais (AR-EMP-03).

## 2026-12-31 (79) · Claude · Migração 59 aplicada no Supabase

- **Autorizado:** "Autorizo aplicar".
- **Conferido no banco real:** a função `painel_avaliacoes()` agora só considera aceites com assinatura de aprovador, continua sem privilégio elevado (`security invoker`) e vale só para a empresa de quem consulta. Há 0 aceites cadastrados, então nenhum número de painel mudou.
- **Registros:** cabeçalho da migração e `banco/modelo-de-dados.md` marcados como aplicados.

## 2026-12-31 (78) · Claude · Diretrizes e ordem dos módulos; migração 59 (painel só com aceite assinado) construída

- **Decisão do responsável (31/12/2026):** fechar o Principal; depois o Estoque; depois o Controle da Qualidade (a GQ fica para depois do CQ). O iLabs é o legado com as nossas melhorias, **enxuto** (o legado tem cerca de 500 tabelas: não repetir), moderno, fácil de usar e **dentro da ANVISA e das BPF**. Registrado em `docs/roadmap/diretrizes-e-ordem-dos-modulos.md` e no `CLAUDE.md`. Cada análise nova passa a dizer quantas tabelas e telas do legado ela substitui.
- **D-EMP-01 a 03** (CNPJ não verificado até prova de posse; CNPJ da matriz termina em /0001; tipo da filial e AFE em ao menos uma fabril): tratadas como **aprovadas**, pelo "vamos fechar o Principal" em resposta à recomendação. Marcadas no AR-EMP-01. Falta construir (a tela do cadastro da empresa e a regra no banco): próxima fatia do Principal.
- **Feito:** migração 59 (`20270203090000_painel_so_com_assinatura.sql`), que faz o painel de avaliações contar só o aceite de versão com assinatura de aprovador. Era a "migração 26" reservada no documento dos formulários (o número 26 já estava usado). **NÃO aplicada.** Testes novos em `testes_painel_assinado.mjs`; o teste da migração 25 passou a assinar os aceites. Banco: **3076 passaram, 0 falharam.**
- **Falta no Principal:** construir o AR-EMP-01 (tipo e verificação do CNPJ na criação da empresa, vínculo com a matriz, termos); cinco parâmetros obrigatórios sem padrão ficam "não definidos" até a implantação.

## 2026-12-31 (77) · Claude · Pendências do Principal: filtro de vínculo, grupos adicionais e formulários A e D

- **Feito (tudo só no front; nenhuma migração nova):**
  1. **Lista de pessoas jurídicas:** novo filtro "Vínculo" (só filiais / só matrizes), igual ao da exportação (RF-PJF-008). A conta é feita pela coluna `matriz_id` na consulta; o banco continua dono dos dados.
  2. **Grupos adicionais da pessoa:** dentro do cadastro do Profissional, seção "Trabalho", lista com adicionar e retirar (motivo obrigatório; chama `adicionar_grupo_profissional` e `retirar_grupo_profissional` da migração 58).
  3. **Formulário D, "Avaliação periódica do sistema"** (menu Avaliação do sistema): período, adequação, incidentes (resolvidos não passam do total, conferido no banco), satisfação, recomendação, revalidar. Depois de registrada, não se altera.
  4. **Formulário A, "Avaliação do fornecedor"** (mesmo menu): abre uma avaliação, responde as 12 perguntas (resposta, prova e avaliação da Qualidade), salva e conclui; o banco recusa concluir com pergunta sem avaliação e não deixa mudar depois de concluída. A tela ganhou duas funções genéricas de gravação (`atualizar` e `gravarPorChave`).
- **Conferido:** os locais físicos no banco real foram revalidados depois da migração 47: não há nenhum local cadastrado (0), então nenhum está com unidade fora do papel.
- **Testes:** front 564 (69 arquivos), lint, formatação, tipos e build sem erro.
- **Atenção:** nada disso foi visto no navegador contra o banco real. No formulário D, o número de incidentes é digitado (o documento diz que o sistema preencheria; falta a fonte dos incidentes). As decisões D-EMP-01 a 03 e a migração 26 (assinatura no painel do aceite) continuam aguardando você.

## 2026-12-31 (76) · Claude · Migração 58 (grupos enxergam os almoxarifados) aplicada

- **Autorizado:** "Autorizo aplicar".
- **Feito:** migração aplicada no Supabase. Conferido: 2 tabelas com RLS, 6 funções novas, `almoxarifado_visivel`, 3 consultas do estoque e 2 funções de exigência de acesso já usando o grupo.
- **Registros:** cabeçalho da migração e `banco/modelo-de-dados.md` marcados como aplicados.

## 2026-12-31 (75) · Claude · Migração 58 construída (grupos enxergam os almoxarifados, não aplicada)

- **Autorizado:** "aprovo" (D-ALM-01 a 06 da AR-ALM-02).
- **Feito:** migração `20270202090000_grupos_do_almoxarifado.sql` (2 tabelas, 6 funções novas, 5 substituídas), `banco/testes/testes_grupos_almoxarifado.mjs` (suíte **3069 passaram, 0 falharam**), tela única **Almoxarifados** com três abas (dados, locais de armazenagem, grupos que enxergam) em `app/src/app/cadastros/almoxarifados-abas.ts` e `almoxarifado-grupos.ts`; "Endereços do estoque" saiu do menu (o endereço antigo abre a aba de locais). Front: 548 testes, lint, tipos e build sem erro. Não visto no navegador.
- **Mudança em relação à proposta:** nenhum perfil escapa do grupo no estoque (RN-ALM-03), porque todo perfil nasce com abrangência "todos". Ver seção 7 da AR-ALM-02.
- **Pendência:** a tela para adicionar **grupos adicionais** a uma pessoa ainda não existe (só o banco).
- **Não aplicada no Supabase:** falta o "Autorizo aplicar".

## 2026-12-31 (74) · Claude · Análise AR-ALM-02 (almoxarifado, locais e grupos numa tela)

- **Responsável:** manter os menus do Estoque; juntar Almoxarifado, Grupo usuário - Almoxarifado e Local de armazenagem numa tela; "vamos manter o grupo de usuários enxergando os almoxarifados".
- **Feito:** `docs/roadmap/requisitos-almoxarifado-unico.md` (rascunho v0.1, decisões D-ALM-01 a 06 a aprovar). Nada de banco nem de tela mudou.
- **Proposta:** uma tela com três abas (dados, locais, grupos que enxergam); o grupo passa a decidir o acesso, no lugar do setor, conferido no banco; almoxarifado sem grupo fica visível a todos; migração 58.

## 2026-12-31 (73) · Claude · Menu do Principal redistribuído por grupo

- **Responsável:** PR #140 mesclado; "o que for do Principal, já fazer as devidas alterações"; Estrutura Física nem toda é do Principal (parte é do Estoque); "só quero um cadastro de Produto".
- **Feito (só menu, sem mudar banco nem permissões):** **Estrutura Física** = ambientes, pontos de água, locais físicos, equipamentos, instrumentos, utensílios, utilidades, bens nos ambientes, categorias de bens, manutenções por categoria. **Cadastros Corporativos** = pessoas jurídicas, plano de contas, unidades de medida, listas. **Cadastros Farmacêuticos** = Material (o cadastro único de produto). **Estoque** = almoxarifados e endereços do estoque (saíram do Principal).
- **Fica em Tabelas Compartilhadas, a decidir:** composição do produto, classificação do material, condições de armazenagem, conversão de unidades (ver pergunta ao responsável).
- 542 testes, lint, tipos e build sem erro. Não visto no navegador.

## 2026-12-31 (72) · Claude · Migração 57 (Laudo do CQ) aplicada

- **Autorizado:** "Autorizo aplicar".
- **Feito:** migração aplicada no Supabase. Conferido: 2 tabelas com RLS, 9 funções, 2 funções de acesso, 42 parâmetros, tipo de aviso `laudo_a_vencer`, coluna `analises.pedido_id`.
- **Registros:** cabeçalho da migração e `banco/modelo-de-dados.md` marcados como aplicados.

## 2026-12-31 (71) · Claude · Laudo do CQ construído (migração 57, não aplicada)

- **Autorizado:** "Aprovo todas" (D-LAU-01 a 10).
- **Feito:** migração `20270201090000_laudo.sql` (2 tabelas, 9 funções novas e 3 substituídas, 2 funções de acesso, 2 parâmetros, 1 aviso), `banco/testes/testes_laudo.mjs` (suíte **3025 passaram, 0 falharam**), telas **Laudos** e **Etiquetas de aprovado e reprovado** (`app/src/app/qualidade/laudos.ts` e `etiquetas.ts`), seção da migração 57 em `banco/modelo-de-dados.md`, AR-LAU-01 v0.2 com "Ajustes feitos ao construir".
- **Front:** tipos, lint, formatação, 542 testes e build sem erro. Telas não vistas no navegador.
- **Não aplicada no Supabase:** falta o "Autorizo aplicar".

## 2026-12-31 (70) · Claude · Laudo do CQ: análise AR-LAU-01 escrita, aguarda decisões

- **Pedido:** "Pode seguir" (fatia 4 da Onda 2b).
- **Feito:** `docs/roadmap/requisitos-laudo.md` (AR-LAU-01 v0.1), com decisões D-LAU-01 a 10 propostas e registrada no estudo (`rlau`). Nenhuma migração ainda.
- **Próximo:** com a aprovação das decisões, construir a migração 57 (laudo, reabrir, etiqueta, ligação com a reanálise), testes e tela.

## 2026-12-31 (69) · Claude · Migração 56 (Análise do CQ) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada em 31/12/2026 e conferida: 3 tabelas com RLS, 13 funções públicas, 3 funções de acesso, catálogo com 40 parâmetros, 2 tipos de aviso.
- **Registros:** cabeçalho da migração e `banco/modelo-de-dados.md` marcados como aplicada.
- **Próximo:** fatia 4 do CQ (laudo, etiqueta e reanálise).

## 2026-12-31 (68) · Claude · Análise do CQ construída (migração 56, não aplicada)

- **Autorizado:** "Pode seguir" (fatia 3 da Onda 2b, com D-ANA-01 a 10 aprovadas).
- **Feito:** migração `20270125090000_analise.sql` (3 tabelas, 13 funções, 3 funções de acesso, 4 parâmetros, 2 avisos), `banco/testes/testes_analise.mjs` (suíte **2947 passaram, 0 falharam**), tela **Análises** (`app/src/app/qualidade/analises.ts`, menu Qualidade), seção da migração 56 em `banco/modelo-de-dados.md`, AR-ANA-01 com "Ajustes feitos ao construir" (parâmetros são 4, não 3).
- **Front:** tipos, lint, formatação, 533 testes e build sem erro. Tela não vista no navegador.
- **Não aplicada no Supabase:** falta o "Autorizo aplicar".
- **Próximo:** fatia 4 (laudo, etiqueta e reanálise).

## 2026-12-31 (67) · Claude · Menu por módulo

- **Pedido do responsável:** "Montar menu por módulo."
- **Feito:** serviço `ModuloAtualService` (lembra o módulo em que a pessoa está; abrir qualquer tela de um módulo já a coloca nele, inclusive por link direto). O menu lateral filtra os grupos pelo módulo (`MODULO_DO_GRUPO` em `compartilhado/modulos.ts`). Os cartões **Estoque** e **Controle da Qualidade** deixaram de dizer "Em breve" e levam à primeira tela do módulo.
- **Mapa:** Principal = Governança de Acesso e Organizacional, Estrutura Física, Cadastros Corporativos e Farmacêuticos. Estoque = Estoque. Controle da Qualidade = Qualidade. **Em todos:** Início, Tabelas Compartilhadas, Central de Notificações, Configuração, Avaliação do sistema.
- 523 testes, lint, formatação e build sem erro. Não visto no navegador.

## 2026-12-31 (66) · Claude · Telas cheias no lugar das janelas flutuantes

- **Pedido do responsável:** "Não quero esses modais no projeto, chama a tela toda."
- **Feito:** o componente `il-janela` (usado por 27 telas) passou a abrir em **tela cheia** na área de conteúdo, com botão "Voltar"; o menu e a barra do alto continuam visíveis. Só o aviso de inatividade da sessão segue como caixa, por ser um alerta de segurança. 520 testes, lint e tipos sem erro. Não visto no navegador.
- **Pergunta aberta:** o menu do Estoque ainda é um grupo do menu único; o cartão "Estoque" da página inicial diz "Em breve". Ver resposta ao responsável (menu por módulo).

## 2026-12-31 (65) · Claude · Migração 55 aplicada no Supabase

- **Autorizado pelo responsável** ("Autorizo aplicar"). Aplicada no projeto LabPharma e conferida: 3 tabelas com RLS, 13 funções públicas, 2 funções de acesso, parâmetro `composicao_exige_mudanca` (catálogo em 36), 1 tipo de aviso e o gatilho `materiais_protege_composicao`.
- Cabeçalho da migração e seção em `banco/modelo-de-dados.md` marcados como aplicados.
- **Próximo:** fatia 3 do CQ (Análise, migração 56), com AR-ANA-01 v0.2.

## 2026-12-31 (64) · Claude · Composição do material construída (migração 55, não aplicada)

- **Autorizado:** "1. OK" (D-COM-01 a 10) e "3. ok" (D-ANA-01 a 10). Ajuste do responsável: **não existe cadastro de item, só o produto**; os itens da composição são produtos do cadastro único.
- **Feito:** migração `20270124090000_composicao_do_material.sql` (3 tabelas, 13 funções, 2 funções de acesso, 1 parâmetro, 1 aviso), `banco/testes/testes_composicao.mjs` (suíte 2855 passaram, 0 falharam), tela **Composição do produto** (`app/src/app/cadastros/composicoes.ts`, rota `cadastros/composicoes`), seção da migração 55 em `banco/modelo-de-dados.md`, AR-MAT-02 v0.2 com "Ajustes feitos ao construir".
- **Verificações do front:** tipos, lint, formatação, 520 testes e build sem erro. A tela não foi vista no navegador.
- **Desvio registrado:** a composição ficou em tela própria (não como aba dentro do formulário do Material). Ver seção 12 do AR-MAT-02.
- **AR-ANA-01 v0.2:** decisões aprovadas; corrigido que os padrões de referência já existem (migração 40), então a análise prevê 3 tabelas novas.
- **Não aplicada no Supabase:** falta o "Autorizo aplicar".

## 2026-12-31 (63) · Claude · Análise AR-MAT-02 (composição dentro do Material, rascunho)

- **Autorizado:** "Sim, composição primeiro". Nada de banco nem de tela mudou.
- **Feito:** `docs/roadmap/requisitos-composicao-do-material.md` v0.1: composição como aba do Material (acabado e intermediário), versão aprovada por assinatura, quantidade-base, perda por item, rendimento esperado, níveis sem ciclo, necessidade para uma quantidade e "onde é usado". 20 requisitos, 14 regras, 3 tabelas previstas, decisões D-COM-01 a 10. Página `rcom` no estudo.
- **Fora, de propósito:** lote padrão, ordem e registro de lote (Produção), baixa de estoque, custo.
- **Próximo:** aprovação das decisões D-COM-01 a 10; depois migração 55, testes e aba Composição. A Análise do CQ (AR-ANA-01) segue aguardando as suas decisões.

## 2026-12-31 (62) · Claude · Decisão: composição dentro do cadastro de Material

- **Responsável:** "vamos ter apenas um cadastro de produto, com o tipo e, nele, a estrutura/composição quando for acabado ou semiacabado"; e voltou a perguntar se o Principal está fechado.
- **Registrado em** `docs/decisoes.md`. Nada de banco nem de tela mudou. Falta a análise AR-MAT-02 (composição versionada e aprovada).
- **Principal:** P1 a P6 construídos e aplicados; restam pendências listadas na resposta do turno.

## 2026-12-31 (61) · Claude · Análise AR-ANA-01 (Análise do CQ, Onda 2b fatia 3, rascunho)

- **Autorizado:** "Pode seguir" (CQ). Nada de banco nem de tela mudou.
- **Feito:** `docs/roadmap/requisitos-analise.md` v0.1: programar a análise de amostra verificada, digitar ensaios (equipamento, padrão, cálculo), classificação dentro/fora do limite pelo banco, concluir com assinatura, padrões de referência. 25 requisitos, 18 regras, 4 tabelas previstas, decisões D-ANA-01 a 10 com padrão proposto. Página do estudo `rana` incluída em `app/scripts/estudo-paginas.mjs`.
- **Fora, de propósito:** laudo e etiqueta (fatia 4), reanálise (junto com o laudo), investigação formal (GQ), água e ambiente.
- **Próximo:** aprovação das decisões; depois migração 55, testes e tela Análises.

## 2026-12-31 (60) · Claude · E8 (kit) retirada do Estoque

- **Responsável:** "Tirar a E8". Coerente com a decisão de 19/11/2026 ("Kits não existe mais").
- **Registrado em:** `docs/decisoes.md` e `docs/roadmap/quadro-estoque.md` (o Estoque termina na E7). Nenhuma migração nem tela mudou.
- **Atenção:** o parâmetro `validade_kit_dias` continua no catálogo (obrigatório sem padrão); a Produção decide depois se o mantém.
- **Próximo:** escolher o módulo seguinte (proposta: CQ, que ainda não tem o laudo).

## 2026-12-31 (59) · Claude · Migração 54 (pesagem) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada depois de 2742 testes de banco sem falha.
- **Conferido no Supabase:** 2 tabelas com RLS, 11 funções públicas, 2 funções de acesso, 3 colunas novas, 35 parâmetros no catálogo e a trava de pesagem na entrega.
- **Registros:** cabeçalho da migração, `banco/modelo-de-dados.md` e requisito AR-EST-07.
- **Pendente:** testar as telas novas (Central de Pesagem, Pesagens do lote, campos no Material e na Categoria de bem); botão de exportar; calibração real.
- **Próximo:** E8 (kit), com análise antes.

## 2026-12-31 (58) · Claude · Pesagem (E7) construída, migração 54 aguarda autorização

- **Aprovado:** "Aprovo todas" (D-PES-01 a 10).
- **Banco:** `banco/migracoes/20270123090000_pesagem.sql` (2 tabelas, 3 colunas, 4 parâmetros, 2 funções de acesso, 11 funções, trava na entrega, gatilho que cancela a pesagem quando a separação é desfeita) e `banco/testes/testes_pesagem.mjs`. **2742 testes passam, 0 falham.**
- **Front:** Central de Pesagem e Pesagens do lote (`app/src/app/estoque/pesagem.ts`), campos no Material e na Categoria de bem. **508 testes**, lint, formatação, tipos e build em dia.
- **Registros:** `docs/roadmap/requisitos-pesagem.md` v0.2, `banco/modelo-de-dados.md` (Migração 54), página do portal `rpes`.
- **Pendente:** autorização para aplicar a migração 54; botão de exportar na tela; calibração real da balança.
- **Próximo:** E8 (kit), com análise antes.

## 2026-12-31 (57) · Claude · Análise da pesagem (E7), aguarda decisões

- **Feito:** `docs/roadmap/requisitos-pesagem.md` (AR-EST-07 v0.1): escopo, 10 requisitos, 11 regras, mensagens, estresse, casos CT-PES-001 a 040 e decisões D-PES-01 a 10 com padrão proposto.
- **Destaques:** 2 tabelas novas e 3 colunas; conferência por segunda pessoa com assinatura; diferença acima do limite não finaliza; entrega travada sem pesagem; corrige DV-EST-032, 067, 089 e 090 do legado.
- **Ponto de atenção:** a calibração da balança ainda não existe (Produção); fica um parâmetro desligado como gancho (D-PES-04).
- **Próximo:** responsável aprova as decisões; depois migração 54, testes, telas.

## 2026-12-31 (56) · Claude · Migração 53 (remessa) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada depois de 2678 testes de banco sem falha.
- **Conferido no Supabase:** 2 tabelas com RLS, 10 funções públicas, 3 funções de acesso, 31 parâmetros no catálogo, motivo `REMESSA`, reserva da remessa na conta do saldo livre.
- **Registros:** cabeçalho da migração e `banco/modelo-de-dados.md`.
- **Pendente:** botão de exportar na tela; testar as telas novas (Remessa de material, Destinos do lote).
- **Próximo:** E7 (pesagem), com análise antes.

## 2026-12-31 (55) · Claude · Construção da E6 (remessa), migração 53 pronta e NÃO aplicada

- **Autorizado:** "Aprovo todas" (D-REM-01 a 10). **Não aplicado no Supabase:** aguarda "Autorizo aplicar".
- **Feito:** migração `20270122090000_remessa_de_material.sql` (2 tabelas, 3 funções de acesso, 2 parâmetros, motivo `REMESSA`, reserva e assinatura, 10 funções); testes `banco/testes/testes_remessa.mjs` (m53); duas telas (Remessa de material, Destinos do lote) em `app/src/app/estoque/remessa.ts`; modelo de dados; requisito v0.2 com a seção "Ajustes feitos ao construir".
- **Testes:** banco 2678 passaram, 0 falharam (contagens de parâmetros 31 e motivos padrão 8 nos testes antigos); front 501 testes, lint, formatação, tipos e build em dia.
- **Atenção:** botão de exportar não está na tela (o banco já tem a função).
- **Onde ver:** menu Estoque > Remessa de material e Destinos do lote (depois de aplicada).
- **Próximo:** autorizar a migração 53; depois E7 (pesagem).

## 2026-12-31 (54) · Claude · Análise AR-EST-06 (remessa), Estoque fatia E6

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-remessa.md` (rascunho v0.1: 8 requisitos, 11 regras, 10 mensagens, decisões D-REM-01 a 10). Entrada `rrem` no portal de estudo.
- **Proposta em resumo:** uma só remessa (guia GMM e nota viram motivo e número do documento); reserva ao montar; lote vencido ou impedido nunca sai; FEFO com justificativa; quem montou não libera; liberação assinada com baixa numa transação; estorno por outra pessoa, assinado e com prazo; consulta "destinos do lote" para recolhimento; 2 tabelas novas.
- **Achados do legado corrigidos:** Finalizar com erro e sem rastro de quem liberou; saída sem destino no histórico; lote vencido possível; sem estorno.
- **Próximo:** o responsável responde D-REM-01 a 10; depois migração 53, testes e telas.

## 2026-12-31 (53) · Claude · Migração 52 (inventário) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada depois de 2628 testes de banco sem falha.
- **Conferido no Supabase:** 3 tabelas com RLS, 11 funções públicas, 6 internas, 4 funções de acesso, 2 travas (movimento e separação), motivo `AJ-INV`.
- **Registros:** cabeçalho da migração, `banco/modelo-de-dados.md` (Migração 52 aplicada).
- **Pendente:** botão de exportar e escolha de endereços na tela; testar as telas novas (Inventário, Contagem, Justificativa e apuração).
- **Próximo:** E6 (remessa), com análise antes.

## 2026-12-31 (52) · Claude · Construção da E5 (inventário), migração 52 pronta e NÃO aplicada

- **Autorizado:** "Aprovo todas" (D-INV-01 a 10). **Não aplicado no Supabase:** aguarda "Autorizo aplicar".
- **Feito:** migração `20270121090000_inventario.sql` (3 tabelas, 4 funções de acesso, trava de endereços, 11 funções, motivo `AJ-INV`); testes `banco/testes/testes_inventario.mjs` (m52); três telas (Inventário, Contagem do inventário, Justificativa e apuração) em `app/src/app/estoque/inventario.ts`; modelo de dados; requisito v0.2 com a seção "Ajustes feitos ao construir".
- **Testes:** banco 2628 passaram, 0 falharam (o teste dos motivos padrão agora espera sete); front 496 testes, lint, formatação, tipos e build em dia.
- **Atenção:** o botão de exportar e a escolha de endereços ao abrir ainda não estão na tela (o banco já aceita).
- **Onde ver:** menu Estoque > Inventário, Contagem do inventário, Justificativa e apuração (depois de aplicada).
- **Próximo:** autorizar a migração 52; depois E6 (remessa).

## 2026-12-31 (51) · Claude · Análise AR-EST-05 (inventário), Estoque fatia E5

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-inventario.md` (rascunho v0.1: 9 requisitos, 10 regras, 10 mensagens, decisões D-INV-01 a 10). Entrada `rinv` no portal de estudo.
- **Proposta em resumo:** abrir por almoxarifado, com fotografia do saldo e trava dos endereços; contagem cega, até três vezes, sempre por outra pessoa; justificativa da divergência; apuração por quem não contou nem justificou, num só movimento de ajuste assinado; divergência acima do limite da empresa exige segunda assinatura da Qualidade; reabrir e cancelar com motivo.
- **Achados do legado corrigidos:** reabrir e cancelar sem motivo; apuração fora do log; relatório que deixava de fora itens sem custo; sem segregação de quem conta e quem apura.
- **Efeito na meta:** 3 tabelas novas (o legado tinha 4 ou mais).
- **Próximo:** o responsável responde D-INV-01 a 10; depois migração 52, testes e telas.

## 2026-12-31 (50) · Claude · Migração 51 (reprovado, reanálise e revalidação) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada no projeto LabPharma depois dos testes de banco (2567 passaram, 0 falharam).
- **Conferido no Supabase:** tabela `pedidos_reanalise` com RLS, coluna `lotes.proxima_reanalise`, 5 funções públicas e 4 internas, 2 gatilhos, função de acesso ligada ao Administrador, 2 avisos na Central, catálogo com 29 parâmetros.
- **Próximo:** E5 (inventário), com análise e decisões antes.

## 2026-12-31 (49) · Claude · Reprovado, reanálise e revalidação construídas (migração 51, não aplicada), Estoque fatia E4

- **Autorizado:** "Aprovo todas" (D-REP-01 a 09). Nada aplicado no Supabase.
- **Feito:** migração `20270120090000_reprovado_reanalise_revalidacao.sql` (1 tabela, `pedidos_reanalise`; coluna `lotes.proxima_reanalise`; função de acesso `estoque.reanalise`; 2 parâmetros; 2 avisos na Central; destruição como novo tipo das devoluções). Reanálise vencida passa a impedir o uso do lote (corrige o legado). O CQ concluirá os pedidos pela função interna `concluir_pedido_reanalise`, já testada.
- **Descoberta:** o material já tinha o intervalo de reanálise (`prazo_reteste_dias`) e dois parâmetros de aviso já existiam; reaproveitados em vez de criar de novo.
- **Testes:** banco 2567 passaram, 0 falharam. Front: telas Agenda de reanálise, Revalidação de lote e Destruição de reprovado; 492 testes, lint, formato e build OK.
- **Próximo:** autorização para aplicar a migração 51; depois E5 (inventário), com análise antes.

## 2026-12-31 (48) · Claude · Análise AR-EST-04 (reprovado, reanálise e revalidação), Estoque fatia E4

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-reprovado-reanalise-revalidacao.md` (rascunho v0.1: 10 requisitos, 9 regras, 9 mensagens, decisões D-REP-01 a 09). Entrada `rrep` no portal de estudo.
- **Descoberta importante:** o laudo do CQ ainda não existe, então o Estoque só **pede** a reanálise e a revalidação; o CQ concluirá por funções internas que esta fatia deixa prontas e testadas. O lote reprovado só em refugo já é conferido (E1); a devolução ao fornecedor já existe (E3), então a destruição vira só um tipo novo das devoluções.
- **Achados do legado corrigidos:** regra que bloqueava a reanálise vencida estava desligada no banco (agora bloqueia sozinho, por parâmetro); reprovado ficava no refugo sem destino final; reanálise sem justificativa; cadastro de classificação de reanálise vira só um campo (dias) no material.
- **Efeito na meta:** 1 tabela nova (`pedidos_reanalise`).
- **Próximo:** o responsável responde D-REP-01 a 09; depois migração 51, testes e telas.

## 2026-12-31 (47) · Claude · Migração 50 (devolução da sobra e ao fornecedor) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada no projeto LabPharma depois dos testes de banco (2503 passaram, 0 falharam).
- **Conferido no Supabase:** 2 tabelas com RLS, 9 funções novas, 2 gatilhos de auditoria, 2 vínculos de função de acesso ao Administrador, catálogo com 27 parâmetros.
- **Próximo:** E4 (reprovado, reanálise e revalidação), com análise e decisões antes.

## 2026-12-31 (46) · Claude · Devolução da sobra e ao fornecedor construídas (migração 50, não aplicada), Estoque fatia E3

- **Autorizado:** "Aprovo todas" (D-DEV-01 a 08). Nada aplicado no Supabase.
- **Feito:** migração `20270119090000_devolucao_de_sobra_e_ao_fornecedor.sql` (2 tabelas: `devolucoes`, `devolucao_itens`; 2 funções de acesso; parâmetro `devolucao_sobra_direta`, desligado; funções de registrar, aprovar, recusar, cancelar, concluir, listar, ficha e exportar). Sobra: só de solicitação atendida, limitada ao entregue menos o já devolvido; por padrão vira entrada de devolução com análise (lote `…-DEVn`); com o parâmetro ligado volta ao mesmo lote em endereço comum. Fornecedor: nota obrigatória, aprovação por outra pessoa, assinatura e saída com motivo DEV-FORN.
- **Testes:** `testes_devolucao.mjs` (banco: 2503 passaram, 0 falharam). Front: telas Devolução da produção e Devolução ao fornecedor (um componente, duas rotas no grupo Estoque); 487 testes, lint, formato e build OK.
- **Próximo:** autorização para aplicar a migração 50; depois E4 (reprovado, reanálise e revalidação), com análise antes.

## 2026-12-31 (45) · Claude · Análise AR-EST-03 (devolução de sobra e ao fornecedor), Estoque fatia E3

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-devolucao-sobra-e-fornecedor.md` (rascunho v0.1: 7 requisitos, 8 regras, 9 mensagens, decisões D-DEV-01 a 08). Entrada `rdev` no portal de estudo.
- **Descoberta importante:** a Entrada de material (migração 38) já cobre devolução de material, entrada avulsa e produto acabado, e a E1 já cobre a saída avulsa. Por isso a E3 ficou menor: só a **sobra ligada à solicitação atendida** (com limite pelo entregue) e a **devolução ao fornecedor** (aprovada e assinada). 2 tabelas novas (`devolucoes`, `devolucao_itens`).
- **Achados do legado corrigidos:** devolução da produção sem vínculo nem limite, e sobra voltando direto ao saldo sem avaliação; devolução ao fornecedor sem aprovação.
- **Próximo:** o responsável responde D-DEV-01 a 08; depois migração 50, testes e telas.

## 2026-12-31 (44) · Claude · Migração 49 (solicitação, separação e atendimento) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada no projeto LabPharma depois dos testes de banco (2456 passaram, 0 falharam).
- **Conferido no Supabase:** 4 tabelas com RLS, 14 funções novas, 3 gatilhos de auditoria, 4 vínculos de função de acesso ao Administrador, catálogo com 26 parâmetros.
- **Próximo:** E3 (devolução e saída), com análise e decisões antes.

## 2026-12-31 (43) · Claude · Solicitação, separação e atendimento construídos (migração 49, não aplicada), Estoque fatia E2

- **Autorizado:** "Aprovo todas" (D-SOL-01 a 10). Nada aplicado no Supabase.
- **Feito:** migração `20270118090000_solicitacao_separacao_atendimento.sql` (4 tabelas: `solicitacoes_material`, `solicitacao_itens`, `separacoes`, `separacao_itens`; 4 funções de acesso; parâmetro novo `separacao_exige_conferencia`; 16 funções de pedir, aprovar, recusar, cancelar, separar, confirmar, entregar e consultar). A saída e a transferência da E1 passam a respeitar a reserva; `listar_saldos` ganha `reservado` e `livre`.
- **Desvios do rascunho:** a justificativa do lote que não vence primeiro usa o parâmetro que já existia (`fefo_exige_justificativa`); o parâmetro `reserva_desde_aprovacao` não é usado (a reserva nasce na separação, D-SOL-06); a trava de pesagem fica para a E7 (o material ainda não tem o campo "exige pesagem"); a linha do tempo sai das colunas da solicitação, sem tabela de histórico.
- **Testes:** `testes_solicitacao_separacao.mjs` (banco: 2456 passaram, 0 falharam). Front: telas Solicitação de material, Aprovação, Separação e Atendimento (um componente, quatro rotas no grupo Estoque) e Disponibilidade com reservado/livre (481 testes, lint, formato e build OK).
- **Próximo:** autorização para aplicar a migração 49; depois E3 (devolução e saída).

## 2026-12-31 (42) · Claude · Análise AR-EST-02 (solicitação, separação e atendimento), Estoque fatia E2

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-solicitacao-separacao-atendimento.md` (rascunho v0.1: 12 requisitos, 12 regras, 11 mensagens, decisões D-SOL-01 a 10, casos CT-SOL-001 a 040). Entrada `rsol` no portal de estudo.
- **Achados do legado corrigidos:** lista de lotes sem ordem de validade (agora sugere o que vence primeiro e exige justificativa para outro); nada reservava o saldo (agora a separação reserva); situação da solicitação dependia de gatilho desligado (agora passagens conferidas no banco); lote com reanálise vencida aparecia na separação; quem pede podia aprovar.
- **Efeito na meta:** 12 tabelas do legado viram 4 (`solicitacoes_material`, `solicitacao_itens`, `separacoes`, `separacao_itens`).
- **Próximo:** o responsável responde D-SOL-01 a 10; depois migração 49, testes e telas.

## 2026-12-31 (41) · Claude · Migração 48 (saldo e movimentação) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada depois dos testes de banco (2395, 0 falhas).
- **Conferido no Supabase:** 4 tabelas com RLS, 8 funções, 5 gatilhos conferidos, 4 funções de acesso para o Administrador, coluna `local_id` no almoxarifado, 6 motivos padrão na empresa existente (nenhum recebimento endereçado ainda, então sem carga de saldo).
- **Próximo:** E2 (solicitação, separação e atendimento), começando pela análise.

## 2026-12-31 (40) · Claude · Saldo e movimentação construídos (migração 48, não aplicada), Estoque fatia E1

- **Autorizado:** "Aprovo todas" (D-MOV-01 a 10). A migração **não** foi aplicada: falta "Autorizo aplicar".
- **Feito:** `banco/migracoes/20270117090000_saldo_e_movimentacao.sql` (motivos de movimentação com natureza e seis motivos padrão; movimentos e linhas imutáveis; saldo por lote e endereço mantido só por gatilho dos movimentos; transferência, saída e estorno com as regras de lote × endereço, refrigerado, controlado, umidade, validade e assinatura; endereçamentos do recebimento e da entrada avulsa viram movimentos de entrada, com carga das linhas já existentes; almoxarifado ligado ao setor; disponibilidade, histórico, conferência do saldo e exportações; funções de acesso).
- **Testes:** `testes_saldo_movimentacao.mjs` (banco: 2395 passam, 0 falham).
- **Telas:** Disponibilidade de estoque (com transferir, dar saída e histórico), Movimentações de estoque (com estorno) e cadastro de Motivos de movimentação; campo Setor responsável no almoxarifado. Front: tipos, lint, formatação, 474 testes e build passam. Nenhuma tela foi vista no navegador por mim.
- **Pendências:** capacidade do endereço adiada (D-MOV-08); ajuste só no inventário (E5); AR-EST-01 passa a v0.2.
- **Próximo:** autorização para aplicar a migração 48; depois E2 (solicitação, separação e atendimento).
- **Entrada reconstruída:** o arquivo do diário foi gravado vazio por engano no commit 7121cbf; ele foi restaurado do commit 130d7b5 e as entradas 29 a 39 foram refeitas em resumo, a partir do histórico do git e do trabalho feito.

## 2026-12-31 (39) · Claude · Análise AR-EST-01 (saldo e movimentação), Estoque fatia E1

- Só documentação: `docs/roadmap/requisitos-saldo-e-movimentacao.md` (rascunho v0.1, decisões D-MOV-01 a 10). Entrada `rmov` no portal de estudo.

## 2026-12-31 (38) · Claude · Quadro do Estoque (AR-EST-00) aprovado

- `docs/roadmap/quadro-estoque.md` e `.csv`: 165 tabelas do legado classificadas (53 já no iLabs, 15 plataforma, 22 listas, 30 novas viram 16, 10 de outro módulo, 11 a decidir, 24 descartar). Decisões D-EST-01 a 07 aprovadas. Entrada `rest0` no portal.

## 2026-12-31 (37) · Claude · Migração 47 (filial e unidade própria) aplicada no Supabase

- Autorizado: "Autorizo aplicar". Conferido: gatilho, coluna `matriz_id`, papel `unidade_propria`, exportação e colunas editáveis. Banco: 2326 passam, 0 falham.

## 2026-12-31 (36) · Claude · Filial e unidade própria construídas (migração 47), Principal fatia P6

- Decisões D-PJF-01 a 08 aprovadas. Matriz e filial na pessoa jurídica, papel Unidade própria, locais físicos só em unidade própria. Testes `testes_filial_unidade.mjs`.

## 2026-12-31 (35) · Claude · Análise AR-PJF-01 (filial e unidade própria), Principal fatia P6

- Só documentação: `docs/roadmap/requisitos-filial-e-unidade-propria.md`.

## 2026-12-31 (34) · Claude · Migração 46 (perfil por setor) aplicada no Supabase

- Autorizado: "Autorizo aplicar". Conferidas as tabelas, funções e abrangência do perfil.

## 2026-12-31 (33) · Claude · Perfil por setor construído (migração 46), Principal fatia P5

- Decisões D-PRF-01 a 08 aprovadas. Abrangência do perfil (todos os setores ou setores escolhidos), `setor_permitido(local)`, janela Setores na tela de Perfis. Testes `testes_perfil_setor.mjs`.

## 2026-12-31 (32) · Claude · Análise AR-PRF-01 (perfil por setor), Principal fatia P5

- Só documentação.

## 2026-12-31 (31) · Claude · Migração 45 (plano de contas e locais físicos) aplicada no Supabase

- Autorizado: "Autorizo aplicar". Conferido no Supabase.

## 2026-12-31 (30) · Claude · Plano de contas e locais físicos construídos (migração 45), Principal fatia P4

- Decisões D-PLC-01 a 08 aprovadas. Dois cadastros novos com telas, exportações e testes `testes_plano_contas.mjs`.

## 2026-12-31 (29) · Claude · Análise AR-PLC-01 (plano de contas e locais físicos), Principal fatia P4

- Só documentação.

## 2026-12-31 (28) · Claude · Migração 44 (bens) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada depois dos testes de banco (2196, 0 falhas).
- **Conferido no Supabase:** 4 tabelas com RLS, 24 gatilhos, 3 funções, 2 funções de acesso para o Administrador, funções genéricas reconhecem as tabelas novas.
- **Próximo:** P4 (plano de contas e locais físicos), começando pela análise.

## 2026-12-31 (27) · Claude · Bens construídos (migração 44, não aplicada), Principal fatia P3

- **Autorizado:** "Aprovo todas" (D-BEM-01 a 09). A migração **não** foi aplicada: falta "Autorizo aplicar".
- **Feito:** `banco/migracoes/20270113090000_bens.sql` (bens, categorias, manutenções por categoria, bens nos ambientes, regra nova ao inativar ambiente, exportações, funções de acesso); `testes_bens.mjs` (banco: 2196 passam, 0 falham); sete telas no menu Tabelas Compartilhadas (Equipamentos, Instrumentos, Utensílios, Utilidades, Bens nos ambientes, Categorias de bens, Manutenções por categoria); cadastro genérico com `valoresFixos`; AR-BEM-01 v0.2.
- **Desvio registrado:** ligação com ambiente e manutenções por categoria viraram telas próprias.
- **Front:** tipos, lint, formatação, 454 testes e build passam. Nenhuma tela foi vista no navegador por mim.
- **Próximo:** autorização para aplicar a migração 44; depois P4 (plano de contas e locais físicos).

## 2026-12-31 (26) · Claude · Análise AR-BEM-01 (bens), Principal fatia P3

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-bens.md` (rascunho v0.1: 14 requisitos, 4 regras, decisões D-BEM-01 a 09, mensagens e casos de teste). Entrada no portal de estudo.
- **Efeito na meta:** 11 tabelas do legado viram 4 (`bens`, `categorias_bem`, `categorias_bem_manutencao`, `bem_ambientes`) e 15 páginas viram 2 telas.
- **Achados do legado corrigidos:** TAG opcional e repetível; quatro cadastros duplicados; vínculo com ambiente escondido na tela da sala; categoria só para equipamento; capacidade de produção obrigatória para todo equipamento.
- **Próximo:** o responsável responde D-BEM-01 a 09; depois migração, testes e telas.

## 2026-12-31 (25) · Claude · Migração 43 (ambientes e pontos de água) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Testes do banco (2130/0) já tinham passado.
- **Conferido no Supabase:** 2 tabelas com RLS, 12 gatilhos, 2 funções de exportação, 2 funções de acesso com 2 vínculos (Administrador), funções genéricas atualizadas e política única de leitura dos valores das listas.
- **Onde testar:** menu Tabelas Compartilhadas, telas Ambientes e Pontos de água.
- **Próximo:** P3 (bens: equipamento, instrumento, utensílio, utilidade), com análise e decisões antes.

## 2026-12-31 (24) · Claude · Principal P2: ambientes e pontos de água construídos (migração 43 pronta, não aplicada)

- **Autorizado:** "Aprovo todas" (D-AMB-01 a 07). **Aplicar no Supabase ainda não:** aguarda "Autorizo aplicar".
- **Feito:** `banco/migracoes/20270112090000_ambientes_e_pontos_agua.sql`, `testes_ambientes.mjs` (banco: 2130 passam, 0 falham; o teste que lista as tabelas graváveis passou de 24 para 26), telas **Ambientes** e **Pontos de água** (cadastro genérico, menu Tabelas Compartilhadas); front: 448 testes, lint, formatação e build verdes. AR-AMB-01 passou a v0.2 aprovada.
- **Decisão de detalhe:** a localização do ambiente é obrigatória (a análise dizia "deve ser nó ativo"). Para o cadastro de ambiente poder ler os graus, a leitura dos valores das listas ficou aberta a qualquer usuário da empresa; a tela Listas continua exigindo a sua função.
- **Onde ver:** portal de estudo (AR-AMB-01), `banco/modelo-de-dados.md` (Migração 43).
- **Próximo:** autorizar a aplicação; depois P3 (bens: equipamento, instrumento, utensílio, utilidade).

## 2026-12-31 (23) · Claude · Análise AR-AMB-01 (ambientes e pontos de água), Principal fatia P2

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-ambientes-pontos-agua.md` (rascunho v0.1: 13 requisitos, 4 regras, decisões D-AMB-01 a 07, mensagens e casos de teste). Entrada no portal de estudo.
- **Achados do legado corrigidos:** TAG do ambiente opcional e repetível; ponto de água sem ambiente; exclusão física do ponto de água.
- **Ligação com bens:** fica na P3 (no legado ela mora na tela do ambiente).
- **Próximo:** o responsável responde D-AMB-01 a 07; depois migração, testes e telas.

## 2026-12-31 (22) · Claude · Migração 42 (listas simples) aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Testes do banco (2084/0) já tinham passado.
- **Conferido no Supabase:** 2 tabelas com RLS, 6 funções, 3 colunas novas no profissional, função de acesso `cadastros.listas` com 1 vínculo (Administrador), 6 listas e 22 valores iniciais para a 1 empresa existente.
- **Onde testar:** tela Listas (`cadastros/listas`) e aba Trabalho da ficha do profissional.
- **Próximo:** P2 (ambientes e pontos de água), com análise e decisões antes.

## 2026-12-31 (21) · Claude · Principal P1: listas simples construídas (migração 42 pronta, não aplicada)

- **Autorizado:** "Aprovo todas" (D-LST-01 a 08). **Aplicar no Supabase ainda não:** aguarda "Autorizo aplicar".
- **Feito:** `banco/migracoes/20270111090000_listas_simples.sql` (6 listas, valores por empresa, valores iniciais, profissional com estado civil, escolaridade e tipo de funcionário), `testes_listas.mjs` (banco: 2084 passam, 0 falham), tela **Listas** (`cadastros/listas`, menu Tabelas Compartilhadas) e três campos novos na aba Trabalho da ficha do profissional; front: 445 testes, lint, formatação e build verdes. Requisito AR-LST-01 passou a v0.2 aprovada.
- **Decisão de detalhe:** o código de um valor não muda depois de criado (mais estrito que o proposto).
- **Onde ver:** portal de estudo (AR-LST-01), `banco/modelo-de-dados.md` (Migração 42).
- **Próximo:** autorizar a aplicação; depois P2 (ambientes e pontos de água).

## 2026-12-31 (20) · Claude · Análise AR-LST-01 (listas simples), Principal fatia P1

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-listas-simples.md` (rascunho v0.1: 12 requisitos, 4 regras, decisões D-LST-01 a 08, valores iniciais sugeridos). Entrada no portal de estudo.
- **Efeito na meta:** 6 listas do legado viram 2 tabelas e 1 tela.
- **Próximo:** o responsável responde D-LST-01 a 08; depois migração, testes e tela.

## 2026-12-31 (19) · Claude · Principal fechado no papel; implementar antes do Estoque

- **Decisões:** perfil limitado por setor: levar; estado civil: sem tabela (combo de opções fixas, se o campo ficar); posto: descartar; local físico: separado. Quadro do Principal fechado (`docs/roadmap/quadro-principal.md`).
- **Decisão nova:** implementar no iLabs as mudanças do Principal **antes** de passar ao Estoque.
- **Plano em fatias (cada uma: análise, decisões, migração, testes, tela, "Autorizo aplicar"):** P1 listas simples em estrutura única; P2 ambientes e pontos de água; P3 bens (equipamento, instrumento, utensílio, utilidade) com categorias e manutenção; P4 plano de contas e locais físicos; P5 perfil por setor; P6 pessoa jurídica (papéis e filial).

## 2026-12-31 (18) · Claude · Quadro de decisão do Principal (diagnóstico de tabelas, passo 1)

- **Decisões do responsável:** critério global × módulo aceito; estrutura única para listas simples aceita; meta ideal abaixo de 300 tabelas, passo a passo; começar pelo Principal.
- **Feito:** `docs/roadmap/quadro-principal.md` e `quadro-principal.csv` (83 tabelas, uma linha cada, com classe, destino e observação). Contagem de páginas do legado (cerca de 1.080).
- **Resultado:** Principal de 83 tabelas para cerca de 35 (58%); 78 páginas para cerca de 35 telas.
- **Pendente:** 4 decisões (`SIS_PERFIL_LOCAL`, estado civil, posto, local físico); depois Estoque. Só leitura; nada de código ou banco.

## 2026-12-31 (17) · Claude · Diagnóstico das tabelas do legado e dos cadastros globais

- **Pedido:** checagem geral de todos os módulos (global × do módulo), avaliar reduzir as ~500 tabelas e as telas, e fechar módulo a módulo (Principal, Estoque…). **A leitura é do legado e da versão nova dele**, não do iLabs.
- **Feito:** `docs/roadmap/diagnostico-tabelas-e-cadastros-globais.md`; script `docs/roadmap/ferramentas/inventario_tabelas.py`; `inventario-tabelas.csv` (555 tabelas) e `resumo-inventario.json`. Só leitura; nada de código ou banco.
- **Achados:** legado tem 555 tabelas (não 650); 60 repetem conceito entre módulos, 87 são listas pequenas, 19 são logs próprios, 2 temporárias; teto de 151 candidatas a reduzir. A versão nova reproduz o legado tabela a tabela onde já foi feita (GQ: 91 de 91).
- **Pendente:** o responsável responde as 4 decisões do documento; depois quadro de decisão do Principal e contagem das telas do legado.

## 2026-12-31 (16) · Claude · Migração 41 aplicada no Supabase (Onda 2b, fatia 2)

- **Autorizado:** "Autorizo aplicar", depois de 2043 testes de banco sem falha.
- **Feito:** migração 41 aplicada no projeto LabPharma. Conferido: 3 tabelas com RLS, 3 funções de acesso (e 3 vínculos no perfil Administrador), 11 funções `ilab`, 1 tipo de aviso. Cabeçalho da migração e `modelo-de-dados.md` marcados como aplicados.
- **Não visto:** a tela Amostragens não foi aberta no navegador; depende da publicação do site.
- **Próximo:** o responsável libera o site e testa; depois fatia 3 (Análise).

## 2026-12-31 (15) · Claude · Migração 41 e tela de Amostragens escritas (Onda 2b, fatia 2)

- **Autorizado:** "Aprovo todas" (D-AGM-01 a 07). **Não aplicada no Supabase:** falta o "Autorizo aplicar".
- **Feito:** AR-AGM-01 v0.2; `banco/migracoes/20270110090000_amostragem.sql`; `banco/testes/testes_amostragem.mjs` (suíte 2043 passaram, 0 falharam); tela Amostragens (`qualidade/amostragens`) com testes; seção da migração 41 em `banco/modelo-de-dados.md`.
- **Verificações do front:** tipos, lint, formatação, 440 testes e build sem erro. A tela não foi vista no navegador.
- **Limite conhecido:** a tolerância da regra só é conferida em regra de quantidade fixa na mesma unidade do lote.
- **Próximo:** autorização para aplicar a migração 41; depois fatia 3 (Análise).

## 2026-12-31 (14) · Claude · Análise AR-AGM-01 (Amostragem), Onda 2b fatia 2

- **Autorizado:** "Pode seguir". Só documentação; nada de código ou banco.
- **Feito:** `docs/roadmap/requisitos-amostragem.md` (rascunho v0.1: 20 requisitos, 16 regras, decisões D-AGM-01 a 07). Entrada no portal de estudo.
- **Achados na leitura:** (1) o iLabs ainda não tem saldo de estoque, então a baixa do lote e a separação pelo Estoque ficam para a Onda 3 (D-AGM-05); (2) a retenção e a referência só podem nascer de lote aprovado, então aqui só se registra a quantidade separada; (3) a proposta previa um cadastro de motivos do CQ, mas para esta fatia ele não acrescenta controle (D-AGM-06 propõe texto livre).
- **Próximo:** o responsável responde D-AGM-01 a 07; depois migração 41, testes e tela.

## 2026-12-31 (13) · Claude · Migração 40 aplicada no Supabase (Onda 2b, fatia 1)

- **Autorizado:** "Autorizo aplicar". Pré-checagem: nada da migração existia. Aplicada e conferida no banco: 5 tabelas com RLS, 3 funções de acesso (3 vínculos no perfil Administrador), 14 funções `ilab`, 2 tipos de aviso, 25 parâmetros.
- **Próximo:** pedir a liberação do site (PR 139) para testar as telas e começar a fatia 2 (Amostragem), com análise AR-AMO-02 e decisões.

## 2026-12-31 (12) · Claude · Onda 2b fatia 1 construída: migração 40 e telas de regras e padrões (aguarda "Autorizo aplicar")

- **Autorizado:** "Aprovo todas" (D-REG-01 a 06). A aplicação no Supabase **não** foi feita: depende da autorização do responsável.
- **Feito:** migração `20270109090000_regras_de_amostragem_e_analise.sql` (cabeçalho "NÃO APLICADA"), `banco/testes/testes_regras.mjs` (banco: 1979 passaram, 0 falharam), telas **Regras de amostragem e de análise** e **Padrões de referência** (`app/src/app/qualidade/`), rotas, `banco/modelo-de-dados.md`. Front: tipos, lint, formatação, 434 testes e build passam. Telas ainda não vistas no navegador.
- **Achados na construção (corrigidos antes de aplicar):** editar o rascunho de uma nova versão era barrado pela regra vigente (a conferência de regra igual agora ignora as versões do mesmo número); a lista de padrões passou a devolver fornecedor e material para a edição não apagá-los.
- **Decisão de implementação:** os dois parâmetros novos ficam na aba Estoque (a configuração só tem as abas Identidade e Estoque); o grupo se chama Qualidade.
- **Próximo:** "Autorizo aplicar" da migração 40; depois pedir a liberação do site e começar a fatia 2 (Amostragem).

## 2026-12-31 (11) · Claude · Análise AR-REG-01 (regras de amostragem e de análise com versão aprovada), Onda 2b fatia 1

- **Autorizado:** "Aprovo todas" (proposta da Onda 2b e D-CQ-01 a 08).
- **Feito:** `docs/roadmap/requisitos-regras-de-amostragem-e-analise.md` (rascunho v0.1: 17 requisitos, 12 regras, decisões D-REG-01 a 06). Entrada no portal de estudo. Nada de código ou banco.
- **Próximo:** o responsável responde D-REG-01 a 06; depois migração 40, testes e telas.

## 2026-12-31 (10) · Claude · Proposta da Onda 2b (CQ: regras, amostragem, análise e laudo)

- **Pedido:** "pode seguir" (começar a Onda 2b). Aberto o PR 139 (ramo de trabalho para a main) para o responsável testar as telas da Onda 2a; mesclar e publicar é com o responsável.
- **Feito:** `docs/roadmap/proposta-onda-2b.md`: quatro fatias (regras com versão aprovada; amostragem; análise; laudo assinado e etiqueta) e decisões D-CQ-01 a 08. Nada de código ou banco.
- **Próximo:** o responsável aprova a proposta; depois análise da fatia 1 (AR-REG-01).

## 2026-12-31 (9) · Claude · Migração 39 aplicada (Amostras de retenção)

- **Autorizado:** "Autorizo aplicar". Aplicada no Supabase; conferido: 5 tabelas novas com RLS, 3 funções de acesso (3 vínculos ao Administrador), 11 funções novas, aviso `amostra_prazo`, parâmetros agora 23, tipo "amostra" aceito em almoxarifados.
- **Pendente:** ver no navegador as telas Entrada de material, Etiqueta e Amostras de retenção. Onda 2a: as seis fatias estão aplicadas. Próximo passo a combinar (Onda 2b ou revisão das telas).

## 2026-12-31 (8) · Claude · Fatia 6: migração 39, tela Amostras de retenção (não aplicada)

- **Autorizado:** "Aprovo todas" (D-AMO-01 a 07).
- **Feito:** `banco/migracoes/20270108090000_amostras_de_retencao.sql`; testes `testes_amostras.mjs` (suíte: 1897 passaram, 0 falharam; o teste de configuração agora espera 23 parâmetros); tela **Amostras de retenção** (grupo Estoque, com motivos de saída, pedido e autorização de saída antecipada). Front: tipos, lint, formatação, 418 testes e build passam. A tela não foi vista no navegador.
- **Pendência:** o recebimento ainda aceita endereçar estoque comum em almoxarifado do tipo "amostra" (revisar na Onda 3). Prazos da norma vêm da orientação da ANVISA; texto integral da IN 139/2022 não lido.
- **Próximo:** aplicar a migração 39 (aguarda "Autorizo aplicar"); ver no navegador as telas novas; depois fechar a Onda 2a.

## 2026-12-31 (7) · Claude · Análise AR-AMO-01 (amostras de retenção e referência), fatia 6

- **Feito:** `docs/roadmap/requisitos-amostras-de-retencao.md` (rascunho v0.1, 16 requisitos, 12 regras, decisões D-AMO-01 a 07), a partir do fluxo 7 e da orientação da IN 139/2022 (texto integral **não** lido). Entrada no portal de estudo. Nada de código ou banco.
- **Ponto de atenção:** D-AMO-03 (tipo de almoxarifado que aceita amostra) precisa ser conferido no cadastro de almoxarifados antes da migração. Estabilidade fica de fora (D-AMO-06).
- **Próximo:** o responsável responde D-AMO-01 a 07; depois migração 39, testes e tela.

## 2026-12-31 (6) · Claude · Migração 38 aplicada (Entrada avulsa e etiquetas)

- **Autorizado:** "Autorizo aplicar". Aplicada no Supabase; conferido: 7 tabelas novas com RLS, 5 funções de acesso (e 5 vínculos ao perfil Administrador), 12 funções novas, aviso `entrada_parada`, parâmetros seguem 20.
- **Pendente:** ver as telas Entrada de material e Etiqueta no navegador. Depois: fatia 6 (amostras de retenção), começando pela análise.

## 2026-12-31 (5) · Claude · Fatia 5: migração 38, tela Entrada de material e etiquetas (não aplicada)

- **Autorizado:** "Aprovo todas" (D-ENT-01 a 06).
- **Feito:** `banco/migracoes/20270107090000_entrada_avulsa_e_etiquetas.sql`; testes `testes_entrada_etiquetas.mjs` (suíte: 1837 passaram, 0 falharam); tela **Entrada de material** (grupo "Estoque", com cadastro de motivos) e botão **Etiqueta** na tela Lotes (emissão, segunda via com motivo, impressão). Front: tipos, lint, formatação, 410 testes e build passam. As telas não foram vistas no navegador.
- **Ajuste de desenho:** na devolução, o lote novo recebe sozinho o número do lote de origem + `-DEV`n (o banco não aceita dois lotes com o mesmo número para o material); a validade é a do lote de origem. Registrado na análise (v0.2).
- **Pendente:** aplicar a migração 38 (aguarda "Autorizo aplicar"). Não há motivos de entrada iniciais: a empresa cadastra os seus na própria tela. Depois: fatia 6 (amostras de retenção).

## 2026-12-31 (4) · Claude · Análise AR-ENT-01 (Entrada avulsa e Etiquetas, fatia 5, rascunho)

- **Autorizado:** "Pode seguir" para a fatia 5.
- **Feito:** `docs/roadmap/requisitos-entrada-avulsa-e-etiquetas.md` (RF-ENT-001 a 017, RN-ENT-001 a 014, mensagens M-01 a M-13, CT-ENT-001 a 035) e página no portal de estudo. Corrige DV-EST-024, 025, 026, 104 e a devolução que entrava como disponível. Decisões D-ENT-01 a 06 aguardam o responsável. Nada de banco ou tela ainda.
- **Ponto que merece atenção:** sobra da produção e entrada de serviço ficam fora (dependem do módulo Produção, ainda não analisado).

## 2026-12-31 (3) · Claude · Fatia 4: migração 37 e Ficha do lote na tela Lotes (aplicada)

- **Autorizado:** "Aprovo todas" (D-LOT2-01 a 04).
- **Feito:** `banco/migracoes/20270106090000_ficha_do_lote.sql` (só consulta, sem tabela nova); testes `testes_ficha_lote.mjs` (suíte: 1759 passaram, 0 falharam); botão **Ficha** na tela Lotes, com exportação. Front: tipos, lint, formatação, 401 testes e build passam. A tela não foi vista no navegador.
- **Aplicada no Supabase** com autorização e conferida (2 funções, sem acesso para anônimos). Próximo: fatia 5 (entrada avulsa e etiquetas).

## 2026-12-31 (2) · Claude · Análise AR-LOT-02 (Ficha do lote, fatia 4, rascunho)

- **Autorizado:** "Pode seguir" para a fatia 4.
- **Achado:** a situação, o histórico e "o lote pode ser usado?" já foram entregues na fatia 1 (migração 33, tela Lotes). O que falta é juntar origem, inspeção, quem conferiu e autorizou, endereço e disponibilidade numa **ficha do lote**.
- **Feito:** `docs/roadmap/requisitos-ficha-do-lote.md` (RF-LOT-020 a 029, RN-LOT-020 a 025, CT-LOT-020 a 032) e página no portal de estudo. Decisões D-LOT2-01 a 04 aguardam o responsável. Nada de banco ou tela ainda.

## 2026-12-31 · Claude · Fatia 3b: migração 36 e tela Recebimento de material (aplicada)

- **Autorizado:** "Pode seguir" para começar a 3b.
- **Feito:** `banco/migracoes/20270105090000_recebimento_de_material.sql` (registrar, conferir, autorizar, endereçar, recusar; histórico; aviso de recebimento parado); testes `testes_recebimento.mjs` (suíte: 1731 passaram, 0 falharam); tela **Recebimento de material** (grupo "Estoque"). Front: tipos, lint, formatação, 399 testes e build passam. A tela não foi vista no navegador.
- **Decisões de desenho (dentro do aprovado em AR-REC-01):** o lote só nasce na autorização, com a quantidade conferida; a análise abre sozinha (solicitação mínima) ao endereçar; a qualificação do fornecedor é conferida de novo na autorização; recusa só antes da autorização.
- **Aplicada no Supabase** com autorização e conferida (6 tabelas com RLS, 9 funções, 4 funções de acesso, 20 parâmetros, 1 aviso). Próximo: fatia 4 (situação, histórico e disponibilidade do lote).

## 2026-12-30 (2) · Claude · Fatia 3a: migração 35 e telas Checklist e Inspeção do veículo (não aplicada)

- **Autorizado:** o responsável aprovou D-REC-01 a 07 ("Aprovo todas"), inclusive dividir a fatia 3 em 3a (inspeção) e 3b (recebimento).
- **Feito:** `banco/migracoes/20270104090000_checklist_e_inspecao_do_veiculo.sql`; testes `testes_checklist_inspecao.mjs` (suíte: 1644 passaram, 0 falharam); telas **Modelos de checklist do veículo** e **Inspeção do veículo** (grupo "Estoque"). Front: tipos, lint, formatação, 393 testes e build em dia. Os testes da Configuração agora esperam 19 parâmetros.
- **Aplicada no Supabase** com autorização ("Autorizo aplicar") e conferida (4 tabelas com RLS, 8 funções, 2 funções de acesso, 1 parâmetro). As telas não foram vistas no navegador. A fatia 3b (recebimento) começa depois.

## 2026-12-30 (1) · Claude · Análise AR-REC-01 (Recebimento com inspeção do veículo, rascunho)

- **Feito:** a migração 34 foi aplicada e conferida (ver entrada abaixo). Escrevi `docs/roadmap/requisitos-recebimento-e-inspecao-do-veiculo.md` (AR-REC-01 v0.1): escopo, fluxo, requisitos RF-REC-001 a 014, regras RN-REC-01 a 10, mensagens, riscos e decisões **D-REC-01 a 07** com padrão proposto. Entrada `rerec` no portal de estudo.
- **Recomendação:** dividir a fatia 3 em **3a Checklist e Inspeção do veículo** e **3b Recebimento** (D-REC-01).
- **Não feito:** nada foi construído; aguarda aprovação das decisões.

## 2026-12-29 (noite, 12) · Claude · Migração 34 e tela Qualificação de fornecedor (não aplicada)

- **Autorizado:** o responsável aprovou D-QUA-01 a 06 ("Aprovo todas").
- **Feito:** `banco/migracoes/20270103090000_qualificacao_de_fornecedor.sql` (qualificação por vínculo, histórico imutável, avaliar e decidir com assinatura e segregação, "pode fornecer?", parâmetros, aviso na Central); testes `testes_qualificacao_fornecedor.mjs` (suíte: 1596 passaram, 0 falharam); tela **Qualificação de fornecedor** (rota `qualidade/qualificacao-fornecedor`, grupo novo "Qualidade"). Front: tipos, lint, formatação, testes e build em dia.
- **Ajuste em teste antigo:** os testes da Configuração agora esperam 18 parâmetros.
- **Aplicada no Supabase** com autorização ("Autorizo aplicar") e conferida (2 tabelas com RLS, 10 funções, parâmetros, aviso). A tela não foi vista no navegador.

## 2026-12-29 (noite, 11) · Claude · Análise AR-QUA-01 (rascunho)

- **Autorizado:** "Pode seguir" (fatia 2 da Onda 2a, qualificação de fornecedor).
- **Feito:** `docs/roadmap/requisitos-qualificacao-de-fornecedor.md` (13 RF, 9 RN, 20 casos; qualificação do vínculo material + fornecedor, decisão assinada com a assinatura já existente, quem avalia não decide, validade, aviso na Central, "pode fornecer?" para o recebimento). Entra no portal de estudo.
- **Achado:** a assinatura eletrônica já existe no banco e no front; a proposta da Onda 2a a dava como pendente (corrigido na análise).
- **Aguarda:** D-QUA-01 a 06 (recomendação "Sim" em todas). Nada construído nem aplicado.

## 2026-12-29 (noite, 10) · Claude · Migração 33 aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Antes conferi que nada existia; depois: 3 tabelas com RLS, 12 funções, função `estoque.lotes` dada ao Administrador, parâmetro de aviso e tipo de aviso na Central (agora 4 tipos).
- **Falta:** ver a tela Lotes no navegador; próxima fatia da Onda 2a é a qualificação de fornecedor (fatia 2).

## 2026-12-29 (noite, 9) · Claude · Migração 33 e tela Lotes (não aplicada)

- **Autorizado:** o responsável aprovou D-LOT-01 a 06 ("Aprovo todas").
- **Feito:** `banco/migracoes/20270102090000_lote_e_situacao.sql` (lotes, histórico imutável, numeração, matriz de transições, reter/liberar, consulta, exportação, "pode ser usado?", parâmetro de aviso e aviso na Central); testes `testes_lote.mjs` (suíte: 1536 passaram, 0 falharam); tela **Lotes** (rota `estoque/lotes`, grupo novo "Estoque"). Front: tipos, lint, formatação, 373 testes e build em dia.
- **Ajuste em teste antigo:** os testes da Configuração agora esperam 15 parâmetros (entrou `dias_aviso_validade_lote`).
- **Aplicada no Supabase** com autorização ("Autorizo aplicar") e conferida (2 tabelas com RLS, 10 funções, parâmetros, aviso). A tela não foi vista no navegador. Não há como criar lote pela tela (nasce no recebimento, fatia 3).

## 2026-12-29 (noite, 8) · Claude · Proposta da Onda 2a e análise AR-LOT-01 (rascunho)

- **Autorizado:** "Propor Onda 2" e "Aprovo, pode seguir" (fatia 1 da Onda 2a).
- **Feito:** `docs/roadmap/proposta-onda-2a.md` (6 fatias, decisões D1, D6, D11, D12 com padrão proposto) e `docs/roadmap/requisitos-lote-e-situacao.md` (AR-LOT-01: situação única do lote, histórico imutável, 14 RF, 11 RN, 18 casos). Entra no portal de estudo (Para começar).
- **Aguarda:** o responsável responder D-LOT-01 a 06 (recomendação "Sim" em todas). Só depois escrevo a migração 33 e a tela Lotes. Nada aplicado.

## 2026-12-29 (noite, 7) · Claude · Migração 32 aplicada no Supabase

- **Autorizado:** "Autorizo aplicar". Aplicada no projeto LabPharma; antes conferi que nada existia, depois conferi: 3 tipos de aviso, 8 funções, 2 tabelas com RLS.
- **Onda 1 de telas fechada.** Falta ver as telas novas (Material, Classificação, Configuração, Central e sino) no navegador.

## 2026-12-29 (noite, 6) · Claude · Migração 32, Central de Notificações e sino (não aplicada)

- **Autorizado:** o responsável aprovou D-NOT-01 a 06 ("Aprovo todas").
- **Feito:** `banco/migracoes/20261231090000_central_de_notificacoes.sql` (catálogo de tipos, leitura por pessoa, três fontes de aviso, funções da Central e do sino); testes `testes_notificacoes.mjs` (suíte: 1466 passaram, 0 falharam); tela **Central de Notificações** (rota `notificacoes`, menu "Minha conta") e **sino com contagem** no cabeçalho, atualizado a cada tela aberta. Front: tipos, lint, formatação, 365 testes e build em dia.
- **Achado no meio do caminho:** um teste antigo da migração 28 falhava de vez em quando (1 chance em 16: o código de teste trocava o último caractere por "0" e às vezes o id não mudava). Corrigido no teste.
- **Refinamento:** o aviso de conta bloqueada lê o estado real da conta e some quando o bloqueio termina.
- **Não feito:** a migração **não foi aplicada** no Supabase (espera "Autorizo aplicar"); as telas não foram vistas no navegador. Fecha a Onda 1 de telas.

## 2026-12-29 (noite, 5) · Claude · Análise AR-NOT-01: Central de Notificações (rascunho)

- **Feito:** `docs/roadmap/requisitos-central-de-notificacoes.md` (14 RF, 9 RN, 5 RNF, 6 mensagens, 17 casos CT-NOT, 6 decisões D-NOT-01 a 06) e a página `reqnot` no portal de estudo.
- **Desenho:** avisos calculados do dado na hora (sem rotina que possa falhar); destino = função de acesso; lido não é resolvido; três tipos iniciais (registro ANVISA a vencer, parâmetro não definido, conta bloqueada); e-mail fica para depois.
- **Achados:** o legado tem duas famílias de tabelas de notificação e destinatários em listas de texto; o aviso de conta bloqueada do iLabs não tem tela.
- **Não feito:** nada de banco nem de tela; aguarda D-NOT-01 a 06.

## 2026-12-29 (noite, 4) · Claude · Migração 31 aplicada no Supabase

- **Autorizado pelo responsável** e aplicada (`configuracao_da_plataforma`). Conferido no banco: 14 parâmetros no catálogo, 6 funções, 2 gatilhos na tabela de valores, permissão `cadastros.parametros` dada ao Administrador, e 1 valor (nome de exibição da empresa existente).
- **Falta:** ver a tela no navegador e definir na implantação os cinco números obrigatórios (prazo de estorno, limite de divergência, validade do kit, margem de remessa, aviso de reanálise).

## 2026-12-29 (noite, 3) · Claude · Migração 31 e tela Configuração da Plataforma (não aplicada)

- **Autorizado:** o responsável aprovou D-CFG-01 a 06 ("Aprovo todas").
- **Feito:** `banco/migracoes/20261230090000_configuracao_da_plataforma.sql` (catálogo de 14 parâmetros, valores por empresa, gravação tudo ou nada com motivo, histórico, exportação, leitura única para os módulos); testes `testes_configuracao.mjs` (suíte: 1423 passaram, 0 falharam); tela **Configuração da Plataforma** (abas Identidade, Estoque e qualidade e Segurança) em Tabelas Compartilhadas; o aviso de registro ANVISA do Material passou a usar o parâmetro. Front: tipos, lint, formatação, 355 testes e build em dia.
- **Não feito:** a migração **não foi aplicada** no Supabase (espera "Autorizo aplicar"); a tela não foi vista no navegador. Logotipos ficam para quando houver armazenamento de arquivos (D-CFG-06).

## 2026-12-29 (noite, 2) · Claude · Análise AR-CFG-01: Configuração da Plataforma (rascunho)

- **Feito:** `docs/roadmap/requisitos-configuracao-da-plataforma.md` (13 RF, 10 RN, 5 RNF, 7 mensagens, 17 casos CT-CFG, 6 decisões D-CFG-01 a 06) e a página `reqcfg` no portal de estudo. Inclui o destino dos 56 campos do legado.
- **Achados:** a política de segurança existe no banco com função de alteração, mas **sem tela**; o aviso de registro ANVISA tem 90 dias escritos na tela do Material (regra no front, passa a parâmetro); assinatura de relatório era nome digitado na configuração.
- **Não feito:** nada de banco nem de tela; aguarda D-CFG-01 a 06.

## 2026-12-29 (noite) · Claude · Migração 30 aplicada no Supabase

- **Autorizado pelo responsável** e aplicada (migração `salvar_material_e_exportacoes`). Conferido no banco: as três funções existem (salvar material, exportar materiais, exportar classificações). As tabelas de material e classificação estavam vazias.
- **Falta:** ver as telas Material e Classificação do material no navegador e cadastrar uma classificação, um insumo ativo com DCB e um medicamento de ponta a ponta.

## 2026-12-29 (tarde) · Claude · Migração 30 e telas de Material e Classificação do material (não aplicada)

- **Autorizado:** o responsável aprovou D-MA-01 a 06 ("Aprovo todas").
- **Feito:** `banco/migracoes/20261229090000_salvar_material_e_exportacoes.sql` (gravação do material tudo ou nada, exportações), testes `testes_salvar_material.mjs` (suíte: 1374 passaram, 0 falharam), telas "Material" (formulário com abas, aviso de registro ANVISA a vencer no alto da lista) e "Classificação do material" (árvore) em Tabelas Compartilhadas. Pipeline do front em dia (tipos, lint, formatação, 347 testes, build).
- **Achado no meio do caminho:** os campos Sim/Não do formulário iam vazios (nulo) e o banco recusaria; o teste do front pegou e agora vão sempre Sim ou Não.
- **Não feito:** a migração **não foi aplicada** no Supabase (espera "Autorizo aplicar"); as telas não foram vistas no navegador.

## 2026-12-29 · Claude · Onda 1: análise de Material e Classificação do material (AR-MA-01)

- **Pedido do responsável:** "Pode seguir" (próximo da Onda 1).
- **Entregue:** `docs/roadmap/requisitos-material-e-classificacao.md` (18 RF, 12 RN, 5 RNF, 7 mensagens, 8 cenários de estresse, 19 casos de teste, 6 decisões D-MA-01 a 06), publicado no portal "Para começar".
- **Achado principal:** o banco do material está pronto e aplicado (migração 24), mas não há tela; e a gravação do material com a extensão não é atômica, então proponho uma função de gravação tudo ou nada (migração 30).
- **Atenção:** nada foi construído nem aplicado; espera as respostas D-MA-01 a 06.

## 2026-12-28 (noite) · Claude · Migração 29 aplicada no Supabase

- **Autorizado pelo responsável** e aplicada (migração `almoxarifados_e_enderecos`). Conferido no banco: colunas novas dos endereços, as duas funções de exportação, os dois gatilhos de conferência e os três índices. As duas tabelas estavam vazias, então nada foi migrado.
- **Falta:** ver as telas Almoxarifados e Endereços do estoque no navegador e cadastrar uma árvore de ponta a ponta.

## 2026-12-28 (tarde) · Claude · Migração 29 e telas de Almoxarifados e Endereços do estoque (não aplicada)

- **Autorizado:** o responsável aprovou D-AL-01 a 06 ("Aprovo todas").
- **Feito:** `banco/migracoes/20261228090000_almoxarifados_e_enderecos.sql` (árvore de quatro níveis, marcações, sigla, código completo, segregação, exportações), testes `testes_almoxarifados_enderecos.mjs` (suíte: 1337 passaram, 0 falharam), telas "Almoxarifados" e "Endereços do estoque" em Tabelas Compartilhadas. Pipeline do front em dia (tipos, lint, formatação, 342 testes, build).
- **Não feito:** a migração **não foi aplicada** no Supabase (espera "Autorizo aplicar"); as telas não foram vistas no navegador.

## 2026-12-28 · Claude · Onda 1: análise de Almoxarifados e Endereços do estoque (AR-AL-01)

- **Pedido do responsável:** "Pode seguir" para o próximo da Onda 1.
- **Entregue:** `docs/roadmap/requisitos-almoxarifados-e-enderecos.md` (16 RF, 11 RN, 5 RNF, 7 mensagens, 8 cenários de estresse, 16 casos de teste, 6 decisões D-AL-01 a 06), publicado no portal "Para começar".
- **Achados:** o banco tem o almoxarifado e uma lista plana de endereços, sem níveis, marcações nem sigla; as duas tabelas estão vazias no Supabase.
- **Atenção:** nada foi construído nem aplicado. A migração 29 e as telas esperam as respostas D-AL-01 a 06.

## 2026-12-27 (noite) · Claude · Migração 28 aplicada no Supabase

- **Autorizado pelo responsável** e aplicada no projeto LabPharma (migração `condicoes_e_conversoes`). Conferido no banco: as duas tabelas, as três funções e as duas funções do catálogo existem; a coluna de texto do Material saiu e a nova (`condicao_armazenagem_id`) entrou. Não havia materiais, então nada precisou ser migrado.
- **Falta:** ver as duas telas no navegador e cadastrar uma condição e uma conversão de ponta a ponta.

## 2026-12-27 (tarde) · Claude · Condições de armazenagem e Conversão de unidades: migração 28 e telas (não aplicada)

- **Pedido do responsável:** aprovou D-CS-01 a 06 ("Aprovo todas").
- **Banco (`banco/migracoes/20261227090000_condicoes_e_conversoes.sql`, migração 28, NÃO APLICADA):** cadastro `condicoes_armazenagem` (código CA-0001 gerado, faixa de temperatura, umidade, luz); o Material passa a escolher da lista (`condicao_armazenagem_id`; os textos que já existiam viram condições e a coluna de texto sai); `conversoes_unidade` (geral ou por material, fator de 0,000001 a 1.000.000, inversa calculada); `ilab.converter_quantidade` (recusa se não houver conversão; nunca fator 1); exportação das duas listas. Testes em `banco/testes/testes_condicoes_e_conversoes.mjs`; suíte do banco: **1287 passaram, 0 falharam**.
- **Telas:** "Tabelas Compartilhadas > Condições de armazenagem" e "Conversão de unidades", pelo cadastro genérico, que ganhou campo numérico (aceita vírgula) e valor inicial. 3 testes novos de tela (342 no total).
- **Verificado:** tipos, lint, formatação, testes do app, build. **Não visto no navegador** e **nada aplicado no Supabase**.
- **Atenção:** a migração dos textos antigos do Material não foi testada com dados reais (os testes partem de banco vazio). No Supabase real não há materiais ainda, então o risco é baixo.

## 2026-12-27 · Claude · Onda 1: análise de Condições de armazenagem e Conversão de unidades (AR-CS-01)

- **Pedido do responsável:** "Pode seguir" para os próximos cadastros simples da Onda 1.
- **Entregue:** `docs/roadmap/requisitos-condicoes-e-conversoes.md` (14 RF, 8 RN, 5 RNF, 8 mensagens, 8 cenários de estresse, 16 casos de teste, 6 decisões D-CS-01 a 06), publicado no portal "Para começar".
- **Achados:** o Material guarda a condição como texto livre de 120 caracteres; não existe tabela de conversão de unidade.
- **Atenção:** nada foi construído nem aplicado. A migração e as telas esperam as respostas D-CS-01 a 06.

## 2026-12-26 (noite) · Claude · Migração 27 aplicada no Supabase

- **Autorizado pelo responsável** e aplicada no projeto LabPharma (migração `pessoas_juridicas_completo`). Conferido no banco: as duas tabelas novas e as três funções existem, nenhuma pessoa jurídica ficou sem código (o cadastro estava vazio) e o CNPJ numérico continua sendo aceito.
- **Falta:** ver a tela no navegador com login real e testar uma inclusão de ponta a ponta.

## 2026-12-26 (tarde) · Claude · Pessoas jurídicas: migração 27 e tela

- **Pedido do responsável:** aprovou D-PJ-01 a 06 ("Aprovo todas") e a construção.
- **Banco (`banco/migracoes/20261226090000_pessoas_juridicas_completo.sql`, migração 27, NÃO APLICADA):** CNPJ alfanumérico com dígitos conferidos, código `PJ-000001` por empresa, inscrições e site, endereços e contatos em tabelas próprias, papel em uso não se retira, função `salvar_pessoa_juridica` (grava tudo de uma vez, motivo na alteração), `usos_pessoa_juridica` e `exportar_pessoas_juridicas`. Testes novos em `banco/testes/testes_pessoas_juridicas.mjs`; suíte do banco: **1235 passaram, 0 falharam**.
- **Tela:** menu "Tabelas Compartilhadas > Pessoas jurídicas" (`app/src/app/cadastros/pessoas-juridicas.ts` e `pessoa-juridica/formulario-pessoa-juridica.ts`). Formulário com Dados (papéis), Endereços (CEP preenche sozinho) e Contatos; alteração pede resumo e motivo; a recusa do banco aparece no alto. A lista mostra os papéis, filtra por papel e acha o CNPJ com ou sem pontuação (ajustes em `consulta.ts` e `cadastro.ts`, valem para os outros cadastros).
- **Verificado:** tipos em dia, lint, formatação, 339 testes do app (9 novos, com acessibilidade) e build. **Não visto no navegador** e **nada aplicado no Supabase**: a tela só funciona depois que o responsável autorizar a migração 27.

## 2026-12-26 · Claude · Onda 1: análise da tela Pessoas jurídicas (AR-PJ-01)

- **Pedido do responsável:** seguir com as telas restantes; aprovou começar a Onda 1 por Pessoas jurídicas, análise primeiro.
- **Entregue:** `docs/roadmap/requisitos-pessoas-juridicas.md` (14 RF, 12 RN, 6 RNF, 11 mensagens, 10 cenários de estresse, 16 casos de teste, 6 decisões D-PJ-01 a 06) e o Word `docs/roadmap/requisitos-word/requisitos-pessoas-juridicas.docx`; página nova no portal (Para começar).
- **Achados no banco:** só aceita CNPJ com 14 números (o CNPJ alfanumérico seria recusado); dígitos verificadores só são conferidos no cadastro da empresa; a tabela não tem código, contatos, endereços, inscrições nem site; retirar um papel não confere uso.
- **Atenção:** nada foi construído nem aplicado. A tela e a migração (código gerado, endereços, contatos, CNPJ alfanumérico) esperam as respostas D-PJ-01 a 04.

## 24/12/2026 (noite) · Análise de requisitos no modelo Word da equipe
- O responsável enviou o documento de análise do Módulo Principal como modelo. Reorganizei o AR-EMP-01 na ordem das seções dele (acrônimos, visão geral, resumo, fluxo, telas e campos, RF, RN, governança, mensagens, rastreabilidade, riscos, testes, conclusão, pontos de atenção), mantendo o que é nosso (códigos, estresse, decisões, pronto para HU).
- Word gerado a partir do próprio arquivo-modelo (capa, histórico, acrônimos, rodapé): `docs/roadmap/requisitos-word/requisitos-01-da-conta-a-empresa.docx` (26 páginas, fluxograma incluído). Script de preparo: `requisitos-word/preparar_fonte.py`; usa o gerador `gerar_docx.py` do repositório do legado.
- Falta: o responsável revisar e responder D-EMP-01 a 03; depois repetir para os fluxos 2 a 6. Nada aplicado no banco.

## 2026-12-24 · Claude · Padrão, modelo e primeiro documento de análise de requisitos (fluxo 1)

- **Pedido do responsável:** criar a análise de requisitos só do fluxo 1 (da conta à empresa), definindo antes o padrão e o modelo, para repetir nos outros fluxos.
- **Entregue:** `docs/roadmap/padrao-de-analise-de-requisitos.md` (partes do documento, códigos `RF/RN/RNF/CT/D` com sigla de área, regras de escrita, vocabulário de colunas, lista "pronto para virar HU"); `modelo-de-analise-de-requisitos.md` (em branco); `requisitos-01-da-conta-a-empresa.md` (AR-EMP-01: 20 RF, 17 RN, 9 RNF, 19 mensagens, 14 cenários de estresse, 33 casos de teste, 9 decisões). Word em `docs/roadmap/requisitos-word/` (deitado, tabelas com grade; `formatar_word.py` faz o acabamento). Três páginas novas no portal (grupo "Para começar"), 65 no total; as seis imagens `saas-*` também foram para `app/public/estudo/`.
- **Conferido no código e no banco (só leitura):** `criar_minha_empresa` e `criar_empresa` existem; o assistente hoje tem 4 passos; achados que viraram requisito corrigido: caixa "aceito" do cadastro da conta só na tela e não gravada; cargo, telefone e cidade obrigatórios só na tela; regras da senha só na tela (painel do Supabase nunca conferido); CNPJ único mas o raiz não; mensagem de CNPJ em uso confirma que a empresa é cliente.
- **Atenção:** tudo que depende das decisões D-EMP-01 a 03 (CNPJ não verificado, final 0001, tipo da filial) está como **Proposto**. Nada foi construído nem aplicado. As HU só devem ser escritas depois da revisão do responsável. A numeração de `RF-ACE` continua de 011 (já existem 001 a 010).
- **Verificação:** 330 testes da aplicação, lint, formatação, tipos e build passam.

## 2026-12-24 · Claude · Conceito SaaS: fluxos desenhados (primeira etapa: login, empresa, assistente)

- **Pedido do responsável:** pensar o conceito SaaS antes de escrever as HU; começar pelo login, cadastro da empresa e assistente, em etapas; depois, desenhar o modelo em fluxos e estressá-lo.
- **Decisões do responsável (23 e 24/12/2026):** empresa com filiais, só dois níveis, cadastro das filiais dentro da tela Empresa (tabela própria ligada à empresa); usuário em uma só empresa; teste livre e o cliente faz os próprios cadastros; assistente cadastra só a matriz; aceite de termos de uso e LGPD no assistente (versão guardada com hash); código da filial gerado pelo sistema; alterar dados da matriz é do administrador, com motivo; filial escrita em cada registro, com o banco conferindo o vínculo do usuário; termo novo = aviso sem bloqueio; convite com filiais (padrão matriz); dados de teste definidos por data (`ativada_em`).
- **Conferido no banco real (só leitura):** login, convite, `criar_minha_empresa`, política de segurança, acessos e assinaturas existem e estão aplicados; 1 empresa, 1 usuário e 1 perfil de teste. Não existe tabela de filiais. Os cabeçalhos de algumas migrações antigas ainda dizem "NÃO APLICADA" e o histórico do Supabase não as traz pelo nome; os objetos existem.
- **Entregue:** seis fluxos em imagem, `docs/roadmap/diagramas/saas-01` a `saas-06` (.mmd e .png): da conta à empresa, entrar, filial e convite, ciclo da empresa, modelo de dados e ações manuais da plataforma. **São proposta**: seis pontos do teste de estresse ainda aguardam resposta (verificação de posse do CNPJ, último administrador e recuperação da 2ª etapa, tipo de filial e matriz com final 0001, dado de teste travado ao ativar, suspensa que consulta e exporta, convite recusado com mensagem genérica).
- **Atenção:** nada foi construído nem aplicado; é desenho. Próximo passo combinado: detalhar cada fluxo com todos os caminhos de erro e só depois escrever as HU (épicos A e B primeiro).

## 2026-12-10 · Claude · Relatório de log: grupos por módulo e tela

- **Pedido do responsável:** "colocar grupos no relatório. Grupos 1. Módulos 2. Telas. Apenas isso".
- **Feito:** em `docs/roadmap/modelos-de-relatorio/gerar-trilha.cjs`, as linhas do log e o quadro de registros excluídos passam a vir agrupadas por **módulo** (Principal, Estoque) e, dentro dele, por **tela**, cada grupo com a contagem de registros do log. A coluna Tela saiu da tabela (agora é o cabeçalho do grupo). Acrescentado um evento de Estoque (Endereço de almoxarifado) para mostrar dois módulos. Os dois PDFs foram regenerados (2 páginas).
- **Atenção:** a ligação tela → módulo está fixa no gerador de modelo (`MODULO_DA_TELA`); no sistema real virá do cadastro de telas. Nada mais foi mudado.

## 2026-12-10 · Claude · Relatório de log: informações excluídas

- **Pedido do responsável:** acrescentar ao relatório de log as informações excluídas (referência: a tela "Log Alteração - Profissional" do legado, com alteração, valor antigo, valor novo, data, hora, usuário e justificativa).
- **Interpretação (a confirmar):** "excluídas" = (1) registros excluídos e (2) valores apagados de um campo. Feito: ação **Exclusão** (lógica: o registro sai das listas, nada se apaga do banco); campo esvaziado mostrado como **(removido)** com o valor anterior visível; quadro **"Registros excluídos no período: conteúdo guardado"** com o conteúdo do registro no momento da exclusão (vem do campo `antes` da trilha). Dados fictícios fecham: 10 registros do log, 12 campos alterados, sequência sem lacunas.
- **Atenção:** se "excluídas" quis dizer outra coisa (por exemplo, o que a tela do legado omite), ajustar. Nada foi construído no sistema; é o modelo.

## 2026-12-10 · Claude · Modelo do relatório de log (trilha de auditoria)

- **Pedido do responsável:** criar um relatório de log e gerar um template antes de continuar com as telas.
- **Feito:** em `docs/roadmap/modelos-de-relatorio/`: definição `definicoes/trilha-auditoria.json` (SEG-01), gerador `gerar-trilha.cjs` (separado do `gerar.cjs` para não alterar os outros PDFs) e dois PDFs com dados fictícios: `trilha-auditoria-modelo.pdf` (com a página "como ler e de onde vem cada coluna") e `trilha-auditoria-relatorio.pdf` (só o relatório). Usa o cabeçalho e o rodapé padrão.
- **Conteúdo:** uma linha por campo alterado (nº do log, data e hora do servidor, usuário, ação, tela, registro, campo, valor anterior, valor novo, motivo), resumo por ação e por usuário e a conferência de que a numeração do log não tem lacunas.
- **Atenção:** entendi "log" como a trilha de auditoria (alterações). Variações previstas no mesmo layout, não feitas: registro de acessos (entradas, falhas, bloqueios) e assinaturas eletrônicas. Classificação "Confidencial", assinaturas do rodapé e filtros a validar. Nada foi construído no sistema; é só o modelo.

## 2026-12-09 · Claude · Tela do formulário C: aceite de versão

- **Feito:** `app/src/app/aceite-de-versao/` (rota `/aceite-de-versao`, grupo de menu "Avaliação do sistema", função `avaliacao.aceite_versao`): formulário C (versão, li o que mudou, testes repetidos, regressão, defeito que impede o uso, decisão e restrição) e a lista das decisões com a situação da assinatura. A tela só coleta e mostra; o banco recusa aceitar com defeito que impede o uso, sem ter lido o que mudou ou sem sucesso nos testes.
- **Assinatura sem duplicar regra:** o botão "Assinar" leva à tela de Assinatura eletrônica já com tabela, registro e significado `aprovador` preenchidos (a tela de assinatura passou a receber esses três valores pelo endereço). Senha de novo, segundo fator e "quem registrou não assina" continuam sendo conferidos pelo banco (`assinar_registro`).
- **Testes:** 330 da aplicação passando (8 novos: 7 do aceite e 1 do preenchimento da assinatura); lint, formatação, tipos e build ok.
- **Atenção:** `painel_avaliacoes()` ainda conta toda decisão registrada, assinada ou não. O documento dos formulários diz que o aceite só vale com a assinatura de outra pessoa; para o painel contar só as assinadas é preciso uma migração nova (26), que NÃO foi escrita nem aplicada: depende de decisão e autorização do responsável. A tela ainda não foi vista no navegador contra o banco real. Faltam as telas dos formulários A e D.

## 2026-12-09 · Claude · Migração 25 aplicada no Supabase e tela do formulário B

- **Autorizado pelo responsável (09/12/2026):** aplicar a migração 25 e seguir para a tela B. A migração só foi aplicada depois de passar nos testes do banco e nas 8 verificações do PR #135.
- **Aplicada no Supabase (`avaliacao_do_cliente`):** conferido no banco real: as 5 tabelas existem, RLS ligada, gatilhos criados, sem permissão de excluir para `authenticated`. Avisos de segurança do Supabase: nenhum das tabelas novas (os dois que aparecem, `sessoes_atividade` sem política e proteção contra senha vazada desligada, já existiam). O cabeçalho do arquivo da migração ainda diz "NÃO APLICADA": não foi editado porque migração aplicada não se edita; vale este registro.
- **Tela feita:** `app/src/app/avaliar-funcao/` (rota `/avaliar-funcao`, grupo de menu novo "Avaliação do sistema", função `avaliacao.funcoes`): formulário B (sete perguntas), resumo da empresa vindo de `painel_avaliacoes()` e lista das últimas 20 avaliações. A tela só coleta e mostra; o banco recusa valor fora da escala, defeito sem gravidade e qualquer alteração. Pequeno acréscimo em `ConsultaService.listar` (opção `decrescente`).
- **Testes:** 322 da aplicação passando (6 novos: abertura e acessibilidade, sem permissão, aviso de campo vazio, envio com os números certos, gravidade só para defeito, recusa do banco); lint, formatação, tipos e build ok.
- **Atenção:** a tela ainda não foi vista no navegador contra o banco real (só testes com banco de mentira e build). O aceite de versão ainda grava quem registrou, sem a assinatura eletrônica. Faltam as telas dos formulários A, C e D.

## 2026-12-09 · Claude · Banco da avaliação do cliente (migração 25, NÃO aplicada)

- **Feito:** `banco/migracoes/20261209090000_avaliacao_do_cliente.sql` com as tabelas dos formulários A a D, as regras no banco e `ilab.painel_avaliacoes()` (as contas do painel). Testes novos em `banco/testes/testes_avaliacao_do_cliente.mjs`: o conjunto do banco roda **1.159 verificações, 0 falhas** (cerca de 47 são as novas). Atualizado o teste-guarda que lista as tabelas graváveis (17 para 22) e o `banco/modelo-de-dados.md`.
- **Regras conferidas pelos testes:** avaliação do fornecedor só conclui com 12 avaliadas e depois não muda; defeito exige gravidade; versão não é aceita com defeito que impede o uso, sem ler o que mudou ou sem sucesso nos testes; formulários B, C e D não se alteram nem se excluem; a empresa B não vê nada da A.
- **Atenção:** **não aplicada no Supabase** (depende da autorização do responsável). Falta a tela (Angular) e a assinatura eletrônica no aceite (hoje grava quem registrou). Perguntas e faixas seguem como proposta.

## 2026-12-09 · Claude · Planilha dos formulários de avaliação do cliente

- **Feito:** `docs/roadmap/pacote-validacao/gerar_planilha_formularios.py` gera `planilha-formularios-de-avaliacao.xlsx` a partir do documento dos formulários: abas A Fornecedor (12 perguntas, pontos por fórmula), B Funções, C Aceite, D Periódica e Painel (11 indicadores, faixas propostas).
- **Conferido:** no LibreOffice, com respostas de exemplo (fornecedor 62,5%, nota média 3, NPS 0): as contas fecham. A planilha entregue está vazia, sem os exemplos.
- **Atenção:** perguntas e faixas são propostas; nada assinado; o portal não abre planilhas (fica no repositório). Telas continuam sendo a fase seguinte.

## 2026-12-09 · Claude · Refoco: formulários de avaliação do cliente e medição

- **Pedido do responsável:** o estudo anterior misturou assuntos. O que ele quer: (1) contexto da IN, (2) formulários para o cliente avaliar o sistema, (3) meio de mensurar essas avaliações, inclusive "o cliente". Consultar a IN é uma coisa; usá-la para melhorar o sistema é outra.
- **Feito:** `docs/roadmap/formularios-de-avaliacao-do-cliente.md` (portal: `/estudo/roadmap/formulariosavaliacao`): quatro formulários (A fornecedor, B função, C aceite de versão, D avaliação periódica) com perguntas ligadas aos artigos, nove contas com faixas propostas, tabela do resultado à ação e a visão por cliente e entre clientes (agregada, mínimo de clientes).
- **Atenção:** perguntas, faixas e prazos são propostas; o estudo anterior e o pacote do Acesso seguem como parte técnica (art. 23). Nada construído; banco não mudou.

## 2026-12-09 · Claude · Fase 0: documentos do pacote de validação (Acesso e assinatura)

- **Feito:** `docs/roadmap/pacote-validacao/gerar_documentos.py` gera três documentos (Markdown e Word): plano de validação, especificação dos requisitos e relatório de testes do Acesso e assinatura (10 requisitos, 89 verificações). Os três entram no portal, em "Para começar".
- **No portal:** `/estudo/roadmap/valplano`, `/valespec` e `/valrelat`. A planilha em Excel não abre no portal (fica no repositório, em `pacote-validacao/`).
- **Atenção:** campos entre colchetes são da empresa; nada assinado; execuções do cliente: 0; limites e erros ainda sem classificação; o banco de teste em memória não é o do serviço real.

## 2026-12-09 · Claude · Fase 0 do pacote de validação (Acesso e assinatura)

- **Feito:** `docs/roadmap/pacote-validacao/gerar_pacote.py` lê os requisitos RF-ACE-001 a 010 e os testes etiquetados e gera `pacote-acesso-e-assinatura.xlsx` (Requisitos, Testes, Rastreabilidade, Execuções, Riscos, Fornecedor, Versões, Incidentes, Painel com fórmulas).
- **Conferido:** 10 requisitos e 89 verificações ligadas a eles (3, 3, 4, 9, 16, 16, 6, 9, 10, 13). Corrige a nota anterior: as 46 restantes dos 135 testes não têm requisito etiquetado.
- **Atenção:** a coluna "Tipo" dos testes (limite, erro, caminho normal) está "a classificar", sem palpite; a execução assinada pelo cliente só existirá com as telas. Faltam os documentos Word da fase 0.

## 2026-12-09 · Claude · Estudo: ferramentas de validação para o cliente

- **Pedido do responsável:** escrever o estudo de ferramentas para os clientes avaliarem o software (arts. 20 a 23 da IN 134/2022), em documento, planilha ou telas do portal, **com ferramentas para medir** as avaliações.
- **Feito:** `docs/roadmap/ferramentas-de-validacao-para-o-cliente.md` (site: `/estudo/roadmap/validacaocliente`): quem faz o quê (nós x cliente), três canais com **fonte única no portal**, abas da planilha, documentos, telas e regras de banco propostas, **10 indicadores com fórmula e meta proposta**, feedback do usuário por tela, fases (0 a 4) e 7 decisões para o responsável.
- **Achado útil:** `banco/testes/testes_login_seguranca.mjs` já etiqueta os testes por RF-ACE-001 a 010 (135 verificações no arquivo; a atribuição por bloco é aproximada, a conferir). Daí sai a primeira rastreabilidade por script.
- **Atenção:** nomes de tabelas e telas são provisórios; metas são padrões propostos; nada foi construído nem testado; banco não mudou. A ferramenta organiza a validação; **quem declara o sistema apto é a empresa**.

## 2026-12-09 · Claude · IN 134/2022 (sistemas computadorizados) contra o iLabs

- **Pedido do responsável:** ver se já tínhamos a IN 134/2022 e, depois, enviou o PDF. **Não tínhamos** em nenhum arquivo do projeto nem do legado. O Art. 7º que ele colou é dela.
- **Feito:** `docs/roadmap/in-134-2022-sistemas-computadorizados.md` (site: `/estudo/roadmap/in134`): os 48 artigos lidos (PDF em imagem) e comparados com o iLabs em 30 grupos: **2 Atende, 17 Em parte, 9 Falta, 2 Informativo**; prioridades e o que muda no que já fizemos. Aviso de atualização no fim de `cobertura-dos-fluxos-pela-norma.md`.
- **Principais lacunas (não achei nada documentado):** backup e restauração (arts. 30 e 45), avaliação de risco e pacote de validação (8, 9, 15 a 17), fornecedores e nuvem (11 a 14), incidentes do sistema (40), avaliação periódica (35), contingência (44), inventário (18), marca de dado alterado na impressão (32), delegação para liberar lote (43).
- **Atenção:** é comparação de **textos e desenho do banco**; nada foi testado contra a norma, e "Falta" quer dizer "não achei". A comparação com o Guia 33 não foi feita. O banco não mudou. O site da norma não abre a partir desta sessão; usei o PDF enviado.

## 2026-12-08 · Claude · Ajustes do responsável no cabeçalho e no Mapa de movimentação

- **Pedido do responsável (sobre o PDF do Mapa):** colocar a marca do logo; remover a célula com código e tipo ao lado do logo; centralizar o título; e retirar o que estava riscado de vermelho (filtros e aviso de período em aberto no cabeçalho, faixa de conferência, tabelas de saldo por situação e de exceções).
- **Feito:** cabeçalho padrão agora com três células simétricas (logo, título centralizado, referência); marca iLabPharma como logo de exemplo; código e versão só no rodapé; filtros registrados na emissão mas não impressos; Mapa sem conferência, saldo por situação e exceções (a conferência continua sendo feita pelo banco antes de emitir, sem aparecer impressa). Todos os PDFs de `docs/roadmap/modelos-de-relatorio/` foram regenerados e a especificação foi atualizada.
- **Atenção:** li o risco vermelho sobre os títulos das duas tabelas finais como "remover as duas"; se a intenção era só mexer nelas, é fácil restaurar. O saldo por situação (quarentena, reprovado, vencido) fica então **sem lugar no Mapa**: precisa de outro relatório (a proposta 5 da análise).

## 2026-12-08 · Claude · Cabeçalho e rodapé parametrizados dos relatórios

- **Pedido do responsável:** os cabeçalhos estavam cada um de um jeito; padronizar com parâmetros (título, período etc. mudam por relatório).
- **Feito (`docs/roadmap/modelos-de-relatorio/`):** `padrao-cabecalho-rodape.pdf` e `.md` (quatro origens da informação: sistema, definição do relatório, cadastro da empresa, escolha na emissão; modos de referência; regras de banco propostas); `cabecalho.cjs` e `definicoes/*.json` (uma definição por relatório); os PDFs do Mapa e da RM03 passam a ser **gerados** do padrão; `gerar.cjs` regenera tudo.
- **Atenção:** proposta a validar; **o banco não mudou** (cadastro de relatórios com versão e registro de emissão seriam migração nova, só depois da decisão). Definições do RC08 e do Relatório de endereços são exemplos, sem modelo de corpo.

## 2026-12-08 · Claude · Análise de relatórios e modelo do Mapa de movimentação (PDF)

- **Pedido do responsável:** analisar RM03, RC08 e o Mapa, ver se falta algum relatório e fazer o modelo do Mapa. **Decisão:** a faixa com dados da empresa **não entra por enquanto** (opção por tipo de relatório, desligada); o cabeçalho fica com **logo, identificação do relatório e emissão**.
- **Feito (`docs/roadmap/modelos-de-relatorio/`):** `analise-dos-relatorios.md` (RM03, Mapa, RC08, 7 propostas de relatórios que podem faltar); `mapa-movimentacao-modelo.pdf` (fonte `.html`): período e "posição em" com aviso de período aberto, colunas de **ajustes**, totais que **não somam unidades diferentes**, **conferência que fecha**, saldo **por situação** (disponível, quarentena, reprovado, vencido), tabela de **exceções** e nota do modelo; `rm03-modelo.pdf` atualizado (sem a faixa da empresa, assinaturas em branco). `gerar.cjs` regenera os PDFs (precisa do Playwright).
- **Atenção:** tudo é proposta a validar, com dados fictícios. A visão "por tipo de movimentação e conta contábil" (RC08) ainda **não tem modelo**. Quais das 7 propostas de relatório entram, o critério de custo (padrão proposto: custo médio) e o uso dos rótulos "estoque1" a "estoque6" do relatório antigo seguem **sem resposta**. Banco não mudou.

## 2026-12-08 · Claude · Modelo RM03: espaço para o logo da empresa

- **Pedido do responsável:** faltava um espaço para o logo. Incluído no canto superior esquerdo da faixa da empresa (até 30 × 18 mm); a página de nota informa que o logo vem do cadastro da empresa (imagem conferida pelo banco), é **opcional** e a troca fica no histórico. Arquivos: `docs/roadmap/modelos-de-relatorio/rm03-modelo.pdf` e `.html`.

## 2026-12-08 · Claude · Modelo de relatório (PDF) com cabeçalho padrão, a partir da RM03

- **Pedido do responsável:** organizar o layout dos relatórios, começando pela RM03 (relação mensal de medicamentos de controle especial), e pensar no cabeçalho de todos.
- **Feito:** `docs/roadmap/modelos-de-relatorio/rm03-modelo.pdf` (fonte `rm03-modelo.html`): três faixas (empresa, relatório, emissão no rodapé), tabela que cabe na página, assinaturas e uma página "Nota do modelo" com a origem de cada campo e o que acontece se faltar. **Todos os valores são fictícios** (em laranja).
- **Regras propostas (a validar):** o relatório só sai se o cadastro da empresa tiver razão social, CNPJ, AFE, licença, autorização especial e responsável técnico, sem vencimento; cada emissão fica registrada (quem, quando, filtros, versão) e o número vai no rodapé; período explícito, com aviso se não for mês fechado; formulário oficial mantém título, campos e colunas, e só acrescenta faixa de empresa e rodapé (**a confirmar** se a autoridade permite).
- **Atenção:** o rodapé do PDF numera também a página de nota ("1 de 2"); no relatório real só haverá a página do relatório. Não há mudança no banco; o cadastro de documentos da empresa (AFE, licença, AE com validade) e o registro de emissão seriam migração nova, depois da decisão.

## 2026-12-08 · Claude · Apostilas viram propostas nas fichas do iLabs (GED, 13a a 13e)

- **Decisão do responsável:** o portal existe para construir o iLabs e entender módulos, fluxos e regras; **não** se atualizam as páginas defasadas da versão Nova por causa das apostilas.
- **Feito (tudo em `docs/roadmap/`, só documentação):** nova ficha **12c, GED** (arquivos com tipo, modelo, SHA-256, versão, retirada sem quebrar vínculo, vínculo explícito com outros módulos); seção 7 em **13a** (matriz de competências, presença não é competência), **13b** (quatro medidas, matriz de risco configurável, fatos e hipóteses, 5W2H), **13c** (natureza da mudança, DQ/IQ/OQ/PQ, liberação por condições), **13d** (seis classificações, gravidade, percentual não substitui julgamento) e **13e** (vocabulário regulatório, prazo interno x regulatório, exigência técnica). Seção 8 no confronto registra isso.
- **Atenção:** tudo é **proposta a validar**, vinda de material **informativo**; o que depende da empresa ficou como parâmetro com padrão proposto. A apostila do Controle de Documentos é imagem (sem texto): li as páginas 3 a 10 como imagem; as rodadas que ela cita (CD-R03A/B) não estão no repositório. **Banco não mudou**; GED, matriz de competências e matriz de risco seriam migrações novas, só depois da decisão do responsável.
- **Para quem continuar:** validar os padrões da seção 3 da ficha 12c e as propostas das seções 7; depois, se o responsável aprovar, desenhar as tabelas (GED, competências, risco) numa migração própria.

## 2026-12-08 · Claude · Confronto das apostilas de GQ e Controle de Documentos com o portal

- **Pedido do responsável:** ver se as apostilas dos módulos ajudam e confrontá-las com o portal. Esclareceu que são **informativas**, para entender as funcionalidades; não são regra nem resultado de teste. Pediu "CQ e GQ", mas os arquivos são **GQ (30 páginas) e Controle de Documentos (13 páginas)**; não há apostila do CQ.
- **Entregue:** `docs/roadmap/confronto-apostilas-gq-e-documentos.md` (site: `/estudo/roadmap/apostilas`): o que são as apostilas (descrevem a versão Nova), o que bate com o portal, o que no portal está defasado, o que as apostilas ensinam e o portal ainda não tem (GED, 5 Porquês, Ishikawa, 5W2H, PDCA, matriz de risco, classificação das constatações, matriz de competências, vocabulário regulatório, estudo de caso integrado), observações de teste das apostilas ainda sem registro no portal e sugestões.
- **Achados sobre o próprio portal:** as páginas de menu de Desvios e de Mudanças (30/11) e o resumo do Controle de Documentos novo estão **defasadas** em relação ao diário de 02/12 (GQ com 39 telas reais; Controle de Documentos com 13 reais); há duas pastas de manuais de Desvios (`controle-de-desvio` e `controle-de-desvios`); a numeração GQ-01 a GQ-40 da apostila só coincide com a do portal nas telas 12 a 25.
- **Atenção:** comparei **textos**; nada foi testado. As apostilas citam rodadas (CD-R03A/B, CD-R04A, GQ-R02A/B/C) que **não estão no repositório do portal**, então as observações de teste delas não puderam ser conferidas. Uma busca ampla ("0 meses") deu um falso acerto e foi corrigida antes de publicar. Nada no portal do legado foi alterado.
- **Para quem continuar:** o responsável decide o que adotar (atualizar as páginas defasadas do portal; quais conceitos entram nas fichas 13b a 13e e numa ficha nova de GED; pedir os resultados das rodadas citadas).

## 2026-12-04 (5) · Claude · Roteiro de telas e fichas atualizados para o Material único

- **Pedido do responsável:** "ok" ao item "atualizar o roteiro de telas e as fichas que citam Item, Produto e Insumo". Alcance do iLabs: **todos os módulos** (confirmado pelo responsável em 04/12).
- **Feito:** (1) `cadastros-globais.csv`, coluna "No iLabs hoje": Item/material e Classificação do material viram "Banco feito (migração 24, aplicada em 04/12/2026); sem tela"; Registro ANVISA "banco feito no medicamento"; DCB, substância controlada, apresentação/embalagem, conservação, destinação e forma/via/classe viram "Parcial" (texto ou marca no material, sem lista de apoio); `ordem-de-cadastro.csv` e `dependencias.json` regerados com `dependencias.py` (a linha fixa do Produto também mudou no gerador). (2) `ordem-de-cadastro.md`: aviso de que Item e Produto passam a ser um só; Produto vira a extensão Medicamento. (3) `roadmap-de-telas.md`: Onda 1 com o **Material** (substitui Item, Produto, 3 Insumos, Item de análise e Tipo de material) e a classificação com 6 cadastros. (4) `telas-do-legado-para-o-novo.csv`: 5 linhas (Item e as 4 classificações). (5) `glossario.md`: "Material" no lugar de "Item". (6) Nota padrão de 04/12/2026 em **24 fichas** de fluxo que falam de Item, Produto ou Insumo (todas as que citam 4 vezes ou mais): onde diz Item, Produto, Insumo ou Item de análise, leia Material.
- **Atenção:** o texto interno das fichas **não foi reescrito** (só a nota no alto; a coluna "Onde no sistema" continua com os nomes do legado, de propósito). Os Words das fichas e do estudo **não foram regerados**. A planilha de telas (`telas-do-legado-para-o-novo.csv`) continua cobrindo só as telas dos cinco módulos do IVB: **as telas da Produção, Comercial, Rastreabilidade e OPE ainda não estão na planilha** (o aviso de 18/11 diz que o iLabs tem nove módulos, mas a classificação das telas desses quatro nunca foi feita). `dependencias.json` mudou também na ordem de listas (o gerador não é determinístico), sem mudança de conteúdo além do texto "No iLabs hoje".
- **Para quem continuar:** classificar as telas da Produção, Comercial, Rastreabilidade e OPE na planilha (nova rodada de estudo); regerar os Words quando o responsável pedir; construir a tela Material de verdade.

## 2026-12-04 (4) · Claude · Migração 24 (cadastro único de material) APLICADA no Supabase

- **Autorização do responsável:** "sim" (04/12/2026), à pergunta direta "você autoriza aplicar a migração 24 no Supabase?", depois dos testes verdes (1112 de 1112).
- **Antes:** conferi o banco real (só leitura). As três funções genéricas que a migração reescreve estavam idênticas às que o arquivo mantém; 0 materiais, 0 pessoas jurídicas, 1 empresa; nada do material existia; funções-base presentes. Migrações 3 a 7 e outras não aparecem no registro do Supabase (foram aplicadas pelo painel), mas os objetos de que a 24 depende existiam.
- **Aplicada** pela ferramenta de migração (`material_cadastro_unico`), sem erro. O texto aplicado tem os mesmos comandos do arquivo, **sem os comentários** e com o cabeçalho trocado; o arquivo do repositório não foi editado (continua com "NÃO APLICADA" no cabeçalho, porque migração aplicada não se edita).
- **Depois:** RLS nas 5 tabelas novas e em todas as do `ilab`; 30 gatilhos nas tabelas novas; `materiais` com 35 colunas; função do catálogo e perfil Administrador; permissões iguais às dos testes (só `gtin_valido` entra entre as funções chamáveis por quem está logado; visitante só `consultar_convite`; sem exclusão física); `gtin_valido` confere. Avisos de segurança: só os já conhecidos, nenhum novo. Registro em `banco/execucao/2026-12-04-migracao-24/resultado.md`.
- **Atenção:** as regras de gravação foram provadas só nos testes locais; **nenhum dado de teste foi criado no banco real** (continua com 0 materiais). Um ajuste nas decisões do cadastro único agora vira uma migração nova. O responsável ainda não viu a tela do protótipo (informou em 04/12).
- **Para quem continuar:** o responsável vê o protótipo ("Ver na prática" em `/estudo/roadmap/material`) e confirma ou corrige as decisões; depois atualizar o roteiro de telas e as fichas que citam Item, Produto e Insumo (pedido "ok" do responsável); a tela Material de verdade vem com o módulo de cadastros.

## 2026-12-04 (3) · Claude · Protótipo clicável do cadastro único de material ("Ver na prática")

- **Pedido do responsável:** "pode seguir" depois da migração 24. Entendido como o próximo passo (protótipo da tela Material). **A aplicação da migração no Supabase NÃO foi feita**: a regra do projeto exige autorização explícita do responsável para isso e "pode seguir" a uma pergunta de várias partes não foi tomada como essa autorização.
- **Entregue:** nova prática `material` em `app/src/app/estudo/pratica.dados.ts` (7 passos: classificação em árvore; material com núcleo e controles em **abas**; insumo farmacêutico; fornecedor e fabricante; medicamento com registro, validade e GTIN em abas; alerta de vencimento do registro; o que muda depois do primeiro uso) e **abas acessíveis** no componente (`estudo-pratica.ts`: `role=tablist`, setas, Home e End, só a aba aberta no Tab). Botão "Ver na prática" na página `/estudo/roadmap/material`. Dados inventados; nada é gravado; as regras são as da migração 24.
- **Testes:** 316 do app passam (9 novos: dados, abas, teclado, foco, acessibilidade) e um e2e novo no `estudo.spec.ts` (5 passam). Conferi a tela com captura do navegador.
- **Atenção:** a base na norma só está citada no passo dos controles (IN 139/2022, art. 10, lida pelas perguntas e respostas da ANVISA, não pelo texto integral); nos demais passos a tela diz "ainda não identificada". O passo "Depois do primeiro uso" fala de lote, que ainda não existe no banco do iLabs: o texto avisa isso.
- **Para quem continuar:** autorização do responsável para aplicar a migração 24; depois atualizar o roteiro de telas e as fichas que citam Item, Produto e Insumo.

## 2026-12-04 (2) · Claude · Migração 24: cadastro único de material no banco (não aplicada)

- **Pedido do responsável:** "pode seguir" depois da proposta do cadastro único de material. As decisões 3 a 10 foram seguidas como padrão.
- **Entregue:** `banco/migracoes/20261204090000_material_cadastro_unico.sql` (**não aplicada**) e `banco/testes/testes_material_cadastro_unico.mjs` (91 testes). Estende `ilab.materiais` (núcleo completo, um só conjunto de controles, tipo "material de apoio") e cria `classificacoes_material` (árvore de até 4 níveis), `materiais_insumo`, `materiais_medicamento`, `materiais_embalagem` e `materiais_fornecedores`, tudo com RLS por empresa, situação em três valores, motivo na alteração e auditoria (migrações 9 e 10). Regras no banco: o tipo define a extensão; insumo ativo exige DCB; medicamento exige registro ou notificação simplificada e **não aceita registro vencido**; GTIN com dígito verificador; estoque mínimo não passa do máximo; material usado não muda de tipo nem de controle de lote e validade; fornecedor só com o papel; `ilab.registros_a_vencer(dias)`.
- **Testes:** 1112 passam (1021 anteriores + 91 novos), 0 falham. Duas listas de guarda de `testes_login_seguranca.mjs` foram atualizadas de propósito (12 para 17 tabelas graváveis; a função pura `gtin_valido` entra entre as chamáveis por quem está logado). Conferi que cada recusa acontece pelo motivo certo.
- **Atenção:** nada foi aplicado no Supabase (regra do projeto: só com autorização). As três funções genéricas (`funcao_do_cadastro`, `colunas_editaveis`, `contar_usos`) são reescritas por inteiro em cada migração: o texto vigente foi mantido (inclusive `kb_documentos`) e só as linhas novas foram acrescentadas; quem criar a próxima migração precisa partir desta versão. Não há lote no banco do iLabs ainda: a regra "usado não muda de tipo" foi testada com uma tabela de teste que aponta para o material. `app/src/tipos-do-banco.ts` **foi regerado** a partir das migrações locais (`npm run tipos`): a conferência do CI (`tipos:conferir`) exige o arquivo em dia com `banco/migracoes` mesmo antes de aplicar; só acréscimos (304 linhas). Eu tinha deixado de regerar na primeira tentativa e o CI barrou. O README do banco continua desatualizado em outros pontos (só acrescentei a linha desta migração).
- **Para quem continuar:** autorização do responsável para aplicar; depois regerar os tipos do banco, o protótipo da tela Material e a atualização das fichas que citam Item, Produto e Insumo.

## 2026-12-04 · Claude · Cadastro único de material (proposta para enxugar as telas)

- **Pedido do responsável:** voltar a construir o iLabs; ter **um só cadastro de produto** e enxugar as telas espalhadas pelos módulos. Esclareceu que no iLabs o alcance é **todos os módulos** (não só os cinco do IVB).
- **Entregue:** `docs/roadmap/cadastro-unico-de-material.md` (site: `/estudo/roadmap/material`): 20 cadastros de produto, item e material em 4 módulos (Estoque 9, Produção 8, CQ 2, GQ 1), contados nas tabelas do legado; Comercial, Rastreabilidade e OPE só consomem ou copiam o produto. Proposta: **Material** no Principal (núcleo, controles num só conjunto, extensões Insumo, Medicamento e Embalagem), **20 cadastros viram 3 telas** (Material com abas, Classificação em árvore, lista de apoio), 8 regras para o banco e 10 decisões com padrão proposto. Dois diagramas (`cadastro-unico-hoje`, `cadastro-unico-proposta`).
- **Achados com número:** Diversos e Produção repetem 11 campos (9 controles) e 8 dos 9 têm par no Item (pelos nomes, a confirmar nas telas); registro ANVISA em três lugares; Rastreabilidade copia o produto no pedido de IUM; GTIN não aparece no cadastro de Produto da Produção (a confirmar onde nasce).
- **Atenção:** nada de banco ou tela mudou. Não vi dados cadastrados nem abri as telas uma a uma. Contagem de **telas** exata ainda deve ser conferida contra o menu do legado. Kits já estava removido do iLabs. A decisão 1 (um só cadastro) foi confirmada pelo responsável; as decisões 3 a 8 aguardam validação.
- **Para quem continuar:** validar com o responsável; depois desenhar o modelo do Material no banco (migração nova, RLS por empresa, histórico) e o protótipo clicável da tela; atualizar `roadmap-de-telas` e as fichas que citam Item, Produto e Insumo.

## 2026-11-30 · Claude · Roteiro de teste do fluxo P1 (contexto, fluxo e passo a passo)

- **Pedido do responsável:** criar um documento com o contexto, o passo a passo e o fluxo.
- **Entendimento:** é o **roteiro de execução** do fluxo, no formato que o legado já usa: contexto (para quem é, onde roda, quem testa, o que já se sabe, como classificar), **o fluxo (diagrama)** e **passo a passo por etapa** (o que fazer, o que deve aparecer, caso do plano, o que registrar), com a tabela de resultados no fim.
- **Entregue:** `docs/roadmap/roteiro-de-teste-p1-acesso-e-assinatura.md` (site: `/estudo/roadmap/roteirop1`) e o Word `iLabs - Roteiro de teste P1 acesso e assinatura.docx` (13 páginas). Segue as **9 etapas da ficha P1** com 61 passos; cada passo cita o caso `RG-PRI` (regressão da versão nova) e `CT-PRI` (plano do legado). As etapas que a ficha pede e a versão nova provavelmente não tem (cadastro da empresa, convite com link, duas etapas, "esqueci a senha", janela de assinatura) viram passos de **procurar e registrar "Não existe na versão nova"**.
- **Regras para o robô, no roteiro:** nenhuma senha, token ou endereço de servidor em arquivo ou captura (a senha provisória que aparecer **não é copiada**); `t.admin` só administra e nunca tem a senha trocada; teste que não roda vira registro (erro exato, uma repetição, Bloqueado); dados de teste ficam no ambiente.
- **Base:** o plano de regressão e os manuais por tela da versão nova (legado), as 4 rodadas já feitas (37 defeitos) e a ficha P1. Os resultados antigos **não foram reconferidos** aqui.
- **Ferramenta:** `montar-word.py --md <arquivo>` gera o Word de um único documento.
- **Próxima etapa:** definir onde os robôs gravam os resultados; escrever o **prompt do robô** que executa este roteiro (arquivo `PROMPT-*.md`); fazer o roteiro da ficha P2 e dos fluxos de Estoque, CQ e GQ; escrever as fichas N1 a N6.

## 2026-11-30 · Claude · Fichas do Principal (P1 e P2) e decisões sobre os testes

- **Decisões do responsável:** (1) escrever as fichas dos fluxos de **prioridade Alta** (N1 a N6, P1 e P2); (2) os robôs testam no **ambiente de testes da versão nova** (o LabMedSys atualizado, que só abre pela VPN); (3) começar pelo início, **pelo fluxo e não pelo módulo**: Principal primeiro; depois Estoque, CQ e GQ.
- **Entregue:** as duas primeiras fichas novas, do **Principal**: **P1 · Acesso e assinatura** (`fluxo-p1-acesso-e-assinatura.md`: cadastrar a empresa, convidar, entrar, duas etapas, senha, perfis e permissões, dar e tirar acesso, assinar, acessos e auditoria) e **P2 · Cadastros-base e ordem de cadastro** (`fluxo-p2-cadastros-base.md`: listas de apoio, estrutura organizacional, profissionais, empresas, locais do estoque, material e produto, equipamentos, inativar e carga inicial). Cada uma com diagrama, tabela etapa a etapa, falhas do sistema atual com o achado de origem e **perguntas a validar**.
- **Seção nova, base dos testes:** as duas fichas terminam com **"Casos de teste do fluxo"** (etapa a etapa, com os casos `CT-PRI` do plano do legado e o que cada teste confirma). É o formato que os robôs vão executar; as demais fichas ainda não têm essa seção.
- **Geradores:** as duas fichas entraram nas listas do estudo, nas perguntas a validar e na classificação: **233 perguntas classificadas** (70 A, 117 B, 8 C, 29 D, 9 decididas). O Guia do analista e o texto do Word foram atualizados (32 fichas, 233 perguntas).
- **Restam para escrever (prioridade Alta):** N1 reclamações e desvios do mercado, N2 execução do recolhimento, N3 sistema da qualidade, N4 revisão periódica do produto, N5 validação e revalidação, N6 reagentes, padrões e meios de cultura.
- **Limite:** os casos de teste vêm do plano do legado e os resultados dele não foram reconferidos aqui; nenhuma tela foi testada nesta rodada.
- **Próxima etapa:** escrever as fichas N1 a N6; acrescentar a seção "Casos de teste do fluxo" às fichas existentes; depois, os prompts dos robôs (`PROMPT-*.md`), um por fluxo, começando por P1 e P2.

## 2026-11-30 · Claude · Cobertura dos fluxos pela norma (todos os módulos)

- **Pedido do responsável:** atacar os fluxos de todos os módulos; depois, preparar prompts para os robôs de teste executarem **exatamente** os fluxos criados e realizar os testes seguindo os fluxos.
- **Entregue:** `docs/roadmap/cobertura-dos-fluxos-pela-norma.md` (site: `/estudo/roadmap/cobertura`, grupo "Para começar"). Mapa de **todos os capítulos da RDC 658/2022** contra as 30 fichas: de 34 linhas, **14 cobertas, 9 em parte, 10 lacunas e 1 fora do escopo do sistema** (estimativa a conferir: olhei título, escopo e palavras-chave das fichas, não reli cada uma).
- **Fluxos novos propostos (prioridade é proposta):** **Alta** N1 reclamações e desvios do mercado (arts. 319 a 342), N2 execução do recolhimento (343 a 360), N3 sistema da qualidade e revisão pela direção, N4 revisão periódica do produto, N5 validação e revalidação, N6 reagentes, padrões e meios de cultura; **Média** N7 a N13; **Baixa** N14 e N15; mais P1 e P2 (fichas do Principal: acesso e assinatura; cadastros-base).
- **Leitura da norma:** li o assunto de cada artigo da RDC 658/2022 (texto em inglês); os artigos de reclamação, recolhimento, laboratório, contaminação cruzada, higiene e embalagem foram lidos só no começo do texto.
- **Mudança de ferramenta:** o servidor GitHub antigo saiu do ar; PRs e checagens agora passam por `gh api` (REST).
- **Perguntas ao responsável:** quais fluxos novos viram ficha; onde os robôs testam (sistema atual, versão nova ou iLabs); quantos fluxos por rodada.
- **Próxima etapa:** com as respostas, escrever as fichas novas e depois os prompts dos robôs (arquivos `PROMPT-*.md`), um por fluxo ou módulo.

## 2026-11-30 · Claude · Capítulo "A GQ na indústria e o que a ANVISA exige"

- **Pedido do responsável:** incluir no Word da Garantia da Qualidade o resumo do que representa ter um módulo desse na indústria de medicamentos e o que a ANVISA exige.
- **Entregue:** `docs/roadmap/gq-na-industria-e-a-anvisa.md` (site: `/estudo/roadmap/gqindustria`, grupo Garantia da Qualidade), primeiro capítulo do Word (v0.2, 101 páginas). Seis partes: o que é a GQ numa fábrica (RDC 658/2022, arts. 5º a 11, 29 a 35); o que representa ter o módulo; **tabela com 14 temas** (o que a norma pede, artigos, o que o módulo faz, se o estudo cobre); o fato de o próprio sistema ser regulado (Guia 33/2020: categoria 5, ciclo de vida, trilha, assinatura, segurança); resumo de nove garantias; lacunas.
- **Lacunas encontradas e registradas no capítulo:** o estudo **não tem ficha** para manual da qualidade e revisão pela direção (arts. 9º a 11, 31 e 32), **revisão periódica do produto** (arts. 15 a 20), **gestão de risco da qualidade** (arts. 21 e 22) e **reclamações** (arts. 319 a 321); recolhimento, terceirização e validação aparecem **em parte**.
- **Conferência:** li no texto da RDC 658/2022 os arts. 4º a 12, 14 a 22, 29 a 40, 119, 121, 122, 124, 125, 175 a 177, 298 a 300, 303 a 308, 319 a 321, 332, 340, 341, 343, 344 e 361 a 366 (alguns lidos só no começo do texto), e no Guia 33 os itens 7.3.4, 9.3.2.3 e 11.12. Os arts. 322 a 342 e 345 a 360 **não foram lidos**.
- **Limites:** texto em inglês (o original em português vale); não é parecer de especialista em regulatório.
- **Próxima etapa:** o responsável decide se faz ficha para as quatro lacunas; depois, replicar o modelo de documento nos outros módulos.

## 2026-11-27 · Claude · Teste: Word do módulo Garantia da Qualidade

- **Pedido do responsável:** um teste: reunir tudo o que temos do módulo Garantia da Qualidade em um Word chamado "Garantia da Qualidade".
- **Entregue:** `Garantia da Qualidade.docx` (96 páginas, 10 figuras), com: como ler; para que serve a GQ e o que a ANVISA espera (resumo, trechos da norma sobre treinamento, desvios e CAPA, mudanças, autoinspeção, registro do produto, assinatura); a GQ e os outros módulos; **os cinco fluxos (13a a 13e)** com diagramas; **as cinco telas de exemplo**; **permissões** (matriz da GQ, os 22 perfis do banco e a matriz tela por tela dos níveis do sistema atual); **as 37 perguntas classificadas e a pauta da reunião com a Qualidade**; as cinco etapas do roteiro de implantação; anexos (textos oficiais lidos, glossário, decisões que citam a GQ).
- **Como foi feito:** `montar-word.py --modulo gq` reaproveita o gerador e as tabelas do estudo completo; as telas de exemplo vêm de `exportar-praticas.mjs <saida> "Garantia da Qualidade"`. Nada digitado à mão: tudo é extraído dos documentos. O `.docx` não vai para o git.
- **Fora do documento:** a análise do **sistema atual** (LabMedSys) sobre a GQ, que está no repositório do legado (regras de negócio, matriz de permissões, achados, conformidade, testes, dossiê e manual). Não foi incluída porque é do legado.
- **Próxima etapa:** o responsável avalia o teste (estrutura, o que entra e o que sai); se servir, o mesmo modelo vale para os outros módulos.

## 2026-11-26 · Claude · Matriz de permissões em Excel

- **Pedido do responsável:** só a parte de permissões, em Excel.
- **Entregue:** planilha `iLabs - Matriz de permissões.xlsx` com 7 abas: Leia-me; **Matriz por módulo** (54 ações dos cinco módulos, com filtro e as colunas em branco "Situação" e "Observação do responsável" para a revisão); Papéis (os 22 perfis do banco); Níveis da GQ; Segregação de funções (10 pares); Regras para todos; Pontos a validar (8).
- **Como gerar de novo:** `python3 docs/roadmap/ferramentas/gerar-matriz-excel.py <saida.xlsx>`. A planilha é lida do documento `matriz-de-permissoes-ilabs.md` (a fonte); nada é digitado à mão, e as contagens batem com o documento. O `.xlsx` não vai para o git.
- **Limites:** os mesmos do documento da matriz (modelo proposto, base na norma conferida no texto em inglês, nada validado por quem opera uma fábrica).

## 2026-11-26 · Claude · Matriz de permissões do iLabs; Word v0.5

- **Pergunta do responsável:** não tínhamos feito um documento com as permissões, as funções e os níveis? **Resposta:** havia "Funções do profissional" (o que cada função autoriza no sistema atual e os níveis 1, 2 e 3 da GQ), as matrizes por módulo no repositório do legado e o desenho "Segurança e acesso"; **faltava a matriz do iLabs**, e as matrizes do legado e "Segurança e acesso" não estavam no Word.
- **Entregue:** `docs/roadmap/matriz-de-permissoes-ilabs.md` (site: `/estudo/roadmap/matriz`, grupo Cadastros): como o acesso funciona (decisões de 02, 05 e 06/11/2026), regras para todos, **segregação de funções** (quem não pode ser a mesma pessoa), os **22 perfis de teste que já estão no banco** com os seis tipos de assinatura, a tradução dos **níveis da GQ** para esses papéis, e a **matriz por módulo** (Principal, Estoque, CQ, GQ e Controle de Documentos) com base na norma e o que o banco confere.
- **Word v0.5** (382 páginas): capítulos novos "Matriz de permissões do iLabs" e "Segurança e acesso" (com aviso de que o texto é de 02 a 05/11), além do capítulo das telas de exemplo com as 21 bases novas.
- **Pontos para validar:** nomes e número de papéis; níveis da GQ; empresa pequena (exceção à regra de que ninguém aprova o que elaborou); 2FA para administradores; aprovação da versão da regra do CQ; administrador sem poder de aprovar; funções da cadeia do lote (conferente, autorizador etc.) ainda não existem nos perfis de teste.
- **Limites:** a coluna "Base na norma" cita artigos conferidos no texto em inglês da RDC 658/2022; o que é "proposta do iLabs" não é exigência da ANVISA; nada foi validado por quem opera uma fábrica.

## 2026-11-26 · Claude · Lacunas de "Base na norma" fechadas nos cinco módulos

- **Pedido do responsável:** seguir.
- **O que fiz:** dos 151 passos das telas de exemplo, 25 estavam sem artigo. Procurei apoio no texto da RDC 658/2022 e no Guia 33/2020 e **preenchi 21**: arts. 29 (organograma), 43 (registros de treinamento), 124 e 125 (rastreabilidade e alterações), 179, 247, 284 e 286, 332 V, 362 e 8º XII/XIII, e o item 11.12 do Guia 33 (lista de pessoas autorizadas). **Restam 4 sem artigo identificado:** etiqueta (laudo), boletim e etiqueta (água e ambiente), impedir movimentação simultânea e cadastrar o processo regulatório; a tela continua dizendo isso.
- **Limite:** os artigos foram conferidos por mim no texto em inglês; a revisão por especialista em regulatório continua pendente.
- **Próxima etapa:** gerar o Word v0.5 com essas bases (quando o responsável quiser) ou voltar aos módulos fora de foco.

## 2026-11-26 · Claude · Word v0.4: telas de exemplo dos cinco módulos

- **Pedido do responsável:** seguir, levando as telas de exemplo para o Word.
- **Entregue:** novo capítulo **"Telas de exemplo: a teoria aplicada, passo a passo"** (capítulo 17 do Word, cerca de 110 páginas): **18 práticas** (Principal, Estoque, Controle da Qualidade, Garantia da Qualidade e Controle de Documentos), cada passo com tela, quem faz, o que o banco garante, **base na norma**, **integrações** e "tentar errar". O Word passou de 340 para 366 páginas.
- **Como gerar de novo:** `node docs/roadmap/ferramentas/exportar-praticas.mjs <saida.md>` lê a fonte das telas (`app/src/app/estudo/pratica.dados.ts`) e `montar-word.py --praticas <saida.md>` as inclui. Nada é copiado à mão: ao mudar a fonte, gera-se de novo. O `.docx` não vai para o git.
- **Limites:** os mesmos das telas (modelo ideal proposto, dados fictícios, não validado por quem opera uma fábrica). Produção, Comercial, Rastreabilidade, OPE e Inventário continuam sem telas de exemplo, como combinado.
- **Próxima etapa:** o responsável revisa o Word (capítulo 17 e a coluna "Base na norma"); depois, decidir se volta ao foco nos demais módulos.

## 2026-11-26 · Claude · Artigos citados conferidos no texto da RDC 658/2022

- **Pedido do responsável:** seguir (conferência dos artigos dos cinco módulos). **Nota:** as duas entradas anteriores de hoje saíram datadas 27 e 28/11 por engano; foram corrigidas para 26/11.
- **O que fiz:** abri o texto da RDC 658/2022 (tradução oficial em inglês, cópia no repositório do legado) e o Guia 33/2020 e conferi cada artigo citado nas telas "Na prática" e na classificação das perguntas.
- **Resultado:** a maioria confere. **Corrigi 26 textos de "Base na norma"** e 8 linhas da classificação: arts. 137, 220, 8º VI, 8º XV, 283, 365, 366 e 332 não diziam o que se atribuía; esses pontos agora aparecem como **proposta do iLabs**. O item 11.12 do Guia 33 é segurança do sistema; assinatura eletrônica e registros estão no 9.8.1.3.9 e 11.14.
- **Limite:** texto em inglês (o original em português vale) e conferência feita por mim, não por especialista em regulatório.
- **Próxima etapa:** o responsável revisa; depois, as telas de exemplo no Word.

## 2026-11-26 · Claude · Foco em cinco módulos: base na norma e integrações em todas as telas de exemplo; prática do Principal

- **Pedido do responsável:** focar em **Principal, Estoque, Controle da Qualidade, Garantia da Qualidade e Controle de Documentos**; as telas de exemplo devem trazer as normas da ANVISA e as integrações.
- **Entregue:** os **133 passos** das 16 práticas desses módulos (fichas 2 a 8, 11a, 11b, 12a, 12b, 13a a 13e) ganharam **"Integra com"**; **"Base na norma"** foi preenchida onde o artigo está na classificação das perguntas (RDC 658/2022; IN 139/2022 e RDC 753/2022 marcadas como lidas só pela orientação da ANVISA ou pela tradução). Onde não há artigo identificado, a tela diz isso. Nova prática do **Principal** (ficha "Ordem de cadastro", 9 passos): ordem de cadastro, funções e perfis, profissional, estrutura organizacional, empresa, almoxarifado, material, equipamento e assinatura com histórico. Endereço: `/estudo/pratica/principal`.
- **Fora de foco por ora:** Produção, Comercial, Rastreabilidade, OPE e Inventário (sem telas de exemplo ainda).
- **Limites:** os artigos vêm da classificação das perguntas e não foram conferidos de novo um a um no texto da norma; a etiqueta "Base na norma" não substitui a conferência do analista. Passos sem artigo identificado: inspeção do veículo, programar amostragem, etiqueta, saída avulsa, entre outros.
- **Próxima etapa:** o responsável revisa a coluna "Base na norma" dos cinco módulos; conferir artigos duvidosos no texto da RDC 658/2022; depois, o Word com as telas de exemplo.

## 2026-11-26 · Claude · "Na prática": base na norma e integrações em cada passo (piloto na ficha 1)

- **Pedido do responsável:** as telas de exemplo restantes não podem deixar de fora **as normas da ANVISA** nem **as integrações entre módulos**.
- **Entregue:** cada passo ganhou duas linhas, **"Base na norma"** (artigo da RDC 658/2022 quando identificado; senão, aviso de que ainda não foi identificado e que vale como proposta) e **"Integra com"** (quais módulos conversam). **Piloto completo na ficha 1** (9 passos), com artigos tirados da classificação das perguntas (arts. 8º XV, 110, 119, 124, 125, 157, 179, 189 e 245). Nas demais telas aparece o aviso "ainda não identificada" até serem preenchidas.
- **Honestidade:** a RDC 658/2022 foi lida; a IN 139/2022, a RDC 430/2020 e a RDC 625/2022 não foram lidas por inteiro. Onde só há a orientação da ANVISA, a tela deve dizer isso.
- **Próxima etapa:** preencher base e integrações nas práticas já feitas (fichas 2 a 8, 11, 12 e 13) e já fazer assim nas novas (Produção, Comercial, Rastreabilidade, OPE e Inventário).

## 2026-11-26 · Claude · "Na prática": Controle de Documentos (12a e 12b) e aviso sobre o que é norma

- **Pergunta do responsável:** as telas de exemplo mostram o ideal conforme as normas da ANVISA? **Resposta registrada:** mostram o **modelo ideal proposto pelo iLabs**, que corrige as falhas do legado; **nem tudo é exigência da ANVISA** (na classificação das 219 perguntas, 70 são "a norma manda" e 109 são parâmetro da empresa), vários textos de norma ainda não foram lidos por inteiro e **nada foi validado por quem opera uma fábrica**. O aviso no alto de cada página "Na prática" agora diz isso.
- **Entregue:** duas práticas: **ciclo do documento** (12a, 9 passos) e **cópias, externo e legado** (12b, 9 passos). Endereços: `/estudo/pratica/ciclo-documento` e `/estudo/pratica/copias-externo-legado`.
- **Próxima etapa:** Produção (14a a 14e), Comercial (15a a 15c), Rastreabilidade (16a, 16b), OPE (17) e Inventário (10).

## 2026-11-26 · Claude · "Na prática": Garantia da Qualidade (13a a 13e)

- **Pedido do responsável:** seguir, na Garantia da Qualidade.
- **Entregue:** cinco práticas: **treinamento** (13a, 9 passos), **desvios e CAPA** (13b, 10), **controle de mudanças** (13c, 10), **autoinspeção e auditoria** (13d, 9) e **assuntos regulatórios** (13e, 9). Endereços: `/estudo/pratica/treinamento`, `desvios-capa`, `mudancas`, `auditoria`, `regulatorio`. As cinco fichas ganharam o botão "Ver na prática".
- **Ligações mostradas:** treinamento vencido bloqueia a tarefa no Estoque, Produção e CQ; desvio com lote retém o lote; mudança regulatória abre obrigação em Assuntos Regulatórios; auditoria "não conforme" abre desvio; registro vencido bloqueia produção, expedição e venda.
- **Limites:** dados inventados, mensagens à mão, nenhuma regra no front. Notas mínimas, prazos e frequências nos exemplos são parâmetros da empresa. O item da norma citado no roteiro de auditoria é só exemplo.
- **Próxima etapa:** Controle de Documentos (12a, 12b), Produção (14a a 14e), Comercial (15a a 15c), Rastreabilidade (16a, 16b) e OPE (17), além do Inventário (10).

## 2026-11-25 · Claude · "Na prática": Controle da Qualidade (11a e 11b)

- **Pedido do responsável:** seguir, no Controle da Qualidade.
- **Entregue:** duas práticas: **água e ambiente** (ficha 11a, 8 passos: ponto e sala, agenda de coleta, amostragem com condições da sala, resultado contra limites de alerta e de ação, laudo, boletim, autorização da Produção, cancelamento) e **estabilidade** (ficha 11b, 8 passos: protocolo, nova versão, abertura do estudo, análise de cada tempo, interrupção, conclusão, relatório, resultado fora da especificação). Endereços: `/estudo/pratica/agua-ambiente` e `/estudo/pratica/estabilidade`. As fichas ganharam o botão.
- **Observação:** o roteiro de análise e laudo do CQ (ficha 3) já tinha prática desde 23/11.
- **Limites:** dados inventados, mensagens à mão, nenhuma regra no front. Valores como "limite de ação 10" e "frequência semanal" são exemplos; na vida real são parâmetros da empresa.
- **Próxima etapa:** Garantia da Qualidade (13a a 13e), depois Controle de Documentos, Produção, Comercial e Rastreabilidade.

## 2026-11-24 · Claude · "Na prática": fluxos 4, 5, 7 e 8 (Estoque completo)

- **Pedido do responsável:** seguir. Com estes, **todo o Estoque** (fichas 1 a 8) tem telas de exemplo.
- **Entregue:** quatro novas práticas: **reprovado, reanálise e revalidação** (ficha 4, 7 passos), **movimentação interna** (ficha 5, 8 passos), **amostras do CQ** (ficha 7, 6 passos) e **devolução e entradas** (ficha 8, 7 passos). Endereços: `/estudo/pratica/reprovado-reanalise`, `movimentacao`, `amostras-cq`, `devolucao-entradas`. As fichas ganharam o botão "Ver na prática".
- **Norma aplicada:** na prática da ficha 7, a quantidade mínima da amostra (duas análises completas) e o prazo mínimo de guarda vêm da IN 139/2022, lida pela orientação da ANVISA (texto integral ainda não lido).
- **Limites:** dados inventados, mensagens escritas à mão, nenhuma regra no front.
- **Próxima etapa:** Controle da Qualidade, Garantia da Qualidade e os outros módulos, na mesma ordem das fichas; ou as telas também no Word.

## 2026-11-23 · Claude · "Na prática": fluxos 2, 3 e 6

- **Pedido do responsável:** seguir com os outros fluxos (o botão da ficha 1 apareceu depois de limpar o cache do navegador).
- **Entregue:** três novas telas de exemplo, no mesmo formato da primeira: **fornecedor e compra** (ficha 2, 8 passos), **regras do laboratório, análise e laudo** (ficha 3, 9 passos) e **pedir, separar e entregar o material** (ficha 6, 7 passos). Cada ficha ganhou o botão "Ver na prática". Endereços: `/estudo/pratica/fornecedor`, `/estudo/pratica/laudo`, `/estudo/pratica/pedido-material`.
- **Decisão aplicada:** na separação (ficha 6), o lote que vence primeiro é **sugerido, não obrigatório**: escolher outro é livre e fica registrado; a justificativa assinada é um parâmetro da empresa.
- **Limites:** dados inventados, mensagens escritas à mão, nenhuma regra no front. Os dados ficam em `app/src/app/estudo/pratica.dados.ts`.
- **Próxima etapa:** o responsável vê os quatro fluxos; depois, fichas 4, 5, 7 e 8 (Estoque) ou, se preferir, as telas também no Word.

## 2026-11-23 · Claude · "Na prática": telas de exemplo clicáveis ao lado da teoria

- **Pedido do responsável:** ver a teoria aplicada nas telas, para entender melhor. Escolheu **protótipos clicáveis no site**.
- **Entregue:** página **Na prática** (`/estudo/pratica` e `/estudo/pratica/recebimento`). Primeiro fluxo: **recebimento e quarentena** (ficha 1), em 9 passos (inspeção do veículo até a liberação), cada um com a tela de exemplo, quem faz, a situação do lote, **o que o banco garante** e o botão **"Tentar errar"**, que mostra a recusa. A ficha 1 ganhou o botão "Ver na prática".
- **Limites:** dados **inventados**; nada é gravado; as mensagens são escritas à mão e **não são regra** (a regra é do banco, descrita na ficha). Os dados ficam em `app/src/app/estudo/pratica.dados.ts`; para um novo fluxo basta acrescentar uma entrada lá.
- **Próxima etapa:** o responsável vê o primeiro fluxo e diz se o formato serve; então faço os outros (começando por 2, 3 e 6) e, se quiser, coloco as telas também no Word.

## 2026-11-22 · Claude · RDC 753/2022 (registro de medicamentos) lida

- **Pedido do responsável:** seguir. Achei no `gov.br` a **tradução oficial em inglês da RDC 753/2022** e li o texto: tamanho de lote autorizado (art. 18), local de fabricação (art. 19), validade do importado a granel (art. 17, § 11).
- **Alterado:** ficha 13e (nota no início dos pontos a validar: o registro guarda lote, locais e validade autorizados e a ordem de produção os respeita) e `textos-oficiais-lidos.md`.
- **Limites:** é tradução; **RDC 948/2024** e a norma de alteração pós-registro **não lidas**. Ato revogador da RDC 157/2017 segue sem confirmação.
- **Próxima etapa:** gerar a versão 0.3 do Word, se o responsável quiser.

## 2026-11-22 · Claude · IN 139/2022 (amostras de retenção e referência) lida pela orientação da ANVISA

- **Pedido do responsável:** seguir na busca dos textos que faltam. Baixei do `gov.br` o documento oficial "Perguntas e Respostas sobre a RDC 658/2022 e suas INs" (ANVISA, atualizado em 15/02/2023) e li a parte da IN 139/2022.
- **O que entrou:** guarda de **pelo menos um ano após a validade** (30 dias para parenterais de grande volume e hemodiálise); matéria-prima só até a validade dela; quantidade de **duas análises completas**; retenção pode substituir referência se os lotes de embalagem estiverem representados; importador guarda só a retenção. Também o art. 127 da RDC 658 (documentação de lote: um ano após a validade ou cinco anos após a certificação, o que for maior).
- **Alterado:** ficha 7 (pontos 1 e 5), classificação (7-1 e 7-5 passam a tipo A: agora **A 70, B 109, C 8, D 25, Decididas 7**), `textos-oficiais-lidos.md`, Guia do analista, páginas geradas do site.
- **Limites:** o **texto integral da IN 139/2022 não foi lido**, só o que a ANVISA cita. A **norma de registro** não apareceu nessas fontes; segue pendente, assim como o ato que revogou a RDC 157/2017. Planalto e Diário Oficial continuam sem abrir.
- **Próxima etapa:** procurar a norma de registro (ficha 13e e 14b) e, se achar, atualizar; depois gerar nova versão do Word.

## 2026-11-22 · Claude · Perguntas e Respostas da RDC 430/2020 lidas; RDC 625/2022 entra no estudo

- **Pedido do responsável:** seguir. Com o `gov.br` aberto na rede da sessão, li por inteiro o documento oficial **"Perguntas e Respostas sobre a RDC 430/2020"** (ANVISA, atualizado em 16/11/2022, 30 páginas). **É a orientação da ANVISA, e não o texto da norma.**
- **O que o documento diz, e entrou no estudo:** (1) **só se fornece medicamento a empresa licenciada e autorizada** pela autoridade sanitária (art. 6º), e a verificação é da distribuidora; (2) a cadeia guarda **razão social, CNPJ, AFE, endereço, telefone e e-mail** (art. 30, §1º); (3) **simulação anual de recolhimento** (art. 30, §2º), dispensada só se houve recolhimento real no ano; (4) **procedimentos guardados por 5 anos após a obsolescência** (art. 24); (5) cita a **RDC 625/2022 (recolhimento)**, arts. 10 a 12: o distribuidor entrega ao detentor do registro o **mapa de distribuição em até 48 horas**, com registro, princípio ativo, apresentação, lotes, **número da nota fiscal**, quantidade adquirida e remanescente, **quantidade por estabelecimento receptor** e assinaturas. **Isso dá o conteúdo do mapa de distribuição** que a ficha 16b precisa produzir.
- **Alterado:** ficha **16b** (conteúdo do mapa, nova etapa "simular o recolhimento uma vez por ano"), ficha **15a** (documentos do cliente: AFE, telefone e e-mail; licença exigida), classificação (15a-1, 15a-8, 15c-1, 16b-1), "Guia do analista" e "Textos oficiais lidos" (novo item "lido" e novos itens a ler).
- **Limites:** o **texto da RDC 430/2020 e da RDC 625/2022 continua não lido**; a RDC 430 se aplica a distribuição, armazenagem e transporte, e **se vale para o fabricante que distribui o próprio produto fica a confirmar**. Planalto, Senado e Diário Oficial seguem sem abrir.
- **Próxima etapa:** ler o texto integral da RDC 625/2022 e da RDC 430/2020 se aparecerem em fontes abertas; conferir o ato revogador da RDC 157/2017; gerar nova versão do Word.

## 2026-11-22 · Claude · Documento Word único montado

- **Pedido do responsável:** montar o Word com as **30 fichas completas** (item 5 do plano) e **no mesmo padrão visual** dos entregáveis (capa, histórico de revisão, acrônimos, títulos numerados em caixa cinza, tabelas com cabeçalho cinza, rodapé).
- **Entregue:** `docs/roadmap/ferramentas/montar-word.py`. Ele **reaproveita, sem alterar,** o gerador de Word e o modelo do repositório do legado (importa `gerar_docx.py` e usa o `.docx` modelo como base) e troca a identidade para **iLabs** (capa, rodapé, propriedades do arquivo e lista de acrônimos). **Os nomes das pessoas do modelo não foram levados** (tabela "Envolvidos" e metadados): o autor é "Equipe do projeto iLabs" e a primeira linha da tabela diz "Responsável pelo estudo". Conferido que o arquivo não contém esses nomes.
- **Conteúdo do Word (cerca de 300 páginas, 60 figuras):** capa, histórico e acrônimos; sumário (campo do Word); como ler; **Guia do analista** (no lugar do resumo para a diretoria); situação da norma e textos lidos; os módulos e a ANVISA; a GQ e os outros módulos; cadastros globais; fluxos do legado; **as 30 fichas, agrupadas por módulo,** cada uma com o diagrama do fluxo e o diagrama de situações; como decidimos sem área; **classificação das 219 perguntas**; roteiro de implantação; anexos (glossário, o que a norma diz, decisões).
- **Adaptações do conteúdo ao Word:** tabelas com mais de 5 colunas viram **blocos de duas colunas** (uma por etapa), para caber na página; os diagramas de situação (mermaid) viram imagens; citações viram parágrafos comuns; referências à lista do site foram trocadas por "Anexo A".
- **Como gerar de novo:** os três passos estão no começo de `montar-word.py` (extrair os diagramas, renderizar com `renderizar-diagramas.mjs` usando a variável `PASTA_MMD`, montar). O **arquivo .docx (cerca de 10 MB) não vai para o git:** muda a cada edição e depende do modelo do repositório do legado; é gerado a pedido.
- **Ao abrir no Word:** ele pergunta se atualiza os campos; responder **Sim** monta o sumário. O sumário é um campo; a conferência foi feita com o LibreOffice, que não o preenche.
- **Próxima etapa:** o responsável abre o Word, aponta o que ajustar (ordem dos capítulos, o que sai, o que entra) e eu gero de novo.

## 2026-11-22 · Claude · Guia do analista (resumo do documento Word)

- **Pedido do responsável:** a única mudança no plano do documento Word é o **item 2: em vez de "resumo para a diretoria", um resumo para o analista de negócios** (o próprio responsável), com o **conhecimento do sistema (o que ele faz hoje), o que ele precisa fazer no futuro com as novas versões e as normas**.
- **Entregue:** `docs/roadmap/resumo-para-o-analista.md` (grupo "Para começar", `/estudo/roadmap/analista`): como ler e os limites; a ideia que une tudo e a corrente do lote; **os nove módulos, cada um com três blocos: Hoje, A norma espera e O iLabs deve** (com os códigos de defeito do legado e os artigos conferidos); as sete regras que valem para todos os módulos; o que ainda não se sabe; onde achar mais.
- **Plano do Word, atualizado:** (1) capa, histórico e como ler; (2) **Guia do analista** (este resumo); (3) situação da norma e textos lidos e que faltam; (4) módulos e o que a ANVISA espera; (5) as 30 fichas; (6) classificação das 219 perguntas; (7) roteiro de implantação; (8) anexos (glossário, o que a norma diz, decisões). O "Resumo para a diretoria" **fica no site, mas não entra no Word**.
- **Pendente de resposta do responsável:** (a) todas as 30 fichas completas no Word (proposta) ou resumo de cada uma; (b) visual: o gerador de Word do legado (`gerar_docx.py`, modelo com capa, cabeçalho cinza e rodapé) existe, mas o modelo traz o nome LabMedSys; proposta: usar o mesmo padrão visual com **o nome do iLabs na capa**.
- **Próxima etapa:** montar o documento Word.

## 2026-11-22 · Claude · Classificação das 219 perguntas concluída; plano do documento Word único

- **Pedido do responsável:** seguir com a classificação e **já ir pensando que, ao final da análise, será criado um único documento no Word.**
- **Entregue:** `docs/roadmap/classificacao-das-perguntas.md` agora cobre **as 219 perguntas** (antes, 95): Controle da Qualidade, Controle de Documentos, Produção, Comercial, Rastreabilidade e OPE entraram nesta rodada (124). Resultado: **65 A** (a norma manda), **110 B** (parâmetro da empresa), **12 C** (depende de texto que falta), **25 D** (depende do cliente ou do desenho) e **7 já decididas**. Dados em `ferramentas/classificacao-perguntas-dados.py`.
- **Conferido no texto:** art. 193 da RDC 658/2022 (cada material pesado e seu peso verificados independentemente, com registro), usado na pergunta 14d-6.
- **Decisão registrada** em `docs/decisoes.md`: o entregável final do estudo é **um único documento Word**.
- **Plano do documento Word** (proposta, a validar): (1) capa, histórico de revisão e como ler; (2) resumo para a diretoria; (3) a situação da norma e os textos lidos (e os que faltam); (4) o que cada módulo é e o que a ANVISA espera; (5) as fichas de fluxo, por módulo (30 fichas, com os diagramas); (6) a classificação das 219 perguntas e os padrões propostos; (7) o roteiro de implantação; (8) anexos: glossário, o que a norma diz, decisões registradas. Geração a partir dos `.md` por script (ferramentas disponíveis na sessão: `pandoc` e `python-docx`), repetível a cada mudança.
- **Próxima etapa:** (a) o responsável aprova ou muda a classificação por exceção (passando o código da pergunta); (b) montar o documento Word único; (c) conferir o ato que revogou a RDC 157/2017, IN 19/2017, IN 100/2021 e a regulamentação nova do mapa de distribuição.

## 2026-11-22 · Claude · Fichas 16a e 16b reescritas para o modelo atual

- **Pedido do responsável:** seguir com a reescrita das fichas de Rastreabilidade depois da confirmação de que a RDC 157/2017 consta como revogada.
- **Reescrito:** `fluxo-16a-ium-e-agregacao.md` (agora **identificação da embalagem**: etiqueta com registro, lote, data de fabricação, validade e código da bula digital, **obrigatória**; número de série por embalagem e caixas, **opcionais**) e `fluxo-16b-eventos-e-declaracao.md` (agora **mapa de distribuição por lote e destinatário**, **obrigatório**; declaração de eventos à ANVISA, **opcional**). Diagramas, tabelas etapa a etapa (com coluna "Obrigatório?"), cadastros, seção "A situação da norma" e pontos a validar refeitos. Os nomes dos arquivos e os endereços continuam os mesmos.
- **Padrões propostos:** recursos opcionais **desligados por padrão** (parâmetro da empresa); guarda mínima dos registros pelo art. 127 da RDC 658/2022 (um ano após a validade ou cinco após a certificação, o que for maior), a confirmar com a norma de distribuição; **registro de distribuição nunca se apaga**, retificação por novo registro com motivo.
- **Atualizado:** roteiro de implantação **1.29**, títulos na lista do estudo, lista de fluxos.
- **Ainda não conferido:** o ato que revogou a RDC 157/2017 (a base da ANVISA diz "RDC 886 de 10/07/2024", que conflita com a RDC 886 de 26/06/2024); IN 19/2017 e IN 100/2021; regulamentação nova do mapa de distribuição e cronograma; RDC 71/2009 (rotulagem) e RDC 430/2020.
- **Próxima etapa:** classificar as 124 perguntas restantes (Controle da Qualidade e Controle de Documentos primeiro).

## 2026-11-22 · Claude · RDC 157/2017 consta como revogada; modelo antigo de rastreabilidade acabou

- **Arquivo enviado pelo responsável:** impressão da página da base de legislação da ANVISA com o texto da **RDC 157/2017** e a linha **"Revogada pela Resolução da Diretoria Colegiada - RDC nº 886, de 10/07/2024"**. Também enviou capturas das páginas "Legislação" e "Plano de Serialização" do site da ANVISA (de 2021, desatualizadas).
- **Confirmado (base da ANVISA):** a **RDC 157/2017 está revogada**. Com isso e com o **texto da Lei 14.338/2022** (já lido), o regime antigo (IUM com código serial, DataMatrix, comunicação de eventos ao banco central em 3 dias úteis) **deixou de ser exigência**; o que vale é o **mapa de distribuição por lote e destinatário** e a identificação da embalagem com registro, lote, validade e código da bula digital.
- **Contradição a resolver:** o ato revogador aparece como "RDC 886 de 10/07/2024", mas a RDC 886 que o responsável baixou do Diário Oficial é de **26/06/2024** e trata de **UDI de dispositivos médicos**. O número não pode ser de dois atos. **Conferir no Diário Oficial de 12/07/2024 (seção 1, p. 123).** A revogação em si consta na base da ANVISA.
- **Texto lido da RDC 157/2017 (histórico):** IUM = GTIN, registro, código serial (até 20 caracteres), validade, lote, nessa ordem; serial não repetido; DataMatrix; código da embalagem de transporte; eventos comunicados em até 3 dias úteis (detentores); retificação por novo evento; vedada a alteração; guarda de 1 ano após a validade. **Comparação com o legado (a refazer na reescrita da ficha 16a):** o legado monta o IUM em outra ordem (registro, série, validade, lote, GTIN) e confere a repetição do serial só dentro da mesma geração.
- **Alterado:** fichas 16a e 16b (aviso no alto: "o modelo antigo acabou"), "Para que serve cada módulo", "Textos oficiais lidos", "Como decidir" (SNCM e formato do IUM viram recurso opcional), classificação (9-3), resumo da diretoria (risco 2) e o cabeçalho das listas de pendências. **As tabelas das fichas 16a e 16b ainda não foram reescritas.**
- **Ainda não conferido:** o ato revogador; status da IN 19/2017 e da IN 100/2021 (um escritório de advocacia diz que também foram revogadas); se há regulamentação nova do mapa de distribuição.
- **Próxima etapa:** reescrever as fichas 16a e 16b para o modelo atual (mapa de distribuição como obrigação, número de série e declaração como opcionais); classificar as 124 perguntas restantes.

## 2026-11-22 · Claude · Correção: a RDC 886/2024 não revogou a RDC 157/2017

- **Erro meu, corrigido:** nas rodadas anteriores escrevi, com base em um **resumo de busca** (não no texto), que a **RDC 886/2024 revogou a RDC 157/2017**. O responsável enviou o PDF do Diário Oficial: a **RDC/ANVISA nº 886, de 26/06/2024** (DOU de 01/07/2024, p. 269) **altera a RDC 591/2021 e trata do UDI de dispositivos médicos**; não é sobre medicamentos e **não menciona a RDC 157/2017**. A data que eu citava (10/07/2024) também estava errada.
- **Efeito:** **não se sabe** se a RDC 157/2017 (IUM e envio à ANVISA) continua em vigor. Corrigido nas fichas **16a** e **16b**, em "Para que serve cada módulo", em "Como decidir" e em "Textos oficiais lidos". O que continua confirmado pelo **texto da Lei 14.338/2022** não muda (mapa de distribuição por lote e destinatário; revogação dos arts. 4º, 4º-A e 5º da Lei 11.903/2009).
- **Lição de método:** resumo de busca **não é prova**. Todo achado sobre norma só entra como "lido" depois de abrir o texto. O documento "Textos oficiais lidos" já separa os dois.
- **Arquivo `Edital222023.pdf`:** é um edital da ANVISA para contratar consultor de farmacovigilância (RPBR); não entrou no estudo.
- **Página da ANVISA "Documentação técnica" da rastreabilidade (captura do responsável):** publicada em 15/10/2020 e **modificada em 07/04/2022, antes da Lei 14.338/2022**; descreve o SNCM antigo (serviço `evtIn`, guia, manual de padrões e interfaces). **Não responde à pergunta sobre o mapa de distribuição.**
- **Próxima etapa:** descobrir o status da RDC 157/2017 e se há regulamentação do mapa de distribuição; classificar as 124 perguntas restantes.

## 2026-11-22 · Claude · Classificação das perguntas: Estoque e Garantia da Qualidade

- **Pedido do responsável:** seguir com a classificação das 219 perguntas pelos módulos que não dependem dos textos que faltam.
- **Entregue:** `docs/roadmap/classificacao-das-perguntas.md` (grupo "Para começar", `/estudo/roadmap/classificacao`), gerado por `python3 ferramentas/gerar-classificacao.py` a partir de `ferramentas/classificacao-perguntas-dados.py` (os dados são editados lá, nunca no `.md`). **Cobertura: 95 de 219 perguntas** (Estoque, 58 de 58; Garantia da Qualidade, 37 de 37). Cada pergunta ganhou **tipo** (A: a norma manda; B: parâmetro da empresa; C: depende de texto que falta; D: depende do cliente ou do desenho; Decidido), **proposta do iLabs** e **base** (só artigos conferidos no texto da RDC 658/2022 e da lei lida). Resultado: 22 A, 57 B, 4 C, 10 D e 2 já decididas (primeiro que vence e kit).
- **Como o responsável aprova:** por exceção. Quem concorda não faz nada; quem discorda passa o código da pergunta (por exemplo `13a-2`) e a mudança.
- **Ainda não classificadas (124):** Controle da Qualidade, Controle de Documentos, Produção, Comercial, Rastreabilidade e OPE. Rastreabilidade e partes de Produção dependem de textos que ainda faltam.
- **Arquivo enviado pelo responsável (`Edital222023.pdf`):** é um edital de contratação de consultor da ANVISA (Projeto BRA 10/008, Edital nº 22/2023) para os Relatórios Periódicos de Avaliação Benefício-Risco (RPBR, farmacovigilância, RDC 406/2020 e IN 63/2020); **não trata de rastreabilidade nem do mapa de distribuição**. Não entrou no estudo; perguntado ao responsável a qual edital se referia.
- **Próxima etapa:** classificar as outras 124 perguntas (Controle da Qualidade e Controle de Documentos primeiro) e reescrever as fichas 16a e 16b quando a regulamentação da rastreabilidade for lida.

## 2026-11-22 · Claude · SNCM: texto da lei lido e achado confirmado

- **Pedido do responsável:** seguir. A liberação de rede passou a valer em parte: **Câmara dos Deputados** e **gov.br** abriram; **Planalto, Senado e Diário Oficial** ainda não.
- **Lido (texto):** Lei 14.338/2022 (publicação original) e Lei 11.903/2009 (redação atual e publicação original), na Câmara dos Deputados; notícia da ANVISA de 23/05/2022 (título e subtítulo). **Confirmado:** a Lei 14.338/2022 **mudou o modelo de rastreabilidade**: o detentor do registro deve ter sistema que gere o **mapa de distribuição por lote e destinatário** (art. 3º-A), a embalagem traz **registro, lote, validade e código bidimensional da bula digital** (art. 3º, §1º), e foram **revogados** o inciso II do §1º do art. 3º e os arts. 4º, 4º-A e 5º. O texto lido **não exige**, por si só, número de série por embalagem nem declaração de cada evento. A ANVISA suspendeu o desenvolvimento do SNCM por causa dessa lei.
- **Mudado:** o aviso "indício a confirmar" das fichas **16a** e **16b** virou **"Confirmado com o texto da lei"**, com o que foi lido, o que falta (regulamentação em vigor e cronograma; RDC 886/2024 só por resumo de busca) e o efeito na ficha; também em "Para que serve cada módulo", em "Como decidir" (as duas linhas do SNCM e do formato do IUM passam a "C → muda"), no resumo da diretoria e na lista de textos que faltam. **As tabelas das fichas 16a e 16b ainda não foram reescritas**, porque falta a regulamentação.
- **Novo:** `docs/roadmap/textos-oficiais-lidos.md` (grupo "Para começar", `/estudo/roadmap/textosoficiais`): o que foi **lido** (com o texto dos dispositivos), o que é **só resumo de busca**, o que **falta ler** e o que muda no estudo.
- **Cuidado de método:** a reprodução da Câmara avisa que não substitui o Diário Oficial. Conferir no DOU antes de uso formal.
- **Próxima etapa:** quando Planalto e Diário Oficial abrirem, ler a RDC 886/2024 e a regulamentação do mapa de distribuição; depois reescrever as fichas 16a e 16b. Ler também a RDC 430/2020 e as demais normas que faltam. Em paralelo, classificar as 219 perguntas (A, B, C, D) nos módulos que não dependem desses textos.

## 2026-11-22 · Claude · Primeira busca dos textos públicos: achado sobre o SNCM e rede liberada

- **Pedido do responsável:** seguir (buscar nas fontes públicas os textos que faltam).
- **Achado importante, NÃO confirmado:** resumos de busca (não o texto da lei) indicam que a **Lei 14.338/2022 mudou a Lei 11.903/2009**: a rastreabilidade deixa de ser um sistema central da ANVISA que recebe cada movimentação e passa a ser do **detentor do registro**, com sistema próprio que gera **mapa de distribuição** (quantidades por lote e destinatários), mais código para a bula digital; a **RDC 157/2017** (IUM e envio à ANVISA) aparece entre os atos **revogados pela RDC 886/2024**. Se confirmado, as fichas **16a e 16b** descrevem um modelo que já não é exigência da ANVISA. **Nada nas fichas foi alterado; só foi acrescentado um aviso** (também no resumo da diretoria, em "Para que serve cada módulo", em "Como decidir" e na lista de textos que faltam).
- **Também localizado:** a **RDC 430/2020** (distribuição) está em vigor desde 16/03/2021 e foi alterada pela RDC 653/2022 (arts. 64 e 89), segundo resumo de busca.
- **Bloqueio:** os sites oficiais (Planalto, Câmara, Senado) estão fora da rede da sessão (erro de DNS). Criei, com aprovação do responsável, o ambiente pessoal **"iLabs estudo e normas oficiais"** liberando `www.planalto.gov.br`, `www.gov.br`, `bvsms.saude.gov.br`, `pesquisa.in.gov.br`, `www2.camara.leg.br` e `legis.senado.leg.br`, e movi a sessão para ele. **A liberação ainda não valia ao fim desta rodada** (pode levar até cerca de uma hora). As variáveis `LABMEDSYS_*` do ambiente Default não foram levadas; não são necessárias para o estudo.
- **Próxima etapa:** quando a liberação valer, ler o texto oficial da Lei 14.338/2022, da Lei 11.903/2009 atualizada, da RDC 886/2024 (itens sobre rastreabilidade), da RDC 430/2020 e das demais normas; só então reescrever as fichas 16a e 16b e reclassificar as perguntas delas.

## 2026-11-22 · Claude · Não há áreas para consultar: como decidir sem elas

- **Informação do responsável:** "Eu não tenho com quem marcar reunião": o sistema foi comprado de uma empresa que faliu e está sendo desenvolvido para um cliente. Tudo o que se sabe vem das regras do LabMedSys e das normas da ANVISA. Respostas dadas: (1) Estoque, "primeiro que vence, primeiro que sai": **não é obrigatório**; (2) Produção: não sei; (3) Assuntos Regulatórios: não sei.
- **Correção do método:** as fichas, o resumo da diretoria e as pautas de reunião **supunham pessoas da empresa a consultar**. Isso estava errado. Registrado em `docs/decisoes.md` (22/11/2026) e em `CLAUDE.md`.
- **Entregue:** `docs/roadmap/como-decidir-sem-a-area.md` (grupo "Para começar", `/estudo/roadmap/decidir`): as quatro fontes que temos; a regra que classifica cada pergunta em **A** (a norma manda: comportamento fixo), **B** (a norma deixa para a empresa: parâmetro configurável, sem inventar número, padrão mais rigoroso), **C** (depende de texto que não temos: padrão seguro e a obter em fonte pública) e **D** (depende de como o cliente opera: flexível, definido na implantação); as 8 decisões da Qualidade e as respostas "não sei" de Produção e Assuntos Regulatórios já tratadas como **propostas** (aguardam aprovação do responsável).
- **Decisão registrada:** "primeiro que vence, primeiro que sai" não é obrigatório; o sistema sugere e aceita outro, com registro e parâmetro por empresa para exigir justificativa (ficha 6, ponto 1).
- **Corrigido:** cabeçalho de "Pontos a validar, por área" e das duas pautas (passam a servir **à implantação com o cliente**); seção "O que precisamos para avançar" e "Próximos passos" do resumo da diretoria; frase sobre reunião em "Para que serve cada módulo".
- **Próxima etapa (proposta):** classificar as 219 perguntas das fichas (A, B, C ou D) com proposta de padrão, módulo por módulo, e **buscar nas fontes públicas** os seis textos que faltam (Lei 11.903/2009 e SNCM, RDC 430/2020, norma de registro, instrução normativa das amostras, Farmacopeia, regulamento de estabilidade).

## 2026-11-22 · Claude · Pautas das reuniões com as outras áreas

- **Pedido do responsável:** "pode seguir" depois da oferta de montar pautas para as outras áreas.
- **Entregue:** `docs/roadmap/pauta-reunioes-outras-areas.md` (gerado por `python3 ferramentas/gerar-pontos-a-validar.py`, junto com `pontos-a-validar.md` e a pauta da Qualidade), no grupo "Para começar" (`/estudo/roadmap/pautaareas`): uma seção por área, com quem convidar, **3 decisões que só ela toma**, o texto de norma que ela pode fornecer e as perguntas das fichas com código. Áreas: **Estoque e Compras** (58 perguntas), **Produção** (48, com a OPE), **Comercial** (24) e **Assuntos Regulatórios** (16, Rastreabilidade).
- **Sem conteúdo novo:** reúne o que já está nas fichas. Os tempos (20 minutos mais 3 por pergunta) e as decisões por área são estimativa e síntese minhas, a ajustar com o responsável. Estoque e Compras passa de 3 horas: vale dividir.
- **Próxima etapa:** o responsável marca as reuniões e passa as respostas pelo chat com o código de cada pergunta; eu atualizo as fichas e refaço as listas.

## 2026-11-21 · Claude · Pauta das reuniões com a Qualidade

- **Pedido do responsável:** "pode seguir" depois da oferta de duas opções (Word da diretoria ou pauta da Qualidade); escolhi a pauta, que destrava o resto. O arquivo Word da diretoria continua possível.
- **Entregue:** `docs/roadmap/pauta-reuniao-qualidade.md` (gerado junto com `pontos-a-validar.md` por `python3 ferramentas/gerar-pontos-a-validar.py`), no grupo "Para começar" (`/estudo/roadmap/pautaqualidade`): quem convidar, como registrar as respostas (com o código de cada pergunta), e **três reuniões**: (1) 8 decisões que a norma deixa para a empresa, 6 textos de norma que faltam e as 13 perguntas do Controle de Documentos; (2) as 23 perguntas do Controle da Qualidade; (3) as 37 perguntas da Garantia da Qualidade. A Qualidade concentra 73 das 219 perguntas.
- **Sem conteúdo novo:** reúne o que já está nas fichas e no documento "O que a norma diz". Os tempos sugeridos são estimativa minha.
- **Próxima etapa:** o responsável marca as reuniões e passa as respostas pelo chat, com o código de cada pergunta; eu atualizo as fichas e refaço as listas.

## 2026-11-21 · Claude · Resumo para a diretoria

- **Pedido do responsável:** seguir com a adaptação da página dos módulos e da ANVISA para a diretoria.
- **Entregue:** `docs/roadmap/resumo-para-a-diretoria.md` (leitura de 5 minutos, sem números de artigos), no grupo "Para começar" da lista do estudo (`/estudo/roadmap/diretoria`): o que é o estudo e seu limite (só código e norma, nada testado), uma tabela de uma linha por módulo, os 7 pontos de maior risco do sistema atual, o que o iLabs faz diferente, o que se precisa da diretoria, da Qualidade e das áreas, e os próximos passos.
- **Sem conteúdo novo:** só reúne o que já está nas fichas e nos documentos "Para que serve cada módulo e o que a ANVISA espera" e "Pontos a validar, por área". Os 7 riscos vêm dos achados já registrados nas fichas e continuam **a confirmar em teste**.
- **Próxima etapa:** o responsável lê e ajusta o tom; se a diretoria quiser um arquivo Word de duas páginas, gerar com o padrão visual dos entregáveis.

## 2026-11-21 · Claude · Página "Para que serve cada módulo e o que a ANVISA espera"

- **Pedido do responsável:** saber onde ficou a explicação sobre a Garantia da Qualidade e acrescentar uma página explicando a importância de cada módulo e o aspecto da ANVISA.
- **Onde está a explicação da GQ:** documento "A Garantia da Qualidade e os outros módulos" (`docs/roadmap/garantia-da-qualidade-e-os-outros-modulos.md`), no grupo "Para começar" da lista do estudo (`/estudo/roadmap/gqmodulos`).
- **Entregue:** `docs/roadmap/os-modulos-e-a-anvisa.md`, no grupo "Para começar" (`/estudo/roadmap/modulosanvisa`): a ideia geral das BPF, uma tabela de uma linha por módulo (para que serve, a pergunta que a ANVISA faz, artigos principais) e uma seção por módulo (Principal, Estoque, Controle da Qualidade, Garantia da Qualidade, Controle de Documentos, Produção, OPE, Comercial e Rastreabilidade) com o que a norma espera, o que acontece se falhar e as fichas. Fecha com a corrente do lote de ponta a ponta.
- **Normas conferidas no texto:** RDC 658/2022, arts. 4º, 8º, 12, 14, 41 a 43, 105, 110, 119 a 125, 133 a 137, 157, 159, 160, 167, 176, 177, 179, 185, 189, 194, 195, 198, 220, 245, 275 a 280, 298 a 305, 332, 339 a 342, 344 a 347 e 361 a 366; Guia 33/2020 (9.3.2.3 e 11.12). Não li a norma inteira; Lei 11.903/2009, RDC 430/2020, norma de registro, instrução normativa das amostras, Farmacopeia e regulamento de estabilidade não estão no repositório.
- **Próxima etapa:** o responsável lê e diz onde discorda; levar as perguntas de `pontos-a-validar.md` às áreas.

## 2026-11-21 · Claude · Pontos a validar de todas as fichas, juntos e por área

- **Pedido do responsável:** seguir (item 3 da proposta: juntar os pontos a validar para levar às reuniões).
- **Entregue:** `docs/roadmap/pontos-a-validar.md` (gerado por `python3 ferramentas/gerar-pontos-a-validar.py`, a partir da seção "Pontos a validar com a área" das 30 fichas): **219 perguntas**, com código por pergunta (`14d-3` = ficha 14d, pergunta 3), agrupadas por quem responde (Estoque e Compras, Controle da Qualidade, Garantia da Qualidade, Controle de Documentos, Produção, Comercial, Assuntos Regulatórios, OPE) e com o resumo por área. Entrou na lista do estudo (grupo "Para começar", "Pontos a validar, por área").
- **Antes das reuniões:** o documento lista os 6 textos que não estão no repositório e que a Qualidade precisa fornecer (Lei 11.903/2009 e regulamentação do SNCM, RDC 430/2020, instrução normativa das amostras, norma de registro, Farmacopeia e normas de água e ambiente, regulamento de estabilidade).
- **Sem conteúdo novo:** o documento só reúne o que já está nas fichas. Quando uma ficha mudar, refazer com o script.
- **Próxima etapa (proposta):** o responsável leva as perguntas às áreas e passa as respostas pelo chat, com o código da pergunta; eu atualizo a ficha e refaço a lista.

## 2026-11-21 · Claude · Ficha 17 do passo 3: montagem do modelo do registro de lote (OPE, fecha a lista de fluxos)

- **Pedido do responsável:** seguir com a lista (OPE).
- **Entregue:** `docs/roadmap/fluxo-17-montagem-do-modelo.md` (12 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); novo grupo **OPE** na lista do estudo; roteiro **1.28**; lista de fluxos marca a 17 como feita. **Todas as fichas de fluxo do legado estão feitas** (Estoque, CQ, GQ, Controle de Documentos, Produção, Comercial, Rastreabilidade e OPE).
- **Achados citados (do código, nada testado na tela):** as instruções de fabricação mudam sem rascunho, revisão, aprovação nem histórico, e a revisão fica sempre "1" (`RN002`); apagar o código de um campo no texto apaga o campo e a configuração, sem aviso (`RN012`); aplicar um modelo-padrão e enviar um arquivo substituem tudo, sem aviso nem cópia do anterior (`RN027`, `RN030`); não há limite de especificação como dado do campo (`RN021`); a classe do produto lista só três nomes de programa (`RN018`); nada impede dois modelos para o mesmo produto (`RN003`); o modelo vai à produção como arquivo anexado à mão e o registro lê o modelo a cada abertura (`RN031`); 13 dificuldades de uso, como criar campo digitando `{0}` e nomes técnicos (`U1` a `U13`).
- **Testado na tela:** nada.
- **Normas conferidas no texto:** RDC 658/2022, arts. 119, 125, 133 a 135, 176, 177 e 198.
- **Próxima etapa (proposta):** revisar o que ficou como ponto a validar em cada ficha com a área e com a Qualidade (lista na seção 6 de cada ficha), e pedir à Qualidade os textos que não estão no repositório (Lei 11.903/2009 e regulamentação do SNCM, RDC 430/2020, instrução normativa das amostras, norma de registro, Farmacopeia, regulamento de estabilidade).

## 2026-11-21 · Claude · Estudo do roadmap: a fileira de abas vira lista com busca e filtros

- **Pedido do responsável:** com a lista de documentos crescendo (34 abas), achar outra forma de listar; escolheu a lista com filtros (e não o índice lateral, porque o sistema já tem o menu lateral).
- **Entregue:** a página `/estudo/roadmap` agora é uma **lista agrupada por módulo** (Para começar, Cadastros, Estoque, Controle da Qualidade, Garantia da Qualidade, Controle de Documentos, Produção, Comercial, Rastreabilidade), com **busca** (ignora acento), filtro de **módulo** e de **tipo** (Fluxo, Estudo, Guia) e contagem. Cada documento tem **endereço próprio** (`/estudo/roadmap/<id>`, por exemplo `/estudo/roadmap/fluxo14d`) e abre em tela cheia, com **← Voltar à lista** e **anterior/próximo**. Os **números dos títulos saíram**; o código da ficha ("14d") aparece na lista e no documento.
- **Onde mexer para acrescentar um documento:** em `app/scripts/estudo-paginas.mjs`, na lista `PAGINAS_SEM_ORDEM` (id, código, título, módulo, tipo, arquivo); depois `node scripts/estudo-paginas.mjs`.
- **Texto das fichas:** a frase "veja a aba 24 · Glossário" virou "documento Glossário (grupo Para começar da lista do estudo)" nas 29 fichas.
- **Conferido:** testes da tela (lista, busca, filtros, documento, anterior/próximo, ficha inexistente, acessibilidade), teste de ponta a ponta com acessibilidade, build e fotos da lista e de uma ficha.
- **Próxima etapa:** OPE (item 17 de `fluxos-do-legado.md`), a última ficha da lista.

## 2026-11-21 · Claude · Ficha 16b do passo 3: eventos e declaração à ANVISA (fecha a Rastreabilidade)

- **Pedido do responsável:** seguir com a Rastreabilidade.
- **Entregue:** `docs/roadmap/fluxo-16b-eventos-e-declaracao.md` (11 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "34 · Fluxo: eventos e declaração à ANVISA (Rastreabilidade)"; roteiro **1.27**; lista de fluxos marca a 16b como feita. **As duas fichas da Rastreabilidade estão feitas.**
- **Achados citados (do código, nada testado na tela):** nenhum evento chega à ANVISA, o envio é simulado e cai numa fila que ninguém lê, sem certificado nem assinatura (`RN010` a `RN012`); a tela afirma "envio efetuado com sucesso" sem ler a resposta, o que é registro falso (`RN009`, art. 124); os IUM mudam de situação antes do envio (`RN008`, `RN013`); a ordem dos eventos e a ligação com a venda e com a situação do lote não são conferidas (`RN002`, `RN006`, `RN007`); digitar um código inexistente na finalização cria um IUM (`RN003`); a situação do envio não é gravada e entregas e recebimentos ficam gravados duas vezes (`RN014`, `RN015`); a retificação não exige motivo (`RN019`); Estoque e Rastreabilidade têm duas telas de evento (`RN016`).
- **Testado na tela:** nada.
- **Normas conferidas no texto:** RDC 658/2022, arts. 8º XV, 124 e 344 a 347; Guia 33/2020, item 9.3.2.3. **A Lei 11.903/2009 e a regulamentação do SNCM não estão no repositório:** o que declarar, quando e em que formato ficam como pontos a validar com Assuntos Regulatórios.
- **Próxima etapa:** OPE (item 17 de `fluxos-do-legado.md`, montagem do modelo), a última da lista de fluxos.

## 2026-11-21 · Claude · Ficha 16a do passo 3: geração do IUM e agregação (Rastreabilidade)

- **Pedido do responsável:** seguir com a lista (Rastreabilidade).
- **Entregue:** `docs/roadmap/fluxo-16a-ium-e-agregacao.md` (9 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "33 · Fluxo: geração do IUM e agregação (Rastreabilidade)"; roteiro **1.26**; lista de fluxos marca a 16a como feita. A Rastreabilidade tem duas fichas: 16a (esta) e 16b, eventos e declaração à ANVISA.
- **Achados citados (do código, nada testado na tela):** o número de série (13 dígitos sorteados) só é conferido dentro da mesma geração, sem índice único (`RN006`); a quantidade de IUM não é limitada à do lote e pode-se gerar de novo para o mesmo lote (`RN004`, `RN005`); a liberação vem da Produção, sem a certificação da Pessoa Delegada (`RN001`, `RN002`); a etiqueta traz endereço, CNPJ, farmacêutico e SAC de outra empresa, escritos no código (`RN010`); o prefixo do código das caixas é um valor de exemplo (`RN014`); a caixa pode ser desfeita depois de expedida, sem motivo (`RN015`).
- **Testado na tela:** nada.
- **Normas conferidas no texto:** RDC 658/2022, arts. 8º XV, 14 VII, 124 e 344 a 347. **A Lei 11.903/2009 e a regulamentação do SNCM não estão no repositório:** formato do IUM e obrigação de declarar ficam como pontos a validar com Assuntos Regulatórios.
- **Próxima ficha:** 16b, eventos e declaração à ANVISA.

## 2026-11-21 · Claude · Ficha 15c do passo 3: fatura, remessa e cancelamento (fecha o Comercial)

- **Pedido do responsável:** seguir com o Comercial.
- **Entregue:** `docs/roadmap/fluxo-15c-fatura-remessa-cancelamento.md` (9 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "32 · Fluxo: fatura, remessa e cancelamento (Comercial)"; roteiro **1.25**; lista de fluxos marca a 15c como feita. **As três fichas do Comercial estão feitas.**
- **Achados citados (do código, nada testado na tela):** a fatura não reconfere a situação do lote, então lote bloqueado depois da separação é faturado e remetido (`RN005`, `RN010`); falha na remessa é ignorada sem aviso (`RN007`); itens excluídos entram na remessa e no relatório (`RN009`, `RN020`); finalizar não grava quem nem quando (`RN011`); cancelar não desfaz a requisição nem a remessa e apaga a observação original (`RN012`, `RN013`); o relatório de recolhimento (RV07) está fora do menu, exige período, não traz o endereço e ignora fatura cancelada (`RN017` a `RN021`); o prazo de pagamento é fixo em 30 dias (`RN004`); a data sai com o mês no lugar dos minutos (`RN015`).
- **Testado na tela:** nada.
- **Normas conferidas no texto:** RDC 658/2022, arts. 8º XV, 14 VII, 125 e 344 a 347.
- **Próxima etapa:** Rastreabilidade (item 16 de `fluxos-do-legado.md`) e OPE (17).

## 2026-11-21 · Claude · Ficha 15b do passo 3: cotação, requisição e reserva (Comercial)

- **Pedido do responsável:** seguir com o Comercial.
- **Entregue:** `docs/roadmap/fluxo-15b-cotacao-requisicao-reserva.md` (8 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "31 · Fluxo: cotação, requisição e reserva (Comercial)"; roteiro **1.24**; lista de fluxos marca a 15b como feita.
- **Achados citados (do código, nada testado na tela):** a venda oferece o lote "disponível", sem certificação da Pessoa Delegada (`RN010`); não há validade mínima, o zero está fixado no código (`RN011`); os itens da cotação e do convênio entram sem lote e a conferência de lote está comentada (`RN009`, `RN016`); os limites do convênio e da cotação nunca rodam (`RN017`); a reserva que falha vira -1 sem aviso e a requisição some da lista de faturar (`RN019`, `RN020`); a reserva é cancelada e refeita a cada gravação (`RN018`); o cancelamento não pede justificativa (`RN024`).
- **Testado na tela:** nada.
- **Normas conferidas no texto:** RDC 658/2022, arts. 8º XV, 14 VII, 125, 346 e 347.
- **Próxima ficha:** 15c, fatura, remessa e cancelamento.

## 2026-11-21 · Claude · Ficha 15a do passo 3: cliente e cadastros de venda (Comercial)

- **Pedido do responsável:** seguir com a lista (Comercial).
- **Entregue:** `docs/roadmap/fluxo-15a-cliente-e-cadastros.md` (9 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "30 · Fluxo: cliente e cadastros de venda (Comercial)"; roteiro **1.23**; lista de fluxos marca a 15a como feita. O Comercial tem três fichas: 15a (esta), 15b cotação, requisição e reserva, 15c fatura, remessa e cancelamento.
- **Achados citados (do código, nada testado na tela):** o cliente não tem licença sanitária, autorização nem responsável técnico (`RN003`); o tipo de fornecimento número 3 abre a lista inteira de empresas, inclusive fornecedores (`RN004`); a fatura aponta para o endereço, sem cópia, então alterar ou excluir muda vendas antigas (`RN007`); convênio e preço sem vigência (`RN011`, `RN018`); o histórico existe mas nenhuma tela o chama (`RN021`).
- **Testado na tela:** nada.
- **Normas conferidas no texto:** RDC 658/2022, arts. 125 e 344 a 347. A exigência de licença do cliente vem da RDC 430/2020, que não está no repositório: ponto a validar.
- **Próxima ficha:** 15b, cotação, requisição e reserva.

## 2026-11-21 · Claude · Ficha 14e do passo 3: terceirização e validade da ordem de produção (fecha a Produção)

- **Pedido do responsável:** seguir com a Produção.
- **Entregue:** `docs/roadmap/fluxo-14e-terceirizacao-validade.md` (7 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "29 · Fluxo: terceirização e validade da OPE (Produção)"; roteiro **1.22**; lista de fluxos marca terceirização e validade como feito. **As cinco fichas da Produção estão feitas.**
- **Achados citados (do código, nada testado na tela):** a terceirização não tem contrato nem acordo técnico e não confere a qualificação do fornecedor (`RN005`); não está claro como o registro do que o terceiro fez entra no caderno do lote (`RN004`); a validade do lote pode ser alterada com decisões em datas digitadas, sem separar quem pede, confirma e aprova, e pelo código mesmo com uma decisão reprovada (`RN008` a `RN010`); a nova validade não vai ao Estoque (`RN011`); a tela de validade está fora do menu (`RN012`).
- **Testado na tela:** nada.
- **Normas conferidas no texto:** RDC 658/2022, arts. 167, 298, 299, 304, 305 e 310.
- **A validar:** se a empresa terceiriza hoje, onde ficam contrato e qualificação, como o relatório do terceiro entra no lote, se a validade de lote é alterada e com qual prova, se a tela deve existir.
- **Próxima etapa:** Comercial (item 15 de `fluxos-do-legado.md`), Rastreabilidade (16) e OPE (17), e depois Controle de Documentos e demais já feitos.

## 2026-11-20 · Claude · Ficha 14d do passo 3: registro de lote (Produção)

- **Pedido do responsável:** seguir com a Produção.
- **Entregue:** `docs/roadmap/fluxo-14d-registro-de-lote.md` (12 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "28 · Fluxo: registro de lote (Produção)"; roteiro **1.21**; lista de fluxos marca o registro de lote como feito.
- **Achados citados (do código, nada testado na tela):** o modelo do caderno não tem limite de especificação (só se um programador o escreve na classe do produto); o nome "Glibenclamida" está no código geral; o controle em processo confere se foi preenchido, não se está no limite; a análise do CQ reprovada pode ser liberada com senha e justificativa, sem desvio; datas passadas são aceitas; a alteração de campo salvo não pede motivo e corta o valor em 255 caracteres; o rascunho grava campo inválido; duas pesagens que não conversam (a da Produção é isolada e sem senha).
- **Testado na tela:** nada (Registro da Produção bloqueado por `DV-PRO-010`; Log OPE, pesagem, horas e solicitação avulsa não testados).
- **Normas conferidas no texto:** RDC 658/2022, arts. 124, 125, 137, 192, 193 e 198.
- **A validar:** onde ficam os limites, assinatura, análise reprovada, correção de campo, rascunho, pesagem, nome de produto no código.
- **Próxima ficha:** 14e, terceirização e validade da OPE (última da Produção).

## 2026-11-20 · Claude · Ficha 14c do passo 3: do pedido de produção à liberação do lote (Produção)

- **Pedido do responsável:** seguir com a Produção.
- **Entregue:** `docs/roadmap/fluxo-14c-autorizacao-inicio-final.md` (12 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "27 · Fluxo: autorização, início e final (Produção)"; roteiro **1.20**; lista de fluxos marca autorização, início e final como feito.
- **Achados citados (do código):** uma área que negou não impede a produção (`RN016`); as autorizações da GQ e do CQ são marcações, não consultam os módulos (`RN011`, `RN012`); o Estoque confirma insumos digitando lote e validade (`RN007`); equipamento pendente é liberado com justificativa curta (`RN009`); o produto acabado pode ser finalizado sem entrar no Estoque e entra antes da liberação (`RN030`, `RN031`); quem finaliza também reconcilia e libera (`RN035`); número de lote digitado, com formatos de clientes anteriores no código (`RN022`).
- **Testado na tela:** só a Autorização de Equipamentos. **A cadeia ficou bloqueada** por `DV-PRO-010` (a solicitação grava, mas a integração com o Estoque não completa); o restante vem só do código.
- **Normas conferidas no texto:** RDC 658/2022, arts. 137, 160, 167, 189, 195 e 220.
- **A validar:** quem autoriza cada área, área que nega, quem é a Pessoa Delegada, quarentena do produto acabado, faixa de rendimento, reprovação do lote.
- **Próxima ficha:** 14d, registro de lote (o "caderno" da fabricação).

## 2026-11-20 · Claude · Ficha 14b do passo 3: produto, fórmula e ordem de produção (Produção)

- **Pedido do responsável:** seguir com a Produção.
- **Entregue:** `docs/roadmap/fluxo-14b-produto-formula-ordem.md` (12 etapas, caixa "Em uma frase", imagem no alto, coluna "Onde no sistema (legado)"); aba "26 · Fluxo: produto, fórmula e ordem (Produção)"; roteiro **1.19**; lista de fluxos marca produto, fórmula e ordem como feito.
- **Achados citados:** a fórmula não tem versão nem aprovação (`RN008`); a ordem de produção é "aprovada" por um nome escolhido, sem assinatura (`RN021`, `RN022`, `CT-PRO-050`); registro do produto vencido é aceito e não impede produzir (`RN007`, `RN014`); a trava do produto cai com a configuração "em migração" (`RN011`); duplicar não guarda a origem (`RN012`); o modelo do registro de lote pode ser trocado com produção em andamento (a confirmar); ninguém aprovava lote padrão sem ligar uma função à configuração 19 (`DV-EST-076`).
- **Testado na tela:** insumos, produto, lote padrão e ordem de produção. **Não testadas:** soluções, ligação com o Estoque, etapas, HH padrão, demandas, troca do modelo com produção em andamento.
- **Normas conferidas no texto:** RDC 658/2022, arts. 133, 134, 135, 176 e 177.
- **A validar:** quem aprova fórmula e ordem, lote padrão por tamanho, modelo do registro durante a produção, registro vencido, onde ficam os controles do insumo.
- **Próxima ficha:** 14c, autorização de início e final da produção.

## 2026-11-20 · Claude · Ficha 14a do passo 3: preparação (Produção)

- **Pedido do responsável:** seguir com a Produção, com a linguagem nova.
- **Entregue:** `docs/roadmap/fluxo-14a-preparacao.md` (10 etapas, com a caixa "Em uma frase", imagem no alto e coluna "Onde no sistema (legado)"); aba "25 · Fluxo: preparação (Produção)"; roteiro **1.18**; lista de fluxos marca a preparação como feita. A Produção tem cinco fichas (14a a 14e); esta é a primeira.
- **Achados citados (do código):** o resultado da análise de água e de ambiente não conta para liberar a sala ou o ponto (`RN015`); a calibração não tem campo de resultado (`RN007`); a validade é digitada; sem aviso de atraso; revisão sem senha; água e ambiente repetidos entre Produção e CQ.
- **Testado na tela:** só a Programação e o Registro de Limpeza (funcionam, com falhas de máscara de data e sessão que não se reproduziram). Calibração, qualificação, manutenção, lubrificação, análises e liberação ficaram **não testadas**; vêm só do código.
- **Normas conferidas no texto:** RDC 658/2022, arts. 105, 110, 148, 195 e 198.
- **A validar:** frequências, limites que bloqueiam, o que fazer com o produzido após calibração reprovada, quem autoriza exceção.
- **Próxima ficha:** 14b, produto, fórmula e ordem de produção.

## 2026-11-20 · Claude · Caixa "em uma frase" no topo das 19 fichas

- **Pedido do responsável:** aprovou a ideia de explicar, no topo de cada ficha, para que serve o processo, em linguagem de quem não é da área.
- **Entregue:** nas 19 fichas de fluxo (1 a 13e), antes da análise, uma caixa com **Em uma frase**, **Exemplo do dia a dia** (marcado como ilustrativo, números inventados) e **Por que importa**, mais a indicação da aba "24 · Glossário". As tabelas não foram alteradas.
- **Limite:** os exemplos são didáticos e não vêm do sistema legado; a Qualidade deve confirmar se refletem a prática da empresa.

## 2026-11-20 · Claude · Glossário e regra de linguagem

- **Pedido do responsável:** lembrou que é analista de negócios, não é da área farmacêutica; o estudo precisa de linguagem que ele entenda.
- **Entregue:** `docs/roadmap/glossario.md`: siglas e normas, módulos, material e lote, desvios e mudanças, documentos e provas, palavras do próprio sistema, cada uma com exemplo. Aba "24 · Glossário".
- **Regra para as próximas fichas:** a primeira vez que uma palavra do meio farmacêutico aparecer, vem **explicada entre parênteses** ou com **exemplo do dia a dia**; siglas por extenso na primeira vez; frases curtas.
- **Pendente (a combinar):** revisar as fichas já publicadas (1 a 13e) acrescentando, no topo de cada uma, "**em uma frase, para que serve esse processo**" e um **exemplo do cotidiano**.

## 2026-11-20 · Claude · A Garantia da Qualidade e os outros módulos

- **Observação do responsável:** o menu Treinamento fica na GQ, mas quem aprova é a Produção ou o CQ; ainda não ficou clara a importância, a usabilidade e a interconexão da GQ.
- **Entregue:** `docs/roadmap/garantia-da-qualidade-e-os-outros-modulos.md`: a ideia central (a GQ cuida do sistema que faz o resto confiável), quem decide o quê no treinamento (art. 42), o que cada módulo entrega e recebe, as seis ligações que o legado não tinha e seis perguntas para a área. Aba "23 · A GQ e os outros módulos".
- **Leitura:** o treinamento é um serviço comum (cadastro na GQ, aprovação pelo responsável da área, consulta pelos outros módulos).
- **Próximo passo sugerido:** estudar Produção e CQ, que consomem treinamento e documento vigente e abrem os desvios.

## 2026-11-20 · Claude · O que a norma diz sobre as perguntas em aberto das fichas

- **Pedido do responsável:** "são perguntas interessantes, que precisamos descobrir: o que as normas da ANVISA e BPF dizem?"
- **Entregue:** `docs/roadmap/o-que-a-norma-diz.md`, com o texto da RDC 658/2022 (Diário Oficial) e do Guia 33/2020, por tema (treinamento, desvios e CAPA, mudanças, autoinspeção, documentos, amostras e estabilidade, água, registro do produto, estoque, assinatura e trilha). Cada pergunta traz o artigo e uma classificação: **manda**, **não define** (a empresa decide) ou **fora do alcance** (depende de norma que não está no repositório). Aba "22 · O que a norma diz" na página do estudo.
- **Fechado pela norma:** treinamento obrigatório para executar (arts. 14 e 41), programa aprovado pelo Responsável da Produção ou do CQ (art. 42), causa raiz e erro humano justificado (arts. 339 e 340), eficácia da CAPA e da mudança (art. 341 e art. 8º, XIII), avaliação prévia da mudança (art. 8º, XII), lote liberado só com a Pessoa Delegada e conforme o registro (arts. 8º, XV e 14, VII), autoinspeção independente (art. 363).
- **A empresa decide:** nota mínima, prazo da eficácia, o que é independente, frequências, FEFO, segregação de funções.
- **Falta o documento:** instrução normativa das amostras de retenção e de referência, Farmacopeia (água), norma de registro, regulamento de estabilidade.
- **Limite:** busca por tema, não leitura dos 370 artigos.

## 2026-11-20 · Claude · Ficha 13e do passo 3: assuntos regulatórios (fecha a Garantia da Qualidade)

- **Pedido do responsável:** seguir com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-13e-assuntos-regulatorios.md` (9 etapas, imagem no alto, coluna "Onde no sistema (legado)"); aba "21 · Fluxo: assuntos regulatórios (GQ)"; roteiro **1.17**; lista de fluxos marca assuntos regulatórios como feito. **Os cinco fluxos da Garantia da Qualidade estão feitos.**
- **Achados citados:** as datas fora de ordem são aceitas (`DV-GQ-203`); nenhum aviso de prazo ou validade (`DV-GQ-204`); o produto e o documento são texto livre; o monitoramento finaliza sem anexo (`DV-GQ-212`, `213`); as quatro telas do registro de produto não têm entrada no menu (`DV-GQ-015`, `348`); o registro do produto não chega à produção nem à venda (pelo código).
- **Não testado:** toda a metade do registro de produto (check-list, solicitação, controle de produtos, exigências), por falta de entrada no menu.
- **A validar:** uma lista ou duas, bloqueio do produto sem registro regular, antecedência do aviso, check-list para enviar, prazo da exigência.
- **Próxima etapa:** fluxos da **Produção** (item 14 de `fluxos-do-legado.md`).

## 2026-11-20 · Claude · Ficha 13d do passo 3: autoinspeção e auditoria (Garantia da Qualidade)

- **Pedido do responsável:** seguir com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-13d-autoinspecao-e-auditoria.md` (9 etapas, imagem no alto, coluna "Onde no sistema (legado)"); aba "20 · Fluxo: autoinspeção e auditoria (GQ)"; roteiro **1.16**; lista de fluxos marca autoinspeção como feito.
- **Achados citados:** a auditoria "não conforme" não abre desvio (`DV-GQ-099`); o desvio da avaliação é registro digitado e sem histórico (`DV-GQ-098`, `115`); a pergunta não consegue gerar RNC (`DV-GQ-096`); não existe auditoria de fornecedor (`DV-GQ-111`); não há como reabrir (`DV-GQ-112`); a independência só é conferida contra o responsável da área (`CT-GQ-055`); inspetor externo não registra respostas (`DV-GQ-118`); o Nível 1 inclui e exclui (`DV-GQ-347`).
- **Diferenças entre código e tela:** a área auditada só vê e não grava (`CT-GQ-057`); não há botão de reabrir (`CT-GQ-062`).
- **Não testado:** o vínculo com o desvio (o campo do RNC não aparece); a conferência no servidor do avanço para a avaliação.
- **A validar:** independência, coordenador, tipos de auditoria, qualificação das perguntas, reabertura, desvio de todo não conforme.
- **Próxima ficha:** 13e, assuntos regulatórios (última da Garantia da Qualidade).

## 2026-11-20 · Claude · Ficha 13c do passo 3: controle de mudanças (Garantia da Qualidade)

- **Pedido do responsável:** seguir com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-13c-controle-de-mudancas.md` (10 etapas, imagem no alto, coluna "Onde no sistema (legado)"); aba "19 · Fluxo: controle de mudanças (GQ)"; roteiro **1.15**; lista de fluxos marca controle de mudanças como feito.
- **Achados citados:** a GQ aprova com área "não aceito" (`DV-GQ-004`) e sem parecer (`DV-GQ-003`); o Nível 1 e o 2 aprovam a liberação (`DV-GQ-339`); a solicitação não pode ser recusada (`DV-GQ-235`); o plano finaliza com ação pendente e não há Reprovar (`DV-GQ-005`, `258`); a aprovação do produto vai a Aceito sem lote nem justificativa (`DV-GQ-261`); anexo gravado na solicitação errada (`DV-GQ-271`); a mudança não liga com desvio nem documento.
- **Diferenças entre código e tela:** a consulta do plano não cria plano vazio (`CT-GQ-039`); a conferência por Nível só existe na tela (envio sem botão passa).
- **Não testado:** vencimento da mudança temporária (precisa do dia seguinte); acesso pelo endereço (excluído por decisão do responsável).
- **A validar:** liberar com área "não aceito", eficácia, aprovação do plano, destino da temporária, lote exigido.
- **Próxima ficha:** 13d, autoinspeção e auditoria.

## 2026-11-20 · Claude · Ficha 13b do passo 3: desvios e CAPA (Garantia da Qualidade)

- **Pedido do responsável:** seguir, avisando só o que está sendo feito e onde verificar.
- **Entregue:** `docs/roadmap/fluxo-13b-desvios-e-capa.md` (11 etapas, imagem no alto, coluna "Onde no sistema (legado)"); aba "18 · Fluxo: desvios e CAPA (GQ)"; roteiro **1.14**; lista de fluxos marca desvios e CAPA como feito.
- **Achados citados:** o plano corretivo reprovado nunca é alcançado (`DV-GQ-016`); o preventivo finaliza como "não implementado" (`DV-GQ-012`); o monitoramento aprova com ação pendente (`DV-GQ-002`, `021`); a mesma pessoa escreve, executa e aprova (`DV-GQ-023`); o cancelamento pela tela do relatório não deixa histórico (`DV-GQ-001`); o desvio não alcança o lote (pelo código; `CT-GQ-014` bloqueado por `DV-GQ-010`); o Acompanhamento RD abre sem login (`CT-GQ-026`).
- **Não confirmado:** a data do relato (o teste de 12/10 e os de 21 e 22/10 divergem: reconfirmar); o efeito do desvio sobre o lote.
- **A validar:** retenção do lote, classificação de risco, quem aprova o plano, prazo e dono da verificação de eficácia, abrangência a outros lotes.
- **Próxima ficha:** 13c, controle de mudanças.

## 2026-11-20 · Claude · Ficha 13a do passo 3: treinamento (Garantia da Qualidade)

- **Pedido do responsável:** seguir com a próxima ficha. A ficha 13 da Garantia da Qualidade tem cinco fluxos e foi dividida em 13a treinamento, 13b desvios e CAPA, 13c mudanças, 13d autoinspeção, 13e assuntos regulatórios; uma por rodada.
- **Entregue:** `docs/roadmap/fluxo-13a-treinamento.md` (9 etapas, imagem no alto, coluna "Onde no sistema (legado)"); aba "17"; roteiro **1.13**; lista de fluxos marca o treinamento como feito.
- **Achados citados:** o ausente pode concluir como "Suficiente" (`DV-GQ-301`); nota 11 aceita (`DV-GQ-305`); acompanhamento com função dá erro 500 (`DV-GQ-300`); o treinamento não bloqueia nem avisa (`DV-GQ-320`); o Controle de Documentos só olha se há turma concluída, não quantos foram aprovados (`DV-GQ-321`, pelo código); exclusões sem rastro (`DV-GQ-313`); programa sem aprovação (`DV-GQ-322`).
- **Não confirmado:** efeito do treinamento vencido além do que a tela mostra; vigência com turma insuficiente (só pelo código).
- **A validar:** nota mínima, bloqueio ou aviso, antecedência do aviso, quem aprova o programa, treinamento antes ou depois do POP.
- **Próxima ficha:** 13b, desvios e CAPA.

## 2026-11-19 · Claude · Ficha 12 do passo 3 (12a e 12b): Controle de Documentos

- **Pedido do responsável:** seguir com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-12a-ciclo-do-documento.md` (9 etapas, com o tipo de documento) e `fluxo-12b-copias-externo-legado.md` (9 etapas: cópias, documento externo e legado), cada uma com imagem no alto e coluna "Onde no sistema (legado)"; abas "15" e "16"; roteiro **1.12**; lista de fluxos marca o 12 como feito.
- **Achados citados:** o tipo sem aprovação põe o documento em vigor no envio (`DV-DOC-004`, `005`); a mesma pessoa pré-aprova e aprova (`DV-DOC-002`); emissão retroativa aceita (`DV-DOC-007`); sem recolhimento das cópias (`DV-DOC-018`); impressão da cópia devolve arquivo vazio (`DV-DOC-016`); externo sem análise e vencido aceito (`DV-DOC-009`, `010`); legado vira vigente sem senha (`DV-DOC-011`). A conferência de treinamento antes da vigência funcionou na tela (`CT-DOC-010`), ao contrário do que o código indicava.
- **Não confirmado:** conferência no servidor de quem decide (nenhum teste abriu telas pelo endereço); marca d'água; telas fora do menu (Arquivos e Modelos, ciclo básico), só do código.
- **A validar:** tipos sem aprovação; aprovador diferente do elaborador; cópia em papel e recolhimento; análise do documento externo; fim da carga do legado.
- **Próxima ficha:** 13, Garantia da Qualidade (treinamento, desvios e CAPA, mudanças, autoinspeção, regulatórios).

## 2026-11-19 · Claude · Ficha 11 do passo 3 (11a e 11b): água e ambiente, e estabilidade, no Controle da Qualidade

- **Pedido do responsável:** seguir com os fluxos do Controle da Qualidade que faltavam.
- **Entregue:** `docs/roadmap/fluxo-11a-agua-e-ambiente.md` (8 etapas) e `fluxo-11b-estabilidade.md` (8 etapas), cada uma com imagem no alto e coluna "Onde no sistema (legado)"; abas "13" e "14"; roteiro **1.11**; lista de fluxos marca o 11 como feito.
- **Achados citados (água e ambiente):** a coleta é marcada à mão, sem frequência (`DV-CQ-023`); o resultado não grava e o laudo oferece só Aprovar (`DV-CQ-009`); a Produção decide à mão, sem consultar o laudo do CQ (leitura do código); a classe de limpeza da sala não chega ao CQ.
- **Achados citados (estabilidade):** nenhum estudo abre porque o Estoque não cria a entrada (`DV-EST-074`, `071`); a regra aceita uma terceira regra e não guarda histórico (`DV-CQ-016`, `017`); pelo código, o estudo pode ser finalizado como aprovado com laudo reprovado.
- **Não testado:** laudo de água, etiqueta, Produção e toda a execução da estabilidade (sem laudo nem estudo). Só vêm do código e estão marcadas.
- **A validar:** frequência, limites de alerta e ação, validade do laudo de água, protocolo da estabilidade, cobertura de um lote por ano, resultado fora da especificação.
- **Próxima ficha:** 12, Controle de Documentos.

## 2026-11-19 · Claude · Ficha 10 do passo 3: inventário (fecha o Estoque)

- **Pedido do responsável:** continuar com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-10-inventario.md` (imagem no alto, coluna "Onde no sistema (legado)", 6 etapas: abrir, contar, justificar, apurar, reabrir ou cancelar, relatar); aba "12 · Fluxo"; roteiro **1.10**; lista de fluxos marca o 10 como feito. **Os dez fluxos do Estoque estão feitos.**
- **Achados do legado citados:** a mesma pessoa conta, justifica e apura (`DV-EST-049`); reabrir, cancelar e apurar sem motivo nem log (`DV-EST-050`, `136`); histórico do lote sem usuário nem justificativa (`DV-EST-034`); justificativa cortada em 100 caracteres e coluna do log vazia (`DV-EST-137`); relatório do mês deixa de fora item sem custo (`DV-EST-130`).
- **A validar:** segregação em três pessoas; contagem cega; limite de divergência para aprovação da Qualidade; frequência; carga inicial de saldo.
- **Próxima etapa:** fluxos do **Controle da Qualidade** (água e ambiente, estabilidade, ver `fluxos-do-legado.md`, 11 em diante).

## 2026-11-19 · Claude · Ficha 9 do passo 3: remessa e expedição

- **Pedido do responsável:** continuar com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-09-remessa-e-expedicao.md` (imagem no alto, coluna "Onde no sistema (legado)", 7 etapas: cabeçalho, lotes, guia, nota fiscal, liberar, Rastreabilidade, consultar); aba "11 · Fluxo"; roteiro **1.9**; lista de fluxos marca o 9 como feito.
- **Achados do legado citados:** Finalizar com erro em dois testes (`DV-EST-046`) e remessa de kit sem origem (`DV-EST-058`); almoxarifado inativo oferecido (`DV-EST-078`); remessa não chega à Rastreabilidade (`DV-EST-072`, a validar); histórico sem remessa, destino e usuário (`DV-EST-073`, `034`); parâmetro sobrescrito (`DV-EST-100`).
- **Não testado:** guia (GMM) e saída por nota fiscal (a tela não tem os campos); lote vencido isolado.
- **A validar:** sigla GMM; remessa ligada à Rastreabilidade; estorno; exceção para devolução ao fornecedor de lote vencido.
- **Próxima ficha:** 10, inventário.

## 2026-11-19 · Claude · Ficha 8 do passo 3: devolução e entradas

- **Pedido do responsável:** seguir com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-08-devolucao-e-entradas.md` (imagem no alto, coluna "Onde no sistema (legado)", 7 etapas: produto acabado, análise e etiqueta, sobra da produção, devolução, entrada avulsa, entrada de serviço, consulta); aba "10 · Fluxo"; roteiro **1.8** (etapas 6, 7 e 9); lista de fluxos marca o 8 como feito.
- **Achados do legado citados:** produto acabado aceita lote inventado e vencido (`DV-EST-024`, `025`); análise abre como NORMAL (`DV-EST-026`); devolução não acha lote de item com CQ e duplica o item de entrada nos sem CQ (`DV-EST-064`, `CT-EST-093`); motivo inativo oferecido (`DV-EST-104`); histórico sem usuário nem laudo (`DV-EST-034`); lote cortado em 10 caracteres (`DV-EST-168`).
- **Não testado:** devolução da produção e entrada de serviço (dependem da ordem de produção, que não nasceu: `DV-EST-063`, `076`).
- **A validar:** sobra devolvida precisa de análise; produto acabado sempre de ordem de produção; custos FR170 e FR180; motivos da entrada avulsa.
- **Próxima ficha:** 9, remessa e expedição.

## 2026-11-19 · Claude · Ficha 7 do passo 3: guardar as amostras do Controle da Qualidade

- **Pedido do responsável:** seguir com a próxima ficha.
- **Entregue:** `docs/roadmap/fluxo-07-almoxarifado-cq.md` (imagem no alto, coluna "Onde no sistema (legado)", 6 etapas: preparar, guardar, abrir estabilidade, consultar, dar saída, registrar destino); aba "9 · Fluxo"; roteiro **1.7** (etapas 5, 6 e 9); lista de fluxos marca o 7 como feito.
- **Achados do legado citados:** saída da retenção antes do vencimento aceita sem aviso (`DV-EST-068`); estabilidade sem tipo e sem acompanhamento no CQ (`DV-EST-071`, `074`, `075`); retenção invisível na consulta e na saída (`DV-EST-047`); lista de Movimentações vazia e observação perdida (`DV-EST-124`, `125`). **O código não guarda prazo de guarda.**
- **A validar:** prazo de guarda por produto; saída antes do prazo (proibida ou assinada); motivos e termo de descarte; pontos da estabilidade.
- **Próxima ficha:** 8, devolução e entradas (produção, avulsa, produto acabado).

## 2026-11-19 · Claude · Ficha 6 do passo 3: pedir, separar e entregar o material

- **Pedido do responsável:** seguir com a próxima ficha de fluxo.
- **Entregue:** `docs/roadmap/fluxo-06-solicitacao-separacao-atendimento.md` com imagem do fluxo no alto, coluna "Onde no sistema (legado)" e a tabela de 8 etapas (pedir, aprovar, separar, pesar, atender, encerrar, saída avulsa, consultar); nova aba "8 · Fluxo" na página do estudo; roteiro de implantação **1.6** (etapas 1, 5, 6 e 9); `fluxos-do-legado.md` marca o 6 como feito.
- **Achados do legado citados:** sem ordem de validade no atendimento (`DV-EST-048`); a mesma pessoa cria e aprova (`DV-EST-070`); atendimento e cancelamento sem justificativa (`DV-EST-045`, `061`, `165`); Central de Pesagem com erro de servidor (`DV-EST-067`); pedido de produção não testado (a ordem de produção não nasceu).
- **A validar:** FEFO obrigatório ou recomendado; aprovação sempre ou por tipo e valor; reserva do lote; limite da diferença de pesagem; situações exatas do pedido; cancelar atendimento já entregue.
- **Próxima ficha:** 7, almoxarifado do Controle da Qualidade.

## 2026-11-19 · Claude · Terceira camada de acesso: o Perfil do Principal

- **Pedido do responsável:** seguir (reunir a camada do Perfil na matriz). Pergunta paralela: **Ocupação** entra? Resposta: não, é só cadastro, nenhuma tela decide acesso por ocupação.
- **Entregue:** seção 6.7 de `docs/roadmap/funcoes-do-profissional.md`: como o Perfil libera telas e ações, a árvore de telas do Principal, o que o teste da rodada 2 mostrou (consulta que edita, lista negada mas edição aberta, 29 telas sem controle) e o **quadro das três camadas** (Perfil, função, Nível).
- **Falta:** o efeito do Perfil nos demais módulos (cada `02-matriz-de-permissoes.md` tem o inventário); próxima ficha de fluxo: 6, solicitação, separação e atendimento à produção.

## 2026-11-19 · Claude · Matriz completa do Nível 1/2/3 da GQ, tela por tela

- **Pedido do responsável:** seja o Nível 2 ou a função, o mapeamento do que cada um faz é muito importante.
- **Entregue:** a seção 6 de `docs/roadmap/funcoes-do-profissional.md` virou a **matriz tela × Nível 1/2/3**, em cinco tabelas (mudanças, plano de ação, desvios, planos corretivo e preventivo, autoinspeção e treinamento), com as travas por situação. Fonte: os 24 arquivos `Helpers/GerenciadorAcesso*.cs` e os controladores da GQ.
- **Achados:** a conferência fica na tela e no controlador, não na gravação; duas classes com nome trocado entre arquivos (a confirmar no teste); travas comentadas no Plano de Ação e no Registro de Resultado; não há segregação de funções para o Nível 3; o Registro de Resultado não usa o Nível (só o contato designado edita); o Treinamento usa permissão de função de menu do Principal.
- **Falta:** a terceira camada, o **perfil do Principal** (incluir, alterar, excluir por tela), para reunir na mesma aba.

## 2026-11-19 · Claude · Funções do profissional: o que cada uma faz no código do legado

- **Pedido do responsável:** a função cadastrada no profissional determina a execução de tarefas; buscar no código-fonte o que cada função faz, onde faz e o que isso representa.
- **Entregue:** `docs/roadmap/funcoes-do-profissional.md` e aba **"Funções do profissional"** na página do estudo. Cobre: o catálogo de 35 funções semeado no banco (numeradas pela ordem de inserção; confere com os números 19, 28, 29 e 34 usados no código); os **22 usos na Produção** (tela de Configuração de Sistema liga função a tipo: executor, chefe, revisor, autorizar início, cancelar solicitação, aprovar lote padrão); os **números fixos do CQ** (34 amostrador, 39 e 41 analistas, 48 chefe de subdivisão, 71 estabilidade); notificações, treinamento por função e auditor; e o **Nível 1, 2 e 3 do Grupo Perfil da GQ**, que é outro sistema de poder.
- **Achados:** o legado consulta a função de quatro jeitos sem padrão; a conferência fica na tela, não na gravação; números fixos no código dependem de cada banco (o 39 aparece como analista físico-químico no CQ e como AUDITOR no teste da GQ, a confirmar); a função "Revisor de Garantia de Qualidade" (19) autoriza aprovar lote padrão e **não** a pré-avaliação de mudança, que é do Nível 2 designado revisor na solicitação; função sem escopo, validade, treinamento nem histórico.
- **Proposta:** catálogo único de funções com **capacidades nomeadas**, concessão com área, validade e histórico, conferência no banco em toda gravação, separação de funções e Níveis da GQ absorvidos por funções. O exemplo do responsável (Revisor de GQ pré-avalia mudança) é o modelo do iLabs.
- **A validar:** nomes reais das funções 39 e 41 no banco do cliente; capacidades de cada função; destino dos Níveis 1, 2 e 3; função em mais de uma área; funções que exigem treinamento.
- **Roteiro de implantação 1.5:** a etapa 1 passa a incluir a concessão de funções com área e validade.

## 2026-11-19 · Claude · Coluna "Onde no sistema (legado)" nas fichas de fluxo

- **Pedido do responsável:** incluir o nome do módulo e da tela, porque nem todo leitor conhece o menu (exemplo: Controle da Qualidade › Solicitação de Análise › Solicitação de Análise).
- **Feito:** nas fichas dos fluxos 1 a 5, cada etapa ganhou a coluna **Onde no sistema (legado)**, no formato **Módulo › Menu › Tela**. Onde a etapa não tem tela no legado, diz "Não existe no legado (tela nova)" ou "Automático, sem tela". Os nomes vêm dos inventários de telas do legado (menus do Estoque, do CQ, do Principal e da GQ).
- **Limite:** são os nomes do legado. Os menus e telas do iLabs ainda não estão desenhados; quando forem, a coluna ganha o nome novo.
- **Regra para as próximas fichas:** toda tabela de etapas já nasce com essa coluna.

## 2026-11-19 · Claude · Passo 3, fluxo 5: guardar e movimentar o material dentro do estoque

- **Entregue:** `docs/roadmap/fluxo-05-movimentacao-interna.md` com a imagem do fluxo no alto (`docs/roadmap/diagramas/fluxo-05-movimentacao-interna.*`), 8 etapas, o que o fluxo exige de cada cadastro e pontos a validar. Nova aba "7 · Fluxo: movimentação interna". **Roteiro de implantação 1.4**: detalhe das etapas 1, 5, 6 e 9.
- **Fontes:** fluxo de Movimentação interna do legado (feito pelo código) e testes de tela do Estoque (CT-EST-030 a 045; DV-EST-016, 017, 018, 033, 034, 042, 044).
- **Achados do legado:** o endereçamento dizia "finalizado com sucesso" sem gravar (DV-EST-016, Alta), o que bloqueou os casos de endereçamento; mover lote aprovado da quarentena gravava a saída e não a entrada, fazendo o saldo sumir (DV-EST-044, Alta); a trava de quarentena foi desligada no código (só a lista da tela protegia); duas abas salvaram a mesma origem ao mesmo tempo, sem bloqueio; o usuário de outro grupo via todos os almoxarifados na Solicitação de Material; o histórico do lote não mostrava usuário, hora, análise nem laudo; a exclusão de endereço não pedia justificativa.
- **Proposta no iLabs:** a movimentação é um registro imutável, o saldo é sempre a soma delas, a saída e a entrada são uma só transação, o destino é conferido no servidor (cabe, mesmo material, tipo de local, almoxarifado do grupo), movimentações simultâneas são serializadas e o engano se corrige por estorno assinado.
- **A validar com a área:** um endereço guarda um só material; capacidade bloqueia ou avisa; estorno (quem, quando); lote em reanálise ou bloqueado; item controlado exige assinatura e segunda pessoa; transferência entre almoxarifados; endereço congelado durante inventário.
- **Próximo:** ficha 6 (solicitação, separação e atendimento à produção) ou outra ordem que o responsável preferir.

## 2026-11-19 · Claude · Passo 3, fluxo 4 (reprovado, reanálise e revalidação) e imagem do fluxo no alto de cada página

- **Sugestão do responsável:** em cada página de fluxo, primeiro a imagem do fluxo e o texto logo abaixo.
- **Feito:** imagens (PNG) dos fluxos 1 a 4, feitas de fontes Mermaid em `docs/roadmap/diagramas/*.mmd` e renderizadas por `docs/roadmap/ferramentas/renderizar-diagramas.mjs` (instruções no cabeçalho do script; nada entra no projeto do app). Laranja = o sistema confere (trava); vermelho = bloqueio; verde = resultado. O script `estudo-paginas.mjs` copia as imagens para `app/public/estudo/`; clicar na imagem abre inteira. Também corrigi o estilo da página (tabelas e imagens): o texto vem de HTML gerado e o estilo isolado do componente não o alcançava.
- **Ficha 4:** `docs/roadmap/fluxo-04-reprovado-reanalise-revalidacao.md` (9 etapas; o que o fluxo exige de cada cadastro; pontos a validar). Nova aba "6 · Fluxo: reprovado, reanálise e revalidação". **Roteiro de implantação 1.3**: detalhe das etapas 5, 6 e 9.
- **Achados do legado:** o destino do reprovado era garantido só pela lista da tela (recusa do servidor não testada); o relatório de reprovados (RM36) veio vazio com lote reprovado; o cadastro do Item não tinha o campo de classificação de reanálise, então a agenda ficou vazia; a regra que tirava do disponível o lote com reanálise vencida estava desligada (leitura do código; teste bloqueado); a reanálise e a revalidação não pediam justificativa; lote vencido era aceito na entrada; não existe destino final do reprovado (devolução ou destruição).
- **Conferido:** 293 testes, lint, formato, build e ponta a ponta; capturas de tela da página com a imagem.
- **A validar com a área:** destino final do reprovado; prazo e regra da reanálise; revalidação; lote de produção reprovado; bloqueio inteiro na reanálise de lote em uso; quarentena na movimentação comum.

## 2026-11-19 · Claude · Passo 3, fluxo 3: as regras do laboratório, a análise e o laudo

- **Entregue:** `docs/roadmap/fluxo-03-regras-analise-e-laudo.md` (Parte A: 5 etapas das regras de amostragem e de análise, com **versão aprovada**; Parte B: 8 etapas do dia a dia, da solicitação ao aviso ao Estoque; o que o fluxo exige de cada cadastro; pontos a validar). Nova aba "5 · Fluxo: regras, análise e laudo". **Roteiro de implantação 1.2**: detalhe das etapas 7 e 9.
- **Fontes:** fluxos do CQ feitos pelo código e defeitos confirmados nas telas (DV-CQ-002 a 009, 010, 029 a 033, 038, 043, 052).
- **Achados do legado:** regra de análise sem versão nem aprovador (não se sabe qual versão cada laudo usou); regra de amostragem sem método, plano, recipiente nem precauções, quantidade fixa e tolerância "absoluto" aplicada como percentual; qualquer usuário (até de consulta) aprovava o laudo; reprovar sem motivo; aprovar, emitir e corrigir sem histórico; laudo de lote vencido aprovado; emitir sem decisão; resultado de laudo liberado alterável; etiqueta sem laudo; o Estoque recebia "reprovada" antes do laudo.
- **Correção na redação:** a situação da solicitação tinha cinco etapas atribuídas e três cadastradas que nenhuma ação usava; ajustei o texto.
- **A validar com a área:** plano de amostragem, quem aprova a versão da regra, investigação ao sair do limite, teor, reanálise, padrões de referência, equipamento por ensaio, reabrir laudo, água e ambiente.
- **Próximo:** ficha 4 (reprovado, reanálise e revalidação) ou outra ordem que o responsável preferir.

## 2026-11-19 · Claude · Passo 3, fluxo 2: qualificar o fornecedor e comprar

- **Entregue:** `docs/roadmap/fluxo-02-compras-e-fornecedor.md` (Parte A: qualificação do fornecedor por material, 6 etapas; Parte B: compras, 4 etapas; o que o fluxo exige de cada cadastro; pontos a validar). Nova aba "4 · Fluxo: compras e fornecedor" na página do estudo. O **roteiro de implantação** (versão 1.1) ganhou o detalhe da etapa 7 (qualificar o fornecedor para cada material).
- **Fontes:** fluxo de Compras e avaliação do fornecedor, resultados dos testes do Estoque (CT-EST-160 a 168, DV-EST-019 a 023, 077 e 016), conformidade da GQ e modelo ideal (trava 5).
- **Achados:** no legado não existia situação do fornecedor; a coluna "Qualificado" mostrava SIM para quem tivesse sido avaliado; o recebimento nunca consultou a avaliação; a avaliação gravada não podia ser alterada nem tinha histórico; não existe auditoria de fornecedor; em compras, a Curva ABC aceitou período futuro, a regra de 12 meses estava comentada no código, e ninguém conseguiu finalizar nem baixar um pedido (árvore de funções sem Pedido de Compra; endereçamento não gravava).
- **Correção durante a análise:** uma primeira redação dizia que a Curva ABC "funcionou"; conferi o resultado dos testes e corrigi.
- **A validar com a área:** bloquear sempre ou permitir exceção assinada; qualificação por fornecedor + material ou por fabricante; critérios, nota de corte e validade; auditoria de fornecedor; **se Compras permanece no sistema**; mudança de fabricante exige requalificação; quem aprova.
- **Próximo:** ficha 3 (regras de amostragem e análise, solicitação, análise e laudo, do CQ).

## 2026-11-19 · Claude · Kits removido e aba "Roteiro de implantação"

- **Responsável:** "vamos remover o item Kits, não existe mais" e "faltou uma aba: o roteiro para implantação do sistema; essa aba é fundamental".
- **Kits:** retirado dos fluxos (33 em vez de 34), da planilha de telas (11 linhas viraram "eliminar") e registrado em `docs/decisoes.md`.
- **Roteiro:** `docs/roadmap/roteiro-de-implantacao.md` (versão 1): 11 etapas (preparar, acesso e pessoas, a empresa, listas de apoio, parceiros, estrutura física e equipamentos, materiais, qualidade do material, carga inicial, ensaio ponta a ponta, treinar e liberar), checklist do primeiro recebimento, quem decide, o que não pode ser pulado, pontos em aberto. Cobre hoje só o caminho do material; as outras áreas entram conforme as fichas de fluxo. Virou a **primeira aba** da página `/estudo/roadmap`.
- **Conferido:** 293 testes, lint, formato, build e ponta a ponta; captura de tela da aba olhada.
- **Em aberto no roteiro:** carga inicial de saldo, fiscal na implantação, aprovação prévia, pacote de validação.

## 2026-11-19 · Claude · Página "Estudo do roadmap" no sistema (substitui a tela de avaliação)

- **Pedido do responsável:** atualizar o site para ver como está ficando a página (e "não quero um questionário").
- **Feito (app):** a tela de avaliação em tabela foi **retirada**; o cartão do Início agora abre `/estudo/roadmap`, uma página de **leitura** com 4 abas (cadastros repetidos, ordem de cadastro, fluxo de recebimento e quarentena, todos os fluxos). O texto é gerado dos documentos `docs/roadmap/*.md` por `node scripts/estudo-paginas.mjs` (refazer o comando quando um documento mudar; o diagrama mermaid só aparece no arquivo do repositório). Nova dependência de desenvolvimento: `marked`.
- **Conferido:** 293 testes, lint, formato, build e ponta a ponta (com axe e contraste) passam; capturas de tela olhadas (Início e duas abas).
- **Retirar depois:** quando o estudo terminar, remover cartão, rota, pasta `estudo/` e o script.

## 2026-11-19 · Claude · Passo 3 iniciado: fluxo 1 (recebimento até a liberação da quarentena) e inventário dos 34 fluxos

- **Entregue:** `docs/roadmap/fluxo-01-recebimento-quarentena.md` (11 etapas: quem, o que exige antes, o que entra, o que o banco garante, falha do legado; o que o fluxo exige de cada cadastro global; checklist de implantação do primeiro recebimento; pontos a validar) e `docs/roadmap/fluxos-do-legado.md` (34 fluxos em 17 posições de ordem).
- **Fontes:** fluxos da equipe (Recebimento de materiais e Estoque quarentena), conferência pelo código e achados `DV-EST-001` a `DV-EST-009` do legado. As telas não foram lidas.
- **Principais falhas do legado que o fluxo expõe:** validade em branco virava 31/12/2099 e vencida era aceita; fornecedor não qualificado não era conferido; conferência e autorização aceitavam qualquer login; checklist reprovado podia ser usado; laudo sem conferir função de revisor; destinos da quarentena protegidos só pela tela; nota marcada como conferida por gatilho desligado.
- **Efeito nos passos 1 e 2:** qualificação de fornecedor e regras de amostragem/análise precisam existir antes do primeiro recebimento; a balança (equipamento) entra na ordem; campos do Material que o legado deixava opcionais (quarentena, lote, validade, análises) viram obrigatórios.
- **Pontos a validar com a área:** ordem de conferência e autorização; quando exigir aprovação prévia; divergência de quantidade; função de revisor e pessoa designada; calibração da balança; fiscal na entrada.
- **Próximo:** ficha 2 (compras e avaliação do fornecedor) e ficha 3 (regras e laudo do CQ), uma por vez.

## 2026-11-19 · Claude · Passo 2: dependências entre cadastros e ordem de cadastro (rascunho para validação)

- **Entregue:** `docs/roadmap/ordem-de-cadastro.md` e `ordem-de-cadastro.csv` (51 cadastros: os 50 do passo 1 mais o Produto, separado do Item). Script reprodutível em `docs/roadmap/ferramentas/dependencias.py` (lê o repositório do legado; gera `dependencias.json`).
- **Método:** ligações entre tabelas do legado (FOREIGN KEY e campos ID_), separando **exigida** (campo NOT NULL) de **opcional** (aceita vazio), e níveis calculados com as duas.
- **Resultado:** 4 fases (0 a 3). Fase 0 = base e listas (33 cadastros; 10 feitos, 3 em parte, **20 faltam**, todos listas simples). Fase 1: pessoa jurídica, almoxarifado em árvore, ambiente, apresentação, regras do CQ. Fase 2: Item, Produto, equipamentos, ponto de água. Fase 3: fórmula e numeração de lote. Sem ciclos.
- **Achado:** o banco do legado só exige unidade de medida no Item; o resto é opcional. O iLabs deve exigir mais (decisão no passo 3).
- **Limites:** só dependência de dados; a tela não foi lida (a obrigatoriedade pode ter sido na tela); dependências de fluxo ficam para o passo 3.
- **Próximo:** passo 3 (fluxos e informações de cada fluxo), começando pelo recebimento de matéria-prima até a quarentena.

## 2026-11-19 · Claude · Passo 1 refeito: cadastros repetidos e o que é pertinente para o Principal

- **Responsável:** "não quero um questionário"; o passo 1 é identificar os cadastros repetidos e se é pertinente trazê-los ao Principal, porque numa implantação (mesmo só com os 5 módulos do IVB) não se cadastra o Item sem os cadastros de que ele depende.
- **Entregue:** `docs/roadmap/cadastros-repetidos.md` (análise pronta, sem perguntas): 15 cadastros repetidos de verdade (12 vão para o Principal, 3 viram serviço comum), 7 que parecem repetidos mas não são, o que fica no módulo, e a ordem de cadastro do Item como exemplo (provada pelas ligações das tabelas).
- **Descobertas:** Produto (Produção) já aponta para o Item (Estoque); há círculo Item ↔ Local no Estoque; a qualificação de fornecedor do legado está presa à nota fiscal, não ao material.
- **Correção de erro meu:** o estudo de 18/11 tratava "tipo de água" do CQ como cópia; pelos campos parece outra coisa (a confirmar).
- **A tela de avaliação no Início está obsoleta** (publicada no PR #49, em formato de tabela). Uma versão "uma pergunta por vez" foi feita só localmente e **descartada**. Sugestão: retirar cartão, rota e pasta `estudo/` na próxima publicação (aguarda ok).
- **Próximo:** passo 2, a ordem de cadastro de todos os cadastros nos nove módulos.

## 2026-11-18 · Claude · Tela de avaliação dos cadastros globais, com cartão na página inicial

- **Pedido do responsável:** "um card no sistema depois do login", chamando a tela de avaliação.
- **Feito (app):** cartão "Estudo do roadmap" no Início (abre `/estudo/cadastros-globais`) e a tela `app/src/app/estudo/`: lista dos 50 cadastros com filtros, ficha por cadastro (decisão: concordo / com ajuste / discutir, e comentário), as 6 perguntas em aberto, andamento e "Resumo para colar no chat".
- **Dados:** gerados da planilha `docs/roadmap/cadastros-globais.csv` por `node scripts/estudo-cadastros.mjs` (a planilha continua sendo a fonte; refazer o comando se ela mudar).
- **Limites (de propósito):** não grava no banco; as respostas ficam só no navegador de quem avalia e saem pelo resumo, que vai ao chat e então ao git. A tela não tem função de permissão: qualquer pessoa logada a vê (não há regra de negócio nela). Não aparece no menu lateral, só pelo cartão e pela busca de telas.
- **Conferido:** 294 testes, lint e build passam. **Não conferido:** a tela vista no navegador, logada (precisa do ambiente com login).
- **Retirar depois:** quando o estudo terminar, remover o cartão, a rota e a pasta `estudo/`.

## 2026-11-18 · Claude · Passo 1 do estudo: cadastros globais (rascunho para validação)

- **Método do responsável:** 1) cadastros globais para o Principal, 2) interdependências, 3) fluxos e informações, 4) só então telas e ondas. Este é o passo 1.
- **Entregue:** `docs/roadmap/cadastros-globais.md` e `cadastros-globais.csv` (50 cadastros: 39 Principal, 6 no módulo, 5 plataforma). Base: 650 tabelas dos 9 módulos, cerca de 30 comparadas coluna a coluna.
- **Achados:** pessoa jurídica em 4 versões; equipamento em 3; unidade de medida em 3; material em 2 modelos (Item do Estoque e Produto/Insumo da Produção); DCB, acondicionamento e embalagem copiados em Estoque e Produção.
- **Em aberto (seção 5 do documento):** material único, qualificação de fornecedor, Local físico/Posto, SJB e Nível de Segurança, Instrumento × Equipamento, dados fiscais.
- **Próximo:** passo 2 (interdependências e ordem de construção). O roadmap de telas anterior fica suspenso até o passo 4.

## 2026-11-18 · Claude · Correção de escopo: o iLabs é completo (nove módulos)

- **Responsável:** "o nosso sistema será completo... remodelado e completo"; não é versão igual à do IVB. Gravado em `docs/decisoes.md`; aviso no topo de `docs/roadmap/roadmap-de-telas.md`.
- **Efeito:** o roadmap de 18/11 (cinco módulos) está **incompleto**. Falta classificar Produção (~76 linhas de inventário), Comercial (~39), Rastreabilidade (~32) e OPE (~31) e reabrir os itens "adiar". **Próximo:** refazer o roadmap com os nove módulos.

## 2026-11-18 · Claude · Estudo do roadmap de telas (rascunho para validação; nada construído)

- **Pedido do responsável:** avaliar todos os repositórios do LabMedSys/iLabPharma e definir "as telas certas no momento certo" (base Principal, depois Estoque, CQ etc.).
- **Entregue:** `docs/roadmap/roadmap-de-telas.md` (ondas 0 a 7, critérios, travas, mapa do edital do IVB, o que não construir, 13 decisões em aberto com a onda em que cada uma é necessária, riscos) e `docs/roadmap/telas-do-legado-para-o-novo.csv` (as 248 telas dos cinco módulos do IVB, cada uma com classe, onda e o que vira no iLabs).
- **Conclusões principais:** são ~84 telas novas (não 248); o lote com situação única e a assinatura eletrônica vêm antes das telas de Estoque e CQ; Estoque e CQ são uma fatia só (recebimento até o laudo); a GQ se constrói pelas travas; reclamação e recolhimento não existem no legado e entram como construção nova.
- **Limites:** a classificação das telas é proposta minha, feita pelos inventários, fluxos, integrações e diagnóstico (não li cada tela); sem estimativa de datas. Fora do escopo do IVB: Produção, OPE, Comercial, Rastreabilidade.
- **Próximo:** o responsável valida e responde D1, D6, D11, D12 e D13; depois, plano detalhado da Onda 1 e desenho do modelo "situação única do lote".

## 2026-11-18 · Claude · Migração 23 (exportar e imprimir Profissionais) APLICADA no Supabase

- **Autorização do responsável** ("pode aplicar", 18/11/2026), depois dos testes. Registro e conferência: `banco/execucao/2026-11-18-migracao-23/resultado.md`.
- **Antes:** a auditoria só aceitava I/A/E; nenhuma função nova existia; 0 profissionais; **todas as listas do app têm função mapeada** em `funcao_do_cadastro` (necessário porque "Imprimir" agora registra antes de abrir a impressão).
- **Depois (banco real):** ação X aceita na auditoria; `exportar_profissionais` e `registrar_impressao` só para quem está logado; funções internas fechadas à API; máscara conferida (`***.982.247-**`); avisos de segurança só os conhecidos.
- **Ordem de entrega cumprida:** com a migração no banco, o app da etapa 4 já pode ser mesclado e publicado.
- **Não provado:** exportar e imprimir pela tela contra o banco real (0 linhas X na auditoria por enquanto).

## 2026-11-15 · Claude · Etapa 4 do Profissional: exportar e imprimir com permissão, dados mínimos e registro (migração 23 NÃO aplicada)

- **Banco (migração 23, `20261120090000_exportar_profissionais.sql`):** `ilab.exportar_profissionais` (busca, situação, grupo e cargo principal; só código, nome, **CPF mascarado** `***.982.247-**`, cargo principal, setor, grupo, cargo, matrícula e situação; sem mãe, pai, identidade, endereço, telefones, e-mail nem nascimento; exige a função "imprimir" de Profissionais); `ilab.registrar_impressao`; a **auditoria ganha a ação X** (quem, quando, filtros e quantas linhas, sem guardar os dados; imutável como o resto). Testes do banco: **1.020 de 1.020** (41 novos nesta migração).
- **App:** a lista de Profissionais ganha os filtros **Grupo** e **Cargo principal**, o botão **Exportar (CSV)** (só com "imprimir"; Excel em português: ponto e vírgula, UTF-8 com marca, proteção contra fórmula), CPF mascarado na lista e na impressão, e **Imprimir só abre depois que o banco registra** (vale para todas as listas). Histórico mostra a ação X como "Exportação ou impressão". Testes do app **281 de 281**, build e navegador **26 de 26**, lint, tipos e formatação com saída 0.
- **Honestidade sobre os limites:** o navegador imprime; o banco consegue **registrar, não impedir** (Ctrl+P continua existindo). O CPF mascarado na lista é só apresentação: o dado inteiro chega ao navegador de quem pode consultar o cadastro.
- **ORDEM DE ENTREGA (importante):** a lista passa a chamar `ilab.registrar_impressao` ao imprimir. **Aplicar a migração 23 no Supabase ANTES de mesclar e publicar o app**; senão "Imprimir" falha em todas as listas ("função não existe") até a migração entrar.
- **Pendências:** autorização para aplicar a 23; PR da etapa 4; prova ao vivo do CEP; CPF de excluído (aguarda ok); listas de sexo e órgão da classe; mãe obrigatória; aba Histórico com nomes técnicos das colunas.
## 2026-11-15 · Claude · AI Know: chave "Perguntar à AI Know", resumo com palavras próprias e modelo Haiku (em teste)

- **Chave na tela:** caixa discreta "Perguntar à AI Know" abaixo do campo. Ligada, toda pergunta vai à IA sem digitar o nome; digitar "AI Know," continua valendo e liga a chave. É só roteamento da tela: permissão, Confidencial e limites seguem no servidor. App: 48 testes na tela, com acessibilidade.
- **Tela mais limpa (pedido do responsável):** a chave virou um interruptor (`role="switch"`) discreto sob o campo; a tela vazia mostra só o nome e uma frase ("Todo conhecimento da sua indústria, a uma pergunta de distância."); os textos de orientação saíram de baixo do campo e foram para um painel "Como usar" na lateral direita (telas largas) ou um bloco recolhível (telas estreitas). App: 50 testes na tela. Não conferido visualmente no navegador.
- **Instruções da IA:** respeita o tamanho/formato pedido ("2 parágrafos", "em 3 linhas") e, em resumo/síntese/explicação, reescreve com as próprias palavras em texto corrido, sem copiar nem listar documento por documento; diz o que não foi encontrado.
- **Modelo:** padrão trocado para `claude-haiku-5-5` (critério do responsável: custo-benefício, não só preço). Função `perguntar-kb` republicada (versão 4). **Em teste:** comparar na tela com a mesma pergunta que o Sonnet respondeu (resumo do módulo Principal); se a qualidade não servir, voltar ao Sonnet pelo segredo `KB_IA_MODELO=claude-sonnet-5-5`, sem mexer no código.
- **Achado:** o documento "Acesso ao sistema - Documento Completo (confidencial)" está classificado como Público e foi enviado à IA; a regra olha o campo, não o título. Reclassificar é decisão do responsável (os 8 documentos atuais estão todos como Público).

## 2026-11-15 · Claude · AI Know: correção do "statement timeout" (regras de acesso lentas) e, com o nome, só a IA

- **Defeito achado em uso real:** a pergunta "AI Know, gere pra mim um resumo do módulo principal..." falhou com "canceling statement due to statement timeout". Causa medida: a busca da IA usa "qualquer palavra" e casa com quase todos os 2.075 trechos; a regra de acesso (RLS) chamava `empresa_atual()` e `pode()` uma vez por linha. Com a pessoa logada: **5.011 ms** (sem a regra: 22 ms); o limite da pessoa logada é 8 s.
- **Correção (migração 24, `20261121090000`):** as regras de acesso de `kb_documentos`, `kb_documento_versoes`, `kb_trechos`, `kb_processamento`, `kb_fontes`, `kb_regras` e `kb_ia_interacoes` passam a chamar as funções dentro de `(select ...)`, calculadas uma vez por consulta. **Nenhuma regra mudou** (mesma empresa, mesma função, mesmo confidencial). Provado no banco real numa transação desfeita: 5.011 ms caiu para 29 ms. Teste novo trava a forma rápida (991 testes no banco).
- **Decisão do responsável:** com o nome "AI Know" a tela só chama a IA (não roda a busca de documentos); sem o nome, só a busca. "Nada encontrado" só aparece na busca sem o nome. App: testes ajustados.
- **Pendência:** a migração 24 só entra no Supabase com a autorização do responsável. A espera de cerca de 1 minuto da IA (raciocínio do modelo) segue como ponto a melhorar.

## 2026-11-15 · Claude · AI Know no ar (IA ligada) e a IA só responde quando a pergunta começa com "AI Know"

- **Aplicado com autorização do responsável:** migração 23 no Supabase e função `perguntar-kb` publicada (versão 3). A chave `ANTHROPIC_API_KEY` foi cadastrada pelo responsável como segredo (nunca passou pelo chat nem por arquivo).
- **Primeira chamada real funcionou** (citações [1], [2] com trecho exato e link). Defeito achado no registro de uso: a resposta saía cortada porque o limite de 1500 tokens de saída era gasto em parte "pensando". Limite subiu para 4096 e, se ainda cortar, a resposta traz o aviso "A resposta ficou longa e foi interrompida" (Deno: 75 testes).
- **Decisão do responsável:** a IA só é chamada quando a pergunta começa com o nome "AI Know" (aceita maiúsculas, "AIKnow", "A.I. Know", vírgula, dois pontos, hífen). Sem o nome é só busca nos documentos (rápida, sem custo). Isso é só roteamento da tela (`lerPedido` em `buscar.ts`); permissão, Confidencial e limites continuam no servidor, em toda chamada. Só o nome, sem pergunta, não faz nada. Texto de ajuda sob o campo explica. App: 269 testes.
- **Custo observado:** cerca de 15 a 17 mil tokens de entrada por pergunta (8 trechos). Conferir o consumo real no console da Anthropic.
- **Pendências:** permissão própria da IA (`kb.ia`) e limite diário por pessoa; revisão (2d); medir com as 24 perguntas de avaliação; respostas ainda saem mais longas que as "cerca de 10 linhas" pedidas (ajustar instrução se o responsável quiser).

## 2026-11-15 · Claude · AI Know: resposta com IA e citações (Fase 2c) construída, sem aplicar nem publicar

- **Pedido do responsável:** implementar a IA, testar e só depois colocar a permissão. Plano Max não cobre a API; a conta e a chave na API da Anthropic são do responsável (explicado a ele).
- **Banco (migração 23, `20261120090000_base_conhecimento_ia_perguntar.sql`, NÃO aplicada):** `kb_buscar_para_ia` (acesso da pessoa, só Público ou Interno, qualquer palavra da pergunta, sem texto repetido, no máximo 3 trechos por documento e 12 no total), `kb_ia_interacoes` (registro de cada pergunta, só a própria pessoa vê) e `kb_registrar_interacao` (só chave de serviço). Banco: 990 testes.
- **Função `perguntar-kb` (NÃO publicada):** confere a sessão e `kb.documentos`; sem a chave `ANTHROPIC_API_KEY` responde "ainda não ativada" (503) e a busca segue; sem trechos responde "não encontrei" sem chamar o modelo; com trechos, manda cada um como documento com citações nativas e devolve o texto ligado às fontes ([1], [2]…); falha do provedor vira mensagem simples; registra o consumo; nada do texto dos documentos vai ao log. Modelo padrão `claude-sonnet-5-5` (segredo opcional `KB_IA_MODELO`). Deno: 74 testes (16 novos).
- **Tela:** a resposta da IA aparece acima dos cartões de documentos, com a fonte, o trecho citado e o aviso "gerada por IA, ainda não validada"; a busca nunca espera pela IA. App: testes novos da tela e de `FuncoesDeBorda.perguntarIa`.
- **Permissão:** por ora vale `kb.documentos`; a função própria da IA (`kb.ia`) vem depois, a pedido do responsável. Enquanto isso, quem consulta documentos poderia gastar crédito: hoje só o responsável usa.
- **Para ligar (só com autorização do responsável):** (1) criar conta e chave na API da Anthropic, com limite mensal de gasto; (2) aplicar a migração 23; (3) cadastrar o segredo `ANTHROPIC_API_KEY` na função e publicar `perguntar-kb`; (4) testar na tela com perguntas reais.
- **Não provado:** a chamada real ao provedor (testes usam um modelo de mentira); o formato exato da resposta com citações foi conferido só pela documentação. Primeira chamada real deve ser conferida pelo responsável.

## 2026-11-15 · Claude · AI Know em formato de conversa

- **Pedido do responsável:** a tela do AI Know deve parecer o chat do Claude, sem combos; depois vem a IA.
- **Feito (`app/src/app/base-conhecimento/buscar.ts`):** tela vazia com título e caixa de pergunta; ao enviar (Enter; Shift + Enter pula linha) a pergunta aparece à direita e a resposta embaixo, com os mesmos cartões de antes (trecho marcado, **Ver mais**, trecho anterior/seguinte, **Abrir documento**). As perguntas ficam empilhadas; a caixa fica fixa embaixo. **Sem filtros** de tipo, módulo e fonte (a busca roda sobre tudo o que a pessoa pode ver). `?q=` ainda faz a primeira pergunta. A conversa vive só na tela (não é gravada) e some ao sair.
- **Correção de passagem:** o "Ver menos" comparava o id com ele mesmo (`id !== id`); agora filtra certo.
- **Não mexi no banco:** `kb_buscar` continua aceitando tipo, fonte e módulo; a tela só não os usa mais. Quando a IA entrar, a resposta escrita ocupa o lugar do "N documentos encontrados".
- **Testes:** `npm run verificar` completo OK (21 testes da tela). **Não conferi o visual no navegador**: o responsável testa.

## 2026-11-15 · Claude · Correção da verificação "Aplicação" que falhou no GitHub depois do PR #39

- **O que aconteceu:** o PR #39 (ficha do Profissional e CEP por API) foi mesclado e a verificação "Aplicação" do GitHub **falhou**: 243 testes passavam, mas um **erro não tratado** (`matchMedia is not a function`, no ambiente de teste do GitHub) derrubava a execução.
- **Causa (erro meu):** numa correção de lint, tirei um `?.` do código e **não rodei os testes de novo**; na verificação final eu filtrei a saída e escondi a linha "1 error". Não é defeito do produto (o navegador sempre tem `matchMedia`).
- **Correção:** o teste agora simula `matchMedia` (como já fazia com `scrollIntoView`); o código do produto não mudou. Conferido com o **código de saída** de cada passo: lint, tipos, formatação, testes do app (243 de 243, sem erro oculto), build e navegador (26 de 26) todos com saída 0.
- **Lição para quem trabalha aqui:** conferir o código de saída e a linha "Errors" dos testes, não só "passed".

## 2026-11-15 · Claude · Ficha do Profissional redesenhada e busca de CEP por API (função `buscar-cep` PUBLICADA no Supabase)

- **Pedido do responsável:** a tela do Profissional não agradou ("algo mais atual"); CEP por API gratuita; esquecer o parâmetro `usa_estoque`; opinar sobre reaproveitar o cadastro de CPF excluído.
- **Tela nova (só app, nada no banco):** "ficha" com cartão-resumo vivo (avatar, nome, cargo, setor, anel de obrigatórios), índice de seções que acompanha a rolagem com o estado de cada uma, um cartão por seção, CEP que preenche sozinho ao completar os 8 números (campos preenchidos piscam), máscara de CPF e CEP, ocupações e funções em etiquetas com busca por digitação (novo componente `ui/combobox.ts`, padrão ARIA) e estrela do cargo principal, confirmação das alterações com **resumo do que mudou** e motivo, barra flutuante com Ctrl+S. Responde ao celular (índice vira faixa rolável). Tema claro e escuro pelos tokens. Conferido a olho (computador e celular).
- **CEP por API:** função de servidor `supabase/functions/buscar-cep` (BrasilAPI, gratuita). Procura primeiro na base do banco (`ilab.buscar_cep`, com a sessão da pessoa); se não achar, consulta a API, casa o município com o IBGE e **guarda na base**; só o CEP sai do sistema; API fora do ar → "digite o endereço". 12 testes Deno (58 no total). **Publicada no Supabase em 15/11/2026, com a autorização do responsável** ("pode publicar"): `buscar-cep`, versão 1, ativa, sem token do Supabase na porta (`verify_jwt` desligado, como as outras: ela mesma confere a sessão). Conferido: o conteúdo no Supabase é o testado (3 arquivos). **Não provada ao vivo:** o ambiente desta sessão não alcança o Supabase nem a BrasilAPI. Prova sugerida: Profissionais, Novo, CEP 01310-100 (deve vir Avenida Paulista, Bela Vista, São Paulo, SP); depois conferir o registro da função e a linha nova em `ilab.logradouros`. A tela nova (ficha) e o cliente do CEP **só estão na branch `main-oomvmm`**: o site só os mostra depois de um novo PR para a `main`.
- **Testes:** app **243 de 243**, ponta a ponta **26 de 26** (axe na ficha e na janela de confirmação), funções Deno 58 de 58, tipos, lint e formatação limpos. Banco não mudou.
- **`usa_estoque`:** abandonado a pedido ("muito planejado"); a coluna fica desligada, sem tela.
- **CPF de excluído, opinião registrada:** reaproveitar o cadastro excluído (restaurar e editar) é melhor que criar um segundo: mantém **uma pessoa, um cadastro**, e as assinaturas e o histórico continuam ligados a ela. Desenho proposto: ao salvar um CPF que já existe como excluído, o sistema avisa e oferece restaurar e editar (exige a função de restaurar, com motivo); o banco passa a recusar CPF repetido também entre excluídos. **Aguarda o ok do responsável.**
- **Pendências:** provar `buscar-cep` ao vivo; PR da ficha para a `main`; CPF de excluído; etapa 4 (impressão e exportação com filtro e permissão, CPF mascarado na lista); lista de sexo e órgão da classe; mãe obrigatória.

## 2026-11-15 · Claude · Migrações 20, 21 e 22 aplicadas no Supabase (Profissional completo)

- **Autorização do responsável** ("pode aplicar", 15/11/2026), depois dos testes (635 de 635). Registro completo: `banco/execucao/2026-11-15-migracoes-20-22/resultado.md`.
- **Aplicado em ordem:** 20 (`profissional_completo`), 21 (`dados_de_apoio_profissional`: 27 UF, 5.571 municípios, 2.538 ocupações, 33 órgãos, 6 operadoras) e 22 (`sem_exclusao_fisica_search_path`, que corrige um aviso do Supabase trazido pela 20).
- **Achado antes de aplicar:** o banco real tem migrações `kb_*` (base de conhecimento, outra linha de trabalho; na hora não estavam nesta branch e agora vieram pela mescla com a `main`) e `colunas_editaveis` tinha a entrada `kb_documentos`. A migração 20 reescreve a lista inteira; **mantive a entrada** antes de aplicar. Quem trouxer as migrações `kb_*` para este repositório deve conferir essa lista.
- **Como a 21 entrou:** os 327 KB foram buscados pelo próprio banco no repositório público e executados só depois de conferir o hash; a extensão `http` ficou ligada apenas durante a aplicação e foi removida (conferido).
- **Conferido no banco real:** contagens, RLS em todas as tabelas, só `SELECT` para `authenticated` nas tabelas novas, funções novas só para `authenticated`, gatilhos, `kb_documentos` intacto. Avisos de segurança: só os já conhecidos.
- **Não provado:** o cadastro pela tela contra o banco real. Sem profissionais gravados antes, nada ficou incompleto.
- **Para o app novo aparecer no site:** o site publica a partir da `main`; esta linha de trabalho está na branch `main-oomvmm`, que ainda precisa ser levada à `main` (decisão do responsável).
- **Numeração:** a base de conhecimento (outro chat) usa nos textos as migrações 15 a 19; as do Profissional completo viram **20, 21 e 22** (a ordem em que entraram no banco). Os arquivos têm nomes por data e não colidem.

## 2026-11-14 · Claude · Nome da IA: AI Know

- **Decisão do responsável:** a IA se chama **AI Know** (alusão a "I know"; AI = Artificial Intelligence, em inglês). Pendente do responsável: conferir se o nome já é usado por outro produto.
- **Feito:** a opção do botão flutuante e o título da tela de busca agora dizem **AI Know**. A busca continua a mesma; a IA entra nesse lugar quando existir (Fase 2c). Nada mudou no banco.
- **Testes:** `npm run verificar` completo.

## 2026-11-14 · Claude · Início sem "Por onde começar" e botão "Base de conhecimento"

- **Pedido do responsável:** tirar o card "Por onde começar" da tela inicial e trocar o texto "Buscar na base de conhecimento" do botão flutuante. A entrada da Base de conhecimento é o ponto de partida da futura IA (nome em avaliação: **AI Know**).
- **Feito:** card removido (a **Minha segurança** continua no menu do avatar e na pesquisa Ctrl + K); a opção do botão agora é **Base de conhecimento** (continua abrindo a busca). Escrevi "de", como no resto do produto, e não "do". Título da tela Buscar não mudou.
- **Testes:** `npm run verificar` completo OK.

## 2026-11-14 · Claude · Importador: documento que cita `urldesenv` entra como Confidencial

- **Decisões do responsável:** (1) os cerca de 20 Markdown que citam `urldesenv` entram como **Confidenciais** ("não vejo problemas"); (2) **sem campo Módulo** no cadastro (o filtro Módulo só vale para o que o importador trouxer); (3) imagens do legado: **ainda vai testar**, nada a fazer por ora.
- **Feito:** `CONFIDENCIAL_PELO_CONTEUDO` em `banco/importador/src/config.mjs`; `classificar` marca Confidencial quando o **texto** cita `urldesenv` (além de quando o nome diz "confidencial" ou "seguranca-e-acesso"). Teste novo em `testes/importador.test.mjs` (importador: 37 testes). Efeito colateral aceito: o Markdown "geral" de regras, que ainda traz a entrada do glossário sobre `urldesenv`, também entra como Confidencial até o outro chat mover essa entrada para o arquivo de segurança.
- **Pendente:** pedir ao outro chat que mova essa entrada (linha 38 do `regras-de-negocio-detalhadas-geral.md`); o responsável roda o ensaio do importador, depois `--limite=10`, depois tudo; depois medir a busca com as 24 perguntas.
- **Não feito:** nada commitado; nada aplicado no Supabase (não há migração nova).

## 2026-11-14 · Claude · Ajustes do botão flutuante e do menu

- **Pedidos do responsável (após testar o botão):** (1) tirar a **Base de conhecimento do menu lateral**; (2) trocar o ícone "+" por algo parecido com os da IA; (3) **Documentos** deve abrir a **lista** de documentos, e não o cadastro de um documento novo.
- **Feito:** (1) o grupo ganhou `lateral: false` (sai da barra lateral e **continua na pesquisa de telas, Ctrl + K**; as rotas não mudaram); (2) ícone novo `brilho` (estrela grande e duas pequenas, o símbolo de IA) no botão fechado, e o de fechar (X) quando aberto; (3) a opção virou **Documentos** → `/base-conhecimento/documentos` (a lista; o cadastro novo continua no botão **Novo documento** dentro dela). Como as duas opções agora só abrem telas de consulta, **as duas valem para quem pode consultar documentos** (antes, "cadastrar" exigia incluir).
- **Testes:** app 219; `npm run verificar` completo OK.

## 2026-11-14 · Claude · Botão flutuante de ações rápidas (cadastrar ou buscar)

- **Pedido do responsável:** botão/ícone flutuante que, ao clicar, abre as opções de cadastrar ou buscar. Respostas: aparece em **todas as telas**; por enquanto **duas opções**: Documentos (cadastrar) e Base de conhecimento (buscar).
- **Feito:** componente `il-acoes-rapidas` (`compartilhado/ui/acoes-rapidas.ts`) dentro da moldura da área logada (`layout.ts`), no canto inferior direito, escondido na impressão. Abre **Cadastrar documento** (`/base-conhecimento/documentos?criar=1`, que já abre o formulário novo) e **Buscar na base de conhecimento** (`/base-conhecimento/buscar`). Fecha com Esc, clique fora, nova clique no botão ou ao escolher uma opção. Acessível (nome do botão, `aria-expanded`, foco visível pelo estilo global). Ícones novos `mais` e `fechar`.
- **Permissões (as mesmas do menu; a decisão final continua do banco):** "Cadastrar documento" só aparece para quem pode **incluir** documentos; "Buscar" para quem pode consultar; quem não pode nenhuma das duas não vê o botão.
- **Testes:** app 217 (10 novos: aberto e fechado, as duas opções e seus endereços, Esc, clique fora, permissões, acessibilidade, presença na moldura); `npm run verificar` completo OK (e2e com acessibilidade e contraste).
- **Não feito:** as opções são só as duas combinadas; outras ações (por exemplo, buscar telas ou regras) ficam para quando o responsável pedir. Não houve mudança no banco.

## 2026-11-14 · Claude · Início: sem cartão da Base de conhecimento

- **Pedido do responsável:** remover o cartão **Base de conhecimento** da página inicial; ela será aberta por **botões flutuantes** (cadastrar ou buscar), e não por um cartão de módulo. **Feito:** o cartão saiu de `modulos.ts` (a página inicial fica só com os cartões "em breve"), com o teste atualizado; o menu lateral e as rotas não mudaram. `npm run verificar` completo OK (app 207 testes).
- **Confirmado pelo responsável (14/11/2026):** a pesquisa com imagem (por título e legenda, migração 19) **funcionou** na tela publicada.
- **Falta:** os botões flutuantes (cadastrar e buscar) ainda **não existiam** (o botão foi feito depois: entrada acima); a entrada era só pelo menu lateral; o campo Módulo para documentos enviados à mão e o `urldesenv` nos demais Markdown seguem em aberto.

## 2026-11-14 · Claude · Base de conhecimento: busca única (sem tela Regras), imagens por título e legenda, filtro por módulo (migração 19 APLICADA)

- **Alinhamento do responsável:** "teremos um único lugar para realizar as buscas/pesquisas/pedidos": o **Buscar**, sobre os **Documentos**. O robô gera manuais, regras e fluxos (texto e imagem) e tudo entra em Documentos; depois entra a IA, no mesmo lugar. Respostas: (1) tirar a tela Regras: **sim**; (2) imagens: a pesquisa é **pelo título e pela legenda**; (3) filtro novo: **apenas por módulo**.
- **Tela Regras retirada** (arquivos, rota e testes). O catálogo `kb_regras` (migração 18, aplicada e vazia) **fica em pausa**; o importador **só o importa com `--regras`** (por padrão, só documentos). As regras são achadas pelo Buscar: cada regra do Markdown tem título com o código.
- **Migração 19 (`20261119090000_base_conhecimento_imagens_modulo_e_busca_por_titulo.sql`, NÃO aplicada):** documentos aceitam PNG, JPG, JPEG e WEBP (versão, regra do caminho no Storage e bucket); a versão de imagem já nasce "pronta" (sem texto a ler) e a função de marcar o processamento não mexe nela; `kb_buscar` acha também pelo **título, legenda e identificação oficial** (vale para qualquer documento, inclusive os sem texto legível) e aceita `p_modulo`; `kb_modulos` lista os módulos. O módulo vem do caminho do arquivo na fonte (`homologacao/<módulo>/...`; `Documentação/` é o módulo "Documentação"); documento enviado pela tela (sem fonte) não tem módulo. Testes `testes_kb_imagens_e_modulo.mjs`: banco **857 de 857**.
- **App:** o Buscar ganhou o filtro **Módulo** (nome para a pessoa e contagem), mostra o módulo no resultado, mostra a **legenda** quando o documento foi achado pelo título (selo "Imagem" nas imagens; sem "Ver mais" quando não há trecho); o envio aceita imagem (PNG, JPG, JPEG, WEBP) e não pede leitura de texto para ela; a aba **Versões** mostra a imagem (título e legenda como texto alternativo) e diz que a imagem é achada pelo título e pela legenda. **App: 207 testes.**
- **Não feito (pergunta ao responsável):** o importador **não traz imagens** do legado (continuam de fora, como "tipo fora do piloto"); falta decidir de onde vêm título e legenda delas (o robô vai gerar?). A função de servidor `processar-versao` **não foi alterada** (o banco já trata a imagem como pronta).
- **Migração 19 APLICADA no Supabase** em 14/11/2026, com a autorização do responsável ("Sim, os dois"), e conferida no banco real (tipos de arquivo e bucket, uma só `kb_buscar` com módulo opcional, permissões, avisos só os conhecidos); a busca nova achou "quarentena" no fluxo e na RDC 658 com os 3 documentos existentes. Registro em `banco/execucao/2026-11-14-migracao-19/resultado.md`. Onde o texto acima diz "NÃO aplicada", vale este parágrafo.
- **Achado:** o filtro Módulo está **vazio** hoje, porque os 3 documentos foram enviados pela tela, sem pasta de origem. **Decisão do responsável:** acrescentar um campo Módulo ao cadastro do documento (lista) para os enviados à mão, ou o módulo vale só para o que o importador traz?
- **Falta (depende do responsável):** a decisão do campo Módulo; rodar o importador (só documentos); decidir sobre o `urldesenv` nos demais Markdown.
## 2026-11-14 · Claude · Base de conhecimento: catálogo de regras de negócio (migração 18 APLICADA), importador e tela Regras

- **Migração 18 APLICADA no Supabase** (`LabPharma`) em 14/11/2026, com a autorização do responsável ("autorizado"; entendi como a aplicação da migração 18, e a decisão sobre o `urldesenv` nos demais Markdown segue em aberto), e conferida no banco real: tabela com RLS, política restritiva da confidencialidade, gatilhos, funções de importação só da chave de serviço, consulta só para usuário logado, avisos só os conhecidos. **0 regras importadas**: a tela Regras abre vazia até o importador rodar. Registro em `banco/execucao/2026-11-14-migracao-18/resultado.md`. Onde o texto abaixo diz "NÃO aplicada", vale este parágrafo.

- **Origem:** o outro chat (regras e manuais do legado) entregou 1.431 regras estruturadas (`regras.jsonl`, uma por linha, campos separados) e levantou 4 pontos. O responsável respondeu **"Sim, a, b e c"**: (a) separar as regras por confidencialidade, (b) construir o catálogo, (c) o importador deixa de fora o que foi superado. O outro chat gerou os arquivos separados (PR 163 do legado, mesclado): `regras-geral` (1.140, Interno) e `regras-seguranca-e-acesso` (291, Confidencial), cada linha com o campo `confidencialidade`; no Markdown o rótulo "Código anterior (esta regra substitui)" faz a busca por `RN-PRI-033` achar a regra nova. **Conferi no legado:** o arquivo geral em JSON não cita o `urldesenv`, mas o **Markdown geral ainda tem uma entrada de glossário** que o descreve (linha 38): pedido de correção ao outro chat. Em ~20 outros Markdown (telas de login, defeitos, rodadas de execução) o assunto também aparece e entrarão como Interno: **decisão do responsável pendente**.
- **Banco, migração 18 (`20261118090000_base_conhecimento_catalogo_de_regras.sql`, NÃO aplicada):** `kb_regras` (campos separados, listas, confidencialidade por regra, marca "sumiu da fonte", índice de busca que se mantém sozinho, auditoria por gatilho); regra confidencial só para quem tem a função dos documentos confidenciais; funções de importação só para a chave de serviço (`kb_importar_regras`: nova, alterada ou igual, com a alteração na auditoria, **nunca rebaixa a confidencialidade**, inativa não é mexida; `kb_marcar_regras_sumidas`: só marca); consulta `kb_buscar_regras` (código atual ou anterior, palavras sem acento, menu, tela, tipo, situação) e `kb_regras_telas`. Testes `testes_kb_regras.mjs`: banco **813 de 813**.
- **Importador:** (a) arquivo com "seguranca-e-acesso" no nome entra como Confidencial; (c) ficam de fora o `01-regras-de-negocio.md` antigo do Principal, as `regras.md` por tela, o Word gerado e o arquivo completo `regras-de-negocio-detalhadas.md`/`regras-de-negocio.md` (mistura as duas confidencialidades: entrar como Interno desfaria a separação). Novo `src/regras.mjs`: lê os `.jsonl`, valida (recusa com o número da linha, nunca o texto), **varre segredos campo a campo** (por linha dava falso endereço de servidor em toda numeração de norma), importa em lotes de 200, repetível, só marca o que sumiu. Opções `--sem-regras` e `--so-regras`. **Importador: 36 testes.**
- **Ensaio real (só leitura, sem base):** 4.761 arquivos analisados. Os 2 `.jsonl` e os 2 Markdown das regras ficaram **bloqueados só por 'senha ou chave'**; revi o contexto (valor oculto): são variáveis como `resetSenha = 1` e o texto "Senha: [... provisória]", **falsos positivos**. Preparei `banco/importador/saida/liberados.json` (fora do git) com o início do checksum dos 4 arquivos; só vale se o responsável passar `--liberados=saida/liberados.json`.
- **App:** tela **Regras de negócio** (`/base-conhecimento/regras`, menu Base de conhecimento): busca por código (inclusive o anterior) ou palavras, filtros de menu, tela, tipo e situação, regra com palavras marcadas, "Ver detalhes" com os campos separados, aviso de Confidencial e de "não está mais na fonte", endereço compartilhável `?q=`. **App: 208 testes.**
- **Falta (depende do responsável):** (1) ~~aplicar a migração 18~~ (feito); (2) rodar o importador do catálogo no computador dele (ensaio, depois `--limite=10`, depois tudo); (3) decidir sobre o assunto do `urldesenv` nos demais Markdown; (4) o outro chat corrigir o glossário do Markdown geral. A tela **Regras** só mostra regras depois da migração e da importação.

## 2026-11-14 · Claude · Base de conhecimento: Fase 2a (leitura do texto, trechos e busca por texto), APLICADA e publicada

- **Autorização do responsável ("Autorizo os dois"): migração 17 APLICADA no Supabase e função `processar-versao` PUBLICADA** (versão 1). Conferido no banco real: tabelas com RLS, as 2 versões existentes com leitura pendente, funções de serviço sem acesso para anônimo e autenticado, avisos só os já conhecidos. Registro em `banco/execucao/2026-11-14-migracao-17/resultado.md`.
- **Falta provar com uso real:** ler o texto das 2 versões já cadastradas (aba Versões, "Ler o texto de novo", logado no app) e buscar na tela Buscar. A função exige a sessão de uma pessoa; por isso não foi chamada daqui. Não houve chamada real da função até agora.
- **Provado com uso real (14/11/2026):** o responsável leu o texto e buscou `art. 333`: achou o RDC 658/2022, página 39, com as palavras marcadas. **Defeito achado:** o recorte mostrado se centrava na primeira palavra achada ("Art. 327") e não no "333"; agora a janela fica onde aparecem mais termos diferentes da busca (teste novo, app com 180 testes).
- **Pedido do responsável (14/11/2026) e feito:** "Ver mais" na tela Buscar (abre o trecho inteiro, com as palavras marcadas, e deixa mostrar o trecho anterior e o seguinte do mesmo documento; as leituras passam pelo RLS). Corrigido também o espaço antes do ponto depois de palavra marcada ("Art . 327"). `npm run verificar` completo OK (app com 190 testes). **Pendente:** ajustar a mensagem "A situação lida da norma precisa da data da consulta" para quem cadastra documento que não é norma (aguarda o sim do responsável).
- O texto abaixo é o da construção (escrito antes da aplicação): onde diz "NÃO aplicada", vale o parágrafo acima.

- **Pedido do responsável:** "Sim, começar a 2a". Sem IA e sem provedor externo: ler o texto dos documentos, dividir em trechos e buscar por texto.
- **Banco (migração 17, `20261117090000_base_conhecimento_trechos_e_busca.sql`, NÃO aplicada no Supabase):** `kb_trechos` (texto da versão em pedaços, com seção e página; só a versão atual entra na busca), `kb_processamento` (situação da leitura de cada versão: pendente, processando, pronto, sem texto, falhou), gatilho que abre a leitura a cada versão nova (e preenche as já existentes), função `sem_acento` e a busca `kb_buscar` (português, sem diferenciar acento, um melhor trecho por documento, só documentos ativos, só a versão atual, arquivos idênticos aparecem uma vez e avisam "existe em outros arquivos"). RLS por empresa mais a regra "só vê trecho de documento que pode ver". Três funções que **só a chave de serviço executa** (marcar situação, gravar trechos, listar pendentes). Testes: `banco/testes/testes_kb_busca.mjs` (72 novos); banco **741 de 741**.
- **Função de servidor `processar-versao`** (Deno, `supabase/functions/`): confere o login e a permissão da pessoa, só então usa a chave de serviço; baixa o arquivo, extrai o texto (Markdown/TXT por títulos, DOCX pela estrutura, PDF por página), divide (cerca de 350 palavras, máximo 550, sobreposição de 40) e grava. Nunca devolve o texto; só guarda uma mensagem genérica de erro. **Deno: 46 testes.**
- **App:** tela **Buscar** (`/base-conhecimento/buscar`, menu "Base de conhecimento"), com filtros de tipo e fonte, palavras achadas marcadas (marca em texto, nada do documento vira HTML), link para o documento e endereço compartilhável `?q=`. Ao enviar documento ou nova versão o app pede a leitura sem esperar; a aba **Versões** mostra a situação da leitura de cada versão, "Ler o texto de novo" (quem pode alterar) e "Atualizar situação". **App: 179 testes.**
- **Defeitos achados pelos testes:** divisor de trechos devolvia o texto inteiro como sobreposição quando ela era zero; o leitor de PDF perdia o arquivo ao reaproveitar o mesmo buffer.
- **Não feito / depende do responsável:** (1) autorizar a **aplicação da migração 17** no Supabase; (2) autorizar a **publicação** da função `processar-versao`; (3) depois, chamar a leitura das versões já cadastradas (`{pendentes:N}`) e conferir no banco e na tela; (4) corrigir as 24 perguntas candidatas, que formam o conjunto de avaliação (meta: fonte certa entre as 3 primeiras em pelo menos 80%). Nada foi aplicado nem publicado.

## 2026-11-14 · Claude · Base de conhecimento: desenho da ferramenta de IA (só proposta)

- **Pedido do responsável:** deixar o importador para outro momento (o CRUD está aprovado) e começar o desenho da ferramenta de IA.
- **Escrito:** `docs/base-conhecimento-ia-desenho.md`. Três usos (buscar, perguntar, revisar), princípios herdados das regras aprovadas, o caminho do documento até a resposta, extração e divisão em trechos (versão nova gera trechos novos; só a versão atual entra na busca), busca por texto no próprio banco e, se preciso, por significado (vetores), resposta por função de servidor com a API da Anthropic usando **citações nativas** (cada afirmação aponta para o trecho que a sustenta), privacidade (RN-013), registro e revisão, telas, conjunto de avaliação, riscos e as fases.
- **Recomendação central:** começar pela **Fase 2a** (extração, trechos, busca por texto, tela Buscar e conjunto de avaliação), que **não depende de nenhum provedor externo** e já resolve o problema original. Vetores só se a busca por texto não atingir a meta de 80% (fonte certa entre os 3 primeiros). Modelos a avaliar: `claude-sonnet-5-5` e `claude-opus-5-5`, ficando o mais barato que atingir a meta; custo por pergunta estimado em centavos de dólar (a medir).
- **Pedidos de "montar"** (seção 4.10): regra de tela (fácil), fluxo de um processo e fluxograma (a IA monta a estrutura com a fonte de cada passo, o servidor confere as fontes e a tela desenha o fluxograma; sempre rascunho "não validado"; lacunas marcadas "não documentado"; descreve o legado, a menos que os documentos do iLabs entrem como fonte). **Decisão do responsável (14/11/2026): os fluxos do legado continuam de fora**; a IA monta fluxos a partir de telas, regras e defeitos.
- **Respostas do responsável (14/11/2026):** Anthropic (Claude) como provedor; documentos Internos podem ir ao provedor (Confidencial não); vetores só se a busca por texto não bastar; **o próprio responsável revisa**; sem limites de uso nem teto de custo por enquanto (só ele usa); aparece primeiro só no iLabPharma; os pedidos de montar cobrem o legado e o iLabs; **os fluxos entram à mão, só os escolhidos, como modelos** (por isso ficaram fora do importador). Os modelos são os documentos "Especificação funcional por fluxo" (capa, histórico, acrônimos, objetivo, escopo, fluxo com diagrama, etapas com regras RN001…, telas Módulo/Tela/Finalidade, ponto de melhoria, pré-requisito): a IA devolve o conteúdo em partes com fonte e a ferramenta monta o Word no próprio modelo, com o diagrama desenhado das etapas. Novo: seção 4.11 do desenho e Fase 2e.
- **Perguntas candidatas para a avaliação** (24, em `Downloads/Perguntas_candidatas_para_avaliacao.csv`, fora do git por citar defeitos do legado): defeitos, regras, telas, normas, pedidos de montar fluxo e armadilhas (tela inexistente, vigência, documento confidencial). O responsável corrige, apaga ou acrescenta. **Achados da leitura dos documentos** (seção 4.12 do desenho): cada tela tem `.md`, `.anvisa.md` e `.fluxo.json` (estruturado; o importador não lê JSON); o mesmo conteúdo se repete em vários arquivos; os documentos trazem a própria classificação de confidencialidade (o importador deve respeitá-la); "saída de material" são dois processos.
- **Decisão do responsável (14/11/2026): os `*.fluxo.json` de cada tela entram como fonte** (só esse formato de JSON, sem liberar os fluxos em Word). Fica para quando o importador voltar à pauta; o importador deve também respeitar as marcas de confidencialidade que os próprios documentos trazem.
- **Decisões que ainda estavam abertas antes das respostas** (seção 9; hoje faltam as perguntas reais, o tipo próprio de modelo, os modelos a usar e os documentos do iLabs como fonte): começar pela 2a; provedor e modelo; se documentos "Internos" podem ir ao provedor (os do legado são Internos); vetores e qual opção; quem revisa; limites de uso e teto de custo; 10 a 20 perguntas reais para a avaliação; onde aparece primeiro; fluxo do legado ou do iLabs; formato do fluxograma (tela e exportação, ou BPMN).
- **Não feito:** nenhuma migração, função de servidor ou tela. O importador fica para outro momento (decisão do responsável); o PR do importador segue aberto.

## 2026-11-14 · Claude · Base de conhecimento: programa importador (modo ensaio rodado) e coluna e filtro Fonte

- **Importador** em `banco/importador/` (Node, com `@supabase/supabase-js`, `fflate` para DOCX e `unpdf` para PDF; guia em `README.md`). **Ensaio** (`npm run ensaio`): lê as pastas, classifica, varre segredos e escreve `saida/relatorio.md`, `.csv` e `.json` (pasta fora do git), sem gravar nada. **Importar** (`npm run importar -- --confirmo`): envia o que o ensaio classificou como novo ou versão nova, na ordem Storage e depois `kb_importar_documento`; repetível, retomável, apaga o arquivo enviado se o banco recusar, só marca "sumiu da fonte" quando a importação é completa e sem falhas. Credenciais só em variáveis de ambiente. **O valor de um segredo nunca sai da varredura** (só tipo e número da linha), e um teste confere que ele não aparece em relatório nenhum.
- **Ensaio real feito** (só leitura; nada enviado): 3.442 arquivos, 3.018 novos, 13 repetidos, 411 bloqueados (382 por endereço de servidor, 38 por algo parecido com senha), 8.485 de fora. Detalhes e regras aplicadas na seção 13 do desenho. **Duas decisões minhas, a confirmar:** arquivo com "confidencial" no nome entra como Confidencial (24 arquivos); número de versão (quatro números pequenos) não conta como endereço de servidor (de 823 para 382 bloqueados).
- **Tela:** o cadastro de documentos ganhou a coluna **Fonte**, o filtro **Fonte** na barra (novo recurso do cadastro por metadados: `filtros` na descrição e `filtros` em `ConsultaService.listar`), a busca pelo caminho na fonte e, na aba Versões, a referência (commit) de cada versão importada. Campo `somenteLista` na descrição: a fonte aparece na lista e não entra no formulário. Defeito achado pelos testes: o efeito que recarrega a lista lia a página e os filtros e voltava tudo ao início ao mudar o filtro; agora só a troca de cadastro reinicia a tela.
- **Testes:** importador 20 (banco de mentira, sem tocar em nada); app 137 de 137 (9 novos); `npm run verificar` completo OK, agora incluindo o importador; o CI ganhou o job "Importador".
- **Não provado:** nenhuma importação real (as funções `kb_*` ainda não foram chamadas com a chave de serviço de verdade) e o upload em massa para o Storage. A primeira importação real deve ser pequena (`--limite=10`) e conferida no banco e no Storage.
- **Falta decidir:** os arquivos soltos no topo de `homologacao/` (PROMPT, DIARIO, COMO-…, README: parecem instruções para agentes); os 5 achados de "senha" com formato diferente; se os 382 arquivos com endereço de servidor (rede privada 10.x ou números altos) entram depois de conferidos ou ficam de fora; o tipo dos itens de `Documentação` (Assuntos regulatórios, Safari, IUM).

## 2026-11-13 · Claude · Base de conhecimento: desenho do importador do piloto (só proposta)

- **Pergunta do responsável:** vai ter que subir um por um os arquivos do repositório do legado, ou dá para automatizar? **Resposta:** dá para automatizar; o conector já estava previsto (RF-021), mas não existe. Hoje a tela só aceita TXT, DOCX e PDF (não Markdown nem código).
- **Escrito:** `docs/base-conhecimento-importador-piloto.md`, com o desenho em três passos (ensaio sem gravar nada, revisão, importação que pode ser repetida sem duplicar), regras de seleção, classificação por pasta, varredura de segredos, credencial só em variável de ambiente, versões por commit e as mudanças de banco e tela (migração 16, a escrever).
- **Ensaio de leitura (nada foi enviado):** as pastas do piloto têm **3.460** arquivos aceitos (cerca de 2.200 Markdown, 1.150 DOCX, 30 PDF, 15 TXT; 262 MB; o maior tem 6,8 MB), 11 grupos de arquivos repetidos, 27 arquivos com algo parecido com "senha" e 564 com números parecidos com endereço de servidor; nenhum com string de conexão, chave privada ou token. A estimativa anterior (cerca de 1.600) estava errada.
- **Decisão do responsável (13/11/2026):** os **fluxos ficam de fora** do piloto (pasta `Documentação/Fluxos` e os documentos "Fluxo …").
- **Respostas do responsável (14/11/2026):** DOCX e PDF entram junto com o Markdown; confidencialidade padrão Interna; senha nunca é mostrada; o importador roda no computador dele com a chave de serviço em variável de ambiente. Registradas na seção 13 do desenho. **Ainda em aberto:** tipo "Defeito", o que fazer com o restante da pasta `Documentação` (Assuntos regulatórios, Safari, IUM) e as pastas `cliente-ivb`, `apresentacao`, `automacao` e `portal` (ficam em `homologacao/`).
- **Mais respostas (14/11/2026):** tipo **Defeito** aprovado; do conteúdo da `Documentação` entra o que o desenho permite (a pasta `Anvisa`, o Guia 33 e os fluxos ficam de fora). Ainda falta o tipo dos itens `Assuntos regulatórios`, `Safari` e `IUM` (entram como "Outro" até lá) e o destino das pastas `cliente-ivb`, `apresentacao`, `automacao` e `portal`.
- **Migração 16 APLICADA no Supabase** (`LabPharma`) em 14/11/2026, com a autorização do responsável, depois dos testes (669/669), e conferida no banco real (estrutura, RLS, restrições novas, bucket com Markdown e as quatro funções de importação executáveis só pela chave de serviço; 0 sobras). Registro em `banco/execucao/2026-11-14-migracao-16/resultado.md`. Avisos do Supabase: só os já conhecidos. Os 2 documentos já cadastrados continuam intactos.
- **Migração 16 (o que ela é):** (`20261116090000_base_conhecimento_fontes_e_importacao.sql`): tabela de fontes (`kb_fontes`); em cada documento a fonte, o caminho dentro dela e a marca "sumiu da fonte" (só marca; nunca apaga nem inativa); em cada versão a referência (commit); aceita Markdown (arquivos, regra do caminho no Storage e bucket) e o tipo Defeito; quatro funções que **só a chave de serviço executa** (`kb_criar_fonte`, `kb_importacao_estado`, `kb_importar_documento`, `kb_marcar_sumidos`). Testes: `banco/testes/testes_kb_importacao.mjs` (54 novos); banco **669 de 669**. O app passou a aceitar `.md` e o tipo Defeito (tipos do banco regenerados; 128 testes do app). **Defeito achado pelos testes:** a importação de uma versão nova de documento que já existe precisava do arquivo na pasta do documento existente; agora a função confere isso com mensagem clara.
- **Ainda não feito:** o programa importador (ensaio, varredura de segredos, envio) e a tela com filtro e coluna Fonte. As funções de importação ainda não foram chamadas com a chave de serviço de verdade.
- **Perguntas que existiam** (seção 13 do desenho, antes das respostas): Markdown primeiro ou DOCX e PDF juntos; pastas internas (`cliente-ivb`, `apresentacao`, `automacao`, `portal`); tipo novo "Defeito"; confidencialidade padrão; os 27 arquivos com "senha"; rodar o importador no computador do responsável com a chave de serviço em variável de ambiente.
- **Não feito:** nenhuma migração, nenhum código do importador, nenhuma importação.

## 2026-11-13 · Claude · Base de conhecimento: aba Versões (listar, baixar e enviar nova versão)

- **Prova real da migração 15:** o responsável cadastrou dois documentos pela tela; conferido no banco real: os 2 documentos com versão 1, os arquivos no bucket `kb-documentos` com o mesmo tamanho e o mesmo SHA-256 dos arquivos locais, e 1 evento de auditoria em cada. **Para ajustar pelo responsável (Editar, com motivo):** o segundo documento tem título e identificação oficial com "2020" (a RDC 658 é de 2022) e parece ser a mesma norma do primeiro; o certo é virar versão do primeiro.
- **App:** o cadastro de documentos ganhou a aba **Versões** (entre Dados e Histórico, só em documento existente): lista a mais nova primeiro, com a atual marcada, nome do arquivo, tipo, tamanho, data e os 16 primeiros caracteres do SHA-256; botão **Baixar versão N** (endereço assinado de 1 minuto, gerado só para quem enxerga a versão); **Enviar nova versão** (arquivo e motivo obrigatórios, só para quem pode alterar e com o documento ativo; documento inativo mostra o aviso para reativar). Quem só consulta vê e baixa, mas não envia. O endereço aceita `?aba=versoes`.
- **Serviço** (`EnvioDeDocumentoService`): `versoes`, `novaVersao` (mesmo envio ao Storage do documento novo, depois `kb_nova_versao`) e `enderecoDeDownload`; o envio ao Storage foi reaproveitado entre documento novo e nova versão.
- **Defeito pego pelos testes:** o formulário de nova versão não estava ligado ao Angular (sem `formGroup`) e, num navegador de verdade, enviaria a página em vez de chamar o envio. Corrigido (`grupoVersao`).
- **Testes:** 21 novos no app (aba Versões e serviço); app **124 de 124**; `npm run verificar` completo OK.
- **Não provado:** o download e a nova versão no Supabase real (os testes usam banco de mentira); a regra de leitura do Storage (`createSignedUrl`) só se prova no primeiro clique em Baixar.
- **Ainda não feito:** limpeza de arquivos enviados cujo registro falhou; extração de texto, trechos, vetores e IA; registro da decisão do schema em `docs/decisoes.md`.

## 2026-11-13 · Claude · Base de conhecimento: tela "Documentos" (envio do arquivo, dados, inativar e histórico)

- **Pedido do responsável:** começar a tela de documentos da base de conhecimento (migração 15, ainda não aplicada). A tela é o **cadastro por metadados** do iLabs, com o que faltava para documentos: **campo de arquivo** (só no cadastro novo) e **campo de data**.
- **App:** `cadastros/documentos.ts` (título, legenda opcional, tipo, origem, confidencialidade, identificação oficial, data da fonte, data da consulta e situação lida) e rota `/base-conhecimento/documentos`, no grupo novo de menu **Base de conhecimento** (depois de Tabelas Compartilhadas), visível para quem tem a função `kb.documentos`. `descricao.ts` ganhou o tipo de campo `data` e a marca `envioDeArquivo`. O cadastro comum sugere o título pelo nome do arquivo, avisa de **arquivo repetido** (checksum, só aviso) e, ao salvar, envia pelo novo `EnvioDeDocumentoService` (`compartilhado/dados/envio-de-documento.ts`): calcula o SHA-256, envia o arquivo ao bucket privado `kb-documentos`, na pasta da empresa, e só então chama `kb_criar_documento`. A tela não decide nada: permissão, caminho, data da consulta da ANVISA e confidencialidade são do banco.
- **Tipos do banco** regenerados (`npm run tipos`) com as tabelas `kb_*` e as funções novas.
- **Testes:** 21 novos no app (serviço de envio e tela de documentos, com acessibilidade); app **103 de 103**; `npm run verificar` completo **OK** (tipos, formatação, lint, tsc, testes, build, ponta a ponta com axe, Deno e banco 615 de 615).
- **Tela principal:** cartão **Base de conhecimento** (ícone de busca), ligado a Documentos, entre os módulos do Início. Só aparece para quem tem a função `kb.documentos` (novo campo `funcao` em `ModuloDoSistema`); os módulos "em breve" continuam aparecendo para todos. O grupo de menu também passou a usar o ícone de busca, para não se confundir com Controle de Documentos. 4 testes novos (`inicio.spec.ts`); app 107 de 107; verificação completa OK.
- **Não provado:** o envio de verdade ao Storage e ao banco do Supabase (a migração 15 não está aplicada; os testes do app usam banco de mentira). Antes de usar, aplicar a migração com autorização e conferir as regras do Storage.
- **Ainda não feito:** aba **Versões** (lista de versões, baixar o arquivo e enviar nova versão pela função `kb_nova_versao`); limpeza de arquivos enviados cujo registro falhou; extração de texto, trechos, vetores e IA; registro da decisão do schema em `docs/decisoes.md`.

## 2026-11-13 · Claude · Base de conhecimento, etapa 1: cadastro de documentos e versões (migração 15 APLICADA no Supabase)

- **Pedido do responsável:** começar a base de conhecimento (busca e respostas sobre normas, regras e documentos do sistema) pelo cadastro: enviar o arquivo, descrever, consultar, alterar e inativar. **Decisões dele:** mesmo projeto Supabase e **mesmo schema `ilab`** (tabelas com o prefixo `kb_`), e **upload próprio** (arquivo num bucket privado do Storage). Os documentos de referência são o legado e a ANVISA, em documentação e em código; o código do legado é do responsável.
- **Banco (migração 15, `20261115090000_base_conhecimento_documentos.sql`, branch `base-conhecimento/cadastro-documentos`):** `kb_documentos` (título, legenda opcional, tipo, origem, confidencialidade, data da fonte, identificação oficial, data da consulta e situação lida) e `kb_documento_versoes` (arquivo, tamanho, checksum SHA-256, número da versão). **Ninguém grava nas tabelas direto:** só pelas funções `kb_criar_documento` (documento + versão 1 juntos), `kb_nova_versao` (motivo obrigatório, número dado pelo banco) e as genéricas `alterar_cadastro` e `mudar_situacao`. Versão nunca se altera nem se apaga (nem pelo dono do banco). Documento da ANVISA exige a data da consulta (a consulta não afirma vigência). Documento "confidencial" só aparece para quem tem a função `kb.documentos_confidenciais`, e o arquivo no Storage segue a mesma regra. Documento não se exclui (já nasce com versão); só se inativa.
- **Storage:** bucket `kb-documentos`, privado, 50 MB, só txt, docx e pdf; caminho `empresa/documento/versão.extensão` conferido pela tabela; sem política de troca ou exclusão. O bloco do Storage só roda onde o Storage existe (o PGlite não o tem).
- **Testes:** `banco/testes/testes_base_conhecimento.mjs` (73 testes novos); total do banco **615 de 615**. Um teste antigo de segurança (lista das funções internas que o usuário logado pode chamar) foi atualizado para incluir as duas regras de caminho do Storage, que as políticas do bucket precisam executar.
- **Migração 15 APLICADA no Supabase** (`LabPharma`) em 13/11/2026, com a autorização do responsável, depois dos testes (615/615), e conferida no banco real (tabelas, RLS, privilégios, funções, bucket privado e as duas políticas do Storage; 0 sobras). Registro em `banco/execucao/2026-11-13-migracao-15/resultado.md`. Avisos do Supabase: só os já conhecidos. **Não provado:** um envio real de arquivo pela tela e a leitura dele de volta; as políticas do Storage só se provam no primeiro envio. Para ver a tela: sair e entrar de novo no app.
- **Ainda não feito:** a tela "Documentos" no app (lista, envio com cálculo do checksum, abas Dados e Versões); extração de texto, trechos, vetores e IA (próximas migrações); limpeza de arquivos enviados cujo registro falhou (hoje o arquivo fica sem registro; um serviço de limpeza com a chave de serviço entra depois); registro da decisão do schema em `docs/decisoes.md`.
## 2026-11-13 · Claude · Profissional completo: banco (migrações 20 e 21), dados de apoio e tela nova (aplicado em 15/11, ver entrada acima)

- **Pedido do responsável:** construir as etapas 1 a 3 do `docs/principal/profissional.md` (banco, dados de apoio, tela), com as regras do legado e layout novo.
- **Banco (migração 20, `20261115090000_profissional_completo.sql`):** dados pessoais (nascimento, sexo, mãe, pai, naturalidade), documentos (identidade, órgão emissor, emissão, identidade profissional com órgão da classe), 2 telefones e 2 celulares com operadora, e-mail, endereço (Brasil com CEP, UF, município e bairro; exterior com código postal e cidade), cargo, matrícula e especialização. **Todas as regras no banco** (obrigatórios numa só mensagem, datas, e-mail, telefone sem DDD, operadora sem número, município da UF, grupo obrigatório se a empresa usa o Estoque via `empresas.usa_estoque`). Normalização (maiúsculas, sem espaços repetidos); sem número, DDI e DDD ficam vazios (DV-PRI-004). **Ocupações e funções são vínculos** com quem pôs e quando, retirar inativa com motivo e nunca apaga (corrige RN-PRI-ADM01-013); `ilab.salvar_profissional` grava tudo numa transação, com permissão e motivo; `ilab.buscar_cep`; vínculos próprios não contam como "uso" na exclusão.
- **Dados (migração 21):** UF (27) e **5.571 municípios do IBGE** (pacote público `@br-geo-kit/ibge`, edição 2026), CBO (2.538), órgãos (33), operadoras (6), países (2), 1 logradouro de amostra. Migra o CBO e a função já gravados para os vínculos.
- **Desvio da especificação:** o **bairro é texto digitado** (não existe base de bairros acessível). Registrado em `docs/decisoes.md`.
- **App:** formulário próprio (`app/src/app/cadastros/profissional/formulario-profissional.ts`) em seis seções com índice (Identificação, Documentos, Contatos, Endereço, Trabalho, Ocupações e funções), busca de CEP, listas de ocupações e funções com cargo principal e botão Retirar, motivo na alteração, aviso de "entrar de novo". O motor de cadastros ganhou o gancho `formularioProprio`. Conferido a olho em computador e celular.
- **Testes:** banco **635 de 635** (85 novos; os 548 antigos foram ajustados só para o nome em maiúsculas e para os campos novos obrigatórios), app **95 de 95**, ponta a ponta **26 de 26** (axe incluído), tipos, lint e formatação limpos.
- **Não feito:** etapa 4 (impressão e exportação com filtro e permissão; CPF mascarado na lista); carga completa de logradouros por CEP; tela para ligar `usa_estoque`; a aba Histórico ainda mostra nomes técnicos das colunas.
- **Pendências do responsável:** autorizar a aplicação das migrações 15 e 16 no Supabase (antes, conferir os profissionais já gravados: ficam incompletos até alguém completar); origem dos logradouros por CEP; CPF de excluído; listas de sexo e órgão da classe; mãe obrigatória (hoje sim, como no legado).

## 2026-11-13 · Claude · Profissional: comparação com o legado e especificação do cadastro completo (só documentação)

- **Pedido do responsável:** comparar a tela Profissional do legado com a nossa e montar o sistema **com as regras de negócio do legado, pautado nas normas da Anvisa, sem copiar o layout do legado**.
- **Comparação:** o legado tem cadastro completo; o nosso tinha 7 campos. Faltavam nascimento, sexo, naturalidade, documentos, identidade profissional e órgão da classe, contatos, endereço, cargo, matrícula, especialização e **várias** ocupações e funções (o nosso só tinha uma de cada).
- **Decisões do responsável:** (1) nome da mãe e do pai **voltam** (reverte a de 06/11; leitura do "Sim" dele, a confirmar); (2) entram **todos** os blocos; (3) CEP **como no legado**, base própria no banco.
- **Achado:** a base de CEP do legado entregue é só uma amostra (RJ, 1 município, 1 bairro, 1 logradouro). CBO (2.538), órgãos emissores (33) e operadoras estão completos no `dml.sql` do legado.
- **Feito:** `docs/principal/profissional.md` (campos, regras no banco, correções de falhas do legado, layout novo, etapas, pendências) e duas linhas em `docs/decisoes.md`. **Nenhuma migração e nenhuma tela foram escritas ainda.**
- **Pendências do responsável (em `profissional.md`, seção 7):** origem da base de CEP completa; como o banco sabe que o Estoque está ativo; CPF de excluído; listas de sexo e órgão da classe; mãe obrigatória ou não.
- **Próximo passo:** migração 15 (tabelas de apoio, colunas, ocupações e funções com vínculo auditável) com testes; depois carga de dados, tela e relatório.
- **Commit WIP da área de trabalho:** desfeito (`reset --mixed`); a linha `"analytics": false` de `app/angular.json` continua como alteração não commitada, aguardando a decisão do responsável.

## 2026-11-13 · Claude · Regra do "entrar de novo" (setor e grupo do profissional) e campo Setor (migração 14 aplicada no Supabase)

- **Regra do responsável:** setor e grupo são carregados ao entrar; se mudarem no cadastro do profissional, depois de salvar o usuário é informado de que precisa entrar de novo. **Decisões dele:** criar o campo **Setor** no Profissional agora; o aviso oferece **fazer agora ou depois**.
- **Conferido no legado** (`C:\p\LabMedsys_homol`, `homologacao/1.principal/menu-administracao/telas/01-profissional.md` e `06-grupo-de-usuarios.md`): o Estoque lê o grupo do usuário **a cada login** e filtra almoxarifados e solicitações (RN-PRI-ADM06-002); o Setor do profissional é opcional e vem da Estrutura funcional; a mudança de Grupo **não era registrada** no histórico (RN-PRI-ADM01-017, defeito a não repetir); o legado não avisava ninguém (lacuna que a regra corrige). No iLabs a mudança de setor e de grupo fica na auditoria.
- **Banco (migração 14, `20261114090000_setor_e_novo_login.sql`):** `profissionais.setor_id` (só nível do tipo setor, ativo, da mesma empresa; setor em uso não se exclui); `ilab_interno.campos_que_exigem_novo_login` (**a lista dos campos mora no banco**: hoje `setor_id` e `grupo_id`); `ilab.efeito_da_ultima_alteracao(tabela, id)` lê a **auditoria** (o que foi gravado de verdade, nos últimos 5 minutos, por quem chamou) e devolve se exige novo login, se é a própria pessoa, o nome e os campos. **Só há aviso se o profissional tem conta** (sem conta nada é carregado no login). Testes do banco 548 de 548 (20 novos).
- **App:** campo **Setor** no Profissional (só níveis do tipo setor), dicas nos campos Setor e Grupo, e o aviso depois de salvar: na própria conta, "Entrar de novo agora" ou "Depois"; na de outra pessoa, "Fulano precisa sair e entrar de novo… Avise a pessoa" e "Entendi". Testes do app 82 de 82, navegador 26 de 26 (axe), tipos, lint e formatação limpos.
- **Aplicada:** a migração 14 foi aplicada no Supabase em 13/11/2026 com autorização do responsável e conferida no banco real (`banco/execucao/2026-11-13-migracao-14/resultado.md`). O app já pode ser publicado.
- **Ainda não feito:** o login do app ainda não carrega setor nem grupo (nenhuma tela usa isso hoje); a regra fica pronta para o Estoque. Encerrar a sessão do profissional à força não foi pedido.

## 2026-11-11 · Claude · Contas de usuário (sem convite) com validade de, até (migração 13 APLICADA)

- **Pedido do responsável:** a tela de Usuários vira o cadastro de **Conta de usuário**, sem "convite", como no legado. **Decisões dele:** a conta vem de um **Profissional** já cadastrado; a **validade (de, até)** entra já nesta etapa.
- **Banco (migração 13, `20261113090000_conta_de_usuario.sql`):** `usuarios.valida_de` e `valida_ate`; a validade entra em `empresa_atual()` (fora dela a pessoa fica sem empresa e sem permissões) e em `proximo_passo()` (o login recusa com a mesma resposta de qualquer erro); `criar_conta_usuario` (profissional ativo e sem conta, e-mail, perfis, validade), `aceitar_convite` passa a criar a conta com perfis, validade e vínculo com o profissional, `alterar_conta_usuario` (perfis e validade juntos, tudo ou nada, motivo obrigatório, nunca a própria conta), `alterar_validade_conta`, `listar_contas_usuario` (contas e quem aguarda o primeiro acesso, CPF só para quem vê Profissionais) e `listar_profissionais_sem_conta`. O administrador **nunca vê nem define a senha**: nasce um link de uso único.
- **Testes do banco:** 528 de 528 (56 novos desta migração: permissões, recusas, validade no login, tudo ou nada, isolamento entre empresas). O `criar_convite` antigo continua existindo (usado por testes antigos) mas a tela não o usa mais; retirar quando convier.
- **App:** tela "Contas de usuário" (Pesquisa A): Profissional, login, CPF, perfis, validade e situação (ativa, inativa, fora da validade, bloqueada, senha a trocar, aguardando primeiro acesso, link vencido), filtro por situação e menu "⋯" (Editar, Exigir nova senha, Desbloquear, Inativar ou Reativar, Histórico; para quem aguarda: Gerar novo link, Cancelar pedido). "Nova conta de usuário" e "Editar" são páginas (Cadastro A) com endereço próprio e aba Histórico (da conta e dos perfis). Menu "⋯" virou componente compartilhado (`ui/menu-acoes.ts`); o cadastro por metadados ainda tem o seu próprio (unificar depois). Testes do app 77 de 77, navegador 25 de 25 (axe claro e escuro), tipos, lint e formatação limpos.
- **Migração 13 APLICADA no Supabase** (`LabPharma`) com a autorização do responsável, depois dos testes, e conferida no banco real (estrutura, privilégios, RLS e a regra da validade; 0 sobras). Registro em `banco/execucao/2026-11-11-migracao-13/resultado.md`. Avisos do Supabase: só os já conhecidos (RLS sem política em `sessoes_atividade`, esperado; senhas vazadas desligada no painel, pendente do responsável). **Só então** o app novo pode ser publicado.
- **Ainda não feito:** envio do link por e-mail (hoje o administrador copia e envia); "Remover todos os perfis" do legado (o banco exige pelo menos um perfil; para retirar o acesso, inativa-se a conta); validade da senha por conta (a troca periódica é parâmetro da empresa); retirar a Conta do Profissional (o vínculo é criado no primeiro acesso).

## 2026-11-11 · Claude · Padronização dos cadastros, etapa 2: Cadastro A (página inteira)

- **Decisão do responsável:** todos os cadastros, inclusive os curtos (Unidades de medida), usam página inteira; a janela fica só para confirmações (motivo de inativar, reativar, excluir e restaurar).
- **Feito** (`compartilhado/cadastro/cadastro.ts`, vale para todos os cadastros dirigidos por metadados): novo e alterar abrem uma **página** no lugar da janela: migalhas (Lista › nome), título com a situação, abas **Dados** e **Histórico** (a de Histórico só em registro existente e para quem pode ver a trilha; o menu "Histórico" da lista abre direto nela), campos em duas colunas (texto longo em linha inteira), motivo da alteração na página, **rodapé fixo** com "Alterações não salvas", Cancelar e Salvar. Quem só consulta vê só o Histórico.
- **Endereço próprio:** o cadastro aberto vira `?registro=<id>` (ou `?criar=1`, e `&aba=historico`), então **Voltar do navegador fecha a página** e o endereço pode ser aberto direto (o registro é buscado por `ConsultaService.obter`; o banco decide se a pessoa pode ver). Salvar e Cancelar voltam à lista.
- **Testes:** app 77 de 77 (3 novos: página, aba Histórico e cadastro novo), ponta a ponta 23 de 23 (1 novo: endereço, abas, axe claro e escuro e botão Voltar), tipos, lint e formatação limpos; retrato conferido.
- **Ainda não provado:** abrir o endereço de um registro direto (refresh) contra o banco real; a aba "Vínculos" do modelo não existe (nenhum cadastro tem vínculos hoje).

## 2026-11-11 · Claude · Padronização dos cadastros, etapa 1: Pesquisa A

- **Decisão do responsável** (entre 3 modelos de Pesquisa e 3 de Cadastro): **Pesquisa A** (tabela com linha clicável e menu "⋯") e **Cadastro A** (página inteira com abas Dados, Histórico e Vínculos e barra de ações no rodapé). Esta entrada cobre só a Pesquisa A; o **Cadastro A é a etapa 2**. **Em aberto:** cadastros muito curtos (como Unidades de medida) também ganham página inteira ou ficam em janela?
- **Feito na lista** (`compartilhado/cadastro/cadastro.ts`, vale para todos os cadastros dirigidos por metadados): barra de busca compacta (campos mais baixos), **Buscar e Situação ocupam a largura e empurram Imprimir e Novo para a direita**, mais espaço entre a barra e a tabela e entre as linhas; **clicar na linha abre o cadastro** (quem pode alterar) ou o histórico (só consulta); o primeiro campo é um botão (acessível pelo teclado); as ações saem para o menu **⋯** (Editar, Inativar ou Reativar, Excluir, Restaurar, Histórico) com setas, Esc e foco devolvido ao botão.
- **Testes:** app 74 de 74 (2 novos: clique na linha e teclado do menu), ponta a ponta 22 de 22 (axe também com o menu aberto), tipos, lint, formatação e build limpos.
- **Detalhe técnico:** o clique na linha é tratado no componente (a linha da tabela não é um controle com foco, e a regra de acessibilidade do lint não aceita o clique no modelo).

## 2026-11-11 · Claude · Menu lateral reorganizado como no protótipo

- **Pedido do responsável:** o menu do app tinha "Geral › Início" e "Cadastros", que o protótipo não tinha. **Feito** (`compartilhado/menu.ts`, uma só lista com a ordem e os ícones): Início vira link direto (sem submenu), seguido de Governança de Acesso, Governança Organizacional, Estrutura Física, Cadastros Corporativos, Cadastros Farmacêuticos, Tabelas Compartilhadas, Central de Notificações e Configuração da Plataforma.
- **Decisões do responsável:** grupos sem tela ainda aparecem apagados com "em breve" (não abrem); só ficam de fora do menu os grupos que têm tela mas que a pessoa não pode abrir. **Decisão minha, a confirmar:** "Unidades de medida" foi para "Tabelas Compartilhadas" (cadastro base compartilhado); "Minha segurança" saiu do menu lateral (continua no menu da pessoa e na pesquisa Ctrl + K); os nomes ficaram por extenso (o protótipo abreviava "Gov. Organizacional" e "Config. da Plataforma").
- **Detalhes:** ícone novo de comprimido; a coluna do menu não cresce mais com o conteúdo (a etiqueta passava da borda); `npm run nova-tela` agora sugere o grupo "Tabelas Compartilhadas".
- **Verificação:** testes do app 72 de 72 (3 novos do menu), ponta a ponta 22 de 22 com acessibilidade, tipos, lint, formatação e build limpos; retrato conferido.

## 2026-11-11 · Claude · Tela "esqueci a senha" repaginada

- **Pedido do responsável:** a tela "Confira o seu e-mail" estava solta (cartão sem o painel de marca). **Feito:** nova casca compartilhada `compartilhado/ui/casca-acesso.ts` (painel de marca + cartão), usada por Entrar e por todas as fases de Redefinir (pedir, enviado, conferindo, definir, vencido), então as telas de acesso ficam iguais entre si.
- **Fase "enviado":** selo de e-mail, o endereço digitado, 3 passos, dica de spam e validade, "Enviar de novo" e "Usar outro e-mail". A resposta continua a mesma exista ou não a conta (nada revela se o e-mail está cadastrado). "Link vencido" e "Criar nova senha" ganharam texto de apoio.
- **Verificação:** testes do app 69 de 69, ponta a ponta 12 de 12 (1 novo, com axe claro e escuro), tipos, lint e formatação limpos; retrato conferido.
- **Ajuste pedido pelo responsável:** as regras da senha agora ficam **abaixo do campo de confirmação** (e não entre os dois campos) em Redefinir, Convite e Minha segurança; o Cadastro não tem confirmação e não mudou. Testes do app 69 de 69 e ponta a ponta 22 de 22.
- **Provado pelo responsável no site publicado:** o e-mail de redefinição (modelo novo) e a página de nova senha funcionaram.

## 2026-11-11 · Claude · Link do e-mail de senha corrigido e novo modelo de e-mail

- **Defeito achado pelo responsável:** o link do e-mail de redefinir senha abria `localhost:3000` (página com erro). **Causa:** o app montava o endereço de retorno com `location.origin`, sem a pasta `/iLabs/` do site no GitHub Pages; o Supabase não reconhecia o endereço e usava o *Site URL* padrão. **Correção:** função única `compartilhado/url-do-app.ts` (respeita a base do site), usada nos 4 pontos que geram links por e-mail (redefinir senha, cadastro, convite por e-mail e link de convite em Usuários). Testes do app 69 de 69, tipos e lint limpos.
- **E-mail de redefinir senha:** novo modelo em português em `supabase/templates/redefinir-senha.html` (marca, botão, aviso de segurança, "não pediu? ignore", endereço alternativo). O texto mora no painel do Supabase: passo a passo em `docs/email-de-redefinir-senha.md`.
- **Pendente, do responsável (painel do Supabase):** colar o modelo e o assunto; conferir *Site URL* = `https://nardacci.github.io/iLabs/` e *Redirect URLs* = `https://nardacci.github.io/iLabs/**`. E-mails já enviados continuam com o endereço errado: pedir um novo depois da publicação.
- **Não feito:** e-mails de convite e confirmação de cadastro (ainda no texto padrão em inglês); provar o fluxo completo de redefinição no site publicado.

## 2026-11-09 · Claude · Protótipo encerrado e pastas organizadas

- **Decisão do responsável:** não haverá mais protótipo. A pasta `prototipo/` saiu da árvore (continua no histórico, commit `a814205`). Ajustados `README.md`, `CLAUDE.md`, `app/README.md` e um comentário de `app/src/styles.css`. Os arquivos `PROMPT-*.md` antigos ainda citam o protótipo; ficam como registro histórico.
- **Site (GitHub Pages) = a aplicação real:** o `index.html` da raiz foi removido; o site agora é o app Angular (tela de entrada de verdade), publicado por `.github/workflows/publicar-site.yml` a cada envio para a `main`. Build testado localmente com base `/iLabs/` (ambiente vazio). Endereço e chave pública do Supabase vêm de secrets do GitHub, fora do git. **Pendente, do responsável:** trocar a fonte do Pages para "GitHub Actions", criar os 2 secrets e liberar a URL no Supabase (passo a passo em `docs/publicar-o-site.md`). **Feito em 11/11/2026:** os 3 passos foram executados (os secrets ficaram no ambiente `github-pages`, então a etapa de build declara `environment: github-pages`; a fonte do Pages foi trocada para "GitHub Actions", senão a publicação antiga por ramo sobrescrevia o app com o README). **Confirmado no navegador:** `https://nardacci.github.io/iLabs/` abre a tela de entrada do app (rota `/entrar`), sem a mensagem "ambiente não configurado" e sem erro no console. Ainda não provado: entrar de fato (depende da função de login publicada no Supabase).
- **Envio:** a `main` com a abertura do repositório foi enviada ao GitHub (`72b9cce..a814205`).
- **Resíduos locais:** `.gitignore` passou a cobrir `/iLabs/` (clone aninhado, limpo e sem nada fora do GitHub), `/package-lock.json` (solto na raiz, sem `package.json`) e `supabase/.temp/` (traz o código do projeto Supabase). **A remoção física de `/iLabs/` e do `package-lock.json` foi barrada pelo sistema e fica com o responsável.**

## 2026-11-09 · Claude · Repositório `iLabs` aberto ao público

- **Decisão do responsável:** o repositório deixou de ser privado e passou a público (alterado por ele no GitHub; confirmado por consulta sem login, resposta 200).
- **Varredura antes da abertura** (arquivos atuais e histórico de todos os ramos): nenhuma senha, chave, string de conexão, endereço ou código de projeto do Supabase; nenhum `.env`, dump ou `supabase/.temp` versionado em momento algum; só e-mails `@empresa.test` e um CNPJ de teste, fictícios.
- **Pontos aceitos ao abrir:** a análise de negócio e as regras de segurança ficam legíveis a todos; não há arquivo `LICENSE` (sem licença, ninguém pode reutilizar o código legalmente); o nome do repositório privado do legado aparece em 12 lugares (só o nome).
- **Licença: decidido sem licença** (todos os direitos reservados; qualquer um pode ler, ninguém pode reutilizar). **Nome do repositório do legado:** trocado por "repositório privado do legado" nos 10 arquivos que o citavam (0 menções restantes no atual; o histórico do git ainda guarda o nome antigo).
- **Site no GitHub Pages** (`nardacci.github.io/iLabs/`, publicado da `main`, raiz): faltava `index.html` na raiz; criado um que leva ao mapa de telas do protótipo (`prototipo/index.html`, dados fictícios). Ativo depois que a `main` for enviada ao GitHub. Atenção: o Pages também serve os documentos do repositório pelo endereço do site.
- **Regra daqui em diante:** tudo o que for versionado é público. Nunca registrar segredo, endereço de servidor, dado real de cliente ou conteúdo das fichas do legado.
- **Retomar:** próximo passo do produto segue sendo "Dados da empresa" ou as lições LH em testes do banco (a definir).


## 2026-11-06 · Claude · Marco 1B, parte 3: casca nova no app Angular (ramo `claude/app-casca-nova`, sem PR)

- **O que veio do protótipo aprovado:** menu lateral escuro e sem margem, com grupos que abrem e fecham e ícones; hambúrguer que recolhe para os ícones (preferência guardada no navegador; no celular vira gaveta); pesquisa de telas com Ctrl + K (só as telas que a pessoa pode abrir); sino com estado vazio (sem notificação inventada); menu do avatar (Minha segurança e Sair); página inicial com a faixa de boas-vindas e os cartões de módulos, sem o módulo atual (`compartilhado/modulos.ts`)
- **Componentes novos:** `ui/icone.ts`, `ui/busca.ts`, `layout/layout.ts` reescrito, `inicio.ts`; estilos em `styles.css`. O "Ver como" do protótipo não existe no app (era só para testar)
- **Verificações:** testes do app 58 de 58 (6 novos da casca, com acessibilidade), ponta a ponta 21 de 21 no navegador (axe com contraste), lint, tipagem, formatação, tipos e build limpos
- **Achados no caminho:** o axe do navegador pegou o nome do botão do avatar (corrigido); uma corrida antiga no teste de inatividade (o teste avançava o relógio antes do app ler as regras da sessão; agora espera); no tema claro o "Pharma" do logo sumia no menu escuro (corrigido)
- **Ramo empilhado sobre o do PR #15:** abrir o PR depois que o #15 for mesclado (ou com base nele)

## 2026-11-06 · Claude · Marco 1B, parte 2: motivo obrigatório na alteração (migração 10, aplicada)

- **Banco:** `ilab.alterar_cadastro(tabela, id, valores, motivo)` (permissão, motivo, só colunas editáveis de lista fechada, recusa excluído e "nada mudou", grava e audita numa transação) e gatilho que impede a pessoa autenticada de alterar os dados de um cadastro por outra via. A inclusão continua direta. O dono do banco (DBA) segue podendo corrigir, e a auditoria registra. Arquivo `migracoes/20261110090000_motivo_na_alteracao.sql`; **398 testes de 398** no PGlite (31 novos); um teste antigo que alterava direto foi trocado para usar a função (mudança de regra)
- **App:** a janela de edição pede o motivo, manda só o que mudou e chama a função; o app não tem mais como alterar cadastro direto (`ConsultaService.alterar` saiu). Testes do app 52 de 52, lint, tipagem e formatação limpos
- **Migração 10 APLICADA** no Supabase (`LabPharma`) com a autorização do responsável, conferida e provada no banco real (8 provas dentro de um bloco que desfaz tudo; 0 sobras). Registro em `banco/execucao/2026-11-06-migracao-10/resultado.md`. Banco real e app voltaram a coincidir
- **Próximo:** casca nova no app; cadastros dos 4 grupos, um a um

## 2026-11-06 · Claude · Marco 1B, parte 1: situação de três valores (banco e motor de cadastros)

- **Banco (migração 9, NÃO aplicada):** `situacao` (ativo, inativo, excluído) nos 5 cadastros; `ativo` vira coluna calculada; gatilho só deixa mudar a situação pela função `ilab.mudar_situacao` (com motivo); excluir só o que nunca foi usado (conta quem aponta para o registro, em qualquer situação); restaurar com a função própria `cadastros.restaurar_excluidos` (volta como inativo); código, sigla e CNPJ repetidos só valem entre registros não excluídos; `ilab.usos_cadastro(s)` informa os usos ao app. A função antiga da migração 5 continua, como atalho. **367 testes de 367** no PGlite (49 novos)
- **App:** o motor de cadastros mostra as três situações e "em uso (N)", filtro de situação, Excluir (desabilitado se já foi usado) e Restaurar (só com a função), tudo pela função nova. Tipos do banco regenerados; testes do app 50 de 50, lint, tipagem e formatação limpos (rodados com Node 22.22.3 instalado à parte, pois o do ambiente é 22.22.0)
- **Correção de passagem:** `scripts/tipos.mjs` não criava `auth.jwt()` no banco de teste e quebrava com as migrações 6 em diante
- **Fora desta parte, a fazer:** motivo obrigatório também na ALTERAÇÃO de cadastro (RN-PRI-070; hoje só inativar e excluir pedem motivo); casca nova no app; cadastros dos 4 grupos, um a um
- **Migração 9 APLICADA** no Supabase (`LabPharma`) com a autorização do responsável, conferida e provada no banco real (12 provas dentro de um bloco que desfaz tudo; 0 sobras). Registro em `banco/execucao/2026-11-06-migracao-9/resultado.md`

## 2026-11-06 · Claude · Marco 1B, parte 5: Governança Organizacional, estrutura em árvore e centros de custo (migração 12, aplicada; ramo `claude/governanca-organizacional`)

- **Banco (migração 12):** `estrutura_organizacional` (UMA árvore: planta, prédio, departamento e setor; mais de uma planta; responsável = profissional da mesma empresa) e `centros_custo` (código aceita letras e fica como digitado, único sem diferença de caixa). **Hipótese de trabalho a validar com a Qualidade:** um nível só fica dentro de um nível MAIOR (planta > prédio > departamento > setor), pode pular níveis, nunca inverter; isso também impede ciclos. Mudar o tipo de um nível com níveis dentro que ficariam do mesmo tamanho ou maiores é recusado; não se cria nível dentro de um excluído; o mesmo nome pode existir em lugares diferentes, não no mesmo lugar; níveis de dentro contam como "uso" (só inativa, não exclui). Funções `organizacao.estrutura` e `organizacao.centros_custo` entregues ao Administrador de cada empresa. Arquivo `banco/migracoes/20261112090000_governanca_organizacional.sql`; **472 testes de 472** no PGlite (38 novos; dois testes antigos de inventário atualizados de propósito)
- **App:** o motor de cadastros ganhou a visão em ÁRVORE (níveis recuados, tudo de uma vez, sem páginas; com busca vira lista simples), o tipo aparece pelo nome (Prédio) e o próprio nível some da lista "Está dentro de". Dois cadastros novos no grupo "Governança Organizacional". Testes do app 60 de 60, lint, tipagem, formatação, tipos e build limpos
- **Não incluído:** "Dados da empresa" (CNPJ, razão social, AFE, responsável técnico: depende de ver o que o cadastro inicial já guarda em `ilab.empresas`) e Filiais (em aberto, a pesquisar)
- **Migração 12 APLICADA** no Supabase (`LabPharma`) com a autorização do responsável, conferida e provada no banco real (11 provas dentro de um bloco que desfaz tudo; 0 sobras). Registro em `banco/execucao/2026-11-06-migracao-12/resultado.md`. A hipótese da ordem dos níveis segue revisável (uma só função no banco). Os PRs #15, #17 e #18 já estão no `main`

## 2026-11-06 · Claude · Marco 1B, parte 4: Governança de Acesso, cadastros (migração 11, aplicada; ramo `claude/governanca-acesso-cadastros`)

- **Banco (migração 11):** Funções profissionais, Grupos de usuários e **Profissionais separado da Conta** (a conta de usuário é opcional e se liga ao profissional, uma conta por profissional, da mesma empresa). CPF conferido pelo banco (dígitos), CBO no formato 0000-00, sem nome da mãe nem do pai, descrição de função e nome de grupo únicos por empresa (entre os não excluídos), situação de três valores, motivo em toda mudança, RLS por empresa e função, auditoria. Funções novas no catálogo (`acesso.profissionais`, `acesso.funcoes_profissionais`, `acesso.grupos_usuarios`) entregues ao Administrador de cada empresa. `funcao_do_cadastro` e `colunas_editaveis` ganharam as tabelas novas. Arquivo `banco/migracoes/20261111090000_governanca_acesso_cadastros.sql`; **434 testes de 434** no PGlite (36 novos; 2 testes antigos de inventário atualizados de propósito: tabelas graváveis pela API e funções internas chamáveis por quem está logado, agora incluem `cpf_valido`)
- **App:** o motor de cadastros passou a aceitar listas que vêm de outro cadastro (mostra o nome, não o id; no formulário só os ativos), CPF formatado na lista e gravado só com dígitos, campo opcional vazio como nulo e "Novo/Nova" pelo gênero do nome. Três cadastros novos no grupo "Governança de Acesso" do menu (o grupo "Acesso" foi renomeado). Testes do app 56 de 56, ponta a ponta 21 de 21, lint, tipagem, formatação, tipos e build limpos
- **Achado no caminho:** a conferência de CPF roda com a permissão de quem grava, então a função precisou ser liberada à pessoa autenticada (é função pura)
- **Fora desta parte (a fazer):** validade da conta (de, até), que mexe no login; ligação grupo x almoxarifado (com o Estoque); exigência de função profissional por campo ou etapa (Produção e CQ); telas de Contas de usuário e Perfis seguem as já existentes
- **Migração 11 APLICADA** no Supabase (`LabPharma`) com a autorização do responsável, conferida e provada no banco real (12 provas dentro de um bloco que desfaz tudo; 0 sobras). Registro em `banco/execucao/2026-11-06-migracao-11/resultado.md`

## 2026-11-06 · Claude · Principal: análise dos 4 primeiros grupos e Marco 1A aprovado

- **Analisados e decididos com o responsável** (`docs/principal/`): Governança de Acesso, Governança Organizacional, Estrutura Física e Cadastros Corporativos. Decisões em `docs/decisoes.md` (Profissional separado de Conta; grupo = escopo; situação "excluído" distinta de "inativo", só para o nunca usado; árvore organizacional única; Ambiente único; qualificação de fornecedor na GQ com bloqueio no recebimento; contas num cadastro com tipo)
- **Marco 1A (aprovado em 06/11):** protótipo navegável `prototipo/principal.html` (menu lateral recolhível, busca Ctrl + K, sino, avatar, cartões de módulos, 13 cadastros, dados fictícios). Os cartões mostram os outros módulos, nunca o atual
- **Em aberto:** Filiais da fábrica (a pesquisar); faixa da taxa e centro de custo com a Contabilidade; alcance do grupo além dos almoxarifados; exigência de função por campo ou etapa (Produção e CQ); linhas de produção (Produção)
- **Próximo:** Marco 1B (migrações novas, regras no banco e testes; levar a casca para o app Angular). **Nada será aplicado no Supabase sem autorização.** Marco 2: os 4 grupos restantes do Principal
- **Ramo:** `claude/principal-governanca-de-acesso`, sem PR

## 2026-11-06 · Claude · Login sem empresa corrigido (migração 8 e `login` v3)

- **Primeiro uso real:** o cadastro funcionou depois de corrigir o SMTP (usuário e senha da caixa) e o e-mail digitado errado; o e-mail de confirmação chegou. Ao entrar, o responsável foi recusado: `proximo_passo` não devolvia linha para quem não tinha empresa e a função `login` derrubava a sessão.
- **Corrigido com autorização do responsável**, pelo conector do Supabase: migração 8 aplicada e `login` v3 publicada. Banco 318 de 318. Detalhe em `banco/execucao/2026-11-06-migracao-8/resultado.md`.
- **Pendente:** entrar pelo app e criar a empresa; modelos de e-mail em português com a marca; campo "Repita o e-mail" no cadastro; mensagem do app para falha de servidor (hoje diz "confira a senha"); proteção contra senhas vazadas (plano pago).

## 2026-11-05 · Claude · Migrações 4, 5, 7 e 6 aplicadas no Supabase

- **Feito pelo responsável** (projeto `LabPharma`), com arquivos prontos (begin e commit incluídos): provas reais da migração 3 (8 de 8, limpeza 0 e 0); migrações 4, 5 e 7 sem erro; conferência: 3 funções, CNPJ correto, 18 de 18 RLS, visitante só `consultar_convite`. Registro em `banco/execucao/2026-11-05-aplicacao-4-5-7/resultado.md`.
- **Ocorrência:** a conferência da 4 foi rodada antes da migração (ordem errada do roteiro), quebrou a transação e foi resolvida com `rollback;`.
- **Migração 6** aplicada sozinha às 21:38, conferência OK (portão ligado, RLS, visitante só `consultar_convite`). **Passo D feito:** a API responde (visitante, `consultar_convite`) depois de expor o schema `ilab` por SQL (`pgrst.db_schemas`); antes, erro local por variáveis vazias e `PGRST106`.
- **Pendente:** `pg_cron` (conferir), Advisors, prova do portão com pessoa logada, função `login`, painel (confirmar e-mail, SMTP, duas etapas, senha mínima 12).

## 2026-11-07 · Claude · Regra de negócio nunca no front: inatividade no servidor e auditoria

**Feito (ramo `claude/app-login-base`, sem pull request):**
- **Etapa 1, migração 6 (não aplicada):** a inatividade é conferida pelo servidor. Escolha: portão `ilab_interno.conferir_inatividade` ligado ao PostgREST (`db_pre_request`), com a última atividade **por sessão** em `ilab.sessoes_atividade` (gravada no máximo 1 vez por minuto, parâmetro do banco). Sessão parada além do limite da empresa recebe HTTP 401 (PT401) com mensagem única. O evento vai a `acessos` por tarefa agendada (uma chamada recusada desfaz o que gravou). 44 testes novos.
- **Etapa 2:** o app não tem mais limite escrito: lê `minha_sessao`, avisa atividade (`registrar_atividade`) e, ao receber PT401 de qualquer chamada, limpa a sessão e vai a `/entrar?motivo=inatividade`. Testes unitários e ponta a ponta com o caso "servidor recusa".
- **Etapa 3, auditoria** (`app/execucao/auditoria-regras-no-front.md`): migração 7 move para o banco o próximo passo do login (`proximo_passo`) e os tamanhos de sigla e nome. **Defeito real achado:** o app e a função `login` comparavam com `carencia`, mas o banco diz `em_carencia`; quem estava em carência nunca via o aviso. Corrigido. A regra do `CLAUDE.md` não existia no arquivo; foi acrescentada.
- **Resultado:** banco 309 de 309, unitários 44, ponta a ponta 21, Deno 10; `npm run verificar` OK. Registro em `banco/execucao/2026-11-07-inatividade-servidor/`.

**Para o responsável:** (1) autorizar a aplicação das migrações 4 a 7 (a 3 já foi aplicada, segundo o pedido); (2) republicar a função `login`; (3) conferir no Supabase: `db_pre_request`, `pg_cron` ativo e HTTP 401/PT401 (lista no resultado.md); (4) **decidir a política de senha**: hoje o banco não recusa senha curta ou comum, porque a senha é trocada direto no Supabase Auth (configurar o painel com mínimo 12, ou criar função de servidor para a troca).
**Atenção:** chamadas de leitura rodam em transação somente leitura e não gravam atividade; o app avisa o servidor a cada minuto de uso. Nada foi provado no Supabase real.

## 2026-11-05 · Claude · Função de login e base da aplicação Angular (app/)

**Feito (ramo `claude/app-login-base`, sem pull request):**
- **Etapa 1, funções de servidor** (`supabase/functions/login` e `senha-alterada`, Deno): mesma mensagem e mesmo tempo de resposta em qualquer erro (SEG-PRI-07), registro de todo acesso, bloqueio na 5ª falha, orientação ao app (trocar senha, empresa suspensa). **10 testes Deno passam** com o Supabase simulado, inclusive "senha nunca aparece em log". Roteiro para publicar em `supabase/functions/README.md`. **Não publicada** (só o responsável).
- **Etapa 2, esqueleto** (`app/`): Angular, componentes standalone, signals, OnPush, rotas sob demanda, menu e guarda de rota com o mesmo resultado de `ilab.minhas_permissoes`, camada de dados tipada (`npm run tipos` gera `src/tipos-do-banco.ts` do projeto ou, sem credencial, das migrações locais), ambiente por variável (`ILABS_SUPABASE_URL`, `ILABS_SUPABASE_CHAVE_PUBLICA`) em arquivo fora do git, tokens de cor claro e escuro do protótipo, logo oficial, gerador `npm run nova-tela`, `npm run verificar` e GitHub Actions (`.github/workflows/verificar.yml`).
- **Etapa 3, telas de acesso:** Entrar (2 etapas, sessão de 10 min com aviso e rascunho), Deseja se cadastrar? (confirmação de e-mail pelo link), cadastro da empresa em 4 etapas, convite (token fora do endereço), redefinir senha, Minha segurança, Usuários, Perfis e permissões (sem limite, vínculo gravado sempre visível), Registro de acessos e auditoria, Assinatura eletrônica.
- **Banco (migrações NOVAS, não aplicadas):** 4 `criar_minha_empresa` (CNPJ validado e único, responsável técnico, tudo atômico) e 5 `mudar_situacao_cadastro` (inativar/reativar com motivo). **249 de 249 testes** passam (215 antigos + 34 novos).
- **Etapa 4, cadastro por metadados:** um componente entrega lista com busca e paginação, formulário com validação, justificativa, histórico e impressão. Provado em **Unidades de medida**. Cadastro novo gerado: cerca de 23 linhas (12 do arquivo de descrição + 11 da rota), medido com o gerador.
- **Testes:** 35 unitários e de acessibilidade (axe), 18 ponta a ponta no Chrome (axe com contraste, claro, escuro e celular), 10 Deno, 249 de banco. `npm run verificar`: 9 passos, tudo OK. Saídas em `app/execucao/` e `banco/execucao/2026-11-06-migracoes-4-e-5/`.
- Defeito encontrado pelos próprios testes e corrigido: formulários de motivo sem `formGroup` não enviavam (a página recarregaria).

**Atenção:** o pedido dizia que a migração 3 "já está aplicada", mas **este repositório não tem esse registro** (`banco/execucao/2026-11-05-aplicacao-3/` não existe; os documentos ainda dizem "não aplicada"). Não toquei no Supabase para conferir. A aplicação e os tipos assumem a migração 3.
**Nada foi provado contra o Supabase real:** os testes usam o Supabase simulado. A primeira prova real exige aplicar as migrações 3, 4 e 5, publicar as funções e conferir o painel (lista em `app/README.md`).
**Para o responsável:** (1) confirmar/aplicar as migrações 3, 4 e 5; (2) publicar as funções `login` e `senha-alterada`; (3) definir `ILABS_SUPABASE_URL` e `ILABS_SUPABASE_CHAVE_PUBLICA` na janela de quem roda; (4) ajustes do painel (e-mail confirmado, senha atual ao trocar, duas etapas, SMTP, endereços de retorno); (5) decidir a mensagem de "empresa suspensa" (hoje só depois de senha certa).
**Falta:** envio do e-mail do convite, lista de sessões abertas, códigos de recuperação das duas etapas, módulos da cadeia do lote (migração 2).

## 2026-11-05 · Claude · Migração 3 aplicada no Supabase

- **Feito pelo responsável** (cliente de banco, projeto `LabPharma`), com o roteiro `banco/APLICAR-NO-PAINEL-3.md`: 18 de 18 tabelas com RLS, 38 políticas, 16 funções, 365 e 6 dias, visitante sem privilégio, 4 gatilhos de imutabilidade, 7 tabelas com gravação direta, Health Advisor limpo. Registro em `banco/execucao/2026-11-05-aplicacao-3/resultado.md`.
- **Correções:** a primeira tentativa falhou por falta do `;` depois de `begin` (nada gravou); o esperado de gatilhos era 4, não 6 (o de `truncate` não aparece em `information_schema.triggers`).
- **Pendente:** abas Security e Performance Advisor; provas reais (senha, 2FA, sessões); confirmar e-mail, SMTP e a função de servidor do login.
- **Descoberta:** a conexão do Supabase do Claude não enxerga a organização do `LabPharma`; a aplicação é feita pelo responsável.

## 2026-11-05 · Claude · Login e segurança: migração 3, testes e telas

**Feito (ramo `claude/login-seguranca`, sem pull request):**
- **Banco:** `banco/migracoes/20261105090000_login_seguranca.sql` (migração 3). Convites (token só em resumo, 48 h, uso único), registro de acessos sem senha e imutável, política de segurança por empresa, assinaturas imutáveis, "senha a trocar", bloqueio por tentativas com aviso ao administrador, situação de acesso da empresa (teste, ativa, em carência, suspensa) com prazo de teste e carência como parâmetros do banco (365 e 6 dias, provisórios), funções do servidor que conferem função e ação em toda gravação, segregação de funções (quem elabora não aprova), lista de perfis sem limite com o vínculo sempre visível, 22 perfis de teste por papel.
- **Testes:** **215 de 215 passam** (32 antigos intactos e 183 novos: RF-ACE-001 a 010 e demais regras). Saída em `banco/execucao/2026-11-05-migracao-3/`. O teste simula a conferência de senha (`crypt`), as duas etapas, `auth.sessions` e os papéis do Supabase: isso só se confirma ao aplicar.
- **Protótipo:** `usuarios.html`, `perfis.html`, `registros.html` e `assinatura.html` (dados fictícios, celular, claro e escuro). Conferido no Google Chrome com Playwright: 91 verificações, sem erro de script, sem arquivo 404, caminho completo de cada tela, 390 px, rótulos, contraste AA. (O Chromium do Playwright em `AppData\Local\ms-playwright` está incompleto, sem `chrome.exe`; foi usado o Chrome instalado.)
- **Documentos:** `docs/seguranca-e-acesso.md` (telas 8 a 11 feitas, seção 5 e seção 8 com os pontos para decidir), `banco/modelo-de-dados.md`, `banco/README.md`, `docs/antes-de-lancar.md`, `docs/decisoes.md`, `banco/testes/verificar_estrutura.sql` (parte da migração 3) e `banco/PROMPT-APLICAR-BANCO-3.md`.
**Não aplicado no Supabase.** Depende da autorização do responsável.
**Para o responsável:** (1) autorizar a aplicação; (2) o administrador do sistema não aprova nada, então uma empresa nova com uma só pessoa não aprova até existir outro perfil (a validar com a Qualidade); (3) duas etapas para administradores segue desligada; (4) a função de borda que chama `registrar_acesso` e `bloquear_por_tentativas` e o envio dos e-mails ainda não existem; (5) a matriz dos 22 papéis precisa das funções da migração 2.
**Próximo:** migração 2 (cadeia do lote) e o app Angular com o login.

## 2026-11-02 · Claude · Responsável técnico obrigatório e teste de 365 dias

**Decisões do responsável:** carência de 6 dias (como no KORbuild); **responsável técnico obrigatório** no cadastro (nome completo e CRF), com a AFE opcional durante o teste; **365 dias de teste, temporário**, para ajustar depois. Conferido na RDC 658/2022: art. 29 (posição do Responsável Técnico na hierarquia), art. 33 (pessoal-chave: Responsável pela Produção, do Controle de Qualidade e Pessoa(s) Delegada(s)) e parágrafo único (independência entre quem produz e quem libera).
**Feito:** `empresa.html` e `empresa.js` pedem o responsável técnico; a duração do teste virou a constante `DIAS_TESTE` (365) e a tela final avisa que o prazo é temporário. Documentos atualizados e criado `docs/antes-de-lancar.md` com os valores provisórios.

## 2026-11-02 · Claude · Cadastro da empresa: decisões e protótipo

**Decisões do responsável:** o responsável pela empresa cadastra os usuários (a pessoa define a própria senha por link); validar o CNPJ (formato e dígitos verificadores, um CNPJ por empresa); teste com tudo liberado; 15 dias de teste. O passo a passo tem só o necessário para criar a empresa (armazém e perfis nascem com padrões; a equipe vem depois, dentro do sistema). Pontos abertos: carência depois do teste (proposta de 6 dias, como no KORbuild); AFE e responsável técnico obrigatórios ou opcionais (Qualidade); o que fazer com os registros feitos durante o teste.
**Feito (ramo `claude/cadastro-empresa-korbuild`):** `docs/referencia-korbuild-cadastro.md` atualizado com as decisões; `cadastro.html` ("Deseja se cadastrar?", confirmação de e-mail com resposta igual exista ou não a conta) e `empresa.html` (4 etapas: você, a empresa com CNPJ conferido, a fábrica, revisar e criar; rascunho que retoma de onde parou; tela final com 15 dias de teste). Entrada, convite, mapa e README ajustados. Testado no navegador (Playwright): CNPJ inválido, CNPJ já cadastrado, máscaras, rascunho após recarregar, edição pela revisão, criação, celular, sem erro de script.
**Próximo:** migração 3 do banco (função de cadastro atômica, tabelas de rascunho, situação de acesso da empresa, acessos, assinaturas, política de segurança) e as telas que faltam (Usuários, Perfis, Registro de acessos, Assinatura eletrônica).

## 2026-11-02 · Claude · Referência do KORbuild Finances para o cadastro de empresa

**Feito:** lido o `KORbuildFinances` (só leitura) e registrado em `docs/referencia-korbuild-cadastro.md`: autocadastro ("Criar minha conta"), confirmação de e-mail, passo a passo de 5 etapas com gravação atômica e retomável, teste automático com carência e situação de acesso decidida no banco. Proposto para o iLabs um passo a passo de 6 etapas (empresa, fábrica, armazém, equipe, segurança, revisão). **Decisões 4 e 5 revistas** em `seguranca-e-acesso.md`: autocadastro, e quem cadastra vira o responsável.
**Pendente (4 perguntas ao responsável):** como a equipe entra sem convite, como verificar que a empresa existe, o que o teste inclui, dias de teste e carência.

## 2026-11-02 · Claude · Telas de acesso no protótipo

**Feito (ramo `claude/telas-acesso`):** `convite.html` (primeiro acesso), `redefinir.html`, `seguranca.html` (alterar senha, duas etapas com aplicativo e códigos de recuperação, sessões, aviso de inatividade de 10 minutos) e `senha.js` (regras de senha). A entrada passou a pedir o código **só de quem aprova** (e-mail com "consulta" entra direto) e o texto do código agora fala do aplicativo autenticador. Mapa e README do protótipo atualizados. Testado no navegador (Playwright): estados de convite vencido e usado, política de senha, 2FA, troca de senha, sessões, aviso de inatividade e largura de celular, sem erro de script. Telas 2 a 6 e 12 do desenho marcadas como feitas.
**Faltam no desenho:** 7 Cadastro da empresa, 8 Usuários, 9 Perfis e permissões, 10 Registro de acessos, 11 Assinatura eletrônica. Migração 3 do banco ainda não escrita.

## 2026-11-02 · Claude · Decisões de segurança registradas

**Feito:** as 5 decisões do responsável entraram em `docs/seguranca-e-acesso.md`: 2FA só para quem aprova; senha sem expiração periódica (boas práticas); sessão de 10 minutos com aviso; cadastro sempre assistido; qualquer pessoa da equipe autorizada cria empresa. Ponto a confirmar: o primeiro administrador do cliente é o responsável pela empresa (entendimento do analista).
**Próximo:** telas 2 a 6 no protótipo e migração 3 do banco (convites, acessos, política de segurança, assinaturas, permissão de criar empresa para a equipe).

## 2026-11-02 · Claude · Desenho de segurança e acesso

**Feito:** `docs/seguranca-e-acesso.md` (rascunho): princípios, mapa dos achados SEG-PRI do legado para a nova versão, fluxos (cadastro de empresa, primeiro acesso, entrada, 2FA, senha, assinatura eletrônica, usuários, perfis, acessos), 12 telas a desenhar, o que o banco já tem e o que falta (migração 3), 10 critérios de aceite (RF-ACE-001 a 010) e 5 decisões em aberto. Ramo `claude/desenho-seguranca-e-acesso`.
**Próximo:** responder as 5 decisões, desenhar as telas 2 a 6 no protótipo e escrever a migração 3.

## 2026-11-02 · Claude · Criação do repositório

**Feito:** criado o repositório privado `iLabs` e copiados `prototipo/` (telas de entrada e inicial) e `banco/` (três migrações aplicadas em 03/11/2026 no Supabase, 32 testes, modelo de dados) do repositório privado do legado. Conferido: nenhum segredo nos arquivos. Caminhos antigos ajustados nos textos; as migrações já aplicadas não foram editadas (o comentário da linha 5 da base ainda cita o caminho antigo).
**Próximo:** deixar um ponteiro no repositório privado do legado, decidir onde entra o `app/` (Angular) e desenhar a migração 2 (cadeia do lote).
