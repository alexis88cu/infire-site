import { NextResponse } from 'next/server';
import { hasMemberAccess, listQuestions } from '@/lib/content-store';
import { routeError } from '@/lib/guard';
import { currentMember } from '@/lib/member';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const member = await currentMember();
    if (!member || !hasMemberAccess(member)) {
      return NextResponse.json({ error: 'Training is for active subscribers.' }, { status: 401 });
    }
    const questions = await listQuestions();
    return NextResponse.json({ questions });
  } catch (error) {
    return routeError(error);
  }
}
