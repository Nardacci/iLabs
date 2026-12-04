# Passo 3, fluxo P2: preparar os cadastros-base na ordem certa (cadastros-base e ordem de cadastro, Principal)

![Fluxo P2: cadastros-base e ordem de cadastro](diagramas/fluxo-p2-cadastros-base.png)

*Como ler: **laranja** = o sistema confere (trava); **vermelho** = bloqueio; **verde** = resultado. Clique na imagem para ampliar.*

> **Atualização de 04/12/2026: cadastro único de material.** Onde esta ficha diz *Item*, *Produto*, *Insumo* ou *Item de análise*, leia **Material**: um só cadastro, no Principal, com tipo e extensões (insumo farmacêutico, medicamento, embalagem). Lote, validade, quarentena, ANVISA e Polícia Federal são controles do material, definidos **uma vez** e lidos por todos os módulos. A coluna "Onde no sistema" continua citando os nomes do legado. O banco já está aplicado (migração 24); a tela ainda não existe. Veja [Cadastro único de material](cadastro-unico-de-material.md).

*Coluna "Onde no sistema": o caminho no sistema atual (legado), no formato **Módulo › Menu › Tela**. Onde diz "tela nova", a tela não existe hoje e será criada.*

> **Em uma frase:** antes de a fábrica receber o primeiro saco de matéria-prima, é preciso cadastrar **as pessoas, as áreas, as empresas, os locais do estoque, os materiais e os equipamentos**, **na ordem em que um depende do outro**. Esse é o fluxo do cadastro-base, que todos os outros módulos usam.
>
> **Exemplo do dia a dia (ilustrativo, os nomes são inventados):** para cadastrar o açúcar como material, o sistema pede a unidade de medida (kg). Se a unidade não existe, não grava. Se alguém quiser apagar a unidade "kg" depois que o açúcar existe, o sistema não apaga: só **inativa**, com motivo, e o histórico fica.
>
> **Por que importa:** os cadastros-base são a **fonte única** que impede o mesmo dado de ser digitado em vários lugares. No sistema atual, a empresa existia em **quatro cadastros diferentes** e a unidade de medida em **três bancos**. A norma pede que cada registro tenha dono e que alteração seja assinada e datada, com o original legível (RDC 658/2022, arts. 124 e 125).
>
> *Palavra que não conhece? Veja o documento "Glossário" (grupo "Para começar" da lista do estudo). Aqui: **cadastro-base** é o cadastro que vários módulos usam; **inativar** é tirar de uso sem apagar.*

**Análise de 30/11/2026. Rascunho para validação do responsável.** Segunda ficha do **Principal**. Transforma em fluxo o que já estava nos estudos [Cadastros repetidos](cadastros-repetidos.md) e [Ordem de cadastro](ordem-de-cadastro.md): lá está o **porquê** de cada dependência; aqui está o **caminho**, etapa a etapa, e os casos de teste.

**Fontes:** os dois estudos acima (leitura das tabelas do legado), o documento [Funções do profissional](funcoes-do-profissional.md), as decisões de 06/11 e 13/11/2026 sobre estrutura organizacional e profissional e, no repositório do legado, o plano de testes do Principal (casos `CT-PRI-090` a `125`). **O que não fiz:** não vi os dados cadastrados (o banco é do DBA) nem testei as telas aqui.

## 1. O caminho, em uma linha
**Listas de apoio** → **estrutura organizacional** → **profissionais e funções** → **empresas** → **almoxarifado, locais e endereços** → **material e produto** → **equipamentos, ambientes e pontos de água** → **inativar, nunca excluir** → **carga inicial de dados**.

### A situação de qualquer cadastro
```mermaid
stateDiagram-v2
  [*] --> Ativo: cadastro criado
  Ativo --> Ativo: alteração, com histórico
  Ativo --> Inativo: inativação, com motivo
  Inativo --> Ativo: reativação, com motivo
  Inativo --> [*]
```
No legado muitos cadastros eram **excluídos** (iam para a lixeira) **sem justificativa e sem histórico** (`SEG-PRI-15` a `17`). No iLabs **nada se exclui**: a situação é só **ativo** ou **inativo**, e cada mudança fica no histórico.

## 2. Etapa a etapa

