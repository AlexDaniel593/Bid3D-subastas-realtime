import 'reflect-metadata';
import { jest } from '@jest/globals';
import { EventosService } from '../src/eventos/eventos.service';

describe('Reconstrucción de calendario BullMQ', () => {
  test('reconstruye inicio y cierre desde PostgreSQL después de un reinicio', async () => {
    const start = new Date(Date.now() + 60000),
      end = new Date(Date.now() + 120000);
    const rows = [
      {
        id_subasta: 'programada',
        estado_subasta: 'PROGRAMADA',
        fecha_inicio: start,
        fecha_fin_programada: end,
      },
      {
        id_subasta: 'activa',
        estado_subasta: 'ACTIVA',
        fecha_inicio: start,
        fecha_fin_programada: end,
      },
    ];
    const db = { query: jest.fn<() => Promise<any>>().mockResolvedValue({ rows }) };
    const queue = { add: jest.fn<() => Promise<any>>().mockResolvedValue({}) };
    const events = new EventosService({} as any, db as any, {} as any, {} as any);
    (events as any).queue = queue;
    await (events as any).procesar();
    expect(queue.add).toHaveBeenCalledWith(
      'avanzar',
      { id: 'programada' },
      expect.objectContaining({ jobId: `programada-${+start}`, attempts: 5 }),
    );
    expect(queue.add).toHaveBeenCalledWith(
      'avanzar',
      { id: 'activa' },
      expect.objectContaining({ jobId: `activa-${+end}`, attempts: 5 }),
    );
    queue.add.mockClear();
    await (events as any).procesar();
    expect(queue.add).toHaveBeenCalledTimes(2);
  });
});
