import RequestForm from './RequestForm.js';
import projects from './projects.js';
import Gallery from './Gallery.js';

const services = [
  ['Business websites', 'A clear, fast site that shows what you do and how to reach you.'],
  ['Online stores', 'Product pages, cart and checkout, planned around how your customers pay.'],
  ['Web applications', 'Dashboards, booking systems and internal tools, built front to back.'],
  ['UI/UX design', 'Screens and flows designed around the people who will use them.'],
  ['Redesigns', 'Your existing site rebuilt to load faster and read better on phones.']
];

const steps = [
  ['Send your request', 'Tell us what you need. You get a reference code straight away.'],
  ['Agree the scope', 'We reply by email with questions, a price and a timeline.'],
  ['Design and build', 'You review the design first, then the working site.'],
  ['Launch', 'We put it online and hand over what you need to run it.']
];

export default function App() {
  return (
    <>
      <header className="wrap bar">
        <a href="#top" className="logo"><span>bavdev<em>.co</em></span></a>
        <nav>
          <a href="#services">Services</a>
          <a href="#process">Process</a>
          {projects.length > 0 && <a href="#projects">Projects</a>}
          <a href="#contact">Contact</a>
          <a href="https://wa.me/254799657824" className="button" target="_blank" rel="noreferrer">WhatsApp us</a>
        </nav>
      </header>

      <main id="top">
        <section className="wrap hero">
          <div>
            <h1>We design and build websites for Kenyan businesses.</h1>
            <p>Company sites, online shops and booking systems that work well on a phone. Tell us what you need and we reply with a price and timeline.</p>
            <div className="actions">
              <a href="#request" className="button">Request a website</a>
              <a href="#projects" className="more">See our work</a>
            </div>
          </div>
          <figure className="visual">
            <img src="/hero.svg" alt="A salon booking website shown on a computer and a phone" width="760" height="600" />
            <figcaption>Concept design: salon booking</figcaption>
          </figure>
        </section>

        <Gallery />

        <section id="services" className="wrap split">
          <h2>What we build</h2>
          <dl>
            {services.map(([title, text]) => (
              <div className="row" key={title}><dt>{title}</dt><dd>{text}</dd></div>
            ))}
          </dl>
        </section>

        <section id="process" className="wrap split">
          <h2>How a project runs</h2>
          <ol>
            {steps.map(([title, text]) => (
              <li className="row" key={title}><strong>{title}</strong><span>{text}</span></li>
            ))}
          </ol>
        </section>

        <section id="request" className="light">
          <div className="wrap split">
            <div>
              <h2>Request a website</h2>
              <p>No account needed. We use your details only to reply to you.</p>
            </div>
            <RequestForm />
          </div>
        </section>

        <section id="contact" className="wrap split">
          <h2>Contact</h2>
          <dl>
            <div className="row"><dt>Phone</dt><dd>+254 181 758 171</dd></div>
            <div className="row"><dt>Email</dt><dd>bavdevco@gmail.com</dd></div>
          </dl>
        </section>
      </main>

      <footer className="wrap bar">
        <span className="logo"><span>bavdev<em>.co</em></span></span>
        <span>© {new Date().getFullYear()} bavdev.co, Kenya</span>
      </footer>
    </>
  );
}
