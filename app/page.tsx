import books from "@/content/books.json";
import { CozyRoom } from "./cozy-room";

export default function Page() {
  const currentBook = books.find((book) => book.status === "reading");

  return (
    <main id="main-content" tabIndex={-1} className="page home-page">
      <header className="intro">
        <h1>
          hey, I&apos;m suhail, from amsterdam, the netherlands. welcome to my
          little space on the internet.
        </h1>
        <p>I build software for a living and read when I can.</p>
      </header>

      <CozyRoom />

      <dl className="facts">
        <div className="fact">
          <dt>reading</dt>
          <dd>
            {currentBook ? (
              <>
                <cite className="book-title">{currentBook.title}</cite>
                <span className="book-author">{currentBook.author}</span>
              </>
            ) : (
              <span className="book-author">between books</span>
            )}
          </dd>
        </div>
        <div className="fact">
          <dt>elsewhere</dt>
          <dd className="links">
            <a href="https://github.com/sewhail" target="_blank" rel="noreferrer">github</a>
            <a href="https://linkedin.com/in/sewhail" target="_blank" rel="noreferrer">linkedin</a>
            <a href="mailto:hello@sewhail.com">email</a>
          </dd>
        </div>
      </dl>
    </main>
  );
}
