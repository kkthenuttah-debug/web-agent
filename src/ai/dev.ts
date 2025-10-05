import { config } from 'dotenv';
config();

import '@/ai/flows/suggest-next-steps.ts';
import '@/ai/flows/generate-initial-app.ts';
import '@/ai/flows/interpret-and-implement-instructions.ts';
import '@/ai/flows/generate-api-integration-code.ts';