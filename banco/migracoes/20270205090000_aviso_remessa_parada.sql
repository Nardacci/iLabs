-- NÃO APLICADA (aguarda "Autorizo aplicar" do responsável).
-- Migração 61: aviso da Central de Notificações para remessa aberta parada (Estoque, E6).
-- Reaproveita o parâmetro `horas_aviso_recebimento_parado` (padrão 24), o mesmo da entrada e do recebimento parados:
-- um só prazo para "fila do Estoque que não anda", em vez de um parâmetro por tela. Nenhuma tabela nova.
-- Remessa aberta há mais de 1x o prazo sem mudança: atenção; mais de 2x: crítico. Calculado do dado na hora.
-- A calibração da balança NÃO entra aqui: é cadastro do módulo Produção (ficha 14a); o gancho
-- `ilab_interno.balanca_calibrada` e o parâmetro `pesagem_exige_calibracao_valida` já esperam por ela.

create function ilab_interno.avisos_remessa_parada(p_empresa uuid)
returns table (referencia text, versao text, mensagem text, link text, gravidade text, quando date)
language plpgsql stable security definer set search_path = '' as $$
declare v_horas integer := greatest(ilab_interno.valor_do_parametro(p_empresa, 'horas_aviso_recebimento_parado')::integer, 1);
begin
  return query
    select r.id::text, r.versao::text,
           'A remessa ' || r.codigo || ' está aberta e sem andamento há ' ||
             (extract(epoch from now() - coalesce(r.atualizado_em, r.montado_em)) / 3600)::integer || ' hora(s).',
           'estoque/remessa',
           case when now() - coalesce(r.atualizado_em, r.montado_em) > make_interval(hours => v_horas * 2) then 'critico' else 'atencao' end,
           (coalesce(r.atualizado_em, r.montado_em) at time zone 'America/Sao_Paulo')::date
      from ilab.remessas r
     where r.empresa_id = p_empresa and r.situacao = 'aberta'
       and coalesce(r.atualizado_em, r.montado_em) < now() - make_interval(hours => v_horas);
end $$;
revoke execute on function ilab_interno.avisos_remessa_parada(uuid) from public, anon, authenticated;

insert into ilab.notificacao_tipos (chave, modulo, rotulo, descricao, funcao_destino, acao_destino, fonte, ordem) values
  ('remessa_parada', 'Estoque', 'Remessa aberta parada',
   'Remessa montada que não é liberada nem cancelada além do prazo definido em Configuração (reserva saldo enquanto fica aberta).',
   'estoque.remessa', 'consultar', 'avisos_remessa_parada', 75);

notify pgrst, 'reload schema';
