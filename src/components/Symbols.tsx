export default function Symbols() {
  return (
    <svg className="defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <symbol id="bolt" viewBox="0 0 32 48">
          <path d="M28 0 1 27h12L5 48l26-30H20Z" />
        </symbol>
        <symbol id="arrow" viewBox="0 0 24 24">
          <path d="M5 19 19 5M6 5h13v13" />
        </symbol>
        <symbol id="forward" viewBox="0 0 24 24">
          <path d="M3 12h17m-7-7 7 7-7 7" />
        </symbol>
        <symbol id="box" viewBox="0 0 24 24">
          <path d="M12 2 2.8 7v10l9.2 5 9.2-5V7L12 2Zm0 20V12L3 7m9 5 9-5" />
        </symbol>
        <symbol id="pad" viewBox="0 0 24 24">
          <path d="M8 5h8q4.2 0 5 5l1.3 6q.8 5-3.5 3L15 16h-6l-3.8 3q-4.3 2-3.5-3L3 10q.8-5 5-5Z" />
          <path d="M6 11h4M8 9v4m7-1h.01M18 10h.01" />
        </symbol>
        <symbol id="wrench" viewBox="0 0 24 24">
          <path d="M21.7 6.3a6 6 0 0 1-7.6 7.5l-7.6 7.6A2.7 2.7 0 0 1 2.6 17.6l7.6-7.7a6 6 0 0 1 7.5-7.6L14 6l.8 3.2L18 10Z" />
        </symbol>
        <g id="traces">
          <g className="trace">
            <path d="M-5 40h42l35 35h133l66 66h82M-5 170h165l33 33h132M-5 230h100l21-21h108M-5 289h155l55-56h55M-5 110h85l28 28h62l27 27h80M-5 305h140l29-29" />
            <path d="M-5 15h65l30 31h94m-189 90h199l33 33h115" />
          </g>
          <path className="signal" d="M-5 40h42l35 35h133l66 66h82" />
          <path
            className="signal"
            style={{ animationDelay: "-3.3s" }}
            d="M-5 170h165l33 33h132"
          />
          <circle cx="205" cy="75" r="6" />
          <circle cx="160" cy="170" r="6" />
          <circle cx="260" cy="233" r="4" opacity=".38" />
        </g>
      </defs>
    </svg>
  );
}

export function PageTitle({ children }: { children: string }) {
  return (
    <div className="page-heading">
      <h1 className="page-title">{children}</h1>
      <svg
        aria-hidden="true"
        className="heading-wire night"
        viewBox="0 32 360 196"
      >
        <use href="#traces" />
      </svg>
      <svg
        aria-hidden="true"
        className="heading-wire day"
        viewBox="0 0 360 120"
      >
        <path d="M-5 75C65 96 100 19 166 40S247 104 310 52" />
        <circle cx="310" cy="52" r="7" />
      </svg>
    </div>
  );
}
