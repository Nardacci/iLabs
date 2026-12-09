# Cobertura dos fluxos pela norma: o que está coberto e o que falta, módulo por módulo

> **Em uma frase:** a lista, capítulo por capítulo da RDC 658/2022, do que a norma pede, de **qual ficha de fluxo já trata disso** e **do que ainda falta**, para decidir quais fluxos novos escrever antes de testar.
>
> **Exemplo do dia a dia (ilustrativo, os nomes são inventados):** a norma pede que a fábrica registre cada reclamação de um cliente e investigue se o lote tem problema. Hoje temos fluxo para desvio dentro da fábrica, mas **nenhum para a reclamação que chega do mercado**. É uma lacuna: se alguém testar o sistema seguindo os fluxos, essa parte nem aparece.
>
> **Por que importa:** os testes vão seguir os fluxos. **Fluxo que não existe não é testado.** Por isso, antes dos testes, é preciso saber o que falta.

**Análise de 30/11/2026. Rascunho para validação do responsável.** Os 30 fluxos já escritos cobrem Estoque, Controle da Qualidade, Garantia da Qualidade, Controle de Documentos, Produção, Comercial, Rastreabilidade e OPE. Este documento compara esses fluxos com **todos os capítulos da RDC 658/2022** (tradução oficial em inglês), para achar o que a norma pede e o estudo ainda não trata.

## 1. Como foi feito, e limites
- **Li o assunto de cada artigo** da RDC 658/2022 (cerca de 360 artigos) e agrupei por capítulo e seção. Os artigos que citei de forma específica (por exemplo, 332 e 361 a 366) foram lidos por inteiro em rodadas anteriores; os demais li só no começo do texto, o suficiente para saber o assunto.
- **Para saber se uma ficha cobre o assunto**, olhei o título e o escopo da ficha e **procurei palavras-chave** em todas as fichas (por exemplo, "reclamação", "reagente", "contaminação cruzada"). **Não reli cada ficha por inteiro:** uma cobertura marcada como "em parte" ou "lacuna" deve ser conferida antes de virar trabalho.
- **A norma tem muito texto sobre o prédio** (arts. 62 a 102: iluminação, ralos, vestiários). Isso **não vira fluxo de sistema**; fica registrado como "fora do escopo do sistema". O que o sistema registra é limpeza, manutenção, qualificação e calibração (ficha 14a).
- **Prioridades abaixo são proposta minha**, para o responsável decidir. Nada foi validado por quem opera uma fábrica.
- **Fichas só para o Principal não existem ainda** (acesso, cadastros). O Principal tem as telas de exemplo e o desenho de "Segurança e acesso".

## 2. O que a norma pede e o que os fluxos cobrem
**Situação:** **Coberto** = há ficha que trata do assunto; **Em parte** = há ficha, mas falta um pedaço; **Lacuna** = nenhuma ficha trata; **Fora do escopo** = não é função de sistema.

