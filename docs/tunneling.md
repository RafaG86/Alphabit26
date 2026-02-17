# Tunneling — Exponer AlphaBit a Internet

Para que N8N (cloud o externo) pueda acceder a tu servidor local, necesitas un tunnel.

## Opción 1: ngrok (Recomendado)

### Instalación:
```bash
# Windows (con Chocolatey)
choco install ngrok

# O descargar desde https://ngrok.com/download
```

### Uso:
```bash
# Exponer el servidor backend (puerto 3001)
ngrok http 3001
```

### Resultado:
```
Forwarding https://abc123.ngrok.io -> http://localhost:3001
```

Usa `https://abc123.ngrok.io` como URL base en N8N.

### Configurar en N8N:
- Webhook URL: `https://abc123.ngrok.io/api/webhooks/new-order`

---

## Opción 2: localtunnel

### Instalación:
```bash
npm install -g localtunnel
```

### Uso:
```bash
lt --port 3001 --subdomain alphabit
```

### Resultado:
```
your url is: https://alphabit.loca.lt
```

---

## Opción 3: Cloudflare Tunnel (Producción)

1. Instalar `cloudflared`
2. Crear tunnel: `cloudflared tunnel create alphabit`
3. Configurar DNS
4. Ejecutar: `cloudflared tunnel run alphabit`

---

## Notas Importantes

> ⚠️ Con ngrok gratuito, la URL cambia cada vez que reinicias. Actualiza la URL en N8N cada vez.

> 💡 Para URL permanente, usa ngrok Pro, Cloudflare Tunnel, o despliega en un VPS.

> 🔒 Los datos se almacenan localmente en SQLite (`server/alphabit.db`). El tunnel solo expone la API, no la base de datos directamente.