| # | Etapa | Onde no sistema (legado) | Quem faz | Exige antes | O que entra | O banco garante (iLabs) | Falha do legado |
|---|---|---|---|---|---|---|---|
| 1 | **Preparar as listas de apoio** (fase 0) | **Principal** › Cadastros (centro de custo, conta contábil e gerencial) e tabelas de apoio; as demais ficam espalhadas nos módulos | Administrador | — | Unidade de medida, centro de custo, país, estado, município, ocupação, condição de armazenagem, classificação de material | **Uma só lista para todos os módulos**; código único; só o ativo é oferecido | A unidade de medida existia em **três bancos**, o DCB, a especificação e a substância controlada em **duas cópias**; o nome do cliente e o logotipo eram digitados **três vezes** |
| 2 | **Cadastrar a estrutura organizacional** | **Principal** › Cadastros › Local e Local físico | Administrador | — | Áreas, setores e (se houver) plantas, numa **só árvore** | Departamento e setor **numa só árvore**; o nó pai existe e está ativo; nó inativo não é oferecido; pronto para **mais de uma planta**; mudança deixa histórico | Sem falha registrada: no legado já era uma árvore (`SIS_LOCAL`); o iLabs a mantém e a deixa pronta para mais de uma planta |
| 3 | **Cadastrar profissionais e funções** | **Principal** › Administração › Profissional | Administrador | Estrutura organizacional; ocupação; funções | Pessoa, ocupação, **setor (opcional)** e **funções** | O setor é só **nível setor, ativo e da mesma empresa**; a função é do catálogo da empresa; inativa-se sem apagar | O setor do profissional era opcional e vinha da estrutura funcional; a função era procurada por **número fixo** no código (ver [Funções do profissional](funcoes-do-profissional.md)) |
| 4 | **Cadastrar empresas** (fornecedor, fabricante, cliente, transportadora) | **Principal** › Cadastros › Pessoa jurídica | Compras ou Comercial | Listas de apoio (país, município) | Razão social, CNPJ, endereço, contato e **papéis** | **Um só cadastro por empresa, com vários papéis**; CNPJ único; empresa inativa não é escolhida | A empresa existia em **quatro cadastros** (Principal, fabricante, cliente e empresa no Estoque), com tamanhos diferentes |
| 5 | **Cadastrar almoxarifado, locais e endereços** | **Estoque** › Cadastros › Almoxarifado, Local de Armazenagem, Estoque Rua, Estoque Coluna e Estoque Andar | Estoque | **Condição de armazenagem** (exigida); grupos de usuários | Almoxarifado, local (com marcas: quarentena, refrigerado, controlado, umidade, refugo), rua, coluna, andar e capacidade | Uma **árvore única**; o **local não depende do item** ("o que pode ser guardado aqui" é uma ligação opcional); endereço único dentro do local; só se inativa endereço vazio, com justificativa | Sete tabelas espalhadas e um **círculo** (o item apontava para o local e o local para o item, o grupo e o subgrupo) |
| 6 | **Cadastrar o material e o produto** | **Estoque** › Cadastros › Item; **Produção** › Cadastros › Cadastro do Produto (ver [ficha 14b](fluxo-14b-produto-formula-ordem.md)) | Estoque e Qualidade | **Unidade de medida** (exigida); empresa, almoxarifado, classificação | Código, descrição, unidade, tipo, controles (lote, validade, quarentena, tipos de análise) e, para o produto, a **forma física** (exigida) | **Item no Principal e o produto como complemento dele**; material de quarentena exige lote, validade e ao menos um tipo de análise | O banco só exigia a unidade no item; o resto era opcional; item (Estoque) e produto (Produção) ligados só por um campo do item |
| 7 | **Cadastrar equipamentos, ambientes e pontos de água** | **Principal** › Cadastros › Equipamentos, Instrumentos, Utensílios, Utilidades, Ambientes, Pontos de água; Tabelas de apoio › Grau de contaminação | Qualidade e Manutenção | Estrutura organizacional; empresa (fabricante e fornecedor); categoria; grau de contaminação | Tag, patrimônio, modelo, série, fabricante, local, capacidade e (para medição) **calibração** | Tag única; equipamento de medição **só é usado com calibração válida**; o equipamento pode existir antes do ambiente | O equipamento tinha cópias mínimas no Estoque e na Rastreabilidade; o CQ não trazia a classe nem o grau de limpeza do ambiente |
| 8 | **Inativar, nunca excluir** | **Principal** › qualquer cadastro (botão Excluir) | Quem tem a função | Registro existente | Motivo e, se houver dependentes, o que fazer com eles | **Nada se exclui**; inativar exige **motivo**; o registro **em uso** continua visível nos documentos antigos; o histórico guarda antes e depois | Exclusão **sem justificativa e sem histórico** (`SEG-PRI-15` a `17`); o que acontece ao inativar um registro em uso é testado nos casos `CT-PRI-093` a `095` e `121` |
| 9 | **Fazer a carga inicial de dados** | A confirmar: não identifiquei a tela de importação no legado | Administrador, na implantação | Etapas 1 a 7 | Planilha de cadastros | Importação **na mesma ordem das etapas**, com as mesmas regras de cada tela; erro por linha, sem gravar pela metade | O plano do legado testa carga base, volume e limites (casos `CT-PRI-110` a `113`); o resultado no legado deve ser conferido antes de afirmar uma falha |

