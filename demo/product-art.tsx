/** Original sample supplied by the demo itself. No remote images or file access. */
export function Harbour({ transformed, tool }: { transformed: boolean; tool: string }) {
  const crop = transformed && tool === 'cover';
  const grid = transformed && tool === 'tiles';
  return <figure className="pd-art">
    <svg viewBox={crop ? '48 0 192 192' : '0 0 360 192'} role="img"
      aria-label={grid ? '切分成九张图的海湾插画' : crop ? '裁成正方形的海湾插画' : '夕阳下的灯塔与海湾'}>
      <rect width="360" height="192" fill="#ffe090" />
      <circle cx="245" cy="91" r="66" fill="#fc622e"/>
      <g fill="#fffcef" stroke="#1b201c" strokeWidth="2" strokeLinejoin="round">
        <path d="M-6 40h69c-2-12-21-17-30-10C22 11 4 16-6 25Z"/>
        <path d="M274 53h100V29c-9-9-19-11-30 0-17-9-33 1-34 13-9-6-31-2-36 11Z"/>
      </g>
      <path d="M0 108 64 90l58 21 27-12 27 12 24-12 53 13 74-20 33 9v22H0Z" fill="#315f52"/>
      <path fill="#90deca" d="M0 111h360v81H0z"/>
      <path d="M0 111h360M216 119h52m-73 7h83m-61 9h39m-69 8h32m6 0h46m-38 10h31m-46 11h20m2 11h29" fill="none" stroke="#fff9db" strokeWidth="4"/>
      <g fill="#fffcee" stroke="#181c1b" strokeWidth="2.6" strokeLinejoin="round">
        <path d="M66 118 77 55h24l9 72z"/><path d="M76 55V35h25v20Z"/>
        <path d="m71 35 18-11 18 11Z" fill="#fa6335"/><path d="M89 25V13M72 54h34M71 60h36M84 37v15m10-15v15"/>
        <path fill="#fa6335" d="m71 87 32-15 3 15-38 17Z"/>
      </g>
      <path d="M0 103 53 96l20 13 15 2 50 20 24 40 33 21H0Zm0 89h360v-32l-38-1-20 12-53 11-17 10Zm153-140q-19-12-28-8 16 3 28 17 9-14 22-17-10-4-22 8Zm34-19q-9-7-17-7 13 6 17 13 7-9 13-10-7-2-13 4Z" fill="#181c1b"/>
      <path d="m-3 112 36-4 26 6 34 21-55-14ZM26 137l20-7 51 15 39 35-64-25-48-3 29-8Z" fill="#315f52"/>
      <path d="M138 126h32m-14 6h20m10 19h24m91-31h36m-21 8h8m-54 20h25m-14 10h34" stroke="#315f52" strokeWidth="2" fill="none"/>
      {grid && <path d="M120 0v192M240 0v192M0 64h360M0 128h360" stroke="#fffdf7" strokeWidth="4" fill="none"/>}
    </svg>
    {transformed && tool === 'palette' && <figcaption>
      {['#ffe090','#fc622e','#90deca','#315f52','#181c1b'].map(color =>
        <span key={color} style={{ backgroundColor:color, color:['#315f52','#181c1b'].includes(color) ? '#fff' : '#151515' }}>{color}</span>)}
    </figcaption>}
  </figure>;
}
