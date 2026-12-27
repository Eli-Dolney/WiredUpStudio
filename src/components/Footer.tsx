import { links } from "../data";

export default function Footer() {
  return (
    <footer className="wrap" id="contact">
      <div className="base">
        <h2>Get in touch</h2>
        <a
          className="cta"
          href={links.discord}
          target="_blank"
          rel="noreferrer"
        >
          Join our Discord
          <svg className="arrow">
            <use href="#arrow" />
          </svg>
        </a>
      </div>
      <div className="credit">
        <span>© Wired Up Studios</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
