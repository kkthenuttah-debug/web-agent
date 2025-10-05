
'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/ide/header';
import { FileExplorer, FileNode } from '@/components/ide/file-explorer';
import { EditorPanel } from '@/components/ide/editor-panel';
import { ChatPanel } from '@/components/ide/chat-panel';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { VITE_PROJECT_STRUCTURE } from '@/lib/vite-project-structure';
import { Bolt } from 'lucide-react';
import { useActions } from 'ai/rsc';

async function listFilesAction() {
  'use server';
  const { listFiles } = await import('@genkit-ai/next/lib/files');
  return await listFiles();
}

// Helper to convert the flat file map from the server to the hierarchical FileNode structure.
const buildFileTree = (files: Record<string, string>): FileNode[] => {
  const root: FileNode[] = [];
  const map: Record<string, FileNode> = {};

  // Initialize all nodes
  Object.keys(files).forEach(path => {
    const parts = path.split('/');
    parts.forEach((_, i) => {
      const currentPath = parts.slice(0, i + 1).join('/');
      if (!map[currentPath]) {
        const isFile = i === parts.length - 1;
        map[currentPath] = {
          name: parts[i],
          path: currentPath,
          type: isFile ? 'file' : 'folder',
          content: isFile ? files[path] : undefined,
          children: isFile ? undefined : [],
        };
      }
    });
  });

  // Build the tree
  Object.keys(map).forEach(path => {
    if (path.includes('/')) {
      const parentPath = path.substring(0, path.lastIndexOf('/'));
      if (map[parentPath] && map[parentPath].children) {
        // Avoid adding duplicates
        if (!map[parentPath].children!.some(child => child.path === path)) {
          map[parentPath].children!.push(map[path]);
        }
      }
    } else {
       if (!root.some(node => node.path === path)) {
          root.push(map[path]);
       }
    }
  });

  // Sort files and folders
  const sortNodes = (nodes: FileNode[]) => {
    nodes.sort((a, b) => {
      if (a.type === 'folder' && b.type === 'file') return -1;
      if (a.type === 'file' && b.type === 'folder') return 1;
      return a.name.localeCompare(b.name);
    });
    nodes.forEach(node => {
      if (node.children) sortNodes(node.children);
    });
  };

  sortNodes(root);
  return root;
};


export default function Home() {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [initialFilesLoaded, setInitialFilesLoaded] = useState(false);
  const { listFiles } = useActions({
    actions: {
      listFiles: listFilesAction,
    }
  });


  // Fetch initial files on component mount
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const serverFiles = await listFiles();
        const fileTree = buildFileTree(serverFiles);
        setFiles(fileTree);
        // Automatically open the main App file and set it as active
        const mainFile = 'src/app/page.tsx';
        if (serverFiles[mainFile] !== undefined) {
           setOpenFiles([mainFile]);
           setActiveFile(mainFile);
        } else if (Object.keys(serverFiles).length > 0) {
            const firstFile = Object.keys(serverFiles)[0];
            setOpenFiles([firstFile]);
            setActiveFile(firstFile);
        }

      } catch (error) {
        console.error("Failed to fetch initial project files:", error);
        // Fallback to Vite structure if server files are unavailable
        const fallbackTree = buildFileTree(VITE_PROJECT_STRUCTURE);
        setFiles(fallbackTree);
        const mainFile = 'src/App.tsx';
        if (VITE_PROJECT_STRUCTURE.find(f => f.path === mainFile)) {
            setOpenFiles([mainFile]);
            setActiveFile(mainFile);
        }
      } finally {
        setInitialFilesLoaded(true);
      }
    };
    fetchFiles();
  }, [listFiles]);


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

  // Render a loading state or nothing until files are loaded
  if (!initialFilesLoaded) {
    return (
       <div className="flex flex-col h-screen bg-background text-foreground items-center justify-center">
         <div className="flex items-center gap-3 mb-4">
           <Bolt className="h-8 w-8 text-primary animate-pulse" />
           <h1 className="text-2xl font-bold font-headline text-foreground">
             Bolt.new
           </h1>
         </div>
         <p>Loading project files...</p>
       </div>
    )
  }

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
              buildFileTree={buildFileTree}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
