const BASE_URL = "https://api.example.com";
const TIMEOUT = 5000;
const MAX_RETRIES = 3;
const PAGE_SIZE = 20;

interface RequestOptions {
    method?: string;
    body?: object;
    headers?: Record<string, string>;
}

async function fetchWithRetry(url: string, options: RequestOptions = {}): Promise<any> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), TIMEOUT);

            const response = await fetch(url, {
                method: options.method || "GET",
                headers: {
                    "Content-Type": "application/json",
                    ...options.headers,
                },
                body: options.body ? JSON.stringify(options.body) : undefined,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return await response.json();
        } catch (err) {
            lastError = err as Error;
            if (attempt < MAX_RETRIES - 1) {
                await new Promise(resolve => setTimeout(resolve, 200 * Math.pow(2, attempt)));
            }
        }
    }

    throw lastError;
}

async function fetchAllPages(endpoint: string): Promise<any[]> {
    let page = 0;
    const results: any[] = [];

    while (true) {
        const data = await fetchWithRetry(
            `${BASE_URL}/${endpoint}?page=${page}&limit=${PAGE_SIZE}`
        );
        if (!data || data.items?.length === 0) break;
        results.push(...(data.items || []));
        if (!data.hasMore) break;
        page++;
    }

    return results;
}

export { fetchWithRetry, fetchAllPages };
