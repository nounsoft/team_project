import { AGE_GROUPS, COMPANIONS, PURPOSES } from '../constants/codes.js';

export default function TagList({ ages = [], purposes = [], companions = [] }) {
  const tags = [
    ...purposes.map((c) => ['bg-primary/10 text-primary', PURPOSES[c]]),
    ...ages.map((c) => ['bg-gray-100 text-gray-700', AGE_GROUPS[c]]),
    ...companions.map((c) => ['bg-accent/15 text-amber-800', COMPANIONS[c]]),
  ];
  return (
    <ul className="flex flex-wrap gap-1">
      {tags.map(([color, label]) => (
        <li key={label} className={`rounded-full px-2 py-0.5 text-xs ${color}`}>
          {label}
        </li>
      ))}
    </ul>
  );
}
