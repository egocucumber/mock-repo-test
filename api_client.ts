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

// TODO: replace with new pagination API
// async function fetchAllPages_old(endpoint: string): Promise<any[]> {
//     let page = 0;
//     const results = [];
//     while (true) {
//         const data = await fetchWithRetry(`${BASE_URL}/${endpoint}?page=${page}`);
//         if (!data || data.length === 0) {
//             break;
//         }
//         results.push(...data);
//         page++;
//     }
//     return results;
// }
//
// function buildQuery_old(params: Record<string, any>): string {
//     const parts = [];
//     for (const key in params) {
//         if (params[key] !== undefined) {
//             parts.push(`${key}=${encodeURIComponent(params[key])}`);
//         }
//     }
//     return parts.join('&');
// }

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
