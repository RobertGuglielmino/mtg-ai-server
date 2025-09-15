# MTG RAG Backend Server

A backend server for Magic: The Gathering RAG (Retrieval-Augmented Generation) that works with Weaviate and Anthropic Claude. This server is designed to run server-side since the Weaviate v3 client requires a Node.js environment and doesn't work in browsers.

## Quick Start

### Option 1: Local Development Server

1. **Install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env with your actual API keys and configuration
```

3. **Run the development server:**
```bash
npm run dev
```

The server will start on `http://localhost:3001`

**API Endpoints:**
- `POST /api/query` - Send MTG questions
- `GET /health` - Health check

### Option 2: Vercel Deployment

1. **Install Vercel CLI:**
```bash
npm install -g vercel
```

2. **Deploy to Vercel:**
```bash
vercel
```

3. **Set environment variables in Vercel dashboard:**
   - Go to your project settings
   - Add all environment variables from `.env.example`

4. **Test your deployment:**
   - Your API will be available at `https://your-app.vercel.app/api/query`

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `WEAVIATE_URL` | No* | Your Weaviate cluster URL |
| `WEAVIATE_API` | No* | Your Weaviate API key |
| `MTG_OFFICIAL_RULES` | No* | Name of your rules collection |
| `MTG_RULINGS` | No* | Name of your rulings collection |
| `MTG_CARDS` | No* | Name of your cards collection |
| `ANTHROPIC_API_KEY` | No* | Your Anthropic API key |
| `PORT` | No | Port for local development (default: 3001) |

*Not strictly required - the server will use mock data if these are not provided.

## API Usage

### Request
```bash
curl -X POST http://localhost:3001/api/query \
  -H "Content-Type: application/json" \
  -d '{"message": "How does the stack work in Magic?"}'
```

### Response
```json
{
  "answer": "The stack in Magic: The Gathering is a zone where spells and abilities wait to resolve..."
}
```

## Frontend Integration

Use the provided React component or call the API directly:

```typescript
const response = await fetch('/api/query', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ message: 'Your question here' }),
});

const data = await response.json();
console.log(data.answer);
```

## Development vs Production

- **Development**: Uses `http://localhost:3001/api/query`
- **Production**: Uses relative path `/api/query`

The frontend component automatically detects the environment and uses the appropriate URL.

## Mock Data

When Weaviate or Anthropic credentials are not provided, the server automatically falls back to mock data, making it easy to develop and test without external dependencies.

## Troubleshooting

### Common Issues

1. **"fetch failed" errors**: Make sure you're running the server-side code in a Node.js environment, not in the browser.

2. **CORS errors**: The server includes CORS headers for development. For production, make sure your frontend and backend are on the same domain.

3. **Environment variables not loading**: Make sure your `.env` file is in the root directory and restart the server after making changes.

### Weaviate Connection Issues

If you're having trouble connecting to Weaviate:

1. Ensure you're using the full HTTPS REST endpoint URL
2. Verify your API key is correct
3. Check that your collection names match what's in Weaviate
4. Try increasing timeout settings if you're behind a proxy

## Scripts

- `npm start` - Run production server
- `npm run dev` - Run development server with nodemon
- `npm run vercel-dev` - Run with Vercel dev server