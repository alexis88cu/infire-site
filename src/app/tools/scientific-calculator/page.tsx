import ScientificTool from '@/components/tools/ScientificTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Scientific Calculator | Infire Inc.',
  description: 'Four-line scientific calculator with fractions, roots, powers, and trigonometry. An original MultiView-style layout for field calculations.',
  path: '/tools/scientific-calculator',
});

export default function Page() {
  return <ScientificTool />;
}
