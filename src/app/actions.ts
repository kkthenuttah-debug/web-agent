
'use server';

import {ai} from '@/ai/genkit';
import {
  fileOperationSystemPrompt,
  fileOperationTools,
} from '@/ai/flows/perform-file-operations';
import {generate, Message, part, role} from 'genkit';
import {z} from 'zod';
import * as s from 'node:fs/promises';
import path from 'node:path';
import {glob} from 'glob';

// Helper function to ensure directory exists before writing a file
async function ensureDirectoryExistence(filePath: string) {
  const dirname = path.dirname(filePath);
  try {
    await s.mkdir(dirname, {recursive: true});
  } catch (err: any) {
    if (err.code !== 'EEXIST') {
      throw err;
    }
  }
}

async function executeTool(
  toolName: string,
  toolInput: any
): Promise<{output: any; filesUpdated?: string[]}> {
  console.log(`Executing tool: ${toolName}`, toolInput);

  try {
    switch (toolName) {
      case 'lov-add-dependency': {
        const {package: packageName} = toolInput;
        const packageJsonPath = path.join(process.cwd(), 'package.json');
        const packageJson = JSON.parse(
          await s.readFile(packageJsonPath, 'utf-8')
        );
        const [name, version = 'latest'] = packageName.split('@');
        packageJson.dependencies[name] = version;
        await s.writeFile(
          packageJsonPath,
          JSON.stringify(packageJson, null, 2)
        );
        return {
          output: `Added ${packageName} to dependencies.`,
          filesUpdated: ['package.json'],
        };
      }
      case 'lov-search-files': {
        const {query, include_pattern, exclude_pattern} = toolInput;
        const files = await glob(include_pattern, {
          ignore: exclude_pattern,
          nodir: true,
          cwd: process.cwd(),
        });
        const results = [];
        const regex = new RegExp(query);
        for (const file of files) {
          try {
            const content = await s.readFile(file, 'utf-8');
            if (regex.test(content)) {
              results.push(file);
            }
          } catch (e) {
            // Ignore files that can't be read (e.g. directories included by mistake)
          }
        }
        return {output: `Found matches in: ${results.join(', ')}`};
      }
      case 'lov-write': {
        const {file_path, content} = toolInput;
        const fullPath = path.join(process.cwd(), file_path);
        await ensureDirectoryExistence(fullPath);
        await s.writeFile(fullPath, content);
        return {
          output: `File ${file_path} written successfully.`,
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
        const fullPath = path.join(process.cwd(), file_path);
        const content = await s.readFile(fullPath, 'utf-8');
        const lines = content.split('\n');
        lines.splice(
          first_replaced_line - 1,
          last_replaced_line - first_replaced_line + 1,
          replace
        );
        await s.writeFile(fullPath, lines.join('\n'));
        return {
          output: `Replaced lines in ${file_path} successfully.`,
          filesUpdated: [file_path],
        };
      }
      case 'lov-view': {
        const {file_path} = toolInput;
        const fullPath = path.join(process.cwd(), file_path);
        try {
          const content = await s.readFile(fullPath, 'utf-8');
          return {output: content};
        } catch (error: any) {
          return { output: `Error reading file: ${error.message}` };
        }
      }
      case 'lov-delete': {
        const {file_path} = toolInput;
        const fullPath = path.join(process.cwd(), file_path);
        await s.unlink(fullPath);
        return {
          output: `Deleted file ${file_path}.`,
          filesUpdated: [file_path],
        };
      }
      case 'lov-list-files': {
        const files = await glob('**/*', {
          ignore: ['node_modules/**', '.next/**', 'public/**'],
          nodir: true,
          cwd: process.cwd(),
        });
        return {output: files.join('\n')};
      }
      default:
        return { output: `Unknown tool: ${toolName}` };
    }
  } catch (error: any) {
    return {
      output: `Tool ${toolName} failed: ${error.message}`,
    };
  }
}

export async function continueConversation(prompt: string): Promise<Response> {
  const readableStream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      let history: Message[] = [
        new Message(role.system, [part.text(fileOperationSystemPrompt)]),
        new Message(role.user, [part.text(prompt)]),
      ];

      try {
        while (true) {
          const {stream, response} = generate({
            model: ai.model,
            history: history,
            tools: fileOperationTools,
            config: {
              temperature: 0.2,
              maxOutputTokens: 8192,
            },
          });

          for await (const chunk of stream) {
            if (chunk.text) {
              controller.enqueue(encoder.encode(JSON.stringify({text: chunk.text}) + '\n'));
            }
            if (chunk.toolRequest) {
               controller.enqueue(encoder.encode(JSON.stringify({
                tool_code: chunk.toolRequest.name,
                tool_input: chunk.toolRequest.input,
              }) + '\n'));
            }
          }

          const finalResponse = await response;
          const message = finalResponse.candidates[0].message;
          history.push(message);

          const toolRequests = message.content.filter(p => p.toolRequest);

          if (toolRequests.length === 0) {
            break; // Exit loop if no more tools to call
          }

          const toolResponses = [];
          for (const toolRequest of toolRequests) {
            if (toolRequest.toolRequest) {
               const toolResult = await executeTool(
                toolRequest.toolRequest.name,
                toolRequest.toolRequest.input
              );
              toolResponses.push(part.toolResponse(toolResult.output, { name: toolRequest.toolRequest.name, ref: toolRequest.toolRequest.ref}));
            }
          }

          if (toolResponses.length > 0) {
             history.push(new Message(role.tool, toolResponses));
          }
        }
      } catch (e: any) {
        const errorDetails = {
          error: "An error occurred during AI generation.",
          message: e.message || 'Unknown error',
          stack: e.stack,
        };
        console.error("AI Action Error:", errorDetails);
        controller.enqueue(encoder.encode(JSON.stringify(errorDetails) + '\n'));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(readableStream, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
    },
  });
}
