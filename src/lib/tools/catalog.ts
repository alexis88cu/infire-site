export type ToolLink = {
  href: string;
  title: string;
  short: string;
  summary: string;
  badges: string[];
};

export const TOOLS: ToolLink[] = [
  {
    href: '/tools/tank-volume',
    title: 'Tank Volume',
    short: 'Tank',
    summary: 'Inside volume and partial fill for ten tank shapes, in gallons, litres, and cubic feet.',
    badges: ['Geometry'],
  },
  {
    href: '/tools/pipe-volume',
    title: 'Pipe Volume',
    short: 'Pipe',
    summary: 'Water volume from actual internal diameters for steel, copper, and plastic pipe.',
    badges: ['NFPA 13', 'ASME / ASTM'],
  },
  {
    href: '/tools/scientific-calculator',
    title: 'Scientific Calculator',
    short: 'Scientific',
    summary: 'Four-line scientific calculator with fractions, roots, powers, and trig. Layout inspired by common scientific calculators.',
    badges: ['MultiView'],
  },
  {
    href: '/tools/fire-pump-sizing',
    title: 'Fire Pump Sizing',
    short: 'Pump',
    summary: 'Minimum suction, discharge, relief, meter, and test-header sizes for a centrifugal fire pump.',
    badges: ['NFPA 20'],
  },
  {
    href: '/tools/test-header-calculation',
    title: 'Test Header Calculation',
    short: 'Test header',
    summary: 'NFPA 20 test-header supply size and the pump discharge pressure required at 150% flow.',
    badges: ['NFPA 20'],
  },
  {
    href: '/tools/affinity-calculator',
    title: 'Affinity Calculator',
    short: 'Affinity',
    summary: 'Shift a measured pump point to another speed or impeller diameter with the affinity laws.',
    badges: ['Hydraulics'],
  },
  {
    href: '/tools/hose-monster',
    title: 'Pitotless Nozzle Flow',
    short: 'Nozzle',
    summary: 'Total flow from pitot readings on common pitotless nozzles, with or without a diffuser.',
    badges: ['Field Flow Test'],
  },
  {
    href: '/tools/amps-calculator',
    title: 'Fire Pump Amps',
    short: 'Amps',
    summary: 'Motor full-load and locked-rotor current, plus minimum 75 °C conductor sizes.',
    badges: ['NEC 2026'],
  },
  {
    href: '/tools/flow-test-graph',
    title: 'Flow Test Graph',
    short: 'Flow test',
    summary: 'N^1.85 water-supply curve, 20 psi flow, pitot helper, and an optional system demand point.',
    badges: ['NFPA 291'],
  },
  {
    href: '/tools/trapeze-calculation',
    title: 'Trapeze Calculation',
    short: 'Trapeze',
    summary: 'Required trapeze section modulus from the NFPA 13 tables or from a custom span and load.',
    badges: ['NFPA 13'],
  },
];

export const TOOL_PATHS = TOOLS.map(tool => tool.href);
