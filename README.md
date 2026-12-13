# club-digital-sm

Webhook para vender el **Kit Digital de 1000 Plantillas** de forma 100% automática.

Cuando alguien paga, el sistema guarda al cliente en base de datos y le entrega el producto por 【entity-WhatsApp¦canonical_name=WhatsApp】, sin que tengas que hacer nada manual.

**Stack:** Wompi + Supabase + 【entity-WhatsApp¦canonical_name=WhatsApp】 Business API + Vercel

---

## 🚀 ¿Qué hace este proyecto?

1. El cliente paga en tu landing con **Wompi**
2. Wompi avisa a este webhook: `transaction.updated`
3. El webhook verifica que el pago sea `APPROVED`
4. Guarda al cliente en **Supabase** en la tabla `clientes`
5. Envía por **【entity-WhatsApp¦canonical_name=WhatsApp】 Business API** el link de entrega del Kit
6. Tú no haces nada manual

**Producto:** Kit Digital de 1000 Plantillas 【entity-Canva¦canonical_name=Canva】 para negocios / salones de belleza
**Precio:** $35.000 COP (puedes cambiarlo en `api/webhook.js`)

---

## 📁 Estructura del proyecto

```text
club-digital-sm/
├── api/
│   └── webhook.js       -> Endpoint principal del webhook de Wompi
├── package.json
├── .env.example         -> Ejemplo de variables (SIN llaves reales)
└── README.md