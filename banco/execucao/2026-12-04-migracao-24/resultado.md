# Aplicação da migração 24 (cadastro único de material) no Supabase (projeto `LabPharma`)

Data: 04/12/2026. Autorização do responsável: "sim" (04/12/2026), depois de passar nos testes de `banco/testes/` (1.112 de 1.112 no PGlite, com as migrações de todas as linhas de trabalho; 91 deles são do material).

| Migração | Nome no Supabase | Arquivo |
|---|---|---|
| 24 | `material_cadastro_unico` | `migracoes/20261204090000_material_cadastro_unico.sql` |

**Sobre o texto aplicado:** os comandos SQL são os do arquivo do repositório, na mesma ordem. Só foram **retirados os comentários** e o cabeçalho foi trocado por uma linha dizendo que foi aplicada em 04/12/2026 (o arquivo do repositório continua com o cabeçalho "NÃO APLICADA", porque migração aplicada não se edita). Aplicada pela ferramenta de migração do Supabase, numa só transação, sem erro.

## Antes de aplicar (banco real)

- As três funções genéricas que a migração reescreve (`funcao_do_cadastro`, `colunas_editaveis`, `contar_usos`) estavam **idênticas** às versões que o arquivo mantém (inclusive `kb_documentos` e a exclusão de `profissionais`): nada foi perdido.
- 0 materiais, 0 pessoas jurídicas e 1 empresa: nenhum dado podia violar as restrições novas (descrição repetida, código fora do formato).
- Nenhuma tabela, coluna, restrição ou função do material existia; as funções-base (`proteger_tabela`, `guardar_situacao`, `exigir_motivo_na_alteracao`, `preencher_empresa`, `carimbar`, `registrar_auditoria`) e as públicas (`alterar_cadastro`, `mudar_situacao`, `usos_cadastro`) estavam presentes.
- Migrações já registradas no banco: até `exportar_profissionais` (18/11/2026). As migrações 3 a 7 e outras não aparecem no registro (foram aplicadas pelo painel, sem registro); os objetos de que a 24 depende existiam.

## Conferido depois de aplicar (banco real)

- As 5 tabelas novas e `materiais` com RLS ligada; nenhuma tabela do schema `ilab` sem RLS.
- `materiais` com 35 colunas (20 novas) e 6 gatilhos; as 5 tabelas novas com 30 gatilhos (6 cada: empresa, carimbo, auditoria, guarda de situação, motivo na alteração e regra própria).
- As 6 restrições novas de `materiais` e os 7 índices únicos criados.
- A função `cadastros.classificacoes_material` está no catálogo e o perfil Administrador a recebeu.
- Permissões: quem está logado só chama, entre as funções internas, `conferir_inatividade`, `cpf_valido`, `empresa_atual`, `gtin_valido`, `kb_pode_gravar_arquivo`, `kb_pode_ler_arquivo`, `nivel_da_estrutura`, `pode` e `sem_acento` (a única nova é `gtin_valido`, como nos testes); o visitante só chama `consultar_convite`; nenhuma tabela do `ilab` aceita exclusão física nem esvaziamento por quem está logado; o visitante não tem acesso a nenhuma tabela.
- `gtin_valido('4006381333931')` devolve verdadeiro e `gtin_valido('4006381333932')` devolve falso.
- Avisos de segurança do Supabase: só os já conhecidos (RLS sem política em `sessoes_atividade`; proteção de senhas vazadas desligada no painel). Nenhum aviso novo.

## Não provado ainda

As regras de gravação contra o banco real (classificação em árvore, extensões, registro vencido, uso do material): foram provadas só nos 91 testes do PGlite. Nenhum registro de teste foi criado no banco real (o banco continua com 0 materiais). Prova sugerida quando o app tiver a tela Material: cadastrar um material de teste e conferir as recusas pela tela.

`app/src/tipos-do-banco.ts` já estava em dia com esta migração (regerado a partir das migrações locais antes do merge do PR #119): nada a regerar.
