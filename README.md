# DreamCatcher

DreamCatcher is a full-stack dream journal that lets users record dreams and generate thoughtful AI interpretations. It uses a Node.js and Express API, a PostgreSQL database, and a responsive vanilla JavaScript frontend.

This project was made as part of the Scrimba course [Intro to DevOps](https://scrimba.com/intro-to-devops-c0tjgdu6ks).

## Features

- Create, view, and delete dream journal entries
- Generate AI interpretations for new dreams
- View entries in descending creation-date order
- Validate dream text before submitting it to the AI provider or database
- Return health status and database connectivity information
- Run as a Docker container
- Use PostgreSQL for persistent application data
- Serve the frontend and API from the same Node.js application

## Tech Stack

- **Frontend:** HTML, CSS, and vanilla JavaScript
- **Backend:** Node.js and Express
- **Database:** PostgreSQL with `pg`
- **AI providers:** OpenAI, with a Gemini adapter also available
- **Containerization:** Docker
- **Hosting-independent configuration:** Environment variables

## Project Structure

```text
dream-catcher/
├── config/
│   ├── database.js         # PostgreSQL connection pool
│   └── database-init.js    # Creates the dreams table
├── public/
│   ├── index.html          # Journal interface
│   ├── styles.css          # Application styles
│   ├── app.js              # Frontend API calls and UI behavior
│   └── dream-logo.png      # Application logo
├── routes/
│   └── dreams.js           # Dream CRUD API routes
├── utils/
│   ├── ai-openai.js        # OpenAI interpretation provider
│   ├── ai-gemini.js        # Gemini interpretation provider
│   └── validateText.js     # Dream input validation
├── Dockerfile              # Production container definition
├── server.js               # Express setup and application startup
└── package.json            # Scripts and dependencies
```

## Prerequisites

- Node.js 20 or newer
- npm
- A PostgreSQL database
- An OpenAI API key, or a configured Gemini provider
- Docker if you want to run the application in a container

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | None | PostgreSQL connection string |
| `OPENAI_API_KEY` | For OpenAI | None | API key used by the OpenAI adapter |
| `OPENAI_MODEL` | No | `gpt-4o-mini` | OpenAI chat model |
| `PORT` | No | `3001` | HTTP listening port |
| `NODE_ENV` | No | None | Set to `production` to enable Helmet security headers |

Create an environment file or export these variables in your shell:

```bash
export DATABASE_URL="postgresql://username:password@localhost:5432/dreamcatcher"
export OPENAI_API_KEY="your-openai-api-key"
export OPENAI_MODEL="gpt-4o-mini"
export PORT="3001"
export NODE_ENV="production"
```

On Windows PowerShell, set variables with:

```powershell
$env:DATABASE_URL="postgresql://username:password@localhost:5432/dreamcatcher"
$env:OPENAI_API_KEY="your-openai-api-key"
$env:OPENAI_MODEL="gpt-4o-mini"
$env:PORT="3001"
$env:NODE_ENV="production"
```

## Local Development

Install dependencies:

```bash
npm install
```

Start the server:

```bash
npm start
```

For automatic restarts during development:

```bash
npm run dev
```

The application will be available at:

```text
http://localhost:3001
```

The port can be changed with the `PORT` environment variable.

The server initializes the `dreams` table before it begins listening. The table uses:

- `id`: PostgreSQL serial primary key
- `dream_text`: Required dream text
- `interpretation`: Generated AI interpretation
- `created_at`: Timestamp with a current-time default

## Docker

The included `Dockerfile` uses Node.js 20 and exposes port `3001`.

Build the image:

```bash
docker build -t dream-catcher .
```

Run the container:

```bash
docker run --rm -p 3001:3001 \
  -e DATABASE_URL="postgresql://username:password@host.docker.internal:5432/dreamcatcher" \
  -e OPENAI_API_KEY="your-openai-api-key" \
  -e NODE_ENV="production" \
  dream-catcher
```

In Docker Desktop, `host.docker.internal` can refer to a PostgreSQL server running on the host machine. Replace it with the appropriate PostgreSQL host for your deployment.

## Switching AI Providers

The active provider is selected in [routes/dreams.js](routes/dreams.js). OpenAI is currently imported:

```javascript
import { getDreamInterpretation } from '../utils/ai-openai.js';
```

To use the included Gemini adapter instead, change the import to:

```javascript
import { getDreamInterpretation } from '../utils/ai-gemini.js';
```

Configure any additional provider credentials required by the selected adapter.

## API Endpoints

All data endpoints are mounted below `/api/dreams`.

### List Dreams

```http
GET /api/dreams
```

Returns an array of dreams ordered from newest to oldest.

### Get One Dream

```http
GET /api/dreams/:id
```

Returns one dream or `404 Not Found` if the ID does not exist.

### Create a Dream

```http
POST /api/dreams
Content-Type: application/json

{
  "dream_text": "I was flying over a quiet ocean."
}
```

Dream text must be a non-empty string of 5,000 characters or fewer. Whitespace is trimmed before it is stored or sent to the AI provider. Successful creation returns `201 Created`.

### Delete a Dream

```http
DELETE /api/dreams/:id
```

Returns a success message or `404 Not Found` if the ID does not exist.

### Health Check

```http
GET /health
```

Runs `SELECT 1` against PostgreSQL.

- Returns `200 OK` with database status `connected` when PostgreSQL responds
- Returns `503 Service Unavailable` with database status `disconnected` when it does not

## Usage

1. Open the application in a browser.
2. Enter a dream description in the text area.
3. Submit the form to request an AI interpretation.
4. Review your saved dream in the journal.
5. Use the delete action to remove a dream.

## Learn with Scrimba

I code with [Scrimba](https://scrimba.com/?via=u01b2oq) to practice and learn new skills. Use code for a discount subscription.

## License

MIT
