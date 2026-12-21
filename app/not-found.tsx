import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="page not-found-page">
      <p className="not-found-code">404</p>
      <h1 className="intro">nothing here.</h1>
      <Link className="not-found-link" href="/">
        go home
      </Link>
    </main>
  );
}
