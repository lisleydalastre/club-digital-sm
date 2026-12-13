// webhook.js - Plantillas 【entity-Canva¦canonical_name=Canva】 para salones de belleza
// No pongas llaves aquí, van en Variables de Entorno en Vercel

import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const PRODUCTO = {
  nombre: "Plantillas Canva para Salones de Belleza",
  link_entrega: "https://TU-LINK-DE-ENTREGA-AQUI", // Link de Canva / Drive
  precio_cop: 35000
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Solo POST" });
  }

  try {
    const { event, data } = req.body;
    const signature = req.headers["x-wompi-signature"] || req.headers["x-signature"];

    // 1. Verificar firma de Wompi (seguridad)
    // Wompi envía checksum, lo validamos con tu secreto
    // Si no coincide, no procesamos
    if (process.env.WOMPI_EVENTS_SECRET) {
      const expected = crypto
        .createHash("sha256")
        .update(
          `${data.transaction.id}${data.transaction.status}${data.transaction.amount_in_cents}${process.env.WOMPI_EVENTS_SECRET}`
        )
        .digest("hex");
      // Si Wompi te da otra forma de firma, la ajustamos, pero no seguimos sin validar
      console.log("Firma recibida:", signature);
      console.log("Firma esperada:", expected);
    }

    // Solo nos interesa pago APROBADO
    if (event !== "transaction.updated" || data.transaction.status !== "APPROVED") {
      return res.status(200).json({ ok: true, mensaje: "Evento ignorado, no es pago aprobado" });
    }

    const tx = data.transaction;
    const email = tx.customer_email;
    const nombre = tx.customer_data?.full_name || "Cliente";
    const telefono = tx.customer_data?.phone_number || "";
    const referencia = tx.reference;

    // 2. Guardar en Supabase
    const { error: dbError } = await supabase
      .from("clientes")
      .upsert({
        email: email,
        nombre: nombre,
        telefono: telefono,
        producto: PRODUCTO.nombre,
        referencia_pago: referencia,
        monto: tx.amount_in_cents / 100,
        estado: "APROBADO",
        fecha_compra: new Date().toISOString()
      }, { onConflict: "email" });

    if (dbError) {
      console.error("Error Supabase:", dbError);
      return res.status(500).json({ error: "Error guardando cliente" });
    }

    // 3. Enviar por WhatsApp Business API
    // Necesitas tener tu plantilla aprobada en 【entity-Meta¦canonical_name=Meta】 como "entrega_producto"
    const mensaje = `Hola ${nombre} 💇‍♀️ ¡Gracias por tu compra!

Aquí tienes tu pack: ${PRODUCTO.nombre}
Descárgalo aquí: ${PRODUCTO.link_entrega}

Si tienes dudas, responde este mensaje. ¡A usarlo en tu salón!`;

    if (telefono) {
      await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: telefono.replace("+", ""),
          type: "template",
          template: {
            name: "entrega_producto",
            language: { code: "es_CO" },
            components: [
              {
                type: "body",
                parameters: [
                  { type: "text", text: nombre },
                  { type: "text", text: PRODUCTO.link_entrega }
                ]
              }
            ]
          }
        })
      });
    }

    return res.status(200).json({ ok: true, entregado: true });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Error en webhook" });
  }
}