# TechTwin

Find your college **Tech Twin** using your paired Twin Code (e.g. `FLAME-980`).

## Features
- **Dark Chrome Pixel-Bot Aesthetic** matching the TechTwin story card theme with a fading blue pixel halftone grid.
- **Strict `@adypu.edu.in` Email Restriction** enforced both client-side and server-side (`^e\d{2}b[a-z0-9._-]+@adypu\.edu\.in$`).
- **OTP Verification** before locking a code (local preview OTP shown automatically when SMTP isn't configured).
- **One Twin Code Per Email ID** enforced atomically in the backend.
- **Max 2 Students Per Exact Code** — prevents a 3rd student from claiming an already-paired code.
- **Persistent Storage** (`data/techtwin.json`) remembers student names, emails, optional Instagram/WhatsApp handles, codes, and matches across refreshes and restarts.
- **Privacy First** — personal info is only revealed to a student's verified Tech Twin after an exact match.
- **9:16 Story Card Download & Share** powered by `html-to-image`.

## Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### Testing a Match Locally
1. Open the app, sign in with `e26b0001@adypu.edu.in` (Name: Student A), enter the preview OTP, and lock `FLAME-980`.
2. Open an incognito window, sign in with `e26b0002@adypu.edu.in` (Name: Student B), enter the preview OTP, and lock `FLAME-980`.
3. Both students instantly match and can download their 9:16 Match Story Card!
