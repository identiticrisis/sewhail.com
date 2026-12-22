import { BrushedName } from "./brushed-name";
import { CopyEmail } from "./copy-email";
import { CozyRoom } from "./cozy-room";
import { ThemeToggle } from "./theme-toggle";

export default function Page() {
  return (
    <main id="main-content" tabIndex={-1} className="page home-page">
      <header className="intro">
        <h1>
          hey, i&apos;m <BrushedName>suhail</BrushedName>, from amsterdam, the netherlands. welcome to my
          little space on the internet.
        </h1>
        <p>i build software for a living and read when i can.</p>
      </header>

      <CozyRoom />
      <div className="skirting">
        <nav className="links" aria-label="Elsewhere">
          <a href="https://github.com/sewhail" target="_blank" rel="noreferrer">github</a>
          <a href="https://linkedin.com/in/sewhail" target="_blank" rel="noreferrer">linkedin</a>
          <CopyEmail />
        </nav>

        <ThemeToggle />
      </div>
    </main>
  );
}
