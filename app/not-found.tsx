import Link from "next/link";
import { CozyRoom } from "./cozy-room";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="page home-page">
      <header className="intro">
        <h1>nothing here.</h1>
        <p>this page doesn&apos;t exist, but the room is still here.</p>
      </header>
      <nav className="links" aria-label="Back">
        <Link href="/">go home</Link>
      </nav>
      <CozyRoom />
    </main>
  );
}
