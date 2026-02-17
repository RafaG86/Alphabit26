# Guía de Integración N8N

Este documento explica cómo conectar AlphaBit con N8N para automatizar respuestas por WhatsApp, Email y Google Calendar.

## Requisitos Previos

1. **N8N** instalado (self-hosted) o cuenta en [n8n.cloud](https://n8n.cloud)
2. **Servidor AlphaBit** corriendo (localmente o con tunneling)
3. **WhatsApp Business API** (vía Twilio, 360dialog, o similar)
4. **Cuenta de Gmail** o servidor SMTP
5. **Google Calendar API** habilitada

## URL del Servidor

- **Local**: `http://localhost:3001`
- **Con tunneling**: `https://tu-url.ngrok.io` (ver `tunneling.md`)

---

## Flow 1: Auto-responder Pedidos Nuevos

### Trigger: Webhook
- URL: `POST /api/webhooks/new-order`
- Body (JSON):
```json
{
  "customer_name": "Juan Pérez",
  "email": "juan@email.com",
  "phone": "+5491112345678",
  "product": "Consultoría Digital",
  "quantity": 1,
  "unit_price": 150,
  "notes": "Necesito asesoría urgente",
  "source": "whatsapp"
}
```

### Flujo N8N:
1. **Webhook Trigger** → Recibe datos del pedido
2. **HTTP Request** → `POST http://localhost:3001/api/webhooks/new-order`
3. **IF** → Verificar si tiene email o WhatsApp
4. **Email Node (Gmail)** → Enviar confirmación
5. **WhatsApp Node** → Enviar mensaje de confirmación
6. **Google Calendar Node** → Crear evento con fecha de entrega

### Plantilla de mensaje WhatsApp:
```
¡Hola {{customer_name}}! 👋

Tu pedido #{{order_id}} ha sido recibido:
📦 Producto: {{product}}
📊 Cantidad: {{quantity}}
💰 Total: ${{total_price}}

Te confirmaremos pronto. ¡Gracias por confiar en AlphaBit!
```

---

## Flow 2: Actualizar Estado del Pedido

### Endpoint: `POST /api/webhooks/status-change`
```json
{
  "order_id": 1,
  "status": "confirmado"
}
```

### Estados válidos:
- `pendiente` → Recién creado
- `confirmado` → Verificado por el equipo
- `en_proceso` → En preparación
- `enviado` → En camino
- `entregado` → Completado
- `cancelado` → Cancelado

### Flujo N8N:
1. **Webhook** → Recibe cambio de estado
2. **HTTP Request** → Actualizar estado en AlphaBit
3. **HTTP Request** → Obtener detalles: `POST /api/webhooks/order-details`
4. **Switch** → Según nuevo estado
5. **Email/WhatsApp** → Notificar al cliente

---

## Flow 3: Programar en Google Calendar

### Endpoint: `POST /api/webhooks/order-details`
```json
{
  "order_id": 1
}
```

### Respuesta incluye:
- `calendar_summary`: Título para el evento
- `calendar_description`: Descripción con todos los detalles

### Nodo Google Calendar:
- **Summary**: `{{calendar_summary}}`
- **Description**: `{{calendar_description}}`
- **Start Date**: Fecha deseada
- **Duration**: 1 hora

---

## Flow 4: Respuestas Orgánicas con IA (Opcional)

Para respuestas que parezcan naturales y humanas:

1. **Webhook** → Recibe mensaje
2. **OpenAI Node** → Generar respuesta orgánica
3. **WhatsApp/Email Node** → Enviar respuesta

### Prompt sugerido:
```
Eres un asistente de ventas amigable de AlphaBit. 
Responde de manera natural y cálida al siguiente mensaje del cliente.
Incluye detalles del pedido si es relevante.
Mensaje: {{message}}
```

---

## Configuración de Credenciales en N8N

### Gmail:
1. Ir a **Credentials** → **New** → **Gmail OAuth2**
2. Configurar Client ID y Secret de Google Cloud Console

### WhatsApp (Twilio):
1. **Credentials** → **New** → **Twilio**
2. Account SID + Auth Token
3. Número de WhatsApp Business

### Google Calendar:
1. **Credentials** → **New** → **Google Calendar OAuth2**
2. Habilitar Calendar API en Google Cloud Console
