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
  const {stream, response} = await performFileOperations(
    {
      instructions: prompt,
      fileTree: getFileTreeAsJson(files),
    },
    updateThoughts
  );

  // Stream tool requests back to the client.
  for await (const chunk of stream) {
    if (chunk.type === 'toolRequest') {
      // We are not executing the tool here, just passing the thought back.
      // The tool execution within the flow handles the 'report' call.
    }
  }

  // Once streaming is complete, return the final structured response.
  const result = await response;
  return result.output!;
}
