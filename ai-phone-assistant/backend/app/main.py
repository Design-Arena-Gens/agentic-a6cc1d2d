from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict
from datetime import datetime
import os
from dotenv import load_dotenv
from twilio.rest import Client
from twilio.twiml.voice_response import VoiceResponse, Gather
import openai
import json

load_dotenv()

app = FastAPI()

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

calls_db: Dict[str, dict] = {}
contacts_db: Dict[str, dict] = {}
conversation_memory: Dict[str, List[dict]] = {}

TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_PHONE_NUMBER = os.getenv("TWILIO_PHONE_NUMBER", "")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
if OPENAI_API_KEY:
    openai.api_key = OPENAI_API_KEY

class Contact(BaseModel):
    name: str
    phone: str
    notes: Optional[str] = ""

class CallRequest(BaseModel):
    contact_name: str
    instruction: str
    phone: Optional[str] = None

class CallSummary(BaseModel):
    call_id: str
    contact_name: str
    phone: str
    timestamp: str
    duration: Optional[int] = 0
    summary: str
    key_points: List[str]
    next_steps: List[str]
    status: str

class CustomInstruction(BaseModel):
    scenario: str
    instruction: str

custom_instructions: Dict[str, str] = {
    "default": "You are a polite and professional AI phone assistant. Speak naturally and clearly.",
    "appointment": "You are calling to schedule or reschedule an appointment. Be polite, confirm details clearly, and thank them.",
    "information": "You are calling to request information. Be concise, polite, and take notes of the response.",
    "confirmation": "You are calling to confirm a booking or reservation. Verify all details and thank them."
}

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

@app.get("/")
async def root():
    return {
        "message": "AI Phone Assistant API",
        "version": "1.0.0",
        "endpoints": {
            "contacts": "/contacts",
            "calls": "/calls",
            "make_call": "/calls/make",
            "instructions": "/instructions"
        }
    }

@app.post("/contacts")
async def create_contact(contact: Contact):
    contact_id = f"contact_{len(contacts_db) + 1}"
    contacts_db[contact_id] = {
        "id": contact_id,
        "name": contact.name,
        "phone": contact.phone,
        "notes": contact.notes,
        "created_at": datetime.now().isoformat()
    }
    return contacts_db[contact_id]

@app.get("/contacts")
async def get_contacts():
    return list(contacts_db.values())

@app.get("/contacts/{contact_id}")
async def get_contact(contact_id: str):
    if contact_id not in contacts_db:
        raise HTTPException(status_code=404, detail="Contact not found")
    return contacts_db[contact_id]

@app.delete("/contacts/{contact_id}")
async def delete_contact(contact_id: str):
    if contact_id not in contacts_db:
        raise HTTPException(status_code=404, detail="Contact not found")
    del contacts_db[contact_id]
    return {"message": "Contact deleted"}

@app.post("/calls/make")
async def make_call(call_request: CallRequest, background_tasks: BackgroundTasks):
    contact = None
    for c in contacts_db.values():
        if c["name"].lower() == call_request.contact_name.lower():
            contact = c
            break
    
    if not contact and not call_request.phone:
        raise HTTPException(status_code=404, detail="Contact not found and no phone number provided")
    
    phone = call_request.phone if call_request.phone else contact["phone"]
    
    call_id = f"call_{len(calls_db) + 1}"
    call_record = {
        "id": call_id,
        "contact_name": call_request.contact_name,
        "phone": phone,
        "instruction": call_request.instruction,
        "status": "initiated",
        "timestamp": datetime.now().isoformat(),
        "summary": "",
        "key_points": [],
        "next_steps": []
    }
    calls_db[call_id] = call_record
    
    if not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN:
        call_record["status"] = "simulated"
        call_record["summary"] = f"SIMULATED CALL: Would call {phone} with instruction: {call_request.instruction}"
        call_record["key_points"] = ["This is a simulated call - Twilio credentials not configured"]
        call_record["next_steps"] = ["Configure Twilio credentials to make real calls"]
        return call_record
    
    try:
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        
        call = client.calls.create(
            to=phone,
            from_=TWILIO_PHONE_NUMBER,
            url=f"{os.getenv('BASE_URL', 'http://localhost:8000')}/calls/twiml/{call_id}",
            status_callback=f"{os.getenv('BASE_URL', 'http://localhost:8000')}/calls/status/{call_id}",
            status_callback_event=["initiated", "ringing", "answered", "completed"]
        )
        
        call_record["twilio_sid"] = call.sid
        call_record["status"] = "calling"
        
    except Exception as e:
        call_record["status"] = "failed"
        call_record["summary"] = f"Failed to initiate call: {str(e)}"
    
    return call_record

