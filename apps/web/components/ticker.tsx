const ITEMS = [
  "Zug: CHF 2'000 für Sonnmatt", "Bern: CHF 4'000 für Bergli", "Chur: CHF 2'000 für Kirchgasse", "Basel: CHF 10'000 für Sonnmatt",
  "Aarau: CHF 2'000 für Bergli", "Olten: CHF 6'000 für Kirchgasse", "Biel: CHF 2'000 für Sonnmatt", "Luzern: CHF 4'000 für Kirchgasse",
];

/** Laufband mit erfundenen Zusagen. Es ist als Simulation beschriftet, weil keine dieser Zusagen echt ist. */
export function Ticker() {
  const line = ITEMS.map((item) => <span key={item}>{item}</span>);
  return (
    <div className="ticker">
      <strong>Simulation</strong>
      <div className="ticker-window" aria-hidden="true">
        <div className="ticker-run">{line}{line}</div>
      </div>
    </div>
  );
}
