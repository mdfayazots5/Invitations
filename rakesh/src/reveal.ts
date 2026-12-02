/** Set the cadence of each line while its words keep their normal layout and reading order. */
export function prepareReveal(copy: HTMLElement) {
  copy.classList.add('reveal-copy');
  let delay = 100;

  for (const line of copy.querySelectorAll<HTMLElement>('h1, h2, p, time > *')) {
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.parentElement?.closest('[aria-hidden="true"]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes: Node[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);

    for (const node of nodes) {
      const text = node.textContent ?? '';
      const fragment = document.createDocumentFragment();
      for (const part of text.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          fragment.append(part);
          continue;
        }
        const word = document.createElement('span');
        word.className = 'reveal-word';
        word.textContent = part;
        word.style.setProperty('--arrive', `${delay}ms`);
        fragment.append(word);
        const punctuation = /[,:.!?]$/.test(part) ? 70 : 0;
        delay += 105 + Math.min(part.length * 6, 48) + punctuation;
      }
      node.parentNode?.replaceChild(fragment, node);
    }
    delay += 155;
  }

  const actions = copy.querySelector<HTMLElement>('.cover-actions, .chapter-action');
  if (actions) {
    actions.classList.add('reveal-gesture');
    actions.style.setProperty('--arrive', `${delay}ms`);
  }
}
