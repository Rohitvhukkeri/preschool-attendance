// A coloured circle with a child's initials, e.g. "Aarav Sharma" -> "AS".
const COLOURS = ['#fde68a', '#fbcfe8', '#bfdbfe', '#bbf7d0', '#ddd6fe'];

export default function Avatar({ name }) {
  const initials = name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2);
  // Same name -> same colour, picked from the first letter.
  const colour = COLOURS[name.charCodeAt(0) % COLOURS.length];

  return (
    <span className="avatar" style={{ background: colour }} aria-hidden="true">
      {initials}
    </span>
  );
}