import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import weaviate from "weaviate-client";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

class MultiCollectionRAG {
  constructor() {
    this.client = null;
    this.rulesCollection = null;
    this.rulingsCollection = null;
    this.cardsCollection = null;
    this.isInitialized = false;
    this.initPromise = null;
  }

  async initialize() {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._initializeClient();
    await this.initPromise;
    return this.initPromise;
  }

  async _initializeClient() {
    try {
      if (!process.env.WEAVIATE_URL || !process.env.WEAVIATE_API) {
        console.log("Weaviate credentials not found, using mock data");
        this.isInitialized = true;
        return;
      }

      console.log("Connecting to Weaviate...");

      this.client = await weaviate.connectToWeaviateCloud(process.env.WEAVIATE_URL, {
        authCredentials: new weaviate.ApiKey(process.env.WEAVIATE_API),
      });

      const ready = await this.client.isReady();
      console.log("Weaviate ready:", ready);

      this.rulesCollection = this.client.collections.use(process.env.RULES_COLLECTION);
      this.rulingsCollection = this.client.collections.use(process.env.RULINGS_COLLECTION);
      this.cardsCollection = this.client.collections.use(process.env.CARDS_COLLECTION);

      console.log("Skipping schema check - collections ready");

      console.log("Connected to Weaviate successfully");
      this.isInitialized = true;
    } catch (error) {
      console.log("Failed to connect to Weaviate, using mock data:", error.message);
      this.client = null;
      this.isInitialized = true;
    }
  }

  async ensureInitialized() {
    if (!this.isInitialized) {
      await this.initialize();
    }
  }


  async queryNearText(collection, query, limit = 5) {
    if (!this.client) {
      return this.getMockData(query).rules.slice(0, limit);
    }

    return collection.query.nearText(query, {
      limit: limit,
      returnMetadata: ['score']
    });
  }

  async searchAllCollections(query, limit = 5) {
    await this.ensureInitialized();

    if (!this.client) {
      const mockData = this.getMockData(query);
      return {
        rules: mockData.rules.slice(0, limit),
        rulings: mockData.rulings.slice(0, Math.min(5, mockData.rulings.length)),
        cards: mockData.cards.slice(0, Math.min(10, mockData.cards.length))
      };
    }

    const [rulesResponse, rulingsResponse, cardsResponse] = await Promise.all([
      this.queryNearText(this.rulesCollection, query, limit),
      this.queryNearText(this.rulingsCollection, query, 5),
      this.queryNearText(this.cardsCollection, query, 5),
    ]);


    return {
      rules: rulesResponse.objects.map((obj) => ({
        content: obj.rule || "No rule content",
        score: obj._additional?.certainty || 0.5,
        collection: "rules",
      })),
      rulings: rulingsResponse.objects.map((obj) => ({
        content: `Card: ${obj.name || "Unknown"}\nRulings: ${obj.rulings || "No rulings"
          }`,
        score: obj._additional?.certainty || 0.5,
        collection: "rulings",
      })),
      cards: cardsResponse.objects.map((obj) => ({
        content: `Card: ${obj.name || "Unknown"}\nType: ${obj.type || ""
          }\nText: ${obj.text || ""}\nMana Cost: ${obj.manaCost || ""}`,
        score: obj._additional?.certainty || 0.5,
        collection: "cards",
      })),
    };
  }

  async getTopResultsAcrossCollections(query, totalLimit = 10) {
    const allResults = await this.searchAllCollections(query, totalLimit);

    const flattened = [];
    for (const [collectionName, items] of Object.entries(allResults)) {
      flattened.push(...items);
    }

    flattened.sort((a, b) => b.score - a.score);
    return flattened.slice(0, totalLimit);
  }

  async hybridSearchAndGenerate(query) {
    const topResults = await this.getTopResultsAcrossCollections(query, 10);

    const combinedContext = [];
    const seenContent = new Set();

    for (const result of topResults) {
      if (!seenContent.has(result.content)) {
        combinedContext.push(result);
        seenContent.add(result.content);
      }
    }

    const contextStr = combinedContext
      .slice(0, 8)
      .map(
        (result) =>
          `[${result.collection.toUpperCase()} - Score: ${result.score.toFixed(
            3
          )}]: ${result.content}`
      )
      .join("\n\n");

    if (process.env.ANTHROPIC_API_KEY && contextStr.trim()) {
      try {
        const response = await callAnthropicAPI(query, contextStr);
        return { answer: response };
      } catch (error) {
        console.log("Anthropic API error, using enhanced mock:", error.message);
      }
    }

    // Enhanced mock response with context



    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`);
    }

    const data = await response.json();
    return data.content[0].text;
  }
}

let ragInstance = null;

async function getRagInstance() {
  if (!ragInstance) {
    ragInstance = new MultiCollectionRAG();
    await ragInstance.initialize();
  }
  return ragInstance;
}

app.post('/api/query', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const rag = await getRagInstance();
    const result = await rag.hybridSearchAndGenerate(message);

    return res.status(200).json(result);
  } catch (error) {
    console.error("Error processing request:", error);
    return res.status(500).json({
      error: "Internal server error",
      details: error.message
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`API endpoint: http://localhost:${PORT}/api/query`);
  });
}

// Export for Vercel
export default app;