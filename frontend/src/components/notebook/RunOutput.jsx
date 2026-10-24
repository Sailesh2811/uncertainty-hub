// A code cell's last run, read-only: printed output, counts, plots and any
// error text. The report view and the print mirror both draw a run with it,
// so neither can quietly leave part of a result out again.

import CountsChart from '../compiler/CountsChart.jsx'
import { imageSrc } from '../../lib/notebook/runResult.js'

export default function RunOutput({ result, labelClass, outputClass, figureClass, figuresClass }) {
  if (!result) return null
  return (
    <>
      {result.output && (
        <>
          <p className={labelClass}>Output</p>
          <pre className={outputClass}>{result.output}</pre>
        </>
      )}
      {result.counts?.length > 0 && <CountsChart sets={result.counts} />}
      {/* The plots ARE the result in most lab reports, so they travel with it. */}
      {result.images?.length > 0 && (
        <div className={figuresClass}>
          {result.images.map((img, i) => (
            <img key={i} src={imageSrc(img)} alt={`Figure ${i + 1}`} className={figureClass} />
          ))}
        </div>
      )}
      {result.error && (
        <>
          <p className={labelClass}>{result.status === 'error' ? 'Error' : 'Warnings'}</p>
          <pre className={outputClass}>{result.error}</pre>
        </>
      )}
    </>
  )
}
