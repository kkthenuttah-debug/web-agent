'use server';

import { listFiles } from '@genkit-ai/next/files';

export async function listServerFiles() {
    return await listFiles();
}
