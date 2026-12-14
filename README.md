# Sahayak One — with Groq AI

A multilingual, age-adaptive public-service website that brings three tools together:

- **Scam Checker** — paste a suspicious SMS, link or offer and get a risk score, red flags and safe next steps.
- **Scheme Advisor** — a five-question eligibility guide for major Indian government schemes, with official links.
- **Age-friendly AI Assistant** — a live Groq-powered assistant with a tone and layout that adapts to Child, Teen, Adult and Senior profiles.

The assistant also keeps a built-in offline fallback, so the site still works if the API is down or not configured.

## Quick start

1. Get a free API key from [console.groq.com/keys](https://console.groq.com/keys).
2. Copy `.env.example` to `.env` and add your key:

```bash
cp .env.example .env
```

```env
GROQ_API_KEY=gsk_your_key_here
GROQ_MODEL=llama-3.3-70b-versatile
```

3. Install dependencies and start the server:

```bash
npm install
npm start
```

4. Open `http://localhost:3000`.

The Express server serves the website and keeps the API key on the backend. Never put the Groq key in `public/app.js` or any browser file.

## Project structure

```text
sahayak_one/
├── server.js          # Groq proxy + static file server
├── package.json
├── .env.example
├── .gitignore
├── README.md
└── public/
    ├── index.html
    ├── styles.css
    ├── app.js
    ├── manifest.json
    ├── sw.js
    └── icon.svg
```

## How the AI connection works

```text
Browser → POST /api/chat → Express server → Groq API
                                ↑
                         GROQ_API_KEY
```

The browser sends only `message`, `age` and `language`. The server adds the safety instructions and the age-appropriate style, then calls Groq's OpenAI-compatible endpoint.


## Offline access

After the first successful visit through `http://localhost:3000` (or an HTTPS deployment), the service worker caches the entire app shell. The site can then reopen without internet.

The **AI Assistant works offline too**, using a built-in rule-based knowledge base for common topics:

- scam and fraud checks
- how to report cyber fraud
- farmer and student schemes
- Aadhaar safety
- general scheme guidance

The live Groq model needs internet. When the connection is lost, the assistant automatically switches to the built-in offline helper and labels the reply as offline. A status badge in the chat header shows whether live AI or offline mode is active.

On supported browsers, an install button appears in the top bar. Installing the site makes it available like an app and improves offline access. Service workers require `localhost` or HTTPS — opening `index.html` directly with `file://` will not enable offline caching.

## Configuration

| Variable | Required | Default |
|---|---|---|
| `GROQ_API_KEY` | Yes | — |
| `GROQ_MODEL` | No | `llama-3.3-70b-versatile` |
| `PORT` | No | `3000` |

You can switch models by changing `GROQ_MODEL` in `.env`. Check [console.groq.com/docs/models](https://console.groq.com/docs/models) for currently available models.

## API routes

### `POST /api/chat`

Request:

```json
{
  "message": "How do I report cyber fraud?",
  "age": "adult",
  "language": "en"
}
```

Response:

```json
{
  "reply": "Call 1930 immediately..."
}
```

### `GET /api/health`

Returns the configured provider and model without exposing the API key.

## Free-tier notes

- Groq offers a free tier with request and token limits. Limits can change, so check your Groq console for current quotas.
- Free tiers are suitable for demos and light use, not guaranteed permanent production capacity.
- For a public launch, add authentication, stronger abuse protection, monitoring and a privacy notice.
- Avoid sending sensitive personal data to any free AI tier without user consent.

## Languages

Twelve languages: English, Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam, Punjabi, Odia and Urdu. Urdu uses a right-to-left layout.

## Safety notes

- The scam checker uses transparent keyword and pattern heuristics. It is a helpful first screen, not a guarantee.
- Scheme information is a simplified educational guide. Always verify eligibility, documents and deadlines on the official government portal.
- For real emergencies call 112. For cyber fraud in India call 1930 or visit cybercrime.gov.in.

## Deploying

The app needs a Node.js host because of the API proxy. Render, Railway, Fly.io and similar services work. Set `GROQ_API_KEY` in the host's environment-variable settings, not in the repository.

Do not deploy only the `public/` folder: the AI assistant needs `server.js` to keep the key secure.
