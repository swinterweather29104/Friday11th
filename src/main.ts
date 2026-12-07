import './style.css';
import { mountApp } from './ui/app';
import { parseSettings } from './ui/settings';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app element not found');

mountApp(
  app,
  parseSettings(window.location.search, () =>
    Math.floor(Math.random() * 0x100000000),
  ),
);
