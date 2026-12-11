import TankTool from '@/components/tools/TankTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Tank Volume Calculator | Infire Inc.',
  description: 'Calculate inside tank volume and partial fill for cylinders, rectangles, ovals, capsules, elliptical heads, and dish ends. Results in gallons, litres, and cubic feet.',
  path: '/tools/tank-volume',
});

export default function Page() {
  return <TankTool />;
}
