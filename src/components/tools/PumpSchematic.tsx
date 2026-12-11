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
  focus: number | null;
  onHover: (part: number | null) => void;
  onToggle: (part: number) => void;
};

type Callout = {
  id: string;
  part: number;
  text: string;
  x: number;
  y: number;
};

export default function PumpSchematic(props: PumpSchematicProps) {
  const callouts: Callout[] = [
    { id: 'pump-lbl-suction', part: 1, text: `${props.suction}" Suction`, x: 6.8, y: 61.5 },
    { id: 'pump-lbl-discharge', part: 2, text: `${props.discharge}" Discharge`, x: 94, y: 59.5 },
    { id: 'pump-lbl-relief', part: 3, text: `${props.relief}" Relief`, x: 68.3, y: 26 },
    { id: 'pump-lbl-relief-out', part: 4, text: `${props.reliefDischarge}"`, x: 79.2, y: 50.5 },
    { id: 'pump-lbl-meter', part: 5, text: `${props.meter}" Meter`, x: 81.5, y: 6.8 },
    { id: 'pump-lbl-hose', part: 6, text: `(${props.hoseCount}) ${props.hoseSize}" Valve(s)`, x: 22.5, y: 38.5 },
    { id: 'pump-lbl-header', part: 8, text: `${props.header}" Test Header`, x: 27, y: 8.2 },
    { id: 'pump-lbl-circ', part: 9, text: `${props.circ}" Circulation Relief`, x: 70, y: 80 },
  ];

  return (
    <div className="pump-room-scroll" data-testid="pump-schematic">
      <div className="pump-room" data-testid="pump-diagram">
        <img src="/images/tools/fire-pump-room-base.jpg" alt="Centrifugal fire pump room piping arrangement" draggable={false} />
        <span className="pump-callout pump-callout-muted" data-testid="pump-lbl-loop" style={{ left: '37.2%', top: '36%' }}>
          Optional circulation test loop
        </span>
        {callouts.map(callout => {
          const on = props.focus === callout.part || (props.focus === 7 && (callout.part === 6 || callout.part === 8));
          return (
            <button
              key={callout.id}
              type="button"
              className={on ? 'pump-callout on' : 'pump-callout'}
              data-testid={callout.id}
              data-part={callout.part}
              aria-pressed={on}
              style={{ left: `${callout.x}%`, top: `${callout.y}%` }}
              onPointerEnter={event => { if (event.pointerType === 'mouse') props.onHover(callout.part); }}
              onPointerLeave={event => { if (event.pointerType === 'mouse') props.onHover(null); }}
              onClick={() => props.onToggle(callout.part)}
            >
              {callout.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
