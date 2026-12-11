import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Subscribe to Infire Weekly | Infire Inc.',
  description: 'Get the weekly fire protection engineering briefing from Infire Inc., with NFPA notes, inspection practice, and South Florida field updates.',
  path: '/subscribe',
});

export default function SubscribeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
