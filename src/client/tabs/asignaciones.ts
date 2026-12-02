import { construirPlanAsignacion } from '../../lib/asignaciones';
import { columnasExcel, construirDatosExcel } from '../../lib/excel-asignaciones';
import { formatearFecha, mesISO, primerDiaMes, sumarMeses, ultimoDiaMes } from '../../lib/fechas';
import type { Visita } from '../../lib/types';
import { escaparHtml, mostrarMensaje, porId } from '../dom';
import { suscribir, type EstadoVisitas } from '../store';

const tabla = porId<HTMLDivElement>('tablaAsignaciones');
const mesInicioInput = porId<HTMLInputElement>('mesInicio');
const mesFinInput = porId<HTMLInputElement>('mesFin');
const mensaje = porId<HTMLParagraphElement>('asignacionesMessage');
const exportarBtn = porId<HTMLButtonElement>('exportarAsignaciones');

let visitas: Visita[] = [];

function celdaVacia(): string {
  return '<span class="text-ink-subtle">&mdash;</span>';
}

function render(): void {
  const inicio = mesInicioInput.value;
  const fin = mesFinInput.value;
  if (!inicio || !fin) return;

  const [mesDesde, mesHasta] = inicio <= fin ? [inicio, fin] : [fin, inicio];
  const desde = primerDiaMes(mesDesde);
  const hasta = ultimoDiaMes(mesHasta);
  const plan = construirPlanAsignacion(visitas, desde, hasta);

  const filas = plan.filas
    .map((fila) => {
      const filaNombres: string[] = [];
      const filaFechas: string[] = [];

      for (let indice = 0; indice < plan.nBloques; indice++) {
        const bloque = fila.bloques[indice];
        const separador = indice > 0 ? ' border-l-2 border-black' : '';

        if (!bloque) {
          filaNombres.push(
            `<td colspan="2" class="border-b border-line px-2 py-1 text-center${separador}">${celdaVacia()}</td>`,
          );
          filaFechas.push(
            `<td colspan="2" class="border-b border-line px-2 py-1 text-center${separador}">${celdaVacia()}</td>`,
          );
          continue;
        }

        filaNombres.push(
          `<td colspan="2" class="border-b border-line px-2 py-1 text-center font-medium text-sm${separador}">${escaparHtml(bloque.persona)}</td>`,
        );
        filaFechas.push(
          `<td class="border-b border-line px-2 py-1 text-xs text-center whitespace-nowrap${separador}">${formatearFecha(bloque.inicio)}</td>` +
            `<td class="border-b border-line px-2 py-1 text-xs text-center whitespace-nowrap">${
              bloque.fin ? formatearFecha(bloque.fin) : celdaVacia()
            }</td>`,
        );
      }

      return `
      <tr>
        <td rowspan="2" class="border-b border-line px-2 py-1 font-semibold text-center text-slate-800 bg-gradient-to-r from-[#d7e5f0] to-[#b9d4e6]">${fila.numero}</td>
        <td rowspan="2" class="border-b border-line px-2 py-1 text-xs text-center bg-surface-2">${fila.ultimaTexto}</td>
        ${filaNombres.join('')}
      </tr>
      <tr>${filaFechas.join('')}</tr>`;
    })
    .join('');

  const encabezadoNombres: string[] = [];
  const encabezadoFechas: string[] = [];

  for (let indice = 0; indice < plan.nBloques; indice++) {
    const separador = indice > 0 ? ' border-l-2 border-black' : '';
    encabezadoNombres.push(
      `<th colspan="2" class="px-2 py-1 bg-stone text-white${separador}">Asignado a</th>`,
    );
    encabezadoFechas.push(
      `<th class="px-2 py-1 bg-stone text-white text-[11px] font-normal${separador}">Fecha que se asignó</th>` +
        `<th class="px-2 py-1 bg-stone text-white text-[11px] font-normal">Fecha que se completó</th>`,
    );
  }

  tabla.innerHTML = `
    <table class="w-full border-collapse text-sm">
      <thead>
        <tr>
          <th rowspan="2" class="px-2 py-2 bg-stone text-white min-w-[80px]">Número<br>de Territorio</th>
          <th rowspan="2" class="px-2 py-2 bg-stone text-white text-xs font-medium min-w-[100px]">Última fecha<br>completado</th>
          ${encabezadoNombres.join('')}
        </tr>
        <tr>${encabezadoFechas.join('')}</tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>`;
}

async function exportar(): Promise<void> {
  const inicio = mesInicioInput.value;
  const fin = mesFinInput.value;
  if (!inicio || !fin) {
    mostrarMensaje(mensaje, 'Selecciona el mes de inicio y el mes de fin.', 'error');
    return;
  }

  const [mesDesde, mesHasta] = inicio <= fin ? [inicio, fin] : [fin, inicio];
  const plan = construirPlanAsignacion(visitas, primerDiaMes(mesDesde), ultimoDiaMes(mesHasta));

  const textoBoton = exportarBtn.textContent;
  exportarBtn.disabled = true;
  exportarBtn.textContent = 'Generando…';

  try {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    await writeExcelFile(construirDatosExcel(plan), {
      sheet: 'S-13_S',
      columns: columnasExcel(plan),
      showGridLines: false,
    }).toFile(`S-13_S_${mesDesde}_${mesHasta}.xlsx`);
    mostrarMensaje(mensaje, 'Excel exportado correctamente.', 'exito');
  } catch (error) {
    const detalle = error instanceof Error ? error.message : String(error);
    mostrarMensaje(mensaje, `No se pudo exportar el Excel: ${detalle}`, 'error');
  } finally {
    exportarBtn.disabled = false;
    exportarBtn.textContent = textoBoton;
  }
}

function renderEstado(estado: EstadoVisitas): void {
  if (estado.error) {
    mostrarMensaje(mensaje, `No se pudo cargar el plan: ${estado.error}`, 'error');
    exportarBtn.disabled = true;
  } else if (!estado.cargado) {
    mostrarMensaje(mensaje, 'Cargando plan de asignación…', 'info');
    tabla.innerHTML = '';
    exportarBtn.disabled = true;
    return;
  } else {
    mostrarMensaje(mensaje, '', 'info');
    exportarBtn.disabled = false;
  }

  visitas = estado.visitas;
  render();
}

mesFinInput.value = mesISO(new Date());
mesInicioInput.value = sumarMeses(mesFinInput.value, -3);

mesInicioInput.addEventListener('change', render);
mesFinInput.addEventListener('change', render);
exportarBtn.addEventListener('click', exportar);
suscribir(renderEstado);
