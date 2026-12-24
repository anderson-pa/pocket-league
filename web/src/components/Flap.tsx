/** The red pocket flap from the app's logo, used as the page header. */
export function Flap({ children }: { children: React.ReactNode }) {
  return (
    <header className="flap">
      <div className="flap-inner">{children}</div>
    </header>
  );
}
