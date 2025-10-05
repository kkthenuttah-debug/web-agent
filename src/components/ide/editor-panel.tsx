import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from '@/components/ui/scroll-area';
import { MOCK_CODE, MOCK_TERMINAL_OUTPUT } from '@/lib/constants';
import { Terminal } from "lucide-react";

export function EditorPanel() {
  return (
    <div className="h-full flex flex-col">
      <Tabs defaultValue="editor" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 border-b">
            <TabsList className="bg-transparent p-0">
            <TabsTrigger value="editor" className="data-[state=active]:bg-muted data-[state=active]:shadow-none rounded-t-md rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary">
                index.tsx
            </TabsTrigger>
            <TabsTrigger value="terminal" className="data-[state=active]:bg-muted data-[state=active]:shadow-none rounded-t-md rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary">
                <Terminal className="h-4 w-4 mr-2"/>
                Terminal
            </TabsTrigger>
            </TabsList>
        </div>
        <TabsContent value="editor" className="flex-1 overflow-hidden m-0">
          <div className="h-full flex font-code text-sm bg-card">
            <div className="h-full py-4 text-right text-muted-foreground/50 select-none">
              {MOCK_CODE.split('\n').map((_, i) => (
                <div key={i} className="px-4">{i + 1}</div>
              ))}
            </div>
            <ScrollArea className="h-full flex-1">
              <pre className="p-4"><code className="text-foreground">{MOCK_CODE}</code></pre>
            </ScrollArea>
          </div>
        </TabsContent>
        <TabsContent value="terminal" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-full">
            <div className="bg-black text-white font-code text-sm p-4 h-full">
              <pre>
                <code>{MOCK_TERMINAL_OUTPUT}</code>
              </pre>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
