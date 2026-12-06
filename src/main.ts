import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app element not found');

app.innerHTML = `
  <main class="shell">
    <h1>Door Wars</h1>
    <p>Two rival property management companies. One portfolio each. Win every door.</p>
    <p class="status">Coming soon.</p>
  </main>
`;
