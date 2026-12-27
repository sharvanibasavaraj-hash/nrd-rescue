# NDR Rescue
AI agent that recovers failed deliveries over a WhatsApp-style chat and writes results to the TMS.

## Run
1. `npm install`
2. Copy `.env.example` to `.env` and fill it in.
3. `npm run dev`, open http://localhost:3000

## Deploy (Render)
Build `npm install`, start `npm start`, add the .env values as environment variables.

## Known limits
- Data is a JSON file and is lost on redeploy on free hosting.
- Address text reaches the LLM (needed to extract it); phones and emails are masked.
- Writes happen as soon as details are complete, then are repeated back.
- One brand config (`brands.json`). Voice reminder calls a single demo number.