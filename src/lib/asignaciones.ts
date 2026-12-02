import { expandirCuadras } from './cuadras';
import { formatearFecha } from './fechas';
import { TERRITORIOS } from './territorios';
import type { Visita } from './types';

export interface BloqueAsignacion {
  persona: string;
  inicio: string;
  /** Vacío cuando la persona no llegó a completar el territorio. */
  fin: string;
}

/** Fecha que se muestra cuando un territorio no tiene un completado anterior. */
export const FECHA_COMPLETADO_POR_DEFECTO = '2026-05-30';

export interface FilaPlanAsignacion {
  numero: number;
  ultimaTexto: string;
  /** Un bloque por ronda; `null` cuando la ronda no existe. */
  bloques: Array<BloqueAsignacion | null>;
}

export interface PlanAsignacion {
  nBloques: number;
  filas: FilaPlanAsignacion[];
}

/**
 * Agrupa las visitas de un territorio en rondas.
 *
 * Una ronda termina cuando las cuadras acumuladas cubren todas las letras del
 * territorio; la siguiente visita inicia una ronda nueva. Dentro de cada ronda
 * se genera un bloque por persona.
 */
export function construirBloques(visitas: Visita[], letras: string[]): BloqueAsignacion[] {
  const todas = new Set(letras);
  const ordenadas = [...visitas].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const rondas: Visita[][] = [];
  let rondaActual: Visita[] = [];
  const acumulado = new Set<string>();

  for (const visita of ordenadas) {
    rondaActual.push(visita);
    expandirCuadras(visita.cuadras).forEach((letra) => acumulado.add(letra));

    const cubreTodo = [...todas].every((letra) => acumulado.has(letra));
    if (cubreTodo) {
      rondas.push(rondaActual);
      rondaActual = [];
      acumulado.clear();
    }
  }
  if (rondaActual.length > 0) rondas.push(rondaActual);

  const bloques: BloqueAsignacion[] = [];

  rondas.forEach((ronda, indiceRonda) => {
    const porPersona = new Map<string, Visita[]>();
    for (const visita of ronda) {
      const visitasPersona = porPersona.get(visita.persona);
      if (visitasPersona) {
        visitasPersona.push(visita);
      } else {
        porPersona.set(visita.persona, [visita]);
      }
    }

    const esUltimaRonda = indiceRonda === rondas.length - 1;
    let indicePersona = 0;

    for (const [persona, visitasPersona] of porPersona) {
      const inicio = visitasPersona[0].fecha;
      const acumuladoPersona = new Set<string>();
      let completado = '';

      for (const visita of visitasPersona) {
        expandirCuadras(visita.cuadras).forEach((letra) => acumuladoPersona.add(letra));
        if ([...todas].every((letra) => acumuladoPersona.has(letra))) {
          completado = visita.fecha;
        }
      }

      let fin = completado;
      if (!fin && esUltimaRonda && indicePersona === porPersona.size - 1) {
        // Bloque vigente: la última persona de la ronda en curso muestra hasta
        // la última fecha en la que trabajó, aunque le falten cuadras.
        fin = visitasPersona[visitasPersona.length - 1].fecha;
      }

      bloques.push({ persona, inicio, fin });
      indicePersona++;
    }
  });

  return bloques;
}

/**
 * Última fecha en la que las visitas anteriores al rango completaron todas las
 * cuadras del territorio. Devuelve una cadena vacía si nunca se completó.
 */
export function ultimaFechaCompletado(visitasPrevias: Visita[], letras: string[]): string {
  const todas = new Set(letras);
  const acumulado = new Set<string>();
  let ultima = '';

  for (const visita of [...visitasPrevias].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    expandirCuadras(visita.cuadras).forEach((letra) => acumulado.add(letra));
    if ([...todas].every((letra) => acumulado.has(letra))) {
      ultima = visita.fecha;
    }
  }

  return ultima;
}

/**
 * Construye el plan que se muestra en la pestaña S-13_S.
 *
 * Los territorios se mantienen en el orden de `TERRITORIOS` y los bloques
 * conservan el orden cronológico de las visitas.
 */
export function construirPlanAsignacion(
  visitas: Visita[],
  desde: string,
  hasta: string,
): PlanAsignacion {
  const bloquesPorTerritorio = new Map<number, BloqueAsignacion[]>();
  TERRITORIOS.forEach((territorio) => {
    const enRango = visitas.filter(
      (visita) =>
        visita.territorio_id === territorio.numero && visita.fecha >= desde && visita.fecha <= hasta,
    );
    bloquesPorTerritorio.set(territorio.numero, construirBloques(enRango, territorio.letras));
  });

  const nBloques = Math.max(
    4,
    ...[...bloquesPorTerritorio.values()].map((bloques) => bloques.length),
  );

  const filas = TERRITORIOS.map((territorio) => {
    const bloques = bloquesPorTerritorio.get(territorio.numero) ?? [];
    const visitasPrevias = visitas.filter(
      (visita) => visita.territorio_id === territorio.numero && visita.fecha < desde,
    );
    const ultima = ultimaFechaCompletado(visitasPrevias, territorio.letras);
    const ultimaTexto = ultima
      ? formatearFecha(ultima)
      : formatearFecha(FECHA_COMPLETADO_POR_DEFECTO);

    return {
      numero: territorio.numero,
      ultimaTexto,
      bloques: Array.from({ length: nBloques }, (_, indice) => bloques[indice] ?? null),
    };
  });

  return { nBloques, filas };
}
