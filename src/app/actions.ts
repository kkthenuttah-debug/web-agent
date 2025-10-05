'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';
import { FileNode } from '@/components/ide/file-explorer';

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

export async function continueConversation(
    prompt: string,
    files: FileNode[],
    report: (thought: {thought: string; action: string}) => void
) {
    const result = await performFileOperations(
        {
        instructions: prompt,
        fileTree: getFileTreeAsJson(files),
        },
        report
    );

    return result;
}
