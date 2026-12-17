const ITEMS = [
  "Zug: CHF 1'000 für Sonnmatt", "Bern: Sparplan CHF 50 für Bergli", "Chur: CHF 2'000 für Kirchgasse", "Basel: CHF 5'000 für Sonnmatt",
  "Aarau: Sparplan CHF 100 für Bergli", "Olten: CHF 1'000 für Kirchgasse", "Biel: CHF 3'000 für Sonnmatt", "Luzern: Sparplan CHF 200 für Kirchgasse",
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
