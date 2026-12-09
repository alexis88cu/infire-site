import { NextRequest, NextResponse } from 'next/server';
import { addQuestions, listQuestions } from '@/lib/content-store';
import { HttpError } from '@/lib/errors';
import { readBody, requireAssistant, routeError } from '@/lib/guard';
import { NFPA_STANDARDS } from '@/lib/nfpa';
import { MONTH_RE, TRAINING_STANDARDS, monthPool } from '@/lib/training';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    const month = req.nextUrl.searchParams.get('month') || '';
    if (month && !MONTH_RE.test(month)) throw new HttpError(400, 'month must look like YYYY-MM.');
    const bank = await listQuestions();
    const perStandard: Record<string, number> = {};
    for (const q of bank) perStandard[q.standard] = (perStandard[q.standard] || 0) + 1;
    if (!month) return NextResponse.json({ total: bank.length, perStandard, questions: bank });
    const pool = monthPool(bank, month);
    return NextResponse.json({
      month,
      source: pool.source,
      assignedCount: pool.assignedCount,
      assigned: bank.filter(q => (q.months || []).includes(month)),
      poolSize: pool.questions.length,
      total: bank.length,
      perStandard,
    });
  } catch (error) {
    return routeError(error);
  }
}

/**
 * Add a batch of questions for one month.
 * Body: { "month": "2027-01", "questions": [{ standard, edition, question, options: [4], correctIndex, explanation, section? }] }
 */
export async function POST(req: NextRequest) {
  const denied = await requireAssistant(req);
  if (denied) return denied;
  try {
    const body = await readBody(req);
    const month = String(body.month || '').trim();
    if (!MONTH_RE.test(month)) throw new HttpError(400, 'month is required and must look like YYYY-MM, for example 2027-01.');
    const questions = Array.isArray(body.questions) ? body.questions : [];
    const { created, skipped } = await addQuestions(questions, month);
    const warnings: string[] = [];
    created.forEach((q, i) => {
      const current = NFPA_STANDARDS[q.standard]?.edition;
      if (current && q.edition !== current) warnings.push(`Question ${i + 1} (NFPA ${q.standard}): edition ${q.edition} is not the current edition on nfpa.org (${current}).`);
    });
    const bank = await listQuestions();
    const pool = monthPool(bank, month);
    return NextResponse.json({
      month,
      created: created.length,
      skipped,
      warnings,
      standards: TRAINING_STANDARDS,
      pool: { source: pool.source, assignedCount: pool.assignedCount, size: pool.questions.length },
      questions: created,
    }, { status: 201 });
  } catch (error) {
    return routeError(error);
  }
}
