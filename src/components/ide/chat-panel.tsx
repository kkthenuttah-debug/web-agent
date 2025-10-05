"use client";

import { useState } from 'react';
import { Bot, Send, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { suggestNextSteps } from '@/ai/flows/suggest-next-steps';

interface Message {
  sender: 'user' | 'ai';
  text: string;
}

const initialMessages: Message[] = [
  {
    sender: 'ai',
    text: "Hello! I'm Bolt, your AI web dev agent. What can we build today?",
  },
]

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (input.trim()) {
      const newUserMessage: Message = { sender: 'user', text: input.trim() };
      setMessages(prev => [...prev, newUserMessage]);
      setInput('');
      setIsLoading(true);

      try {
        const response = await suggestNextSteps({ appDescription: input.trim() });
        const aiResponse: Message = { sender: 'ai', text: response.nextSteps.join('\n') + `\n\n${response.reasoning}` };
        setMessages(prev => [...prev, aiResponse]);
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
                  "max-w-xs rounded-lg px-4 py-2 text-sm",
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
