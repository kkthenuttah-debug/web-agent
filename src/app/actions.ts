
'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';
import { FileNode } from '@/components/ide/file-explorer';
import { listFiles as listGenkitFiles } from '@genkit-ai/next/files';

// Helper to convert array of FileNode to a flat map for the AI
const getFileTreeAsJson = (files: FileNode[]) => {
  const fileMap: { [key: string]: string } = {};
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

export async function listFilesAction() {
  return await listGenkitFiles();
}

export async function continueConversationAction(
    prompt: string,
    files: FileNode[],
    setMessages: (fn: (prev: any[]) => any[]) => void
) {
    let lastThoughtTime = Date.now();

    const result = await performFileOperations(
        {
        instructions: prompt,
        fileTree: getFileTreeAsJson(files),
        },
        // This is the 'report' function passed to the Genkit flow
        (thought: {thought: string; action: string}) => {
            const thoughtId = String(Date.now());
            const newThoughtMessage = {
                id: thoughtId,
                type: 'thought',
                ...thought,
            };
            setMessages(prev => [...prev, newThoughtMessage]);
            lastThoughtTime = Date.now();
        }
    );

    const { summary, operations } = result;

    const finalSummaryMessage = {
        id: String(Date.now()),
        type: 'final_summary',
        text: summary,
    };

    if (operations.length > 0) {
        const actionSummaryMessage = {
            id: String(Date.now()) + '-actions',
            type: 'action_summary',
            summary: `${operations.length} edit${operations.length > 1 ? 's' : ''} made`,
            operationCount: operations.length,
        };
        setMessages((prev: any[]) => [...prev, actionSummaryMessage, finalSummaryMessage]);
    } else {
        setMessages((prev: any[]) => [...prev, finalSummaryMessage]);
    }
    return result;
}
