export function TicTacToeArtwork() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#1B2B26] via-[#14201C] to-[#0E1714]">
      <div className="bg-chalk-grid absolute inset-0 opacity-45" />
      <svg
        viewBox="0 0 240 180"
        className="relative h-4/5 w-4/5 max-w-[240px] drop-shadow-sm"
        aria-hidden="true"
      >
        {/* Chalk board lines */}
        <line x1="90" y1="22" x2="90" y2="158" stroke="#F6F1E7" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
        <line x1="150" y1="22" x2="150" y2="158" stroke="#F6F1E7" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
        <line x1="34" y1="68" x2="206" y2="68" stroke="#F6F1E7" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
        <line x1="34" y1="114" x2="206" y2="114" stroke="#F6F1E7" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />

        {/* Brass X marks */}
        <g stroke="#D89B3F" strokeWidth="4.5" strokeLinecap="round">
          <line x1="50" y1="33" x2="74" y2="57" />
          <line x1="74" y1="33" x2="50" y2="57" />

          <line x1="108" y1="79" x2="132" y2="103" />
          <line x1="132" y1="79" x2="108" y2="103" />

          <line x1="166" y1="125" x2="190" y2="149" />
          <line x1="190" y1="125" x2="166" y2="149" />
        </g>

        {/* Ivory O marks */}
        <g stroke="#F6F1E7" strokeOpacity="0.88" strokeWidth="4" fill="none">
          <circle cx="178" cy="45" r="12" />
          <circle cx="62" cy="137" r="12" />
          <circle cx="120" cy="45" r="12" />
        </g>

        {/* Diagonal brass win strike */}
        <line
          x1="44"
          y1="27"
          x2="196"
          y2="155"
          stroke="#E7B562"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="6 4"
        />
      </svg>
    </div>
  );
}
