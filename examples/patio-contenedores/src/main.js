import { createStore } from './state/store.js';
import { App } from './ui/App.js';

new App(createStore()).start();
