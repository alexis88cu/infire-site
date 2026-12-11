export type PumpSchematicProps = {
  suction: string;
  discharge: string;
  relief: string;
  reliefDischarge: string;
  meter: string;
  header: string;
  hoseCount: number;
  hoseSize: string;
  circ: string;
};

type Callout = {
  text: string;
  left: string;
  top: string;
  muted?: boolean;
  vertical?: boolean;
};

export default function PumpSchematic(props: PumpSchematicProps) {
  const callouts: Callout[] = [
    { text: `${props.suction}" Suction`, left: '6%', top: '60%' },
    { text: `(${props.hoseCount}) ${props.hoseSize}" Valve(s)`, left: '24%', top: '39%' },
    { text: `${props.header}" Test Header`, left: '24%', top: '8%' },
    { text: 'Optional Circulation Test Loop', left: '36.8%', top: '36.2%', muted: true, vertical: true },
    { text: `${props.meter}" Meter`, left: '59%', top: '8%' },
    { text: `${props.relief}" Main Relief`, left: '51%', top: '24%' },
    { text: `${props.reliefDischarge}" Relief Discharge`, left: '62%', top: '46%' },
    { text: `${props.circ}" Circulation Relief`, left: '74%', top: '82%' },
    { text: `${props.discharge}" Discharge`, left: '82%', top: '76%' },
  ];

  return (
    <div className="pump-room-scroll" data-testid="pump-schematic">
      <div className="pump-room">
        <img src="/images/tools/fire-pump-room-base.jpg" alt="Centrifugal fire pump room piping arrangement" />
        {callouts.map(callout => (
          <span
            key={callout.text}
            className={callout.muted ? 'pump-callout pump-callout-muted' : 'pump-callout'}
            style={{
              left: callout.left,
              top: callout.top,
              transform: callout.vertical ? 'translate(-50%, -50%) rotate(-90deg)' : undefined,
            }}
          >
            {callout.text}
          </span>
        ))}
      </div>
    </div>
  );
}
