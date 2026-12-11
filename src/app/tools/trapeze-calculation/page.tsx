import TrapezeTool from '@/components/tools/TrapezeTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Trapeze Calculation | Infire Inc.',
  description: 'Size a trapeze hanger from NFPA 13 (2025) Tables 17.3.1(a) and 17.3.1(c), or from S = (12 × W × a × b) / (L × 15,000) when the table does not govern.',
  path: '/tools/trapeze-calculation',
});

export default function Page() {
  return <TrapezeTool />;
}
