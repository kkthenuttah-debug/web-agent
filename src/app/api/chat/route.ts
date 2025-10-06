import { continueConversation } from '@/app/actions';
import {NextRequest, NextResponse} from 'next/server';

export async function POST(req: NextRequest) {
    const { prompt } = await req.json();

    if (!prompt) {
        return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    try {
        // continueConversation already returns a Response object with a stream.
        // We just need to return it directly.
        return await continueConversation(prompt);
    } catch (error) {
        console.error('Error in chat API:', error);
        // Ensure we still return a proper JSON error response.
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return NextResponse.json({ error: `Internal server error: ${errorMessage}` }, { status: 500 });
    }
}
