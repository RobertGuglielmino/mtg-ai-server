import { VercelRequest, VercelResponse } from '@vercel/node';
import { getMockData, mockAnswer } from '../utils/mocks';
import { callAnthropicAPI } from '../utils/models';
import { initializeWeaviate } from '../utils/weaviate-client';

class MultiCollectionRAG {
    private client: any = null;
    private rulesCollection: any = null;
    private rulingsCollection: any = null;
    private cardsCollection: any = null;
    private isInitialized: boolean = false;
    private initPromise: Promise<void> | null = null;

    async initialize() {
        if (this.initPromise) {
            return this.initPromise;
        }

        this.client = await initializeWeaviate();

        this.rulesCollection = this.client.collections.use(process.env.RULES_COLLECTION);
        this.rulingsCollection = this.client.collections.use(process.env.RULINGS_COLLECTION);
        this.cardsCollection = this.client.collections.use(process.env.CARDS_COLLECTION);
    }


    async ensureInitialized() {
        if (!this.isInitialized) {
            await this.initialize();
        }
    }

    async queryNearText(collection: any, query: string, limit: number = 5) {
        if (!this.client) {
            return getMockData(query).rules.slice(0, limit);
        }

        return collection.query.nearText(query, {
            limit: limit,
            returnMetadata: ['score']
        });
    }

    async searchAllCollections(query: string, limit: number = 5) {
        await this.ensureInitialized();

        if (!this.client) {
            const mockData = getMockData(query);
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
            rules: rulesResponse.objects.map((obj: any) => ({
                content: obj.rule || "No rule content",
                score: obj._additional?.certainty || 0.5,
                collection: "rules",
            })),
            rulings: rulingsResponse.objects.map((obj: any) => ({
                content: `Card: ${obj.name || "Unknown"}\nRulings: ${obj.rulings || "No rulings"
                    }`,
                score: obj._additional?.certainty || 0.5,
                collection: "rulings",
            })),
            cards: cardsResponse.objects.map((obj: any) => ({
                content: `Card: ${obj.name || "Unknown"}\nType: ${obj.type || ""
                    }\nText: ${obj.text || ""}\nMana Cost: ${obj.manaCost || ""}`,
                score: obj._additional?.certainty || 0.5,
                collection: "cards",
            })),
        };
    }

    async getTopResultsAcrossCollections(query: string, totalLimit: number = 10) {
        const allResults = await this.searchAllCollections(query, totalLimit);

        const flattened: any[] = [];
        for (const [collectionName, items] of Object.entries(allResults)) {
            flattened.push(...(items as any[]));
        }

        flattened.sort((a, b) => b.score - a.score);
        return flattened.slice(0, totalLimit);
    }

    async hybridSearchAndGenerate(query: string) {
        const topResults = await this.getTopResultsAcrossCollections(query, 10);

        const combinedContext: any[] = [];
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
            } catch (error: any) {
                console.log("Anthropic API error, using enhanced mock:", error.message);
            }
        }

        return mockAnswer(query, contextStr);
    }

}

let ragInstance: MultiCollectionRAG | null = null;

async function getRagInstance() {
    if (!ragInstance) {
        ragInstance = new MultiCollectionRAG();
        await ragInstance.initialize();
    }
    return ragInstance;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({ error: "Message is required" });
        }

        const rag = await getRagInstance();
        const result = await rag.hybridSearchAndGenerate(message);

        return res.status(200).json(result);
    } catch (error: any) {
        console.error("Error processing request:", error);
        return res.status(500).json({
            error: "Internal server error",
            details: error.message
        });
    }
}