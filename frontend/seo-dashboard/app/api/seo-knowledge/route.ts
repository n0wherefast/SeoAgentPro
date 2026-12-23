import { NextResponse } from 'next/server';
import SEO_KNOWLEDGE, { CATEGORIES } from '../../data/seoKnowledge';

export async function GET() {
  return NextResponse.json({ items: SEO_KNOWLEDGE, categories: CATEGORIES });
}
