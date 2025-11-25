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
      {/* Lower book/pen part */}
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H17.5a2.5 2.5 0 0 1 2.5 2.5V20H4v-.5z" fill="hsl(var(--primary))" stroke="hsl(var(--primary))"/>
      <path d="M12 17v-4" stroke="hsl(var(--primary))" strokeWidth="2.5" />
      <circle cx="12" cy="12.5" r="1.5" fill="hsl(var(--background))" stroke="hsl(var(--primary))" strokeWidth="1"/>
      <path d="M8 17l4 -4 4 4" stroke="hsl(var(--primary))" strokeWidth="2" fill="none"/>
      
      {/* Sun rays part */}
      <g fill="hsl(var(--accent))" stroke="hsl(var(--accent))">
        <path d="m12 10 1.5-3.5" />
        <path d="M12 10c.5-1.5 1.5-3 2.5-4" />
        <path d="M12 10c1-1.5 2.5-2.5 4-3.5" />
        <path d="M12 10c1.2-1.2 3-2 5-2.5" />
        
        <path d="m12 10-1.5-3.5" />
        <path d="M12 10c-.5-1.5-1.5-3-2.5-4" />
        <path d="M12 10c-1-1.5-2.5-2.5-4-3.5" />
        <path d="M12 10c-1.2-1.2-3-2-5-2.5" />
        
        <path d="M12 10l.7-3.5" />
        <path d="M12 10l-.7-3.5" />
        <path d="M12 10c.8-2 2-3.5 3.2-4.5" />
        <path d="M12 10c-.8-2-2-3.5-3.2-4.5" />
      </g>
      <circle cx="12" cy="10" r="1.5" fill="hsl(var(--background))" stroke="none"/>
    </svg>
  );
}
