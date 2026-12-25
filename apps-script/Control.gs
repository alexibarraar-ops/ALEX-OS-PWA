// ALEX OS 1.2 — conciliación de cuentas en pesos argentinos.
// Las aperturas son lecturas reales al comienzo del día, antes de mover dinero.
const CONTROL_SHEET='CONTROL_SALDOS';
const CONTROL_HEADERS=['ID','FECHA','CUENTA','SALDO_REAL (ARS)','ACTUALIZADO'];
const CONTROL_DEFAULTS=['Efectivo','Personal Pay','Mercado Pago'];
function controlNorm_(s){return String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');}
function controlCuenta_(s){
  s=String(s??'').trim().replace(/\s+/g,' ');
  if(!s||s.length>80||!(/^[\p{L}\p{N}][\p{L}\p{N} ._()\/-]*$/u.test(s))||/^(sin confirmar|sin cuenta|por clasificar|por definir|transferencia|otro|desconocido)$/.test(controlNorm_(s)))throw new Error('Indicá una cuenta concreta (por ejemplo, Banco Galicia).');
  const fixed=CONTROL_DEFAULTS.find(x=>controlNorm_(x)===controlNorm_(s));
  return fixed||s;
}
function controlDia_(s){
  s=String(s??'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw new Error('Fecha inválida.');
  const d=Utilities.parseDate(s,ALEX_TZ,'yyyy-MM-dd');
  if(Utilities.formatDate(d,ALEX_TZ,'yyyy-MM-dd')!==s||s>Utilities.formatDate(new Date(),ALEX_TZ,'yyyy-MM-dd'))throw new Error('La apertura no puede ser futura ni tener una fecha inválida.');
  return s;
}
function controlFechaCelda_(x){
  return x instanceof Date ? Utilities.formatDate(x,ALEX_TZ,'yyyy-MM-dd'):String(x??'').trim();
}
function controlHoja_(crear){
  let sh=db_().getSheetByName(CONTROL_SHEET);
  if(!sh&&crear){
    sh=db_().insertSheet(CONTROL_SHEET);
    sh.getRange(1,1,1,CONTROL_HEADERS.length).setValues([CONTROL_HEADERS]).setFontWeight('bold').setBackground('#e3efe9');
    sh.setFrozenRows(1);sh.setColumnWidths(1,5,175);
  }
  if(sh){const headers=sh.getRange(1,1,1,5).getValues()[0];if(CONTROL_HEADERS.some((h,i)=>String(headers[i]).trim()!==h))throw new Error('Encabezados de CONTROL_SALDOS no válidos.');}
  return sh;
}
function consultarControl(){
  const sh=controlHoja_(false);
  let aperturas=[];
  if(sh&&sh.getLastRow()>1){
    aperturas=sh.getRange(2,1,sh.getLastRow()-1,5).getValues().filter(r=>r[0]).map(r=>({id:String(r[0]),fecha:controlFechaCelda_(r[1]),cuenta:String(r[2]),monto:typeof r[3]==='number'&&isFinite(r[3])?r[3]:null}));
  }
  const bandeja=consultarBandeja();
  return {aperturas,records:bandeja.records||[],configured:bandeja.configured,defaults:CONTROL_DEFAULTS.slice()};
}
function guardarControlApertura(fecha,entradas){
  fecha=controlDia_(fecha);
  if(!Array.isArray(entradas)||!entradas.length||entradas.length>50)throw new Error('Ingresá al menos un saldo real.');
  const uniq=new Set(),clean=entradas.map(x=>{
    const cuenta=controlCuenta_(x.cuenta),key=controlNorm_(cuenta);
    if(uniq.has(key))throw new Error('Cuenta repetida.');uniq.add(key);
    if(typeof x.monto!=='number'||!isFinite(x.monto)||Math.abs(x.monto)>1e12)throw new Error('El saldo debe ser un número válido en pesos argentinos.');
    return {cuenta,key,monto:Math.round(x.monto*100)/100};
  });
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const sh=controlHoja_(true),n=sh.getLastRow();
    const existing=n>1?sh.getRange(2,1,n-1,5).getValues():[];
    for(const x of clean){
      const id='apertura|'+fecha+'|'+x.key;
      const matches=existing.map((r,i)=>String(r[0])===id?i+2:0).filter(Boolean);
      if(matches.length>1)throw new Error('Hay una apertura duplicada para '+x.cuenta+'.');
      const row=matches[0]||sh.getLastRow()+1;
      sh.getRange(row,1,1,5).setValues([[id,fecha,x.cuenta,x.monto,new Date()]]);
      sh.getRange(row,2).setNumberFormat('yyyy-mm-dd');sh.getRange(row,4).setNumberFormat('#,##0.00');
    }
    SpreadsheetApp.flush();
  }finally{lock.releaseLock();}
  return consultarControl();
}
function controlBandeja_(){
  const sh=db_().getSheetByName('BANDEJA_MOVIMIENTOS');
  if(!sh)throw new Error('La bandeja no está disponible.');
  consultarBandeja(); // valida encabezados e identificadores sin alterar información.
  return sh;
}
function guardarTransferenciaControl(fecha,origen,destino,monto){
  fecha=controlDia_(fecha);origen=controlCuenta_(origen);destino=controlCuenta_(destino);
  if(controlNorm_(origen)===controlNorm_(destino))throw new Error('Elegí dos cuentas distintas.');
  if(typeof monto!=='number'||!isFinite(monto)||monto<=0||monto>1e12)throw new Error('Indicá un importe positivo.');
  monto=Math.round(monto*100)/100;if(monto<=0)throw new Error('El importe mínimo es 0,01.');
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const sh=controlBandeja_(),id='traspaso-'+Utilities.getUuid(),row=sh.getLastRow()+1;
    sh.getRange(row,1,2,10).setValues([
      [id+'-s',fecha,'Transferencia propia a '+destino,'Transferencia salida',monto,'Entre cuentas propias',origen,'Clasificado','Par vinculado: '+id+'-e','Transferencia interna'],
      [id+'-e',fecha,'Transferencia propia desde '+origen,'Transferencia entrada',monto,'Entre cuentas propias',destino,'Clasificado','Par vinculado: '+id+'-s','Transferencia interna']
    ]);
    sh.getRange(row,2,2,1).setNumberFormat('yyyy-mm-dd');sh.getRange(row,5,2,1).setNumberFormat('#,##0.00');
    SpreadsheetApp.flush();
  }finally{lock.releaseLock();}
  return consultarControl();
}
function asignarCuentaControl(id,cuenta){
  id=String(id??'');cuenta=controlCuenta_(cuenta);
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const sh=controlBandeja_(),n=sh.getLastRow();
    if(n<2)throw new Error('No se encontró el movimiento.');
    const rows=sh.getRange(2,1,n-1,10).getValues();
    const found=rows.findIndex(r=>String(r[0])===id);
    if(found<0)throw new Error('No se encontró el movimiento.');
    if(rows[found][3]==='Transferencia entrada'||rows[found][3]==='Transferencia salida')throw new Error('La cuenta de una transferencia vinculada no se puede cambiar desde aquí.');
    sh.getRange(found+2,7).setValue(cuenta);SpreadsheetApp.flush();
  }finally{lock.releaseLock();}
  return consultarControl();
}

