# CLAUDE.md

## Controlar el uso de GitHub (norma del dueño, 24/12/2026)
- Probar en local antes de subir.
- Subir los cambios agrupados, no de uno en uno.
- Los cambios solo de documentos no lanzan automatizaciones (si el flujo no los filtra, poner `[skip ci]` en el mensaje del commit).
- Antes de crear una automatización nueva: revisar el gasto del mes y calcular cuánto añade.
- Avisar al dueño al llegar al 75 % del límite gratuito (minutos o almacenamiento).
- No guardar archivos como «artifacts» (cupo de 0,5 GB para toda la cuenta): usar Releases.
- Juntar varios trabajos antes de cada cambio en `main`.
- Unificar entre proyectos solo lo que ahorre de verdad; si no ahorra, decirlo.
- Si un desarrollo o una automatización gasta mucho, avisar al dueño y decidir juntos.
