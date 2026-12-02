import { describe, expect, it } from 'vitest';
import writeExcelFile from 'write-excel-file/node';
import { construirPlanAsignacion } from '../src/lib/asignaciones';
import { columnasExcel, construirDatosExcel } from '../src/lib/excel-asignaciones';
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

describe('exportación a Excel de S-13_S', () => {
  const plan = construirPlanAsignacion(
    [
      visita(1, '2026-02-10', 'P1', 'A-I'),
      visita(2, '2026-03-05', 'P2', 'A-I'),
      visita(3, '2026-01-15', 'P3', 'A-K', 2),
    ],
    '2026-02-01',
    '2026-03-31',
  );

  it('respeta el orden de territorios y bloques del plan', () => {
    const datos = construirDatosExcel(plan);

    expect(datos).toHaveLength(2 + plan.filas.length * 2);
    expect(datos[0][0]).toMatchObject({ value: 'Número de Territorio' });
    expect(datos[0][1]).toMatchObject({ value: 'Última fecha completado' });
    expect(datos[1][2]).toMatchObject({ value: 'Fecha que se asignó' });
    expect(datos[1][3]).toMatchObject({ value: 'Fecha que se completó' });

    const primeraFila = datos[2];
    expect(primeraFila[0]).toMatchObject({ value: plan.filas[0].numero });
    expect(primeraFila[1]).toMatchObject({ value: plan.filas[0].ultimaTexto });
    expect(primeraFila[2]).toMatchObject({ value: 'P1' });
    expect(primeraFila[3]).toBeNull();
    expect(datos[3][2]).toMatchObject({ value: '10/02/2026' });
    expect(datos[3][3]).toMatchObject({ value: '10/02/2026' });

    expect(primeraFila).toHaveLength(2 + plan.nBloques * 2);
  });

  it('genera un archivo .xlsx válido', async () => {
    const buffer = await writeExcelFile(construirDatosExcel(plan), {
      sheet: 'S-13_S',
      columns: columnasExcel(plan),
      showGridLines: false,
    }).toBuffer();

    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 2).toString()).toBe('PK');
  });
});
