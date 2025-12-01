# Cake Booking Website

A "First Come, First Served" booking system limited to 10 users per session. Built with React (Vite), FastAPI, and Firebase.

## Tech Stack

- **Frontend:** React, Tailwind CSS, Vite
- **Backend:** Python, FastAPI
- **Database:** Firebase Firestore (for atomic transactions)
- **Deployment:** Vercel (Serverless Functions)

## Prerequisites

- Node.js (v16+)
- Python (v3.9+)
- Firebase Project (with Firestore enabled)
- Gmail Account (for email notifications)

## Local Development Setup

### 1. Backend Setup

1.  Navigate to the project root.
2.  Create a virtual environment:
    ```bash
    python -m venv venv
    ```
3.  Activate the virtual environment:
    -   **Windows:** `venv\Scripts\activate`
    -   **Mac/Linux:** `source venv/bin/activate`
4.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
5.  **Environment Variables:**
    Create a `.env` file (or set them in your shell) with the following:
    ```bash
    # Path to your Firebase Service Account JSON file (for local dev)
    # OR the JSON content string (for Vercel)
    FIREBASE_CREDENTIALS='{"type": "service_account", ...}' 
    
    # Email Settings (Gmail App Password recommended)
    EMAIL_USER=your-email@gmail.com
    EMAIL_PASS=your-app-password
    ADMIN_EMAIL=admin-email@example.com
    ```
    *Note: For local dev, you might need to modify `api/app.py` slightly to load from a file if you don't want to put the huge JSON string in an env var, or just export the variable.*

6.  Run the backend server:
    ```bash
    uvicorn api.app:app --reload
    ```
    The API will be available at `http://127.0.0.1:8000`.

### 2. Frontend Setup

1.  Open a new terminal and navigate to the project root.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Run the development server:
    ```bash
    npm run dev
    ```
    The frontend will be available at `http://localhost:5173`.
    *Note: The `vite.config.js` is configured to proxy `/api` requests to `http://127.0.0.1:8000`.*

## Deployment (Vercel)

1.  Push the code to a GitHub repository.
2.  Import the project into Vercel.
3.  **Build Settings:**
    -   Framework Preset: Vite
    -   Root Directory: `./`
    -   Build Command: `npm run build`
    -   Output Directory: `dist`
4.  **Environment Variables:**
    Add the following variables in the Vercel Project Settings:
    -   `FIREBASE_CREDENTIALS`: The **content** of your Firebase Service Account JSON file (minified).
    -   `EMAIL_USER`: Your Gmail address.
    -   `EMAIL_PASS`: Your Gmail App Password.
    -   `ADMIN_EMAIL`: The email to receive booking notifications.

## Project Structure

```
.
├── api/                # FastAPI Backend
│   └── app.py
├── src/                # React Frontend
│   ├── App.jsx
│   └── ...
├── vercel.json         # Vercel Configuration
├── requirements.txt    # Python Dependencies
├── package.json        # Frontend Dependencies
└── ...
```
