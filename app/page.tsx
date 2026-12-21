import books from "@/content/books.json";
import { CozyRoom } from "./cozy-room";

export default function Page() {
  const currentBook = books.find((book) => book.status === "reading");

  return (
    <main id="main-content" tabIndex={-1} className="page home-page">
      <div className="home-content">
        <h1 className="intro">
          hey, I&apos;m suhail, from amsterdam, the netherlands. welcome to my
          little space on the internet.
        </h1>
        <p className="intro-follow">
          I build software for a living and read when I can.
        </p>

        <p className="reading">
          <span className="reading-label">currently reading</span>
          {currentBook ? (
            <>
              <span className="reading-title">{currentBook.title}</span>
              <span className="reading-author">{currentBook.author}</span>
            </>
          ) : (
            <span className="reading-title">between books</span>
          )}
        </p>

        <nav className="links" aria-label="Contact links">
          <a href="https://github.com/sewhail" target="_blank" rel="noreferrer">github</a>
          <a href="https://linkedin.com/in/sewhail" target="_blank" rel="noreferrer">linkedin</a>
          <a href="mailto:hello@sewhail.com">email</a>
        </nav>
      </div>
      <CozyRoom />
    </main>
  );
}
