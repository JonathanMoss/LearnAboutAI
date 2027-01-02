interface Cad3dPreviewSvgProps {
  clipWidth: number;
  deskThickness: number;
  cableDia: number;
  labelText: string;
}

export function Cad3dPreviewSvg({
  clipWidth,
  deskThickness,
  cableDia,
  labelText,
}: Cad3dPreviewSvgProps) {
  return (
    <div className="cad-preview-box">
      <span className="mini-caption">
        Live Parametric Cross-Section Preview (Exact Millimeters)
      </span>
      <svg
        viewBox="0 0 360 205"
        className="cad-svg"
        aria-label="Parametric 3D desk cable clip preview"
      >
        <rect
          x={22}
          y={100 - deskThickness * 1.4}
          width={150}
          height={deskThickness * 2.8}
          fill="#334155"
          rx={3}
        />
        <text x={72} y={104} fill="#94a3b8" fontSize="11" fontWeight="700">
          DESK ({deskThickness} mm)
        </text>

        <path
          d={`M 95 ${100 - deskThickness * 1.4 - 12}
              H 220
              V ${100 + deskThickness * 1.4 + 12}
              H 95
              V ${100 + deskThickness * 1.4}
              H 206
              V ${100 - deskThickness * 1.4}
              H 95 Z`}
          fill="#0ea5e9"
          fillOpacity="0.88"
          stroke="#e0f2fe"
          strokeWidth="2"
        />

        <circle
          cx={228 + cableDia * 1.1}
          cy={100 - deskThickness * 1.4 + 4}
          r={cableDia * 1.45 + 7}
          fill="#0ea5e9"
          stroke="#e0f2fe"
          strokeWidth="2"
        />
        <circle
          cx={228 + cableDia * 1.1}
          cy={100 - deskThickness * 1.4 + 4}
          r={cableDia * 1.45}
          fill="#0f172a"
        />
        <rect
          x={228 + cableDia * 1.6}
          y={100 - deskThickness * 1.4 + 4 - cableDia * 0.7}
          width={26}
          height={cableDia * 1.4}
          fill="#0f172a"
        />

        <text
          x={156}
          y={100 - deskThickness * 1.4 - 18}
          textAnchor="middle"
          fill="#38bdf8"
          fontSize="11"
          fontWeight="800"
        >
          &quot;{labelText || 'AI'}&quot; • Width: {clipWidth} mm
        </text>
        <text x={228 + cableDia * 1.1} y={176} textAnchor="middle" fill="#cbd5e1" fontSize="11">
          Cable Slot: Ø {cableDia} mm
        </text>
      </svg>
    </div>
  );
}
