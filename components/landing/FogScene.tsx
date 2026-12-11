// A misty city street at dusk, drawn with CSS and SVG only (no photo files): fog, soft building silhouettes, a low sun and warm bokeh.
const BOKEH: [number, number, number, number][] = [
  // left %, top %, size px, opacity
  [60, 58, 26, .85], [68, 63, 16, .7], [76, 60, 34, .8], [84, 66, 20, .65], [52, 66, 14, .55],
  [91, 57, 22, .6], [72, 70, 12, .6], [58, 72, 18, .5], [88, 74, 28, .45], [66, 78, 10, .5],
]

export function FogScene() {
  return (
    <div className="fog" aria-hidden="true">
      <div className="fog-sky" />
      <svg className="fog-bld" viewBox="0 0 400 500" preserveAspectRatio="none">
        <g fill="#5E7885">
          <polygon points="250,500 250,150 285,120 300,60 330,95 345,70 400,40 400,500" opacity=".55" />
          <polygon points="0,500 0,210 40,190 60,150 95,170 120,200 150,500" opacity=".4" />
          <polygon points="150,500 150,260 190,240 220,500" opacity=".3" />
        </g>
      </svg>
      <div className="fog-sun" />
      <div className="fog-veil" />
      <div className="fog-street" />
      {BOKEH.map(([l, t, s, o], i) => (
        <span key={i} className="fog-bokeh" style={{ left: `${l}%`, top: `${t}%`, width: s, height: s, opacity: o, animationDelay: `${-i * 1.7}s` }} />
      ))}
    </div>
  )
}
