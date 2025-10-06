// app/api/chat/route.ts
export const runtime = 'nodejs';        // <-- Required: you use fs/path/glob
export const dynamic = 'force-dynamic'; // <-- Ensure streaming, no static caching

import { NextRequest, NextResponse } from 'next/server';
import { continueConversation } from '@/app/actions'; // make sure this path resolves to your function

export async function POST(req: NextRequest) {
  // Guard: bad/empty JSON bodies can throw
  let prompt: string | undefined;
  try {
    const body = await req.json();
    prompt = body?.prompt;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!prompt || typeof prompt !== 'string') {
    return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
  }

  try {
    // continueConversation returns a native Response with NDJSON streaming headers.
    // Return it directly so the client can read the stream line-by-line.
    return await continueConversation(prompt);
  } catch (error: unknown) {
    console.error('Error in /api/chat:', error);
    const msg = error instanceof Error ? error.message : 'unknown error';
    return NextResponse.json(
      { error: `Internal server error: ${msg}` },
      { status: 500 }
    );
  }
}
