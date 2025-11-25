import type { SVGProps } from 'react';

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <title>Umma LuggageTrack Logo</title>
      <path d="M16 20h-2a2 2 0 0 1-2-2V7a2 2 0 0 0-2-2H8" />
      <path d="M20 12h-8" />
      <path d="M8 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
      <path d="M8 20v-4" />
      <path d="M16 16v4" />
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  );
}
