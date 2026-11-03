export default function Footer() {
  return (
    <footer
      style={{
        textAlign: "center",
        fontSize: "12px",
        padding: "12px",
        color: "#666",
        borderTop: "1px solid #e5e5e5",
      }}
    >
      © {new Date().getFullYear()} A product of SKK Projects · Developed by Shree Krishna Krish
    </footer>
  );
}
