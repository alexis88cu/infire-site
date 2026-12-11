import AffinityTool from '@/components/tools/AffinityTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Pump Affinity Calculator | Infire Inc.',
  description: 'Adjust a measured fire pump flow, pressure, and power to another speed or impeller diameter with the centrifugal-pump affinity laws.',
  path: '/tools/affinity-calculator',
});

export default function Page() {
  return <AffinityTool />;
}
