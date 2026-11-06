import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>Diese Seite gibt es nicht</h1>
      <p><Link href="/">Zur Startseite</Link></p>
    </main>
  );
}
