import { MONTHS, STAGES } from './content.js';

const monthAndYear = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' });

const monthsFromNow = (months) => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + months, 1);
};

/** Regla de catorce meses: el cursor se mueve y debajo se lee qué pasa en ese momento del encargo. */
export function setupSchedule(root) {
    const slider = root.querySelector('input');
    const jumps = [...root.querySelectorAll('.jumps button')];
    const out = Object.fromEntries([...root.querySelectorAll('[data-out]')].map((node) => [node.dataset.out, node]));

    function show() {
        const month = Number(slider.value);
        const stage = STAGES.find(({ to }) => month < to) ?? STAGES.at(-1);
        const date = monthAndYear.format(monthsFromNow(Math.round(month)));
        root.style.setProperty('--at', month / MONTHS);
        root.style.setProperty('--from', stage.from / MONTHS);
        root.style.setProperty('--to', stage.to / MONTHS);
        jumps.forEach((jump) => jump.setAttribute('aria-pressed', String(jump.textContent === stage.name)));
        out.name.textContent = stage.name;
        out.date.textContent = date;
        out.ours.textContent = stage.ours;
        out.yours.textContent = stage.yours;
        out.payment.textContent = stage.payment;
        slider.setAttribute('aria-valuetext', `Mes ${Math.round(month)}, ${date}: ${stage.name}`);
    }

    root.querySelector('.jumps').addEventListener('click', ({ target }) => {
        if (!target.dataset.month) return;
        slider.value = target.dataset.month;
        show();
    });
    slider.addEventListener('input', show);
    show();
    document.querySelectorAll('[data-delivery]').forEach((node) => {
        node.textContent = monthAndYear.format(monthsFromNow(MONTHS));
    });
}
