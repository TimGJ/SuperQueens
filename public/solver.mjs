// A row holds a column index, or -1 for an empty row.
function representative(board, inverse) {
  const last = board.length - 1
  for (const source of [board, inverse]) {
    for (const reverse of [false, true]) {
      for (const mirror of [false, true]) {
        if (source === board && !reverse && !mirror) continue
        for (let i = 0; i <= last; i++) {
          const x = source[reverse ? last - i : i]
          const other = mirror && x >= 0 ? last - x : x
          if (other < board[i]) return false
          if (other > board[i]) break
        }
      }
    }
  }
  return true
}

// Six five-bit fields per word. Zero denotes an empty row.
export const stride = 4
export const uniqueFlag = 1 << 30
export const galleryLimit = 5_000_000

export function solve(d, knight, emit, traceLimit = 3000) {
  const board = new Int8Array(d).fill(-1)
  const inverse = board.slice()
  const mask = (1 << d) - 1
  let total = 0, unique = 0, nodes = 0, target = d
  let trace = [], remaining = traceLimit
  const batch = new Uint32Array(stride * 8192)
  let used = 0, saved = 0, savedUnique = 0
  const limit = d > 16 ? galleryLimit : Infinity
  // Accumulate large counts only at batch boundaries to keep recursion cheap.
  let allNodes = 0n, allTotal = 0n, allUnique = 0n

  function flush(done = false) {
    allNodes += BigInt(nodes)
    allTotal += BigInt(total)
    allUnique += BigInt(unique)
    const counts = d > 16
      ? {nodes: allNodes, total: allTotal, unique: allUnique}
      : {nodes: Number(allNodes), total: saved, unique: savedUnique}
    nodes = total = unique = 0
    emit({done, target, ...counts, saved, savedUnique, trace, board: board.slice(),
          data: batch.slice(0, used)})
    used = 0
    trace = []
  }

  function record(action, row) {
    trace.push({action, row, target, board: board.slice(), total: saved, unique: savedUnique, nodes: Number(allNodes) + nodes})
    if (--remaining === 0) flush()
  }

  function found(row) {
    total++
    const first = representative(board, inverse)
    if (first) unique++
    if (saved < limit) {
      for (let i = 0; i < stride; i++) batch[used+i] = 0
      for (let i = 0; i < d; i++) {
        batch[used + Math.floor(i/6)] |= (board[i]+1) << (5*(i%6))
      }
      if (first) {
        batch[used] |= uniqueFlag
        savedUnique++
      }
      used += stride
      saved++
    }
    if (remaining) record('solution', row)
    if (used === batch.length || (d > 16 && saved === 1)) flush()
  }

  function visit(row, left, cols, down, up, prev, older) {
    if ((++nodes & 1048575) === 0) flush()
    if (!left) return found(row)
    let available = mask & ~(cols | down | up)
    if (knight) available &= ~((prev << 2) | (prev >> 2) | (older << 1) | (older >> 1))
    while (available) {
      const bit = available & -available
      available ^= bit
      const col = 31 - Math.clz32(bit)
      board[row] = col
      inverse[col] = row
      if (remaining) record('place', row)
      visit(row + 1, left - 1, cols | bit, (down | bit) << 1, (up | bit) >> 1, bit, prev)
      board[row] = inverse[col] = -1
      if (remaining) record('remove', row)
    }
    if (d - row > left) {
      if (remaining) record('skip', row)
      visit(row + 1, left, cols, down << 1, up >> 1, 0, prev)
    }
  }

  for (; target >= 1; target--) {
    if (remaining) record('start', 0)
    visit(0, target, 0, 0, 0, 0, 0)
    if (saved || !knight) break
  }
  flush(true)
}

export function unpack(data, offset, d) {
  return Array.from({length:d}, (_, i) =>
    ((data[offset + Math.floor(i/6)] >>> (5*(i%6))) & 31) - 1)
}
