import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Terminal } from "lucide-react";

const APP_TSX_CONTENT = `import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import { Button } from '@/components/ui/button'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <div>
        <a href="https://vitejs.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Vite + React</h1>
      <div className="card">
        <Button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </Button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>
  )
}

export default App
`;


export function EditorPanel() {
  return (
    <div className="h-full flex flex-col">
      <Tabs defaultValue="editor" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 border-b">
            <TabsList className="bg-transparent p-0">
            <TabsTrigger value="editor" className="data-[state=active]:bg-muted data-[state=active]:shadow-none rounded-t-md rounded-b-none border-b-2 border-transparent data-[state=active]:border-primary">
                App.tsx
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
              {APP_TSX_CONTENT.split('\n').map((_, i) => (
                <div key={i} className="px-4">{i + 1}</div>
              ))}
            </div>
            <ScrollArea className="h-full flex-1">
              <pre className="p-4"><code className="text-foreground">{APP_TSX_CONTENT}</code></pre>
            </ScrollArea>
          </div>
        </TabsContent>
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
