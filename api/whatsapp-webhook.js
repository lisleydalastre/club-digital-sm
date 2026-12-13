// api/【entity-whatsapp¦canonical_name=WhatsApp】-webhook.js - Solo para verificar 【entity-WhatsApp¦canonical_name=WhatsApp】 con 【entity-Meta¦canonical_name=Meta】
// No tiene nada que ver con Wompi

export default function handler(req, res) {
  // 【entity-Meta¦canonical_name=Meta】 te manda un GET para verificar
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    } else {
      return res.status(403).send("Token incorrecto");
    }
  }

  // Cuando un cliente te responde, Meta te manda un POST, solo decimos OK
  if (req.method === "POST") {
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: "Método no permitido" });
}