import assert from 'node:assert/strict'

// Finite counterpart of ReplyLifecycle.tla; this is not a TLA+ interpreter.
const initial = { mail: false, dirty: false, attachment: false, confirm: false, lost: false }
function successors(s, unsafe) {
  const next = []
  const add = (action, patch = {}) => next.push({ action, state: { ...s, ...patch } })
  if (!s.mail) add('Open', { mail: true })
  if (s.mail && !s.attachment && !s.confirm) {
    add('Edit', { dirty: true })
    add('RequestClose', s.dirty ? { confirm: true } : { mail: false })
    add('Validate') // Local validation does not send or discard the draft.
    if (unsafe) add('UnsafeClose', { mail: false, dirty: false, lost: s.lost || s.dirty })
  }
  if (s.mail && !s.confirm) add('Preview', { attachment: true })
  if (s.attachment) add('CloseAttachment', { attachment: false })
  if (s.confirm) {
    add('KeepEditing', { confirm: false })
    add('Discard', { mail: false, dirty: false, confirm: false })
  }
  return next
}
function violation(s) {
  if (Object.values(s).some(v => typeof v !== 'boolean')) return 'TypeOK'
  if ((s.attachment || s.confirm) && !s.mail) return 'ChildRequiresParent'
  if (s.attachment && s.confirm) return 'ExclusiveChildren'
  if (!s.mail && s.dirty) return 'ClosedIsClean'
  if (s.lost) return 'NoUnconfirmedLoss'
}
function explore(unsafe) {
  const queue = [{ state: initial, path: [] }]
  const seen = new Set([JSON.stringify(initial)])
  let transitions = 0
  for (let i = 0; i < queue.length; i++) {
    const { state, path } = queue[i]
    for (const next of successors(state, unsafe)) {
      transitions++
      const nextPath = [...path, next.action]
      const failure = violation(next.state)
      if (failure) return { failure, path: nextPath }
      const key = JSON.stringify(next.state)
      if (!seen.has(key)) {
        seen.add(key)
        queue.push({ state: next.state, path: nextPath })
      }
    }
  }
  return { states: seen.size, transitions }
}
const safe = explore(false)
assert.equal(safe.failure, undefined)
const unsafe = explore(true)
assert.equal(unsafe.failure, 'NoUnconfirmedLoss')
assert.deepEqual(unsafe.path, ['Open', 'Edit', 'UnsafeClose'])
console.log(JSON.stringify({ safe, mutationCounterexample: unsafe }, null, 2))
