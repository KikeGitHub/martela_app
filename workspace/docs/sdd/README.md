# Índice Maestro de Documentos de Diseño de Software (SDD) — MARTELA 7 Módulos Core

Este directorio contiene los **Software Design Documents (SDD)** actualizados para cada uno de los **7 módulos operativos** de la plataforma MARTELA, diseñados bajo el **Framework SDOP (Spec-Driven Oracle-Bridge)**, **Arquitectura UX Modal-First CRUD** y **Motor Unificado de Impresión MARTELA Tamaño Carta**.

---

## 📚 Índice de Módulos Core SDOP

| ID | Documento SDD | Módulo Operativo | Enfoque UX y Reglas Clave |
| :---: | :--- | :--- | :--- |
| **00** | [SDD-MODULO-00-COMPRAS-INTERNACIONALES.md](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-00-COMPRAS-INTERNACIONALES.md) | **Compras (OC) & Packing** | Ciclo 7 fases, candado Packing ±5%, cierre Fix, aduana y estados de cuenta. |
| **01** | [SDD-MODULO-01-CATALOGO-MATRIZ-CZ.md](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-01-CATALOGO-MATRIZ-CZ.md) | **Catálogo & Matriz CZ** | Modal CRUD 2 columnas, chips CZ rápidos, lightbox, GTIN-14 y directorio. |
| **02** | [SDD-MODULO-02-RECEPCION-CALIDAD.md](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-02-RECEPCION-CALIDAD.md) | **Recepción & Calidad** | Modal alta de valija, video 1080p, semáforo +1 táctil, bitácora taller PDF. |
| **03** | [SDD-MODULO-03-BASCULA-GAVETAS.md](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-03-BASCULA-GAVETAS.md) | **Báscula & Gavetas** | Terminal digital 0.0000g, descuento CZ, etiqueta térmica y marbetes QR. |
| **04** | [SDD-MODULO-04-MOTOR-FIX-BIPARTITA.md](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-04-MOTOR-FIX-BIPARTITA.md) | **Motor Fix & Bipartita** | Regla Tarifa Máxima Fix (Hoy vs Ayer), simulador bipartito y maquila 24K. |
| **05** | [SDD-MODULO-05-DESPIECE-B2B-COPPEL.md](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-05-DESPIECE-B2B-COPPEL.md) | **Despiece B2B & Excel** | 3 canales B2B, Excel real Coppel, 5 sub-pestañas, 16 cols y PDFs Carta. |
| **06** | [SDD-MODULO-06-LOGISTICA-PWA-PLD.md](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-06-LOGISTICA-PWA-PLD.md) | **Logística PWA & PLD** | Configurador inteligente GPS + Drag & Drop, PWA móvil, firma y hash SHA-256. |

---

## 🏛️ Decisiones de Arquitectura Vinculadas (ADR)
- [ADR-0001: Adopción del Framework SDOP, Patrón Bridge Dual y Arquitectura Hexagonal](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0001-sdop-hexagonal-bridge-architecture.md)
- [ADR-0002: Arquitectura UX Modal-First CRUD y Reducción de Complejidad Cognitiva](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0002-modal-first-crud-ux-cognitive-load-reduction.md)

---

## 📋 Estructura Estándar de Cada SDD
1. **Plan de Reutilización (Audit-First)**: Mapeo de entidades, modelos JPA y puertos sin duplicidad.
2. **Migración SQL DDL (Flyway)**: Esquema de base de datos PostgreSQL con precisión numérica estricta y columnas calculadas.
3. **Contratos REST y DTOs**: Endpoints, esquemas JSON y validaciones `@NotNull`, `@Pattern`, `@Positive`.
4. **Arquitectura Frontend & UX**: Patrón Modal-First, deshabilitado de botones, loading indicators y toasters.
5. **Plan de Validación Oráculo (Playwright)**: Casos de prueba automatizados con aserciones y 0 errores en consola.
