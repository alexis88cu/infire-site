import HoseTool from '@/components/tools/HoseTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Pitotless Nozzle Flow | Infire Inc.',
  description: 'Convert pitot pressure to gallons per minute for common pitotless nozzles, with a diffuser or as an open stream, and total the outlets.',
  path: '/tools/hose-monster',
});

export default function Page() {
  return <HoseTool />;
}
