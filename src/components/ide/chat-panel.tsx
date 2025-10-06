'use client';

import {useState, useRef, useEffect} from 'react';
import {
  Bot,
  Send,
  User,
  Lightbulb,
  FilePenLine,
  ChevronDown,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {ScrollArea} from '@/components/ui/scroll-area';
import {Avatar} from '@/components/ui/avatar';
import type {FileNode} from './file-explorer';
import {Collapsible, CollapsibleContent, CollapsibleTrigger} from '../ui/collapsible';
import { continueConversation } from '@/app/actions';
import { readStreamableValue } from 'ai/rsc';
import { AgentThoughtSchema } from '@/ai/genkit';
import { z } from 'zod';
import { PerformFileOperationsOutput } from '@/ai/flows/perform-file-operations';

// Define the different types of messages that can appear in the chat.
type MessageType = 'user' | 'thought' | 'action_summary' | 'error' | 'final_summary';

interface BaseMessage {
  id: string;
  type: MessageType;
}

interface UserMessage extends BaseMessage {
  type: 'user';
  text: string;
}

interface ThoughtMessage extends BaseMessage {
  type: 'thought';
  thought: string;
  action: string;
}

interface ActionSummaryMessage extends BaseMessage {
  type: 'action_summary';
  summary: string;
  operationCount: number;
}

interface ErrorMessage extends BaseMessage {
    type: 'error';
    text: string;
}

interface FinalSummaryMessage extends BaseMessage {
    type: 'final_summary';
    text: string;
}


type Message = UserMessage | ThoughtMessage | ActionSummaryMessage | ErrorMessage | FinalSummaryMessage;

const initialMessages: Message[] = [
  {
    id: '0',
    type: 'final_summary',
    text: "Hello! I'm Bolt, your AI web dev agent. I have full project context and can create, read, update, and delete files. What can we build today?",
  },
];

interface ChatPanelProps {
  files: FileNode[];
  setFiles: React.Dispatch<React.SetStateAction<FileNode[]>>;
  openFiles: string[];
  setOpenFiles: React.Dispatch<React.SetStateAction<string[]>>;
  setActiveFile: (path: string | null) => void;
  buildFileTree: (files: Record<string, string>) => FileNode[];
}

const getFileTreeAsJson = (files: FileNode[]): Record<string, string> => {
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

export function ChatPanel({
  files,
  setFiles,
  openFiles,
  setOpenFiles,
  setActiveFile,
  buildFileTree,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollAreaRef.current) {
        const scrollableView = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (scrollableView) {
            scrollableView.scrollTop = scrollableView.scrollHeight;
        }
    }
  }, [messages]);


  const onFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (input.trim()) {
      const newUserMessage: UserMessage = {
        id: String(Date.now()),
        type: 'user',
        text: input,
      };
      setMessages(prev => [...prev, newUserMessage]);
      setInput('');
      setIsGenerating(true);

      let finalResult: PerformFileOperationsOutput | undefined;

      try {
        const fileTreeJson = JSON.stringify(getFileTreeAsJson(files), null, 2);
        
        // The server action returns the streamable object.
        const streamable = await continueConversation(input, fileTreeJson);

        // We read from the .stream property of the streamable object.
        for await (const chunk of readStreamableValue(streamable.stream)) {
          if (chunk.type === 'thought') {
            const thoughtData = chunk.data as z.infer<typeof AgentThoughtSchema>;
            setMessages(prev => {
              const newThoughtMessage: ThoughtMessage = {
                id: String(Date.now()),
                type: 'thought',
                thought: thoughtData.thought,
                action: thoughtData.action,
              };
              return [...prev, newThoughtMessage];
            });
          } else if (chunk.type === 'result') {
            finalResult = chunk.data as PerformFileOperationsOutput;
          }
        }
        
        if (finalResult) {
            let newFileMap: Record<string, string> = {};

            const getFileMap = (nodes: FileNode[]): Record<string, string> => {
              let map: Record<string, string> = {};
              nodes.forEach(node => {
                if (node.type === 'file' && node.content) {
                  map[node.path] = node.content;
                }
                if (node.children) {
                  map = { ...map, ...getFileMap(node.children) };
                }
              });
              return map;
            };
            
            const currentFileMap = getFileMap(files);
            Object.assign(newFileMap, currentFileMap);

            finalResult.operations.forEach(op => {
              if (op.operation === 'create' || op.operation === 'update') {
                newFileMap[op.path] = op.content!;
              } else if (op.operation === 'delete') {
                delete newFileMap[op.path];
              }
            });

            const newFileTree = buildFileTree(newFileMap);
            setFiles(newFileTree);

            const {summary, operations} = finalResult;

            const finalSummaryMessage: FinalSummaryMessage = {
              id: String(Date.now()),
              type: 'final_summary' as const,
              text: summary,
            };

            setMessages(prev => {
              const newMessages = [...prev];
              if (operations.length > 0) {
                const actionSummaryMessage: ActionSummaryMessage = {
                  id: String(Date.now()) + '-actions',
                  type: 'action_summary' as const,
                  summary: `${operations.length} edit${
                    operations.length > 1 ? 's' : ''
                  } made`,
                  operationCount: operations.length,
                };
                newMessages.push(actionSummaryMessage);
              }
              newMessages.push(finalSummaryMessage);
              return newMessages;
            });

            let lastUpdatedFile =
              operations.length > 0
                ? operations[operations.length - 1].path
                : null;
            let newOpenFiles = [...openFiles];

            operations.forEach(op => {
              if (
                (op.operation === 'create' || op.operation === 'update') &&
                !newOpenFiles.includes(op.path)
              ) {
                newOpenFiles.push(op.path);
              } else if (op.operation === 'delete') {
                newOpenFiles = newOpenFiles.filter(p => p !== op.path);
              }
            });

            setOpenFiles(newOpenFiles);
            if (lastUpdatedFile) {
              setActiveFile(lastUpdatedFile);
            }
        }
      } catch (error) {
        console.error("Error calling AI agent:", error);
        const errorResponse: ErrorMessage = { id: String(Date.now()), type: 'error', text: "Sorry, I encountered an error. Please try again." };
        setMessages(prev => [...prev, errorResponse]);
      } finally {
        setIsGenerating(false);
      }
    }
  };
  
  const renderMessage = (message: Message) => {
    switch (message.type) {
      case 'user':
        return (
           <div key={message.id} className="flex items-start gap-3 justify-end">
              <div className="max-w-xs rounded-lg px-4 py-2 text-sm whitespace-pre-wrap bg-primary text-primary-foreground">
                {message.text}
              </div>
              <Avatar className="h-8 w-8">
                <div className="h-full w-full flex items-center justify-center rounded-full bg-accent">
                  <User className="h-5 w-5 text-accent-foreground" />
                </div>
              </Avatar>
            </div>
        );
      case 'thought':
        return (
            <div key={message.id} className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4" />
                    <span>Thinking...</span>
                </div>
                 <div className="pl-6 ml-2 border-l border-border/50">
                    <p className="text-foreground">{message.thought}</p>
                    <p className="text-xs">{message.action}</p>
                 </div>
            </div>
        );
      case 'action_summary':
        return (
            <div key={message.id} className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
                <Collapsible className="w-full">
                    <div className="flex items-center gap-2">
                        <FilePenLine className="h-4 w-4" />
                        <span>{message.summary}</span>
                        <CollapsibleTrigger asChild>
                            <Button variant="ghost" size="sm" className="ml-auto h-auto px-2 py-1 text-xs">
                                Show all <ChevronDown className="h-4 w-4" />
                            </Button>
                        </CollapsibleTrigger>
                    </div>
                    <CollapsibleContent>
                        <div className="pl-6 ml-2 mt-2 border-l border-border/50 text-foreground">
                            This is where the detailed list of edits would go.
                        </div>
                    </CollapsibleContent>
                </Collapsible>
            </div>
        );
      case 'final_summary':
        return (
             <div key={message.id} className="flex items-start gap-3 justify-start">
              <Avatar className="h-8 w-8">
                  <div className="h-full w-full flex items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Bot className="h-5 w-5" />
                  </div>
              </Avatar>
              <div className="max-w-xs rounded-lg px-4 py-2 text-sm whitespace-pre-wrap bg-muted">
                {message.text}
              </div>
            </div>
        )
      case 'error':
        return (
             <div key={message.id} className="flex items-start gap-3 justify-start">
              <Avatar className="h-8 w-8">
                  <div className="h-full w-full flex items-center justify-center rounded-full bg-destructive text-destructive-foreground">
                      <Bot className="h-5 w-5" />
                  </div>
              </Avatar>
              <div className="max-w-xs rounded-lg px-4 py-2 text-sm whitespace-pre-wrap bg-destructive/20 text-destructive-foreground">
                {message.text}
              </div>
            </div>
        );
    }
  }


  return (
    <div className="h-full flex flex-col bg-card border-l">
      <div className="p-2 border-b flex items-center gap-2">
        <Bot className="h-5 w-5 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">AI Agent</h2>
      </div>
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-6">
          {messages.map(renderMessage)}
          {isGenerating && !messages.some(m => m.type === 'thought') && (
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
        <form onSubmit={onFormSubmit}>
          <div className="relative">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Prompt the AI..."
              className="pr-12"
              disabled={isGenerating}
            />
            <Button
              type="submit"
              size="icon"
              className="absolute top-1/2 right-1.5 -translate-y-1/2 h-7 w-7 bg-accent hover:bg-accent/90"
              disabled={isGenerating}
            >
              <Send className="h-4 w-4 text-accent-foreground" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
