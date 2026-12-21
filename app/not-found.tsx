import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="page not-found-page">
      <p className="not-found-code">404</p>
      <header className="intro"><h1>nothing here.</h1></header>
      <Link className="not-found-link" href="/">
        go home
      </Link>
    </main>
  );
}
