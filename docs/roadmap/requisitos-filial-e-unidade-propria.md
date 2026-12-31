# Requisitos de Filial e Unidade própria da pessoa jurídica (AR-PJF-01)

> **Em uma frase:** completar o cadastro de pessoa jurídica com o que ainda falta do legado: a **filial como pessoa jurídica de verdade** (com CNPJ próprio, ligada à sua matriz) e o papel **"unidade própria"**, que identifica a matriz e as filiais **da própria empresa** (onde ficam os locais físicos).
>
> **Exemplo do dia a dia (ilustrativo, nomes inventados):** a empresa tem a matriz "Laboratório Exemplo SA" (CNPJ terminado em /0001) e a filial de Campinas (CNPJ terminado em /0002, mesma raiz). A Marta cadastra a filial como pessoa jurídica, escolhe a matriz, marca o papel "unidade própria" e passa a cadastrar os locais físicos "Galpão 2 de Campinas" nela. Um fornecedor com duas filiais é cadastrado do mesmo jeito: cada filial com o seu CNPJ, ligada à matriz do fornecedor.
>
> **Por que importa:** no legado a filial era uma tabela à parte (`TBL_PJ_FILIAL`) com CNPJ e endereço soltos, sem regra: qualquer CNPJ valia e nada ligava a filial a uma empresa de verdade. No iLabs a filial virou só um endereço, sem CNPJ, e não há como dizer quais pessoas jurídicas são da própria empresa. Aqui a filial passa a ter CNPJ da mesma raiz da matriz, e a unidade própria passa a ser uma marca, conferida pelo banco.

> **Versão 0.2 de 31/12/2026 (decisões D-PJF-01 a 08 aprovadas).** Sexta e última fatia (P6) do Principal. Complementa AR-PJ-01 (`requisitos-pessoas-juridicas.md`), que já entregou papéis por marcação, vários contatos e endereços. Fontes (só leitura do legado): `TBL_PJ_FILIAL`, `GBL_PJ`, `GBL_PJ_TIPO_CADASTRO`.

## Ficha do documento

| Campo | Valor |
|---|---|
| Código do documento | AR-PJF-01 |
| Telas | Pessoas jurídicas (campo "Matriz" e papel "Unidade própria"); Locais físicos (só unidades próprias) |
| Versão | 0.2 |
| Data | 31/12/2026 |
| Autor | Claude (rascunho) |
| Revisor | Responsável pelo projeto |
| Situação | Aprovada em 31/12/2026; migração 47 aplicada no Supabase em 31/12/2026 |
| Origem do pedido | Responsável, 31/12/2026: "Pode seguir" (fatia P6 do Principal) |

## 1. Escopo e limites
- **Já feito antes (AR-PJ-01):** um cadastro de pessoa jurídica por empresa, papéis por marcação (fornecedor, fabricante, transportadora, cliente, laboratório), vários contatos e endereços, CNPJ conferido, código automático, só inativa. Não se refaz.
- **Entra agora:** o campo **Matriz** (uma pessoa jurídica aponta para a sua matriz, formando matriz e filiais), o papel **Unidade própria**, a regra do CNPJ da filial, e o ajuste da tela de Locais físicos para escolher só unidades próprias.
- **Não entra:** dados bancários (ficam em cadastro de contas, decisão D-PJ-05), lista de materiais do fornecedor e avaliação de fornecedor (outras ondas).
- **O que o legado tem:** `TBL_PJ_FILIAL` (1 tabela, sem regras). **No iLabs:** nenhuma tabela nova; 1 coluna (`matriz_id`) e 1 papel novo em `pessoas_juridicas`. O tipo de endereço "filial" deixa de ser oferecido na tela (as filiais passam a ser pessoas jurídicas).

## 2. Requisitos funcionais
- **RF-PJF-001** Uma pessoa jurídica pode ter uma **matriz** (outra pessoa jurídica da mesma empresa). Quem aponta para uma matriz é filial; quem não aponta é matriz ou independente. Só um nível: a matriz não pode ser filial de outra, e ninguém é matriz de si mesmo.
- **RF-PJF-002** A filial tem **CNPJ próprio**, e o CNPJ dela deve ter a **mesma raiz** (os 8 primeiros caracteres) do CNPJ da matriz, como manda a regra do CNPJ. *Corrige o legado: qualquer CNPJ valia.*
- **RF-PJF-003** A matriz escolhida precisa existir e estar **ativa**. Não se inativa uma matriz que ainda tenha filiais ativas; não se reativa uma filial com a matriz inativa.
- **RF-PJF-004** Papel novo: **Unidade própria** (a matriz e as filiais da própria empresa). Fica na mesma lista de papéis; pode ser marcado junto com os outros (uma filial pode ser unidade própria e laboratório, por exemplo).
- **RF-PJF-005** Os papéis **não** passam da matriz para a filial: cada pessoa jurídica tem os seus (o banco confere o papel de cada uma onde a regra exige, como o fornecedor do material).
- **RF-PJF-006** A tela de **Locais físicos** passa a oferecer, em "Unidade", só pessoas jurídicas ativas com o papel **Unidade própria**; o banco recusa as outras.
- **RF-PJF-007** Não se retira o papel Unidade própria de quem tem local físico ativo (estende RN-PJ-008).
- **RF-PJF-008** Na lista e na exportação aparece a coluna **Matriz** (razão social da matriz, quando houver) e o filtro "Só filiais / só matrizes".
- **RF-PJF-009** Trocar a matriz exige motivo e fica na trilha de auditoria, como qualquer alteração.

