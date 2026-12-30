const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Falta el elemento #app en index.html.');

const title = document.createElement('h1');
title.textContent = 'Tower Defense';
app.append(title);
