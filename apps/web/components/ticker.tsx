const ITEMS = [
  "Zug: CHF 500 für Sonnmatt", "Bern: CHF 100 für Bergli", "Chur: Sparplan CHF 50 für Kirchgasse", "Basel: CHF 2'000 für Sonnmatt",
  "Aarau: CHF 200 für Bergli", "Olten: CHF 1'000 für Kirchgasse", "Biel: Sparplan CHF 100 für Sonnmatt", "Luzern: CHF 300 für Kirchgasse",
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
