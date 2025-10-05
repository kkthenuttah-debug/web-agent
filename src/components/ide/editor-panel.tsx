
'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Terminal, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface EditorPanelProps {
  openFiles: string[];
  activeFile: string | null;
  onCloseFile: (path: string) => void;
  onSelectFile: (path: string) => void;
  getFileContent: (path: string) => string | undefined;
}

export function EditorPanel({ openFiles, activeFile, onCloseFile, onSelectFile, getFileContent }: EditorPanelProps) {
  const activeFileContent = activeFile ? getFileContent(activeFile) : '// Select a file to view its content';
  const lines = activeFileContent?.split('\n') || [];

  return (
    <div className="h-full flex flex-col">
      <Tabs value={activeFile || "terminal"} onValueChange={(value) => onSelectFile(value)} className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 border-b">
          <TabsList className="bg-transparent p-0">
            {openFiles.map(path => (
              <TabsTrigger
                key={path}
                value={path}
                className="relative data-[state=active]:bg-muted data-[state=active]:shadow-none rounded-t-md rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary pr-8"
              >
                {path.split('/').pop()}
                <div
                  role="button"
                  aria-label={`Close file ${path}`}
                  className="absolute top-1/2 right-0 -translate-y-1/2 h-6 w-6 rounded-sm hover:bg-muted-foreground/20 flex items-center justify-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseFile(path);
                  }}
                >
                  <X className="h-4 w-4" />
                </div>
              </TabsTrigger>
            ))}
            <TabsTrigger value="terminal" className="data-[state=active]:bg-muted data-[state=active]:shadow-none rounded-t-md rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary">
              <Terminal className="h-4 w-4 mr-2"/>
              Terminal
            </TabsTrigger>
          </TabsList>
        </div>
        {openFiles.map(path => (
          <TabsContent key={path} value={path} className="flex-1 overflow-hidden m-0">
            <div className="h-full flex font-code text-sm bg-card">
              <div className="h-full py-4 text-right text-muted-foreground/50 select-none">
                {(getFileContent(path) || '').split('\n').map((_, i) => (
                  <div key={i} className="px-4 leading-relaxed">{i + 1}</div>
                ))}
              </div>
              <ScrollArea className="h-full flex-1">
                <pre className="p-4 selection:bg-primary/20"><code className="text-foreground leading-relaxed">{(getFileContent(path) || '')}</code></pre>
              </ScrollArea>
            </div>
          </TabsContent>
        ))}
        <TabsContent value="terminal" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-full">
            <div className="bg-black text-white font-code text-sm p-4 h-full">
              <pre>
                <code>// Terminal not implemented yet.</code>
              </pre>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