@app.get("/calls/twiml/{call_id}")
async def get_twiml(call_id: str):
    if call_id not in calls_db:
        raise HTTPException(status_code=404, detail="Call not found")
    
    call = calls_db[call_id]
    instruction = call["instruction"]
    
    response = VoiceResponse()
    
    greeting = f"Hello, this is an automated assistant calling on behalf of my user. {instruction}"
    
    response.say(greeting, voice="Polly.Joanna")
    
    gather = Gather(
        input="speech",
        action=f"/calls/process/{call_id}",
        method="POST",
        speech_timeout="auto"
    )
    gather.say("Please respond, and I will relay your message.", voice="Polly.Joanna")
    response.append(gather)
    
    response.say("I didn't receive a response. Goodbye.", voice="Polly.Joanna")
    
    return response.to_xml()

@app.post("/calls/process/{call_id}")
async def process_call_response(call_id: str):
    if call_id not in calls_db:
        raise HTTPException(status_code=404, detail="Call not found")
    
    response = VoiceResponse()
    response.say("Thank you for your response. I will relay this information. Goodbye.", voice="Polly.Joanna")
    
    return response.to_xml()

@app.post("/calls/status/{call_id}")
async def call_status_callback(call_id: str):
    if call_id not in calls_db:
        return {"status": "unknown"}
    
    call = calls_db[call_id]
    call["status"] = "completed"
    
    if OPENAI_API_KEY:
        try:
            completion = openai.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": "You are an AI assistant that summarizes phone calls."},
                    {"role": "user", "content": f"Summarize this call: Instruction was '{call['instruction']}'. Provide key points and next steps."}
                ]
            )
            summary_text = completion.choices[0].message.content
            call["summary"] = summary_text
            call["key_points"] = ["Call completed successfully"]
            call["next_steps"] = ["Review call recording if available"]
        except:
            call["summary"] = f"Call completed. Instruction: {call['instruction']}"
            call["key_points"] = ["Call completed"]
            call["next_steps"] = ["Follow up as needed"]
    else:
        call["summary"] = f"Call completed. Instruction: {call['instruction']}"
        call["key_points"] = ["Call completed"]
        call["next_steps"] = ["Follow up as needed"]
    
    return {"status": "ok"}

@app.get("/calls")
async def get_calls():
    return list(calls_db.values())

@app.get("/calls/{call_id}")
async def get_call(call_id: str):
    if call_id not in calls_db:
        raise HTTPException(status_code=404, detail="Call not found")
    return calls_db[call_id]

@app.get("/instructions")
async def get_instructions():
    return custom_instructions

@app.post("/instructions")
async def add_instruction(instruction: CustomInstruction):
    custom_instructions[instruction.scenario] = instruction.instruction
    return {"message": "Instruction added", "scenario": instruction.scenario}

@app.get("/instructions/{scenario}")
async def get_instruction(scenario: str):
    if scenario not in custom_instructions:
        raise HTTPException(status_code=404, detail="Instruction not found")
    return {"scenario": scenario, "instruction": custom_instructions[scenario]}

@app.get("/memory/{contact_name}")
async def get_conversation_memory(contact_name: str):
    if contact_name not in conversation_memory:
        return {"contact_name": contact_name, "conversations": []}
    return {"contact_name": contact_name, "conversations": conversation_memory[contact_name]}

@app.post("/memory/{contact_name}")
async def add_to_memory(contact_name: str, entry: dict):
    if contact_name not in conversation_memory:
        conversation_memory[contact_name] = []
    
    conversation_memory[contact_name].append({
        "timestamp": datetime.now().isoformat(),
        "entry": entry
    })
    return {"message": "Memory updated"}

@app.get("/config/check")
async def check_config():
    return {
        "twilio_configured": bool(TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN and TWILIO_PHONE_NUMBER),
        "openai_configured": bool(OPENAI_API_KEY),
        "note": "Configure environment variables in .env file for full functionality"
    }
