import type { CellObject, Row, SheetData } from 'write-excel-file/browser';
import type { PlanAsignacion } from './asignaciones';
import { formatearFecha } from './fechas';

const ESTILO_BASE: Partial<CellObject> = {
  align: 'center',
  alignVertical: 'center',
  borderColor: '#CBD5E1',
  borderStyle: 'thin',
  wrap: true,
};

const ESTILO_ENCABEZADO: Partial<CellObject> = {
  ...ESTILO_BASE,
  fontWeight: 'bold',
  backgroundColor: '#336B87',
  textColor: '#FFFFFF',
};

const ESTILO_NUMERO: Partial<CellObject> = {
  ...ESTILO_BASE,
  fontWeight: 'bold',
  backgroundColor: '#D7E5F0',
};

const ESTILO_ULTIMA: Partial<CellObject> = {
  ...ESTILO_BASE,
  backgroundColor: '#F8FAFC',
};

const ESTILO_PERSONA: Partial<CellObject> = {
  ...ESTILO_BASE,
  fontWeight: 'bold',
};

const ESTILO_FECHA: Partial<CellObject> = {
  ...ESTILO_BASE,
  fontSize: 10,
};

const ESTILO_VACIO: Partial<CellObject> = {
  ...ESTILO_BASE,
  textColor: '#94A3B8',
};

function celdaExcel(valor: string | number, estilo: Partial<CellObject>): CellObject {
  return { value: valor, ...ESTILO_BASE, ...estilo };
}

/**
 * Convierte el plan en las mismas dos filas por territorio que muestra la tabla.
 * El orden de territorios y bloques es el del plan recibido.
 */
export function construirDatosExcel(plan: PlanAsignacion): SheetData {
  const filaEncabezadoNombres: Row = [
    celdaExcel('Número de Territorio', { ...ESTILO_ENCABEZADO, rowSpan: 2 }),
    celdaExcel('Última fecha completado', { ...ESTILO_ENCABEZADO, rowSpan: 2 }),
  ];
  const filaEncabezadoFechas: Row = [null, null];

  for (let indice = 0; indice < plan.nBloques; indice++) {
    filaEncabezadoNombres.push(
      celdaExcel('Asignado a', { ...ESTILO_ENCABEZADO, columnSpan: 2 }),
      null,
    );
    filaEncabezadoFechas.push(
      celdaExcel('Fecha que se asignó', ESTILO_ENCABEZADO),
      celdaExcel('Fecha que se completó', ESTILO_ENCABEZADO),
    );
  }

  const datos: SheetData = [filaEncabezadoNombres, filaEncabezadoFechas];

  for (const fila of plan.filas) {
    const filaNombres: Row = [
      celdaExcel(fila.numero, { ...ESTILO_NUMERO, rowSpan: 2 }),
      celdaExcel(fila.ultimaTexto, { ...ESTILO_ULTIMA, rowSpan: 2 }),
    ];
    const filaFechas: Row = [null, null];

    for (let indice = 0; indice < plan.nBloques; indice++) {
      const bloque = fila.bloques[indice];

      if (!bloque) {
        filaNombres.push(celdaExcel('—', { ...ESTILO_VACIO, columnSpan: 2 }), null);
        filaFechas.push(celdaExcel('—', { ...ESTILO_VACIO, columnSpan: 2 }), null);
        continue;
      }

      filaNombres.push(celdaExcel(bloque.persona, { ...ESTILO_PERSONA, columnSpan: 2 }), null);
      filaFechas.push(
        celdaExcel(formatearFecha(bloque.inicio), ESTILO_FECHA),
        celdaExcel(
          bloque.fin ? formatearFecha(bloque.fin) : '—',
          bloque.fin ? ESTILO_FECHA : ESTILO_VACIO,
        ),
      );
    }

    datos.push(filaNombres, filaFechas);
  }

  return datos;
}

export function columnasExcel(plan: PlanAsignacion): Array<{ width: number }> {
  return Array.from({ length: 2 + plan.nBloques * 2 }, (_, indice) => ({
    width: indice === 0 ? 12 : indice === 1 ? 18 : 14,
  }));
}
