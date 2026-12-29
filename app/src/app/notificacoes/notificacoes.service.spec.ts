import { TestBed } from '@angular/core/testing';
import { comBancoFalso } from '../../testing/apoio';
import { ErroDoBanco } from '../compartilhado/dados/banco';
import { NotificacoesService } from './notificacoes.service';

describe('contagem do sino', () => {
  it('guarda o que o banco devolveu e mostra 99+ acima de 99', async () => {
    const banco = comBancoFalso();
    banco.respostas['contar_notificacoes'] = [{ nao_lidas: 120, pendencias: 130, criticas: 4 }];
    const s = TestBed.inject(NotificacoesService);
    await s.atualizar();
    expect(s.contagem()).toEqual({ naoLidas: 120, pendencias: 130, criticas: 4 });
    expect(s.rotulo()).toBe('99+');
  });

  it('uma falha não derruba nada e mantém o número anterior', async () => {
    const banco = comBancoFalso();
    banco.respostas['contar_notificacoes'] = [{ nao_lidas: 3, pendencias: 3, criticas: 0 }];
    const s = TestBed.inject(NotificacoesService);
    await s.atualizar();
    vi.spyOn(banco, 'rpc').mockRejectedValue(new ErroDoBanco('Sem permissão.'));
    await s.atualizar();
    expect(s.contagem().naoLidas).toBe(3);
    expect(s.rotulo()).toBe('3');
  });
});
