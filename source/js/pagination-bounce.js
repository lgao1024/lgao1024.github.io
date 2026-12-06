// Make the numeric pagination text independently animatable without moving its button.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#pagination .pagination .page-number').forEach((button) => {
    if (button.children.length !== 0) return;

    const text = button.textContent.trim();
    if (!/^\d+$/.test(text)) return;

    const label = document.createElement('span');
    label.className = 'pagination-label';
    label.textContent = text;
    button.replaceChildren(label);
  });
});
