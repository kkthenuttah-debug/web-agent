"use client";

import { Folder, FileText, ChevronRight } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import React from 'react';

// This component will be rendered on the server and passed to the client.
// In a real app, you'd fetch this from a server-side API.
// For this prototype, we'll keep it static but you can imagine it being dynamic.
const FILE_STRUCTURE = [
  {
    name: 'src',
    type: 'folder',
    children: [
      {
        name: 'app',
        type: 'folder',
        children: [
          { name: 'globals.css', type: 'file' },
          { name: 'layout.tsx', type: 'file' },
          { name: 'page.tsx', type: 'file' },
        ],
      },
      {
        name: 'components',
        type: 'folder',
        children: [
          { name: 'ide', type: 'folder', children: [
            { name: 'chat-panel.tsx', type: 'file' },
            { name: 'editor-panel.tsx', type: 'file' },
            { name: 'file-explorer.tsx', type: 'file' },
            { name: 'header.tsx', type: 'file' },
          ]},
          { name: 'ui', type: 'folder', children: [
            { name: 'button.tsx', type: 'file' },
            { name: 'card.tsx', type: 'file' },
            // ... other ui components
          ]}
        ],
      },
      {
        name: 'lib',
        type: 'folder',
        children: [
            { name: 'constants.ts', type: 'file' },
            { name: 'utils.ts', type: 'file' },
        ],
      },
    ],
  },
  { name: 'package.json', type: 'file' },
  { name: 'README.md', type: 'file' },
  { name: 'next.config.ts', type: 'file' },
  { name: 'tsconfig.json', type: 'file' },
];

interface FileNode {
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
}

const FileTree = ({ node, level = 0 }: { node: FileNode, level?: number }) => {
  const [isOpen, setIsOpen] = React.useState(node.name === 'src');

  if (node.type === 'folder') {
    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="w-full">
          <div
            className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted"
            style={{ paddingLeft: `${level * 1 + 0.5}rem` }}
          >
            <ChevronRight className={cn("h-4 w-4 transform transition-transform", isOpen && "rotate-90")} />
            <Folder className="h-4 w-4 text-blue-400" />
            <span>{node.name}</span>
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          {node.children?.map((child, index) => (
            <FileTree key={index} node={child} level={level + 1} />
          ))}
        </CollapsibleContent>
      </Collapsible>
    );
  }

  return (
    <div
      className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted"
      style={{ paddingLeft: `${level * 1 + 0.5}rem` }}
    >
      <div className="w-4 h-4"></div> {/* Spacer */}
      <FileText className="h-4 w-4 text-gray-500" />
      <span>{node.name}</span>
    </div>
  );
};


export function FileExplorer() {
  return (
    <div className="h-full bg-card border-r">
      <div className="p-2 border-b">
        <h2 className="text-sm font-semibold text-foreground">File Explorer</h2>
      </div>
      <ScrollArea className="h-[calc(100%-2.8rem)]">
        <div className="p-2">
          {FILE_STRUCTURE.map((node, index) => (
            <FileTree key={index} node={node} />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
