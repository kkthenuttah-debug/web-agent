'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';
import type { FileNode } from '@/components/ide/file-explorer';
import { createStreamableValue } from 'ai/rsc';

const getFileTreeAsJson = (files: FileNode[]): Record<string, string> => {
    const fileMap: {[key: string]: string} = {};
    const traverse = (nodes: FileNode[]) => {
      nodes.forEach(node => {
        if (node.type === 'file') {
          fileMap[node.path] = node.content || '';
        }
        if (node.children) {
          traverse(node.children);
        }
      });
    };
    traverse(files);
    return fileMap;
};

export async function continueConversation(prompt: string, files: FileNode[]) {
    const streamable = createStreamableValue();

    (async () => {
        const {stream, response} = await performFileOperations({
            instructions: prompt,
            fileTree: JSON.stringify(getFileTreeAsJson(files), null, 2),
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
