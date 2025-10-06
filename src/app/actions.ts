
'use server';

import { ai } from '@/ai/genkit';
import {
  fileOperationSystemPrompt,
  fileOperationTools,
} from '@/ai/flows/perform-file-operations';
import { generate, Message, part, role } from 'genkit';
import * as s from 'node:fs/promises';
import path from 'node:path';
import { glob } from 'glob';

// ---------- Project boundary + safe paths ----------
const PROJECT_ROOT = process.cwd();

function toSafePath(p: string) {
  const full = path.resolve(PROJECT_ROOT, p);
  if (
    !full.startsWith(PROJECT_ROOT + path.sep) &&
    full !== PROJECT_ROOT
  ) {
    throw new Error(`Path outside project root blocked: ${p}`);
  }
  return full;
}

// Helper function to ensure directory exists before writing a file
async function ensureDirectoryExistence(filePath: string) {
  const dirname = path.dirname(filePath);
  try {
    await s.mkdir(dirname, { recursive: true });
  } catch (err: any) {
    if (err.code !== 'EEXIST') {
      throw err;
    }
  }
}

// ---------- Utilities ----------
function parsePkg(input: string): { name: string; version?: string } {
  // Handles: react, react@18, @types/node, @types/node@20
  const at = input.lastIndexOf('@');
  if (at > 0) return { name: input.slice(0, at), version: input.slice(at + 1) };
  return { name: input };
}

function toRegExp(pattern: string, flags = 'm') {
  try {
    return new RegExp(pattern, flags);
  } catch {
    // Escape as literal if pattern is invalid
    return new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
  }
}

function looksBinary(sample: string) {
  // crude heuristic to avoid reading/returning binary-like content
  const nonText = sample.slice(0, 2048);
  const cnt = (nonText.match(/[\x00-\x08\x0E-\x1F]/g)?.length ?? 0);
  const pct = nonText.length ? cnt / nonText.length : 0;
  return pct > 0.02;
}

const defaultIgnores = [
  'node_modules/**',
  '.next/**',
  'public/**',
  '.git/**',
  'dist/**',
  'build/**',
  'coverage/**',
  '.turbo/**',
];

// ---------- Tool executor ----------
async function executeTool(
  toolName: string,
  toolInput: any
): Promise<{ output: any; filesUpdated?: string[] }> {
  console.log(`Executing tool: ${toolName}`, toolInput);

  try {
    switch (toolName) {
      case 'lov-add-dependency': {
        const { package: pkg, dev = false } = toolInput;
        if (!pkg || typeof pkg !== 'string') {
          throw new Error('Missing or invalid "package" input.');
        }
        const { name, version } = parsePkg(pkg);
        const packageJsonPath = toSafePath('package.json');
        const packageJson = JSON.parse(await s.readFile(packageJsonPath, 'utf-8'));
        const key = dev ? 'devDependencies' : 'dependencies';
        packageJson[key] ||= {};
        packageJson[key][name] = version ?? 'latest';
        await s.writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2));
        return {
          output: {
            message: `Added ${name}${version ? '@' + version : ''} to ${key}.`,
            hint: 'Run your package manager to install (e.g., npm i / pnpm i / yarn).',
          },
          filesUpdated: ['package.json'],
        };
      }

      case 'lov-search-files': {
        const { query, include_pattern, exclude_pattern } = toolInput;
        if (!include_pattern || !query) {
          throw new Error('Both "include_pattern" and "query" are required.');
        }
        let files: string[] = [];
        try {
          files = await glob(include_pattern, {
            ignore: exclude_pattern || defaultIgnores,
            nodir: true,
            cwd: PROJECT_ROOT,
          });
        } catch (e: any) {
          throw new Error(`Bad include_pattern: ${e?.message ?? 'unknown error'}`);
        }

        const re = toRegExp(query);
        const results: string[] = [];
        for (const file of files) {
          try {
            const full = toSafePath(file);
            const content = await s.readFile(full, 'utf-8');
            if (!looksBinary(content) && re.test(content)) results.push(file);
          } catch {
            // ignore unreadable files
          }
        }

        return {
          output: {
            message: results.length
              ? `Found matches in ${results.length} file(s).`
              : 'No matches found.',
            files: results,
          },
        };
      }

      case 'lov-write': {
        const { file_path, content } = toolInput;
        if (!file_path || typeof content !== 'string') {
          throw new Error('"file_path" and string "content" are required.');
        }
        const fullPath = toSafePath(file_path);
        await ensureDirectoryExistence(fullPath);
        await s.writeFile(fullPath, content, 'utf-8');
        return {
          output: { message: `File ${file_path} written successfully.` },
          filesUpdated: [file_path],
        };
      }

      case 'lov-line-replace': {
        const {
          file_path,
          first_replaced_line,
          last_replaced_line,
          replace,
        } = toolInput;

        if (!file_path || typeof replace !== 'string') {
          throw new Error('"file_path" and string "replace" are required.');
        }
        if (
          typeof first_replaced_line !== 'number' ||
          typeof last_replaced_line !== 'number'
        ) {
          throw new Error('"first_replaced_line" and "last_replaced_line" must be numbers.');
        }

        const fullPath = toSafePath(file_path);
        const content = await s.readFile(fullPath, 'utf-8');
        const lines = content.split('\n');

        if (
          first_replaced_line < 1 ||
          last_replaced_line < first_replaced_line ||
          last_replaced_line > lines.length
        ) {
          throw new Error(
            `Invalid line range: ${first_replaced_line}-${last_replaced_line} (file has ${lines.length} lines)`
          );
        }

        const before = lines
          .slice(first_replaced_line - 1, last_replaced_line)
          .join('\n');

        lines.splice(
          first_replaced_line - 1,
          last_replaced_line - first_replaced_line + 1,
          replace
        );

        await s.writeFile(fullPath, lines.join('\n'), 'utf-8');
        return {
          output: {
            message: `Replaced lines ${first_replaced_line}-${last_replaced_line} in ${file_path}.`,
            before,
            after: replace,
          },
          filesUpdated: [file_path],
        };
      }

      case 'lov-view': {
        const { file_path } = toolInput;
        if (!file_path) throw new Error('"file_path" is required.');
        try {
          const fullPath = toSafePath(file_path);
          const content = await s.readFile(fullPath, 'utf-8');
          return { output: { content } };
        } catch (error: any) {
          if (error?.code === 'ENOENT') {
            return { output: { error: `Error reading file: not found (${file_path})` } };
          }
          return { output: { error: `Error reading file: ${error?.message ?? 'unknown error'}` } };
        }
      }

      case 'lov-delete': {
        const { file_path } = toolInput;
        if (!file_path) throw new Error('"file_path" is required.');
        try {
          const fullPath = toSafePath(file_path);
          await s.unlink(fullPath);
          return {
            output: { message: `Deleted file ${file_path}.` },
            filesUpdated: [file_path],
          };
        } catch (error: any) {
          if (error?.code === 'ENOENT') {
            return { output: { message: `File already missing: ${file_path}.` } };
          }
          return { output: { error: `Delete failed: ${error?.message ?? 'unknown error'}` } };
        }
      }

      case 'lov-list-files': {
        const files = await glob('**/*', {
          ignore: defaultIgnores,
          nodir: true,
          cwd: PROJECT_ROOT,
        });
        return { output: { files } };
      }

      default:
        return { output: { error: `Unknown tool: ${toolName}` } };
    }
  } catch (error: any) {
    return {
      output: { error: `Tool ${toolName} failed: ${error?.message ?? 'unknown error'}` },
    };
  }
}

