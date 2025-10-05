export const MOCK_FILE_STRUCTURE = [
  {
    name: 'src',
    type: 'folder',
    children: [
      {
        name: 'components',
        type: 'folder',
        children: [
          { name: 'button.tsx', type: 'file' },
          { name: 'card.tsx', type: 'file' },
        ],
      },
      {
        name: 'pages',
        type: 'folder',
        children: [
          { name: 'index.tsx', type: 'file' },
          { name: 'about.tsx', type: 'file' },
        ],
      },
      { name: 'App.tsx', type: 'file' },
      { name: 'main.tsx', type: 'file' },
    ],
  },
  { name: 'package.json', type: 'file' },
  { name: 'README.md', type: 'file' },
  { name: 'vite.config.ts', type: 'file' },
];

export const MOCK_CODE = `import React from 'react';

const HeroSection = () => {
  return (
    <div className="bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl font-bold mb-4">
          Build Apps at the Speed of Thought
        </h1>
        <p className="text-xl mb-8 text-gray-400">
          An AI-powered web development agent that lets you build, edit, and deploy full-stack applications from your browser.
        </p>
        <button className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg">
          Start Building Now
        </button>
      </div>
    </div>
  );
};

export default HeroSection;`;

export const MOCK_TERMINAL_OUTPUT = `> npm install
up to date, audited 353 packages in 2s
143 packages are looking for funding
  run \`npm fund\` for details
found 0 vulnerabilities

> npm run dev
VITE v5.2.0  ready in 321 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
`;

export const MOCK_CHAT_HISTORY = [
  {
    sender: 'ai',
    text: "Hello! I'm Bolt, your AI web dev agent. What can we build today?",
  },
  {
    sender: 'user',
    text: "Create a simple landing page with a hero section for a new SaaS product.",
  },
  {
    sender: 'ai',
    text: "Excellent idea! I'll create a new React component `HeroSection.tsx` and add some initial styling. Here is the code.",
  },
];
