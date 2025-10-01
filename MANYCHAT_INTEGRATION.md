# Panduan Integrasi ManyChat dengan WhatsApp Bot (Tanpa WhatsApp Business API)

## Langkah 1: Persediaan di ManyChat

1. **Daftar Akaun ManyChat**
   - Pergi ke [ManyChat](https://manychat.com/)
   - Daftar akaun percuma atau PRO
   - Pilih plan PRO untuk akses API penuh

2. **Dapatkan API Token**
   - Pergi ke Settings → API
   - Salin API Token anda: `3003801:e08684d563c15098daeb41a99fd788d3`

3. **Sambungkan Facebook Page**
   - Pilih Facebook Page yang ingin digunakan
   - Berikan kebenaran kepada ManyChat
   - ManyChat akan mengendalikan WhatsApp Business API untuk anda

## Langkah 2: Konfigurasi Projek Anda

1. **Tambah Environment Variables**
   ```bash
   # ManyChat Configuration
   MANYCHAT_API_TOKEN=3003801:e08684d563c15098daeb41a99fd788d3
   MANYCHAT_WEBHOOK_SECRET=your-manychat-webhook-secret
   MANYCHAT_PAGE_ID=your-facebook-page-id
   ```

2. **Deploy Webhook Endpoint**
   - Pastikan webhook anda di-deploy ke URL awam
   - Gunakan HTTPS (diperlukan oleh ManyChat)

## Langkah 3: Konfigurasi Webhook di ManyChat

1. **Pergi ke Settings → API**
   - Login ke akaun ManyChat anda
   - Pergi ke Settings → API

2. **Konfigurasi Webhook**
   - URL Webhook: `https://0ed53176711c.ngrok-free.app/api/webhook/whatsapp`
   - Pilih "Webhooks" dari menu dropdown
   - Klik "Add Webhook"
   - Masukkan URL webhook di atas
   - Pilih events yang ingin diterima (message_received, message_delivered, message_read)
   - Klik "Save"

3. **Test Webhook**
   - Gunakan "Test Webhook" button untuk menghantar mesej ujian
   - Pastikan webhook anda menerima mesej dengan betul

## Langkah 4: Menghantar Mesej Melalui ManyChat

### Menghantar Mesej Teks
```javascript
// Menghantar mesej teks melalui ManyChat API
const response = await fetch('https://api.manychat.com/fb/sending/send?subscriber_id=SUBSCRIBER_ID', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer 3003801:e08684d563c15098daeb41a99fd788d3',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    data: {
      version: 'v2',
      content: {
        messages: [{
          type: 'text',
          text: 'Hello from your bot!'
        }]
      }
    }
  })
});
```

### Menghantar Mesej dengan Butang
```javascript
// Menghantar mesej dengan butang
const response = await fetch('https://api.manychat.com/fb/sending/send?subscriber_id=SUBSCRIBER_ID', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer 3003801:e08684d563c15098daeb41a99fd788d3',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    data: {
      version: 'v2',
      content: {
        messages: [{
          type: 'text',
          text: 'Please choose an option:',
          buttons: [{
            type: 'postback',
            text: 'Option 1',
            payload: 'OPTION_1'
          }, {
            type: 'postback',
            text: 'Option 2',
            payload: 'OPTION_2'
          }]
        }]
      }
    }
  })
});
```

## Langkah 5: Menerima Webhook dari ManyChat

### Format Webhook Masuk
```javascript
// Contoh webhook yang diterima dari ManyChat
{
  "event": "message_received",
  "sender": {
    "id": "USER_ID",
    "name": "User Name"
  },
  "conversation": {
    "id": "CONVERSATION_ID"
  },
  "message": {
    "type": "text",
    "text": "Hello bot!"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Memproses Webhook
```javascript
// Dalam webhook handler anda
app.post('/api/webhook/whatsapp', (req, res) => {
  const { event, sender, message } = req.body;
  
  if (event === 'message_received') {
    // Proses mesej masuk
    console.log(`Message from ${sender.name}: ${message.text}`);
    
    // Balas mesej
    await sendReply(sender.id, "Thank you for your message!");
  }
  
  res.status(200).send('OK');
});
```

## Kelebihan Menggunakan ManyChat

1. **Tiada Perlu WhatsApp Business API**
   - ManyChat mengendalikan semua API WhatsApp untuk anda
   - Tiada kos tambahan untuk API WhatsApp

2. **Dashboard Mudah Digunakan**
   - Interface yang mesra pengguna
   - Visual flow builder
   - Analytics dan reporting

3. **Fitur Lengkap**
   - Auto-reply
   - Broadcast messages
   - Customer segmentation
   - Integration dengan platform lain

## Langkah Seterusnya

1. **Test Integrasi**
   - Hantar mesej ujian melalui ManyChat
   - Pastikan webhook anda menerima mesej dengan betul

2. **Build Bot Logic**
   - Implementasikan logik perbualan dalam aplikasi anda
   - Gunakan AI services untuk respons pintar

3. **Deploy ke Production**
   - Ganti URL ngrok dengan domain anda sendiri
   - Pastikan SSL certificate dipasang
   - Monitor performance dan error rates

## Troubleshooting

### Masalah Umum
1. **Webhook tidak menerima mesej**
   - Pastikan URL webhook betul dan boleh diakses
   - Semak sama ada HTTPS digunakan
   - Periksa firewall settings

2. **API Token tidak berfungsi**
   - Pastikan API token betul dan masih aktif
   - Semak sama ada akaun ManyChat anda masih aktif

3. **Mesej tidak dihantar**
   - Semak subscriber ID adalah betul
   - Pastikan format mesej mengikut spesifikasi ManyChat
   - Periksa rate limits

### Bantuan Lanjut
- [ManyChat Documentation](https://manychat.com/docs)
- [ManyChat API Reference](https://api.manychat.com)
- [ManyChat Community](https://community.manychat.com/)
