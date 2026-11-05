import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page stack">
      <h1>Diese Seite gibt es nicht</h1>
      <p className="prose-width">Der Deal existiert nicht, oder du bist nicht daran beteiligt.</p>
      <p><Link href="/">Zur Startseite</Link></p>
    </main>
  );
}
