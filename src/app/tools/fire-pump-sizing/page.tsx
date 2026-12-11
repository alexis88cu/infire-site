import PumpTool from '@/components/tools/PumpTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Fire Pump Sizing | Infire Inc.',
  description: 'Minimum suction, discharge, relief, meter, and test-header sizes for centrifugal fire pumps from NFPA 20 (2025) Table 4.28(a).',
  path: '/tools/fire-pump-sizing',
});

export default function Page() {
  return <PumpTool />;
}
