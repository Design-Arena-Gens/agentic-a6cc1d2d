# AI Phone Assistant

A complete AI-powered phone assistant system with voice call automation capabilities. The system enables users to make and receive calls through an AI agent that can speak naturally, understand instructions, and provide detailed call summaries.

## 🚀 Live Demo

- **Frontend Dashboard**: https://agentic-a6cc1d2d.vercel.app
- **Backend API**: https://app-ibvouwqu.fly.dev

## ✨ Features

### Voice Call Automation
- Make automated phone calls with natural language instructions
- AI-powered voice synthesis using Twilio's Polly voices
- Speech-to-text and text-to-speech integration
- Real-time call status tracking

### Contact Management
- Store and manage contact information
- Quick access to saved contacts for calling
- Add notes and additional information for each contact

### Call History & Summaries
- Automatic call summarization after each call
- Key points extraction from conversations
- Next steps recommendations
- Complete call history with timestamps

### Custom Instructions
- Predefined response scenarios (appointment, information, confirmation)
- Customizable AI behavior for different call types
- Conversation memory for repeat contacts

### Dashboard Interface
- Modern, responsive React UI with Tailwind CSS
- Real-time call monitoring
- Contact management interface
- Call history with detailed summaries

## 🏗️ Architecture

### Backend (FastAPI)
- **Framework**: FastAPI with Python 3.12
- **Call Handling**: Twilio Voice API
- **AI Integration**: OpenAI GPT-4 for summaries
- **Storage**: In-memory database (proof of concept)
- **Deployment**: Fly.io

### Frontend (React + TypeScript)
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Icons**: Lucide React
- **Deployment**: Vercel

## 📋 Prerequisites

To use the full functionality with real phone calls, you need:

1. **Twilio Account**
   - Account SID
   - Auth Token
   - Twilio Phone Number

2. **OpenAI Account** (optional, for enhanced summaries)
   - API Key

## 🛠️ Setup & Installation

### Backend Setup

1. Navigate to the backend directory:
```bash
cd ai-phone-assistant/backend
```

2. Install dependencies using Poetry:
```bash
poetry install
```

3. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number
OPENAI_API_KEY=your_openai_api_key
BASE_URL=http://localhost:8000
```

5. Start the development server:
```bash
poetry run fastapi dev app/main.py
```

The backend will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd ai-phone-assistant/frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```bash
echo "VITE_API_URL=http://localhost:8000" > .env
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## 🚀 Deployment

### Backend Deployment (Fly.io)

The backend is deployed to Fly.io and accessible at:
```
https://app-ibvouwqu.fly.dev
```

### Frontend Deployment (Vercel)

The frontend is deployed to Vercel and accessible at:
```
https://agentic-a6cc1d2d.vercel.app
```

## 📡 API Endpoints

### Health Check
- `GET /healthz` - Health check endpoint
- `GET /` - API information

### Contacts
- `POST /contacts` - Create a new contact
- `GET /contacts` - List all contacts
- `GET /contacts/{contact_id}` - Get specific contact
- `DELETE /contacts/{contact_id}` - Delete a contact

### Calls
- `POST /calls/make` - Initiate a phone call
- `GET /calls` - List all calls
- `GET /calls/{call_id}` - Get specific call details
- `GET /calls/twiml/{call_id}` - TwiML endpoint for Twilio
- `POST /calls/process/{call_id}` - Process call responses
- `POST /calls/status/{call_id}` - Call status callback

### Instructions
- `GET /instructions` - List all custom instructions
- `POST /instructions` - Add custom instruction
- `GET /instructions/{scenario}` - Get specific instruction

### Memory
- `GET /memory/{contact_name}` - Get conversation history
- `POST /memory/{contact_name}` - Add to conversation memory

### Configuration
- `GET /config/check` - Check API configuration status

## 💡 Usage Example

### Making a Call via API

```bash
curl -X POST https://app-ibvouwqu.fly.dev/calls/make \
  -H "Content-Type: application/json" \
  -d '{
    "contact_name": "Dr. Sharma",
    "phone": "+1234567890",
    "instruction": "Reschedule my appointment to next Tuesday after 10 AM"
  }'
```

### Response

```json
{
  "id": "call_1",
  "contact_name": "Dr. Sharma",
  "phone": "+1234567890",
  "instruction": "Reschedule my appointment to next Tuesday after 10 AM",
  "status": "calling",
  "timestamp": "2025-10-25T12:00:00",
  "summary": "",
  "key_points": [],
  "next_steps": []
}
```

## 🔒 Security Notes

- Never commit `.env` files with real credentials
- Use environment variables for all sensitive data
- The in-memory database is for proof of concept only
- For production, implement proper database and authentication

## 🎯 Use Cases

1. **Appointment Scheduling**: "Call Dr. Sharma's clinic and reschedule my appointment to next Tuesday after 10 AM"

2. **Reservation Confirmation**: "Call the restaurant and confirm my reservation for tomorrow at 7 PM"

3. **Information Requests**: "Call the pharmacy and ask if my prescription is ready"

4. **Follow-ups**: "Call the client and follow up on the proposal we sent last week"

## 🔧 Technical Stack

**Backend:**
- FastAPI
- Twilio SDK
- OpenAI SDK
- Python-dotenv
- Pydantic

**Frontend:**
- React 18
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Lucide Icons

## 📝 Notes

- Without Twilio credentials, the system operates in simulation mode
- Call summaries are enhanced when OpenAI API key is configured
- All data is stored in-memory and will be lost on server restart
- The system uses Twilio's Polly.Joanna voice for natural speech

## 🤝 Contributing

This is a proof-of-concept implementation. For production use, consider:
- Implementing persistent database storage
- Adding user authentication and authorization
- Implementing call recording and transcription
- Adding webhook security for Twilio callbacks
- Implementing rate limiting and usage quotas

## 📄 License

This project is part of a demonstration and is provided as-is.

## 🔗 Links

- [Pull Request](https://github.com/Design-Arena-Gens/agentic-a6cc1d2d/pull/1)
- [Devin Run](https://app.devin.ai/sessions/db585c520347431ca7405c08c49d33e2)

## 🤖 AI Generation Info

- **Generated by**: Devin AI Agent
- **Requested by**: Design Arena Founders (founders@designarena.ai)
- **GitHub**: @grxxce
