// A Gram matrix rendered as a plain color grid, no per-cell axis labels.
// The old fixed 4x4 kernel-matrix CSS (qml-kernel-matrix) can't scale to
// this dataset's 16x16 matrix without either unreadably tiny cells or an
// unreadable wall of axis text, so this draws the grid itself and reserves
// text for the one thing worth reading off it: where class A ends and
// class B begins.
export default function KernelHeatmap({ title, matrix, classSize, stat }) {
  const n = matrix.length

  return (
    <div className="qml-boundary-card">
      <span className="qml-split-label">{title}</span>
      <div
        role="img"
        aria-label={`${title}, a ${n} by ${n} kernel matrix. Rows and columns are ordered by class.`}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${n}, 1fr)`,
          gap: '1px',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          overflow: 'hidden',
          background: 'var(--bg-card)',
        }}
      >
        {matrix.flatMap((row, i) => row.map((value, j) => (
          <div
            key={`${i}-${j}`}
            title={`K = ${value.toFixed(2)}`}
            style={{
              aspectRatio: '1 / 1',
              background: `rgba(var(--accent-rgb), ${(0.06 + value * 0.8).toFixed(2)})`,
              borderRight: j === classSize - 1 ? '2px solid var(--accent-strong)' : 'none',
              borderBottom: i === classSize - 1 ? '2px solid var(--accent-strong)' : 'none',
            }}
          />
        )))}
      </div>
      <p className="vqa-lab-card-copy" style={{ marginTop: 8 }}>
        Bright means a high kernel value. A clean split between the bright block in
        the top-left and bottom-right quadrants and the dark block off-diagonal
        means the kernel separates class A (first {classSize} points) from class B.
        {stat && <> Within-class average {stat.within.toFixed(2)}, between-class average {stat.between.toFixed(2)}.</>}
      </p>
    </div>
  )
}
