
'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, User, FilePenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar } from '@/components/ui/avatar';
import type { FileNode } from './file-explorer';
import { continueConversation } from '@/app/actions';

// Define the different types of messages that can appear in the chat.
type MessageType = 'user' | 'bot' | 'error' | 'tool';

interface BaseMessage {
  id: string;
  type: MessageType;
}

interface UserMessage extends BaseMessage {
  type: 'user';
  text: string;
}

interface BotMessage extends BaseMessage {
  type: 'bot';
  text: string;
}

interface ErrorMessage extends BaseMessage {
  type: 'error';
  text: string;
}

interface ToolMessage extends BaseMessage {
  type: 'tool';
  tool_code: string;
  tool_input: any;
}


type Message = UserMessage | BotMessage | ErrorMessage | ToolMessage;

const initialMessages: Message[] = [
  {
    id: '0',
    type: 'bot',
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
    if (!input.trim() || isGenerating) return;

    const userPrompt = input;
    setIsGenerating(true);
    setInput('');

    const userMessage: UserMessage = {
      id: String(Date.now()),
      type: 'user',
      text: userPrompt,
    };
    setMessages(prev => [...prev, userMessage]);

    const botMessage: BotMessage = {
      id: String(Date.now() + 1),
      type: 'bot',
      text: '',
    };
    setMessages(prev => [...prev, botMessage]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: userPrompt }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('Response body is null');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        // Keep the last partial line in the buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim() === '') continue;
          try {
            const chunkData = JSON.parse(line);

            if (chunkData.text) {
              setMessages(prev =>
                prev.map(msg =>
                  msg.id === botMessage.id
                    ? { ...msg, text: (msg as BotMessage).text + chunkData.text }
                    : msg
                )
              );
            } else if (chunkData.tool_code) {
              const toolMessage: ToolMessage = {
                id: String(Date.now()) + Math.random(),
                type: 'tool',
                tool_code: chunkData.tool_code,
                tool_input: chunkData.tool_input,
              };
               setMessages(prev => [...prev, toolMessage]);
            }

          } catch (e) {
            console.warn("Could not parse stream line:", line);
          }
        }
      }
    } catch (error) {
      console.error("Error calling AI agent:", error);
      const errorResponse: ErrorMessage = {
        id: String(Date.now()),
        type: 'error',
        text: `Sorry, I encountered an error. ${error instanceof Error ? error.message : ''}`,
      };
      // Replace the empty bot message with the error
      setMessages(prev => prev.map(msg => msg.id === botMessage.id ? errorResponse : msg));
    } finally {
      setIsGenerating(false);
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
      case 'bot':
        // Show loading skeleton only if the text is empty and we are generating
        if (isGenerating && !message.text) {
          return (
             <div key={message.id} className="flex items-start gap-3 justify-start">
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
          )
        }
        if (!message.text) return null; // Don't render empty bot messages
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
      case 'tool':
        return (
            <div key={message.id} className="flex items-center gap-3 justify-center my-4">
                <div className="max-w-xs w-full rounded-lg px-4 py-2 text-xs whitespace-pre-wrap bg-muted/50 border text-center">
                    <span className="font-mono text-primary">{message.tool_code}</span>
                    <pre className="text-muted-foreground text-left mt-1 text-xs bg-background p-2 rounded-md"><code>{JSON.stringify(message.tool_input, null, 2)}</code></pre>
                </div>
            </div>
        )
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
