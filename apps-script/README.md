# ALEX OS 1.1 — Bandeja de movimientos

Actualización del proyecto privado de Google Apps Script. El lanzador PWA del repositorio no cambia.

## Implementar en el proyecto existente

1. Abrí el proyecto actual de ALEX OS en Google Apps Script (no crees otro proyecto).
2. Guardá una copia del archivo HTML `Index` actual.
3. Agregá un archivo de secuencia de comandos llamado `Bandeja` y copiá [Bandeja.gs](Bandeja.gs).
4. Reemplazá el contenido del HTML `Index` por [Index.html](Index.html). No cambies Code.gs, appsscript.json ni las propiedades del proyecto.
5. Guardá. Elegí Implementar → Administrar implementaciones → Editar → Nueva versión → Implementar. Mantené acceso privado, solo para el propietario. Así se conserva el enlace existente.
6. Abrí ALEX OS desde su icono, entrá en Movimientos y tocá Actualizar.

No ejecutes una nueva instalación. Se lee la pestaña BANDEJA_MOVIMIENTOS de la base existente, sin modificar ni combinar los registros con Finanzas. Los movimientos previstos y cancelados no se incluyen en los totales. No representa un saldo bancario.

El código público no incluye los valores iniciales personales del HTML original: cuando faltan registros de calma o deuda se muestra «Sin registrar» en vez de una estimación fija. Los registros guardados no cambian.

Si hubiera un problema, restaurá el HTML original o seleccioná la versión anterior de la implementación. El lanzador y la base siguen intactos.


## ALEX OS 1.2 — Control de dinero
Registrar los saldos reales antes de operar, comparar con la apertura esperada y asignar los movimientos pendientes. Las transferencias propias no representan ingresos ni gastos; no hay conexión automática con bancos.

