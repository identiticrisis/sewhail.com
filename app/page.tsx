import { CozyRoom } from "./cozy-room";

export default function Page() {
  return (
    <main id="main-content" tabIndex={-1} className="page home-page">
      <header className="intro">
        <h1>
          hey, I&apos;m suhail, from amsterdam, the netherlands. welcome to my
          little space on the internet.
        </h1>
        <p>I build software for a living and read when I can.</p>
      </header>

      <nav className="links" aria-label="Elsewhere">
        <a href="https://github.com/sewhail" target="_blank" rel="noreferrer">github</a>
        <a href="https://linkedin.com/in/sewhail" target="_blank" rel="noreferrer">linkedin</a>
        <a href="mailto:hello@sewhail.com">email</a>
      </nav>

      <CozyRoom />
    </main>
  );
}
