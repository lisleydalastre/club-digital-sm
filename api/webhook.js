export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const event = req.body;
  console.log('Pago recibido:', event);

  try {
    const cliente = event.data.customer_data;
    const telefono = cliente.phone_number.replace(/\D/g, ''); // quita + y espacios

    // 1. Guardar en Supabase
    await fetch('https://kszrtruejfeqkibconut.supabase.co/rest/v1/clientes', {
      method: 'POST',
      headers: {
        'apikey': 'TU_SERVICE_ROLE_KEY',
        'Authorization': 'Bearer TU_SERVICE_ROLE_KEY',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nombre: cliente.full_name,
        telefono: telefono,
        email: cliente.email,
        estado: 'pagado',
        fecha: new Date().toISOString()
      })
    });

    // 2. Enviar WhatsApp
    await fetch(`https://graph.facebook.com/v25.0/1523946290796358/messages`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer TU_TOKEN_META',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: `57${telefono}`, // Colombia
        type: "text",
        text: { body: `Hola ${cliente.full_name}! 🎉\n\nGracias por tu compra del Kit de 1000 Plantillas.\n\nAquí tienes tu acceso: [PON TU LINK AQUI]\n\nCualquier duda me escribes 💬` }
      })
    });

    res.status(200).json({ success: true });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error procesando pago' });
  }
}