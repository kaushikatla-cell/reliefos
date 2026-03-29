'use client';

const BAR_COLORS: Record<string, string> = {
  urgency:       '#ff5757',
  perishability: '#ffb340',
  vulnerability: '#4db8ff',
  demand_gap:    '#a78bfa',
  distance:      '#2dff7f',
};

interface Props {
  scoreUrgency:       number;
  scorePerishability: number;
  scoreVulnerability: number;
  scoreDemandGap:     number;
  scoreDistance:      number;
}

function Row({ label, value, colorKey }: { label: string; value: number; colorKey: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className="score-row">
      <div className="score-lbl">{label}</div>
      <div className="score-trk">
        <div
          className="score-bar"
          style={{ width: `${pct}%`, background: BAR_COLORS[colorKey] ?? '#2dff7f' }}
        />
      </div>
      <div className="score-val">{pct}%</div>
    </div>
  );
}

export default function ScoreBreakdown(props: Props) {
  return (
    <div>
      <Row label="Urgency (35%)"     value={props.scoreUrgency}       colorKey="urgency"       />
      <Row label="Perishable (30%)"  value={props.scorePerishability} colorKey="perishability" />
      <Row label="Vulnerable (20%)"  value={props.scoreVulnerability} colorKey="vulnerability" />
      <Row label="Demand Gap (10%)"  value={props.scoreDemandGap}     colorKey="demand_gap"    />
      <Row label="Distance (5%)"     value={props.scoreDistance}      colorKey="distance"      />
    </div>
  );
}
