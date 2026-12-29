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

export function solve(d, knight, emit, traceLimit = 3000) {
  const board = new Int8Array(d).fill(-1)
  const inverse = board.slice()
  const mask = (1 << d) - 1
  let total = 0, unique = 0, nodes = 0, target = d
  let trace = [], remaining = traceLimit
  let batch = new Uint32Array(3 * 8192), used = 0

  function flush(done = false) {
    emit({done, target, total, unique, nodes, trace, board: board.slice(),
          data: batch.slice(0, used)})
    used = 0
    trace = []
  }

  function record(action, row) {
    trace.push({action, row, target, board: board.slice(), total, unique, nodes})
    if (--remaining === 0) flush()
  }

  function found(row) {
    total++
    const first = representative(board, inverse)
    if (first) unique++
    // Two words of four-bit columns and a row occupancy mask with a symmetry flag.
    let lo = 0, hi = 0, flags = first << 16
    for (let i = 0; i < d; i++) {
      if (board[i] < 0) continue
      flags |= 1 << i
      if (i < 8) lo |= board[i] << (4 * i)
      else hi |= board[i] << (4 * (i - 8))
    }
    batch[used++] = lo
    batch[used++] = hi
    batch[used++] = flags
    if (remaining) record('solution', row)
    if (used === batch.length) flush()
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
    if (total || !knight) break
  }
  flush(true)
}

export function unpack(data, offset, d) {
  return Array.from({length:d}, (_, i) => data[offset+2] & (1 << i)
    ? (data[offset + (i >> 3)] >>> (4 * (i % 8))) & 15 : -1)
}
