import TestHeaderTool from '@/components/tools/TestHeaderTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Pump Test Header Size Calculation | Infire Inc.',
  description: 'NFPA 20 (2025) pump test header sizing and hydraulic calculation from the pump discharge flange to the test nozzles, with a PDF calculation sheet.',
  path: '/tools/test-header-calculation',
});

export default function Page() {
  return <TestHeaderTool />;
}
