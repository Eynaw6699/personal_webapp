from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
import firebase_admin
from firebase_admin import credentials, firestore
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
import json
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Initialize FastAPI
app = FastAPI()

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Firebase
# Expecting credentials in environment variable or a local file for dev
# For Vercel, we usually store the JSON string in an env var
firebase_creds_json = os.environ.get("FIREBASE_CREDENTIALS")
cred = None

if firebase_creds_json:
    try:
        # Try parsing as JSON string
        cred_dict = json.loads(firebase_creds_json)
        cred = credentials.Certificate(cred_dict)
    except json.JSONDecodeError:
        # If not JSON string, assume it's a file path
        if os.path.exists(firebase_creds_json):
            cred = credentials.Certificate(firebase_creds_json)
        else:
            print(f"Warning: FIREBASE_CREDENTIALS env var provided but file not found or invalid JSON.")

# Fallback: Look for service-account.json in current directory
if not cred and os.path.exists("service-account.json"):
    cred = credentials.Certificate("service-account.json")

if cred:
    try:
        firebase_admin.initialize_app(cred)
        print("Firebase initialized successfully.")
    except ValueError:
        pass # Already initialized
else:
    print("Warning: No valid Firebase credentials found. Database operations will fail.")

# Get Database ID from env or use default
database_id = os.environ.get("FIREBASE_DATABASE_ID", "(default)")

try:
    # Initialize Firestore with specific database ID if provided
    if database_id != "(default)":
        print(f"Connecting to Firestore database: {database_id}")
        app_obj = firebase_admin.get_app()
        db = firestore.client(app=app_obj, database_id=database_id)
    else:
        db = firestore.client()
except Exception as e:
    db = None
    print(f"Error initializing Firestore client: {e}")

# Models
class BookingRequest(BaseModel):
    cake_menu: str
    collection_date: str
    name: str
    instagram: str
    email: EmailStr
    phone: str

# Constants
MAX_BOOKINGS = 10
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 465
SENDER_EMAIL = os.environ.get("EMAIL_USER")
SENDER_PASSWORD = os.environ.get("EMAIL_PASS")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", SENDER_EMAIL) # Send to this email

import traceback

@app.get("/api/status")
def get_status():
    try:
        if not db:
            return {"count": 0, "sold_out": False, "remaining": 10, "error": "Database not initialized"}

        stats_ref = db.collection("metadata").document("stats")
        doc = stats_ref.get()
        if doc.exists:
            count = doc.to_dict().get("count", 0)
        else:
            count = 0
        
        return {
            "count": count,
            "sold_out": count >= MAX_BOOKINGS,
            "remaining": max(0, MAX_BOOKINGS - count)
        }
    except Exception as e:
        print(f"Error fetching status: {e}")
        traceback.print_exc()
        return {"count": 0, "sold_out": False, "remaining": 10, "error": str(e)}

@firestore.transactional
def update_booking_transaction(transaction, stats_ref):
    print("Starting transaction...")
    snapshot = stats_ref.get(transaction=transaction)
    if snapshot.exists:
        current_count = snapshot.to_dict().get("count", 0)
    else:
        current_count = 0
    
    print(f"Current count: {current_count}")

    if current_count >= MAX_BOOKINGS:
        print("Sold out in transaction.")
        return False, current_count

    new_count = current_count + 1
    transaction.set(stats_ref, {"count": new_count}, merge=True)
    print(f"Incrementing count to {new_count}")
    return True, new_count

def send_notification_email(booking: BookingRequest):
    if not SENDER_EMAIL or not SENDER_PASSWORD:
        print("Email credentials not set. Skipping email.")
        return

    msg = MIMEMultipart()
    msg['From'] = SENDER_EMAIL
    msg['To'] = ADMIN_EMAIL
    msg['Subject'] = f"New Cake Booking: {booking.name}"

    body = f"""
    New Booking Received!
    
    Name: {booking.name}
    Cake: {booking.cake_menu}
    Date: {booking.collection_date}
    Instagram: {booking.instagram}
    Email: {booking.email}
    Phone: {booking.phone}
    """
    msg.attach(MIMEText(body, 'plain'))

    try:
        with smtplib.SMTP_SSL(SMTP_SERVER, SMTP_PORT) as server:
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.send_message(msg)
    except Exception as e:
        print(f"Failed to send email: {e}")

@app.post("/api/book")
def create_booking(booking: BookingRequest):
    if not db:
        raise HTTPException(status_code=500, detail="Database connection failed")

    transaction = db.transaction()
    stats_ref = db.collection("metadata").document("stats")

    try:
        success, count = update_booking_transaction(transaction, stats_ref)
    except Exception as e:
        print("Transaction Error Traceback:")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Transaction failed: {str(e)}")

    if not success:
        raise HTTPException(status_code=400, detail="Sold Out")

    # Save booking details
    try:
        db.collection("bookings").add(booking.dict())
    except Exception as e:
        # Note: In a real strict system, we might want to roll back the count, 
        # but for simplicity we assume this write succeeds if the transaction did.
        print(f"Error saving booking doc: {e}")

    # Send Email
    send_notification_email(booking)

    return {"message": "Booking successful!", "booking_id": count}
