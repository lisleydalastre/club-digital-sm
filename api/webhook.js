// api/webhook.js - club-digital-sm - VERSIÓN CORREGIDA
// Kit Digital de 1000 Plantillas
// Usa fecha_pago (no fecha_compra) y lee firma de Wompi desde el body

import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const PRODUCTO = {
  nombre: "Kit Digital de 1000 Plantillas",
  link_entrega: "https://TU-LINK-DE-ENTREGA-AQUI",
  precio_cop: 35000
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Solo POST" });
  }

  try {
    const { event, data } = req.body;

    if (event !== "transaction.updated") {
      return res.status(200).json({ ok: true, mensaje: "Evento ignorado" });
    }

    const tx = data.transaction;

    if (tx.status !== "APPROVED") {
      return res.status(200).json({ ok: true, mensaje: `Pago en estado ${tx.status}` });
    }

    // --- CORRECCIÓN FIRMA: Wompi la manda en data.signature.checksum ---
    const firmaRecibida = data.signature?.checksum || data.signature || "";
    const firmaEsperada = crypto
      .createHash("sha256")
      .update(`${tx.id}${tx.status}${tx.amount_in_cents}${process.env.WOMPI_EVENTS_SECRET}`)
      .digest("hex");

    console.log("Firma recibida:", firmaRecibida);
    console.log("Firma esperada:", firmaEsperada);

    // Si no coincide, no entregamos. Si estás en pruebas y quieres saltarlo, comenta este bloque
    if (firmaRecibida && firmaRecibida !== firmaEsperada) {
      console.log("Firma no coincide, no se entrega por seguridad");
      return res.status(400).json({ error: "Firma inválida" });
    }

    const email = tx.customer_email;
    const telefono = tx.customer_data?.phone_number || "";
    const nombre_salon = tx.customer_data?.full_name || "Salón";
    const referencia = tx.reference;
    const monto = tx.amount_in_cents / 100;

    // --- CORRECCIÓN TABLA: usa fecha_pago, NO fecha_compra ---
    const { error: dbError } = await supabase
      .from("clientes")
      .upsert({
        email: email,
        telefono: telefono,
        nombre_salon: nombre_salon,
        fecha_pago: new Date().toISOString(),
        activo: true,
        producto: PRODUCTO.nombre,
        referencia_pago: referencia,
        monto: monto,
        estado: "APROBADO"
      }, { onConflict: "email" });

    if (dbError) {
      console.error("Error Supabase:", dbError);
      return res.status(500).json({ error: "Error guardando cliente", detalle: dbError.message });
    }

    // Enviar WhatsApp
    if (telefono) {
      await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: telefono.replace("+", "").replace(/\s/g, ""),
          type: "template",
          template: {
            name: "entrega_producto",
            language: { code: "es_CO" },
            components: [
              {
                type: "body",
                parameters: [
                  { type: "text", text: nombre_salon },
                  { type: "text", text: PRODUCTO.link_entrega }
                ]
              }
            ]
          }
        })
      });
    }

    return res.status(200).json({ ok: true, entregado: true, email, referencia });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Error en webhook" });
  }
}