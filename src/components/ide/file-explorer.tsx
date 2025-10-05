
"use client";

import { Folder, FileText, ChevronRight } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import React from 'react';

export interface FileNode {
  name: string;
  type: 'file' | 'folder';
  path: string;
  content?: string;
  children?: FileNode[];
}

interface FileTreeProps {
  node: FileNode;
  onSelectFile: (path: string) => void;
  activeFile: string | null;
  level?: number;
}

const FileTree: React.FC<FileTreeProps> = ({ node, onSelectFile, activeFile, level = 0 }) => {
  const [isOpen, setIsOpen] = React.useState(level < 2); // Auto-expand first 2 levels

  const isFolder = node.type === 'folder';
  const isSelected = activeFile === node.path;

  if (isFolder) {
    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="w-full text-left">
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
          {node.children?.map((child) => (
            <FileTree key={child.path} node={child} onSelectFile={onSelectFile} activeFile={activeFile} level={level + 1} />
          ))}
        </CollapsibleContent>
      </Collapsible>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-muted cursor-pointer",
        isSelected && "bg-accent text-accent-foreground"
      )}
      style={{ paddingLeft: `${level * 1 + 0.5}rem` }}
      onClick={() => onSelectFile(node.path)}
    >
      <div className="w-4 h-4 flex-shrink-0" /> {/* Spacer for alignment with folder chevron */}
      <FileText className="h-4 w-4 text-gray-500 flex-shrink-0" />
      <span className="truncate">{node.name}</span>
    </div>
  );
};

interface FileExplorerProps {
  files: FileNode[];
  onSelectFile: (path: string) => void;
  activeFile: string | null;
}

export function FileExplorer({ files, onSelectFile, activeFile }: FileExplorerProps) {
  return (
    <div className="h-full bg-card border-r">
      <div className="p-2 border-b">
        <h2 className="text-sm font-semibold text-foreground">File Explorer</h2>
      </div>
      <ScrollArea className="h-[calc(100%-2.8rem)]">
        <div className="p-2">
          {files.map((node) => (
            <FileTree key={node.path} node={node} onSelectFile={onSelectFile} activeFile={activeFile} />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
