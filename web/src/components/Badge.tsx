/** A little pocket in the competitor's color. */
export function Badge({ color }: { color: string }) {
  return <span className="badge" style={{ background: color }} aria-hidden="true" />;
}
