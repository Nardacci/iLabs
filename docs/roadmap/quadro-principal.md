# Quadro de decisão do Principal: 83 tabelas do legado, uma linha cada

**Fechado em 31/12/2026 (decisões do responsável).** Decisões já dadas sobre o [diagnóstico geral](diagnostico-tabelas-e-cadastros-globais.md): critério global × módulo aceito; estrutura única para listas realmente simples aceita; **meta ideal: abaixo de 300 tabelas no total**, fechando módulo a módulo. Planilha com uma linha por tabela: [`quadro-principal.csv`](quadro-principal.csv).

**Leitura do legado.** Fonte: `*.DB/Tables` do módulo Principal (84 arquivos; `TBL_ESPECIFICACAO` aparece duas vezes, então são 83 tabelas) e as telas `.aspx`. Não vi os dados nem abri as telas em execução. A versão nova do Principal tem 66 entidades no `DbContext`; ela segue a mesma estrutura do legado (não propõe redução).

## 1. Resultado
| Classe | Tabelas do legado | O que fazer |
|---|---|---|
| Plataforma (serviço comum) | 25 | Já resolvidas no iLabs (perfis, funções, acessos, avisos, parâmetros): 24 tabelas viram 9 |
| Juntar com outra | 18 | Viram 7 (pessoa jurídica, bens, ligações de ambiente e manutenção, plano de contas, ocupações) |
| Global (cadastro do Principal) | 17 | Ficam, uma a uma (inclui o local físico, mantido separado) |
| Descartar | 16 | Log próprio, módulo, bairro e faixas de CEP, religião, plugin, controle de campos por tela, versão de script |
| Lista (estrutura única) | 7 | Entram numa tabela só de listas |
| A decidir | 0 | Nada em aberto |

**De 83 tabelas para cerca de 35 (34 mapeadas mais `profissionais`)** (32 cadastros e serviços + a estrutura única de listas + `profissionais`, que já existe no iLabs e sai da divisão de `SIS_USUARIO`): redução de **cerca de 58%** só no Principal. Isso é antes de somar o que o iLabs criou e o legado não tinha (assinaturas, convites, auditoria única, políticas de segurança…), que são tabelas de plataforma e entram na conta final.

**Onde está o ganho** (as quatro maiores alavancas):
1. **Bens** (`EQUIPAMENTO`, `INSTRUMENTO`, `UTENSILIO`, `UTILIDADE`): quatro tabelas de 20 a 27 colunas quase iguais viram **uma** com “tipo”, e as três ligações com ambiente viram uma (7 → 2).
2. **Avisos** (`GST_*` e `TBL_NOTIFICACAO*`): 18 tabelas de dois motores de aviso viram 2, como o iLabs já faz.
3. **Logs próprios** (4 no Principal, mais cópias em outros módulos): somem, a trilha de auditoria única cobre.
4. **Pessoa jurídica** (`PJ`, tipo de cadastro, filial): 3 → 1, com papéis como marcas e filial como pessoa com matriz.

## 2. Telas do Principal
O Principal tem **78 páginas** `.aspx`. O padrão do legado é **três páginas por cadastro**: lista (`_lst`), edição (`_ed`) e relatório (`_rel`): são 22 listas, 24 edições e 16 relatórios (62 páginas). No iLabs cada cadastro é **uma tela** (lista com janela de edição e exportação registrada). Estimativa: **78 páginas viram cerca de 35 telas** (cadastros que sobram + acesso, perfis, avisos, configuração). É estimativa por contagem de arquivos; confirmo tela por tela ao fechar o módulo.

Padrão nos outros módulos (contagem de arquivos, para o próximo passo): Produção 240 páginas (74 listas, 72 edições, 62 relatórios), Estoque 302 (100, 77, 66), Controle da Qualidade 69 visões, Garantia da Qualidade 250, Controle de Documentos 50, Comercial 39, Rastreabilidade 38, OPE 17. **Total de cerca de 1.080 páginas no legado.** O mesmo raciocínio de “três por cadastro” vale para Produção e Estoque, onde está a maior parte.

## 3. Os quatro pontos (decididos pelo responsável em 31/12/2026)
| Tabela | O que é (conferido no código do legado) | Situação |
|---|---|---|
| `SIS_PERFIL_LOCAL` | Liga um perfil a **locais da estrutura organizacional** (setor ou unidade), e o sistema usa isso para saber em quais locais o usuário atua (`retornarLocaisPorUsuario`). **Não é acesso a tela:** o acesso a telas já é perfil × função, que o iLabs tem. | **Decidido: levar** (confirmado em 31/12/2026, já sabendo que é por setor e não por tela). |
| `TBL_ESTADO_CIVIL` | Lista “solteiro, casado…” usada num campo do cadastro da pessoa. Não aparece em nenhuma regra da norma. | **Decidido: sem tabela.** Se o campo for mantido, vira combo de opções fixas no cadastro da pessoa. |
| `TBL_POSTO` | “Posto/Graduação” (patente militar) do cadastro de usuário, módulos Principal e Estoque; o campo está **comentado na tela**. Herança de sistema militar/hospitalar. | **Decidido: descartar.** |
| `TBL_LOCAL_FISICO` | Local com conta gerencial, responsável e centro de custo. | **Decidido: manter separado** da estrutura organizacional (continua um cadastro global). |

E dois pontos de segurança que o legado confirma e o iLabs já corrige: **`SIS_ACESSO` guarda senha** na própria tabela de acesso, e **religião** é dado sensível (LGPD) sem uso na norma (proposta: não levar).

## 4. Limites
Os nomes das 13 tabelas `GST_*` vieram com 1 coluna lida pelo script (formato diferente); a estrutura real será conferida na revisão. A conta de “cerca de 35” depende das 4 decisões acima (variação de ±3). Nada disto altera código ou banco.

## 5. Próximo passo
Principal fechado no papel. Por decisão do responsável (31/12/2026), **implementar as mudanças do Principal no iLabs antes de passar ao Estoque**; plano em fatias no `DIARIO-DE-BORDO.md` e na resposta da sessão. Depois, o **Estoque** (165 tabelas, 302 páginas).
