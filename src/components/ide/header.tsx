
"use client";

import { Bolt, Cloud, Copy, Share2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export function Header() {
  const { toast } = useToast();

  const handleCopy = () => {
    navigator.clipboard.writeText("https://bolt.new/s/aJk8s2L9");
    toast({
      title: "Copied to clipboard!",
      description: "You can now share the link with your team.",
    });
  };

  return (
    <header className="flex items-center justify-between h-14 px-4 border-b bg-card">
      <div className="flex items-center gap-3">
        <Bolt className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold font-headline text-foreground">
          Bolt.new
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex -space-x-2">
          <Avatar className="h-8 w-8 border-2 border-card">
            <AvatarImage src="https://i.pravatar.cc/150?img=1" />
            <AvatarFallback>U1</AvatarFallback>
          </Avatar>
          <Avatar className="h-8 w-8 border-2 border-card">
            <AvatarImage src="https://i.pravatar.cc/150?img=2" />
            <AvatarFallback>U2</AvatarFallback>
          </Avatar>
          <Avatar className="h-8 w-8 border-2 border-card bg-muted-foreground text-muted">
            <Users className="h-4 w-4" />
          </Avatar>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Share Project</DialogTitle>
              <DialogDescription>
                Anyone with this link can view this project. This link will expire in 24 hours.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center space-x-2">
              <div className="grid flex-1 gap-2">
                <Label htmlFor="link" className="sr-only">
                  Link
                </Label>
                <Input
                  id="link"
                  defaultValue="https://bolt.new/s/aJk8s2L9"
                  readOnly
                />
              </div>
              <Button type="submit" size="sm" className="px-3" onClick={handleCopy}>
                <span className="sr-only">Copy</span>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <DialogFooter className="sm:justify-start">
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground">
          <Cloud className="mr-2 h-4 w-4" />
          Deploy
        </Button>
      </div>
    </header>
  );
}
