'use server';

import {performFileOperations} from '@/ai/flows/perform-file-operations';
import {FileNode} from '@/components/ide/file-explorer';
import {AgentThoughtSchema} from '@/ai/genkit';
import {z} from 'zod';

// Helper to convert array of FileNode to a flat map for the AI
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

export async function continueConversation(
  prompt: string,
  files: FileNode[],
  updateThoughts: (thought: z.infer<typeof AgentThoughtSchema>) => void
) {
  const result = await performFileOperations(
    {
      instructions: prompt,
      fileTree: JSON.stringify(getFileTreeAsJson(files), null, 2),
    },
    updateThoughts
  );
  return result;
}
