// "12/100" counter that turns amber in the last 10% of the limit.
function CharCount({ id, length, max }) {
  const nearLimit = length >= max * 0.9;
  return (
    <span id={id} className={nearLimit ? 'char-count near-limit' : 'char-count'}>
      {length}/{max}
    </span>
  );
}

export default CharCount;
