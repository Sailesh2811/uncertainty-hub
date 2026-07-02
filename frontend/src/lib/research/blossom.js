// Maximum-weight matching via Edmonds' blossom algorithm.
// JavaScript port of Joris van Rantwijk's `maxWeightMatching` (the same
// algorithm networkx uses). Given `edges` as [i, j, w] on vertices 0..n-1 it
// returns `mate[]` where mate[v] is v's partner, or -1. With maxcardinality it
// returns a maximum-cardinality maximum-weight matching. Used here to solve
// minimum-weight PERFECT matching of surface-code syndrome defects (call it with
// negated distances so "max weight" == "min distance", and an even vertex count
// on a complete graph guarantees the maximum matching is perfect).
export function maxWeightMatching(edges, maxcardinality = false) {
  if (edges.length === 0) return []

  let nvertex = 0
  for (const [i, j] of edges) {
    if (i >= nvertex) nvertex = i + 1
    if (j >= nvertex) nvertex = j + 1
  }

  let maxweight = 0
  for (const [, , w] of edges) if (w > maxweight) maxweight = w

  const nedge = edges.length
  const endpoint = new Array(2 * nedge)
  for (let p = 0; p < 2 * nedge; p++) endpoint[p] = edges[p >> 1][p & 1]

  const neighbend = Array.from({ length: nvertex }, () => [])
  for (let k = 0; k < nedge; k++) {
    const [i, j] = edges[k]
    neighbend[i].push(2 * k + 1)
    neighbend[j].push(2 * k)
  }

  const mate = new Array(nvertex).fill(-1)
  const label = new Array(2 * nvertex).fill(0)
  const labelend = new Array(2 * nvertex).fill(-1)
  const inblossom = new Array(nvertex)
  for (let i = 0; i < nvertex; i++) inblossom[i] = i
  const blossomparent = new Array(2 * nvertex).fill(-1)
  const blossomchilds = new Array(2 * nvertex).fill(null)
  const blossombase = new Array(2 * nvertex)
  for (let i = 0; i < nvertex; i++) blossombase[i] = i
  for (let i = nvertex; i < 2 * nvertex; i++) blossombase[i] = -1
  const blossomendps = new Array(2 * nvertex).fill(null)
  const bestedge = new Array(2 * nvertex).fill(-1)
  const blossombestedges = new Array(2 * nvertex).fill(null)
  const unusedblossoms = []
  for (let i = nvertex; i < 2 * nvertex; i++) unusedblossoms.push(i)
  const dualvar = new Array(2 * nvertex).fill(0)
  for (let i = 0; i < nvertex; i++) dualvar[i] = maxweight
  const allowedge = new Array(nedge).fill(false)
  let queue = []

  function slack(k) {
    const [i, j, w] = edges[k]
    return dualvar[i] + dualvar[j] - 2 * w
  }

  function blossomLeaves(b) {
    if (b < nvertex) return [b]
    const leaves = []
    const stack = [...blossomchilds[b]]
    while (stack.length) {
      const t = stack.pop()
      if (t < nvertex) leaves.push(t)
      else for (const c of blossomchilds[t]) stack.push(c)
    }
    return leaves
  }

  function assignLabel(w, t, p) {
    const b = inblossom[w]
    label[w] = label[b] = t
    labelend[w] = labelend[b] = p
    bestedge[w] = bestedge[b] = -1
    if (t === 1) {
      queue.push(...blossomLeaves(b))
    } else if (t === 2) {
      const base = blossombase[b]
      assignLabel(endpoint[mate[base]], 1, mate[base] ^ 1)
    }
  }

  function scanBlossom(v, w) {
    const path = []
    let base = -1
    while (v !== -1 || w !== -1) {
      let b = inblossom[v]
      if (label[b] & 4) { base = blossombase[b]; break }
      path.push(b)
      label[b] = 5
      if (labelend[b] === -1) {
        v = -1
      } else {
        v = endpoint[labelend[b]]
        b = inblossom[v]
        v = endpoint[labelend[b]]
      }
      if (w !== -1) { const t = v; v = w; w = t }
    }
    for (const b of path) label[b] = 1
    return base
  }

  function addBlossom(base, k) {
    let [v, w] = edges[k]
    const bb = inblossom[base]
    let bv = inblossom[v]
    let bw = inblossom[w]
    const b = unusedblossoms.pop()
    blossombase[b] = base
    blossomparent[b] = -1
    blossomparent[bb] = b
    const path = []
    const endps = []
    while (bv !== bb) {
      blossomparent[bv] = b
      path.push(bv)
      endps.push(labelend[bv])
      v = endpoint[labelend[bv]]
      bv = inblossom[v]
    }
    path.push(bb)
    path.reverse()
    endps.reverse()
    endps.push(2 * k)
    while (bw !== bb) {
      blossomparent[bw] = b
      path.push(bw)
      endps.push(labelend[bw] ^ 1)
      w = endpoint[labelend[bw]]
      bw = inblossom[w]
    }
    blossomchilds[b] = path
    blossomendps[b] = endps
    label[b] = 1
    labelend[b] = labelend[bb]
    dualvar[b] = 0
    for (const leaf of blossomLeaves(b)) {
      if (label[inblossom[leaf]] === 2) queue.push(leaf)
      inblossom[leaf] = b
    }
    const bestedgeto = new Array(2 * nvertex).fill(-1)
    for (const bvv of path) {
      let nblist
      if (blossombestedges[bvv] === null) {
        nblist = []
        for (const leaf of blossomLeaves(bvv)) {
          for (const p of neighbend[leaf]) nblist.push(p >> 1)
        }
      } else {
        nblist = blossombestedges[bvv]
      }
      for (const kk of nblist) {
        let [ii, jj] = edges[kk]
        if (inblossom[jj] === b) { const t = ii; ii = jj; jj = t }
        const bj = inblossom[jj]
        if (bj !== b && label[bj] === 1 &&
            (bestedgeto[bj] === -1 || slack(kk) < slack(bestedgeto[bj]))) {
          bestedgeto[bj] = kk
        }
      }
      blossombestedges[bvv] = null
      bestedge[bvv] = -1
    }
    const be = []
    for (const kk of bestedgeto) if (kk !== -1) be.push(kk)
    blossombestedges[b] = be
    bestedge[b] = -1
    for (const kk of be) {
      if (bestedge[b] === -1 || slack(kk) < slack(bestedge[b])) bestedge[b] = kk
    }
  }

  function expandBlossom(b, endstage) {
    for (const s of blossomchilds[b]) {
      blossomparent[s] = -1
      if (s < nvertex) inblossom[s] = s
      else if (endstage && dualvar[s] === 0) expandBlossom(s, endstage)
      else for (const leaf of blossomLeaves(s)) inblossom[leaf] = s
    }
    if (!endstage && label[b] === 2) {
      const entrychild = inblossom[endpoint[labelend[b] ^ 1]]
      let j = blossomchilds[b].indexOf(entrychild)
      let jstep, endptrick
      if (j & 1) { j -= blossomchilds[b].length; jstep = 1; endptrick = 0 }
      else { jstep = -1; endptrick = 1 }
      let p = labelend[b]
      while (j !== 0) {
        label[endpoint[p ^ 1]] = 0
        label[endpoint[pIndex(blossomendps[b], j - endptrick) ^ endptrick ^ 1]] = 0
        assignLabel(endpoint[p ^ 1], 2, p)
        allowedge[pIndex(blossomendps[b], j - endptrick) >> 1] = true
        j += jstep
        p = pIndex(blossomendps[b], j - endptrick) ^ endptrick
        allowedge[p >> 1] = true
        j += jstep
      }
      const bv = childAt(blossomchilds[b], j)
      label[endpoint[p ^ 1]] = label[bv] = 2
      labelend[endpoint[p ^ 1]] = labelend[bv] = p
      bestedge[bv] = -1
      j += jstep
      while (childAt(blossomchilds[b], j) !== entrychild) {
        const bvv = childAt(blossomchilds[b], j)
        if (label[bvv] === 1) { j += jstep; continue }
        let leafv = -1
        for (const leaf of blossomLeaves(bvv)) { if (label[leaf] !== 0) { leafv = leaf; break } }
        if (leafv !== -1) {
          label[leafv] = 0
          label[endpoint[mate[blossombase[bvv]]]] = 0
          assignLabel(leafv, 2, labelend[leafv])
        }
        j += jstep
      }
    }
    label[b] = labelend[b] = -1
    blossomchilds[b] = blossomendps[b] = null
    blossombase[b] = -1
    blossombestedges[b] = null
    bestedge[b] = -1
    unusedblossoms.push(b)
  }

  function pIndex(arr, i) { return arr[(i % arr.length + arr.length) % arr.length] }
  function childAt(arr, i) { return arr[(i % arr.length + arr.length) % arr.length] }

  function augmentBlossom(b, v) {
    let t = v
    while (blossomparent[t] !== b) t = blossomparent[t]
    if (t >= nvertex) augmentBlossom(t, v)
    const i0 = blossomchilds[b].indexOf(t)
    let i = i0, j = i0
    let jstep, endptrick
    if (i0 & 1) { j -= blossomchilds[b].length; jstep = 1; endptrick = 0 }
    else { jstep = -1; endptrick = 1 }
    while (j !== 0) {
      j += jstep
      let tt = childAt(blossomchilds[b], j)
      const p = pIndex(blossomendps[b], j - endptrick) ^ endptrick
      if (tt >= nvertex) augmentBlossom(tt, endpoint[p])
      j += jstep
      tt = childAt(blossomchilds[b], j)
      if (tt >= nvertex) augmentBlossom(tt, endpoint[p ^ 1])
      mate[endpoint[p]] = p ^ 1
      mate[endpoint[p ^ 1]] = p
    }
    blossomchilds[b] = blossomchilds[b].slice(i0).concat(blossomchilds[b].slice(0, i0))
    blossomendps[b] = blossomendps[b].slice(i0).concat(blossomendps[b].slice(0, i0))
    blossombase[b] = blossombase[blossomchilds[b][0]]
  }

  function augmentMatching(k) {
    const [v, w] = edges[k]
    for (const [s0, p0] of [[v, 2 * k + 1], [w, 2 * k]]) {
      let s = s0, p = p0
      for (;;) {
        const bs = inblossom[s]
        if (bs >= nvertex) augmentBlossom(bs, s)
        mate[s] = p
        if (labelend[bs] === -1) break
        const t = endpoint[labelend[bs]]
        const bt = inblossom[t]
        const sNext = endpoint[labelend[bt]]
        const j = endpoint[labelend[bt] ^ 1]
        if (bt >= nvertex) augmentBlossom(bt, j)
        mate[j] = labelend[bt]
        p = labelend[bt] ^ 1
        s = sNext
      }
    }
  }

  for (let t = 0; t < nvertex; t++) {
    for (let i = 0; i < 2 * nvertex; i++) { label[i] = 0; bestedge[i] = -1 }
    for (let i = nvertex; i < 2 * nvertex; i++) blossombestedges[i] = null
    for (let i = 0; i < nedge; i++) allowedge[i] = false
    queue = []
    for (let v = 0; v < nvertex; v++) {
      if (mate[v] === -1 && label[inblossom[v]] === 0) assignLabel(v, 1, -1)
    }
    let augmented = false
    for (;;) {
      while (queue.length && !augmented) {
        const v = queue.pop()
        for (const p of neighbend[v]) {
          const k = p >> 1
          const w = endpoint[p]
          if (inblossom[v] === inblossom[w]) continue
          if (!allowedge[k]) {
            if (slack(k) <= 0) allowedge[k] = true
          }
          if (allowedge[k]) {
            if (label[inblossom[w]] === 0) {
              assignLabel(w, 2, p ^ 1)
            } else if (label[inblossom[w]] === 1) {
              const base = scanBlossom(v, w)
              if (base >= 0) addBlossom(base, k)
              else { augmentMatching(k); augmented = true; break }
            } else if (label[w] === 0) {
              label[w] = 2
              labelend[w] = p ^ 1
            }
          } else if (label[inblossom[w]] === 1) {
            const b = inblossom[v]
            if (bestedge[b] === -1 || slack(k) < slack(bestedge[b])) bestedge[b] = k
          } else if (label[w] === 0) {
            if (bestedge[w] === -1 || slack(k) < slack(bestedge[w])) bestedge[w] = k
          }
        }
      }
      if (augmented) break

      let deltatype = -1, delta = 0, deltaedge = -1, deltablossom = -1
      if (!maxcardinality) {
        deltatype = 1
        delta = Infinity
        for (let v = 0; v < nvertex; v++) delta = Math.min(delta, dualvar[v])
      }
      for (let v = 0; v < nvertex; v++) {
        if (label[inblossom[v]] === 0 && bestedge[v] !== -1) {
          const d = slack(bestedge[v])
          if (deltatype === -1 || d < delta) { delta = d; deltatype = 2; deltaedge = bestedge[v] }
        }
      }
      for (let b = 0; b < 2 * nvertex; b++) {
        if (blossomparent[b] === -1 && label[b] === 1 && bestedge[b] !== -1) {
          const d = slack(bestedge[b]) / 2
          if (deltatype === -1 || d < delta) { delta = d; deltatype = 3; deltaedge = bestedge[b] }
        }
      }
      for (let b = nvertex; b < 2 * nvertex; b++) {
        if (blossombase[b] >= 0 && blossomparent[b] === -1 && label[b] === 2) {
          if (deltatype === -1 || dualvar[b] < delta) { delta = dualvar[b]; deltatype = 4; deltablossom = b }
        }
      }
      if (deltatype === -1) { deltatype = 1; delta = Math.max(0, Math.min(...dualvarActive(dualvar, nvertex))) }

      for (let v = 0; v < nvertex; v++) {
        const lb = label[inblossom[v]]
        if (lb === 1) dualvar[v] -= delta
        else if (lb === 2) dualvar[v] += delta
      }
      for (let b = nvertex; b < 2 * nvertex; b++) {
        if (blossombase[b] >= 0 && blossomparent[b] === -1) {
          if (label[b] === 1) dualvar[b] += delta
          else if (label[b] === 2) dualvar[b] -= delta
        }
      }

      if (deltatype === 1) break
      else if (deltatype === 2) {
        allowedge[deltaedge] = true
        let [i] = edges[deltaedge]
        if (label[inblossom[i]] === 0) i = edges[deltaedge][1]
        queue.push(i)
      } else if (deltatype === 3) {
        allowedge[deltaedge] = true
        queue.push(edges[deltaedge][0])
      } else if (deltatype === 4) {
        expandBlossom(deltablossom, false)
      }
    }
    if (!augmented) break
    for (let b = nvertex; b < 2 * nvertex; b++) {
      if (blossomparent[b] === -1 && blossombase[b] >= 0 && label[b] === 1 && dualvar[b] === 0) {
        expandBlossom(b, true)
      }
    }
  }

  const result = new Array(nvertex).fill(-1)
  for (let v = 0; v < nvertex; v++) if (mate[v] !== -1) result[v] = endpoint[mate[v]]
  return result
}

function dualvarActive(dualvar, nvertex) {
  const out = []
  for (let v = 0; v < nvertex; v++) out.push(dualvar[v])
  return out
}
