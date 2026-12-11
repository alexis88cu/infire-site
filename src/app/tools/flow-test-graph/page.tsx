import FlowTool from '@/components/tools/FlowTool';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: 'Flow Test Graph | Infire Inc.',
  description: 'Plot a hydrant flow test on an N^1.85 scale, read flow at 20 psi, convert pitot readings, and compare a system demand point. Based on NFPA 291 (2025).',
  path: '/tools/flow-test-graph',
});

export default function Page() {
  return <FlowTool />;
}
