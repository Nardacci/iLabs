// ARQUIVO GERADO por `npm run tipos`. NÃO EDITE À MÃO.
// Fonte da verdade: o banco (banco/migracoes). Se uma função do banco mudar, este arquivo muda e o build avisa.

export type Json = string | number | boolean | null | { [chave: string]: Json | undefined } | Json[];

export type Database = {
  ilab: {
    Tables: {
      aceites_termos: {
        Row: {
          id: string
          empresa_id: string
          usuario_id: string
          versao: number
          termos: boolean
          lgpd: boolean
          poderes: boolean
          aceito_em: string
        }
        Insert: {
          id?: string
          empresa_id: string
          usuario_id: string
          versao: number
          termos: boolean
          lgpd: boolean
          poderes: boolean
          aceito_em?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          usuario_id?: string
          versao?: number
          termos?: boolean
          lgpd?: boolean
          poderes?: boolean
          aceito_em?: string
        }
        Relationships: []
      }
      aceites_versao: {
        Row: {
          id: string
          empresa_id: string
          versao: string
          li_o_que_mudou: boolean
          testes_repetidos: string
          regressao: boolean
          defeito_impede_uso_aberto: boolean
          decisao: string
          restricao: string | null
          criado_em: string
          criado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          versao: string
          li_o_que_mudou: boolean
          testes_repetidos: string
          regressao: boolean
          defeito_impede_uso_aberto: boolean
          decisao: string
          restricao?: string | null
          criado_em?: string
          criado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          versao?: string
          li_o_que_mudou?: boolean
          testes_repetidos?: string
          regressao?: boolean
          defeito_impede_uso_aberto?: boolean
          decisao?: string
          restricao?: string | null
          criado_em?: string
          criado_por?: string | null
        }
        Relationships: []
      }
      acessos: {
        Row: {
          id: number
          empresa_id: string | null
          usuario_id: string | null
          email_informado: string | null
          evento: string
          resultado: string
          origem_ip: string | null
          navegador: string | null
          detalhe: string | null
          em: string
        }
        Insert: {
          empresa_id?: string | null
          usuario_id?: string | null
          email_informado?: string | null
          evento: string
          resultado: string
          origem_ip?: string | null
          navegador?: string | null
          detalhe?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string | null
          usuario_id?: string | null
          email_informado?: string | null
          evento?: string
          resultado?: string
          origem_ip?: string | null
          navegador?: string | null
          detalhe?: string | null
          em?: string
        }
        Relationships: []
      }
      almoxarifado_grupos: {
        Row: {
          id: string
          empresa_id: string
          almoxarifado_id: string
          grupo_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          almoxarifado_id: string
          grupo_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          almoxarifado_id?: string
          grupo_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      almoxarifados: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          tipo: string
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          situacao: string
          ativo: boolean | null
          local_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          tipo: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          local_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          tipo?: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          local_id?: string | null
        }
        Relationships: []
      }
      ambientes: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          local_id: string
          grau_microbiologico_id: string | null
          grau_ar_id: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          local_id: string
          grau_microbiologico_id?: string | null
          grau_ar_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          local_id?: string
          grau_microbiologico_id?: string | null
          grau_ar_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      amostra_movimentos: {
        Row: {
          id: number
          empresa_id: string
          amostra_id: string
          tipo: string
          quantidade: number
          motivo_id: string | null
          justificativa: string | null
          antecipada: boolean
          pedido_id: string | null
          assinatura_id: number | null
          usuario_id: string | null
          autorizado_por: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          amostra_id: string
          tipo: string
          quantidade: number
          motivo_id?: string | null
          justificativa?: string | null
          antecipada?: boolean
          pedido_id?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          autorizado_por?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          amostra_id?: string
          tipo?: string
          quantidade?: number
          motivo_id?: string | null
          justificativa?: string | null
          antecipada?: boolean
          pedido_id?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          autorizado_por?: string | null
          em?: string
        }
        Relationships: []
      }
      amostra_pedidos: {
        Row: {
          id: string
          empresa_id: string
          amostra_id: string
          quantidade: number
          motivo_id: string
          justificativa: string
          situacao: string
          pedido_por: string
          pedido_em: string
          decidido_por: string | null
          decidido_em: string | null
          motivo_recusa: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          amostra_id: string
          quantidade: number
          motivo_id: string
          justificativa: string
          situacao?: string
          pedido_por?: string
          pedido_em?: string
          decidido_por?: string | null
          decidido_em?: string | null
          motivo_recusa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          amostra_id?: string
          quantidade?: number
          motivo_id?: string
          justificativa?: string
          situacao?: string
          pedido_por?: string
          pedido_em?: string
          decidido_por?: string | null
          decidido_em?: string | null
          motivo_recusa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      amostra_sequencias: {
        Row: {
          empresa_id: string
          ano: number
          ultimo: number
        }
        Insert: {
          empresa_id: string
          ano: number
          ultimo?: number
        }
        Update: {
          empresa_id?: string
          ano?: number
          ultimo?: number
        }
        Relationships: []
      }
      amostragem_historico: {
        Row: {
          id: number
          empresa_id: string
          amostragem_id: string
          passo: string
          de: string | null
          para: string
          motivo: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          amostragem_id: string
          passo: string
          de?: string | null
          para: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          amostragem_id?: string
          passo?: string
          de?: string | null
          para?: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      amostragem_respostas: {
        Row: {
          id: number
          empresa_id: string
          amostragem_id: string
          ordem: number
          pergunta: string
          obrigatoria: boolean
          resposta: string
          observacao: string | null
        }
        Insert: {
          empresa_id: string
          amostragem_id: string
          ordem: number
          pergunta: string
          obrigatoria: boolean
          resposta: string
          observacao?: string | null
        }
        Update: {
          id?: number
          empresa_id?: string
          amostragem_id?: string
          ordem?: number
          pergunta?: string
          obrigatoria?: boolean
          resposta?: string
          observacao?: string | null
        }
        Relationships: []
      }
      amostragens: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          solicitacao_id: string
          lote_id: string
          tipo_analise: string
          regra_id: string
          regra_numero: string
          regra_versao: number
          responsavel_id: string
          data_inicio: string
          situacao: string
          amostrador_id: string | null
          retirada_em: string | null
          qtd_analise: number | null
          qtd_retencao: number | null
          qtd_referencia: number | null
          qtd_estabilidade: number | null
          observacao: string | null
          verificador_id: string | null
          verificada_em: string | null
          programada_em: string
          programada_por: string
          versao: number
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          solicitacao_id: string
          lote_id: string
          tipo_analise: string
          regra_id: string
          regra_numero: string
          regra_versao: number
          responsavel_id: string
          data_inicio: string
          situacao?: string
          amostrador_id?: string | null
          retirada_em?: string | null
          qtd_analise?: number | null
          qtd_retencao?: number | null
          qtd_referencia?: number | null
          qtd_estabilidade?: number | null
          observacao?: string | null
          verificador_id?: string | null
          verificada_em?: string | null
          programada_em?: string
          programada_por?: string
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          solicitacao_id?: string
          lote_id?: string
          tipo_analise?: string
          regra_id?: string
          regra_numero?: string
          regra_versao?: number
          responsavel_id?: string
          data_inicio?: string
          situacao?: string
          amostrador_id?: string | null
          retirada_em?: string | null
          qtd_analise?: number | null
          qtd_retencao?: number | null
          qtd_referencia?: number | null
          qtd_estabilidade?: number | null
          observacao?: string | null
          verificador_id?: string | null
          verificada_em?: string | null
          programada_em?: string
          programada_por?: string
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      amostras: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          lote_id: string
          tipo: string
          categoria: string
          quantidade_inicial: number
          saldo: number
          unidade_id: string
          endereco_id: string
          data_limite: string
          situacao: string
          versao: number
          observacao: string | null
          guardado_por: string
          guardado_em: string
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          lote_id: string
          tipo: string
          categoria: string
          quantidade_inicial: number
          saldo: number
          unidade_id: string
          endereco_id: string
          data_limite: string
          situacao?: string
          versao?: number
          observacao?: string | null
          guardado_por?: string
          guardado_em?: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          lote_id?: string
          tipo?: string
          categoria?: string
          quantidade_inicial?: number
          saldo?: number
          unidade_id?: string
          endereco_id?: string
          data_limite?: string
          situacao?: string
          versao?: number
          observacao?: string | null
          guardado_por?: string
          guardado_em?: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      analise_ensaios: {
        Row: {
          id: string
          empresa_id: string
          analise_id: string
          ordem: number
          regra_id: string
          regra_numero: string
          regra_versao: number
          ensaio: string
          metodo: string | null
          tipo_resultado: string
          minimo: number | null
          maximo: number | null
          unidade_id: string | null
          exige_teor: boolean
          resultado_num: number | null
          resultado_conforme: boolean | null
          classificacao: string | null
          data_ensaio: string | null
          equipamento_id: string | null
          padrao_id: string | null
          calculo: string | null
          teor: number | null
          observacao: string | null
          digitado_por: string | null
          digitado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          analise_id: string
          ordem: number
          regra_id: string
          regra_numero: string
          regra_versao: number
          ensaio: string
          metodo?: string | null
          tipo_resultado: string
          minimo?: number | null
          maximo?: number | null
          unidade_id?: string | null
          exige_teor?: boolean
          resultado_num?: number | null
          resultado_conforme?: boolean | null
          classificacao?: string | null
          data_ensaio?: string | null
          equipamento_id?: string | null
          padrao_id?: string | null
          calculo?: string | null
          teor?: number | null
          observacao?: string | null
          digitado_por?: string | null
          digitado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          analise_id?: string
          ordem?: number
          regra_id?: string
          regra_numero?: string
          regra_versao?: number
          ensaio?: string
          metodo?: string | null
          tipo_resultado?: string
          minimo?: number | null
          maximo?: number | null
          unidade_id?: string | null
          exige_teor?: boolean
          resultado_num?: number | null
          resultado_conforme?: boolean | null
          classificacao?: string | null
          data_ensaio?: string | null
          equipamento_id?: string | null
          padrao_id?: string | null
          calculo?: string | null
          teor?: number | null
          observacao?: string | null
          digitado_por?: string | null
          digitado_em?: string | null
        }
        Relationships: []
      }
      analise_historico: {
        Row: {
          id: number
          empresa_id: string
          analise_id: string
          passo: string
          de: string | null
          para: string
          motivo: string | null
          ensaio_id: string | null
          valor_anterior: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          analise_id: string
          passo: string
          de?: string | null
          para: string
          motivo?: string | null
          ensaio_id?: string | null
          valor_anterior?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          analise_id?: string
          passo?: string
          de?: string | null
          para?: string
          motivo?: string | null
          ensaio_id?: string | null
          valor_anterior?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      analises: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          solicitacao_id: string
          lote_id: string
          amostragem_id: string
          tipo_analise: string
          analista_id: string
          data_inicio: string
          situacao: string
          tem_fora_limite: boolean
          concluida_em: string | null
          concluida_por: string | null
          assinatura_id: number | null
          programada_em: string
          programada_por: string
          versao: number
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          pedido_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          solicitacao_id: string
          lote_id: string
          amostragem_id: string
          tipo_analise: string
          analista_id: string
          data_inicio: string
          situacao?: string
          tem_fora_limite?: boolean
          concluida_em?: string | null
          concluida_por?: string | null
          assinatura_id?: number | null
          programada_em?: string
          programada_por?: string
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          pedido_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          solicitacao_id?: string
          lote_id?: string
          amostragem_id?: string
          tipo_analise?: string
          analista_id?: string
          data_inicio?: string
          situacao?: string
          tem_fora_limite?: boolean
          concluida_em?: string | null
          concluida_por?: string | null
          assinatura_id?: number | null
          programada_em?: string
          programada_por?: string
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          pedido_id?: string | null
        }
        Relationships: []
      }
      assinaturas: {
        Row: {
          id: number
          empresa_id: string
          usuario_id: string
          significado: string
          tabela: string
          registro_id: string
          motivo: string
          segundo_fator: boolean
          origem_ip: string | null
          assinado_em: string
        }
        Insert: {
          empresa_id: string
          usuario_id: string
          significado: string
          tabela: string
          registro_id: string
          motivo: string
          segundo_fator?: boolean
          origem_ip?: string | null
          assinado_em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          usuario_id?: string
          significado?: string
          tabela?: string
          registro_id?: string
          motivo?: string
          segundo_fator?: boolean
          origem_ip?: string | null
          assinado_em?: string
        }
        Relationships: []
      }
      auditoria: {
        Row: {
          id: number
          empresa_id: string | null
          tabela: string
          registro_id: string
          acao: string
          usuario_id: string | null
          em: string
          antes: Json | null
          depois: Json | null
          motivo: string | null
        }
        Insert: {
          empresa_id?: string | null
          tabela: string
          registro_id: string
          acao: string
          usuario_id?: string | null
          em?: string
          antes?: Json | null
          depois?: Json | null
          motivo?: string | null
        }
        Update: {
          id?: number
          empresa_id?: string | null
          tabela?: string
          registro_id?: string
          acao?: string
          usuario_id?: string | null
          em?: string
          antes?: Json | null
          depois?: Json | null
          motivo?: string | null
        }
        Relationships: []
      }
      avaliacoes_fornecedor: {
        Row: {
          id: string
          empresa_id: string
          fornecedor: string
          situacao: string
          concluida_em: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          fornecedor: string
          situacao?: string
          concluida_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          fornecedor?: string
          situacao?: string
          concluida_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      avaliacoes_fornecedor_itens: {
        Row: {
          id: string
          empresa_id: string
          avaliacao_id: string
          pergunta: string
          resposta_fornecedor: string | null
          evidencia: string | null
          avaliacao: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          avaliacao_id: string
          pergunta: string
          resposta_fornecedor?: string | null
          evidencia?: string | null
          avaliacao?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          avaliacao_id?: string
          pergunta?: string
          resposta_fornecedor?: string | null
          evidencia?: string | null
          avaliacao?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      avaliacoes_funcao: {
        Row: {
          id: string
          empresa_id: string
          modulo: string
          tela: string
          tarefa: string
          resultado: string
          mensagens_nota: number
          faltou: string | null
          nota_geral: number
          tipo: string | null
          gravidade: string | null
          acao_aberta: string | null
          criado_em: string
          criado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          modulo: string
          tela: string
          tarefa: string
          resultado: string
          mensagens_nota: number
          faltou?: string | null
          nota_geral: number
          tipo?: string | null
          gravidade?: string | null
          acao_aberta?: string | null
          criado_em?: string
          criado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          modulo?: string
          tela?: string
          tarefa?: string
          resultado?: string
          mensagens_nota?: number
          faltou?: string | null
          nota_geral?: number
          tipo?: string | null
          gravidade?: string | null
          acao_aberta?: string | null
          criado_em?: string
          criado_por?: string | null
        }
        Relationships: []
      }
      avaliacoes_periodicas: {
        Row: {
          id: string
          empresa_id: string
          periodo: string
          adequado: string
          incidentes_no_periodo: number
          incidentes_resolvidos: number
          mudanca_nao_acompanhada: string | null
          satisfacao: number
          recomendacao: number
          revalidar: boolean
          revalidar_quais: string | null
          criado_em: string
          criado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          periodo: string
          adequado: string
          incidentes_no_periodo: number
          incidentes_resolvidos: number
          mudanca_nao_acompanhada?: string | null
          satisfacao: number
          recomendacao: number
          revalidar: boolean
          revalidar_quais?: string | null
          criado_em?: string
          criado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          periodo?: string
          adequado?: string
          incidentes_no_periodo?: number
          incidentes_resolvidos?: number
          mudanca_nao_acompanhada?: string | null
          satisfacao?: number
          recomendacao?: number
          revalidar?: boolean
          revalidar_quais?: string | null
          criado_em?: string
          criado_por?: string | null
        }
        Relationships: []
      }
      avisos_admin: {
        Row: {
          id: string
          empresa_id: string
          tipo: string
          usuario_id: string | null
          mensagem: string
          criado_em: string
          lido_em: string | null
          lido_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          tipo: string
          usuario_id?: string | null
          mensagem: string
          criado_em?: string
          lido_em?: string | null
          lido_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          tipo?: string
          usuario_id?: string | null
          mensagem?: string
          criado_em?: string
          lido_em?: string | null
          lido_por?: string | null
        }
        Relationships: []
      }
      bem_ambientes: {
        Row: {
          id: string
          empresa_id: string
          bem_id: string
          ambiente_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          bem_id: string
          ambiente_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          bem_id?: string
          ambiente_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      bens: {
        Row: {
          id: string
          empresa_id: string
          tipo: string
          codigo: string
          descricao: string
          patrimonio: string | null
          modelo: string | null
          numero_serie: string | null
          categoria_id: string | null
          fabricante_id: string | null
          fabricante_outro: string | null
          fornecedor_id: string | null
          local_id: string | null
          mobilidade: string | null
          capacidade_producao: string | null
          data_fabricacao: string | null
          data_inicio_operacao: string | null
          data_fim_operacao: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          tipo: string
          codigo: string
          descricao: string
          patrimonio?: string | null
          modelo?: string | null
          numero_serie?: string | null
          categoria_id?: string | null
          fabricante_id?: string | null
          fabricante_outro?: string | null
          fornecedor_id?: string | null
          local_id?: string | null
          mobilidade?: string | null
          capacidade_producao?: string | null
          data_fabricacao?: string | null
          data_inicio_operacao?: string | null
          data_fim_operacao?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          tipo?: string
          codigo?: string
          descricao?: string
          patrimonio?: string | null
          modelo?: string | null
          numero_serie?: string | null
          categoria_id?: string | null
          fabricante_id?: string | null
          fabricante_outro?: string | null
          fornecedor_id?: string | null
          local_id?: string | null
          mobilidade?: string | null
          capacidade_producao?: string | null
          data_fabricacao?: string | null
          data_inicio_operacao?: string | null
          data_fim_operacao?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      categorias_bem: {
        Row: {
          id: string
          empresa_id: string
          nome: string
          tipo_bem: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          e_balanca: boolean
        }
        Insert: {
          id?: string
          empresa_id: string
          nome: string
          tipo_bem: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          e_balanca?: boolean
        }
        Update: {
          id?: string
          empresa_id?: string
          nome?: string
          tipo_bem?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          e_balanca?: boolean
        }
        Relationships: []
      }
      categorias_bem_manutencao: {
        Row: {
          id: string
          empresa_id: string
          categoria_id: string
          tipo_manutencao_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          categoria_id: string
          tipo_manutencao_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          categoria_id?: string
          tipo_manutencao_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      centros_custo: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          descricao: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          descricao: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          descricao?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      checklist_modelo_perguntas: {
        Row: {
          id: string
          empresa_id: string
          modelo_id: string
          ordem: number
          texto: string
          obrigatoria: boolean
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          modelo_id: string
          ordem: number
          texto: string
          obrigatoria?: boolean
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          modelo_id?: string
          ordem?: number
          texto?: string
          obrigatoria?: boolean
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      checklist_modelos: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      classificacoes_material: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          pai_id: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          pai_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          pai_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      condicoes_armazenagem: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          temperatura_min: number | null
          temperatura_max: number | null
          umidade_max: number | null
          proteger_luz: boolean
          observacoes: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          temperatura_min?: number | null
          temperatura_max?: number | null
          umidade_max?: number | null
          proteger_luz?: boolean
          observacoes?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          temperatura_min?: number | null
          temperatura_max?: number | null
          umidade_max?: number | null
          proteger_luz?: boolean
          observacoes?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      conversoes_unidade: {
        Row: {
          id: string
          empresa_id: string
          unidade_origem_id: string
          unidade_destino_id: string
          material_id: string | null
          fator: number
          observacoes: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          unidade_origem_id: string
          unidade_destino_id: string
          material_id?: string | null
          fator: number
          observacoes?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          unidade_origem_id?: string
          unidade_destino_id?: string
          material_id?: string | null
          fator?: number
          observacoes?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      convites: {
        Row: {
          id: string
          empresa_id: string
          email: string
          nome: string
          perfil_id: string
          token_hash: string
          expira_em: string
          usado_em: string | null
          usado_por: string | null
          cancelado_em: string | null
          convidado_por: string | null
          criado_em: string
          profissional_id: string | null
          perfis_ids: string[]
          valida_de: string | null
          valida_ate: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          email: string
          nome: string
          perfil_id: string
          token_hash: string
          expira_em: string
          usado_em?: string | null
          usado_por?: string | null
          cancelado_em?: string | null
          convidado_por?: string | null
          criado_em?: string
          profissional_id?: string | null
          perfis_ids?: string[]
          valida_de?: string | null
          valida_ate?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          email?: string
          nome?: string
          perfil_id?: string
          token_hash?: string
          expira_em?: string
          usado_em?: string | null
          usado_por?: string | null
          cancelado_em?: string | null
          convidado_por?: string | null
          criado_em?: string
          profissional_id?: string | null
          perfis_ids?: string[]
          valida_de?: string | null
          valida_ate?: string | null
        }
        Relationships: []
      }
      devolucao_itens: {
        Row: {
          id: string
          empresa_id: string
          devolucao_id: string
          lote_id: string
          endereco_id: string | null
          quantidade: number
        }
        Insert: {
          id?: string
          empresa_id: string
          devolucao_id: string
          lote_id: string
          endereco_id?: string | null
          quantidade: number
        }
        Update: {
          id?: string
          empresa_id?: string
          devolucao_id?: string
          lote_id?: string
          endereco_id?: string | null
          quantidade?: number
        }
        Relationships: []
      }
      devolucoes: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          tipo: string
          justificativa: string
          solicitacao_id: string | null
          fornecedor_id: string | null
          nota_devolucao: string | null
          situacao: string
          versao: number
          registrado_por: string
          registrado_em: string
          aprovado_por: string | null
          aprovado_em: string | null
          motivo_decisao: string | null
          concluido_por: string | null
          concluido_em: string | null
          assinatura_id: number | null
          movimento_id: string | null
          entrada_id: string | null
          atualizado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          tipo: string
          justificativa: string
          solicitacao_id?: string | null
          fornecedor_id?: string | null
          nota_devolucao?: string | null
          situacao?: string
          versao?: number
          registrado_por?: string
          registrado_em?: string
          aprovado_por?: string | null
          aprovado_em?: string | null
          motivo_decisao?: string | null
          concluido_por?: string | null
          concluido_em?: string | null
          assinatura_id?: number | null
          movimento_id?: string | null
          entrada_id?: string | null
          atualizado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          tipo?: string
          justificativa?: string
          solicitacao_id?: string | null
          fornecedor_id?: string | null
          nota_devolucao?: string | null
          situacao?: string
          versao?: number
          registrado_por?: string
          registrado_em?: string
          aprovado_por?: string | null
          aprovado_em?: string | null
          motivo_decisao?: string | null
          concluido_por?: string | null
          concluido_em?: string | null
          assinatura_id?: number | null
          movimento_id?: string | null
          entrada_id?: string | null
          atualizado_em?: string | null
        }
        Relationships: []
      }
      empresas: {
        Row: {
          id: string
          codigo: string
          nome: string
          ativo: boolean
          criado_em: string
          situacao_acesso: string
          teste_ate: string | null
          cnpj: string | null
          razao_social: string | null
          nome_fantasia: string | null
          telefone: string | null
          email_contato: string | null
          cep: string | null
          logradouro: string | null
          numero: string | null
          complemento: string | null
          cidade: string | null
          uf: string | null
          afe: string | null
          responsavel_tecnico_nome: string | null
          responsavel_tecnico_crf: string | null
          responsavel_cargo: string | null
          responsavel_telefone: string | null
          usa_estoque: boolean
          cnpj_raiz: string | null
          cnpj_verificado: boolean
          tipo_estabelecimento: string | null
        }
        Insert: {
          id?: string
          codigo: string
          nome: string
          ativo?: boolean
          criado_em?: string
          situacao_acesso?: string
          teste_ate?: string | null
          cnpj?: string | null
          razao_social?: string | null
          nome_fantasia?: string | null
          telefone?: string | null
          email_contato?: string | null
          cep?: string | null
          logradouro?: string | null
          numero?: string | null
          complemento?: string | null
          cidade?: string | null
          uf?: string | null
          afe?: string | null
          responsavel_tecnico_nome?: string | null
          responsavel_tecnico_crf?: string | null
          responsavel_cargo?: string | null
          responsavel_telefone?: string | null
          usa_estoque?: boolean
          cnpj_raiz?: string | null
          cnpj_verificado?: boolean
          tipo_estabelecimento?: string | null
        }
        Update: {
          id?: string
          codigo?: string
          nome?: string
          ativo?: boolean
          criado_em?: string
          situacao_acesso?: string
          teste_ate?: string | null
          cnpj?: string | null
          razao_social?: string | null
          nome_fantasia?: string | null
          telefone?: string | null
          email_contato?: string | null
          cep?: string | null
          logradouro?: string | null
          numero?: string | null
          complemento?: string | null
          cidade?: string | null
          uf?: string | null
          afe?: string | null
          responsavel_tecnico_nome?: string | null
          responsavel_tecnico_crf?: string | null
          responsavel_cargo?: string | null
          responsavel_telefone?: string | null
          usa_estoque?: boolean
          cnpj_raiz?: string | null
          cnpj_verificado?: boolean
          tipo_estabelecimento?: string | null
        }
        Relationships: []
      }
      enderecos_almoxarifado: {
        Row: {
          id: string
          empresa_id: string
          almoxarifado_id: string
          codigo: string
          descricao: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          situacao: string
          ativo: boolean | null
          nivel: string
          pai_id: string | null
          sigla: string | null
          quarentena: boolean
          refrigerado: boolean
          controlado: boolean
          umidade_controlada: boolean
          refugo: boolean
          condicao_armazenagem_id: string | null
          codigo_completo: string
          marcacoes: string | null
          cliente_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          almoxarifado_id: string
          codigo: string
          descricao?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          nivel?: string
          pai_id?: string | null
          sigla?: string | null
          quarentena?: boolean
          refrigerado?: boolean
          controlado?: boolean
          umidade_controlada?: boolean
          refugo?: boolean
          condicao_armazenagem_id?: string | null
          codigo_completo: string
          marcacoes?: string | null
          cliente_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          almoxarifado_id?: string
          codigo?: string
          descricao?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          nivel?: string
          pai_id?: string | null
          sigla?: string | null
          quarentena?: boolean
          refrigerado?: boolean
          controlado?: boolean
          umidade_controlada?: boolean
          refugo?: boolean
          condicao_armazenagem_id?: string | null
          codigo_completo?: string
          marcacoes?: string | null
          cliente_id?: string | null
        }
        Relationships: []
      }
      entrada_enderecamentos: {
        Row: {
          id: number
          empresa_id: string
          item_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          item_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          item_id?: string
          lote_id?: string
          endereco_id?: string
          quantidade?: number
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      entrada_historico: {
        Row: {
          id: number
          empresa_id: string
          entrada_id: string
          de: string | null
          para: string
          motivo: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          entrada_id: string
          de?: string | null
          para: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          entrada_id?: string
          de?: string | null
          para?: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      entrada_itens: {
        Row: {
          id: string
          empresa_id: string
          entrada_id: string
          ordem: number
          material_id: string
          fabricante_id: string | null
          lote_fabricante: string
          validade: string | null
          quantidade: number
          lote_origem_id: string | null
          lote_id: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          entrada_id: string
          ordem: number
          material_id: string
          fabricante_id?: string | null
          lote_fabricante: string
          validade?: string | null
          quantidade: number
          lote_origem_id?: string | null
          lote_id?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          entrada_id?: string
          ordem?: number
          material_id?: string
          fabricante_id?: string | null
          lote_fabricante?: string
          validade?: string | null
          quantidade?: number
          lote_origem_id?: string | null
          lote_id?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      entrada_sequencias: {
        Row: {
          empresa_id: string
          ano: number
          ultimo: number
        }
        Insert: {
          empresa_id: string
          ano: number
          ultimo?: number
        }
        Update: {
          empresa_id?: string
          ano?: number
          ultimo?: number
        }
        Relationships: []
      }
      entradas: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          tipo: string
          motivo_id: string
          ordem_producao: string | null
          justificativa: string
          situacao: string
          versao: number
          registrado_por: string
          registrado_em: string
          autorizado_por: string | null
          autorizado_em: string | null
          enderecado_em: string | null
          motivo_recusa: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          tipo: string
          motivo_id: string
          ordem_producao?: string | null
          justificativa: string
          situacao?: string
          versao?: number
          registrado_por?: string
          registrado_em?: string
          autorizado_por?: string | null
          autorizado_em?: string | null
          enderecado_em?: string | null
          motivo_recusa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          tipo?: string
          motivo_id?: string
          ordem_producao?: string | null
          justificativa?: string
          situacao?: string
          versao?: number
          registrado_por?: string
          registrado_em?: string
          autorizado_por?: string | null
          autorizado_em?: string | null
          enderecado_em?: string | null
          motivo_recusa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      estabilidade_historico: {
        Row: {
          id: number
          empresa_id: string
          protocolo_id: string | null
          estudo_id: string | null
          passo: string
          de: string | null
          para: string | null
          motivo: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          protocolo_id?: string | null
          estudo_id?: string | null
          passo: string
          de?: string | null
          para?: string | null
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          protocolo_id?: string | null
          estudo_id?: string | null
          passo?: string
          de?: string | null
          para?: string | null
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      estrutura_organizacional: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          tipo: string
          pai_id: string | null
          responsavel_id: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          tipo: string
          pai_id?: string | null
          responsavel_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          tipo?: string
          pai_id?: string | null
          responsavel_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      estudo_resultados: {
        Row: {
          id: string
          empresa_id: string
          tempo_id: string
          ordem: number
          ensaio: string
          metodo: string | null
          tipo_resultado: string
          minimo: number | null
          maximo: number | null
          unidade_id: string | null
          resultado_num: number | null
          resultado_conforme: boolean | null
          classificacao: string | null
          digitado_por: string | null
          digitado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          tempo_id: string
          ordem: number
          ensaio: string
          metodo?: string | null
          tipo_resultado: string
          minimo?: number | null
          maximo?: number | null
          unidade_id?: string | null
          resultado_num?: number | null
          resultado_conforme?: boolean | null
          classificacao?: string | null
          digitado_por?: string | null
          digitado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          tempo_id?: string
          ordem?: number
          ensaio?: string
          metodo?: string | null
          tipo_resultado?: string
          minimo?: number | null
          maximo?: number | null
          unidade_id?: string | null
          resultado_num?: number | null
          resultado_conforme?: boolean | null
          classificacao?: string | null
          digitado_por?: string | null
          digitado_em?: string | null
        }
        Relationships: []
      }
      estudo_tempos: {
        Row: {
          id: string
          empresa_id: string
          estudo_id: string
          ordem: number
          dias: number
          data_prevista: string
          situacao: string
          justificativa_atraso: string | null
          gerado_em: string | null
          gerado_por: string | null
          concluido_em: string | null
          concluido_por: string | null
          assinatura_id: number | null
        }
        Insert: {
          id?: string
          empresa_id: string
          estudo_id: string
          ordem: number
          dias: number
          data_prevista: string
          situacao?: string
          justificativa_atraso?: string | null
          gerado_em?: string | null
          gerado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          assinatura_id?: number | null
        }
        Update: {
          id?: string
          empresa_id?: string
          estudo_id?: string
          ordem?: number
          dias?: number
          data_prevista?: string
          situacao?: string
          justificativa_atraso?: string | null
          gerado_em?: string | null
          gerado_por?: string | null
          concluido_em?: string | null
          concluido_por?: string | null
          assinatura_id?: number | null
        }
        Relationships: []
      }
      estudos_estabilidade: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          protocolo_id: string
          lote_id: string
          material_id: string
          camara_id: string | null
          quantidade_reservada: number
          data_inicio: string
          situacao: string
          resultado_final: string | null
          temperatura: number | null
          conclusao: string | null
          encerrado_em: string | null
          encerrado_por: string | null
          assinatura_id: number | null
          versao: number
          aberto_por: string
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          protocolo_id: string
          lote_id: string
          material_id: string
          camara_id?: string | null
          quantidade_reservada: number
          data_inicio: string
          situacao?: string
          resultado_final?: string | null
          temperatura?: number | null
          conclusao?: string | null
          encerrado_em?: string | null
          encerrado_por?: string | null
          assinatura_id?: number | null
          versao?: number
          aberto_por?: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          protocolo_id?: string
          lote_id?: string
          material_id?: string
          camara_id?: string | null
          quantidade_reservada?: number
          data_inicio?: string
          situacao?: string
          resultado_final?: string | null
          temperatura?: number | null
          conclusao?: string | null
          encerrado_em?: string | null
          encerrado_por?: string | null
          assinatura_id?: number | null
          versao?: number
          aberto_por?: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      etiqueta_emissoes: {
        Row: {
          id: number
          empresa_id: string
          lote_id: string
          via: number
          situacao: string
          motivo: string | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          lote_id: string
          via: number
          situacao: string
          motivo?: string | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          lote_id?: string
          via?: number
          situacao?: string
          motivo?: string | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      funcoes: {
        Row: {
          chave: string
          modulo: string
          nome: string
          ativo: boolean
        }
        Insert: {
          chave: string
          modulo: string
          nome: string
          ativo?: boolean
        }
        Update: {
          chave?: string
          modulo?: string
          nome?: string
          ativo?: boolean
        }
        Relationships: []
      }
      funcoes_profissionais: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          descricao: string
          pode_assinar: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          descricao: string
          pode_assinar?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          descricao?: string
          pode_assinar?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      grupos_usuarios: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      inspecao_respostas: {
        Row: {
          id: number
          empresa_id: string
          inspecao_id: string
          ordem: number
          pergunta: string
          obrigatoria: boolean
          resposta: string
          observacao: string | null
        }
        Insert: {
          empresa_id: string
          inspecao_id: string
          ordem: number
          pergunta: string
          obrigatoria: boolean
          resposta: string
          observacao?: string | null
        }
        Update: {
          id?: number
          empresa_id?: string
          inspecao_id?: string
          ordem?: number
          pergunta?: string
          obrigatoria?: boolean
          resposta?: string
          observacao?: string | null
        }
        Relationships: []
      }
      inspecoes_veiculo: {
        Row: {
          id: string
          empresa_id: string
          modelo_id: string
          placa: string
          condutor: string
          documento_condutor: string | null
          transportadora_id: string | null
          parecer: string
          observacao: string | null
          inspecionado_por: string
          inspecionado_em: string
          recebimento_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          modelo_id: string
          placa: string
          condutor: string
          documento_condutor?: string | null
          transportadora_id?: string | null
          parecer: string
          observacao?: string | null
          inspecionado_por?: string
          inspecionado_em?: string
          recebimento_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          modelo_id?: string
          placa?: string
          condutor?: string
          documento_condutor?: string | null
          transportadora_id?: string | null
          parecer?: string
          observacao?: string | null
          inspecionado_por?: string
          inspecionado_em?: string
          recebimento_id?: string | null
        }
        Relationships: []
      }
      inventario_contagens: {
        Row: {
          id: number
          empresa_id: string
          item_id: string
          rodada: number
          numero: number
          quantidade: number
          contado_por: string
          contado_em: string
        }
        Insert: {
          empresa_id: string
          item_id: string
          rodada: number
          numero: number
          quantidade: number
          contado_por?: string
          contado_em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          item_id?: string
          rodada?: number
          numero?: number
          quantidade?: number
          contado_por?: string
          contado_em?: string
        }
        Relationships: []
      }
      inventario_itens: {
        Row: {
          id: string
          empresa_id: string
          inventario_id: string
          lote_id: string
          endereco_id: string
          saldo_sistema: number
          situacao: string
          rodada: number
          contagens_na_rodada: number
          quantidade_final: number | null
          justificativa: string | null
          justificado_por: string | null
          justificado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          inventario_id: string
          lote_id: string
          endereco_id: string
          saldo_sistema: number
          situacao?: string
          rodada?: number
          contagens_na_rodada?: number
          quantidade_final?: number | null
          justificativa?: string | null
          justificado_por?: string | null
          justificado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          inventario_id?: string
          lote_id?: string
          endereco_id?: string
          saldo_sistema?: number
          situacao?: string
          rodada?: number
          contagens_na_rodada?: number
          quantidade_final?: number | null
          justificativa?: string | null
          justificado_por?: string | null
          justificado_em?: string | null
        }
        Relationships: []
      }
      inventarios: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          almoxarifado_id: string
          motivo: string
          data: string
          situacao: string
          versao: number
          aberto_por: string
          aberto_em: string
          aprovado_qualidade_por: string | null
          aprovado_qualidade_em: string | null
          assinatura_qualidade_id: number | null
          processado_por: string | null
          processado_em: string | null
          assinatura_id: number | null
          movimento_id: string | null
          motivo_decisao: string | null
          atualizado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          almoxarifado_id: string
          motivo: string
          data?: string
          situacao?: string
          versao?: number
          aberto_por?: string
          aberto_em?: string
          aprovado_qualidade_por?: string | null
          aprovado_qualidade_em?: string | null
          assinatura_qualidade_id?: number | null
          processado_por?: string | null
          processado_em?: string | null
          assinatura_id?: number | null
          movimento_id?: string | null
          motivo_decisao?: string | null
          atualizado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          almoxarifado_id?: string
          motivo?: string
          data?: string
          situacao?: string
          versao?: number
          aberto_por?: string
          aberto_em?: string
          aprovado_qualidade_por?: string | null
          aprovado_qualidade_em?: string | null
          assinatura_qualidade_id?: number | null
          processado_por?: string | null
          processado_em?: string | null
          assinatura_id?: number | null
          movimento_id?: string | null
          motivo_decisao?: string | null
          atualizado_em?: string | null
        }
        Relationships: []
      }
      kb_documento_versoes: {
        Row: {
          id: string
          empresa_id: string
          documento_id: string
          numero: number
          arquivo_caminho: string
          nome_original: string
          tipo_arquivo: string
          tamanho_bytes: number
          checksum: string
          criado_em: string
          criado_por: string | null
          fonte_ref: string | null
        }
        Insert: {
          id: string
          empresa_id: string
          documento_id: string
          numero: number
          arquivo_caminho: string
          nome_original: string
          tipo_arquivo: string
          tamanho_bytes: number
          checksum: string
          criado_em?: string
          criado_por?: string | null
          fonte_ref?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          documento_id?: string
          numero?: number
          arquivo_caminho?: string
          nome_original?: string
          tipo_arquivo?: string
          tamanho_bytes?: number
          checksum?: string
          criado_em?: string
          criado_por?: string | null
          fonte_ref?: string | null
        }
        Relationships: []
      }
      kb_documentos: {
        Row: {
          id: string
          empresa_id: string
          titulo: string
          legenda: string | null
          tipo: string
          origem: string
          confidencialidade: string
          data_fonte: string | null
          identificacao_oficial: string | null
          consultado_em: string | null
          situacao_lida: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          fonte_id: string | null
          fonte_caminho: string | null
          sumiu_da_fonte_em: string | null
        }
        Insert: {
          id: string
          empresa_id: string
          titulo: string
          legenda?: string | null
          tipo: string
          origem: string
          confidencialidade: string
          data_fonte?: string | null
          identificacao_oficial?: string | null
          consultado_em?: string | null
          situacao_lida?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          fonte_id?: string | null
          fonte_caminho?: string | null
          sumiu_da_fonte_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          titulo?: string
          legenda?: string | null
          tipo?: string
          origem?: string
          confidencialidade?: string
          data_fonte?: string | null
          identificacao_oficial?: string | null
          consultado_em?: string | null
          situacao_lida?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          fonte_id?: string | null
          fonte_caminho?: string | null
          sumiu_da_fonte_em?: string | null
        }
        Relationships: []
      }
      kb_fontes: {
        Row: {
          id: string
          empresa_id: string
          nome: string
          origem: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          nome: string
          origem: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          nome?: string
          origem?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      kb_ia_interacoes: {
        Row: {
          id: string
          empresa_id: string
          usuario_id: string
          pergunta: string
          resposta: string | null
          estado: string
          modelo: string | null
          tokens_entrada: number | null
          tokens_saida: number | null
          fontes: Json
          validacao: string
          criado_em: string
        }
        Insert: {
          id?: string
          empresa_id: string
          usuario_id: string
          pergunta: string
          resposta?: string | null
          estado: string
          modelo?: string | null
          tokens_entrada?: number | null
          tokens_saida?: number | null
          fontes?: Json
          validacao?: string
          criado_em?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          usuario_id?: string
          pergunta?: string
          resposta?: string | null
          estado?: string
          modelo?: string | null
          tokens_entrada?: number | null
          tokens_saida?: number | null
          fontes?: Json
          validacao?: string
          criado_em?: string
        }
        Relationships: []
      }
      kb_processamento: {
        Row: {
          versao_id: string
          empresa_id: string
          documento_id: string
          estado: string
          tentativas: number
          trechos: number
          erro: string | null
          atualizado_em: string
        }
        Insert: {
          versao_id: string
          empresa_id: string
          documento_id: string
          estado?: string
          tentativas?: number
          trechos?: number
          erro?: string | null
          atualizado_em?: string
        }
        Update: {
          versao_id?: string
          empresa_id?: string
          documento_id?: string
          estado?: string
          tentativas?: number
          trechos?: number
          erro?: string | null
          atualizado_em?: string
        }
        Relationships: []
      }
      kb_regras: {
        Row: {
          id: string
          empresa_id: string
          fonte_id: string
          codigo: string
          modulo: string | null
          menu: string
          tela: string
          tipo: string
          gatilho: string | null
          condicao: string | null
          regra: string
          efeito: string | null
          mensagem: string | null
          onde_aplicada: string | null
          valores_limites: string | null
          excecoes: string | null
          quem: string | null
          fonte_codigo: string[]
          situacao_regra: string | null
          teste: string[]
          defeito: string[]
          norma: string | null
          como_deve_ser: string | null
          ids_anteriores: string[]
          confidencialidade: string
          fonte_ref: string | null
          sumiu_da_fonte_em: string | null
          busca: unknown | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          fonte_id: string
          codigo: string
          modulo?: string | null
          menu: string
          tela: string
          tipo: string
          gatilho?: string | null
          condicao?: string | null
          regra: string
          efeito?: string | null
          mensagem?: string | null
          onde_aplicada?: string | null
          valores_limites?: string | null
          excecoes?: string | null
          quem?: string | null
          fonte_codigo?: string[]
          situacao_regra?: string | null
          teste?: string[]
          defeito?: string[]
          norma?: string | null
          como_deve_ser?: string | null
          ids_anteriores?: string[]
          confidencialidade: string
          fonte_ref?: string | null
          sumiu_da_fonte_em?: string | null
          busca?: unknown | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          fonte_id?: string
          codigo?: string
          modulo?: string | null
          menu?: string
          tela?: string
          tipo?: string
          gatilho?: string | null
          condicao?: string | null
          regra?: string
          efeito?: string | null
          mensagem?: string | null
          onde_aplicada?: string | null
          valores_limites?: string | null
          excecoes?: string | null
          quem?: string | null
          fonte_codigo?: string[]
          situacao_regra?: string | null
          teste?: string[]
          defeito?: string[]
          norma?: string | null
          como_deve_ser?: string | null
          ids_anteriores?: string[]
          confidencialidade?: string
          fonte_ref?: string | null
          sumiu_da_fonte_em?: string | null
          busca?: unknown | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      kb_trechos: {
        Row: {
          id: string
          empresa_id: string
          documento_id: string
          versao_id: string
          ordem: number
          secao: string | null
          pagina: number | null
          texto: string
          versao_atual: boolean
          busca: unknown | null
          criado_em: string
        }
        Insert: {
          id?: string
          empresa_id: string
          documento_id: string
          versao_id: string
          ordem: number
          secao?: string | null
          pagina?: number | null
          texto: string
          versao_atual?: boolean
          busca?: unknown | null
          criado_em?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          documento_id?: string
          versao_id?: string
          ordem?: number
          secao?: string | null
          pagina?: number | null
          texto?: string
          versao_atual?: boolean
          busca?: unknown | null
          criado_em?: string
        }
        Relationships: []
      }
      laudo_historico: {
        Row: {
          id: number
          empresa_id: string
          laudo_id: string
          passo: string
          motivo: string | null
          copias: number | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          laudo_id: string
          passo: string
          motivo?: string | null
          copias?: number | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          laudo_id?: string
          passo?: string
          motivo?: string | null
          copias?: number | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      laudos: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          analise_id: string
          lote_id: string
          solicitacao_id: string
          pedido_id: string | null
          tipo_analise: string
          decisao: string
          motivo: string | null
          validade_laudo: string | null
          situacao: string
          assinatura_id: number
          emitido_em: string
          emitido_por: string
          substituido_em: string | null
          versao: number
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          analise_id: string
          lote_id: string
          solicitacao_id: string
          pedido_id?: string | null
          tipo_analise: string
          decisao: string
          motivo?: string | null
          validade_laudo?: string | null
          situacao?: string
          assinatura_id: number
          emitido_em?: string
          emitido_por?: string
          substituido_em?: string | null
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          analise_id?: string
          lote_id?: string
          solicitacao_id?: string
          pedido_id?: string | null
          tipo_analise?: string
          decisao?: string
          motivo?: string | null
          validade_laudo?: string | null
          situacao?: string
          assinatura_id?: number
          emitido_em?: string
          emitido_por?: string
          substituido_em?: string | null
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      lista_valores: {
        Row: {
          id: string
          empresa_id: string
          lista: string
          codigo: string
          nome: string
          ordem: number
          ativo: boolean
          versao: number
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          lista: string
          codigo: string
          nome: string
          ordem?: number
          ativo?: boolean
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          lista?: string
          codigo?: string
          nome?: string
          ordem?: number
          ativo?: boolean
          versao?: number
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      listas: {
        Row: {
          chave: string
          nome: string
          modulo: string
          ordem: number
        }
        Insert: {
          chave: string
          nome: string
          modulo: string
          ordem: number
        }
        Update: {
          chave?: string
          nome?: string
          modulo?: string
          ordem?: number
        }
        Relationships: []
      }
      locais_fisicos: {
        Row: {
          id: string
          empresa_id: string
          nome: string
          unidade_id: string
          centro_custo_id: string | null
          responsavel_id: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          nome: string
          unidade_id: string
          centro_custo_id?: string | null
          responsavel_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          nome?: string
          unidade_id?: string
          centro_custo_id?: string | null
          responsavel_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      logradouros: {
        Row: {
          id: number
          cep: string
          tipo: string | null
          nome: string
          complemento: string | null
          uf: string
          municipio_id: number
          bairro: string | null
        }
        Insert: {
          cep: string
          tipo?: string | null
          nome: string
          complemento?: string | null
          uf: string
          municipio_id: number
          bairro?: string | null
        }
        Update: {
          id?: number
          cep?: string
          tipo?: string | null
          nome?: string
          complemento?: string | null
          uf?: string
          municipio_id?: number
          bairro?: string | null
        }
        Relationships: []
      }
      lote_historico: {
        Row: {
          id: number
          empresa_id: string
          lote_id: string
          de: string | null
          para: string
          motivo: string | null
          origem: string
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          lote_id: string
          de?: string | null
          para: string
          motivo?: string | null
          origem: string
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          lote_id?: string
          de?: string | null
          para?: string
          motivo?: string | null
          origem?: string
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      lote_sequencias: {
        Row: {
          empresa_id: string
          ano: number
          ultimo: number
        }
        Insert: {
          empresa_id: string
          ano: number
          ultimo?: number
        }
        Update: {
          empresa_id?: string
          ano?: number
          ultimo?: number
        }
        Relationships: []
      }
      lote_teores: {
        Row: {
          id: string
          empresa_id: string
          lote_id: string
          numero_laudo: string
          validade_laudo: string
          teor: number
          grau_pureza: number | null
          situacao: string
          motivo: string | null
          registrado_por: string | null
          registrado_em: string
          substituido_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          lote_id: string
          numero_laudo: string
          validade_laudo: string
          teor: number
          grau_pureza?: number | null
          situacao?: string
          motivo?: string | null
          registrado_por?: string | null
          registrado_em?: string
          substituido_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          lote_id?: string
          numero_laudo?: string
          validade_laudo?: string
          teor?: number
          grau_pureza?: number | null
          situacao?: string
          motivo?: string | null
          registrado_por?: string | null
          registrado_em?: string
          substituido_em?: string | null
        }
        Relationships: []
      }
      lotes: {
        Row: {
          id: string
          empresa_id: string
          material_id: string
          numero_interno: string
          lote_fabricante: string
          validade: string | null
          quantidade_inicial: number
          unidade_id: string
          situacao: string
          situacao_antes_retencao: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          proxima_reanalise: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          material_id: string
          numero_interno: string
          lote_fabricante: string
          validade?: string | null
          quantidade_inicial: number
          unidade_id: string
          situacao: string
          situacao_antes_retencao?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          proxima_reanalise?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          material_id?: string
          numero_interno?: string
          lote_fabricante?: string
          validade?: string | null
          quantidade_inicial?: number
          unidade_id?: string
          situacao?: string
          situacao_antes_retencao?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          proxima_reanalise?: string | null
        }
        Relationships: []
      }
      materiais: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          descricao: string
          tipo: string
          unidade_id: string
          controla_lote: boolean
          exige_analise: boolean
          prazo_reteste_dias: number | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          situacao: string
          ativo: boolean | null
          classificacao_id: string | null
          ncm: string | null
          controla_validade: boolean
          controla_destruicao: boolean
          exige_teor: boolean
          exige_umidade: boolean
          exige_amostra_retencao: boolean
          exige_amostra_referencia: boolean
          exige_estudo_estabilidade: boolean
          controle_anvisa: boolean
          controle_policia_federal: boolean
          controle_exercito: boolean
          substancia_controlada: boolean
          refrigerado: boolean
          estoque_minimo: number | null
          estoque_maximo: number | null
          almoxarifado_padrao_id: string | null
          exige_fornecedor_aprovado: boolean
          exige_fabricante: boolean
          condicao_armazenagem_id: string | null
          exige_pesagem: boolean
          diferenca_pesagem_pct: number | null
          gtin: string | null
          custo_inicial: number | null
          peso_kg: number | null
          altura_cm: number | null
          largura_cm: number | null
          profundidade_cm: number | null
          empilhamento_max: number | null
          dias_reposicao: number | null
          exige_pesagem_entrada: boolean
          grau_pureza_pct: number | null
          tipo_substancia_id: string | null
          comercializado: boolean
          origem_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          descricao: string
          tipo: string
          unidade_id: string
          controla_lote?: boolean
          exige_analise?: boolean
          prazo_reteste_dias?: number | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          classificacao_id?: string | null
          ncm?: string | null
          controla_validade?: boolean
          controla_destruicao?: boolean
          exige_teor?: boolean
          exige_umidade?: boolean
          exige_amostra_retencao?: boolean
          exige_amostra_referencia?: boolean
          exige_estudo_estabilidade?: boolean
          controle_anvisa?: boolean
          controle_policia_federal?: boolean
          controle_exercito?: boolean
          substancia_controlada?: boolean
          refrigerado?: boolean
          estoque_minimo?: number | null
          estoque_maximo?: number | null
          almoxarifado_padrao_id?: string | null
          exige_fornecedor_aprovado?: boolean
          exige_fabricante?: boolean
          condicao_armazenagem_id?: string | null
          exige_pesagem?: boolean
          diferenca_pesagem_pct?: number | null
          gtin?: string | null
          custo_inicial?: number | null
          peso_kg?: number | null
          altura_cm?: number | null
          largura_cm?: number | null
          profundidade_cm?: number | null
          empilhamento_max?: number | null
          dias_reposicao?: number | null
          exige_pesagem_entrada?: boolean
          grau_pureza_pct?: number | null
          tipo_substancia_id?: string | null
          comercializado?: boolean
          origem_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          descricao?: string
          tipo?: string
          unidade_id?: string
          controla_lote?: boolean
          exige_analise?: boolean
          prazo_reteste_dias?: number | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          classificacao_id?: string | null
          ncm?: string | null
          controla_validade?: boolean
          controla_destruicao?: boolean
          exige_teor?: boolean
          exige_umidade?: boolean
          exige_amostra_retencao?: boolean
          exige_amostra_referencia?: boolean
          exige_estudo_estabilidade?: boolean
          controle_anvisa?: boolean
          controle_policia_federal?: boolean
          controle_exercito?: boolean
          substancia_controlada?: boolean
          refrigerado?: boolean
          estoque_minimo?: number | null
          estoque_maximo?: number | null
          almoxarifado_padrao_id?: string | null
          exige_fornecedor_aprovado?: boolean
          exige_fabricante?: boolean
          condicao_armazenagem_id?: string | null
          exige_pesagem?: boolean
          diferenca_pesagem_pct?: number | null
          gtin?: string | null
          custo_inicial?: number | null
          peso_kg?: number | null
          altura_cm?: number | null
          largura_cm?: number | null
          profundidade_cm?: number | null
          empilhamento_max?: number | null
          dias_reposicao?: number | null
          exige_pesagem_entrada?: boolean
          grau_pureza_pct?: number | null
          tipo_substancia_id?: string | null
          comercializado?: boolean
          origem_id?: string | null
        }
        Relationships: []
      }
      materiais_embalagem: {
        Row: {
          id: string
          empresa_id: string
          material_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          acondicionamento_id: string | null
          apresentacao_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          material_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          acondicionamento_id?: string | null
          apresentacao_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          material_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          acondicionamento_id?: string | null
          apresentacao_id?: string | null
        }
        Relationships: []
      }
      materiais_fornecedores: {
        Row: {
          id: string
          empresa_id: string
          material_id: string
          pessoa_juridica_id: string
          papel: string
          codigo_no_fornecedor: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          material_id: string
          pessoa_juridica_id: string
          papel: string
          codigo_no_fornecedor?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          material_id?: string
          pessoa_juridica_id?: string
          papel?: string
          codigo_no_fornecedor?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      materiais_insumo: {
        Row: {
          id: string
          empresa_id: string
          material_id: string
          dcb: string | null
          importado: boolean
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          material_id: string
          dcb?: string | null
          importado?: boolean
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          material_id?: string
          dcb?: string | null
          importado?: boolean
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      materiais_medicamento: {
        Row: {
          id: string
          empresa_id: string
          material_id: string
          notificacao_simplificada: boolean
          registro_anvisa: string | null
          registro_validade: string | null
          composicao: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          data_registro: string | null
          validade_produto_valor: number | null
          validade_produto_unidade: string | null
          uso_adulto: boolean
          uso_pediatrico: boolean
          idade_minima_anos: number | null
          idade_minima_meses: number | null
          classe_terapeutica_id: string | null
          forma_farmaceutica_id: string | null
          via_administracao_id: string | null
          restricao_venda_id: string | null
          acondicionamento_id: string | null
          apresentacao_id: string | null
          destinacoes: string[]
          cuidados_conservacao: string[]
          ium_cuidados: string | null
          ium_conteudo: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          material_id: string
          notificacao_simplificada?: boolean
          registro_anvisa?: string | null
          registro_validade?: string | null
          composicao?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          data_registro?: string | null
          validade_produto_valor?: number | null
          validade_produto_unidade?: string | null
          uso_adulto?: boolean
          uso_pediatrico?: boolean
          idade_minima_anos?: number | null
          idade_minima_meses?: number | null
          classe_terapeutica_id?: string | null
          forma_farmaceutica_id?: string | null
          via_administracao_id?: string | null
          restricao_venda_id?: string | null
          acondicionamento_id?: string | null
          apresentacao_id?: string | null
          destinacoes?: string[]
          cuidados_conservacao?: string[]
          ium_cuidados?: string | null
          ium_conteudo?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          material_id?: string
          notificacao_simplificada?: boolean
          registro_anvisa?: string | null
          registro_validade?: string | null
          composicao?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          data_registro?: string | null
          validade_produto_valor?: number | null
          validade_produto_unidade?: string | null
          uso_adulto?: boolean
          uso_pediatrico?: boolean
          idade_minima_anos?: number | null
          idade_minima_meses?: number | null
          classe_terapeutica_id?: string | null
          forma_farmaceutica_id?: string | null
          via_administracao_id?: string | null
          restricao_venda_id?: string | null
          acondicionamento_id?: string | null
          apresentacao_id?: string | null
          destinacoes?: string[]
          cuidados_conservacao?: string[]
          ium_cuidados?: string | null
          ium_conteudo?: string | null
        }
        Relationships: []
      }
      material_almoxarifados: {
        Row: {
          id: string
          empresa_id: string
          material_id: string
          almoxarifado_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          material_id: string
          almoxarifado_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          material_id?: string
          almoxarifado_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      material_codigos_externos: {
        Row: {
          id: string
          empresa_id: string
          material_id: string
          sistema: string
          codigo: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          material_id: string
          sistema: string
          codigo: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          material_id?: string
          sistema?: string
          codigo?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      material_composicao_historico: {
        Row: {
          id: number
          empresa_id: string
          composicao_id: string
          de: string | null
          para: string
          motivo: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          composicao_id: string
          de?: string | null
          para: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          composicao_id?: string
          de?: string | null
          para?: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      material_composicao_itens: {
        Row: {
          id: string
          empresa_id: string
          composicao_id: string
          ordem: number
          item_material_id: string
          quantidade: number
          perda_pct: number
          observacao: string | null
          concentracao_valor: number | null
          concentracao_unidade_id: string | null
          percentual: number | null
          parte: string
          perde_no_processo: boolean
          excesso_pct: number
          justificativa_excesso: string | null
          corrige_por_teor: boolean
        }
        Insert: {
          id?: string
          empresa_id: string
          composicao_id: string
          ordem: number
          item_material_id: string
          quantidade: number
          perda_pct?: number
          observacao?: string | null
          concentracao_valor?: number | null
          concentracao_unidade_id?: string | null
          percentual?: number | null
          parte?: string
          perde_no_processo?: boolean
          excesso_pct?: number
          justificativa_excesso?: string | null
          corrige_por_teor?: boolean
        }
        Update: {
          id?: string
          empresa_id?: string
          composicao_id?: string
          ordem?: number
          item_material_id?: string
          quantidade?: number
          perda_pct?: number
          observacao?: string | null
          concentracao_valor?: number | null
          concentracao_unidade_id?: string | null
          percentual?: number | null
          parte?: string
          perde_no_processo?: boolean
          excesso_pct?: number
          justificativa_excesso?: string | null
          corrige_por_teor?: boolean
        }
        Relationships: []
      }
      material_composicoes: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          versao_composicao: number
          material_id: string
          quantidade_base: number
          rendimento_min_pct: number
          rendimento_max_pct: number
          situacao: string
          versao_origem: number | null
          motivo_versao: string | null
          referencia_mudanca: string | null
          versao: number
          elaborado_por: string
          elaborado_em: string
          enviado_por: string | null
          enviado_em: string | null
          aprovado_por: string | null
          aprovado_em: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          justificativa_soma: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          versao_composicao?: number
          material_id: string
          quantidade_base: number
          rendimento_min_pct: number
          rendimento_max_pct: number
          situacao?: string
          versao_origem?: number | null
          motivo_versao?: string | null
          referencia_mudanca?: string | null
          versao?: number
          elaborado_por?: string
          elaborado_em?: string
          enviado_por?: string | null
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          justificativa_soma?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          versao_composicao?: number
          material_id?: string
          quantidade_base?: number
          rendimento_min_pct?: number
          rendimento_max_pct?: number
          situacao?: string
          versao_origem?: number | null
          motivo_versao?: string | null
          referencia_mudanca?: string | null
          versao?: number
          elaborado_por?: string
          elaborado_em?: string
          enviado_por?: string | null
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          justificativa_soma?: string | null
        }
        Relationships: []
      }
      motivos_entrada: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          tipo_aplicavel: string
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          tipo_aplicavel?: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          tipo_aplicavel?: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      motivos_movimentacao: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          natureza: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          natureza: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          natureza?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      motivos_saida_amostra: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      movimentacao_itens: {
        Row: {
          id: number
          empresa_id: string
          movimentacao_id: string
          lote_id: string
          endereco_id: string
          sentido: string
          quantidade: number
        }
        Insert: {
          empresa_id: string
          movimentacao_id: string
          lote_id: string
          endereco_id: string
          sentido: string
          quantidade: number
        }
        Update: {
          id?: number
          empresa_id?: string
          movimentacao_id?: string
          lote_id?: string
          endereco_id?: string
          sentido?: string
          quantidade?: number
        }
        Relationships: []
      }
      movimentacoes: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          tipo: string
          motivo_id: string | null
          observacao: string | null
          origem_tabela: string | null
          origem_id: string | null
          estorno_de_id: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          tipo: string
          motivo_id?: string | null
          observacao?: string | null
          origem_tabela?: string | null
          origem_id?: string | null
          estorno_de_id?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          tipo?: string
          motivo_id?: string | null
          observacao?: string | null
          origem_tabela?: string | null
          origem_id?: string | null
          estorno_de_id?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      municipios: {
        Row: {
          id: number
          uf: string
          nome: string
        }
        Insert: {
          id: number
          uf: string
          nome: string
        }
        Update: {
          id?: number
          uf?: string
          nome?: string
        }
        Relationships: []
      }
      notificacao_leituras: {
        Row: {
          usuario_id: string
          empresa_id: string
          tipo: string
          referencia: string
          versao: string
          lida_em: string
        }
        Insert: {
          usuario_id: string
          empresa_id: string
          tipo: string
          referencia: string
          versao: string
          lida_em?: string
        }
        Update: {
          usuario_id?: string
          empresa_id?: string
          tipo?: string
          referencia?: string
          versao?: string
          lida_em?: string
        }
        Relationships: []
      }
      notificacao_tipos: {
        Row: {
          chave: string
          modulo: string
          rotulo: string
          descricao: string
          funcao_destino: string
          acao_destino: string
          fonte: string
          ordem: number
          ativo: boolean
        }
        Insert: {
          chave: string
          modulo: string
          rotulo: string
          descricao: string
          funcao_destino: string
          acao_destino?: string
          fonte: string
          ordem: number
          ativo?: boolean
        }
        Update: {
          chave?: string
          modulo?: string
          rotulo?: string
          descricao?: string
          funcao_destino?: string
          acao_destino?: string
          fonte?: string
          ordem?: number
          ativo?: boolean
        }
        Relationships: []
      }
      ocupacoes: {
        Row: {
          codigo: string
          descricao: string
        }
        Insert: {
          codigo: string
          descricao: string
        }
        Update: {
          codigo?: string
          descricao?: string
        }
        Relationships: []
      }
      operadoras_telefonia: {
        Row: {
          id: number
          nome: string
          tipo: string
        }
        Insert: {
          id: number
          nome: string
          tipo: string
        }
        Update: {
          id?: number
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      orgaos_emissores: {
        Row: {
          id: number
          sigla: string
          nome: string
        }
        Insert: {
          id: number
          sigla: string
          nome: string
        }
        Update: {
          id?: number
          sigla?: string
          nome?: string
        }
        Relationships: []
      }
      padroes_referencia: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          lote: string
          validade: string
          fornecedor_id: string | null
          material_id: string | null
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          lote: string
          validade: string
          fornecedor_id?: string | null
          material_id?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          lote?: string
          validade?: string
          fornecedor_id?: string | null
          material_id?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      paises: {
        Row: {
          id: number
          nome: string
        }
        Insert: {
          id: number
          nome: string
        }
        Update: {
          id?: number
          nome?: string
        }
        Relationships: []
      }
      parametros_catalogo: {
        Row: {
          chave: string
          aba: string
          grupo: string
          rotulo: string
          ajuda: string
          tipo: string
          minimo: number | null
          maximo: number | null
          tamanho_max: number | null
          obrigatorio: boolean
          padrao: string | null
          valor_rigoroso: string | null
          nao_apagavel: boolean
          usado_por: string | null
          ordem: number
          descontinuado: boolean
        }
        Insert: {
          chave: string
          aba: string
          grupo: string
          rotulo: string
          ajuda: string
          tipo: string
          minimo?: number | null
          maximo?: number | null
          tamanho_max?: number | null
          obrigatorio?: boolean
          padrao?: string | null
          valor_rigoroso?: string | null
          nao_apagavel?: boolean
          usado_por?: string | null
          ordem: number
          descontinuado?: boolean
        }
        Update: {
          chave?: string
          aba?: string
          grupo?: string
          rotulo?: string
          ajuda?: string
          tipo?: string
          minimo?: number | null
          maximo?: number | null
          tamanho_max?: number | null
          obrigatorio?: boolean
          padrao?: string | null
          valor_rigoroso?: string | null
          nao_apagavel?: boolean
          usado_por?: string | null
          ordem?: number
          descontinuado?: boolean
        }
        Relationships: []
      }
      parametros_empresa: {
        Row: {
          id: string
          empresa_id: string
          chave: string
          valor: string | null
          afrouxou: boolean
          criado_em: string
          atualizado_em: string
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          chave: string
          valor?: string | null
          afrouxou?: boolean
          criado_em?: string
          atualizado_em?: string
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          chave?: string
          valor?: string | null
          afrouxou?: boolean
          criado_em?: string
          atualizado_em?: string
          atualizado_por?: string | null
        }
        Relationships: []
      }
      parametros_plataforma: {
        Row: {
          chave: string
          valor_inteiro: number
          descricao: string
          provisorio: boolean
          alterado_em: string
        }
        Insert: {
          chave: string
          valor_inteiro: number
          descricao: string
          provisorio?: boolean
          alterado_em?: string
        }
        Update: {
          chave?: string
          valor_inteiro?: number
          descricao?: string
          provisorio?: boolean
          alterado_em?: string
        }
        Relationships: []
      }
      pedidos_reanalise: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          tipo: string
          lote_id: string
          justificativa: string
          nova_validade_desejada: string | null
          situacao: string
          resultado: string | null
          nova_validade: string | null
          motivo_conclusao: string | null
          versao: number
          pedido_por: string
          pedido_em: string
          concluido_por: string | null
          concluido_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          tipo: string
          lote_id: string
          justificativa: string
          nova_validade_desejada?: string | null
          situacao?: string
          resultado?: string | null
          nova_validade?: string | null
          motivo_conclusao?: string | null
          versao?: number
          pedido_por?: string
          pedido_em?: string
          concluido_por?: string | null
          concluido_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          tipo?: string
          lote_id?: string
          justificativa?: string
          nova_validade_desejada?: string | null
          situacao?: string
          resultado?: string | null
          nova_validade?: string | null
          motivo_conclusao?: string | null
          versao?: number
          pedido_por?: string
          pedido_em?: string
          concluido_por?: string | null
          concluido_em?: string | null
        }
        Relationships: []
      }
      perfil_funcoes: {
        Row: {
          perfil_id: string
          funcao_chave: string
          consultar: boolean
          incluir: boolean
          alterar: boolean
          excluir: boolean
          imprimir: boolean
          consultar_historico: boolean
        }
        Insert: {
          perfil_id: string
          funcao_chave: string
          consultar?: boolean
          incluir?: boolean
          alterar?: boolean
          excluir?: boolean
          imprimir?: boolean
          consultar_historico?: boolean
        }
        Update: {
          perfil_id?: string
          funcao_chave?: string
          consultar?: boolean
          incluir?: boolean
          alterar?: boolean
          excluir?: boolean
          imprimir?: boolean
          consultar_historico?: boolean
        }
        Relationships: []
      }
      perfil_locais: {
        Row: {
          id: string
          empresa_id: string
          perfil_id: string
          local_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          perfil_id: string
          local_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          perfil_id?: string
          local_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      perfis: {
        Row: {
          id: string
          empresa_id: string
          nome: string
          descricao: string | null
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          abrangencia: string
        }
        Insert: {
          id?: string
          empresa_id: string
          nome: string
          descricao?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          abrangencia?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          nome?: string
          descricao?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          abrangencia?: string
        }
        Relationships: []
      }
      pesagem_volumes: {
        Row: {
          id: string
          empresa_id: string
          pesagem_id: string
          numero: number
          lacre: string
          bruto: number
          tara: number
          liquido: number | null
          situacao: string
          criado_por: string
          criado_em: string
        }
        Insert: {
          id?: string
          empresa_id: string
          pesagem_id: string
          numero: number
          lacre: string
          bruto: number
          tara: number
          liquido?: number | null
          situacao?: string
          criado_por?: string
          criado_em?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          pesagem_id?: string
          numero?: number
          lacre?: string
          bruto?: number
          tara?: number
          liquido?: number | null
          situacao?: string
          criado_por?: string
          criado_em?: string
        }
        Relationships: []
      }
      pesagens: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          separacao_item_id: string
          balanca_id: string
          situacao: string
          versao: number
          quantidade_separada: number
          liquido_total: number | null
          limite_pct: number | null
          diferenca_pct: number | null
          pesado_por: string
          pesado_em: string
          finalizado_em: string | null
          conferido_por: string | null
          conferido_em: string | null
          assinatura_id: number | null
          motivo_decisao: string | null
          atualizado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          separacao_item_id: string
          balanca_id: string
          situacao?: string
          versao?: number
          quantidade_separada: number
          liquido_total?: number | null
          limite_pct?: number | null
          diferenca_pct?: number | null
          pesado_por?: string
          pesado_em?: string
          finalizado_em?: string | null
          conferido_por?: string | null
          conferido_em?: string | null
          assinatura_id?: number | null
          motivo_decisao?: string | null
          atualizado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          separacao_item_id?: string
          balanca_id?: string
          situacao?: string
          versao?: number
          quantidade_separada?: number
          liquido_total?: number | null
          limite_pct?: number | null
          diferenca_pct?: number | null
          pesado_por?: string
          pesado_em?: string
          finalizado_em?: string | null
          conferido_por?: string | null
          conferido_em?: string | null
          assinatura_id?: number | null
          motivo_decisao?: string | null
          atualizado_em?: string | null
        }
        Relationships: []
      }
      pessoa_juridica_contatos: {
        Row: {
          id: string
          empresa_id: string
          pessoa_juridica_id: string
          nome: string
          funcao: string | null
          email: string | null
          telefone: string | null
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          retirado_em: string | null
          retirado_por: string | null
          motivo_retirada: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          pessoa_juridica_id: string
          nome: string
          funcao?: string | null
          email?: string | null
          telefone?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          pessoa_juridica_id?: string
          nome?: string
          funcao?: string | null
          email?: string | null
          telefone?: string | null
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Relationships: []
      }
      pessoa_juridica_enderecos: {
        Row: {
          id: string
          empresa_id: string
          pessoa_juridica_id: string
          tipo: string
          cep: string
          logradouro: string
          numero: string
          complemento: string | null
          bairro: string
          municipio: string
          uf: string
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          retirado_em: string | null
          retirado_por: string | null
          motivo_retirada: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          pessoa_juridica_id: string
          tipo: string
          cep: string
          logradouro: string
          numero: string
          complemento?: string | null
          bairro: string
          municipio: string
          uf: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          pessoa_juridica_id?: string
          tipo?: string
          cep?: string
          logradouro?: string
          numero?: string
          complemento?: string | null
          bairro?: string
          municipio?: string
          uf?: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Relationships: []
      }
      pessoas_juridicas: {
        Row: {
          id: string
          empresa_id: string
          cnpj: string
          razao_social: string
          nome_fantasia: string | null
          tipos: string[]
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          situacao: string
          ativo: boolean | null
          codigo: string
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          site: string | null
          matriz_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          cnpj: string
          razao_social: string
          nome_fantasia?: string | null
          tipos?: string[]
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          codigo: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          site?: string | null
          matriz_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          cnpj?: string
          razao_social?: string
          nome_fantasia?: string | null
          tipos?: string[]
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
          codigo?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          site?: string | null
          matriz_id?: string | null
        }
        Relationships: []
      }
      plano_contas: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          tipo: string
          pai_id: string | null
          operacao: string
          taxa: number
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          tipo: string
          pai_id?: string | null
          operacao?: string
          taxa?: number
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          tipo?: string
          pai_id?: string | null
          operacao?: string
          taxa?: number
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      politica_seguranca: {
        Row: {
          empresa_id: string
          senha_minimo: number
          senha_validade_dias: number | null
          inatividade_minutos: number
          tentativas_max: number
          janela_minutos: number
          bloqueio_minutos: number
          convite_validade_horas: number
          dupla_etapa_aprova: boolean
          dupla_etapa_admin: boolean
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          empresa_id: string
          senha_minimo?: number
          senha_validade_dias?: number | null
          inatividade_minutos?: number
          tentativas_max?: number
          janela_minutos?: number
          bloqueio_minutos?: number
          convite_validade_horas?: number
          dupla_etapa_aprova?: boolean
          dupla_etapa_admin?: boolean
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          empresa_id?: string
          senha_minimo?: number
          senha_validade_dias?: number | null
          inatividade_minutos?: number
          tentativas_max?: number
          janela_minutos?: number
          bloqueio_minutos?: number
          convite_validade_horas?: number
          dupla_etapa_aprova?: boolean
          dupla_etapa_admin?: boolean
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      pontos_agua: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          ambiente_id: string
          tipo_agua_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          ambiente_id: string
          tipo_agua_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          ambiente_id?: string
          tipo_agua_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      profissionais: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          nome: string
          cpf: string
          cbo: string | null
          funcao_profissional_id: string
          grupo_id: string | null
          usuario_id: string | null
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          setor_id: string | null
          data_nascimento: string | null
          sexo: string | null
          mae: string | null
          pai: string | null
          naturalidade_uf: string | null
          naturalidade_municipio_id: number | null
          identidade: string | null
          orgao_emissor_id: number | null
          data_emissao: string | null
          identidade_profissional: string | null
          orgao_classe_id: number | null
          tel1_ddi: string | null
          tel1_ddd: string | null
          tel1_numero: string | null
          tel2_ddi: string | null
          tel2_ddd: string | null
          tel2_numero: string | null
          cel1_ddi: string | null
          cel1_ddd: string | null
          cel1_numero: string | null
          cel1_operadora_id: number | null
          cel2_ddi: string | null
          cel2_ddd: string | null
          cel2_numero: string | null
          cel2_operadora_id: number | null
          email: string | null
          pais_id: number | null
          cep: string | null
          logradouro: string | null
          endereco_numero: string | null
          complemento: string | null
          uf: string | null
          municipio_id: number | null
          bairro: string | null
          codigo_postal: string | null
          cidade: string | null
          cargo: string | null
          matricula: string | null
          especializacao: string | null
          estado_civil: string | null
          escolaridade_id: string | null
          tipo_funcionario_id: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          nome: string
          cpf: string
          cbo?: string | null
          funcao_profissional_id: string
          grupo_id?: string | null
          usuario_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          setor_id?: string | null
          data_nascimento?: string | null
          sexo?: string | null
          mae?: string | null
          pai?: string | null
          naturalidade_uf?: string | null
          naturalidade_municipio_id?: number | null
          identidade?: string | null
          orgao_emissor_id?: number | null
          data_emissao?: string | null
          identidade_profissional?: string | null
          orgao_classe_id?: number | null
          tel1_ddi?: string | null
          tel1_ddd?: string | null
          tel1_numero?: string | null
          tel2_ddi?: string | null
          tel2_ddd?: string | null
          tel2_numero?: string | null
          cel1_ddi?: string | null
          cel1_ddd?: string | null
          cel1_numero?: string | null
          cel1_operadora_id?: number | null
          cel2_ddi?: string | null
          cel2_ddd?: string | null
          cel2_numero?: string | null
          cel2_operadora_id?: number | null
          email?: string | null
          pais_id?: number | null
          cep?: string | null
          logradouro?: string | null
          endereco_numero?: string | null
          complemento?: string | null
          uf?: string | null
          municipio_id?: number | null
          bairro?: string | null
          codigo_postal?: string | null
          cidade?: string | null
          cargo?: string | null
          matricula?: string | null
          especializacao?: string | null
          estado_civil?: string | null
          escolaridade_id?: string | null
          tipo_funcionario_id?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          nome?: string
          cpf?: string
          cbo?: string | null
          funcao_profissional_id?: string
          grupo_id?: string | null
          usuario_id?: string | null
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          setor_id?: string | null
          data_nascimento?: string | null
          sexo?: string | null
          mae?: string | null
          pai?: string | null
          naturalidade_uf?: string | null
          naturalidade_municipio_id?: number | null
          identidade?: string | null
          orgao_emissor_id?: number | null
          data_emissao?: string | null
          identidade_profissional?: string | null
          orgao_classe_id?: number | null
          tel1_ddi?: string | null
          tel1_ddd?: string | null
          tel1_numero?: string | null
          tel2_ddi?: string | null
          tel2_ddd?: string | null
          tel2_numero?: string | null
          cel1_ddi?: string | null
          cel1_ddd?: string | null
          cel1_numero?: string | null
          cel1_operadora_id?: number | null
          cel2_ddi?: string | null
          cel2_ddd?: string | null
          cel2_numero?: string | null
          cel2_operadora_id?: number | null
          email?: string | null
          pais_id?: number | null
          cep?: string | null
          logradouro?: string | null
          endereco_numero?: string | null
          complemento?: string | null
          uf?: string | null
          municipio_id?: number | null
          bairro?: string | null
          codigo_postal?: string | null
          cidade?: string | null
          cargo?: string | null
          matricula?: string | null
          especializacao?: string | null
          estado_civil?: string | null
          escolaridade_id?: string | null
          tipo_funcionario_id?: string | null
        }
        Relationships: []
      }
      profissional_funcoes: {
        Row: {
          id: string
          empresa_id: string
          profissional_id: string
          funcao_profissional_id: string
          principal: boolean
          ativo: boolean
          criado_em: string
          criado_por: string | null
          retirado_em: string | null
          retirado_por: string | null
          motivo_retirada: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          profissional_id: string
          funcao_profissional_id: string
          principal?: boolean
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          profissional_id?: string
          funcao_profissional_id?: string
          principal?: boolean
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Relationships: []
      }
      profissional_grupos: {
        Row: {
          id: string
          empresa_id: string
          profissional_id: string
          grupo_id: string
          situacao: string
          ativo: boolean | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          profissional_id: string
          grupo_id: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          profissional_id?: string
          grupo_id?: string
          situacao?: string
          ativo?: boolean | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      profissional_ocupacoes: {
        Row: {
          id: string
          empresa_id: string
          profissional_id: string
          ocupacao_codigo: string
          ativo: boolean
          criado_em: string
          criado_por: string | null
          retirado_em: string | null
          retirado_por: string | null
          motivo_retirada: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          profissional_id: string
          ocupacao_codigo: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          profissional_id?: string
          ocupacao_codigo?: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          motivo_retirada?: string | null
        }
        Relationships: []
      }
      protocolos_estabilidade: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          versao_protocolo: number
          material_id: string
          tipo_estudo: string
          condicao: string
          num_lotes: number
          criterios: string | null
          tempos_dias: number[]
          ensaios: Json
          situacao: string
          versao: number
          cadastrado_por: string
          cadastrado_em: string
          enviado_em: string | null
          aprovado_por: string | null
          aprovado_em: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          versao_protocolo?: number
          material_id: string
          tipo_estudo: string
          condicao: string
          num_lotes?: number
          criterios?: string | null
          tempos_dias: number[]
          ensaios: Json
          situacao?: string
          versao?: number
          cadastrado_por?: string
          cadastrado_em?: string
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          versao_protocolo?: number
          material_id?: string
          tipo_estudo?: string
          condicao?: string
          num_lotes?: number
          criterios?: string | null
          tempos_dias?: number[]
          ensaios?: Json
          situacao?: string
          versao?: number
          cadastrado_por?: string
          cadastrado_em?: string
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      qualificacao_historico: {
        Row: {
          id: number
          empresa_id: string
          qualificacao_id: string
          tipo: string
          situacao: string
          validade: string | null
          restricoes: string | null
          texto: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          qualificacao_id: string
          tipo: string
          situacao: string
          validade?: string | null
          restricoes?: string | null
          texto?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          qualificacao_id?: string
          tipo?: string
          situacao?: string
          validade?: string | null
          restricoes?: string | null
          texto?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      qualificacoes_fornecedor: {
        Row: {
          id: string
          empresa_id: string
          vinculo_id: string
          situacao: string
          validade: string | null
          restricoes: string | null
          avaliacao_numero: number
          avaliacao_pendente: boolean
          avaliacao_resumo: string
          avaliacao_documentos: string | null
          avaliado_por: string
          avaliado_em: string
          decidido_por: string | null
          decidido_em: string | null
          justificativa: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          vinculo_id: string
          situacao?: string
          validade?: string | null
          restricoes?: string | null
          avaliacao_numero?: number
          avaliacao_pendente?: boolean
          avaliacao_resumo: string
          avaliacao_documentos?: string | null
          avaliado_por: string
          avaliado_em?: string
          decidido_por?: string | null
          decidido_em?: string | null
          justificativa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          vinculo_id?: string
          situacao?: string
          validade?: string | null
          restricoes?: string | null
          avaliacao_numero?: number
          avaliacao_pendente?: boolean
          avaliacao_resumo?: string
          avaliacao_documentos?: string | null
          avaliado_por?: string
          avaliado_em?: string
          decidido_por?: string | null
          decidido_em?: string | null
          justificativa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      recebimento_enderecamentos: {
        Row: {
          id: number
          empresa_id: string
          item_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          item_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          item_id?: string
          lote_id?: string
          endereco_id?: string
          quantidade?: number
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      recebimento_historico: {
        Row: {
          id: number
          empresa_id: string
          recebimento_id: string
          de: string | null
          para: string
          motivo: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          recebimento_id: string
          de?: string | null
          para: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          recebimento_id?: string
          de?: string | null
          para?: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      recebimento_itens: {
        Row: {
          id: string
          empresa_id: string
          recebimento_id: string
          ordem: number
          material_id: string
          fabricante_id: string | null
          lote_fabricante: string
          validade: string | null
          quantidade: number
          quantidade_conferida: number | null
          justificativa_divergencia: string | null
          lote_id: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          recebimento_id: string
          ordem: number
          material_id: string
          fabricante_id?: string | null
          lote_fabricante: string
          validade?: string | null
          quantidade: number
          quantidade_conferida?: number | null
          justificativa_divergencia?: string | null
          lote_id?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          recebimento_id?: string
          ordem?: number
          material_id?: string
          fabricante_id?: string | null
          lote_fabricante?: string
          validade?: string | null
          quantidade?: number
          quantidade_conferida?: number | null
          justificativa_divergencia?: string | null
          lote_id?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      recebimento_sequencias: {
        Row: {
          empresa_id: string
          ano: number
          ultimo: number
        }
        Insert: {
          empresa_id: string
          ano: number
          ultimo?: number
        }
        Update: {
          empresa_id?: string
          ano?: number
          ultimo?: number
        }
        Relationships: []
      }
      recebimentos: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          fornecedor_id: string
          transportadora_id: string | null
          inspecao_id: string
          documento_numero: string
          documento_data: string
          observacao: string | null
          situacao: string
          versao: number
          registrado_por: string
          registrado_em: string
          conferido_por: string | null
          conferido_em: string | null
          autorizado_por: string | null
          autorizado_em: string | null
          enderecado_em: string | null
          motivo_recusa: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          fornecedor_id: string
          transportadora_id?: string | null
          inspecao_id: string
          documento_numero: string
          documento_data: string
          observacao?: string | null
          situacao?: string
          versao?: number
          registrado_por?: string
          registrado_em?: string
          conferido_por?: string | null
          conferido_em?: string | null
          autorizado_por?: string | null
          autorizado_em?: string | null
          enderecado_em?: string | null
          motivo_recusa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          fornecedor_id?: string
          transportadora_id?: string | null
          inspecao_id?: string
          documento_numero?: string
          documento_data?: string
          observacao?: string | null
          situacao?: string
          versao?: number
          registrado_por?: string
          registrado_em?: string
          conferido_por?: string | null
          conferido_em?: string | null
          autorizado_por?: string | null
          autorizado_em?: string | null
          enderecado_em?: string | null
          motivo_recusa?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      regra_historico: {
        Row: {
          id: number
          empresa_id: string
          tabela: string
          regra_id: string
          de: string | null
          para: string
          motivo: string | null
          assinatura_id: number | null
          usuario_id: string | null
          em: string
        }
        Insert: {
          empresa_id: string
          tabela: string
          regra_id: string
          de?: string | null
          para: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Update: {
          id?: number
          empresa_id?: string
          tabela?: string
          regra_id?: string
          de?: string | null
          para?: string
          motivo?: string | null
          assinatura_id?: number | null
          usuario_id?: string | null
          em?: string
        }
        Relationships: []
      }
      regra_sequencias: {
        Row: {
          empresa_id: string
          prefixo: string
          ultimo: number
        }
        Insert: {
          empresa_id: string
          prefixo: string
          ultimo?: number
        }
        Update: {
          empresa_id?: string
          prefixo?: string
          ultimo?: number
        }
        Relationships: []
      }
      regras_amostragem: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          versao_regra: number
          material_id: string
          tipo_analise: string
          criterio: string
          quantidade: number
          unidade_id: string
          tolerancia: number
          tipo_tolerancia: string
          checklist_id: string | null
          utensilios: string | null
          metodo: string | null
          recipiente: string | null
          identificacao: string | null
          precaucoes: string | null
          armazenamento: string | null
          limpeza: string | null
          situacao: string
          versao: number
          cadastrado_por: string
          cadastrado_em: string
          enviado_em: string | null
          aprovado_por: string | null
          aprovado_em: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          versao_regra?: number
          material_id: string
          tipo_analise: string
          criterio?: string
          quantidade: number
          unidade_id: string
          tolerancia?: number
          tipo_tolerancia?: string
          checklist_id?: string | null
          utensilios?: string | null
          metodo?: string | null
          recipiente?: string | null
          identificacao?: string | null
          precaucoes?: string | null
          armazenamento?: string | null
          limpeza?: string | null
          situacao?: string
          versao?: number
          cadastrado_por?: string
          cadastrado_em?: string
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          versao_regra?: number
          material_id?: string
          tipo_analise?: string
          criterio?: string
          quantidade?: number
          unidade_id?: string
          tolerancia?: number
          tipo_tolerancia?: string
          checklist_id?: string | null
          utensilios?: string | null
          metodo?: string | null
          recipiente?: string | null
          identificacao?: string | null
          precaucoes?: string | null
          armazenamento?: string | null
          limpeza?: string | null
          situacao?: string
          versao?: number
          cadastrado_por?: string
          cadastrado_em?: string
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      regras_analise: {
        Row: {
          id: string
          empresa_id: string
          numero: string
          versao_regra: number
          material_id: string
          tipo_analise: string
          ensaio: string
          metodo: string | null
          tipo_resultado: string
          minimo: number | null
          maximo: number | null
          unidade_id: string | null
          exige_teor: boolean
          situacao: string
          versao: number
          cadastrado_por: string
          cadastrado_em: string
          enviado_em: string | null
          aprovado_por: string | null
          aprovado_em: string | null
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          numero: string
          versao_regra?: number
          material_id: string
          tipo_analise: string
          ensaio: string
          metodo?: string | null
          tipo_resultado?: string
          minimo?: number | null
          maximo?: number | null
          unidade_id?: string | null
          exige_teor?: boolean
          situacao?: string
          versao?: number
          cadastrado_por?: string
          cadastrado_em?: string
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          numero?: string
          versao_regra?: number
          material_id?: string
          tipo_analise?: string
          ensaio?: string
          metodo?: string | null
          tipo_resultado?: string
          minimo?: number | null
          maximo?: number | null
          unidade_id?: string | null
          exige_teor?: boolean
          situacao?: string
          versao?: number
          cadastrado_por?: string
          cadastrado_em?: string
          enviado_em?: string | null
          aprovado_por?: string | null
          aprovado_em?: string | null
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
        }
        Relationships: []
      }
      remessa_itens: {
        Row: {
          id: string
          empresa_id: string
          remessa_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          valor_unitario: number | null
          justificativa_fefo: string | null
          situacao: string
          criado_por: string
          criado_em: string
        }
        Insert: {
          id?: string
          empresa_id: string
          remessa_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          valor_unitario?: number | null
          justificativa_fefo?: string | null
          situacao?: string
          criado_por?: string
          criado_em?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          remessa_id?: string
          lote_id?: string
          endereco_id?: string
          quantidade?: number
          valor_unitario?: number | null
          justificativa_fefo?: string | null
          situacao?: string
          criado_por?: string
          criado_em?: string
        }
        Relationships: []
      }
      remessas: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          almoxarifado_id: string
          destino_id: string
          transportadora_id: string | null
          motivo: string
          observacao: string | null
          local_entrega: string
          documento: string | null
          situacao: string
          versao: number
          montado_por: string
          montado_em: string
          liberado_por: string | null
          liberado_em: string | null
          assinatura_id: number | null
          movimento_id: string | null
          estorno_movimento_id: string | null
          estornado_por: string | null
          estornado_em: string | null
          motivo_decisao: string | null
          atualizado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          almoxarifado_id: string
          destino_id: string
          transportadora_id?: string | null
          motivo: string
          observacao?: string | null
          local_entrega: string
          documento?: string | null
          situacao?: string
          versao?: number
          montado_por?: string
          montado_em?: string
          liberado_por?: string | null
          liberado_em?: string | null
          assinatura_id?: number | null
          movimento_id?: string | null
          estorno_movimento_id?: string | null
          estornado_por?: string | null
          estornado_em?: string | null
          motivo_decisao?: string | null
          atualizado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          almoxarifado_id?: string
          destino_id?: string
          transportadora_id?: string | null
          motivo?: string
          observacao?: string | null
          local_entrega?: string
          documento?: string | null
          situacao?: string
          versao?: number
          montado_por?: string
          montado_em?: string
          liberado_por?: string | null
          liberado_em?: string | null
          assinatura_id?: number | null
          movimento_id?: string | null
          estorno_movimento_id?: string | null
          estornado_por?: string | null
          estornado_em?: string | null
          motivo_decisao?: string | null
          atualizado_em?: string | null
        }
        Relationships: []
      }
      saldos_estoque: {
        Row: {
          empresa_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          atualizado_em: string
        }
        Insert: {
          empresa_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          atualizado_em?: string
        }
        Update: {
          empresa_id?: string
          lote_id?: string
          endereco_id?: string
          quantidade?: number
          atualizado_em?: string
        }
        Relationships: []
      }
      separacao_itens: {
        Row: {
          id: string
          empresa_id: string
          separacao_id: string
          solicitacao_item_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          justificativa_fefo: string | null
          situacao: string
          movimento_id: string | null
          criado_em: string
        }
        Insert: {
          id?: string
          empresa_id: string
          separacao_id: string
          solicitacao_item_id: string
          lote_id: string
          endereco_id: string
          quantidade: number
          justificativa_fefo?: string | null
          situacao?: string
          movimento_id?: string | null
          criado_em?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          separacao_id?: string
          solicitacao_item_id?: string
          lote_id?: string
          endereco_id?: string
          quantidade?: number
          justificativa_fefo?: string | null
          situacao?: string
          movimento_id?: string | null
          criado_em?: string
        }
        Relationships: []
      }
      separacoes: {
        Row: {
          id: string
          empresa_id: string
          solicitacao_id: string
          situacao: string
          separado_por: string
          iniciada_em: string
          confirmado_por: string | null
          confirmado_em: string | null
          motivo_cancelamento: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          solicitacao_id: string
          situacao?: string
          separado_por?: string
          iniciada_em?: string
          confirmado_por?: string | null
          confirmado_em?: string | null
          motivo_cancelamento?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          solicitacao_id?: string
          situacao?: string
          separado_por?: string
          iniciada_em?: string
          confirmado_por?: string | null
          confirmado_em?: string | null
          motivo_cancelamento?: string | null
        }
        Relationships: []
      }
      sessoes_atividade: {
        Row: {
          sessao_id: string
          usuario_id: string
          empresa_id: string | null
          iniciada_em: string
          ultima_atividade: string
          encerrada_em: string | null
        }
        Insert: {
          sessao_id: string
          usuario_id: string
          empresa_id?: string | null
          iniciada_em?: string
          ultima_atividade?: string
          encerrada_em?: string | null
        }
        Update: {
          sessao_id?: string
          usuario_id?: string
          empresa_id?: string | null
          iniciada_em?: string
          ultima_atividade?: string
          encerrada_em?: string | null
        }
        Relationships: []
      }
      solicitacao_itens: {
        Row: {
          id: string
          empresa_id: string
          solicitacao_id: string
          material_id: string
          quantidade_pedida: number
          quantidade_separada: number
          quantidade_entregue: number
          nao_atendido: boolean
        }
        Insert: {
          id?: string
          empresa_id: string
          solicitacao_id: string
          material_id: string
          quantidade_pedida: number
          quantidade_separada?: number
          quantidade_entregue?: number
          nao_atendido?: boolean
        }
        Update: {
          id?: string
          empresa_id?: string
          solicitacao_id?: string
          material_id?: string
          quantidade_pedida?: number
          quantidade_separada?: number
          quantidade_entregue?: number
          nao_atendido?: boolean
        }
        Relationships: []
      }
      solicitacoes_analise: {
        Row: {
          id: string
          empresa_id: string
          lote_id: string
          recebimento_item_id: string | null
          origem: string
          situacao: string
          aberta_em: string
          aberta_por: string | null
          entrada_item_id: string | null
          tipo: string
        }
        Insert: {
          id?: string
          empresa_id: string
          lote_id: string
          recebimento_item_id?: string | null
          origem?: string
          situacao?: string
          aberta_em?: string
          aberta_por?: string | null
          entrada_item_id?: string | null
          tipo?: string
        }
        Update: {
          id?: string
          empresa_id?: string
          lote_id?: string
          recebimento_item_id?: string | null
          origem?: string
          situacao?: string
          aberta_em?: string
          aberta_por?: string | null
          entrada_item_id?: string | null
          tipo?: string
        }
        Relationships: []
      }
      solicitacoes_material: {
        Row: {
          id: string
          empresa_id: string
          codigo: string
          tipo: string
          prioridade: string
          almoxarifado_id: string
          centro_custo_id: string
          necessario_em: string | null
          referencia: string | null
          observacao: string | null
          situacao: string
          versao: number
          solicitante_id: string
          criado_em: string
          aprovado_por: string | null
          aprovado_em: string | null
          aprovacao_assinatura_id: number | null
          motivo_decisao: string | null
          atendido_por: string | null
          atendido_em: string | null
          entrega_assinatura_id: number | null
          justificativa_parcial: string | null
          atualizado_em: string | null
        }
        Insert: {
          id?: string
          empresa_id: string
          codigo: string
          tipo: string
          prioridade: string
          almoxarifado_id: string
          centro_custo_id: string
          necessario_em?: string | null
          referencia?: string | null
          observacao?: string | null
          situacao?: string
          versao?: number
          solicitante_id?: string
          criado_em?: string
          aprovado_por?: string | null
          aprovado_em?: string | null
          aprovacao_assinatura_id?: number | null
          motivo_decisao?: string | null
          atendido_por?: string | null
          atendido_em?: string | null
          entrega_assinatura_id?: number | null
          justificativa_parcial?: string | null
          atualizado_em?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          codigo?: string
          tipo?: string
          prioridade?: string
          almoxarifado_id?: string
          centro_custo_id?: string
          necessario_em?: string | null
          referencia?: string | null
          observacao?: string | null
          situacao?: string
          versao?: number
          solicitante_id?: string
          criado_em?: string
          aprovado_por?: string | null
          aprovado_em?: string | null
          aprovacao_assinatura_id?: number | null
          motivo_decisao?: string | null
          atendido_por?: string | null
          atendido_em?: string | null
          entrega_assinatura_id?: number | null
          justificativa_parcial?: string | null
          atualizado_em?: string | null
        }
        Relationships: []
      }
      ufs: {
        Row: {
          sigla: string
          nome: string
        }
        Insert: {
          sigla: string
          nome: string
        }
        Update: {
          sigla?: string
          nome?: string
        }
        Relationships: []
      }
      unidades_medida: {
        Row: {
          id: string
          empresa_id: string
          sigla: string
          nome: string
          grandeza: string
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          situacao: string
          ativo: boolean | null
        }
        Insert: {
          id?: string
          empresa_id: string
          sigla: string
          nome: string
          grandeza: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
        }
        Update: {
          id?: string
          empresa_id?: string
          sigla?: string
          nome?: string
          grandeza?: string
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          situacao?: string
          ativo?: boolean | null
        }
        Relationships: []
      }
      usuario_perfis: {
        Row: {
          usuario_id: string
          perfil_id: string
        }
        Insert: {
          usuario_id: string
          perfil_id: string
        }
        Update: {
          usuario_id?: string
          perfil_id?: string
        }
        Relationships: []
      }
      usuarios: {
        Row: {
          id: string
          empresa_id: string
          nome: string
          email: string
          ativo: boolean
          criado_em: string
          criado_por: string | null
          atualizado_em: string | null
          atualizado_por: string | null
          senha_a_trocar: boolean
          senha_alterada_em: string | null
          bloqueado_ate: string | null
          valida_de: string | null
          valida_ate: string | null
        }
        Insert: {
          id: string
          empresa_id: string
          nome: string
          email: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          senha_a_trocar?: boolean
          senha_alterada_em?: string | null
          bloqueado_ate?: string | null
          valida_de?: string | null
          valida_ate?: string | null
        }
        Update: {
          id?: string
          empresa_id?: string
          nome?: string
          email?: string
          ativo?: boolean
          criado_em?: string
          criado_por?: string | null
          atualizado_em?: string | null
          atualizado_por?: string | null
          senha_a_trocar?: boolean
          senha_alterada_em?: string | null
          bloqueado_ate?: string | null
          valida_de?: string | null
          valida_ate?: string | null
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      abrir_estudo: { Args: { p_protocolo: string; p_lote: string; p_camara: string; p_quantidade: number; p_inicio: string }; Returns: string }
      abrir_inventario: { Args: { p_almoxarifado: string; p_enderecos: string[]; p_motivo: string }; Returns: string }
      abrir_pesagem: { Args: { p_separacao_item: string; p_balanca: string }; Returns: string }
      aceitar_convite: { Args: { p_token: string }; Returns: string }
      adicionar_grupo_profissional: { Args: { p_profissional: string; p_grupo: string; p_motivo: string }; Returns: undefined }
      agenda_de_reanalise: { Args: { p_tipo: string; p_dias?: number }; Returns: { lote_id: string | null; numero_interno: string | null; lote_fabricante: string | null; material: string | null; validade: string | null; proxima_reanalise: string | null; dias: number | null; bloqueado: boolean | null }[] }
      alterar_cadastro: { Args: { p_tabela: string; p_id: string; p_valores: Json; p_motivo: string }; Returns: undefined }
      alterar_conta_usuario: { Args: { p_usuario_id: string; p_perfil_ids: string[]; p_valida_de: string; p_valida_ate: string; p_motivo: string }; Returns: undefined }
      alterar_politica_seguranca: { Args: { p_alteracoes: Json; p_motivo: string }; Returns: undefined }
      alterar_validade_conta: { Args: { p_usuario_id: string; p_valida_de: string; p_valida_ate: string; p_motivo: string }; Returns: undefined }
      amostradores: { Args: never; Returns: { id: string | null; nome: string | null }[] }
      analises_para_laudo: { Args: never; Returns: { id: string | null; numero: string | null; versao: number | null; lote: string | null; material: string | null; tipo_analise: string | null; fora_limite: boolean | null; concluida_em: string | null; concluida_por: string | null }[] }
      analistas: { Args: { p_tipo: string }; Returns: { id: string | null; nome: string | null }[] }
      anular_pesagem: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      aprovar_composicao: { Args: { p_id: string; p_versao: number }; Returns: undefined }
      aprovar_devolucao: { Args: { p_id: string; p_versao: number }; Returns: undefined }
      aprovar_divergencia_inventario: { Args: { p_id: string; p_versao: number }; Returns: undefined }
      aprovar_protocolo: { Args: { p_protocolo: string; p_versao: number }; Returns: undefined }
      aprovar_regra: { Args: { p_tabela: string; p_regra: string; p_versao: number }; Returns: undefined }
      aprovar_solicitacao: { Args: { p_id: string; p_versao: number }; Returns: undefined }
      apurar_inventario: { Args: { p_id: string; p_versao: number }; Returns: string }
      assinar_registro: { Args: { p_tabela: string; p_registro_id: string; p_significado: string; p_motivo: string; p_senha: string }; Returns: { ok: boolean | null; assinatura_id: number | null; mensagem: string | null }[] }
      autorizar_entrada: { Args: { p_entrada: string; p_versao: number }; Returns: undefined }
      autorizar_recebimento: { Args: { p_recebimento: string; p_versao: number }; Returns: undefined }
      autorizar_saida_antecipada: { Args: { p_pedido: string }; Returns: undefined }
      avaliar_fornecedor: { Args: { p_vinculo: string; p_resumo: string; p_documentos?: string }; Returns: string }
      bloquear_por_tentativas: { Args: { p_email: string; p_ip?: string; p_navegador?: string }; Returns: boolean }
      buscar_cep: { Args: { p_cep: string }; Returns: { logradouro: string | null; complemento: string | null; uf: string | null; municipio_id: number | null; municipio: string | null; bairro: string | null }[] }
      cancelar_amostragem: { Args: { p_amostragem: string; p_versao: number; p_motivo: string }; Returns: undefined }
      cancelar_analise: { Args: { p_analise: string; p_versao: number; p_motivo: string }; Returns: undefined }
      cancelar_convite: { Args: { p_convite_id: string; p_motivo: string }; Returns: undefined }
      cancelar_devolucao: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      cancelar_inventario: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      cancelar_pedido_reanalise: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      cancelar_remessa: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      cancelar_separacao: { Args: { p_separacao: string; p_motivo: string }; Returns: undefined }
      cancelar_solicitacao: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      composicao_vigente: { Args: { p_material: string }; Returns: Json }
      concluir_analise: { Args: { p_analise: string; p_versao: number }; Returns: undefined }
      concluir_devolucao: { Args: { p_id: string; p_versao: number; p_destinos?: Json }; Returns: string }
      concluir_estudo: { Args: { p_estudo: string; p_versao: number; p_resultado: string; p_temperatura: number; p_conclusao: string }; Returns: undefined }
      concluir_tempo: { Args: { p_estudo: string; p_versao: number; p_tempo: string }; Returns: string }
      conferencia_da_composicao: { Args: { p_id: string }; Returns: Json }
      conferir_pesagem: { Args: { p_id: string; p_versao: number }; Returns: undefined }
      conferir_recebimento: { Args: { p_recebimento: string; p_versao: number; p_conferencias: Json }; Returns: undefined }
      conferir_saldos: { Args: never; Returns: { lote_id: string | null; endereco_id: string | null; guardado: number | null; soma: number | null }[] }
      confirmar_separacao: { Args: { p_separacao: string; p_versao: number }; Returns: undefined }
      consultar_convite: { Args: { p_token: string }; Returns: { situacao: string | null; empresa_nome: string | null }[] }
      contar_item: { Args: { p_item: string; p_quantidade: number }; Returns: string }
      contar_notificacoes: { Args: never; Returns: { nao_lidas: number | null; pendencias: number | null; criticas: number | null }[] }
      converter_quantidade: { Args: { p_quantidade: number; p_origem: string; p_destino: string; p_material?: string }; Returns: number }
      criar_conta_usuario: { Args: { p_profissional_id: string; p_email: string; p_perfil_ids: string[]; p_valida_de?: string; p_valida_ate?: string }; Returns: { convite_id: string | null; token: string | null; expira_em: string | null }[] }
      criar_convite: { Args: { p_email: string; p_nome: string; p_perfil_id: string }; Returns: { convite_id: string | null; token: string | null; expira_em: string | null }[] }
      criar_minha_empresa: { Args: { p_responsavel_cargo: string; p_responsavel_telefone: string; p_razao_social: string; p_nome_fantasia: string; p_cnpj: string; p_telefone: string; p_email_contato: string; p_cep: string; p_logradouro: string; p_numero: string; p_complemento: string; p_cidade: string; p_uf: string; p_tipo_estabelecimento: string; p_afe: string; p_responsavel_tecnico_nome: string; p_responsavel_tecnico_crf: string; p_termos_versao: number; p_aceita_termos: boolean; p_aceita_lgpd: boolean; p_declara_poderes: boolean }; Returns: string }
      criar_remessa: { Args: { p_almoxarifado: string; p_destino: string; p_transportadora: string; p_motivo: string; p_local_entrega: string; p_documento?: string; p_observacao?: string }; Returns: string }
      dar_saida_amostra: { Args: { p_amostra: string; p_versao: number; p_quantidade: number; p_motivo: string; p_justificativa?: string }; Returns: undefined }
      decidir_qualificacao: { Args: { p_qualificacao: string; p_decisao: string; p_validade?: string; p_restricoes?: string; p_justificativa?: string; p_avaliacao_esperada?: number }; Returns: undefined }
      definir_abrangencia_perfil: { Args: { p_perfil_id: string; p_abrangencia: string; p_motivo: string }; Returns: undefined }
      definir_permissao_perfil: { Args: { p_perfil_id: string; p_funcao: string; p_consultar: boolean; p_incluir: boolean; p_alterar: boolean; p_excluir: boolean; p_imprimir: boolean; p_historico: boolean; p_motivo: string }; Returns: undefined }
      definir_setores_perfil: { Args: { p_perfil_id: string; p_locais: string[]; p_motivo: string }; Returns: undefined }
      definir_situacao_perfil: { Args: { p_perfil_id: string; p_ativo: boolean; p_motivo: string }; Returns: undefined }
      desbloquear_usuario: { Args: { p_usuario_id: string; p_motivo: string }; Returns: undefined }
      descartar_composicao: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      descartar_protocolo: { Args: { p_protocolo: string; p_versao: number; p_motivo: string }; Returns: undefined }
      descartar_regra: { Args: { p_tabela: string; p_regra: string; p_versao: number; p_motivo: string }; Returns: undefined }
      desligar_grupo_almoxarifado: { Args: { p_almoxarifado: string; p_grupo: string; p_motivo: string }; Returns: undefined }
      destinos_do_lote: { Args: { p_lote: string }; Returns: { remessa_id: string | null; codigo: string | null; situacao: string | null; destino: string | null; cnpj: string | null; local_entrega: string | null; quantidade: number | null; liberado_em: string | null; liberado_por: string | null; motivo: string | null; documento: string | null; transportadora: string | null }[] }
      detalhe_da_amostragem: { Args: { p_amostragem: string }; Returns: Json }
      detalhe_da_analise: { Args: { p_analise: string }; Returns: Json }
      detalhe_da_composicao: { Args: { p_id: string }; Returns: Json }
      detalhe_da_regra: { Args: { p_tabela: string; p_regra: string }; Returns: Json }
      detalhe_do_estudo: { Args: { p_estudo: string }; Returns: Json }
      detalhe_do_protocolo: { Args: { p_protocolo: string }; Returns: Json }
      devolver_composicao: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      devolver_protocolo: { Args: { p_protocolo: string; p_versao: number; p_motivo: string }; Returns: undefined }
      devolver_regra: { Args: { p_tabela: string; p_regra: string; p_versao: number; p_motivo: string }; Returns: undefined }
      duplicar_material: { Args: { p_origem: string; p_codigo: string; p_descricao: string }; Returns: string }
      efeito_da_ultima_alteracao: { Args: { p_tabela: string; p_id: string }; Returns: { exige_novo_login: boolean | null; proprio: boolean | null; nome: string | null; campos: string[] | null }[] }
      emitir_etiqueta_lote: { Args: { p_lote: string; p_motivo?: string; p_somente_aprovado?: boolean }; Returns: { via: number | null; numero_interno: string | null; lote_fabricante: string | null; material: string | null; validade: string | null; quantidade: number | null; unidade: string | null; situacao: string | null; destaque: string | null; emitida_em: string | null; emitida_por: string | null }[] }
      emitir_laudo: { Args: { p_analise: string; p_versao: number; p_decisao: string; p_motivo: string; p_validade: string }; Returns: string }
      enderecar_item_entrada: { Args: { p_item: string; p_endereco: string }; Returns: string }
      enderecar_item_recebimento: { Args: { p_item: string; p_endereco: string }; Returns: string }
      ensaios_para_laudo: { Args: { p_analise: string }; Returns: { ordem: number | null; ensaio: string | null; limite: string | null; resultado: string | null; classificacao: string | null; equipamento: string | null; observacao: string | null }[] }
      entregar_solicitacao: { Args: { p_id: string; p_versao: number; p_justificativa?: string }; Returns: string }
      enviar_composicao: { Args: { p_id: string; p_versao: number }; Returns: undefined }
      enviar_protocolo: { Args: { p_protocolo: string; p_versao: number }; Returns: undefined }
      enviar_regra: { Args: { p_tabela: string; p_regra: string; p_versao: number }; Returns: undefined }
      equipamentos_para_analise: { Args: never; Returns: { id: string | null; codigo: string | null; descricao: string | null }[] }
      estornar_movimento: { Args: { p_movimento: string; p_motivo: string }; Returns: string }
      estornar_remessa: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: string }
      exigir_troca_de_senha: { Args: { p_usuario_id: string; p_motivo: string }; Returns: undefined }
      exportar_almoxarifados: { Args: { p_busca?: string; p_situacoes?: string[]; p_tipo?: string }; Returns: { codigo: string | null; nome: string | null; tipo: string | null; situacao: string | null }[] }
      exportar_ambientes: { Args: { p_busca?: string; p_situacoes?: string[] }; Returns: { codigo: string | null; nome: string | null; localizacao: string | null; grau_microbiologico: string | null; grau_ar: string | null; situacao: string | null }[] }
      exportar_amostragens: { Args: { p_situacao?: string }; Returns: { numero: string | null; lote: string | null; material: string | null; tipo_analise: string | null; responsavel: string | null; data_inicio: string | null; situacao: string | null; regra: string | null }[] }
      exportar_amostras: { Args: { p_situacao?: string }; Returns: { numero: string | null; lote: string | null; material: string | null; tipo: string | null; saldo: string | null; endereco: string | null; data_limite: string | null; situacao: string | null }[] }
      exportar_analises: { Args: { p_situacao?: string }; Returns: { numero: string | null; lote: string | null; material: string | null; tipo_analise: string | null; analista: string | null; data_inicio: string | null; situacao: string | null; fora_limite: string | null; concluida_em: string | null }[] }
      exportar_bens: { Args: { p_busca?: string; p_situacoes?: string[]; p_tipo?: string; p_categoria?: string }; Returns: { tipo: string | null; codigo: string | null; descricao: string | null; patrimonio: string | null; modelo: string | null; numero_serie: string | null; categoria: string | null; fabricante: string | null; fornecedor: string | null; mobilidade: string | null; ambientes: string | null; sem_ambiente: string | null; situacao: string | null }[] }
      exportar_categorias_bem: { Args: { p_busca?: string; p_situacoes?: string[] }; Returns: { nome: string | null; tipo_bem: string | null; manutencoes: string | null; situacao: string | null }[] }
      exportar_classificacoes_material: { Args: { p_busca?: string; p_situacoes?: string[] }; Returns: { codigo: string | null; nome: string | null; dentro_de: string | null; situacao: string | null }[] }
      exportar_composicoes: { Args: { p_situacao?: string }; Returns: { numero: string | null; versao: string | null; situacao: string | null; produto: string | null; quantidade_base: string | null; rendimento: string | null; ordem: string | null; item: string | null; quantidade: string | null; perda_pct: string | null }[] }
      exportar_condicoes_armazenagem: { Args: { p_busca?: string; p_situacoes?: string[] }; Returns: { codigo: string | null; nome: string | null; temperatura_min: string | null; temperatura_max: string | null; umidade_max: string | null; proteger_luz: string | null; situacao: string | null }[] }
      exportar_conversoes_unidade: { Args: { p_busca?: string; p_situacoes?: string[] }; Returns: { unidade_origem: string | null; unidade_destino: string | null; fator: string | null; material: string | null; situacao: string | null }[] }
      exportar_devolucoes: { Args: { p_situacao?: string }; Returns: { codigo: string | null; tipo: string | null; situacao: string | null; solicitacao: string | null; fornecedor: string | null; nota_devolucao: string | null; itens: string | null; registrado_por: string | null; registrado_em: string | null }[] }
      exportar_disponibilidade: { Args: { p_busca?: string; p_almoxarifado?: string }; Returns: { material: string | null; lote_interno: string | null; lote_fabricante: string | null; situacao: string | null; validade: string | null; almoxarifado: string | null; endereco: string | null; quantidade: string | null; unidade: string | null }[] }
      exportar_enderecos_almoxarifado: { Args: { p_busca?: string; p_situacoes?: string[]; p_almoxarifado?: string }; Returns: { codigo_completo: string | null; nivel: string | null; descricao: string | null; sigla: string | null; marcacoes: string | null; situacao: string | null }[] }
      exportar_entradas: { Args: { p_situacao?: string }; Returns: { numero: string | null; tipo: string | null; motivo: string | null; ordem_producao: string | null; situacao: string | null; itens: string | null; registrado_em: string | null }[] }
      exportar_estudos: { Args: { p_situacao?: string }; Returns: { estudo: string | null; situacao: string | null; lote: string | null; material: string | null; protocolo: string | null; tipo_estudo: string | null; data_inicio: string | null; tempo: string | null; dias: string | null; data_prevista: string | null; situacao_tempo: string | null; ensaio: string | null; resultado: string | null; classificacao: string | null }[] }
      exportar_ficha_do_lote: { Args: { p_lote: string }; Returns: { secao: string | null; campo: string | null; valor: string | null }[] }
      exportar_inspecoes_veiculo: { Args: { p_parecer?: string }; Returns: { data_hora: string | null; placa: string | null; condutor: string | null; transportadora: string | null; modelo: string | null; parecer: string | null; ligada_a_recebimento: string | null }[] }
      exportar_inventario: { Args: { p_id: string }; Returns: { lote: string | null; material: string | null; endereco: string | null; saldo_sistema: string | null; quantidade_contada: string | null; diferenca: string | null; situacao: string | null; justificativa: string | null }[] }
      exportar_laudos: { Args: { p_situacao?: string }; Returns: { numero: string | null; analise: string | null; lote: string | null; material: string | null; tipo_analise: string | null; decisao: string | null; validade_laudo: string | null; situacao: string | null; emitido_em: string | null; emitido_por: string | null }[] }
      exportar_locais_fisicos: { Args: { p_busca?: string; p_situacoes?: string[]; p_unidade?: string }; Returns: { nome: string | null; unidade: string | null; centro_custo: string | null; responsavel: string | null; situacao: string | null }[] }
      exportar_lotes: { Args: { p_material?: string; p_situacao?: string }; Returns: { numero_interno: string | null; lote_fabricante: string | null; material_codigo: string | null; material_descricao: string | null; validade: string | null; quantidade: string | null; situacao: string | null; vencido: string | null }[] }
      exportar_materiais: { Args: { p_busca?: string; p_situacoes?: string[]; p_tipo?: string; p_classificacao?: string }; Returns: { codigo: string | null; descricao: string | null; tipo: string | null; unidade: string | null; classificacao: string | null; ncm: string | null; controla_lote: string | null; controla_validade: string | null; refrigerado: string | null; condicao_armazenagem: string | null; situacao: string | null }[] }
      exportar_motivos_movimentacao: { Args: { p_busca?: string; p_situacoes?: string[] }; Returns: { codigo: string | null; nome: string | null; natureza: string | null; situacao: string | null }[] }
      exportar_parametros: { Args: never; Returns: { aba: string | null; grupo: string | null; parametro: string | null; valor: string | null; padrao: string | null; situacao: string | null; usado_por: string | null }[] }
      exportar_pedidos_reanalise: { Args: { p_tipo?: string; p_situacao?: string }; Returns: { codigo: string | null; tipo: string | null; situacao: string | null; lote: string | null; material: string | null; justificativa: string | null; resultado: string | null; pedido_por: string | null; pedido_em: string | null }[] }
      exportar_pesagens: { Args: { p_situacao?: string }; Returns: { pesagem: string | null; situacao: string | null; solicitacao: string | null; material: string | null; lote: string | null; balanca: string | null; volume: string | null; lacre: string | null; bruto: string | null; tara: string | null; liquido: string | null; quantidade_separada: string | null; diferenca_pct: string | null; pesado_por: string | null; conferido_por: string | null }[] }
      exportar_pessoas_juridicas: { Args: { p_busca?: string; p_situacoes?: string[]; p_papel?: string; p_vinculo?: string }; Returns: { codigo: string | null; razao_social: string | null; nome_fantasia: string | null; cnpj: string | null; papeis: string | null; matriz: string | null; situacao: string | null }[] }
      exportar_plano_contas: { Args: { p_busca?: string; p_situacoes?: string[]; p_tipo?: string }; Returns: { codigo: string | null; nome: string | null; tipo: string | null; conta_principal: string | null; operacao: string | null; taxa: string | null; situacao: string | null }[] }
      exportar_pontos_agua: { Args: { p_busca?: string; p_situacoes?: string[] }; Returns: { codigo: string | null; nome: string | null; ambiente: string | null; tipo_agua: string | null; situacao: string | null }[] }
      exportar_profissionais: { Args: { p_busca?: string; p_situacoes?: string[]; p_grupo?: string; p_funcao?: string }; Returns: { codigo: string | null; nome: string | null; cpf_mascarado: string | null; cargo_principal: string | null; setor: string | null; grupo: string | null; cargo: string | null; matricula: string | null; situacao: string | null }[] }
      exportar_qualificacoes: { Args: { p_situacao?: string }; Returns: { material_codigo: string | null; material_descricao: string | null; fornecedor: string | null; papel: string | null; situacao: string | null; validade: string | null; restricoes: string | null }[] }
      exportar_recebimentos: { Args: { p_situacao?: string }; Returns: { numero: string | null; documento: string | null; data_documento: string | null; fornecedor: string | null; placa: string | null; situacao: string | null; itens: string | null; registrado_em: string | null }[] }
      exportar_regras: { Args: { p_tabela: string; p_situacao?: string }; Returns: { numero: string | null; versao_regra: string | null; material: string | null; tipo_analise: string | null; resumo: string | null; situacao: string | null; cadastrado_em: string | null }[] }
      exportar_remessas: { Args: { p_situacao?: string }; Returns: { remessa: string | null; situacao: string | null; destino: string | null; transportadora: string | null; motivo: string | null; documento: string | null; lote: string | null; material: string | null; endereco: string | null; quantidade: string | null; valor_unitario: string | null; liberado_em: string | null }[] }
      exportar_solicitacoes: { Args: { p_situacao?: string }; Returns: { codigo: string | null; tipo: string | null; prioridade: string | null; situacao: string | null; almoxarifado: string | null; centro_custo: string | null; necessario_em: string | null; referencia: string | null; solicitante: string | null; criado_em: string | null; itens: string | null }[] }
      exportar_valores_lista: { Args: { p_lista: string }; Returns: { codigo: string | null; nome: string | null; ordem: number | null; situacao: string | null }[] }
      ficha_da_devolucao: { Args: { p_id: string }; Returns: Json }
      ficha_da_pesagem: { Args: { p_id: string }; Returns: Json }
      ficha_da_remessa: { Args: { p_id: string }; Returns: Json }
      ficha_da_solicitacao: { Args: { p_id: string }; Returns: Json }
      ficha_do_inventario: { Args: { p_id: string }; Returns: Json }
      ficha_do_lote: { Args: { p_lote: string }; Returns: Json }
      fila_de_pesagem: { Args: never; Returns: { separacao_item_id: string | null; solicitacao: string | null; tipo: string | null; material: string | null; lote: string | null; endereco: string | null; quantidade: number | null; unidade: string | null; pesagem_id: string | null; pesagem: string | null; pesagem_situacao: string | null; versao: number | null; pesado_por: string | null }[] }
      finalizar_pesagem: { Args: { p_id: string; p_versao: number }; Returns: string }
      fornecedor_pode_fornecer: { Args: { p_material: string; p_pessoa: string; p_papel?: string }; Returns: { pode: boolean | null; motivo: string | null; restricoes: string | null }[] }
      gerar_tempo: { Args: { p_estudo: string; p_versao: number; p_tempo: string; p_justificativa: string }; Returns: undefined }
      grupos_do_almoxarifado: { Args: { p_almoxarifado: string }; Returns: { grupo_id: string | null; codigo: string | null; nome: string | null; situacao: string | null; membros: number | null }[] }
      grupos_para_ligar: { Args: never; Returns: { id: string | null; codigo: string | null; nome: string | null }[] }
      guardar_amostra: { Args: { p_lote: string; p_tipo: string; p_categoria: string; p_quantidade: number; p_endereco: string; p_observacao?: string }; Returns: string }
      historico_da_amostra: { Args: { p_amostra: string }; Returns: { em: string | null; tipo: string | null; quantidade: number | null; motivo: string | null; justificativa: string | null; antecipada: boolean | null; assinada: boolean | null; quem: string | null; autorizado_por: string | null }[] }
      historico_da_amostragem: { Args: { p_amostragem: string }; Returns: { em: string | null; passo: string | null; de: string | null; para: string | null; motivo: string | null; assinada: boolean | null; quem: string | null }[] }
      historico_da_analise: { Args: { p_analise: string }; Returns: { em: string | null; passo: string | null; de: string | null; para: string | null; motivo: string | null; valor_anterior: string | null; assinada: boolean | null; quem: string | null }[] }
      historico_da_composicao: { Args: { p_id: string }; Returns: { de: string | null; para: string | null; motivo: string | null; usuario: string | null; em: string | null; assinada: boolean | null }[] }
      historico_da_entrada: { Args: { p_entrada: string }; Returns: { em: string | null; de: string | null; para: string | null; motivo: string | null; assinada: boolean | null; quem: string | null }[] }
      historico_da_estabilidade: { Args: { p_protocolo?: string; p_estudo?: string }; Returns: { passo: string | null; de: string | null; para: string | null; motivo: string | null; assinado: boolean | null; usuario: string | null; em: string | null }[] }
      historico_da_qualificacao: { Args: { p_qualificacao: string }; Returns: { em: string | null; tipo: string | null; situacao: string | null; validade: string | null; restricoes: string | null; texto: string | null; assinada: boolean | null; quem: string | null }[] }
      historico_da_regra: { Args: { p_tabela: string; p_regra: string }; Returns: { em: string | null; de: string | null; para: string | null; motivo: string | null; assinada: boolean | null; quem: string | null }[] }
      historico_de_movimentos: { Args: { p_lote?: string; p_material?: string; p_limite?: number }; Returns: { movimento_id: string | null; codigo: string | null; em: string | null; tipo: string | null; motivo: string | null; lote_id: string | null; numero_interno: string | null; endereco: string | null; sentido: string | null; quantidade: number | null; quem: string | null; observacao: string | null; estornado: boolean | null; estorno_de: string | null }[] }
      historico_do_laudo: { Args: { p_laudo: string }; Returns: { em: string | null; passo: string | null; motivo: string | null; copias: number | null; assinada: boolean | null; quem: string | null }[] }
      historico_do_lote: { Args: { p_lote: string }; Returns: { em: string | null; de: string | null; para: string | null; motivo: string | null; origem: string | null; quem: string | null }[] }
      historico_do_parametro: { Args: { p_chave: string }; Returns: { em: string | null; quem: string | null; antes: string | null; depois: string | null; afrouxou: boolean | null; motivo: string | null }[] }
      historico_do_recebimento: { Args: { p_recebimento: string }; Returns: { em: string | null; de: string | null; para: string | null; motivo: string | null; assinada: boolean | null; quem: string | null }[] }
      inativar_usuario: { Args: { p_usuario_id: string; p_motivo: string }; Returns: undefined }
      incluir_item_remessa: { Args: { p_remessa: string; p_lote: string; p_endereco: string; p_quantidade: number; p_valor_unitario?: number; p_justificativa_fefo?: string }; Returns: string }
      iniciar_separacao: { Args: { p_id: string; p_versao: number }; Returns: string }
      interromper_estudo: { Args: { p_estudo: string; p_versao: number; p_motivo: string }; Returns: undefined }
      itens_da_entrada: { Args: { p_entrada: string }; Returns: { item_id: string | null; ordem: number | null; material_codigo: string | null; material_descricao: string | null; exige_analise: boolean | null; fabricante: string | null; lote_fabricante: string | null; validade: string | null; quantidade: number | null; lote_origem: string | null; lote_numero: string | null; lote_situacao: string | null; endereco: string | null; solicitacao_analise: string | null }[] }
      itens_do_recebimento: { Args: { p_recebimento: string }; Returns: { item_id: string | null; ordem: number | null; material_codigo: string | null; material_descricao: string | null; exige_analise: boolean | null; fabricante: string | null; lote_fabricante: string | null; validade: string | null; quantidade: number | null; quantidade_conferida: number | null; justificativa_divergencia: string | null; lote_numero: string | null; lote_situacao: string | null; endereco: string | null; solicitacao_analise: string | null }[] }
      itens_para_contar: { Args: { p_inventario: string }; Returns: { item_id: string | null; lote: string | null; material: string | null; unidade: string | null; endereco: string | null; contagem_numero: number | null; estado: string | null; pode_contar: boolean | null }[] }
      justificar_item: { Args: { p_item: string; p_justificativa: string }; Returns: undefined }
      justificar_soma_composicao: { Args: { p_id: string; p_versao: number; p_texto: string }; Returns: undefined }
      kb_arquivo_ja_existe: { Args: { p_checksum: string }; Returns: { documento_id: string | null; titulo: string | null; numero: number | null }[] }
      kb_buscar: { Args: { p_consulta: string; p_tipos?: string[]; p_fonte_id?: string; p_limite?: number; p_modulo?: string }; Returns: { trecho_id: string | null; documento_id: string | null; versao_id: string | null; versao_numero: number | null; titulo: string | null; tipo: string | null; origem: string | null; fonte_nome: string | null; caminho: string | null; secao: string | null; pagina: number | null; trecho: string | null; relevancia: number | null; repetido_em: number | null; tipo_arquivo: string | null; modulo: string | null; legenda: string | null }[] }
      kb_buscar_para_ia: { Args: { p_consulta: string; p_limite?: number }; Returns: { trecho_id: string | null; documento_id: string | null; versao_id: string | null; versao_numero: number | null; titulo: string | null; tipo: string | null; origem: string | null; identificacao_oficial: string | null; consultado_em: string | null; situacao_lida: string | null; secao: string | null; pagina: number | null; texto: string | null; relevancia: number | null }[] }
      kb_buscar_regras: { Args: { p_consulta?: string; p_menu?: string; p_tela?: string; p_tipo?: string; p_situacao?: string; p_limite?: number }; Returns: { id: string | null; codigo: string | null; modulo: string | null; menu: string | null; tela: string | null; tipo: string | null; confidencialidade: string | null; gatilho: string | null; condicao: string | null; regra: string | null; efeito: string | null; mensagem: string | null; onde_aplicada: string | null; valores_limites: string | null; excecoes: string | null; quem: string | null; fonte_codigo: string[] | null; situacao_regra: string | null; teste: string[] | null; defeito: string[] | null; norma: string | null; como_deve_ser: string | null; ids_anteriores: string[] | null; sumiu_da_fonte: boolean | null; relevancia: number | null }[] }
      kb_criar_documento: { Args: { p_documento_id: string; p_versao_id: string; p_titulo: string; p_legenda: string; p_tipo: string; p_origem: string; p_confidencialidade: string; p_data_fonte: string; p_identificacao: string; p_consultado_em: string; p_situacao_lida: string; p_caminho: string; p_nome_original: string; p_tipo_arquivo: string; p_tamanho: number; p_checksum: string }; Returns: string }
      kb_criar_fonte: { Args: { p_empresa_id: string; p_nome: string; p_origem: string }; Returns: string }
      kb_gravar_trechos: { Args: { p_empresa_id: string; p_versao_id: string; p_trechos: Json }; Returns: number }
      kb_importacao_estado: { Args: { p_empresa_id: string }; Returns: { documento_id: string | null; fonte_id: string | null; fonte_caminho: string | null; situacao: string | null; numero: number | null; checksum: string | null }[] }
      kb_importar_documento: { Args: { p_empresa_id: string; p_fonte_id: string; p_fonte_caminho: string; p_fonte_ref: string; p_documento_id: string; p_versao_id: string; p_titulo: string; p_tipo: string; p_confidencialidade: string; p_arquivo_caminho: string; p_nome_original: string; p_tipo_arquivo: string; p_tamanho: number; p_checksum: string }; Returns: string }
      kb_importar_regras: { Args: { p_empresa_id: string; p_fonte_id: string; p_fonte_ref: string; p_regras: Json }; Returns: Json }
      kb_marcar_processamento: { Args: { p_empresa_id: string; p_versao_id: string; p_estado: string; p_erro?: string }; Returns: undefined }
      kb_marcar_regras_sumidas: { Args: { p_empresa_id: string; p_fonte_id: string; p_codigos_presentes: string[] }; Returns: number }
      kb_marcar_sumidos: { Args: { p_empresa_id: string; p_fonte_id: string; p_caminhos_presentes: string[] }; Returns: number }
      kb_modulos: { Args: never; Returns: { modulo: string | null; total: number | null }[] }
      kb_nova_versao: { Args: { p_documento_id: string; p_versao_id: string; p_caminho: string; p_nome_original: string; p_tipo_arquivo: string; p_tamanho: number; p_checksum: string; p_motivo: string }; Returns: number }
      kb_registrar_interacao: { Args: { p_empresa_id: string; p_usuario_id: string; p_pergunta: string; p_resposta: string; p_estado: string; p_modelo: string; p_tokens_entrada: number; p_tokens_saida: number; p_fontes: Json }; Returns: string }
      kb_regras_telas: { Args: never; Returns: { menu: string | null; tela: string | null; total: number | null }[] }
      kb_versoes_pendentes: { Args: { p_empresa_id: string; p_limite?: number }; Returns: { versao_id: string | null; documento_id: string | null }[] }
      lancar_volume_pesagem: { Args: { p_pesagem: string; p_lacre: string; p_bruto: number; p_tara: number }; Returns: string }
      laudos_para_etiqueta: { Args: { p_busca?: string }; Returns: { id: string | null; numero: string | null; lote: string | null; lote_fabricante: string | null; material: string | null; decisao: string | null; validade_laudo: string | null; copias: number | null }[] }
      liberar_estudo: { Args: { p_estudo: string; p_versao: number; p_investigacao: string }; Returns: undefined }
      liberar_remessa: { Args: { p_id: string; p_versao: number }; Returns: string }
      liberar_retencao_lote: { Args: { p_lote: string; p_motivo: string; p_situacao_esperada: string }; Returns: undefined }
      ligar_grupo_almoxarifado: { Args: { p_almoxarifado: string; p_grupo: string; p_motivo: string }; Returns: undefined }
      listar_amostragens: { Args: { p_situacao?: string; p_busca?: string; p_atrasadas?: boolean; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; lote: string | null; material: string | null; tipo_analise: string | null; responsavel: string | null; data_inicio: string | null; situacao: string | null; versao: number | null; regra: string | null; atrasada: boolean | null; total: number | null }[] }
      listar_amostras: { Args: { p_situacao?: string; p_tipo?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; lote_numero: string | null; material: string | null; tipo: string | null; categoria: string | null; saldo: number | null; unidade: string | null; endereco: string | null; data_limite: string | null; dias_restantes: number | null; situacao: string | null; versao: number | null; pedidos_pendentes: number | null; total: number | null }[] }
      listar_analises: { Args: { p_situacao?: string; p_busca?: string; p_tipo?: string; p_analista?: string; p_atrasadas?: boolean; p_fora_limite?: boolean; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; lote: string | null; material: string | null; tipo_analise: string | null; analista: string | null; data_inicio: string | null; situacao: string | null; versao: number | null; ensaios: number | null; preenchidos: number | null; fora_limite: boolean | null; atrasada: boolean | null; concluida_em: string | null; total: number | null }[] }
      listar_checklist_modelos: { Args: { p_somente_ativos?: boolean }; Returns: { id: string | null; codigo: string | null; nome: string | null; ativo: boolean | null; perguntas: Json | null }[] }
      listar_composicoes: { Args: { p_situacao?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; versao_composicao: number | null; material_id: string | null; produto: string | null; tipo: string | null; situacao: string | null; versao: number | null; itens: number | null; elaborado_por: string | null; atualizado_em: string | null; total: number | null }[] }
      listar_contas_usuario: { Args: never; Returns: { tipo: string | null; id: string | null; nome: string | null; email: string | null; profissional_id: string | null; cpf: string | null; ativo: boolean | null; situacao: string | null; senha_a_trocar: boolean | null; bloqueado: boolean | null; valida_de: string | null; valida_ate: string | null; na_validade: boolean | null; convite_expira_em: string | null; perfis: Json | null }[] }
      listar_devolucoes: { Args: { p_tipo?: string; p_situacao?: string; p_limite?: number }; Returns: { id: string | null; codigo: string | null; tipo: string | null; situacao: string | null; versao: number | null; solicitacao: string | null; fornecedor: string | null; nota_devolucao: string | null; itens: number | null; registrado_por: string | null; registrado_por_id: string | null; registrado_em: string | null }[] }
      listar_entradas: { Args: { p_situacao?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; tipo: string | null; motivo: string | null; situacao: string | null; versao: number | null; ordem_producao: string | null; justificativa: string | null; itens: number | null; registrado_por: string | null; registrado_em: string | null; parado_horas: number | null; total: number | null }[] }
      listar_estudos: { Args: { p_situacao?: string; p_busca?: string }; Returns: { id: string | null; numero: string | null; situacao: string | null; versao: number | null; lote: string | null; material: string | null; protocolo: string | null; tipo_estudo: string | null; data_inicio: string | null; tempos: number | null; concluidos: number | null; proxima_data: string | null }[] }
      listar_etiquetas_do_lote: { Args: { p_lote: string }; Returns: { via: number | null; situacao: string | null; motivo: string | null; emitida_em: string | null; emitida_por: string | null }[] }
      listar_inspecoes_veiculo: { Args: { p_parecer?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; inspecionado_em: string | null; placa: string | null; condutor: string | null; transportadora: string | null; modelo: string | null; parecer: string | null; vinculada: boolean | null; utilizavel: boolean | null; motivo: string | null; inspecionado_por: string | null; total: number | null }[] }
      listar_inventarios: { Args: { p_situacao?: string; p_limite?: number }; Returns: { id: string | null; codigo: string | null; situacao: string | null; versao: number | null; almoxarifado: string | null; motivo: string | null; data: string | null; itens: number | null; pendentes: number | null; aberto_por: string | null; aberto_por_id: string | null; aberto_em: string | null }[] }
      listar_laudos: { Args: { p_situacao?: string; p_decisao?: string; p_tipo?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; analise: string | null; analise_id: string | null; lote: string | null; material: string | null; tipo_analise: string | null; decisao: string | null; motivo: string | null; validade_laudo: string | null; situacao: string | null; emitido_em: string | null; emitido_por: string | null; versao: number | null; pedido: boolean | null; total: number | null }[] }
      listar_listas: { Args: never; Returns: { chave: string | null; nome: string | null; modulo: string | null; total: number | null; ativos: number | null }[] }
      listar_lotes: { Args: { p_material?: string; p_situacao?: string; p_validade_ate?: string; p_busca?: string; p_somente_vencidos?: boolean; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero_interno: string | null; lote_fabricante: string | null; material_id: string | null; material_codigo: string | null; material_descricao: string | null; validade: string | null; vencido: boolean | null; quantidade_inicial: number | null; unidade: string | null; situacao: string | null; situacao_antes_retencao: string | null; total: number | null }[] }
      listar_motivos_entrada: { Args: { p_somente_ativos?: boolean }; Returns: { id: string | null; codigo: string | null; nome: string | null; tipo_aplicavel: string | null; ativo: boolean | null }[] }
      listar_motivos_saida_amostra: { Args: { p_somente_ativos?: boolean }; Returns: { id: string | null; codigo: string | null; nome: string | null; ativo: boolean | null }[] }
      listar_padroes_referencia: { Args: { p_somente_ativos?: boolean; p_busca?: string }; Returns: { id: string | null; codigo: string | null; nome: string | null; lote: string | null; validade: string | null; fornecedor: string | null; material: string | null; ativo: boolean | null; dias_restantes: number | null; vencido: boolean | null; fornecedor_id: string | null; material_id: string | null }[] }
      listar_parametros: { Args: never; Returns: { chave: string | null; aba: string | null; grupo: string | null; rotulo: string | null; ajuda: string | null; tipo: string | null; minimo: number | null; maximo: number | null; tamanho_max: number | null; obrigatorio: boolean | null; padrao: string | null; valor_rigoroso: string | null; usado_por: string | null; ordem: number | null; valor: string | null; definido: boolean | null; diferente_do_padrao: boolean | null; afrouxou: boolean | null; atualizado_em: string | null }[] }
      listar_pedidos_reanalise: { Args: { p_tipo?: string; p_situacao?: string; p_limite?: number }; Returns: { id: string | null; codigo: string | null; tipo: string | null; situacao: string | null; versao: number | null; lote_id: string | null; numero_interno: string | null; lote_fabricante: string | null; material: string | null; justificativa: string | null; nova_validade_desejada: string | null; resultado: string | null; nova_validade: string | null; motivo_conclusao: string | null; pedido_por: string | null; pedido_por_id: string | null; pedido_em: string | null; concluido_em: string | null }[] }
      listar_perfis: { Args: { p_incluir_inativos?: boolean }; Returns: { id: string | null; nome: string | null; descricao: string | null; ativo: boolean | null; qtd_usuarios: number | null; qtd_funcoes: number | null }[] }
      listar_pesagens: { Args: { p_situacao?: string; p_limite?: number }; Returns: { id: string | null; codigo: string | null; situacao: string | null; versao: number | null; solicitacao: string | null; material: string | null; lote: string | null; balanca: string | null; volumes: number | null; quantidade_separada: number | null; liquido_total: number | null; diferenca_pct: number | null; pesado_por: string | null; pesado_em: string | null; conferido_por: string | null }[] }
      listar_profissionais_sem_conta: { Args: never; Returns: { id: string | null; codigo: string | null; nome: string | null; cpf: string | null }[] }
      listar_protocolos: { Args: { p_situacao?: string; p_material?: string }; Returns: { id: string | null; numero: string | null; versao_protocolo: number | null; material: string | null; material_id: string | null; tipo_estudo: string | null; condicao: string | null; tempos_dias: number[] | null; situacao: string | null; versao: number | null; cadastrado_por: string | null; aprovado_em: string | null }[] }
      listar_qualificacoes: { Args: { p_material?: string; p_pessoa?: string; p_situacao?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { vinculo_id: string | null; qualificacao_id: string | null; material_id: string | null; material_codigo: string | null; material_descricao: string | null; exige_qualificacao: boolean | null; pessoa_id: string | null; pessoa_nome: string | null; papel: string | null; situacao: string | null; validade: string | null; restricoes: string | null; avaliacao_pendente: boolean | null; avaliacao_numero: number | null; avaliado_por: string | null; total: number | null }[] }
      listar_recebimentos: { Args: { p_situacao?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; situacao: string | null; versao: number | null; documento_numero: string | null; documento_data: string | null; fornecedor: string | null; transportadora: string | null; placa: string | null; itens: number | null; registrado_por: string | null; registrado_em: string | null; parado_horas: number | null; total: number | null }[] }
      listar_regras: { Args: { p_tabela: string; p_situacao?: string; p_material?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; numero: string | null; versao_regra: number | null; material: string | null; tipo_analise: string | null; resumo: string | null; situacao: string | null; versao: number | null; cadastrado_por: string | null; parado_horas: number | null; total: number | null }[] }
      listar_remessas: { Args: { p_situacao?: string; p_limite?: number }; Returns: { id: string | null; codigo: string | null; situacao: string | null; versao: number | null; almoxarifado: string | null; destino: string | null; transportadora: string | null; motivo: string | null; documento: string | null; itens: number | null; montado_por: string | null; montado_em: string | null; liberado_em: string | null }[] }
      listar_saldos: { Args: { p_material?: string; p_lote?: string; p_almoxarifado?: string; p_endereco?: string; p_busca?: string; p_limite?: number }; Returns: { lote_id: string | null; numero_interno: string | null; lote_fabricante: string | null; material_id: string | null; material_codigo: string | null; material_descricao: string | null; situacao: string | null; validade: string | null; almoxarifado_id: string | null; almoxarifado_codigo: string | null; endereco_id: string | null; endereco: string | null; quantidade: number | null; unidade: string | null; pode_usar: boolean | null; reservado: number | null; livre: number | null }[] }
      listar_solicitacoes: { Args: { p_situacao?: string; p_tipo?: string; p_busca?: string; p_limite?: number; p_deslocamento?: number }; Returns: { id: string | null; codigo: string | null; tipo: string | null; prioridade: string | null; situacao: string | null; versao: number | null; almoxarifado: string | null; centro_custo: string | null; necessario_em: string | null; referencia: string | null; solicitante: string | null; solicitante_id: string | null; criado_em: string | null; itens: number | null; total: number | null }[] }
      listar_usuarios: { Args: never; Returns: { id: string | null; nome: string | null; email: string | null; ativo: boolean | null; senha_a_trocar: boolean | null; bloqueado: boolean | null; perfis: Json | null }[] }
      listar_valores_lista: { Args: { p_lista: string; p_situacao?: string }; Returns: { id: string | null; lista: string | null; codigo: string | null; nome: string | null; ordem: number | null; ativo: boolean | null; versao: number | null }[] }
      lote_pode_ser_usado: { Args: { p_lote: string }; Returns: { pode: boolean | null; motivo: string | null }[] }
      lotes_para_estudo: { Args: never; Returns: { lote_id: string | null; lote: string | null; material: string | null; material_id: string | null; protocolo_id: string | null; protocolo: string | null; tipo_estudo: string | null }[] }
      manutencoes_exigidas_do_bem: { Args: { p_bem: string }; Returns: { id: string | null; codigo: string | null; nome: string | null }[] }
      marcar_aviso_lido: { Args: { p_aviso_id: string }; Returns: undefined }
      marcar_notificacao_lida: { Args: { p_tipo: string; p_referencia: string; p_versao: string }; Returns: undefined }
      marcar_notificacoes_lidas: { Args: { p_tipo?: string }; Returns: number }
      meu_estado: { Args: never; Returns: { usuario_id: string | null; empresa_id: string | null; nome: string | null; ativo: boolean | null; senha_a_trocar: boolean | null; bloqueado_ate: string | null; situacao_empresa: string | null; teste_ate: string | null; dias_restantes: number | null }[] }
      minha_sessao: { Args: never; Returns: { inatividade_minutos: number | null; aviso_segundos: number | null; renovar_segundos: number | null }[] }
      minhas_notificacoes: { Args: { p_modo?: string; p_tipo?: string; p_gravidade?: string; p_modulo?: string; p_limite?: number; p_deslocamento?: number }; Returns: { tipo: string | null; tipo_rotulo: string | null; modulo: string | null; referencia: string | null; versao: string | null; mensagem: string | null; link: string | null; gravidade: string | null; quando: string | null; lida: boolean | null; total: number | null }[] }
      minhas_permissoes: { Args: never; Returns: { funcao_chave: string | null; consultar: boolean | null; incluir: boolean | null; alterar: boolean | null; excluir: boolean | null; imprimir: boolean | null; consultar_historico: boolean | null }[] }
      mudar_situacao: { Args: { p_tabela: string; p_id: string; p_situacao: string; p_motivo: string }; Returns: undefined }
      mudar_situacao_cadastro: { Args: { p_tabela: string; p_id: string; p_ativo: boolean; p_motivo: string }; Returns: undefined }
      mudar_situacao_valor_lista: { Args: { p_id: string; p_versao: number; p_ativo: boolean; p_motivo: string }; Returns: undefined }
      necessidade_da_composicao: { Args: { p_material: string; p_quantidade: number; p_teores?: Json }; Returns: { material_id: string | null; material: string | null; tipo: string | null; unidade: string | null; quantidade: number | null; aviso: string | null }[] }
      nova_versao_composicao: { Args: { p_id: string; p_motivo: string; p_referencia?: string }; Returns: string }
      nova_versao_protocolo: { Args: { p_protocolo: string; p_versao: number; p_motivo: string }; Returns: string }
      nova_versao_regra: { Args: { p_tabela: string; p_regra: string }; Returns: string }
      onde_e_usado: { Args: { p_material: string }; Returns: { composicao_id: string | null; numero: string | null; versao_composicao: number | null; situacao: string | null; produto: string | null; quantidade: number | null; unidade: string | null; perda_pct: number | null }[] }
      padroes_para_analise: { Args: { p_data?: string }; Returns: { id: string | null; codigo: string | null; nome: string | null; lote: string | null; validade: string | null }[] }
      painel_avaliacoes: { Args: never; Returns: { indicador: string | null; valor: number | null }[] }
      pedidos_da_amostra: { Args: { p_amostra: string }; Returns: { id: string | null; quantidade: number | null; motivo: string | null; justificativa: string | null; situacao: string | null; pedido_por: string | null; pedido_em: string | null; decidido_por: string | null; motivo_recusa: string | null }[] }
      pedir_reanalise: { Args: { p_lote: string; p_tipo: string; p_justificativa: string; p_nova_validade?: string }; Returns: string }
      pedir_saida_antecipada: { Args: { p_amostra: string; p_versao: number; p_quantidade: number; p_motivo: string; p_justificativa: string }; Returns: string }
      pendencias_do_produto: { Args: { p_id: string }; Returns: Json }
      pesagens_do_lote: { Args: { p_lote: string }; Returns: { pesagem_id: string | null; codigo: string | null; situacao: string | null; solicitacao: string | null; balanca: string | null; volumes: number | null; quantidade_separada: number | null; liquido_total: number | null; diferenca_pct: number | null; pesado_por: string | null; pesado_em: string | null; conferido_por: string | null }[] }
      programar_amostragem: { Args: { p_solicitacao: string; p_tipo: string; p_responsavel: string; p_data: string }; Returns: string }
      programar_analise: { Args: { p_solicitacao: string; p_tipo: string; p_analista: string; p_data: string }; Returns: string }
      proximo_passo: { Args: never; Returns: { proximo: string | null; nome: string | null; situacao_empresa: string | null; dias_restantes: number | null }[] }
      reabrir_item_inventario: { Args: { p_item: string; p_motivo: string }; Returns: undefined }
      reabrir_laudo: { Args: { p_laudo: string; p_versao: number; p_motivo: string }; Returns: undefined }
      reagendar_amostragem: { Args: { p_amostragem: string; p_versao: number; p_responsavel: string; p_data: string; p_motivo: string }; Returns: undefined }
      reagendar_analise: { Args: { p_analise: string; p_versao: number; p_analista: string; p_data: string; p_motivo: string }; Returns: undefined }
      reativar_usuario: { Args: { p_usuario_id: string; p_motivo: string }; Returns: undefined }
      recusar_devolucao: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      recusar_entrada: { Args: { p_entrada: string; p_versao: number; p_motivo: string }; Returns: undefined }
      recusar_recebimento: { Args: { p_recebimento: string; p_versao: number; p_motivo: string }; Returns: undefined }
      recusar_saida_antecipada: { Args: { p_pedido: string; p_motivo: string }; Returns: undefined }
      recusar_solicitacao: { Args: { p_id: string; p_versao: number; p_motivo: string }; Returns: undefined }
      registrar_acesso: { Args: { p_email: string; p_evento: string; p_resultado: string; p_ip?: string; p_navegador?: string; p_detalhe?: string }; Returns: number }
      registrar_amostragem: { Args: { p_amostragem: string; p_versao: number; p_retirada_em: string; p_qtd_analise: number; p_qtd_retencao: number; p_qtd_referencia: number; p_qtd_estabilidade: number; p_observacao: string; p_respostas: Json }; Returns: undefined }
      registrar_atividade: { Args: never; Returns: undefined }
      registrar_devolucao: { Args: { p_tipo: string; p_solicitacao: string; p_fornecedor: string; p_nota: string; p_justificativa: string; p_itens: Json }; Returns: string }
      registrar_entrada: { Args: { p_tipo: string; p_motivo: string; p_ordem_producao: string; p_justificativa: string; p_itens: Json }; Returns: string }
      registrar_etiqueta: { Args: { p_laudo: string; p_copias: number }; Returns: Json }
      registrar_impressao: { Args: { p_tabela: string; p_filtros: Json; p_linhas: number }; Returns: undefined }
      registrar_inspecao_veiculo: { Args: { p_modelo: string; p_placa: string; p_condutor: string; p_documento: string; p_transportadora: string; p_respostas: Json; p_observacao?: string }; Returns: { id: string | null; parecer: string | null }[] }
      registrar_recebimento: { Args: { p_fornecedor: string; p_transportadora: string; p_inspecao: string; p_documento_numero: string; p_documento_data: string; p_observacao: string; p_itens: Json }; Returns: string }
      registrar_resultado: { Args: { p_analise: string; p_versao: number; p_ensaio: string; p_resultado: string; p_data: string; p_equipamento: string; p_padrao: string; p_calculo: string; p_teor: number; p_observacao: string; p_motivo?: string }; Returns: undefined }
      registrar_resultado_tempo: { Args: { p_estudo: string; p_resultado: string; p_valor: string }; Returns: string }
      registrar_saida_estoque: { Args: { p_lote: string; p_endereco: string; p_quantidade: number; p_motivo: string; p_observacao?: string }; Returns: string }
      registrar_teor_do_lote: { Args: { p_lote: string; p_numero_laudo: string; p_validade_laudo: string; p_teor: number; p_grau_pureza: number; p_motivo: string }; Returns: string }
      registrar_troca_de_senha: { Args: { p_usuario_id: string; p_ip?: string; p_navegador?: string }; Returns: undefined }
      registros_a_vencer: { Args: { p_dias?: number }; Returns: { material_id: string | null; codigo: string | null; descricao: string | null; registro_anvisa: string | null; registro_validade: string | null; dias_restantes: number | null }[] }
      registros_a_vencer_da_empresa: { Args: never; Returns: { material_id: string | null; codigo: string | null; descricao: string | null; registro_anvisa: string | null; registro_validade: string | null; dias_restantes: number | null }[] }
      regra_vigente: { Args: { p_tabela: string; p_material: string; p_tipo_analise: string }; Returns: { id: string | null; numero: string | null; versao_regra: number | null }[] }
      remover_item_remessa: { Args: { p_item: string }; Returns: undefined }
      remover_linha_da_separacao: { Args: { p_linha: string }; Returns: undefined }
      remover_volume_pesagem: { Args: { p_volume: string }; Returns: undefined }
      respostas_da_inspecao: { Args: { p_inspecao: string }; Returns: { ordem: number | null; pergunta: string | null; obrigatoria: boolean | null; resposta: string | null; observacao: string | null }[] }
      reter_lote: { Args: { p_lote: string; p_motivo: string; p_situacao_esperada: string }; Returns: undefined }
      retirar_grupo_profissional: { Args: { p_profissional: string; p_grupo: string; p_motivo: string }; Returns: undefined }
      salvar_checklist_modelo: { Args: { p_id: string; p_codigo: string; p_nome: string; p_ativo: boolean; p_perguntas: Json; p_motivo?: string }; Returns: string }
      salvar_composicao: { Args: { p_id: string; p_versao: number; p_material: string; p_quantidade_base: number; p_rendimento_min: number; p_rendimento_max: number; p_referencia: string; p_itens: Json }; Returns: string }
      salvar_material: { Args: { p_id: string; p_dados: Json; p_extensao: Json; p_fornecedores: Json; p_motivo: string }; Returns: string }
      salvar_motivo_entrada: { Args: { p_id: string; p_codigo: string; p_nome: string; p_tipo: string; p_ativo: boolean; p_motivo?: string }; Returns: string }
      salvar_motivo_saida_amostra: { Args: { p_id: string; p_codigo: string; p_nome: string; p_ativo: boolean; p_motivo?: string }; Returns: string }
      salvar_padrao_referencia: { Args: { p_id: string; p_codigo: string; p_nome: string; p_lote: string; p_validade: string; p_fornecedor: string; p_material: string; p_ativo: boolean; p_motivo?: string }; Returns: string }
      salvar_parametros: { Args: { p_valores: Json; p_motivo: string; p_lido_em?: string }; Returns: number }
      salvar_pessoa_juridica: { Args: { p_id: string; p_dados: Json; p_enderecos: Json; p_contatos: Json; p_motivo: string }; Returns: string }
      salvar_profissional: { Args: { p_id: string; p_dados: Json; p_ocupacoes: string[]; p_funcoes: string[]; p_principal: string; p_motivo: string }; Returns: string }
      salvar_protocolo: { Args: { p_id: string; p_versao: number; p_material: string; p_tipo_estudo: string; p_condicao: string; p_num_lotes: number; p_criterios: string; p_tempos: number[]; p_ensaios: Json }; Returns: string }
      salvar_regra_amostragem: { Args: { p_id: string; p_versao: number; p_material: string; p_tipo_analise: string; p_criterio: string; p_quantidade: number; p_unidade: string; p_tolerancia: number; p_tipo_tolerancia: string; p_checklist: string; p_utensilios?: string; p_metodo?: string; p_recipiente?: string; p_identificacao?: string; p_precaucoes?: string; p_armazenamento?: string; p_limpeza?: string }; Returns: string }
      salvar_regra_analise: { Args: { p_id: string; p_versao: number; p_material: string; p_tipo_analise: string; p_ensaio: string; p_tipo_resultado: string; p_minimo: number; p_maximo: number; p_unidade: string; p_exige_teor: boolean; p_metodo?: string }; Returns: string }
      salvar_solicitacao: { Args: { p_id: string; p_versao: number; p_tipo: string; p_prioridade: string; p_almoxarifado: string; p_centro_custo: string; p_necessario_em: string; p_referencia: string; p_observacao: string; p_itens: Json }; Returns: string }
      salvar_valor_lista: { Args: { p_id: string; p_lista: string; p_codigo: string; p_nome: string; p_ordem: number; p_versao: number; p_motivo?: string }; Returns: string }
      separar_item: { Args: { p_separacao: string; p_item: string; p_lote: string; p_endereco: string; p_quantidade: number; p_justificativa?: string }; Returns: string }
      setor_permitido: { Args: { p_local: string }; Returns: boolean }
      setores_do_perfil: { Args: { p_perfil_id: string }; Returns: { abrangencia: string | null; locais: string[] | null }[] }
      sobras_da_solicitacao: { Args: { p_solicitacao: string }; Returns: { lote_id: string | null; numero_interno: string | null; material: string | null; unidade: string | null; entregue: number | null; devolvido: number | null; pode_devolver: number | null }[] }
      solicitacoes_para_amostragem: { Args: never; Returns: { id: string | null; lote: string | null; lote_fabricante: string | null; material: string | null; situacao: string | null; aberta_em: string | null; tipos_programados: string | null }[] }
      solicitacoes_para_analise: { Args: never; Returns: { id: string | null; lote: string | null; lote_fabricante: string | null; material: string | null; tipo_analise: string | null; concluida_em: string | null }[] }
      sugerir_lotes: { Args: { p_item: string }; Returns: { lote_id: string | null; numero_interno: string | null; lote_fabricante: string | null; validade: string | null; endereco_id: string | null; endereco: string | null; livre: number | null; ordem: number | null }[] }
      teores_do_lote: { Args: { p_lote: string }; Returns: Json }
      transferir_estoque: { Args: { p_lote: string; p_origem: string; p_destino: string; p_quantidade: number; p_motivo: string; p_observacao?: string }; Returns: string }
      trocar_perfil_usuario: { Args: { p_usuario_id: string; p_perfil_ids: string[]; p_motivo: string }; Returns: undefined }
      usos_cadastro: { Args: { p_tabela: string; p_id: string }; Returns: number }
      usos_cadastros: { Args: { p_tabela: string; p_ids: string[] }; Returns: { registro_id: string | null; usos: number | null }[] }
      usos_pessoa_juridica: { Args: { p_id: string }; Returns: number }
      valor_do_parametro: { Args: { p_chave: string }; Returns: string }
      valores_ativos_da_lista: { Args: { p_lista: string; p_incluir?: string }; Returns: { id: string | null; codigo: string | null; nome: string | null; ativo: boolean | null }[] }
      verificar_amostragem: { Args: { p_amostragem: string; p_versao: number }; Returns: undefined }
      vinculos_do_usuario: { Args: { p_usuario_id: string }; Returns: { perfil_id: string | null; nome: string | null; perfil_ativo: boolean | null }[] }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Tabelas = Database['ilab']['Tables'];
export type Funcoes = Database['ilab']['Functions'];
