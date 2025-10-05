
"use client";

import { useState } from 'react';
import { Bot, Send, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { performFileOperations } from '@/ai/flows/perform-file-operations';
import type { FileNode } from './file-explorer';

interface Message {
  sender: 'user' | 'ai';
  text: string;
}

const initialMessages: Message[] = [
  {
    sender: 'ai',
    text: "Hello! I'm Bolt, your AI web dev agent. I have full project context and can create, read, update, and delete files. What can we build today?",
  },
]

interface ChatPanelProps {
  files: FileNode[];
  setFiles: React.Dispatch<React.SetStateAction<FileNode[]>>;
  openFiles: string[];
  setOpenFiles: React.Dispatch<React.SetStateAction<string[]>>;
  setActiveFile: (path: string | null) => void;
}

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

// Helper to update the file tree from AI response
const updateFileTree = (currentFiles: FileNode[], path: string, content: string): FileNode[] => {
    return currentFiles.map(file => {
        if (file.path === path) {
            return { ...file, content };
        }
        if (file.children) {
            return { ...file, children: updateFileTree(file.children, path, content) };
        }
        return file;
    });
};

const createFileInTree = (currentFiles: FileNode[], path: string, content: string): FileNode[] => {
    const pathParts = path.split('/');
    const fileName = pathParts.pop();
    if (!fileName) return currentFiles;

    let currentLevel = currentFiles;
    for (let i = 0; i < pathParts.length; i++) {
        const part = pathParts.slice(0, i + 1).join('/');
        let dir = currentLevel.find(node => node.path === part && node.type === 'folder');
        if (!dir) {
            dir = { name: pathParts[i], type: 'folder', path: part, children: [] };
            currentLevel.push(dir);
        }
        currentLevel = dir.children!;
    }

    if (!currentLevel.find(node => node.name === fileName)) {
        currentLevel.push({ name: fileName, type: 'file', path, content });
    }
    return [...currentFiles]; // Return a new array to trigger re-render
};

const deleteFileInTree = (currentFiles: FileNode[], path: string): FileNode[] => {
    return currentFiles.filter(node => node.path !== path).map(node => {
        if (node.children) {
            return { ...node, children: deleteFileInTree(node.children, path) };
        }
        return node;
    });
};


export function ChatPanel({ files, setFiles, openFiles, setOpenFiles, setActiveFile }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (input.trim()) {
      const newUserMessage: Message = { sender: 'user', text: input.trim() };
      setMessages(prev => [...prev, newUserMessage]);
      const currentInput = input;
      setInput('');
      setIsLoading(true);

      try {
        const response = await performFileOperations({
            instructions: currentInput,
            fileTree: getFileTreeAsJson(files)
        });

        const aiResponseMessage: Message = {
            sender: 'ai',
            text: response.summary
        };
        setMessages(prev => [...prev, aiResponseMessage]);

        let newFilesState = [...files];
        let lastUpdatedFile: string | null = null;
        let newOpenFiles = [...openFiles];

        for (const operation of response.operations) {
            if (operation.operation === 'update') {
                newFilesState = updateFileTree(newFilesState, operation.path, operation.content);
                lastUpdatedFile = operation.path;
                if (!newOpenFiles.includes(operation.path)) {
                    newOpenFiles.push(operation.path);
                }
            } else if (operation.operation === 'create') {
                newFilesState = createFileInTree(newFilesState, operation.path, operation.content);
                 lastUpdatedFile = operation.path;
                if (!newOpenFiles.includes(operation.path)) {
                    newOpenFiles.push(operation.path);
                }
            } else if (operation.operation === 'delete') {
                newFilesState = deleteFileInTree(newFilesState, operation.path);
                newOpenFiles = newOpenFiles.filter(p => p !== operation.path);
                if (lastUpdatedFile === operation.path) {
                    lastUpdatedFile = null;
                }
            }
        }
        
        setFiles(newFilesState);
        setOpenFiles(newOpenFiles);
        
        if(lastUpdatedFile) {
          setActiveFile(lastUpdatedFile);
        } else if (newOpenFiles.length > 0 && !newOpenFiles.includes(activeFile || '')) {
          setActiveFile(newOpenFiles[newOpenFiles.length - 1]);
        }


      } catch (error) {
        console.error("Error calling AI agent:", error);
        const errorResponse: Message = { sender: 'ai', text: "Sorry, I encountered an error. Please try again." };
        setMessages(prev => [...prev, errorResponse]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="h-full flex flex-col bg-card border-l">
      <div className="p-2 border-b flex items-center gap-2">
        <Bot className="h-5 w-5 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">AI Agent</h2>
      </div>
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-6">
          {messages.map((message, index) => (
            <div
              key={index}
              className={cn(
                "flex items-start gap-3",
                message.sender === 'user' ? 'justify-end' : 'justify-start'
              )}
            >
              {message.sender === 'ai' && (
                <Avatar className="h-8 w-8">
                    <div className="h-full w-full flex items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Bot className="h-5 w-5" />
                    </div>
                </Avatar>
              )}
              <div
                className={cn(
                  "max-w-xs rounded-lg px-4 py-2 text-sm whitespace-pre-wrap",
                  message.sender === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                )}
              >
                {message.text}
              </div>
              {message.sender === 'user' && (
                <Avatar className="h-8 w-8">
                    <div className="h-full w-full flex items-center justify-center rounded-full bg-accent">
                        <User className="h-5 w-5 text-accent-foreground" />
                    </div>
                </Avatar>
              )}
            </div>
          ))}
           {isLoading && (
            <div className="flex items-start gap-3 justify-start">
              <Avatar className="h-8 w-8">
                <div className="h-full w-full flex items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Bot className="h-5 w-5" />
                </div>
              </Avatar>
              <div className="max-w-xs rounded-lg px-4 py-2 text-sm bg-muted">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 bg-foreground rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="h-2 w-2 bg-foreground rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="h-2 w-2 bg-foreground rounded-full animate-bounce"></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
      <div className="p-4 border-t">
        <div className="relative">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !isLoading && handleSend()}
            placeholder="Prompt the AI..."
            className="pr-12"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            className="absolute top-1/2 right-1.5 -translate-y-1/2 h-7 w-7 bg-accent hover:bg-accent/90"
            onClick={handleSend}
            disabled={isLoading}
          >
            <Send className="h-4 w-4 text-accent-foreground" />
          </Button>
        </div>
      </div>
    </div>
  );
}
