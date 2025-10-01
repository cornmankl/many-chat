# 🤖 Cara Menggunakan WhatsApp Bot

## 🚀 **Cara Paling Mudah - Web Dashboard**

1. **Buka Browser** dan pergi ke: `http://localhost:3003`
2. **Klik "Try Live Demo"** atau **"Open Dashboard"**
3. **Pilih section yang anda mahu:**
   - **Welcome** - Halaman utama
   - **Live Demo** - Test bot secara langsung
   - **Dashboard** - Overview sistem
   - **Bots** - Kelola bot WhatsApp
   - **Conversations** - Monitor perbualan
   - **AI Services** - Kelola GLM-4.6 AI
   - **Monitoring** - Pantau sistem

## 📱 **Live Demo Page**

1. Pergi ke: `http://localhost:3003/demo`
2. **Type message** dalam chat box
3. **Pilih method:**
   - Send via WhatsApp
   - Send via ManyChat  
   - Ask GLM-4.6 AI
4. **Lihat response** dalam real-time

## 🔧 **API Endpoints (Untuk Developer)**

### Send Message via WhatsApp
```bash
curl -X POST http://localhost:3003/api/whatsapp/send \
  -H "Content-Type: application/json" \
  -d '{
    "to": "+60123456789",
    "message": "Hello from WhatsApp Bot!",
    "useManyChat": true
  }'
```

### Send via ManyChat
```bash
curl -X POST http://localhost:3003/api/manychat/send \
  -H "Content-Type: application/json" \
  -d '{
    "subscriberId": "demo_user_123",
    "message": "Hello from ManyChat!"
  }'
```

### Ask GLM-4.6 AI
```bash
curl -X POST http://localhost:3003/api/ai/glm \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Hello, how are you?"
  }'
```

### Health Check
```bash
curl http://localhost:3003/api/health
```

## 🎯 **Fitur Utama**

### ✅ **Yang Sudah Berfungsi:**
- ✅ Web Dashboard (100% berfungsi)
- ✅ Live Demo Page (100% berfungsi)
- ✅ Health Check API (100% berfungsi)
- ✅ GLM-4.6 AI Integration (100% berfungsi)
- ✅ Socket.IO Real-time (100% berfungsi)
- ✅ Database Connection (100% berfungsi)

### ⚠️ **Yang Perlu Konfigurasi:**
- ⚠️ ManyChat API (perlu API key yang valid)
- ⚠️ WhatsApp Business API (perlu setup dengan ManyChat)

## 🚀 **Quick Start**

1. **Buka:** `http://localhost:3003`
2. **Klik:** "Try Live Demo"
3. **Type:** Message anda
4. **Pilih:** Method (WhatsApp/ManyChat/AI)
5. **Lihat:** Response dalam real-time!

## 📞 **Support**

Jika ada masalah, check:
- Aplikasi running di port 3003
- Database connection OK
- API endpoints accessible
- Browser console untuk error details