// ---------- Conversation entry ----------
export async function continueConversation(prompt: string): Promise<Response> {
  const readableStream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(JSON.stringify(obj) + '\n'));

      const history: Message[] = [
        new Message(role.system, [part.text(fileOperationSystemPrompt)]),
        new Message(role.user, [part.text(prompt)]),
      ];

      const MAX_ITER = 8;
      let currentIter = 0;

      try {
        while (currentIter < MAX_ITER) {
          currentIter++;

          const { stream, response } = generate({
            model: ai.model,
            history,
            tools: fileOperationTools,
            config: {
              temperature: 0.2,
              maxOutputTokens: 8192,
            },
          });

          const toolRequests: any[] = [];
          for await (const chunk of stream) {
            if (chunk.text) {
              send({ text: chunk.text });
            }
            if (chunk.toolRequest) {
              send({
                tool_code: chunk.toolRequest.name,
                tool_input: chunk.toolRequest.input,
              });
              toolRequests.push(chunk.toolRequest);
            }
          }

          const finalResponse = await response;
          const finalMessage = finalResponse.candidates[0].message;

          // Add the model's message to history.
          if (finalMessage) {
            history.push(finalMessage);
          } else {
             // Should not happen, but as a safeguard.
            throw new Error("Model returned an empty message.");
          }

          if (toolRequests.length === 0) {
            // No tools to call, so we are done.
            break;
          }

          // Execute tools and add responses to history.
          const toolResponses = [];
          for (const toolRequest of toolRequests) {
            const toolResult = await executeTool(
              toolRequest.name,
              toolRequest.input
            );
            send({
              tool_result: {
                name: toolRequest.name,
                input: toolRequest.input,
                output: toolResult.output,
                filesUpdated: toolResult.filesUpdated ?? [],
              },
            });
            toolResponses.push(part.toolResponse(toolResult.output, { name: toolRequest.name, ref: toolRequest.ref }));
          }
          history.push(new Message(role.tool, toolResponses));
        }

        if (currentIter === MAX_ITER) {
          send({ warning: 'Max iterations reached.' });
        }

      } catch (e: any) {
        const errorDetails = {
          error: 'An error occurred during AI generation.',
          message: e?.message || 'Unknown error',
          stack: e?.stack,
        };
        console.error('AI Action Error:', errorDetails);
        send(errorDetails);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readableStream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
}

    