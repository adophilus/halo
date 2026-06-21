// Stub for Node.js 'stream/promises' (not available via browser polyfill)
// Used by 0G Compute SDK for file pipeline operations — never runs in browser context
export async function pipeline(...args: any[]): Promise<void> {}
export async function finished(stream: any): Promise<void> {}
export default { pipeline, finished };
