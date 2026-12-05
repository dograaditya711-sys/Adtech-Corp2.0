# Adtech Corp

Professional PDF, image, video, and audio tools in one workspace.

## Requirements
- Node.js 18 or newer
- FFmpeg (required for video and audio processing)

## Setup

### Backend
    cd backend
    npm install
    npm start            # http://localhost:5000

### Frontend
    cd frontend
    npm install
    npm run dev          # http://localhost:5173

Open http://localhost:5173 in your browser.

## Production Build
    cd frontend
    npm run build        # output in frontend/dist

## Features
- Account registration and login (JWT authentication, bcrypt password hashing, SQLite database)
- PDF tools: merge, split, edit, rotate, compress, and convert
- Text to PDF with live preview
- Image, video, and audio editors
- Resume builder with ATS-friendly PDF export
- Core tools work without an account; signing in saves your file history

## Configuration
- Set a strong `JWT_SECRET` in `backend/.env` before deploying.
- Processed files are stored temporarily in `backend/downloads` and are automatically removed after 2 hours.
- Add a scheduled cleanup job for production environments.

## Notes
- Scanned PDFs require OCR (for example, tesseract.js), which is not included.
