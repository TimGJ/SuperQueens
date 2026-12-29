import {unpack, stride, uniqueFlag} from './solver.mjs'

const $ = id => document.getElementById(id)
const fmt = n => n.toLocaleString('en-GB')
const file = i => String.fromCharCode(97+i)
// Steps per second, with the final stop reserved for instant results.
const rates = [0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, Infinity]
$('speed').max = rates.length - 1
const rate = () => rates[$('speed').value]
const delay = () => 1000 / rate()
let d, knight = false, worker, timer, paused, finished, latest, trace, cursor, batches, position
let cells, previous, skipping

function draw(board, target, highlight = -1) {
  board.forEach((col,row) => {
    if (previous[row] >= 0) cells[row*d+previous[row]].textContent = ''
    if (col >= 0) cells[row*d+col].textContent = '♛'
  })
  previous = board
  $('board').querySelector('.active')?.classList.remove('active')
  cells[highlight]?.classList.add('active')
  const squares = Array.from(board, (col,row) => col < 0 ? '' : file(col)+(d-row)).filter(Boolean)
  $('board').setAttribute('aria-label', squares.length ? 'Pieces on '+squares.join(', ') : 'Empty board')
  $('placed').textContent = squares.length+' / '+target
}

function log(message) {
  const item = document.createElement('li')
  item.textContent = message
  const list = $('log')
  list.prepend(item)
  if (list.children.length > 80) list.lastChild.remove()
  list.scrollTop = 0
}

function counts({total,unique,nodes}) {
  $('total').textContent = fmt(total)
  $('unique').textContent = fmt(unique)
  $('nodes').textContent = fmt(nodes)+' nodes'
}

function controls() {
  $('run').textContent = !worker ? '▶　Start search' : finished ? '▶　Run again' : paused ? '▶　Resume' : 'Ⅱ　Pause'
  $('step').disabled = !!worker && !finished && (!paused || !latest || (cursor >= trace.length && !latest.done))
  $('finish').hidden = !worker || finished || (cursor >= trace.length && !!latest)
  $('stop').hidden = d <= 16 || finished || !latest?.saved || latest.done
  $('status').textContent = !worker ? 'Ready' : finished ? (latest.partial ? 'Partial results' : 'Complete') : paused ? 'Paused' : 'Searching'
}

function reset() {
  worker?.terminate()
  worker = latest = null
  clearTimeout(timer)
  paused = finished = skipping = false
  trace = []
  cursor = 0
  batches = []
  d = Number($('size').value)
  $('warning').hidden = d <= 16
  $('dimension').textContent = d+' × '+d
  $('caption').textContent = knight ? 'Superqueens' : 'N-Queens'
  $('normal').setAttribute('aria-pressed', !knight)
  $('super').setAttribute('aria-pressed', knight)
  $('results').hidden = true
  $('distinct').checked = false
  $('board').style.setProperty('--d',d)
  $('board').style.gridTemplateColumns = 'repeat('+d+',1fr)'
  $('board').style.gridTemplateRows = 'repeat('+d+',1fr)'
  cells = Array.from({length:d*d}, (_,i) => {
    const cell = document.createElement('div')
    const row = Math.floor(i/d), col = i%d
    cell.className = (row+col)%2 ? 'cell dark' : 'cell'
    if (!col) cell.dataset.rank = d-row
    if (row === d-1) cell.dataset.file = file(col)
    return cell
  })
  $('board').replaceChildren(...cells)
  previous = []
  draw(Array(d).fill(-1),d)
  counts({total:0,unique:0,nodes:0})
  controls()
  $('log').replaceChildren()
  log(knight ? 'Superqueens also attack with a knight’s move.' : 'Queens attack along rows, columns and diagonals.')
  log('Ready. Start the search or step through each move.')
}

function browse(number) {
  const distinct = $('distinct').checked
  const count = distinct ? latest.savedUnique : latest.saved
  position = Math.min(count,Math.max(1,Math.trunc(number)||1))
  $('index').value = position
  $('index').max = count
  $('count').textContent = fmt(count)
  $('prev').disabled = position === 1
  $('next').disabled = position === count
  const key = distinct ? 'unique' : 'total'
  const batch = batches.find(b => b[key] >= position)
  let offset = batch.data.length - stride*(batch.total-position+1)
  if (distinct) {
    let index = batch.unique
    for (offset = batch.data.length-stride; offset >= 0; offset -= stride) {
      if ((batch.data[offset] & uniqueFlag) && index-- === position) break
    }
  }
  draw(unpack(batch.data,offset,d),latest.target)
}

