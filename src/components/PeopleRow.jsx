import { initials } from "../lib/format.js";
import { useShelfScroll } from "../lib/useShelfScroll.js";
import { ChevronLeft, ChevronRight } from "./Icons.jsx";

// A scrollable strip of actor cards. People have no playable title, so these
// cards are informational: portrait, name and what the person is known for.
export default function PeopleRow({ title, note, people = [], index = 0 }) {
  const { shelfRef, edges, dragging, scroll, handlers } = useShelfScroll({
    count: people.length,
  });

  if (!people.length) return null;

  return (
    <section className="row" style={{ "--i": index }}>
      <div className="shelf-head">
        <div className="shelf-heading">
          <h2>{title}</h2>
          {note ? <p className="row-note">{note}</p> : null}
        </div>
        <div className="shelf-actions">
          <button
            type="button"
            className="arrow"
            onClick={() => scroll(-1)}
            disabled={!edges.left}
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            className="arrow"
            onClick={() => scroll(1)}
            disabled={!edges.right}
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight />
          </button>
        </div>
      </div>

      <div
        className={`shelf person-shelf${dragging ? " is-dragging" : ""}`}
        role="list"
        aria-label={title}
        tabIndex={0}
        ref={shelfRef}
        {...handlers}
      >
        {people.map((person) => (
          <article className="person-card" role="listitem" key={person.id}>
            <span className="person-avatar" aria-hidden="true">
              {person.image ? (
                <img
                  src={person.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span>{initials(person.name)}</span>
              )}
            </span>
            <span className="person-text">
              <span className="person-name">{person.name}</span>
              <span className="person-meta">{person.meta || "Actor"}</span>
            </span>
          </article>
        ))}
      </div>
    </section>
  );
}
