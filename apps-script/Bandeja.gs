// ALEX OS 1.1 — vista de solo lectura. No modifica ni crea registros.
function consultarBandeja() {
  const sh = db_().getSheetByName('BANDEJA_MOVIMIENTOS');
  if (!sh || sh.getLastRow() < 1) return {configured:false, records:[]};
  const headers = ['ID','FECHA','CONCEPTO','TIPO','IMPORTE (ARS)','ÁMBITO PROVISIONAL','CUENTA / MEDIO','ESTADO','OBSERVACIONES','CLASIFICACIÓN FINAL'];
  const data = sh.getRange(1,1,sh.getLastRow(),headers.length).getValues();
  if (headers.some((h,i) => String(data[0][i]).trim() !== h)) throw new Error('La estructura de la bandeja cambió. Revisá los encabezados antes de continuar.');
  const seen = new Set();
  const txt = v => String(v ?? '').trim();
  const date = v => {
    if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v,ALEX_TZ,'yyyy-MM-dd');
    const t=txt(v); if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    const m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    return m ? m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0') : '';
  };
  const records = [];
  data.slice(1).forEach((r,i) => {
    if (r.every(v => v === '' || v == null)) return;
    const id=txt(r[0]);
    if (!id) throw new Error('Movimiento sin identificador en la fila '+(i+2)+'.');
    if (seen.has(id)) throw new Error('Hay un identificador repetido en la bandeja. Revisá la fila '+(i+2)+'.');
    seen.add(id);
    const monto=typeof r[4]==='number' && isFinite(r[4]) && r[4]>=0 ? r[4] : null;
    records.push({id,fecha:date(r[1]),concepto:txt(r[2]),tipo:txt(r[3]),monto,ambito:txt(r[5]),cuenta:txt(r[6]),estado:txt(r[7]),nota:txt(r[8]),clasificacion:txt(r[9])});
  });
  return {configured:true,records};
}
