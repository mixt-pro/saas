# Personal AI Voice Scheduler

A simple MVP web app to organize your schedule with voice or text.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000 in your browser.

## Build for production

```bash
npm run build
npm run start
```

Notes:
- Data is stored in your browser's localStorage.
- Voice recognition uses the browser Web Speech API (Chrome/Edge recommended).
- If speech recognition is unsupported, use the text input.
