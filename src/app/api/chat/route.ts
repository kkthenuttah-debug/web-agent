import { continueConversation } from '@/app/actions';
import {NextRequest, NextResponse} from 'next/server';

export async function POST(req: NextRequest) {
    const { prompt, fileTreeJson } = await req.json();

    if (!prompt || !fileTreeJson) {
        return NextResponse.json({ error: 'Missing prompt or fileTreeJson' }, { status: 400 });
    }

    try {
        const stream = await continueConversation(prompt, fileTreeJson);
        return new Response(stream, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
            },
        });
    } catch (error) {
        console.error('Error in chat API:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