## 3. Regras de negócio (todas conferidas no banco)
- **RN-PJF-001** Toda gravação confere permissão, empresa, motivo e as regras acima, na função única de gravação da pessoa jurídica.
- **RN-PJF-002** A raiz do CNPJ é comparada sem pontuação, letras em maiúsculas.
- **RN-PJF-003** O que o legado guardava e **não** vem: o endereço da filial em colunas soltas (ele já é um endereço da pessoa jurídica) e o código de filial de 10 letras (o código `PJ-` automático o substitui).

## 4. Decisões para o responsável
| # | Pergunta | Proposta |
|---|---|---|
| D-PJF-01 | A filial é uma pessoa jurídica com CNPJ próprio, ligada à matriz por um campo? | **Sim**: uma coluna `matriz_id`; nenhuma tabela nova. |
| D-PJF-02 | O CNPJ da filial exige a mesma raiz (8 primeiros caracteres) da matriz? | **Sim** (regra legal do CNPJ). |
| D-PJF-03 | Só um nível (matriz e filiais; filial não tem filial)? | **Sim** |
| D-PJF-04 | Não inativar matriz com filial ativa, nem reativar filial com matriz inativa? | **Sim** |
| D-PJF-05 | Papel novo "Unidade própria" para a matriz e as filiais da própria empresa? | **Sim** |
| D-PJF-06 | Papéis não passam da matriz para a filial? | **Sim** (cada uma tem os seus). |
| D-PJF-07 | Locais físicos só aceitam unidade própria? | **Sim** (hoje aceitam qualquer pessoa jurídica ativa). |
| D-PJF-08 | Tirar da tela a opção de endereço do tipo "filial" (a filial passa a ser pessoa jurídica)? | **Sim**; o tipo continua aceito no banco só para não quebrar registros antigos. |

## 5. Mensagens ao usuário (o banco devolve, a tela mostra)
- M-01 "A matriz escolhida não existe, está inativa ou é de outra empresa." · M-02 "Uma filial não pode ser matriz de outra: escolha a matriz principal." · M-03 "A pessoa jurídica não pode ser matriz de si mesma." · M-04 "O CNPJ da filial deve ter a mesma raiz do CNPJ da matriz (8 primeiros caracteres)." · M-05 "Não é possível inativar: há filiais ativas ligadas a esta matriz." · M-06 "Não é possível reativar: a matriz está inativa." · M-07 "Esta pessoa jurídica já tem filiais; ela não pode passar a ser filial." · M-08 "A unidade escolhida não existe, está inativa ou não é unidade própria." · M-09 "Não é possível retirar o papel Unidade própria: há locais físicos ativos nesta unidade."

## 6. Casos de teste previstos (CT-PJF-001 a 030)
Filial com raiz igual e diferente; matriz inexistente, inativa, de outra empresa, a própria pessoa, outra filial; pessoa que já tem filiais passando a filial; inativar matriz com e sem filial ativa; reativar filial com matriz inativa; trocar a matriz com e sem motivo; papel Unidade própria (marcar, junto com outro, retirar com e sem local físico); local físico com unidade sem o papel, inativa, de outra empresa; lista, filtro e exportação com a coluna Matriz; permissões; isolamento entre empresas; trilha de auditoria.

## 7. Efeito na meta de tabelas
Nenhuma tabela nova; a `TBL_PJ_FILIAL` do legado some (1 tabela a menos que o legado, sem custo no iLabs). Corrige 3 falhas do legado: CNPJ de filial sem regra, filial solta sem vínculo conferido e código de filial paralelo ao da pessoa jurídica.

## 8. Limite desta entrega
O filtro "só filiais / só matrizes" existe na exportação (banco) e, desde 31/12/2026, também na lista da tela (campo "Vínculo"). Os locais físicos foram revalidados no banco em 31/12/2026: não há local cadastrado, então nenhum está com unidade fora do papel "unidade própria". A coluna Matriz está na exportação. Locais físicos já existentes com unidade que não é unidade própria continuam gravados; a regra vale para novas gravações e para troca de unidade.
