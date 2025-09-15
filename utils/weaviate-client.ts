import weaviate from "weaviate-client";

export async function initializeWeaviate() {
    try {

        if (!process.env.WEAVIATE_URL || !process.env.WEAVIATE_API) {
            console.log("Weaviate credentials not found, using mock data");
            return;
        }

        const client = await weaviate.connectToWeaviateCloud(process.env.WEAVIATE_URL, {
            authCredentials: new weaviate.ApiKey(process.env.WEAVIATE_API),
        });

        const ready = await client.isReady();
        console.log("Weaviate ready:", ready);

        return client;
    } catch (error: any) {
        console.log("Failed to connect to Weaviate, using mock data:", error.message);

        return null;
    }
}