# FatFit: resumen de la Fase 1 (para revisar desde el cel)

## Qué quedó listo
- Diseño completo de la base de datos: 8 migraciones SQL con seguridad por negocio (RLS) en todas las tablas.
- Probado en un Postgres real: 56 de 56 pruebas pasan (un negocio no puede ver ni tocar datos de otro, no hay consumo doble, las cancelaciones no se duplican, el inventario no se puede editar a mano).
- Documentos: arquitectura, base de datos (con diagrama), reglas de negocio y roadmap (en inglés, en la carpeta `docs/`).

## Las decisiones más importantes
1. **Dos inventarios separados:** ingredientes (g, kg, ml, L, pzas) y galletas terminadas (piezas).
2. **El inventario nunca se edita:** el stock es la suma de movimientos. Cualquier corrección es un movimiento nuevo con motivo.
3. **Lotes con caducidad y FEFO:** cada compra recibida crea un lote con su costo real; se consume primero lo que caduca antes.
4. **Recetas con versiones:** al activar una versión ya no se puede editar. Cada producción guarda una foto de la receta y sus costos.
5. **Pedidos:** al marcar "Producido" primero usa galletas ya hechas y solo produce lo que falta. Las galletas que ya estaban hechas no vuelven a descontar ingredientes.
6. **Pagos, pedido y factura van por separado.** El estado de pago se calcula solo. Los pagos no se borran, se anulan con motivo.

## Supuestos que tomé y necesito que confirmes
1. Empaques (cajas, bolsas, stickers) se manejan como insumos y se descuentan por presentación vendida.
2. El IVA de las compras **no** se suma al costo del ingrediente (se puede cambiar en ajustes).
3. Los lotes caducados no se consumen solos; hay que darlos de baja como merma.
4. Al producir un pedido se usan primero las galletas ya hechas (se puede desactivar por pedido).
5. Al cancelar un pedido producido se hacen dos preguntas: ¿regresar ingredientes? y ¿regresar al stock las galletas que salieron del inventario?
6. Un pedido **entregado** ya no se puede cancelar.
7. Si se reduce un pedido ya producido, las galletas sobrantes pasan al stock de producto terminado (no se "des-hornean" ingredientes).
8. Los precios de venta ya incluyen IVA.
9. Se permite pagar de más; queda como saldo a favor del cliente.
10. No se convierte entre peso y volumen (ml de leche a gramos).
