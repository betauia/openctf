export function scrollFade(node: HTMLElement) {
  const update = () => {
    node.toggleAttribute("data-above", node.scrollTop > 4);
    node.toggleAttribute("data-more", node.scrollHeight - node.scrollTop - node.clientHeight > 4);
  };
  const resize = new ResizeObserver(update);
  const mutate = new MutationObserver(update);
  resize.observe(node);
  mutate.observe(node, { childList: true, subtree: true });
  node.addEventListener("scroll", update, { passive: true });
  update();
  return {
    destroy() {
      resize.disconnect();
      mutate.disconnect();
      node.removeEventListener("scroll", update);
    },
  };
}
