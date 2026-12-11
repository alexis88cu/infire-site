import AmpsTool from '@/components/tools/AmpsTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Fire Pump Motor Amps | Infire Inc.',
  description: 'Fire pump motor full-load and locked-rotor current with minimum 75 °C copper and aluminum conductors from NFPA 70 (NEC 2026).',
  path: '/tools/amps-calculator',
});

export default function Page() {
  return <AmpsTool />;
}
