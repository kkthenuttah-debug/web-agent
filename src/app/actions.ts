'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';
import { createStreamableValue, readStreamableValue } from 'ai/rsc';
import { AgentThoughtSchema } from '@/ai/genkit';

export async function continueConversation(prompt: string, fileTreeJson: string) {
    const streamable = createStreamableValue();

    (async () => {
        const {stream, response} = await performFileOperations({
            instructions: prompt,
            fileTree: fileTreeJson,
        });

        for await (const chunk of stream) {
            if (chunk.type === 'toolRequest') {
                if (chunk.toolRequest.name === 'agentThought') {
                    streamable.update({type: 'thought', data: chunk.toolRequest.input});
                }
            }
        }

        const finalResponse = await response;
        streamable.done({type: 'result', data: finalResponse.output!});
    })();

    return streamable.stream;
}
