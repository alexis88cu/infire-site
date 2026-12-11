import PipeTool from '@/components/tools/PipeTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Pipe Volume Calculator | Infire Inc.',
  description: 'Water volume for steel, copper, and plastic pipe using actual inside diameters from ASME B36.10M, ASTM B88, and ASTM D1785 / F441.',
  path: '/tools/pipe-volume',
});

export default function Page() {
  return <PipeTool />;
}
