// The name, signed off with one stroke of the brush.
export function BrushedName({ children }: { children: string }) {
  return (
    <span className="name">
      {children}
      <svg className="name-brush" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {/* A slightly uneven edge, then bristle marks where the paint runs dry. */}
          <filter id="name-paint" x="-5%" y="-40%" width="110%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" result="edge" />
            <feDisplacementMap in="SourceGraphic" in2="edge" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="shape" />
            <feTurbulence type="fractalNoise" baseFrequency="0.018 0.5" numOctaves="2" seed="9" result="bristle" />
            <feColorMatrix in="bristle" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.85" result="density" />
            <feComposite in="shape" in2="density" operator="in" />
          </filter>
        </defs>
        <path filter="url(#name-paint)" d="M1.5 9.6C16 5.4 38 3.6 60 3.4 75 3.2 90 3.6 98.6 5.2 99.6 5.6 99 6.4 97.8 6.4 82 6.6 62 7.6 44 9.6 30 11.2 16 13.2 5 14.4 1 14.6-.6 10.4 1.5 9.6Z" />
      </svg>
    </span>
  );
}
