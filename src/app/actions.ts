
'use server';

import {ai} from '@/ai/genkit';
import {
  fileOperationSystemPrompt,
  fileOperationTools,
} from '@/ai/flows/perform-file-operations';
import {streamToGenerator} from 'genkit';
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
  let filesUpdated: string[] | undefined;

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
        filesUpdated = ['package.json'];
        return {output: `Added ${packageName} to dependencies.`};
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
          const content = await s.readFile(file, 'utf-8');
          if (regex.test(content)) {
            results.push(file);
          }
        }
        return {output: `Found matches in: ${results.join(', ')}`};
      }
      case 'lov-write': {
        const {file_path, content} = toolInput;
        const fullPath = path.join(process.cwd(), file_path);
        await ensureDirectoryExistence(fullPath);
        await s.writeFile(fullPath, content);
        filesUpdated = [file_path];
        return {output: `File ${file_path} written successfully.`};
      }
      case 'lov-line-replace': {
        const {
          file_path,
          search,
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
        filesUpdated = [file_path];
        return {
          output: `Replaced lines in ${file_path} successfully.`,
        };
      }
      case 'lov-view': {
        const {file_path, lines} = toolInput;
        const fullPath = path.join(process.cwd(), file_path);
        const content = await s.readFile(fullPath, 'utf-8');
        return {output: content};
      }
      case 'lov-delete': {
        const {file_path} = toolInput;
        const fullPath = path.join(process.cwd(), file_path);
        await s.unlink(fullPath);
        filesUpdated = [file_path];
        return {output: `Deleted file ${file_path}.`};
      }
      case 'lov-list-files': {
        const files = await glob('**/*', {
          ignore: ['node_modules/**', '.next/**'],
          nodir: true,
          cwd: process.cwd(),
        });
        return {output: files.join('\n')};
      }
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  } catch (error: any) {
    return {
      output: `Tool ${toolName} failed: ${error.message}`,
    };
  }
}

export async function continueConversation(
  prompt: string
): Promise<ReadableStream<any>> {
  const fullPrompt = `${fileOperationSystemPrompt}

  Instructions:
  ${prompt}`;

  const llmStream = await ai.generate({
    prompt: fullPrompt,
    tools: fileOperationTools,
    output: {
      format: 'json',
      schema: z.object({
        summary: z.string(),
      }),
    },
    stream: true,
  });

  const encoder = new TextEncoder();

  const transformStream = new TransformStream({
    async transform(chunk, controller) {
      // Pass through the original chunk
      controller.enqueue(encoder.encode(JSON.stringify(chunk) + '\n'));

      if (chunk.toolRequest) {
        const toolResult = await executeTool(
          chunk.toolRequest.name,
          chunk.toolRequest.input
        );
        // Let the client know about the tool call
        controller.enqueue(
          encoder.encode(
            JSON.stringify({
              tool_code: chunk.toolRequest.name,
              tool_input: chunk.toolRequest.input,
            }) + '\n'
          )
        );

        // Send the tool's output back to the model
        controller.enqueue(
          encoder.encode(
            JSON.stringify({
              toolResponse: {
                ...chunk.toolRequest,
                output: toolResult.output,
              },
            }) + '\n'
          )
        );
      }
    },
  });

  const {stream} = llmStream;
  return stream.pipeThrough(transformStream);
}