function showEvent(event) {
  const {action,row,board,target,total} = event
  const col = action === 'remove' ? previous[row] : board[row]
  const square = file(col)+(d-row)
  draw(board,target,['place','remove'].includes(action) ? row*d+col : -1)
  counts(event)
  switch (action) {
    case 'start': log((target < d ? 'No solution with '+(target+1)+'. ' : '')+'Trying '+target+' pieces.'); break
    case 'place': log('Place on '+square+' — safe square.'); break
    case 'remove': log('Backtrack — remove from '+square+'.'); break
    case 'skip': log('Try leaving rank '+(d-row)+' empty.'); break
    case 'solution': log('Found solution '+fmt(total)+'.'); break
  }
}

function advance(single = false) {
  clearTimeout(timer)
  if (!latest || finished) return
  if (!skipping && cursor < trace.length && (delay() || single)) {
    showEvent(trace[cursor++])
    if (!paused) timer = setTimeout(advance,delay())
  } else {
    cursor = trace.length
    counts(latest)
    if (latest.done) {
      finished = true
      worker.terminate()
      if (latest.total) {
        $('results').hidden = false
        $('limited').hidden = latest.total <= latest.saved
        browse(1)
        log((latest.partial ? 'Stopped. ' : 'Complete. ')+fmt(latest.total)+' solutions with '+latest.target+' pieces.')
      } else {
        draw(latest.board,d)
        log('Complete. No solution exists with '+d+' queens.')
      }
    } else {
      draw(latest.board,latest.target)
      log('Searching for '+latest.target+' pieces. '+fmt(latest.total)+' solutions so far.')
    }
  }
  controls()
}

function start(single) {
  reset()
  paused = single
  $('log').replaceChildren()
  worker = new Worker('./worker.mjs',{type:'module'})
  worker.onerror = () => {
    reset()
    log('Search failed. Check the browser console and reload.')
  }
  worker.onmessage = ({data}) => {
    if (data.data.length) batches.push({data:data.data,total:data.saved,unique:data.savedUnique})
    const initial = !latest
    latest = data
    trace.push(...data.trace)
    if (initial) advance(single)
    else if (!paused && cursor >= trace.length) advance()
    else controls()
  }
  worker.postMessage({size:d,knight})
  controls()
}

$('size').oninput = reset
$('normal').onclick = () => { knight = false; reset() }
$('super').onclick = () => { knight = true; reset() }
$('reset').onclick = reset
$('help').onclick = () => $('rules').showModal()
$('run').onclick = () => {
  if (!worker || finished) return start(false)
  paused = !paused
  clearTimeout(timer)
  if (!paused) advance()
  controls()
}
$('step').onclick = () => {
  if (!worker || finished) return start(true)
  advance(true)
}
$('stop').onclick = () => {
  latest.partial = true
  latest.done = true
  skipping = true
  advance()
}
$('finish').onclick = () => {
  paused = false
  cursor = trace.length
  skipping = true
  advance()
  controls()
}
$('speed').oninput = () => {
  const speed = rate()
  const label = speed === Infinity ? 'Instant' : speed === 0.5 ? '1 step every 2 s'
    : speed === 1 ? '1 step/s' : speed + ' steps/s'
  $('rate').textContent = label
  $('speed').setAttribute('aria-valuetext', label)
  if (worker && !finished && !paused && cursor < trace.length) {
    clearTimeout(timer)
    if (delay()) timer = setTimeout(advance, delay())
    else advance()
  }
}
$('distinct').onchange = () => browse(1)
$('prev').onclick = () => browse(position-1)
$('next').onclick = () => browse(position+1)
$('index').onchange = () => browse(Number($('index').value))
$('speed').oninput()
reset()
if (d === 8) {
  draw([0,4,7,5,2,6,1,3],8)
  $('status').textContent = 'Example'
}
