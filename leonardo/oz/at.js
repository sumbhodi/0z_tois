










(function () {
  const seat = window.ozSeat === true
  const at = p => 'http://127.0.0.1:' + (seat ? p + 1000 : p)
  window.LEO_AT = { seat, assistant: at(7970), engine: at(7962), brain: at(7971) }
})()
