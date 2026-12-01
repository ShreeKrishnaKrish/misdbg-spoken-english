// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// The credit shown on every page: iYUKNAVA in large letters, the
// developer's name in small text under it.
// =========================================================
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer" aria-label="iYUKNAVA">
      <p className="footer-part">Part of</p>
      <p className="footer-brand">iYUKNAVA</p>
      <p className="footer-dev">Developed by <strong>Shree Krishna Krish</strong> · © {new Date().getFullYear()}</p>
    </footer>
  );
}
