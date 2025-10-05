'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';
import type { FileNode } from '@/components/ide/file-explorer';

const getFileTreeAsJson = (files: FileNode[]) => {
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

export async function* continueConversation(prompt: string, files: FileNode[]) {
    const {stream, response} = await performFileOperations({
        instructions: prompt,
        fileTree: JSON.stringify(getFileTreeAsJson(files), null, 2),
    });

    for await (const chunk of stream) {
        if (chunk.type === 'toolRequest') {
        if (chunk.toolRequest.name === 'agentThought') {
            yield {type: 'thought', data: chunk.toolRequest.input};
        }
        }
    }

    const finalResponse = await response;
    yield {type: 'result', data: finalResponse.output!};
}
