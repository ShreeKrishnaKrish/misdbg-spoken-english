import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <p>
         © {new Date().getFullYear()}
        Designed & Developed by
        <strong>Shree Krishna Krish</strong>
      </p>
      <p>All Rights Reserved.</p>
    </footer>
  );
}