| Capítulo e seção (artigos) | Assunto | Módulo | Fichas que tratam | Situação |
|---|---|---|---|---|
| II.I (4 a 11) | Sistema da qualidade, manual, responsabilidade e revisão pela direção | GQ | nenhuma | **Lacuna** |
| II.II e II.III (12 a 14) | Boas Práticas e requisitos do Controle da Qualidade | CQ | 3, 11a e 11b | Coberto |
| II.IV (15 a 20) | Revisão periódica do produto, normalmente anual | GQ | nenhuma | **Lacuna** |
| II.V (21 e 22) | Gestão de risco da qualidade | GQ | nenhuma (aparece só na classificação de desvio e mudança) | **Lacuna** |
| III.I a III.III (23 a 38) | Responsabilidades, organograma, pessoal-chave | Principal | matriz de permissões e ficha P1 (acesso e assinatura, escrita em 30/11/2026) | Em parte |
| III.IV (39 a 46) | Treinamento | GQ | 13a | Coberto |
| III.V e III.VI (47 a 61) | Higiene, saúde do pessoal (exame médico na admissão) e consultores | GQ ou Principal | nenhuma | **Lacuna** |
| IV (62 a 102) | Instalações físicas | Fora do sistema | 14a (limpeza e manutenção) e 11a (ambiente e água) para o que é registro | Fora do escopo |
| IV.III (103 a 113) | Equipamentos: limpeza, calibração, manutenção, equipamento com defeito | Produção | 14a | Coberto |
| V.I e V.II (114 a 122) | Documentação: controle, revisão, uso de obsoleto | Controle de Documentos | 12a e 12b | Coberto |
| V.III (123 a 125) | Boas práticas de documentação, alteração assinada | Todos | transversal (assinatura e histórico) | Coberto |
| V.IV (126 a 128) | Retenção de documentos e registros | Controle de Documentos | nenhuma (16b trata só dos registros de distribuição) | **Lacuna** |
| V.V (129 a 132) | Especificações de material e produto | CQ | 3 | Coberto |
| V.VI (133 a 139) | Fórmula, instruções e registro de lote | Produção e OPE | 14b, 14d e 17 | Coberto |
| V.VII (140 a 151) | Procedimentos e registros: recebimento, amostragem, liberação, distribuição, livros de registro | Vários | 1, 3, 14a e 16b | Em parte |
| VI.II (152 a 168) | Produção em geral: quarentena, armazenamento, rendimento, desvio | Estoque e Produção | 1, 5, 13b, 14c e 14d | Coberto |
| VI.III (169 a 174) | Prevenção de contaminação cruzada, com avaliação de risco toxicológico | Produção | nenhuma | **Lacuna** |
| VI.IV (175 a 178) | Validação e revalidação de processos | GQ | 13c (só quando a mudança exige validação) | **Em parte** |
| VI.V (179 a 194) | Matérias-primas: fornecedor, recebimento, liberação, pesagem | Estoque e CQ | 1, 2, 3 e 6 | Coberto |
| VI.VI (195 a 199) | Operações de fabricação | Produção | 14c e 14d | Coberto |
| VI.VII (200 a 204) | Materiais de embalagem e impressos: guarda segura, identificação, destruição de obsoletos | Estoque | 1 e 2 (como material comum) | Em parte |
| VI.VIII (205 a 219) | Operações de embalagem: liberação de linha, conciliação, material codificado não usado | Produção | 14c, 14d e 17 | Em parte |
| VI.IX (220 a 222) | Produto acabado: quarentena e liberação | Estoque e GQ | 8, 9 e 13e | Coberto |
| VI.X (223 a 227) | Rejeitados, recuperados e devolvidos; reprocesso excepcional | Estoque e Produção | 4, 8 e 14c | Em parte |
| VI.XI (228) | Falta de produto por restrição de fabricação (avisar o titular do registro) | Produção | nenhuma | **Lacuna** |
| VII.I e VII.II (229 a 238) | Controle da Qualidade: independência e responsabilidades | CQ | 3 | Coberto |
| VII.III (239 a 270) | Boas práticas de laboratório: amostragem, métodos, tendência, reagentes, padrões e meios de cultura | CQ | 3 (amostragem e análise) | Em parte |
| VII.III, reagentes e padrões (260 a 270) | Qualidade e validade de reagentes, padrões de referência e meios de cultura | CQ | 3 só cita "padrões" | **Lacuna** |
| VII.IV (271 a 290) | Estabilidade | CQ | 11b e 7 | Coberto |
| VII.V (291 a 297) | Transferência de método analítico entre laboratórios | CQ | nenhuma | **Lacuna** |
| VIII (298 a 318) | Atividades terceirizadas: contrato, avaliação do contratado, laboratório externo | Produção e GQ | 14e (terceirização da ordem de produção) | Em parte |
| IX.I a IX.V (319 a 342) | Reclamações e desvios de qualidade vindos do mercado | GQ | nenhuma (13b trata do desvio interno) | **Lacuna** |
| IX.VI (343 a 360) | Recolhimento: execução, conciliação, relatório final, avaliação de eficácia | Rastreabilidade | 16b (mapa de distribuição e simulação anual) | Em parte |
| X (361 a 366) | Autoinspeção | GQ | 13d | Coberto |

**Contagem:** de 34 linhas, **14 estão cobertas**, **9 em parte**, **10 são lacuna** e **1 está fora do escopo do sistema**. Pelo critério da seção 1, esses números são uma **estimativa para conferir**, não uma medida exata.

## 3. Fluxos novos propostos
A prioridade é **proposta minha**. **Alta** quer dizer que a norma liga a decisão ao lote, ao cliente ou à autoridade, ou que o assunto bloqueia outro fluxo; **Média**, que a norma exige e o risco é menor; **Baixa**, que o assunto é pequeno ou depende do cliente.

