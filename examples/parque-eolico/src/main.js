import { createState } from './state.js';
import { mountDetail } from './ui/detail.js';
import { mountExit } from './ui/exit.js';
import { mountKeyboard } from './ui/keyboard.js';
import { mountNotice } from './ui/notice.js';
import { mountOutput } from './ui/output.js';
import { mountSea } from './ui/sea.js';
import { mountTimeline } from './ui/timeline.js';
import { mountWatch } from './ui/watch.js';

const store = createState();

mountOutput(store);
mountWatch(store);
mountExit(store);
mountTimeline(store);
mountDetail(store);
mountNotice(store);
const sea = mountSea(store);
mountKeyboard(store, sea);

/** El mar se pide cuando lo demás ya está pintado: la lista y las horas no lo esperan nunca. */
requestAnimationFrame(() => setTimeout(() => {
    const script = document.createElement('script');
    script.src = document.querySelector('[data-scene]').dataset.scene;
    script.onload = () => sea.attach(window.BancoNorte.createScene);
    document.head.append(script);
}));
