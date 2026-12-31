import { useRef, useState } from 'react';
import projects from './projects.js';

export default function Gallery() {
  const dialog = useRef(null);
  const [open, setOpen] = useState(null);

  if (!projects.length) return null;

  function view(project) {
    setOpen(project);
    dialog.current.showModal();
  }

  return (
    <section id="projects" className="wrap split">
      <h2>Projects</h2>
      <div className="gallery">
        {projects.map(p => (
          <figure key={p.name}>
            <button className="shot" onClick={() => view(p)} aria-label={`Enlarge ${p.name}`}>
              <img src={p.image} alt={p.name} loading="lazy" />
            </button>
            <figcaption>
              <strong>{p.name}</strong>
              <span>{p.description}</span>
              {p.url && <a href={p.url} target="_blank" rel="noreferrer">Visit site</a>}
            </figcaption>
          </figure>
        ))}
      </div>
      <dialog ref={dialog} className="viewer" onClick={() => dialog.current.close()}>
        {open && <img src={open.image} alt={open.name} />}
        <button className="button" autoFocus>Close</button>
      </dialog>
    </section>
  );
}