## 3. O que este fluxo exige de cada cadastro global

| Cadastro (passo 1) | O que o fluxo precisa que ele guarde |
|---|---|
| **Listas de apoio** | Código único, nome e situação; usadas por todos os módulos |
| **Estrutura organizacional** | Árvore de áreas, setores e plantas, com tipo do nível |
| **Profissional e função** | Pessoa, ocupação, setor opcional, funções e situação |
| **Empresa (pessoa jurídica)** | CNPJ, endereço, contatos e papéis (fornecedor, fabricante, cliente, transportadora) |
| **Almoxarifado, locais e endereços** | Árvore com tipo de local, marcas e capacidade; sem ligação obrigatória com item |
| **Material e produto** | Unidade, tipo, controles de lote, validade e quarentena, tipos de análise; forma física no produto |
| **Equipamento, ambiente e ponto de água** | Tag, categoria, local, calibração e grau de contaminação |

## 4. Os registros que nascem no fluxo (não são cadastros)
Histórico de cada alteração (antes, depois e motivo) · inativação e reativação com motivo · linha da carga inicial com o resultado (gravada ou recusada, e por quê).

## 5. O que muda nos documentos anteriores
- **[Cadastros repetidos](cadastros-repetidos.md) e [Ordem de cadastro](ordem-de-cadastro.md):** esta ficha é o fluxo que os dois estudos sustentam.
- **[Ficha P1 (acesso e assinatura)](fluxo-p1-acesso-e-assinatura.md):** o convite só existe para profissional cadastrado (etapa 3 desta ficha).
- **Ficha 1 (recebimento e quarentena):** o recebimento exige fornecedor (etapa 4), local de quarentena (etapa 5) e material (etapa 6).
- **Telas de exemplo (Principal):** a prática "Preparar o Principal" mostra os passos 1 a 8.

## 6. Pontos a validar com a área (não consegui tirar do código)
1. **Estrutura organizacional:** a empresa tem mais de uma planta ou prédio? Quantos níveis a árvore precisa ter hoje?
2. **Empresa com vários papéis:** o mesmo CNPJ pode ser fornecedor e cliente ao mesmo tempo? Há restrição por papel?
3. **Material e produto:** o produto (medicamento) é sempre um material, ou há produto sem material (por exemplo, produto em desenvolvimento)?
4. **Inativar com dependentes:** ao inativar um cadastro em uso (por exemplo, um local com saldo), o sistema **bloqueia**, **avisa** ou deixa inativar e mantém o uso antigo?
5. **Carga inicial:** a implantação carrega os dados por planilha uma única vez, ou a importação fica aberta para uso contínuo?
6. **Calibração do equipamento de medição:** os intervalos e a tolerância são da empresa? Quem registra o resultado da calibração?

## 7. Casos de teste do fluxo
Os casos abaixo vêm do plano de testes do Principal (legado) e valem para a versão nova. **Cada etapa lista os casos que a cobrem.** Os robôs de teste executam esta tabela, na ordem das etapas.

| Etapa | Casos do plano (`CT-PRI`) | O que o teste confirma |
|---|---|---|
| 1 Listas de apoio | `090` a `097`, `120` | Incluir, alterar, pesquisar e filtrar as listas; obrigatórios e formatos |
| 2 Estrutura organizacional | `090` a `097` (cadastro Local) | Árvore, nó pai ativo, histórico |
| 3 Profissionais e funções | `040` a `049`, `060`, `061` | Incluir e editar profissional, setor opcional, função, inativar |
| 4 Empresas | `090` a `097`, `121` | CNPJ único, papéis, inativar empresa em uso |
| 5 Almoxarifado, locais e endereços | `090` a `097`, `125` | Árvore, endereço único, inativar só vazio |
| 6 Material e produto | `090` a `097` | Controles obrigatórios do material de quarentena (casos da versão nova) |
| 7 Equipamentos, ambientes e pontos de água | `090` a `097`, `122` | Tag única, calibração, ambiente |
| 8 Inativar, nunca excluir | `093` a `095`, `121`, `100` a `103` | Inativar com motivo, excluir com e sem dependentes, texto com apóstrofo e código |
| 9 Carga inicial | `110` a `113` | Carga base, listas com volume, dados no limite, relatórios com volume |
