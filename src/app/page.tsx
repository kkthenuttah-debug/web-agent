
'use client';

import { useState } from 'react';
import { Header } from '@/components/ide/header';
import { FileExplorer, FileNode } from '@/components/ide/file-explorer';
import { EditorPanel } from '@/components/ide/editor-panel';
import { ChatPanel } from '@/components/ide/chat-panel';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { VITE_PROJECT_STRUCTURE } from '@/lib/vite-project-structure';

export default function Home() {
  const [files, setFiles] = useState<FileNode[]>(VITE_PROJECT_STRUCTURE);
  const [openFiles, setOpenFiles] = useState<string[]>(['src/App.tsx']);
  const [activeFile, setActiveFile] = useState<string | null>('src/App.tsx');

  const getFileContent = (path: string): string | undefined => {
    const findFile = (nodes: FileNode[], path: string): FileNode | undefined => {
      for (const node of nodes) {
        if (node.path === path) {
          return node;
        }
        if (node.children) {
          const found = findFile(node.children, path);
          if (found) return found;
        }
      }
    };
    const file = findFile(files, path);
    return file?.content;
  };

  const handleFileSelect = (path: string) => {
    if (!openFiles.includes(path)) {
      setOpenFiles([...openFiles, path]);
    }
    setActiveFile(path);
  };

  const handleCloseFile = (path: string) => {
    const newOpenFiles = openFiles.filter(p => p !== path);
    setOpenFiles(newOpenFiles);
    if (activeFile === path) {
      setActiveFile(newOpenFiles.length > 0 ? newOpenFiles[newOpenFiles.length - 1] : null);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Header />
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full w-full">
          <ResizablePanel defaultSize={15} minSize={10} maxSize={25}>
            <FileExplorer
              files={files}
              onSelectFile={handleFileSelect}
              activeFile={activeFile}
            />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={55} minSize={30}>
            <EditorPanel
              openFiles={openFiles}
              activeFile={activeFile}
              onCloseFile={handleCloseFile}
              onSelectFile={setActiveFile}
              getFileContent={getFileContent}
            />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={30} minSize={20} maxSize={40}>
            <ChatPanel
              files={files}
              setFiles={setFiles}
              openFiles={openFiles}
              setOpenFiles={setOpenFiles}
              setActiveFile={setActiveFile}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
