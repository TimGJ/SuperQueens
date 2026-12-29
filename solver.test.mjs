import test from 'node:test'
import assert from 'node:assert/strict'
import {solve, unpack, stride, uniqueFlag} from './public/solver.mjs'

// Independent enumeration by testing each candidate against all prior pieces.
function reference(d, knight) {
  const pieces = []
  const boards = new Set(), classes = new Set()
  let best = 0
  function visit(r) {
    if (pieces.length + d - r < best) return
    if (r === d) {
      if (pieces.length > best) {
        best = pieces.length
        boards.clear()
        classes.clear()
      }
      let points = pieces
      const keys = []
      for (let turn = 0; turn < 4; turn++) {
        for (const reflect of [false,true]) {
          keys.push(points.map(([y,x]) => y*d+(reflect ? d-1-x : x)).sort().join())
        }
        points = points.map(([y,x]) => [x,d-1-y])
      }
      boards.add(keys[0])
      classes.add(keys.sort()[0])
      return
    }
    for (let c = 0; c < d; c++) {
      if (pieces.some(([y,x]) => x===c || Math.abs(x-c)===r-y ||
        (knight && Math.abs(x-c)*(r-y)===2))) continue
      pieces.push([r,c])
      visit(r+1)
      pieces.pop()
    }
    if (knight) visit(r+1)
  }
  visit(0)
  return {boards,classes,best}
}

for (const knight of [false,true]) {
  test(knight ? 'Superqueens' : 'Queens', () => {
    for (let d=1; d<=9; d++) {
      const {boards,classes,best} = reference(d, knight)
      const actual = new Set()
      let unique = 0
      solve(d,knight,({data,done,total,target,unique:count}) => {
        for (let i=0; i<data.length; i+=stride) {
          const b = unpack(data,i,d)
          actual.add(b.flatMap((x,y) => x<0 ? [] : [y*d+x]).sort().join())
          if (data[i] & uniqueFlag) unique++
        }
        if (done) {
          assert.equal(target, knight ? best : d)
          assert.deepEqual(actual,boards)
          assert.equal(total,boards.size)
          assert.equal(count,classes.size)
          assert.equal(unique,count)
        }
      }, 17)
    }
  })
}

test('16 columns and multiple batches', () => {
  solve(16,true,({data,total,unique,done}) => {
    for (let i=0; i<data.length; i+=stride) {
      assert.equal(new Set(unpack(data,i,16)).size,16)
    }
    if (done) assert.deepEqual([total,unique],[202900,25411])
  },0)
})

for (const knight of [false, true]) {
  test('24×24 first solution, knight moves ' + knight, () => {
    const stop = new Error('first solution checked')
    assert.throws(() => solve(24, knight, result => {
      if (!result.saved) return
      assert.equal(result.total, 1n)
      assert.equal(result.unique, 1n)
      const board = unpack(result.data, 0, 24)
      assert.deepEqual([...board].sort((a,b) => a-b), Array.from({length:24}, (_,i) => i))
      for (let i=0; i<24; i++) {
        for (let j=0; j<i; j++) {
          const dx = Math.abs(board[i]-board[j])
          assert.notEqual(dx, i-j)
          if (knight) assert.notEqual(dx*(i-j), 2)
        }
      }
      throw stop
    }), error => error === stop)
  })
}