| Código | Fluxo proposto e o que cobriria | Artigos | Módulo | Prioridade proposta |
|---|---|---|---|---|
| N1 | **Reclamações e desvios de qualidade do mercado:** registrar, avaliar, investigar o lote, comunicar o titular do registro e a autoridade, ligar ao recolhimento | 319 a 342 | GQ | **Alta** |
| N2 | **Execução do recolhimento:** análise de extensão, comunicação à autoridade, produto recolhido separado, conciliação, relatório final e avaliação de eficácia | 343 a 360 | GQ e Rastreabilidade | **Alta** |
| N3 | **Sistema da qualidade:** manual da qualidade, política, responsabilidades e **revisão pela direção** | 9º a 11, 31 e 32 | GQ | **Alta** |
| N4 | **Revisão periódica do produto:** lista mínima de itens, decisão de ações, ligação com desvios, mudanças, estabilidade e reclamações | 15 a 20 | GQ | **Alta** |
| N5 | **Validação e revalidação:** plano, execução, registro e revalidação periódica de processos e de métodos | 175 a 178, 197, 253 e 254 | GQ e CQ | **Alta** |
| N6 | **Reagentes, padrões de referência e meios de cultura:** cadastro com lote e validade, uso registrado, bloqueio do vencido | 260 a 270 | CQ | **Alta** |
| N7 | **Gestão de risco da qualidade:** avaliação, controle, comunicação e revisão do risco, com esforço proporcional | 21 e 22 | GQ | Média |
| N8 | **Transferência de método analítico:** verificação, protocolo, desvios e relatório comparativo | 291 a 297 | CQ | Média |
| N9 | **Atividades terceirizadas:** contrato, avaliação do contratado, auditoria, laboratório externo | 298 a 318 e 242 | GQ | Média |
| N10 | **Retenção de documentos e registros:** prazos, arquivo e recuperação | 126 a 128 | Controle de Documentos | Média |
| N11 | **Prevenção de contaminação cruzada:** avaliação de risco toxicológico e de potência, medidas e revisão periódica | 169 a 174 | Produção | Média |
| N12 | **Higiene e saúde do pessoal:** exame médico na admissão, restrição por saúde, vestimenta, consultores | 47 a 61 | GQ ou Principal | Média |
| N13 | **Materiais impressos e embalagem codificada:** guarda segura, identificação por entrega, destruição de obsoletos e do material não usado | 200 a 204 e 219 | Estoque e Produção | Média |
| N14 | **Reprocesso e recuperação de lotes:** decisão excepcional, justificativa, testes adicionais e validade | 224 a 226 e 355 a 356 | Produção | Baixa |
| N15 | **Falta de produto por restrição de fabricação:** aviso ao titular do registro | 228 | Produção | Baixa |
| P1 | **Principal, acesso e assinatura** (**ficha escrita em 30/11/2026**: `fluxo-p1-acesso-e-assinatura.md`) | Guia 33, 11.12 | Principal | **Alta** |
| P2 | **Principal, cadastros-base e ordem de cadastro** (**ficha escrita em 30/11/2026**: `fluxo-p2-cadastros-base.md`) | 124 e 125 | Principal | **Alta** |

## 4. O que isso muda no caminho até os testes
1. **Decidir** quais fluxos novos (N1 a N15, P1 e P2) viram ficha. Sugestão: as de prioridade **Alta** primeiro; as demais depois dos primeiros testes.
2. **Escrever as fichas** no mesmo formato das 30 existentes (diagrama, etapas, o que o banco garante, falha do sistema atual, perguntas, casos de teste).
3. **Preparar os testes a partir dos fluxos.** Cada etapa de uma ficha já diz **a tela, quem faz, o que entra e o que o banco garante**. O que falta para um robô executar é, por etapa: o **passo a passo na tela**, o **dado de teste** e o **resultado esperado**. As telas de exemplo ("Na prática") já têm esse formato e servem de modelo.
4. **Definir o ambiente dos testes:** ver as perguntas ao responsável abaixo.

## 5. Perguntas para o responsável
1. **Quais fluxos novos viram ficha agora?** Todas as de prioridade Alta (N1 a N6, P1 e P2)? Alguma que você tire ou acrescente?
2. **Onde os robôs vão testar?** No ambiente de teste do sistema atual (LabMedSys) e/ou da versão nova, que só abre pela VPN? Ou no iLabs, que ainda não tem esses fluxos construídos? Isso muda o que "executar exatamente os fluxos" significa: no sistema atual, etapas como "aprovação prévia" **não existem** e seriam registradas assim.
3. **Quantos fluxos por rodada** os robôs devem executar, e se os testes começam por um módulo (por exemplo, a Garantia da Qualidade).

> **Atualização de 09/12/2026:** este levantamento cobre só a RDC 658/2022. Os requisitos específicos de **sistemas computadorizados** estão na [IN 134/2022](in-134-2022-sistemas-computadorizados.md), com o artigo por artigo contra o iLabs.
