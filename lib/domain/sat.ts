// SAT catalogs (CFDI 4.0) used for customer fiscal profiles.

export const TAX_REGIMES = [
  ["601", "General de Ley Personas Morales"],
  ["603", "Personas Morales con Fines no Lucrativos"],
  ["605", "Sueldos y Salarios e Ingresos Asimilados a Salarios"],
  ["606", "Arrendamiento"],
  ["607", "Régimen de Enajenación o Adquisición de Bienes"],
  ["608", "Demás ingresos"],
  ["610", "Residentes en el Extranjero sin Establecimiento Permanente en México"],
  ["611", "Ingresos por Dividendos (socios y accionistas)"],
  ["612", "Personas Físicas con Actividades Empresariales y Profesionales"],
  ["614", "Ingresos por intereses"],
  ["615", "Régimen de los ingresos por obtención de premios"],
  ["616", "Sin obligaciones fiscales"],
  ["620", "Sociedades Cooperativas de Producción que optan por diferir sus ingresos"],
  ["621", "Incorporación Fiscal"],
  ["622", "Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras"],
  ["623", "Opcional para Grupos de Sociedades"],
  ["624", "Coordinados"],
  ["625", "Actividades Empresariales con ingresos a través de Plataformas Tecnológicas"],
  ["626", "Régimen Simplificado de Confianza"],
] as const;

export const CFDI_USES = [
  ["G01", "Adquisición de mercancías"],
  ["G02", "Devoluciones, descuentos o bonificaciones"],
  ["G03", "Gastos en general"],
  ["I01", "Construcciones"],
  ["I02", "Mobiliario y equipo de oficina por inversiones"],
  ["I03", "Equipo de transporte"],
  ["I04", "Equipo de cómputo y accesorios"],
  ["I05", "Dados, troqueles, moldes, matrices y herramental"],
  ["I06", "Comunicaciones telefónicas"],
  ["I07", "Comunicaciones satelitales"],
  ["I08", "Otra maquinaria y equipo"],
  ["D01", "Honorarios médicos, dentales y gastos hospitalarios"],
  ["D02", "Gastos médicos por incapacidad o discapacidad"],
  ["D03", "Gastos funerales"],
  ["D04", "Donativos"],
  ["D05", "Intereses reales por créditos hipotecarios (casa habitación)"],
  ["D06", "Aportaciones voluntarias al SAR"],
  ["D07", "Primas por seguros de gastos médicos"],
  ["D08", "Gastos de transportación escolar obligatoria"],
  ["D09", "Depósitos en cuentas para el ahorro, primas de pensiones"],
  ["D10", "Pagos por servicios educativos (colegiaturas)"],
  ["S01", "Sin efectos fiscales"],
  ["CP01", "Pagos"],
  ["CN01", "Nómina"],
] as const;

export const TAX_REGIME_CODES = TAX_REGIMES.map(([c]) => c) as unknown as [string, ...string[]];
export const CFDI_USE_CODES = CFDI_USES.map(([c]) => c) as unknown as [string, ...string[]];

export const RFC_REGEX = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;
/** RFC for "público en general". */
export const RFC_GENERIC = "XAXX010101000";

export function taxRegimeLabel(code: string): string {
  return TAX_REGIMES.find(([c]) => c === code)?.[1] ?? code;
}
export function cfdiUseLabel(code: string): string {
  return CFDI_USES.find(([c]) => c === code)?.[1] ?? code;
}
