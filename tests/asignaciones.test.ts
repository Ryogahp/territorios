import { describe, expect, it } from 'vitest';
import {
  construirBloques,
  construirPlanAsignacion,
  FECHA_COMPLETADO_POR_DEFECTO,
  ultimaFechaCompletado,
} from '../src/lib/asignaciones';
import { formatearFecha } from '../src/lib/fechas';
import { TERRITORIOS } from '../src/lib/territorios';
import type { Visita } from '../src/lib/types';

function visita(
  id: number,
  fecha: string,
  persona: string,
  cuadras: string[] | string,
  territorio_id = 1,
): Visita {
  return {
    id,
    fecha,
    persona,
    turno: 'Mañana',
    cantidad_personas: 1,
    territorio_id,
    cuadras,
  };
}

describe('cálculo de asignaciones', () => {
  it('cierra una ronda cuando se cubren todas las cuadras', () => {
    const bloques = construirBloques(
      [
        visita(1, '2026-01-01', 'P1', ['A']),
        visita(2, '2026-01-02', 'P1', ['B']),
        visita(3, '2026-01-03', 'P2', ['A']),
      ],
      ['A', 'B'],
    );

    expect(bloques).toEqual([
      { persona: 'P1', inicio: '2026-01-01', fin: '2026-01-02' },
      { persona: 'P2', inicio: '2026-01-03', fin: '2026-01-03' },
    ]);
  });

  it('ordena las visitas por fecha antes de agrupar', () => {
    const bloques = construirBloques(
      [
        visita(2, '2026-01-02', 'P1', ['B']),
        visita(1, '2026-01-01', 'P1', ['A']),
      ],
      ['A', 'B'],
    );

    expect(bloques).toEqual([{ persona: 'P1', inicio: '2026-01-01', fin: '2026-01-02' }]);
  });

  it('calcula la última fecha en la que se completó el territorio', () => {
    expect(
      ultimaFechaCompletado(
        [
          visita(1, '2025-12-01', 'P1', ['A']),
          visita(2, '2025-12-02', 'P2', ['B']),
          visita(3, '2025-12-03', 'P3', ['A']),
        ],
        ['A', 'B'],
      ),
    ).toBe('2025-12-03');

    expect(ultimaFechaCompletado([visita(1, '2025-12-01', 'P1', ['A'])], ['A', 'B'])).toBe('');
  });

  it('construye el plan en el orden de los territorios y solo con visitas del rango', () => {
    const plan = construirPlanAsignacion(
      [
        visita(1, '2026-02-10', 'P1', 'A-I'),
        visita(2, '2026-04-10', 'Fuera de rango', 'A-I'),
        visita(3, '2026-01-15', 'P2', 'A-K', 2),
      ],
      '2026-02-01',
      '2026-02-28',
    );

    expect(plan.nBloques).toBeGreaterThanOrEqual(4);
    expect(plan.filas).toHaveLength(TERRITORIOS.length);
    expect(plan.filas.map((fila) => fila.numero)).toEqual(
      TERRITORIOS.map((territorio) => territorio.numero),
    );

    const territorio1 = plan.filas[0];
    expect(territorio1.bloques[0]).toEqual({
      persona: 'P1',
      inicio: '2026-02-10',
      fin: '2026-02-10',
    });
    expect(territorio1.bloques.slice(1).every((bloque) => bloque === null)).toBe(true);

    expect(plan.filas[1].bloques[0]).toBeNull();
    expect(plan.filas[1].ultimaTexto).toBe(formatearFecha('2026-01-15'));
  });

  it('muestra la fecha por defecto cuando no hay completados anteriores', () => {
    const plan = construirPlanAsignacion([], '2026-02-01', '2026-02-28');

    expect(plan.filas[0].ultimaTexto).toBe(formatearFecha(FECHA_COMPLETADO_POR_DEFECTO));
  });
});
